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
// task's Labs group (M20). A certification step or a badge in a phase's "Certifications & badges"
// group (`item-c…`, `item-cr…`, M21) opens that group, when the page passes `extras` (the Roadmap).
// On the Roadmap (`phases`, M22, design spec 22.6) every row sits in a phase card that can be
// closed: the phase opens first (stored, as a click), then the group inside it, then the row
// scrolls under the sticky toolbar (the rows' scroll-margin-top, globals.css). There the first scroll attempt is
// always in the next frame: on a full load the stored open phases apply in a re-render right after
// hydration, and phases above the target opening or closing then would move the row after it was
// scrolled to. Focus doesn't move.
//
// With Cache Components a hidden page can stay mounted, so the same `item-…` id can be in the
// document twice (a certification step on /certs and in a Roadmap group, M21). The target is the
// first element with the id that is rendered (`getClientRects()`), never the first match: a hidden
// page's rows have no boxes.
//
// It acts once per address: when Cache Components shows a kept page again, its effects run again,
// and the person must not be pulled back to the target they already left. (Back and Forward to a
// #target address are the browser's own: it scrolls to the target itself, with or without this.
// Focus goes to the page's h1 there: RouteFocus.)
import { useEffect, useEffectEvent, useRef } from "react";
import { labTaskOf, resourceTaskOf, roadmapPhaseOf, scalerModuleOf } from "@/lib/content-view";
import { revealLabs, revealModule, revealPhase, revealPhaseExtras, revealResources } from "./useRememberedOpen";

/** Frames to wait for an opened list to show its row (about a second). */
const MAX_FRAMES = 60;

/** The first element with this id that is rendered on screen (not in a hidden page or a closed list), or null. */
function renderedById(id: string): HTMLElement | null {
  for (const el of document.querySelectorAll<HTMLElement>(`#${CSS.escape(id)}`)) {
    if (el.getClientRects().length > 0) return el;
  }
  return null;
}

const NO_EXTRAS: Readonly<Record<string, string>> = {};

export function ScrollToHash({
  path,
  extras,
  phases = false,
}: {
  path: string;
  /** Item id → the phase group that holds its row ("c1-2" → "phase-6"); the Roadmap's (M21). */
  extras?: Readonly<Record<string, string>>;
  /** The page's rows sit in collapsible phase cards: open the row's phase first (the Roadmap, M22). */
  phases?: boolean;
}) {
  const handled = useRef<string | null>(null);
  // Read through an effect event, never as a dependency: the Roadmap builds `extras` on the server,
  // so every payload (each tick revalidates the layout) brings a new object. As a dependency it
  // re-ran the effect after each tick and scrolled back to the address's #target (M21 review).
  const groupOf = useEffectEvent((itemId: string): string | null => extras?.[itemId] ?? null);
  const phaseOf = useEffectEvent((elementId: string): string | null => (phases ? roadmapPhaseOf(elementId, extras ?? NO_EXTRAS) : null));
  const inPhases = useEffectEvent(() => phases);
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
    // Same behaviour as following an in-page link: no smooth scrolling, `scroll-padding` and `scroll-margin` respected.
    const scroll = (el: HTMLElement) => el.scrollIntoView({ block: "start" });
    const task = resourceTaskOf(id);
    const labTask = labTaskOf(id);
    const scalerModule = scalerModuleOf(id);
    const group = id.startsWith("item-") ? groupOf(id.slice("item-".length)) : null;
    // The phase card first, then the disclosure inside it (design spec 22.6).
    const phase = phaseOf(id);
    if (phase) revealPhase(phase);
    if (task) revealResources(task);
    else if (labTask) revealLabs(labTask);
    else if (scalerModule !== null) revealModule(scalerModule);
    else if (group) revealPhaseExtras(group);
    else if (!inPhases()) {
      const el = renderedById(id);
      if (el) {
        scroll(el);
        return;
      }
    }
    let frame = 0;
    let handle = 0;
    const waitForRow = () => {
      const el = renderedById(id);
      if (el) {
        scroll(el);
        return;
      }
      if (++frame < MAX_FRAMES) handle = requestAnimationFrame(waitForRow);
    };
    handle = requestAnimationFrame(waitForRow);
    return () => cancelAnimationFrame(handle);
    // Only `path`: the effect acts once per address and page (see above), never per payload.
  }, [path]);
  return null;
}
