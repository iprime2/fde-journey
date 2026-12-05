"use server";
// In-app notifications (M6a). The user comes from the session only (requireUser, first), never from
// the arguments. Results are typed (lib/action-result.ts); a missing session answers "signed-out".
//
//   // When the list opens, with the newest notice it shows:
//   const result = await markNotificationsSeen(view.items[0]?.createdAt);
//   if (result.ok) setUnread(0);
import { revalidatePath } from "next/cache";
import { getDb } from "@/db/client";
import { type ActionResult, invalid, ok } from "@/lib/action-result";
import { setNotificationsSeen } from "@/lib/notification-db";
import { type NotificationsView, notificationsFor, seenTime } from "@/lib/notifications";
import { requireUser } from "@/lib/session";
import { guarded } from "./guard";

/**
 * Opening the list: everything up to `upTo` (the newest notice shown, ISO timestamp; now when left
 * out, never later than now) counts as seen. The seen time only ever moves forward, so an older
 * `upTo` changes nothing. Returns the seen time now stored.
 */
export async function markNotificationsSeen(upTo?: string): Promise<ActionResult<{ seenAt: string }>> {
  const result = await guarded("Marking notifications seen", async () => {
    const me = await requireUser({ onSignedOut: "throw" });
    const at = seenTime(upTo, Date.now());
    if (!at) return invalid("That time can't be saved.", "upTo");
    const stored = await setNotificationsSeen(me.userId, await getDb(), at);
    return ok({ seenAt: stored.toISOString() });
  });
  // The bell's count is in the layout.
  if (result.ok) revalidatePath("/", "layout");
  return result;
}

/** The list again, for a client component that refreshes it (same as getNotifications()). */
export async function loadNotifications(): Promise<ActionResult<NotificationsView>> {
  return guarded("Reading notifications", async () => ok(await notificationsFor((await requireUser({ onSignedOut: "throw" })).userId)));
}
