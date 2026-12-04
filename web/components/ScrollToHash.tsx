"use client";

// Scrolls to the address's #target once a page's streamed content is on screen. Next scrolls to
// a hash when a client navigation commits, but a page whose content streams in under Suspense
// (Roadmap) has only its skeleton then, so "Up next" on Home (/roadmap#item-l2-1) left the
// roadmap at the top whenever the task sat below the fold. A full page load already scrolls (the
// browser keeps looking for the target while the page streams); this does the same after a
// client navigation. Render it after the content it may point into.
import { useEffect } from "react";

export function ScrollToHash({ path }: { path: string }) {
  useEffect(() => {
    // Hidden pages kept by Cache Components can run this too: act only on this page's own address.
    if (window.location.pathname !== path || window.location.hash.length < 2) return;
    let id: string;
    try {
      id = decodeURIComponent(window.location.hash.slice(1));
    } catch {
      return;
    }
    // Same behaviour as following an in-page link: no smooth scrolling, `scroll-padding` respected.
    document.getElementById(id)?.scrollIntoView({ block: "start" });
  }, [path]);
  return null;
}
