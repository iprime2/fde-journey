// In-app notifications (M6a) for pages and Server Actions. Server-only.
//
// Each read takes the user from the session (requireUser) and reads through the scoped data layer
// (lib/notification-db.ts). Request-time data: call getNotifications() inside a <Suspense> boundary.
import "server-only";
import { cache } from "react";
import { trackerContent } from "@/content/tracker-data";
import { getDb } from "@/db/client";
import { contentItemHref, notificationPrefix, taskTitle } from "./content-items";
import { type NotificationRow, readNotifications } from "./notification-db";
import { withSafeErrors } from "./safe-log";
import { requireUser } from "./session";

/** One notice in the bell's list. */
export interface NotificationView extends NotificationRow {
  /** Resources: the task's title; null for papers and books. */
  taskTitle: string | null;
  /** "New reading: {current title}" or "New resource for {task}: {current title}". */
  text: string;
  /** Where the item shows: "/reading" or "/roadmap". */
  path: "/reading" | "/roadmap";
  /** The row's element id on that page: "item-xp3". */
  anchor: string;
  /** path#anchor: "/reading#item-xp3". */
  href: string;
}

export interface NotificationsView {
  /** The latest 20 whose item is still published, newest first. */
  items: NotificationView[];
  /** The bell's number: how many of those 20 are unread. */
  unread: number;
}

/** The list for one user (the caller takes `userId` from the session). */
export async function notificationsFor(userId: string): Promise<NotificationsView> {
  return withSafeErrors("Reading notifications", async () => {
    const list = await readNotifications(userId, await getDb());
    return {
      unread: list.unread,
      items: list.items.map((n) => {
        const task = n.taskId ? taskTitle(trackerContent, n.taskId) : null;
        const path = n.kind === "resource" ? "/roadmap" : "/reading";
        return { ...n, taskTitle: task, text: `${notificationPrefix(n.kind, task)}${n.itemTitle}`, path, anchor: `item-${n.itemId}`, href: contentItemHref({ id: n.itemId, kind: n.kind }) };
      }),
    };
  });
}

/**
 * The signed-in user's notifications. Redirects as requireUser() does. Memoised per request, so the
 * sidebar bell and the More sheet share one query.
 */
export const getNotifications = cache(async (): Promise<NotificationsView> => notificationsFor((await requireUser()).userId));

/**
 * The `upTo` a client sent (the newest notice the list showed, an ISO time): `at` null means now
 * (left out). The database caps it at its own clock (lib/notification-db.ts). Not ok for anything
 * that isn't a time.
 */
export function parseUpTo(upTo: unknown): { ok: true; at: Date | null } | { ok: false } {
  if (upTo === undefined || upTo === null) return { ok: true, at: null };
  if (typeof upTo !== "string" || upTo.length > 40) return { ok: false };
  const ms = Date.parse(upTo);
  return Number.isFinite(ms) ? { ok: true, at: new Date(ms) } : { ok: false };
}
