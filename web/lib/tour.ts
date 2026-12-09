// The welcome tour (M11, docs/M11-DESIGN.md; design spec 14): whether it opens by itself on Home,
// whether the one-time "New: a short tour" banner shows, and what steps 4 and 6 need. Pure, safe to
// import anywhere. The server read is getMyTour() in lib/settings.ts; the writes are markTourSeen()
// and dismissTourBanner() in app/actions/tour.ts.
//
//   const tour = await getMyTour();            // in Home's or Settings' loader, inside <Suspense>
//   if (tour.showTour) openTourOnHome();       // still only when usePathname() === "/" (14.2)
//   if (tour.showTourBanner && !firstVisitBannerShows) showNewBanner();
import type { SectionChoices } from "./access-types";

/** The app_setting key migration 0012 writes once: when it ran, as an ISO time (UTC). */
export const TOUR_CUTOFF_KEY = "tour_cutoff";

/**
 * When the person counts as having seen the tour, or null when they haven't.
 * - `stored`: user_settings.tour_seen_at (null, or no settings row).
 * - `createdAt`: when the account was made.
 * - `cutoff`: the app_setting `tour_cutoff` text (null when missing).
 * An account made before the cut-off with nothing stored counts as seen at the cut-off (migration
 * 0012 marks rows that existed then; this covers accounts that had no row, and rows made since).
 * An unreadable cut-off counts as none, so nobody is wrongly marked seen.
 */
export function effectiveTourSeenAt(stored: Date | null, createdAt: Date | null, cutoff: string | null): Date | null {
  if (stored) return stored;
  if (!createdAt || typeof cutoff !== "string") return null;
  const cut = Date.parse(cutoff);
  if (!Number.isFinite(cut)) return null;
  return createdAt.getTime() < cut ? new Date(cut) : null;
}

/** What the tour needs to know about the signed-in person. */
export interface TourInput {
  /** The page may not save (lib/mode.ts isReadOnly): the tour never opens, no banner. */
  readOnly: boolean;
  /** effectiveTourSeenAt, as an ISO time, or null. */
  tourSeenAt: string | null;
  /** user_settings.tour_banner_dismissed_at, as an ISO time, or null. */
  tourBannerDismissedAt: string | null;
  /** The person's sections as shown (lib/sections.ts effectiveSections). */
  sections: SectionChoices;
  /** The owner (super admin). */
  isOwner: boolean;
  /** At least one unrevoked Claude export key. */
  hasExportKey: boolean;
}

/** What Home and Settings get (design spec 14.13). */
export interface TourView {
  /** Open the tour by itself on Home: not seen, and the page can save (an active person). */
  showTour: boolean;
  /**
   * Show the one-time "New: a short tour" banner on Home: seen (an existing user) and the banner
   * not dismissed. The page still hides it while the first-visit banner shows (14.1).
   */
  showTourBanner: boolean;
  tourSeenAt: string | null;
  tourBannerDismissedAt: string | null;
  /** Step 4: which sections are on and off (Scaler locked counts as off). */
  sections: SectionChoices;
  /** Step 6: the learning log sentence. */
  logOn: boolean;
  /** Step 6: the Claude export keys sentence (the owner, or an unrevoked key). */
  canExport: boolean;
}

/** The tour's state for one person. Read-only pages never open the tour or show its banner. */
export function tourView(input: TourInput): TourView {
  const seen = input.tourSeenAt !== null;
  return {
    showTour: !input.readOnly && !seen,
    showTourBanner: !input.readOnly && seen && input.tourBannerDismissedAt === null,
    tourSeenAt: input.tourSeenAt,
    tourBannerDismissedAt: input.tourBannerDismissedAt,
    sections: input.sections,
    logOn: input.sections.log,
    canExport: input.isOwner || input.hasExportKey,
  };
}
