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
import { parseUpTo } from "@/lib/notifications";
import { requireUser } from "@/lib/session";
import { guarded } from "./guard";

/**
 * Opening the list: everything up to `upTo` (the newest notice shown, ISO timestamp; now when left
 * out) counts as seen, capped at the database's clock. The seen time only ever moves forward, so an
 * older `upTo` changes nothing. Returns the seen time now stored, and whether it `moved`; the pages
 * (the badge is in the layout) are refreshed only when it did.
 */
export async function markNotificationsSeen(upTo?: string): Promise<ActionResult<{ seenAt: string; moved: boolean }>> {
  const result = await guarded("Marking notifications seen", async () => {
    const me = await requireUser({ onSignedOut: "throw" });
    const parsed = parseUpTo(upTo);
    if (!parsed.ok) return invalid("That time can't be saved.", "upTo");
    const { seenAt, moved } = await setNotificationsSeen(me.userId, await getDb(), parsed.at);
    return ok({ seenAt: seenAt.toISOString(), moved });
  });
  if (result.ok && result.value.moved) revalidatePath("/", "layout");
  return result;
}
