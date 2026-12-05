// In-app notifications (M6a) for pages and Server Actions. Server-only.
//
// Each read takes the user from the session (requireUser) and reads through the scoped data layer
// (lib/notification-db.ts). Request-time data: call getNotifications() inside a <Suspense> boundary.
import "server-only";
import { cache } from "react";
import { getDb } from "@/db/client";
import { contentItemHref } from "./content-items";
import { type NotificationRow, readNotifications } from "./notification-db";
import { withSafeErrors } from "./safe-log";
import { requireUser } from "./session";

/** One notice in the bell's list. */
export interface NotificationView extends NotificationRow {
  /** Where the item shows: "/reading#item-xp3" or "/roadmap#item-xr1-2-1". */
  href: string;
}

export interface NotificationsView {
  /** The latest 20 whose item is still published, newest first. */
  items: NotificationView[];
  /** The bell's number: unread notices whose item is still published. */
  unread: number;
}

/** The list for one user (the caller takes `userId` from the session). */
export async function notificationsFor(userId: string): Promise<NotificationsView> {
  return withSafeErrors("Reading notifications", async () => {
    const list = await readNotifications(userId, await getDb());
    return { unread: list.unread, items: list.items.map((n) => ({ ...n, href: contentItemHref({ id: n.itemId, kind: n.kind }) })) };
  });
}

/**
 * The signed-in user's notifications. Redirects as requireUser() does. Memoised per request, so the
 * sidebar bell and the More sheet share one query.
 */
export const getNotifications = cache(async (): Promise<NotificationsView> => notificationsFor((await requireUser()).userId));
