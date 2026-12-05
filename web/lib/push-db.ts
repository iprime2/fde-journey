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
import { and, asc, eq, sql } from "drizzle-orm";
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

/** The user's devices, oldest first. */
export async function listDevices(userId: string, db: Db): Promise<PushDeviceRow[]> {
  checkUserId(userId);
  return db
    .select({ id: pushSubscription.id, label: pushSubscription.label, createdAt: pushSubscription.createdAt })
    .from(pushSubscription)
    .where(eq(pushSubscription.userId, userId))
    .orderBy(asc(pushSubscription.createdAt), asc(pushSubscription.id));
}

interface SavedRow {
  id: string;
  label: string;
  created_ms: number | string;
}

/**
 * Saves the browser's subscription for the user, by endpoint, in one statement:
 * - a new endpoint: a new row;
 * - the user's own endpoint again (keys renewed, or "Turn on" pressed twice): keys and label
 *   updated, the row keeps its id, creation date and last success;
 * - an endpoint another account had (the same browser, now signed in as this user): the row moves
 *   to this user, as a new device (creation date now, no last success, no test sent).
 */
export async function saveSubscription(userId: string, db: Db, sub: PushSubscriptionInput, label: string): Promise<PushDeviceRow> {
  checkUserId(userId);
  const result = (await db.execute(
    sql`insert into "push_subscription" ("user_id", "endpoint", "p256dh", "auth", "label") values (${userId}, ${sub.endpoint}, ${sub.p256dh}, ${sub.auth}, ${label}) on conflict ("endpoint") do update set "user_id" = excluded."user_id", "p256dh" = excluded."p256dh", "auth" = excluded."auth", "label" = excluded."label", "created_at" = case when "push_subscription"."user_id" = excluded."user_id" then "push_subscription"."created_at" else now() end, "last_success_at" = case when "push_subscription"."user_id" = excluded."user_id" then "push_subscription"."last_success_at" else null end, "test_sent_at" = case when "push_subscription"."user_id" = excluded."user_id" then "push_subscription"."test_sent_at" else null end returning "id", "label", (extract(epoch from "created_at") * 1000)::float8 as created_ms`,
  )) as unknown as { rows: SavedRow[] };
  const row = result.rows[0];
  if (!row) throw new Error("The subscription could not be saved.");
  return { id: row.id, label: row.label, createdAt: new Date(Number(row.created_ms)) };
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
 * Takes the user's test notice for this minute: returns every device of theirs to send it to and
 * marks them, or null when they sent one in the last minute (nothing is changed then). An empty
 * list means they have no devices. Runs under a per-user advisory lock (runLocked), so two presses
 * at the same moment can't both pass: the second statement starts after the first has committed.
 */
export async function takeTestPush(userId: string, db: Db): Promise<PushTarget[] | null> {
  checkUserId(userId);
  const lock = sql`select pg_advisory_xact_lock(hashtextextended(${`push-test:${userId}`}, 0))`;
  const rows = await runLocked<{ id: string; user_id: string; endpoint: string; p256dh: string; auth: string; limited: boolean }>(
    db,
    sql`
    with recent as (
      select 1 from "push_subscription" where "user_id" = ${userId} and "test_sent_at" > now() - make_interval(secs => ${TEST_PUSH_INTERVAL_SECONDS}) limit 1
    ), upd as (
      update "push_subscription" set "test_sent_at" = now()
      where "user_id" = ${userId} and not exists (select 1 from recent)
      returning "id", "user_id", "endpoint", "p256dh", "auth"
    )
    select "id", "user_id", "endpoint", "p256dh", "auth", false as limited from upd
    union all
    select null, null, null, null, null, true from recent`,
    lock,
  );
  if (rows.some((r) => r.limited)) return null;
  return rows.map((r) => ({ id: r.id, userId: r.user_id, endpoint: r.endpoint, p256dh: r.p256dh, auth: r.auth }));
}
