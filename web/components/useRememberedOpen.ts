"use client";

// Open state for a remembered disclosure (Scaler modules, resource lists): the stored choice when
// no filter is active; forced open while a search or filter matches inside, until the owner
// closes it again.
import { useEffect, useEffectEvent, useState } from "react";
import { isStoredOpen, withMember } from "@/lib/open-state";
import { useFilter } from "./filter/FilterProvider";
import { useStoredList, writeStoredList } from "./useStoredList";

/** The event that asks a resource list to open (ScrollToHash, for a link to one of its rows). */
const REVEAL_EVENT = "fde:reveal-resources";

/** Opens the task's resource list and stores it as open, as a click would. */
export function revealResources(taskId: string) {
  window.dispatchEvent(new CustomEvent<string>(REVEAL_EVENT, { detail: taskId }));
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
  /** Members open before anything is stored (the current module; no resource lists). */
  defaults: readonly string[];
  /** A search or filter is active and something inside matches. */
  matchInside: boolean;
  /** Store members as numbers (module numbers, as the tracker did). */
  asNumbers?: boolean;
  /** Opens on revealResources(member) (resource lists). */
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
    const next = withMember(stored ?? defaults, member, nowOpen);
    writeStoredList(storageKey, asNumbers ? next.map(Number) : next);
  }

  const toggle = () => store(!open);

  const reveal = useEffectEvent(() => store(true));
  useEffect(() => {
    if (!revealable) return;
    const onReveal = (e: Event) => {
      if ((e as CustomEvent<string>).detail === member) reveal();
    };
    window.addEventListener(REVEAL_EVENT, onReveal);
    return () => window.removeEventListener(REVEAL_EVENT, onReveal);
  }, [revealable, member]);

  return { open, toggle };
}
