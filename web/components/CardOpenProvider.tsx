"use client";

// Which cards of a section page are open (the Roadmap's phases, M22, design spec 22.3 and 22.5; six
// pages since M34, 29.10). One provider per page owns the stored list, the person's clicks under the
// current filter, the defaults (from the server) and the cards a search or filter opens; the cards
// and the "Collapse all" / "Expand all" button read it. It also opens a card for a deep link
// (revealCard, from ScrollToHash) and, on the Roadmap, once per device, a phase that has just become
// current. How each page is stored and named: CARD_PAGES in lib/open-state.ts.
import { createContext, use, useEffect, useEffectEvent, useLayoutEffect, useState } from "react";
import {
  CARD_PAGES,
  type CardPage,
  OPEN_CARD_ATTR,
  PHASE_LIST_ATTR,
  type PhaseMasterAction,
  allPhasesStored,
  autoOpenPhase,
  phaseMaster,
  phaseOpen,
  withMember,
} from "@/lib/open-state";
import { useFilter } from "./filter/FilterProvider";
import { REVEAL_EVENT, type RevealDetail } from "./useRememberedOpen";
import { readStoredList, useStoredList, writeStoredList } from "./useStoredList";

interface CardOpenValue {
  isOpen(member: string): boolean;
  toggle(member: string): void;
  master: { action: PhaseMasterAction; label: string; disabled: boolean };
  /** Collapse all or Expand all; `from` is the button, to find the bar and the cards. */
  setAll(open: boolean, from: HTMLElement): void;
  /** "All phases collapsed." / "All phases expanded." after a master click; "" otherwise. */
  message: string;
  /** What the page's cards are called: "phases". */
  noun: string;
}

const CardOpenContext = createContext<CardOpenValue | null>(null);

/**
 * The card to keep in place when every card opens or closes (design spec 22.5): the first
 * shown card whose bottom edge is below the sticky bar's, once the person has scrolled into the
 * list. Null at the top of the page: nothing scrolls then.
 */
function scrollAnchor(from: HTMLElement): HTMLElement | null {
  const bar = from.closest<HTMLElement>("[data-sticky-toolbar]");
  const list = bar?.parentElement?.querySelector<HTMLElement>(`[${PHASE_LIST_ATTR}]`);
  if (!bar || !list) return null;
  const barBottom = bar.getBoundingClientRect().bottom;
  if (list.getBoundingClientRect().top >= barBottom) return null;
  for (const card of list.querySelectorAll<HTMLElement>(`[${OPEN_CARD_ATTR}]`)) {
    if (card.getClientRects().length > 0 && card.getBoundingClientRect().bottom > barBottom) return card;
  }
  return null;
}

export function CardOpenProvider({
  page,
  members,
  defaults: initialDefaults,
  children,
}: {
  page: CardPage;
  /** Every card's key, in page order. */
  members: readonly string[];
  /** Open while nothing is stored: where to continue, worked out on the server. */
  defaults: readonly string[];
  children: React.ReactNode;
}) {
  const f = useFilter();
  const { storageKey, noun, autoKey, notDoneOpens = false, codec } = CARD_PAGES[page];
  const rawStored = useStoredList(storageKey);
  const stored = rawStored && codec ? codec.decode(rawStored) : rawStored;
  const readCards = () => {
    const raw = readStoredList(storageKey);
    return raw && codec ? codec.decode(raw) : raw;
  };
  const writeCards = (open: readonly string[]) => writeStoredList(storageKey, codec ? codec.encode(open) : open);
  // Fixed for the page view (22.3): the default depends on ticks, and a tick that completes the open
  // card must not close it under the person's thumb.
  const [defaults] = useState(initialDefaults);
  // The person's clicks (and Collapse all / Expand all) under the filter they were made in.
  const [choices, setChoices] = useState<{ key: string; open: Readonly<Record<string, boolean>> } | null>(null);
  const [message, setMessage] = useState("");

  const isOpen = (member: string) =>
    phaseOpen({
      member,
      stored,
      defaults,
      forced: notDoneOpens ? f.active && f.visibility.sections.has(member) : f.visibility.openSections.has(member),
      choice: choices?.key === f.key ? choices.open[member] : undefined,
    });
  const isShown = (member: string) => !f.provided || f.visibility.sections.has(member);
  const master = phaseMaster(members.filter(isShown).map((m) => ({ open: isOpen(m) })));

  function store(member: string, open: boolean) {
    const key = f.key;
    setChoices((prev) => ({ key, open: { ...(prev?.key === key ? prev.open : {}), [member]: open } }));
    // Read storage now, not the rendered list: a deep link's reveal can run before it has rendered.
    writeCards(withMember(readCards() ?? defaults, member, open));
    setMessage("");
  }

  // A deep link to a row inside a card (ScrollToHash). A layout effect, so the listener is there
  // before any passive effect, ScrollToHash's included, runs in the same commit.
  const onReveal = useEffectEvent((member: string) => {
    if (members.includes(member)) store(member, true);
  });
  useLayoutEffect(() => {
    const listener = (e: Event) => {
      const detail = (e as CustomEvent<RevealDetail>).detail;
      if (detail?.storageKey === storageKey) onReveal(detail.member);
    };
    window.addEventListener(REVEAL_EVENT, listener);
    return () => window.removeEventListener(REVEAL_EVENT, listener);
  }, [storageKey]);

  // A phase that has just become current opens once on this device (22.3, 22.14 question 2).
  const current = defaults[0];
  useEffect(() => {
    if (!autoKey || !current) return;
    const next = autoOpenPhase(readStoredList(storageKey), readStoredList(autoKey), current);
    if (!next) return;
    if (next.stored) writeStoredList(storageKey, next.stored);
    writeStoredList(autoKey, next.auto);
  }, [autoKey, storageKey, current]);

  const value: CardOpenValue = {
    isOpen,
    toggle: (member) => store(member, !isOpen(member)),
    master,
    setAll(open, from) {
      const anchor = scrollAnchor(from);
      const key = f.key;
      setChoices({ key, open: Object.fromEntries(members.map((m) => [m, open])) });
      writeCards(allPhasesStored(members, open));
      setMessage(`All ${noun} ${open ? "expanded" : "collapsed"}.`);
      // Keep the card the person was reading just under the bar, once the change has rendered.
      if (anchor) requestAnimationFrame(() => anchor.scrollIntoView({ block: "start" }));
    },
    message,
    noun,
  };

  return <CardOpenContext value={value}>{children}</CardOpenContext>;
}

export function useCardOpen(): CardOpenValue {
  const ctx = use(CardOpenContext);
  if (!ctx) throw new Error("useCardOpen needs a CardOpenProvider");
  return ctx;
}
