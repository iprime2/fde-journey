// Which Scaler modules, resource lists, Labs groups, phase groups and roadmap phases are open,
// remembered on the device in localStorage: modules and resource lists under the tracker's keys,
// Labs groups, the phases' "Certifications & badges" groups and the phase cards themselves (app
// only, M20, M21 and M22) under their own. Pure helpers; the browser side is
// components/useStoredList.ts and components/PhaseOpenProvider.tsx.

/** JSON array of module numbers, e.g. [1, 3]. */
export const OPEN_MODULES_KEY = "fde-open-modules";
/** JSON array of roadmap task ids whose resource list is open, e.g. ["l1-1"]. */
export const OPEN_RESOURCES_KEY = "fde-open-res";
/**
 * JSON array of roadmap task ids whose Labs group is open, e.g. ["l2-5"] (M20, design spec 20.2).
 * App only, and kept apart from OPEN_RESOURCES_KEY, which keeps meaning resource lists.
 */
export const OPEN_LABS_KEY = "fde-open-labs";
/**
 * JSON array of phase card keys whose "Certifications & badges" group is open, e.g. ["phase-4"]
 * (M21, design spec 21.4). App only, never in the tracker.
 */
export const OPEN_PHASE_EXTRAS_KEY = "fde-open-phase-extras";
/**
 * JSON array of roadmap phase card keys that are open, e.g. ["phase-3", "phase-6"] (M22, design
 * spec 22.3). App only, never in the tracker. Apart from OPEN_PHASE_EXTRAS_KEY, which keeps
 * meaning the groups inside the phases.
 */
export const OPEN_PHASES_KEY = "fde-open-phases";
/**
 * JSON array of the phase card keys this device has already opened by itself because they became
 * the current phase, e.g. ["phase-3"] (M22, design spec 22.3): each is opened once, so closing it
 * again sticks. App only.
 */
export const OPEN_PHASES_AUTO_KEY = "fde-open-phases-auto";

/** Marks the Roadmap's list of phase cards, so the master button can find the cards next to its toolbar (M22). */
export const PHASE_LIST_ATTR = "data-phase-list";
/** On each Roadmap phase card's <section>: its key ("phase-3") (M22). */
export const PHASE_ATTR = "data-phase";

/** The stored list as strings, or null when nothing (or nothing valid) is stored. */
export function parseStoredList(raw: string | null): string[] | null {
  if (raw === null) return null;
  try {
    const value: unknown = JSON.parse(raw);
    if (!Array.isArray(value)) return null;
    return value.filter((v) => typeof v === "string" || typeof v === "number").map(String);
  } catch {
    return null;
  }
}

/** The list with `member` added or removed, without duplicates. */
export function withMember(list: readonly string[], member: string, present: boolean): string[] {
  const rest = list.filter((m) => m !== member);
  return present ? [...rest, member] : rest;
}

/**
 * Open or closed when no search or filter is active. With nothing stored yet, the default
 * applies (the current module open, everything else closed); after that the stored choice wins.
 */
export const isStoredOpen = (stored: readonly string[] | null, member: string, defaultOpen: boolean) =>
  stored === null ? defaultOpen : stored.includes(member);

/**
 * One roadmap phase card open or closed (M22, design spec 22.3 and 22.5). In order: the person's
 * click (or Collapse all / Expand all) under the current filter; open while a search or filter
 * shows a row inside it (`forced`, never stored); else the stored list, or the defaults (the
 * current phase) while nothing is stored.
 */
export function phaseOpen({
  member,
  stored,
  defaults,
  forced,
  choice,
}: {
  member: string;
  stored: readonly string[] | null;
  defaults: readonly string[];
  forced: boolean;
  /** The person's choice for this phase under the current filter, if any. */
  choice?: boolean;
}): boolean {
  if (choice !== undefined) return choice;
  return forced || isStoredOpen(stored, member, defaults.includes(member));
}

export type PhaseMasterAction = "collapse" | "expand";

/**
 * The master button (design spec 22.5): "Collapse all" while any phase shown on the page is open,
 * else "Expand all"; disabled (as "Expand all") when the filter shows no phase.
 */
export function phaseMaster(shown: ReadonlyArray<{ open: boolean }>): { action: PhaseMasterAction; label: string; disabled: boolean } {
  if (shown.length === 0) return { action: "expand", label: "Expand all", disabled: true };
  return shown.some((p) => p.open)
    ? { action: "collapse", label: "Collapse all", disabled: false }
    : { action: "expand", label: "Expand all", disabled: false };
}

/** What Collapse all ([]) or Expand all (every phase, in phase order) stores. */
export const allPhasesStored = (members: readonly string[], open: boolean): string[] => (open ? [...members] : []);

/**
 * When a new phase becomes current (design spec 22.3, lead's choice 22.14 question 2): the first
 * time this device sees `current` as the current phase, it opens once (added to the stored list,
 * when anything is stored) and is remembered under OPEN_PHASES_AUTO_KEY, so closing it again
 * sticks. Null when there is nothing to write. With nothing stored the default already shows it
 * open; it is still remembered, so a later close is never undone.
 */
export function autoOpenPhase(
  stored: readonly string[] | null,
  auto: readonly string[] | null,
  current: string,
): { stored: string[] | null; auto: string[] } | null {
  if (auto?.includes(current)) return null;
  return {
    stored: stored === null || stored.includes(current) ? null : [...stored, current],
    auto: [...(auto ?? []), current],
  };
}
