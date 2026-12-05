// Reads and writes of the user_notification_state table, and the notifications list. Server-only.
//
// Isolation rule (M4), as in lib/progress-db.ts: every function takes the user's id as its required
// first argument, and every query on user_notification_state filters on it. Callers get the id from
// the server session only (requireUser() in lib/session.ts). tests/unit/isolation-guard.test.ts
// fails if a query here, or anywhere else, lacks the filter.
//
// Notifications themselves are the same for everyone (one per published item, M6-DESIGN), so the
// list isn't per-user; what is per-user is when this user last opened it, and so what is unread.
import "server-only";
import { sql } from "drizzle-orm";
import type { Db } from "@/db/client";
import { userNotificationState } from "@/db/schema";
import { type ContentKind, NOTIFICATIONS_LIMIT } from "./content-types";

/** A user id from the session: a non-empty string. Anything else is a bug, so it throws. */
function checkUserId(userId: string): void {
  if (typeof userId !== "string" || userId.length === 0) throw new Error("A user id is required for notification queries.");
}

export interface NotificationRow {
  id: number;
  /** The admin-added item it announces. */
  itemId: string;
  kind: ContentKind;
  title: string;
  /** ISO timestamp. */
  createdAt: string;
  /** Created after the user last opened the list. */
  unread: boolean;
}

export interface NotificationList {
  /** The latest NOTIFICATIONS_LIMIT (20) whose item is still published, newest first. */
  items: NotificationRow[];
  /** Every unread one whose item is still published (it can be more than the list shows). */
  unread: number;
}

interface RawRow {
  id: number | string;
  content_item_id: string;
  title: string;
  kind: ContentKind;
  created_ms: number | string;
  unread: boolean;
  unread_count: number | string;
}

/**
 * The notifications list for the user, in one query. Unread means created after the user last
 * opened the list; before they ever have, after they signed up (what was announced before they
 * joined isn't news to them). Items hidden since are left out, from the list and the count.
 */
export async function readNotifications(userId: string, db: Db): Promise<NotificationList> {
  checkUserId(userId);
  const result = (await db.execute(sql`
    with seen as (
      select coalesce(
        (select "seen_at" from "user_notification_state" where "user_id" = ${userId}),
        (select "created_at" from "user" where "id" = ${userId}),
        '-infinity'::timestamptz) as at
    ), visible as (
      select n."id", n."content_item_id", n."title", n."created_at", c."kind"
      from "notification" n join "content_item" c on c."id" = n."content_item_id"
      where c."status" = 'published'
    )
    select v."id", v."content_item_id", v."title", v."kind",
      (extract(epoch from v."created_at") * 1000)::float8 as created_ms,
      v."created_at" > (select at from seen) as unread,
      (select count(*)::int from visible w where w."created_at" > (select at from seen)) as unread_count
    from visible v order by v."created_at" desc, v."id" desc limit ${NOTIFICATIONS_LIMIT}`)) as unknown as { rows: RawRow[] };
  const rows = result.rows;
  return {
    items: rows.map((r) => ({
      id: Number(r.id),
      itemId: r.content_item_id,
      kind: r.kind,
      title: r.title,
      createdAt: new Date(Number(r.created_ms)).toISOString(),
      unread: r.unread === true,
    })),
    unread: Number(rows[0]?.unread_count ?? 0),
  };
}

/** Marks everything up to `now` as seen. The time only moves forward. */
export async function setNotificationsSeen(userId: string, db: Db, now = new Date()): Promise<void> {
  checkUserId(userId);
  await db
    .insert(userNotificationState)
    .values({ userId, seenAt: now })
    .onConflictDoUpdate({ target: userNotificationState.userId, set: { seenAt: sql`greatest(${userNotificationState.seenAt}, excluded."seen_at")` } });
}
