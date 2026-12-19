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
// task's Labs group (M20).
// On the Roadmap (`phases`, M22, design spec 22.6) every row sits in a card that can be closed: a
// numbered phase, or a certification or badge phase (M23, 23.8; `stageRows` places their rows,
// learning resources under a step included; M24, 24.2: and a retired task's resources under another
// task, whose list `movedResources` names). The card opens first (stored, as a click), then the
// resource list or Labs group inside it, then the row
// scrolls under the sticky toolbar (the rows' scroll-margin-top, globals.css). There the first scroll attempt is
// always in the next frame: on a full load the stored open phases apply in a re-render right after
// hydration, and phases above the target opening or closing then would move the row after it was
// scrolled to. Focus doesn't move.
//
// With Cache Components a hidden page can stay mounted, so the same `item-…` id can be in the
// document twice (a certification step on /certs and in a Roadmap certification phase). The target is the
// first element with the id that is rendered (`getClientRects()`), never the first match: a hidden
// page's rows have no boxes.
//
// It acts once per address: when Cache Components shows a kept page again, its effects run again,
// and the person must not be pulled back to the target they already left. (Back and Forward to a
// #target address are the browser's own: it scrolls to the target itself, with or without this.
// Focus goes to the page's h1 there: RouteFocus.)
import { useEffect, useEffectEvent, useRef } from "react";
import { labTaskOf, resourceListOf, roadmapPhaseOf, scalerModuleOf } from "@/lib/content-view";
import { revealLabs, revealModule, revealPhase, revealResources } from "./useRememberedOpen";

/** Frames to wait for an opened list to show its row (about a second). */
const MAX_FRAMES = 60;

/** The first element with this id that is rendered on screen (not in a hidden page or a closed list), or null. */
function renderedById(id: string): HTMLElement | null {
  for (const el of document.querySelectorAll<HTMLElement>(`#${CSS.escape(id)}`)) {
    if (el.getClientRects().length > 0) return el;
  }
  return null;
}

const NO_INDEX: Readonly<Record<string, string>> = {};
const NO_IDS: readonly string[] = [];

export function ScrollToHash({
  path,
  stageRows,
  movedResources,
  retired,
  phases = false,
}: {
  path: string;
  /** Item id → the Roadmap card that holds its row, for certification and badge phases ("c1-4" → "exam-aif-c01", M23). */
  stageRows?: Readonly<Record<string, string>>;
  /** Resource id → the task whose list shows it, when that isn't its own (M24: "r3-7-1" → "l6-5"). */
  movedResources?: Readonly<Record<string, string>>;
  /** Retired ids (M23): a link to one opens nothing. */
  retired?: readonly string[];
  /** The page's rows sit in collapsible phase cards: open the row's phase first (the Roadmap, M22). */
  phases?: boolean;
}) {
  const handled = useRef<string | null>(null);
  // Read through an effect event, never as a dependency: the Roadmap builds `stageRows` on the server,
  // so every payload (each tick revalidates the layout) brings a new object. As a dependency it
  // re-ran the effect after each tick and scrolled back to the address's #target (M21 review).
  const phaseOf = useEffectEvent((elementId: string): string | null =>
    phases ? roadmapPhaseOf(elementId, stageRows ?? NO_INDEX, retired ?? NO_IDS) : null,
  );
  const inPhases = useEffectEvent(() => phases);
  const listOf = useEffectEvent((elementId: string) => resourceListOf(elementId, movedResources ?? NO_INDEX));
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
    const task = listOf(id);
    const labTask = labTaskOf(id);
    const scalerModule = scalerModuleOf(id);
    // The phase card first, then the disclosure inside it (design spec 22.6).
    const phase = phaseOf(id);
    if (phase) revealPhase(phase);
    if (task) revealResources(task);
    else if (labTask) revealLabs(labTask);
    else if (scalerModule !== null) revealModule(scalerModule);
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
