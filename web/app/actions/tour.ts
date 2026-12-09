"use server";
// The welcome tour (M11, docs/M11-DESIGN.md; design spec 14.13). Both actions take the user from the
// server session first (requireUser: signed-out, waitlisted and suspended users are refused as
// signed out, which is the read-only mode's refusal too, and nothing is written), take no input, and
// touch only that user's settings row (lib/settings-db.ts). Neither records activity: opening or
// closing the tour isn't study, so it never moves "Last active", streaks or Insights. No audit rows.
// The client ignores a failure (14.6, 14.8): the tour can't come back in the same visit anyway.
//
//   await markTourSeen();       // on every close: Done, Skip tour, Escape, a "Show me" link
//   await dismissTourBanner();  // "No thanks", or "Take the tour" in the one-time "New" banner
import { revalidatePath } from "next/cache";
import { getDb } from "@/db/client";
import { type ActionResult, ok } from "@/lib/action-result";
import { requireUser } from "@/lib/session";
import { type TourMarks, dismissTourBanner as saveBannerDismissed, ensureOwnerSettings, markTourSeen as saveTourSeen } from "@/lib/settings-db";
import { guarded } from "./guard";

/** The stored dates, as ISO times (null when not set). */
export interface TourDates {
  tourSeenAt: string | null;
  tourBannerDismissedAt: string | null;
}

const iso = (m: TourMarks): TourDates => ({ tourSeenAt: m.tourSeenAt?.toISOString() ?? null, tourBannerDismissedAt: m.tourBannerDismissedAt?.toISOString() ?? null });

/**
 * The tour was closed, however: marks it seen and the "New" banner dismissed, each only if not
 * already set (idempotent; a date already stored never changes). Replays call it too; it changes
 * nothing then. Returns the dates as now stored.
 */
export async function markTourSeen(): Promise<ActionResult<TourDates>> {
  return guarded("Marking the tour seen", async () => {
    const me = await requireUser({ onSignedOut: "throw" });
    const db = await getDb();
    // The owner's row starts with every section on (and Scaler unlocked), not the new-user
    // defaults, so make it before this creates the row (as the settings actions do).
    if (me.isSuperAdmin) await ensureOwnerSettings(me.userId, db);
    const saved = await saveTourSeen(me.userId, db);
    revalidatePath("/");
    return ok(iso(saved));
  });
}

/** The one-time "New" banner was dismissed: sets that date only if not already set. Never marks the tour seen. */
export async function dismissTourBanner(): Promise<ActionResult<TourDates>> {
  return guarded("Dismissing the tour banner", async () => {
    const me = await requireUser({ onSignedOut: "throw" });
    const db = await getDb();
    if (me.isSuperAdmin) await ensureOwnerSettings(me.userId, db);
    const saved = await saveBannerDismissed(me.userId, db);
    revalidatePath("/");
    return ok(iso(saved));
  });
}
