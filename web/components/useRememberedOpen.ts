"use client";

// Open state for a remembered disclosure (Scaler modules, resource lists, Labs groups): the stored choice when
// no filter is active; forced open while a search or filter matches inside, until the owner
// closes it again.
import { useEffect, useEffectEvent, useState } from "react";
import { OPEN_LABS_KEY, OPEN_MODULES_KEY, OPEN_PHASES_KEY, OPEN_PHASE_EXTRAS_KEY, OPEN_RESOURCES_KEY, isStoredOpen, withMember } from "@/lib/open-state";
import { useFilter } from "./filter/FilterProvider";
import { readStoredList, useStoredList, writeStoredList } from "./useStoredList";

/**
 * The event that asks a remembered disclosure to open (ScrollToHash, for a link to one of its rows):
 * a resource list, a Scaler module (M9) or a Labs group (M20).
 */
export const REVEAL_EVENT = "fde:reveal";

export interface RevealDetail {
  storageKey: string;
  member: string;
}

function reveal(detail: RevealDetail) {
  window.dispatchEvent(new CustomEvent<RevealDetail>(REVEAL_EVENT, { detail }));
}

/** Opens the task's resource list and stores it as open, as a click would. */
export function revealResources(taskId: string) {
  reveal({ storageKey: OPEN_RESOURCES_KEY, member: taskId });
}

/** Opens the task's Labs group and stores it as open, as a click would (design spec 20.2). */
export function revealLabs(taskId: string) {
  reveal({ storageKey: OPEN_LABS_KEY, member: taskId });
}

/** Opens a phase's "Certifications & badges" group ("phase-6") and stores it as open, as a click would (M21, design spec 21.4). */
export function revealPhaseExtras(member: string) {
  reveal({ storageKey: OPEN_PHASE_EXTRAS_KEY, member });
}

/** Opens a Roadmap phase card ("phase-6") and stores it as open, as a click would (M22, design spec 22.6). */
export function revealPhase(member: string) {
  reveal({ storageKey: OPEN_PHASES_KEY, member });
}

/** Opens a Scaler module's card and stores it as open, as a click would (design spec 12.11). */
export function revealModule(moduleNumber: number) {
  reveal({ storageKey: OPEN_MODULES_KEY, member: String(moduleNumber) });
}

export function useRememberedOpen({
  storageKey,
  member,
  defaults,
  matchInside,
  asNumbers = false,
  revealable = false,
}: {
  storageKey: string;
  member: string;
  /** Members open before anything is stored (the current module; no resource lists or Labs groups). */
  defaults: readonly string[];
  /** A search or filter is active and something inside matches. */
  matchInside: boolean;
  /** Store members as numbers (module numbers, as the tracker did). */
  asNumbers?: boolean;
  /** Opens on revealResources, revealLabs or revealModule(member) (resource lists, Labs groups, Scaler modules). */
  revealable?: boolean;
}) {
  const f = useFilter();
  const stored = useStoredList(storageKey);
  // The owner's last click under the current filter wins over the defaults below.
  const [choice, setChoice] = useState<{ key: string; open: boolean } | null>(null);

  const storedOpen = isStoredOpen(stored, member, defaults.includes(member));
  const open = choice?.key === f.key ? choice.open : f.active ? matchInside || storedOpen : storedOpen;

  function store(nowOpen: boolean) {
    setChoice({ key: f.key, open: nowOpen });
    // Read storage now: on a full load a reveal runs before the stored list has rendered.
    const next = withMember(readStoredList(storageKey) ?? defaults, member, nowOpen);
    writeStoredList(storageKey, asNumbers ? next.map(Number) : next);
  }

  const toggle = () => store(!open);

  const onRevealed = useEffectEvent(() => store(true));
  useEffect(() => {
    if (!revealable) return;
    const onReveal = (e: Event) => {
      const detail = (e as CustomEvent<RevealDetail>).detail;
      if (detail?.storageKey === storageKey && detail.member === member) onRevealed();
    };
    window.addEventListener(REVEAL_EVENT, onReveal);
    return () => window.removeEventListener(REVEAL_EVENT, onReveal);
  }, [revealable, member, storageKey]);

  return { open, toggle };
}
