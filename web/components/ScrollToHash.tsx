"use client";

// Scrolls to the address's #target once a page's streamed content is on screen. Next scrolls to
// a hash when a client navigation commits, but a page whose content streams in under Suspense
// (Roadmap, Reading) has only its skeleton then, so "Up next" on Home (/roadmap#item-l2-1) left
// the roadmap at the top whenever the task sat below the fold. A full page load already scrolls
// (the browser keeps looking for the target while the page streams); this does the same after a
// client navigation. Render it after the content it may point into.
//
// A target inside a closed resource list (a learning resource, `item-r…` or `item-xr…`, linked
// from the notifications page; design spec 11.5) first opens that task's list and stores it as
// open, as a click would, then scrolls once the row is shown. A Scaler class (`item-s…`, linked from
// Home's Starred card and Insights' In progress card, design spec 12.11) opens its module the same
// way, and a lab (`item-lb…`, linked from the same cards and the pickers, design spec 20.5) its
// task's Labs group (M20). Focus doesn't move.
//
// It acts once per address: when Cache Components shows a kept page again, its effects run again,
// and the person must not be pulled back to the target they already left. (Back and Forward to a
// #target address are the browser's own: it scrolls to the target itself, with or without this.
// Focus goes to the page's h1 there: RouteFocus.)
import { useEffect, useRef } from "react";
import { labTaskOf, resourceTaskOf, scalerModuleOf } from "@/lib/content-view";
import { revealLabs, revealModule, revealResources } from "./useRememberedOpen";

/** Frames to wait for an opened list to show its row (about a second). */
const MAX_FRAMES = 60;

export function ScrollToHash({ path }: { path: string }) {
  const handled = useRef<string | null>(null);
  useEffect(() => {
    const href = window.location.href;
    // Hidden pages kept by Cache Components can run this too: act only on this page's own address.
    if (window.location.pathname !== path || window.location.hash.length < 2) return;
    if (handled.current === href) return;
    handled.current = href;
    let id: string;
    try {
      id = decodeURIComponent(window.location.hash.slice(1));
    } catch {
      return;
    }
    // Same behaviour as following an in-page link: no smooth scrolling, `scroll-padding` respected.
    const scroll = () => document.getElementById(id)?.scrollIntoView({ block: "start" });
    const task = resourceTaskOf(id);
    const labTask = labTaskOf(id);
    const scalerModule = scalerModuleOf(id);
    if (task) revealResources(task);
    else if (labTask) revealLabs(labTask);
    else if (scalerModule !== null) revealModule(scalerModule);
    else {
      scroll();
      return;
    }
    let frame = 0;
    let handle = 0;
    const waitForRow = () => {
      const el = document.getElementById(id);
      if (el && el.getClientRects().length > 0) {
        scroll();
        return;
      }
      if (++frame < MAX_FRAMES) handle = requestAnimationFrame(waitForRow);
    };
    handle = requestAnimationFrame(waitForRow);
    return () => cancelAnimationFrame(handle);
  }, [path]);
  return null;
}
