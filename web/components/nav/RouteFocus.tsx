"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

/**
 * Frames after a navigation to a #target address in which a cleared focus is put back (about a
 * second at 60 Hz; the browser clears it in the first).
 */
const HOLD_FRAMES = 60;

/**
 * After a client navigation, move focus to the new page's h1 so keyboard and screen-reader users
 * start at the top of the page (design spec 7). Not on the first load. Earlier pages can stay in
 * the document, hidden, so pick the h1 that is rendered.
 *
 * Back and Forward to an address with a #target (/roadmap#item-…, /settings#weekly-goal): the
 * browser handles the target itself, just after this has focused the h1. It scrolls to the target
 * and, the target not being focusable, clears focus to the body. So for a short while after any
 * navigation to a #target address, focus cleared from the h1 to the body is put back on it
 * (`holdFocus`). Not only on Back and Forward: Next renders those inside its own popstate
 * listener, so a popstate listener here runs too late to tell them apart. On first arrival at such
 * an address (a link) the browser doesn't clear focus, so the hold does nothing there: ScrollToHash
 * scrolls, and the Weekly goal card moving focus to its own heading ends the hold.
 */
export function RouteFocus() {
  const pathname = usePathname();
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const heading = visibleHeading();
    if (heading) return focusHeading(heading);
    // The h1 streams in after the shell (a page whose title is its data, such as /jobs/{id}): wait
    // for it.
    return waitForHeading(focusHeading);
  }, [pathname]);
  return null;
}

const WAIT_MS = 5000;

function visibleHeading(): HTMLElement | undefined {
  return [...document.querySelectorAll<HTMLElement>("main h1")].find((h) => h.getClientRects().length > 0);
}

function focusHeading(heading: HTMLElement): (() => void) | undefined {
  heading.focus({ preventScroll: true });
  if (window.location.hash.length > 1) return holdFocus(heading);
}

/**
 * No h1 is rendered yet (the page's heading is inside a Suspense boundary still loading): focus it
 * when it appears, for up to WAIT_MS. Stops early when the person presses a key or the pointer, or
 * when focus has moved to another rendered element by then (so a focus they or the page chose is
 * kept). Returns the cleanup.
 */
function waitForHeading(focus: (heading: HTMLElement) => (() => void) | undefined): () => void {
  let after: (() => void) | undefined;
  const observer = new MutationObserver(() => {
    const heading = visibleHeading();
    if (!heading) return;
    stop();
    const active = document.activeElement;
    const free = active === null || active === document.body || (active as HTMLElement).getClientRects().length === 0;
    if (free) after = focus(heading);
  });
  const timer = window.setTimeout(stop, WAIT_MS);
  function stop() {
    observer.disconnect();
    window.clearTimeout(timer);
    window.removeEventListener("pointerdown", stop, true);
    window.removeEventListener("keydown", stop, true);
  }
  observer.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["hidden", "style", "class"] });
  window.addEventListener("pointerdown", stop, true);
  window.addEventListener("keydown", stop, true);
  return () => {
    stop();
    after?.();
  };
}

/**
 * Put focus back on `heading` when it is cleared to the body, for HOLD_FRAMES frames. Stops early
 * when focus moves to another element, when the person presses a key or the pointer (a click on the
 * page can rightly clear focus), when the tab is hidden, or at the next navigation (the effect's
 * cleanup). The window losing focus (another tab or app) keeps `document.activeElement`, so it isn't
 * taken for a cleared focus and nothing is refocused. Returns the cleanup.
 */
function holdFocus(heading: HTMLElement): () => void {
  let frames = 0;
  let countdown = 0;
  let refocus = 0;
  const cleared = () => document.activeElement === null || document.activeElement === document.body;
  const onFocusOut = (event: FocusEvent) => {
    if (event.relatedTarget !== null) {
      stop();
      return;
    }
    if (!cleared()) return;
    // In the next frame: not from inside the browser's own focus change.
    cancelAnimationFrame(refocus);
    refocus = requestAnimationFrame(() => {
      if (cleared() && heading.isConnected && heading.getClientRects().length > 0) heading.focus({ preventScroll: true });
    });
  };
  const onVisibility = () => {
    if (document.visibilityState === "hidden") stop();
  };
  const tick = () => {
    if (++frames < HOLD_FRAMES) countdown = requestAnimationFrame(tick);
    else stop();
  };
  function stop() {
    cancelAnimationFrame(countdown);
    cancelAnimationFrame(refocus);
    heading.removeEventListener("focusout", onFocusOut);
    window.removeEventListener("pointerdown", stop, true);
    window.removeEventListener("keydown", stop, true);
    document.removeEventListener("visibilitychange", onVisibility);
  }
  heading.addEventListener("focusout", onFocusOut);
  window.addEventListener("pointerdown", stop, true);
  window.addEventListener("keydown", stop, true);
  document.addEventListener("visibilitychange", onVisibility);
  countdown = requestAnimationFrame(tick);
  return stop;
}
