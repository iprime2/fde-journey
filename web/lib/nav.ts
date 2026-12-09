// Which sections show in the navigation and on Home (design spec 3.5 and 5). Pure functions, safe
// to import anywhere, client components included.
import type { SectionChoices, SwitchableSection } from "./access-types";

/**
 * The section pages, in today's tab order. Home is always first; Home, Roadmap and Courses have
 * no switch (always shown). Courses sits after Certifications, so the phone bar of the owner and
 * of new users (Home and their first three sections) stays as it was. The learning log (M10,
 * design spec 13.2) comes right after Home, so the sidebar shows it after Insights (which the nav
 * components place after Home); it never takes a phone bar cell (phoneSplit).
 */
export const NAV_HREFS = ["/", "/log", "/roadmap", "/reading", "/scaler", "/certs", "/courses", "/projects", "/career", "/jobs"] as const;
export type NavHref = (typeof NAV_HREFS)[number];

/** Always shown: no Settings switch and nothing stored. */
const ALWAYS_SHOWN: ReadonlySet<NavHref> = new Set(["/", "/roadmap", "/courses"]);

const SECTION_OF: Record<Exclude<NavHref, "/" | "/courses">, keyof SectionChoices> = {
  "/roadmap": "roadmap",
  "/reading": "reading",
  "/scaler": "scaler",
  "/certs": "certs",
  "/projects": "projects",
  "/career": "career",
  "/jobs": "jobs",
  "/log": "log",
};

/** Section names as Settings and the hidden-section banner say them. */
export const SECTION_LABELS: Record<keyof SectionChoices, string> = {
  roadmap: "Roadmap",
  reading: "Reading",
  scaler: "Scaler course",
  certs: "Certifications",
  projects: "Projects",
  career: "Career",
  jobs: "Jobs",
  log: "Learning log",
};

/**
 * Shorter names for the first-visit sentence ("Want Scaler, Projects, Career or Jobs too?"; design
 * spec 11.15.2 settles "Jobs").
 */
const SHORT_LABELS: Record<SwitchableSection, string> = {
  reading: "Reading",
  scaler: "Scaler",
  certs: "Certifications",
  projects: "Projects",
  career: "Career",
  jobs: "Jobs",
  /** M10 (design spec 13.2): "Want Scaler, Projects, Career, Jobs or the learning log too?" */
  log: "the learning log",
};

/** Every section on: the owner's default, and what shows while the choices can't be read. */
export const ALL_SECTIONS: SectionChoices = { roadmap: true, reading: true, scaler: true, certs: true, projects: true, career: true, jobs: true, log: true };

/** Home plus the visible sections, in order. Roadmap and Courses are always visible. */
export function visibleHrefs(choices: SectionChoices): NavHref[] {
  return NAV_HREFS.filter((href) => ALWAYS_SHOWN.has(href) || choices[SECTION_OF[href as keyof typeof SECTION_OF]]);
}

/** Shown in the More sheet only, never in the phone bar (design spec 13.2): the learning log. */
const NEVER_IN_BAR: ReadonlySet<NavHref> = new Set(["/log"]);

/**
 * The phone layout: Home and the first three visible sections in the bar, the rest in the More
 * sheet (design spec 3.5). The learning log never takes a bar cell: when shown, it is the sheet's
 * first section row (after Insights, which the sheet always shows first; design spec 13.2).
 */
export function phoneSplit(choices: SectionChoices): { bar: NavHref[]; more: NavHref[] } {
  const visible = visibleHrefs(choices);
  const barable = visible.filter((href) => !NEVER_IN_BAR.has(href));
  return { bar: barable.slice(0, 4), more: [...visible.filter((href) => NEVER_IN_BAR.has(href)), ...barable.slice(4)] };
}

/** The section (Settings switch) a page belongs to, or null for Home, Courses and other pages. */
export const sectionOfHref = (href: string): keyof SectionChoices | null =>
  Object.hasOwn(SECTION_OF, href) ? SECTION_OF[href as keyof typeof SECTION_OF] : null;

/** "A", "A or B", "A, B or C". */
export function orList(items: readonly string[]): string {
  if (items.length <= 1) return items.join("");
  return `${items.slice(0, -1).join(", ")} or ${items[items.length - 1]}`;
}

/**
 * The first-visit banner's extra sentence when any section is off (design spec 8): "Want Scaler,
 * Projects or Career too? Turn them on in" (then the Settings link). Null when every section is on.
 */
export function offSectionsPrompt(choices: SectionChoices): string | null {
  const off = (Object.keys(SHORT_LABELS) as (keyof typeof SHORT_LABELS)[]).filter((s) => !choices[s]).map((s) => SHORT_LABELS[s]);
  if (off.length === 0) return null;
  return `Want ${orList(off)} too? Turn ${off.length === 1 ? "it" : "them"} on in`;
}
