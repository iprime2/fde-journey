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
// open, as a click would, then scrolls once the row is shown. A lab (`item-lb…`, linked from Home's
// Starred card, Insights' In progress card and the pickers, design spec 20.5) opens its task's Labs
// group the same way (M20).
// On a page whose cards open and close (`cards`: the Roadmap, M22, design spec 22.6; Scaler and four
// more, M34, 29.10) the row's card opens first (stored, as a click). `cardRows` places the rows. On
// the Roadmap it holds only what an id doesn't say: the rows of a certification or badge phase (M23,
// 23.8; learning resources under a step included; M24, 24.2: and a retired task's resources under
// another task, whose list `movedResources` names). Then the resource list or Labs group inside it
// opens, then the row scrolls under the sticky toolbar (html's scroll-padding-top, globals.css).
// There the first scroll attempt is always in the next frame: on a full load the stored open cards
// apply in a re-render right after hydration, and cards above the target opening or closing then
// would move the row after it was scrolled to. Focus doesn't move.
//
// With Cache Components a hidden page can stay mounted, so the same `item-…` id can be in the
// document twice (a certification step on /certs and in a Roadmap certification phase). The target is the
// first element with the id that is rendered (`getClientRects()`), never the first match: a hidden
// page's rows have no boxes.
//
// It acts once per address: when Cache Components shows a kept page again, its effects run again,
// and the person must not be pulled back to the target they already left. An address handled before
// counts again only when its target isn't shown: following the same link after closing the card opens
// it again (M34, 29.10). Back and Forward to a handled address never open or store anything: a card
// the person closed stays closed. (When the target is shown the browser scrolls to it itself. Focus
// goes to the page's h1 there: RouteFocus.)
import { useEffect, useEffectEvent, useRef } from "react";
import { labTaskOf, resourceListOf, roadmapPhaseOf } from "@/lib/content-view";
import type { CardPage } from "@/lib/open-state";
import { forgetTraversal, reachedByTraversal } from "./nav/traversal";
import { revealCard, revealLabs, revealResources } from "./useRememberedOpen";

/** Frames to wait for an opened list to show its row (about a second). */
const MAX_FRAMES = 60;

/** The first element with this id that is rendered on screen (not in a hidden page or a closed list), or null. */
function renderedById(id: string): HTMLElement | null {
  for (const el of document.querySelectorAll<HTMLElement>(`#${CSS.escape(id)}`)) {
    if (el.getClientRects().length > 0) return el;
  }
  return null;
}

/** Every address whose target was opened since the document loaded. Outlives a page Next drops. */
const opened = new Set<string>();

const NO_INDEX: Readonly<Record<string, string>> = {};
const NO_IDS: readonly string[] = [];

export function ScrollToHash({
  path,
  cards,
  cardRows,
  movedResources,
  retired,
}: {
  path: string;
  /** The page's rows sit in cards that open and close: open the row's card first (the Roadmap M22, five more M34). */
  cards?: CardPage;
  /**
   * Item id → the card that holds its row: every row (lib/views.ts cardRowIndex, "c1-4" → "cert-0"),
   * or on the Roadmap the certification and badge phases' (stageRowIndex, "c1-4" → "exam-aif-c01", M23).
   */
  cardRows?: Readonly<Record<string, string>>;
  /** Resource id → the task whose list shows it, when that isn't its own (M24: "r3-9-1" → "l6-5"). */
  movedResources?: Readonly<Record<string, string>>;
  /** Retired ids (M23): a link to one opens nothing. */
  retired?: readonly string[];
}) {
  const handled = useRef<string | null>(null);
  // Read through an effect event, never as a dependency: the server builds `cardRows`,
  // so every payload (each tick revalidates the layout) brings a new object. As a dependency it
  // re-ran the effect after each tick and scrolled back to the address's #target (M21 review).
  const openCardOf = useEffectEvent((elementId: string) => {
    if (!cards) return;
    const index = cardRows ?? NO_INDEX;
    const card = cards === "roadmap" ? roadmapPhaseOf(elementId, index, retired ?? NO_IDS) : index[elementId.replace(/^item-/, "")];
    if (card) revealCard(cards, card);
  });
  const inCards = useEffectEvent(() => cards !== undefined);
  const listOf = useEffectEvent((elementId: string) => resourceListOf(elementId, movedResources ?? NO_INDEX));
  useEffect(() => {
    const href = window.location.href;
    // Hidden pages kept by Cache Components can run this too: act only on this page's own address.
    if (window.location.pathname !== path || window.location.hash.length < 2) return;
    let id: string;
    try {
      // After a full load at /certs#item-c1-1, Next (16.4.6) keeps that hash in the page's cached address, so
      // a later link to /certs#item-c1-4 arrives as #item-c1-1#item-c1-4: the last part is the target.
      id = decodeURIComponent(window.location.hash.slice(window.location.hash.lastIndexOf("#") + 1));
    } catch {
      return;
    }
    const back = reachedByTraversal(href) && opened.has(href);
    if (handled.current === href && (back || renderedById(id))) return;
    handled.current = href;
    opened.add(href);
    // Same behaviour as following an in-page link: no smooth scrolling, `scroll-padding` and `scroll-margin` respected.
    const scroll = (el: HTMLElement) => el.scrollIntoView({ block: "start" });
    const task = listOf(id);
    const labTask = labTaskOf(id);
    // The card first, then the disclosure inside it (design spec 22.6).
    if (!back) openCardOf(id);
    if (back) {
      // Only scroll, and only to a row that is shown: this page was dropped and rendered afresh.
    } else if (task) revealResources(task);
    else if (labTask) revealLabs(labTask);
    else if (!inCards()) {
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
  useEffect(() => () => forgetTraversal(path), [path]);
  return null;
}
