// Reads and writes of the push_subscription table (M6b). Server-only.
//
// Isolation rule (M4), as in lib/progress-db.ts: every function takes the user's id as its required
// first argument, and every query filters on it. Callers get the id from the server session only
// (requireUser() in lib/session.ts), or, when sending, from the row they are sending to (lib/push.ts).
// tests/unit/isolation-guard.test.ts fails if a query here, or anywhere else, lacks the filter.
//
// The one statement here without that filter is the reviewed upsert in saveSubscription: an
// endpoint belongs to one browser, so when a second account signs in on the same browser and turns
// notifications on, the row moves to that account (the first one stops getting notices there).
// Only someone holding the browser's subscription knows its endpoint: an unguessable capability
// URL from the push service.
//
// Nothing here logs. The endpoint and keys are personal device data: only lib/push.ts reads them,
// to send.
import "server-only";
import { and, asc, desc, eq, sql } from "drizzle-orm";
import type { Db } from "@/db/client";
import { pushSubscription } from "@/db/schema";
import { runLocked } from "./places";
import type { PushSubscriptionInput } from "./push-subscription";

/** A user id from the session: a non-empty string. Anything else is a bug, so it throws. */
function checkUserId(userId: string): void {
  if (typeof userId !== "string" || userId.length === 0) throw new Error("A user id is required for push subscription queries.");
}

/** One device in the Settings list. Never the endpoint or keys. */
export interface PushDeviceRow {
  id: string;
  label: string;
  createdAt: Date;
}

/** Where to send one notice. Only lib/push.ts gets these. */
export interface PushTarget {
  id: string;
  userId: string;
  endpoint: string;
  p256dh: string;
  auth: string;
}

/** The user's devices: newest first (the Settings list) or oldest first (Download my data). */
export async function listDevices(userId: string, db: Db, order: "newest" | "oldest" = "newest"): Promise<PushDeviceRow[]> {
  checkUserId(userId);
  const by = order === "newest" ? [desc(pushSubscription.createdAt), desc(pushSubscription.id)] : [asc(pushSubscription.createdAt), asc(pushSubscription.id)];
  return db
    .select({ id: pushSubscription.id, label: pushSubscription.label, createdAt: pushSubscription.createdAt })
    .from(pushSubscription)
    .where(eq(pushSubscription.userId, userId))
    .orderBy(...by);
}

/** The id of the user's device with this endpoint, or null (not theirs, or not there). Never the endpoint. */
export async function findDeviceId(userId: string, db: Db, endpoint: string): Promise<string | null> {
  checkUserId(userId);
  const rows = await db
    .select({ id: pushSubscription.id })
    .from(pushSubscription)
    .where(and(eq(pushSubscription.userId, userId), eq(pushSubscription.endpoint, endpoint)))
    .limit(1);
  return rows[0]?.id ?? null;
}

interface SavedRow {
  id: string;
  label: string;
  created_ms: number | string;
}

/** Devices one person may have at once (lead decision 6). */
export const PUSH_DEVICES_MAX = 10;

/** One advisory lock per user and purpose, so two of the user's requests at once run one after the other. */
const userLock = (purpose: string, userId: string) => sql`select pg_advisory_xact_lock(hashtextextended(${`${purpose}:${userId}`}, 0))`;

/**
 * Saves the browser's subscription for the user, by endpoint, in one statement:
 * - a new endpoint: a new row, if the user has fewer than PUSH_DEVICES_MAX devices;
 * - the user's own endpoint again (keys renewed, or "Turn on" pressed twice): keys and label
 *   updated, the row keeps its id, creation date and last success; never refused for the limit;
 * - an endpoint another account had (the same browser, now signed in as this user): the row moves
 *   to this user, as a new device (creation date now, no last success), if the limit allows.
 * Returns null when the limit refused it (nothing changed). Runs under the user's lock, so two
 * browsers turning on at the same moment can't take the user past the limit.
 */
export async function saveSubscription(userId: string, db: Db, sub: PushSubscriptionInput, label: string): Promise<PushDeviceRow | null> {
  checkUserId(userId);
  // Accepted trade-off (reviewed): whoever presents an endpoint gets that row. Someone who learned
  // another person's endpoint could move that device to their own account, so the other person
  // stops getting notices there; nothing about them is disclosed (the result is the row's id, the
  // label just worked out, and the time), and the notices go to the same browser either way.
  // Endpoints are unguessable addresses that only the browser and its push service know.
  const rows = await runLocked<SavedRow>(
    db,
    sql`insert into "push_subscription" ("user_id", "endpoint", "p256dh", "auth", "label") select ${userId}, ${sub.endpoint}, ${sub.p256dh}, ${sub.auth}, ${label} where exists (select 1 from "push_subscription" where "user_id" = ${userId} and "endpoint" = ${sub.endpoint}) or (select count(*) from "push_subscription" where "user_id" = ${userId}) < ${PUSH_DEVICES_MAX} on conflict ("endpoint") do update set "user_id" = excluded."user_id", "p256dh" = excluded."p256dh", "auth" = excluded."auth", "label" = excluded."label", "created_at" = case when "push_subscription"."user_id" = excluded."user_id" then "push_subscription"."created_at" else now() end, "last_success_at" = case when "push_subscription"."user_id" = excluded."user_id" then "push_subscription"."last_success_at" else null end returning "id", "label", (extract(epoch from "created_at") * 1000)::float8 as created_ms`,
    userLock("push-devices", userId),
  );
  const row = rows[0];
  return row ? { id: row.id, label: row.label, createdAt: new Date(Number(row.created_ms)) } : null;
}

/** "Turn off" in this browser: removes the user's row for this endpoint. True if there was one. */
export async function deleteByEndpoint(userId: string, db: Db, endpoint: string): Promise<boolean> {
  checkUserId(userId);
  const rows = await db
    .delete(pushSubscription)
    .where(and(eq(pushSubscription.userId, userId), eq(pushSubscription.endpoint, endpoint)))
    .returning({ id: pushSubscription.id });
  return rows.length > 0;
}

/** Removes one of the user's devices by id (the Settings list, or a push service's 404/410). True if it was theirs. */
export async function deleteDevice(userId: string, db: Db, id: string): Promise<boolean> {
  checkUserId(userId);
  const rows = await db
    .delete(pushSubscription)
    .where(and(eq(pushSubscription.userId, userId), eq(pushSubscription.id, id)))
    .returning({ id: pushSubscription.id });
  return rows.length > 0;
}

/** The push service accepted a notice for this device. */
export async function markDelivered(userId: string, db: Db, id: string): Promise<void> {
  checkUserId(userId);
  await db
    .update(pushSubscription)
    .set({ lastSuccessAt: sql`now()` })
    .where(and(eq(pushSubscription.userId, userId), eq(pushSubscription.id, id)));
}

/** Test notices: one a minute per user. */
export const TEST_PUSH_INTERVAL_SECONDS = 60;

/**
 * Takes the user's test notice for this minute: returns the devices to send it to (the one with
 * `deviceId`, or all of the user's when it is null), and records the time in
 * user_notification_state.push_test_at, per person, so removing and adding devices doesn't reset
 * it. Returns "too-soon" when they sent one in the last minute (nothing is changed then), and an
 * empty list when there is no such device of theirs (nothing recorded). Runs under the user's lock
 * (runLocked), so two presses at the same moment can't both pass: the second statement starts
 * after the first has committed.
 */
export async function takeTestPush(userId: string, db: Db, deviceId: string | null): Promise<PushTarget[] | "too-soon"> {
  checkUserId(userId);
  const rows = await runLocked<{ id: string; user_id: string; endpoint: string; p256dh: string; auth: string; limited: boolean }>(
    db,
    sql`
    with recent as (
      select 1 from "user_notification_state" where "user_id" = ${userId} and "push_test_at" > now() - make_interval(secs => ${TEST_PUSH_INTERVAL_SECONDS})
    ), chosen as (
      select "id", "user_id", "endpoint", "p256dh", "auth" from "push_subscription" where "user_id" = ${userId} and (${deviceId}::uuid is null or "id" = ${deviceId}::uuid)
    ), mark as (
      insert into "user_notification_state" ("user_id", "push_test_at") select ${userId}, now() where not exists (select 1 from recent) and exists (select 1 from chosen)
      on conflict ("user_id") do update set "push_test_at" = excluded."push_test_at"
    )
    select "id", "user_id", "endpoint", "p256dh", "auth", false as limited from chosen where not exists (select 1 from recent)
    union all
    select null, null, null, null, null, true from recent`,
    userLock("push-test", userId),
  );
  if (rows.some((r) => r.limited)) return "too-soon";
  return rows.map((r) => ({ id: r.id, userId: r.user_id, endpoint: r.endpoint, p256dh: r.p256dh, auth: r.auth }));
}
