"use client";

// Which Roadmap phase cards are open (M22, design spec 22.3 and 22.5). One provider owns the
// stored list (`fde-open-phases`), the person's clicks under the current filter, the defaults
// (the current phase, from the server) and the phases a search or filter opens; the phase cards
// and the "Collapse all" / "Expand all" button read it. It also opens a phase for a deep link
// (revealPhase, from ScrollToHash) and, once per device, a phase that has just become current.
import { createContext, use, useEffect, useEffectEvent, useLayoutEffect, useState } from "react";
import {
  OPEN_PHASES_AUTO_KEY,
  OPEN_PHASES_KEY,
  PHASE_ATTR,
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

interface PhaseOpenValue {
  isOpen(member: string): boolean;
  toggle(member: string): void;
  master: { action: PhaseMasterAction; label: string; disabled: boolean };
  /** Collapse all or Expand all; `from` is the button, to find the bar and the cards. */
  setAll(open: boolean, from: HTMLElement): void;
  /** "All phases collapsed." / "All phases expanded." after a master click; "" otherwise. */
  message: string;
}

const PhaseOpenContext = createContext<PhaseOpenValue | null>(null);

/**
 * The phase card to keep in place when every card opens or closes (design spec 22.5): the first
 * shown card whose bottom edge is below the sticky bar's, once the person has scrolled into the
 * list. Null at the top of the page: nothing scrolls then.
 */
function scrollAnchor(from: HTMLElement): HTMLElement | null {
  const bar = from.closest<HTMLElement>("[data-sticky-toolbar]");
  const list = bar?.parentElement?.querySelector<HTMLElement>(`[${PHASE_LIST_ATTR}]`);
  if (!bar || !list) return null;
  const barBottom = bar.getBoundingClientRect().bottom;
  if (list.getBoundingClientRect().top >= barBottom) return null;
  for (const card of list.querySelectorAll<HTMLElement>(`[${PHASE_ATTR}]`)) {
    if (card.getClientRects().length > 0 && card.getBoundingClientRect().bottom > barBottom) return card;
  }
  return null;
}

export function PhaseOpenProvider({
  members,
  defaults: initialDefaults,
  children,
}: {
  /** Every phase card's key, in phase order. */
  members: readonly string[];
  /** Open while nothing is stored: the current phase, worked out on the server for the person's today. */
  defaults: readonly string[];
  children: React.ReactNode;
}) {
  const f = useFilter();
  const stored = useStoredList(OPEN_PHASES_KEY);
  // Fixed for the page view (22.3): after the roadmap ends the current phase depends on ticks, and a
  // tick that completes the open phase must not close it under the person's thumb.
  const [defaults] = useState(initialDefaults);
  // The person's clicks (and Collapse all / Expand all) under the filter they were made in.
  const [choices, setChoices] = useState<{ key: string; open: Readonly<Record<string, boolean>> } | null>(null);
  const [message, setMessage] = useState("");

  const isOpen = (member: string) =>
    phaseOpen({
      member,
      stored,
      defaults,
      forced: f.visibility.openSections.has(member),
      choice: choices?.key === f.key ? choices.open[member] : undefined,
    });
  const isShown = (member: string) => !f.provided || f.visibility.sections.has(member);
  const master = phaseMaster(members.filter(isShown).map((m) => ({ open: isOpen(m) })));

  function store(member: string, open: boolean) {
    const key = f.key;
    setChoices((prev) => ({ key, open: { ...(prev?.key === key ? prev.open : {}), [member]: open } }));
    // Read storage now, not the rendered list: a deep link's reveal can run before it has rendered.
    writeStoredList(OPEN_PHASES_KEY, withMember(readStoredList(OPEN_PHASES_KEY) ?? defaults, member, open));
    setMessage("");
  }

  // A deep link to a row inside a phase (ScrollToHash). A layout effect, so the listener is there
  // before any passive effect, ScrollToHash's included, runs in the same commit.
  const onReveal = useEffectEvent((member: string) => {
    if (members.includes(member)) store(member, true);
  });
  useLayoutEffect(() => {
    const listener = (e: Event) => {
      const detail = (e as CustomEvent<RevealDetail>).detail;
      if (detail?.storageKey === OPEN_PHASES_KEY) onReveal(detail.member);
    };
    window.addEventListener(REVEAL_EVENT, listener);
    return () => window.removeEventListener(REVEAL_EVENT, listener);
  }, []);

  // A phase that has just become current opens once on this device (22.3, 22.14 question 2).
  const current = defaults[0];
  useEffect(() => {
    if (!current) return;
    const next = autoOpenPhase(readStoredList(OPEN_PHASES_KEY), readStoredList(OPEN_PHASES_AUTO_KEY), current);
    if (!next) return;
    if (next.stored) writeStoredList(OPEN_PHASES_KEY, next.stored);
    writeStoredList(OPEN_PHASES_AUTO_KEY, next.auto);
  }, [current]);

  const value: PhaseOpenValue = {
    isOpen,
    toggle: (member) => store(member, !isOpen(member)),
    master,
    setAll(open, from) {
      const anchor = scrollAnchor(from);
      const key = f.key;
      setChoices({ key, open: Object.fromEntries(members.map((m) => [m, open])) });
      writeStoredList(OPEN_PHASES_KEY, allPhasesStored(members, open));
      setMessage(open ? "All phases expanded." : "All phases collapsed.");
      // Keep the card the person was reading just under the bar, once the change has rendered.
      if (anchor) requestAnimationFrame(() => anchor.scrollIntoView({ block: "start" }));
    },
    message,
  };

  return <PhaseOpenContext value={value}>{children}</PhaseOpenContext>;
}

export function usePhaseOpen(): PhaseOpenValue {
  const ctx = use(PhaseOpenContext);
  if (!ctx) throw new Error("usePhaseOpen needs a PhaseOpenProvider");
  return ctx;
}
