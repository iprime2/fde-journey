"use server";
// In-app notifications (M6a). The user comes from the session only (requireUser, first), never from
// the arguments. Results are typed (lib/action-result.ts); a missing session answers "signed-out".
//
//   // When the list opens:
//   const result = await markNotificationsSeen();
//   if (result.ok) setUnread(0);
import { revalidatePath } from "next/cache";
import { getDb } from "@/db/client";
import { type ActionResult, ok } from "@/lib/action-result";
import { setNotificationsSeen } from "@/lib/notification-db";
import { type NotificationsView, notificationsFor } from "@/lib/notifications";
import { requireUser } from "@/lib/session";
import { guarded } from "./guard";

/** Opening the list: everything published until now counts as seen. */
export async function markNotificationsSeen(): Promise<ActionResult<{ unread: 0; seenAt: string }>> {
  const result = await guarded("Marking notifications seen", async () => {
    const me = await requireUser({ onSignedOut: "throw" });
    const now = new Date();
    await setNotificationsSeen(me.userId, await getDb(), now);
    return ok({ unread: 0 as const, seenAt: now.toISOString() });
  });
  // The bell's count is in the layout.
  if (result.ok) revalidatePath("/", "layout");
  return result;
}

/** The list again, for a client component that refreshes it (same as getNotifications()). */
export async function loadNotifications(): Promise<ActionResult<NotificationsView>> {
  return guarded("Reading notifications", async () => ok(await notificationsFor((await requireUser({ onSignedOut: "throw" })).userId)));
}
