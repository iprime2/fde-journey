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
import { eq, sql } from "drizzle-orm";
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
  /** Resources: their roadmap task ("l1-2"); null for papers and books. */
  taskId: string | null;
  /** The item's title as it is now (an edit after publishing shows here too). */
  itemTitle: string;
  /** ISO timestamp: when the item was first published. */
  createdAt: string;
  /** Created after the user last opened the list. */
  unread: boolean;
}

export interface NotificationList {
  /** The latest NOTIFICATIONS_LIMIT (20) whose item is still published, newest first. */
  items: NotificationRow[];
  /** How many of those are unread. */
  unread: number;
}

interface RawRow {
  id: number | string;
  content_item_id: string;
  kind: ContentKind;
  task_id: string | null;
  item_title: string;
  created_ms: number | string;
  unread: boolean;
}

/**
 * The notifications list for the user, in one query. Unread means created after the user last
 * opened the list; before they ever have, after their account was created (what was announced
 * before they joined isn't news to them). Items hidden since (or unhidden back to a draft) are left
 * out. The title is the item's current one, not the text stored when it was published. Times are
 * compared to the millisecond: the list hands out millisecond times, and marking seen up to the
 * newest one must cover it although Postgres keeps microseconds.
 */
export async function readNotifications(userId: string, db: Db): Promise<NotificationList> {
  checkUserId(userId);
  const result = (await db.execute(sql`
    with seen as (
      select coalesce(
        (select "seen_at" from "user_notification_state" where "user_id" = ${userId}),
        (select "created_at" from "user" where "id" = ${userId}),
        '-infinity'::timestamptz) as at
    )
    select n."id", n."content_item_id", c."kind", c."task_id", c."title" as item_title,
      (extract(epoch from n."created_at") * 1000)::float8 as created_ms,
      date_trunc('milliseconds', n."created_at") > (select at from seen) as unread
    from "notification" n join "content_item" c on c."id" = n."content_item_id"
    where c."status" = 'published'
    order by n."created_at" desc, n."id" desc limit ${NOTIFICATIONS_LIMIT}`)) as unknown as { rows: RawRow[] };
  const items = result.rows.map((r) => ({
    id: Number(r.id),
    itemId: r.content_item_id,
    kind: r.kind,
    taskId: r.task_id,
    itemTitle: r.item_title,
    createdAt: new Date(Number(r.created_ms)).toISOString(),
    unread: r.unread === true,
  }));
  return { items, unread: items.filter((n) => n.unread).length };
}

/**
 * Marks everything up to `upTo` as seen (now when null), capped at the database's own clock
 * (`least(upTo, now())`), so a time from the future or a fast app server can't run ahead. The time
 * only ever moves forward: an earlier one changes nothing. `moved` says whether it changed, so the
 * caller only refreshes the pages when something did.
 */
export async function setNotificationsSeen(userId: string, db: Db, upTo: Date | null): Promise<{ seenAt: Date; moved: boolean }> {
  checkUserId(userId);
  const wanted = upTo ? upTo.toISOString() : null;
  const [row] = await db
    .insert(userNotificationState)
    .values({ userId, seenAt: sql`least(coalesce(${wanted}::timestamptz, now()), now())` })
    .onConflictDoUpdate({
      target: userNotificationState.userId,
      set: { seenAt: sql`excluded."seen_at"` },
      // A row a test push notice made (M6b) has no seen time yet: any time moves it.
      setWhere: sql`${userNotificationState.seenAt} is null or ${userNotificationState.seenAt} < excluded."seen_at"`,
    })
    .returning({ seenAt: userNotificationState.seenAt });
  if (row?.seenAt) return { seenAt: row.seenAt, moved: true };
  const current = await readSeenAt(userId, db);
  if (!current) throw new Error("The seen time could not be read back.");
  return { seenAt: current, moved: false };
}

/** When the user last opened the notifications list, or null if they never have (no row, or a row with no seen time). */
export async function readSeenAt(userId: string, db: Db): Promise<Date | null> {
  checkUserId(userId);
  const [row] = await db.select({ seenAt: userNotificationState.seenAt }).from(userNotificationState).where(eq(userNotificationState.userId, userId)).limit(1);
  return row?.seenAt ?? null;
}
