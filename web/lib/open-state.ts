// Which cards, resource lists and Labs groups are open, remembered on the device in localStorage:
// Scaler modules and resource lists under the tracker's keys, everything else (app only) under its
// own. The cards of six pages open and close (Roadmap M22, the rest M34): CARD_PAGES says how each
// page stores them. M21's `fde-open-phase-extras` (the phases' "Certifications & badges" groups) is
// retired by M23: nothing reads or writes it. Pure helpers; the browser side is
// components/useStoredList.ts and components/CardOpenProvider.tsx.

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
 * JSON array of Roadmap card keys that are open, e.g. ["phase-3", "exam-aif-c01"] (M22, design
 * spec 22.3; certification and badge phases since M23, 23.8). App only, never in the tracker.
 * Values that aren't a card on the page are ignored.
 */
export const OPEN_PHASES_KEY = "fde-open-phases";
/**
 * JSON array of the phase card keys this device has already opened by itself because they became
 * the current phase, e.g. ["phase-3"] (M22, design spec 22.3): each is opened once, so closing it
 * again sticks. App only.
 */
export const OPEN_PHASES_AUTO_KEY = "fde-open-phases-auto";

/** JSON arrays of open card keys on the other section pages (M34, design spec 29.10). App only. */
export const OPEN_CERTS_KEY = "fde-open-certs";
export const OPEN_COURSES_KEY = "fde-open-courses";
export const OPEN_PROJECTS_KEY = "fde-open-projects";
export const OPEN_READING_KEY = "fde-open-reading";
/**
 * The Claude FDE path card on Courses & badges (M34): `["path"]` while open. Apart from
 * OPEN_COURSES_KEY, because it sits above the toolbar and "Collapse all" leaves it alone.
 */
export const OPEN_PATH_KEY = "fde-open-path";
export const PATH_MEMBER = "path";

/** Marks a page's list of cards, so the master button can find the cards next to its toolbar (named in M22). */
export const PHASE_LIST_ATTR = "data-phase-list";
/** On each Roadmap phase card's <section>: its key ("phase-3") (M22). */
export const PHASE_ATTR = "data-phase";
/** On every card the master button opens and closes, on all six pages: its key (M34). */
export const OPEN_CARD_ATTR = "data-open-card";

/** The pages whose cards open and close. */
export type CardPage = "roadmap" | "scaler" | "certs" | "courses" | "projects" | "reading";

export interface CardPageConfig {
  /** Where the open cards are stored. */
  storageKey: string;
  /** What the cards are called: "Collapse all {noun}", "All {noun} expanded." */
  noun: string;
  /** Cards that open by themselves once, when they become the default (the Roadmap's current phase). */
  autoKey?: string;
  /** "Not done" alone opens the cards it shows (Scaler, as before M34); elsewhere it opens none. */
  notDoneOpens?: boolean;
  /** Between card keys and what is stored, when they differ. */
  codec?: CardCodec;
}

export interface CardCodec {
  /** Stored values (as parseStoredList gives them) to card keys. */
  decode(stored: readonly string[]): string[];
  /** Card keys to the values to store. */
  encode(members: readonly string[]): (string | number)[];
}

/** Scaler stores module numbers, as the tracker did: [1, 3] is mod-1 and mod-3. Anything else is dropped. */
export const MODULE_CODEC: CardCodec = {
  decode: (stored) => stored.filter((v) => /^[0-9]+$/.test(v)).map((v) => `mod-${v}`),
  encode: (members) =>
    members.flatMap((m) => {
      const n = /^mod-([0-9]+)$/.exec(m);
      return n ? [Number(n[1])] : [];
    }),
};

/** How each page's cards are remembered (M34, design spec 29.10). By name, because functions can't cross from the server to the client. */
export const CARD_PAGES: Readonly<Record<CardPage, CardPageConfig>> = {
  roadmap: { storageKey: OPEN_PHASES_KEY, noun: "phases", autoKey: OPEN_PHASES_AUTO_KEY },
  scaler: { storageKey: OPEN_MODULES_KEY, noun: "modules", notDoneOpens: true, codec: MODULE_CODEC },
  certs: { storageKey: OPEN_CERTS_KEY, noun: "certifications" },
  courses: { storageKey: OPEN_COURSES_KEY, noun: "course groups" },
  projects: { storageKey: OPEN_PROJECTS_KEY, noun: "projects" },
  reading: { storageKey: OPEN_READING_KEY, noun: "reading lists" },
};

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
 * One card open or closed (M22, design spec 22.3 and 22.5; every section page M34). In order: the person's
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
 * The master button (design spec 22.5): "Collapse all" while any card shown on the page is open,
 * else "Expand all"; disabled (as "Expand all") when the filter shows none.
 */
export function phaseMaster(shown: ReadonlyArray<{ open: boolean }>): { action: PhaseMasterAction; label: string; disabled: boolean } {
  if (shown.length === 0) return { action: "expand", label: "Expand all", disabled: true };
  return shown.some((p) => p.open)
    ? { action: "collapse", label: "Collapse all", disabled: false }
    : { action: "expand", label: "Expand all", disabled: false };
}

/** What Collapse all ([]) or Expand all (every card, in page order) stores, as card keys. */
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
