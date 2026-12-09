"use client";

// The welcome tour on Home (M11, design spec 14.2, 14.5, 14.6). Rendered inside Home's Suspense
// boundary around the rest of HomeContent, so it opens only once Home's data is in. It:
// - opens the tour by itself once, for a person who hasn't seen it (TourView.showTour), only while
//   Home is the page on screen (`usePathname() === "/"`: Cache Components keep Home mounted while
//   hidden), and not again in this visit once closed (the sessionStorage guard, lib/tour-steps.ts);
// - gives the banners' tour buttons (BannerArea, TourBannerParts) a way to open it: the first-visit
//   banner's "Take the tour", and the one-time banner's "Take the tour" and "No thanks";
// - on every close calls markTourSeen() (safe to repeat) and moves focus: back to the button that
//   opened it when that's still on the page, otherwise to Home's h1. After "Show me", the
//   destination's own focus rule applies instead.
// Failed saves are ignored (14.6, 14.8): the guard stops the tour coming back in this visit.
import { usePathname } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { dismissTourBanner, markTourSeen } from "@/app/actions/tour";
import type { TourView } from "@/lib/tour";
import { TOUR_COPY, type TourContent, createTourGuard } from "@/lib/tour-steps";
import { type TourCloseReason, TourDialog } from "./TourDialog";

/** One guard per tab: a module, so it outlives Home's unmounting between pages. */
const guard = createTourGuard(() => (typeof window === "undefined" ? null : window.sessionStorage));

interface HomeTourApi {
  /** Opens the tour on step 1. `opener`: where focus goes back to on close (null: Home's h1). */
  openTour(opener: HTMLElement | null): void;
  /** The one-time banner was dismissed or used in this visit: it's gone at once (optimistic). */
  newBannerHidden: boolean;
  /** "Take the tour" in the one-time banner. */
  takeTourFromBanner(): void;
  /** "No thanks" in the one-time banner. */
  dismissBanner(): void;
}

const HomeTourContext = createContext<HomeTourApi | null>(null);

/** The tour on Home, or null anywhere else (the banners' tour buttons then don't show). */
export const useHomeTour = () => useContext(HomeTourContext);

/** The visible Home h1 (other pages' h1 can stay in the document, hidden). */
function homeHeading(): HTMLElement | undefined {
  return [...document.querySelectorAll<HTMLElement>("main h1")].find((h) => h.getClientRects().length > 0);
}

/** Fire and forget: a failure is ignored (design spec 14.8). */
function quietly(action: () => Promise<unknown>) {
  try {
    void action().catch(() => undefined);
  } catch {
    // Ignored too.
  }
}

export function HomeTour({ view, children }: { view: TourView; children: React.ReactNode }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [newBannerHidden, setNewBannerHidden] = useState(false);
  const [announcement, setAnnouncement] = useState("");
  const opener = useRef<HTMLElement | null>(null);
  const content: TourContent = useMemo(() => ({ sections: view.sections, logOn: view.logOn, canExport: view.canExport }), [view.sections, view.logOn, view.canExport]);

  const openTour = useCallback((from: HTMLElement | null) => {
    opener.current = from;
    setOpen(true);
  }, []);

  // Opens by itself: Home on screen, not seen, not closed in this visit. In the next frame, after
  // the navigation's own focus move to the h1 (RouteFocus), so the tour's focus move wins.
  const autoOpen = view.showTour && pathname === "/";
  useEffect(() => {
    if (!autoOpen || open || guard.wasClosed()) return;
    const handle = requestAnimationFrame(() => {
      if (window.location.pathname !== "/" || guard.wasClosed()) return;
      openTour(null);
    });
    return () => cancelAnimationFrame(handle);
  }, [autoOpen, open, openTour]);

  function onClose(reason: TourCloseReason) {
    guard.markClosed();
    setOpen(false);
    // Closing the tour sets both dates, so the one-time banner can't show after it.
    setNewBannerHidden(true);
    quietly(markTourSeen);
    if (reason === "show-me") return;
    const back = opener.current;
    opener.current = null;
    const target = back?.isConnected && back.getClientRects().length > 0 ? back : homeHeading();
    target?.focus();
  }

  const api: HomeTourApi = {
    openTour,
    newBannerHidden,
    takeTourFromBanner() {
      setNewBannerHidden(true);
      quietly(dismissTourBanner);
      // The button goes with the banner, so focus returns to the h1 (14.6).
      openTour(null);
    },
    dismissBanner() {
      setNewBannerHidden(true);
      // A control that removes itself moves focus first (design spec 4).
      homeHeading()?.focus();
      setAnnouncement(TOUR_COPY.noThanksAnnouncement);
      quietly(dismissTourBanner);
    },
  };

  return (
    <HomeTourContext.Provider value={api}>
      {children}
      {(view.showTourBanner || announcement) && (
        <p role="status" className="sr-only">
          {announcement}
        </p>
      )}
      {open && <TourDialog content={content} onClose={onClose} />}
    </HomeTourContext.Provider>
  );
}

const INLINE_BUTTON = "inline-flex min-h-11 items-center underline underline-offset-2";

/** The tour's buttons inside a banner (design spec 14.5 and 14.6). Nothing outside Home. */
export function TourBannerParts({ kind }: { kind: "take" | "new" }) {
  const tour = useHomeTour();
  if (!tour) return null;
  if (kind === "take") {
    return (
      <>
        {" "}
        {TOUR_COPY.firstVisitLead}{" "}
        <button type="button" onClick={(e) => tour.openTour(e.currentTarget)} className={`${INLINE_BUTTON} font-semibold`}>
          {TOUR_COPY.takeTour}
        </button>
        .
      </>
    );
  }
  return (
    <span className="flex flex-wrap gap-x-4 md:ml-2 md:inline-flex">
      <button type="button" onClick={tour.takeTourFromBanner} className={`${INLINE_BUTTON} font-semibold`}>
        {TOUR_COPY.takeTour}
      </button>
      <button type="button" onClick={tour.dismissBanner} className={INLINE_BUTTON}>
        {TOUR_COPY.noThanks}
      </button>
    </span>
  );
}
