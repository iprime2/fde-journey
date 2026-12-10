"use client";

// Arriving at a Settings card by its anchor (design spec 10.10.2, "Arriving from Insights", as
// built in v0.11.1; reused by the Sections card for the welcome tour's "Show me in Settings", 14.4):
// when the address is /settings#{anchor}, scroll the card into view and focus its h2
// (`tabindex="-1"`) without scrolling again. Also on a return visit, when Cache Components shows the
// kept page again (its effects run again), and when the cards stream in after the navigation (the
// hash target didn't exist yet when the browser and Next looked for it). Once per history entry:
// Back to it doesn't do it again. Runs on mount, on a pathname change and on `hashchange`.
import { usePathname } from "next/navigation";
import { type RefObject, useEffect, useRef } from "react";

/** Frames to wait for the page's address and the card to be on screen after a navigation (about a second). */
const ARRIVAL_FRAMES = 60;

/**
 * Which history entry this is: the Navigation API's entry key, new for every navigation (so following
 * the link again acts again) and the same on Back and Forward (so returning doesn't). Where the
 * browser has no Navigation API, the address, as ScrollToHash uses.
 */
function historyEntryKey(): string {
  const nav = (window as { navigation?: { currentEntry?: { key?: string } | null } }).navigation;
  return nav?.currentEntry?.key ?? window.location.href;
}

export function useHashArrival(anchor: string, root: RefObject<HTMLElement | null>, heading: RefObject<HTMLElement | null>) {
  const pathname = usePathname();
  // The history entry already handled: act once per entry, as ScrollToHash acts once per address, so
  // Back to a Settings page the person had scrolled away from doesn't pull focus to the card again.
  const handled = useRef<string | null>(null);
  useEffect(() => {
    let frames = 0;
    let handle = 0;
    const arrive = () => {
      const card = root.current;
      // The page can be shown before the address changes, and the card can be hidden for a moment:
      // wait for both, briefly.
      const waiting = window.location.pathname !== "/settings" || !card || card.getClientRects().length === 0;
      if (waiting) {
        if (++frames < ARRIVAL_FRAMES) handle = requestAnimationFrame(arrive);
        return;
      }
      if (window.location.hash !== `#${anchor}`) return;
      const entry = historyEntryKey();
      if (handled.current === entry) return;
      handled.current = entry;
      card.scrollIntoView({ block: "start" });
      // The heading, not a field: arriving with the phone keyboard open would hide the explanation.
      heading.current?.focus({ preventScroll: true });
    };
    // In the next frame, after the navigation's own focus move to the page's h1 (RouteFocus).
    const start = () => {
      cancelAnimationFrame(handle);
      frames = 0;
      handle = requestAnimationFrame(arrive);
    };
    start();
    window.addEventListener("hashchange", start);
    return () => {
      cancelAnimationFrame(handle);
      window.removeEventListener("hashchange", start);
    };
  }, [pathname, anchor, root, heading]);
}

/**
 * A client navigation to another #anchor on the page already shown (`/settings` to
 * `/settings#sections`) changes the address with pushState, which fires no `hashchange`. Call this
 * after starting such a navigation: once the address has the hash (within about a second), it fires
 * one, so useHashArrival acts as for any other arrival.
 */
export function announceHashArrival(hash: string) {
  let frames = 0;
  const check = () => {
    if (window.location.hash === hash) {
      window.dispatchEvent(new HashChangeEvent("hashchange"));
      return;
    }
    if (++frames < ARRIVAL_FRAMES) requestAnimationFrame(check);
  };
  requestAnimationFrame(check);
}
