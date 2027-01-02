// Stars and In progress (M9, design spec 12): what Home's "Starred" card (12.11) and Insights' "In
// progress" card (12.8) list. Pure functions, safe to import anywhere; the caller passes the content,
// the published admin items, the person's shown sections, their saved progress and the time.
//
// Rules:
// - Only items the person can see count: sections they show (`sections`, lib/sections.ts
//   effectiveSections, where Scaler is already off while locked), admin-added items only while
//   published (`added`), and only ids the content knows. Roadmap and Courses & badges always show;
//   learning resources belong to the Roadmap.
// - Starred: open items first, then done ones; inside each, the most recently starred first.
// - In progress: per group, oldest start first, so stale items lead; no known start last. Done items
//   never count. What is In progress comes from lib/started.ts, tasks with started resources included (M40).
// - Ties keep content order: each page's own order, pages in navigation order.
import { TASK_RESOURCES_FROM } from "@/content/resources-from";
import { type CertStage, STAGES, type Stage, stageLabel } from "@/content/stages";
import type { Course, Labs, TrackerContent } from "@/content/types";
import type { SectionChoices } from "./access-types";
import { EMPTY_PUBLISHED, type PublishedContent } from "./content-items";
import { dateIn, daysBetween } from "./dates";
import { bookId, careerId, certsInDisplayOrder, courseId, labId, paperId, phaseTaskId, projectTaskId, resourceId, scalerClassId } from "./ids";
import { certStepIds } from "./timeline";
import { type ProgressMap, isStarred } from "./progress";
import { type StartedItems, oldestFirst } from "./started";
import { DEFAULT_TIME_ZONE, type TimeZone } from "./time-zone";
import { mergeByWeek } from "./views";

/** The section page an item lives on. */
export type MarkPage = "roadmap" | "reading" | "scaler" | "certs" | "courses" | "projects" | "career";

/** Section pages in navigation order (lib/nav.ts NAV_HREFS). */
export const MARK_PAGES: readonly MarkPage[] = ["roadmap", "reading", "scaler", "certs", "courses", "projects", "career"];

/** Page names, as the navigation says them. */
export const PAGE_LABELS: Record<MarkPage, string> = {
  roadmap: "Roadmap",
  reading: "Reading",
  scaler: "Scaler course",
  certs: "Certifications",
  courses: "Courses & badges",
  projects: "Projects",
  career: "Career",
};

/** The Insights card's groups (12.8). */
export type MarkGroup = "courses" | "certs" | "tasks" | "resources" | "scaler" | "reading" | "projects" | "career";

/** The Insights card's group order: the owner's order, then the remaining sections in navigation order. */
export const MARK_GROUPS: readonly MarkGroup[] = ["courses", "certs", "tasks", "resources", "scaler", "reading", "projects", "career"];

/** Group headings on the Insights card. */
export const GROUP_LABELS: Record<MarkGroup, string> = {
  courses: "Courses & badges",
  certs: "Certifications",
  tasks: "Roadmap tasks",
  resources: "Learning resources",
  scaler: "Scaler classes",
  reading: "Reading",
  projects: "Projects",
  career: "Career",
};

const PAGE_OF_GROUP: Record<MarkGroup, MarkPage> = {
  courses: "courses",
  certs: "certs",
  tasks: "roadmap",
  resources: "roadmap",
  scaler: "scaler",
  reading: "reading",
  projects: "projects",
  career: "career",
};

/** The setting that shows each page; null for pages with no switch. */
const SECTION_OF_PAGE: Record<MarkPage, keyof SectionChoices | null> = {
  roadmap: null,
  reading: "reading",
  scaler: "scaler",
  certs: "certs",
  courses: null,
  projects: "projects",
  career: "career",
};

/** One item that can be starred or In progress, and where it is. */
export interface MarkableItem {
  id: string;
  title: string;
  page: MarkPage;
  group: MarkGroup;
  /**
   * Home's place line, without the state (12.11): "Roadmap · Phase 2", "Roadmap · Phase 2 ·
   * learning resource", "Reading · Paper", "Scaler course · Module 3", "Certifications · {name}",
   * "Courses & badges", "Projects · {name}", "Career".
   */
  homePlace: string;
  /**
   * Insights' place line, without the age (12.8), or "" for Courses & badges and Career: "{name}",
   * "Phase 2", "Phase 2 · {task title}", "Module 3", "Paper" or "Book".
   */
  insightsPlace: string;
  /** The row on its page: "/roadmap#item-l2-1". */
  href: string;
}

const item = (id: string, title: string, group: MarkGroup, homePlace: string, insightsPlace: string): MarkableItem => {
  const page = PAGE_OF_GROUP[group];
  return { id, title, page, group, homePlace, insightsPlace, href: `/${page}#item-${id}` };
};

/** "l2-5" → 2 (the phase of a roadmap task id), or null. */
const phaseOfTask = (taskId: string) => {
  const m = /^l(\d+)-\d+$/.exec(taskId);
  return m ? Number(m[1]) : null;
};

/**
 * Every item the person can see, in content order (pages in navigation order, each page in its own
 * order; a task's learning resources right after it, code ones then published admin ones, then its
 * labs). A lab (M19, design spec 20) sits with the Roadmap tasks under its own title; `labs` (the app
 * passes content/labs.ts LABS) lists them; `{}` gives none.
 */
export function listMarkableItems(
  c: TrackerContent,
  courses: readonly Course[],
  sections: SectionChoices,
  labs: Labs,
  added: PublishedContent = EMPTY_PUBLISHED,
  stages: readonly Stage[] = STAGES,
  resourcesFrom: Readonly<Record<string, string>> = TASK_RESOURCES_FROM,
): MarkableItem[] {
  /**
   * The certification phase that shows a retired task's learning resources under its step 1 (M23,
   * design spec 23.4, `resourcesFrom`), or undefined. Certification phases show only while the
   * person's Certifications section is on.
   */
  const stageShowing = (taskId: string): CertStage | undefined =>
    sections.certs === true ? stages.find((s): s is CertStage => s.kind === "cert" && s.resourcesFrom === taskId) : undefined;
  const shows = (page: MarkPage) => {
    const key = SECTION_OF_PAGE[page];
    return key === null || sections[key] === true;
  };
  const out: MarkableItem[] = [];
  const labTasks = new Set(c.labTasks);
  for (const page of MARK_PAGES) {
    if (!shows(page)) continue;
    switch (page) {
      case "roadmap":
        for (const phase of c.phases) {
          phase.tasks.forEach(([title], j) => {
            const taskId = phaseTaskId(phase.n, j);
            // A retired task (M23, design spec 23.2) is never offered and has no row to link to.
            // Its learning resources show under the certification step that took them, named by
            // that phase, and only while that phase shows; with no such phase they aren't offered.
            const retired = c.retired.includes(taskId);
            if (!retired) out.push(item(taskId, title, "tasks", `Roadmap · Phase ${phase.n}`, `Phase ${phase.n}`));
            const stage = retired ? stageShowing(taskId) : undefined;
            if (retired && !stage) return;
            const resourcePlace = (n: number) =>
              stage
                ? ([`Roadmap · ${stageLabel(stage)} · learning resource`, stageLabel(stage)] as const)
                : ([`Roadmap · Phase ${n} · learning resource`, `Phase ${n} · ${title}`] as const);
            // A task's own resources, then a retired task's that its list shows (M24, design spec
            // 24.2: l3-9's under l6-5), all placed where the list is.
            const from = retired ? undefined : resourcesFrom[taskId];
            for (const listId of from ? [taskId, from] : [taskId]) {
              c.resources[listId]?.items.forEach((r, k) => out.push(item(resourceId(listId, k), r.title, "resources", ...resourcePlace(phase.n))));
              for (const r of added.resources[listId] ?? []) {
                const n = listId === taskId ? phaseOfTask(r.taskId) : phase.n;
                if (n !== null) out.push(item(r.id, r.title, "resources", ...resourcePlace(n)));
              }
            }
            if (labTasks.has(taskId)) {
              (labs[taskId] ?? []).forEach((lab, k) => out.push(item(labId(taskId, k), lab.title, "tasks", `Roadmap · Phase ${phase.n}`, `Phase ${phase.n}`)));
            }
          });
        }
        break;
      case "reading": {
        // Papers in week order with the admin ones placed in their week, as on the page.
        const papers = mergeByWeek(
          c.papers.map((p, i) => ({ week: p.week, row: { id: paperId(i), title: p.title } })),
          added.papers.map((p) => ({ week: p.week, row: { id: p.id, title: p.title } })),
        );
        for (const p of papers) out.push(item(p.id, p.title, "reading", "Reading · Paper", "Paper"));
        c.books.forEach((b, i) => out.push(item(bookId(i), b.title, "reading", "Reading · Book", "Book")));
        for (const b of added.books) out.push(item(b.id, b.title, "reading", "Reading · Book", "Book"));
        break;
      }
      case "scaler":
        for (const m of c.scaler) m.classes.forEach((title, j) => out.push(item(scalerClassId(m.n, j), title, "scaler", `Scaler course · Module ${m.n}`, `Module ${m.n}`)));
        break;
      case "certs":
        // Steps in display order, retired ones left out (M23, design spec 23.3).
        for (const { cert, index } of certsInDisplayOrder(c)) {
          for (const id of certStepIds(cert, index, c.retired)) {
            out.push(item(id, cert.tasks[Number(id.split("-")[1]) - 1], "certs", `Certifications · ${cert.name}`, cert.name));
          }
        }
        break;
      case "courses":
        courses.forEach((course, i) => out.push(item(courseId(i), course.title, "courses", "Courses & badges", "")));
        break;
      case "projects":
        c.projects.forEach((p, i) => p.tasks.forEach((title, j) => out.push(item(projectTaskId(i, j), title, "projects", `Projects · ${p.name}`, p.name))));
        break;
      case "career":
        c.career.forEach((k, i) => out.push(item(careerId(i), k.title, "career", "Career", "")));
        break;
    }
  }
  return out;
}

// ---- Home: the Starred card (12.11)

/** Entries the card shows; past this, a line links to each page's Starred filter. */
export const STARRED_CAP = 8;

export interface StarredEntry extends MarkableItem {
  done: boolean;
  /** In progress and not done. */
  inProgress: boolean;
  /** ISO. */
  starredAt: string;
  /** `homePlace`, then " · Done" or " · In progress" when either is true. */
  place: string;
}

export interface StarredPageCount {
  page: MarkPage;
  /** "Roadmap". */
  label: string;
  count: number;
  /** "/roadmap?status=starred". */
  href: string;
}

export interface StarredCard {
  /** Up to the cap, in order. */
  entries: StarredEntry[];
  /** Starred items in shown sections (the Count's "of"). */
  total: number;
  /** Of those, how many are done (the Count's first number). */
  done: number;
  /**
   * Starred items per page, in navigation order, pages with none left out. The card shows them
   * ("All starred: Roadmap 9 · Reading 5") only when `total` > `entries.length`: past the cap, or
   * some are in Today.
   */
  pages: StarredPageCount[];
}

/**
 * Home's Starred card, or null when nothing in a shown section is starred (the card is hidden).
 * `inToday`: ids the Today card already lists (design spec 30.2). They count in `total`, `done` and
 * `pages` but aren't entries; when that leaves none, the card is hidden too. `started`: lib/started.ts.
 */
export function starredCard(items: readonly MarkableItem[], progress: ProgressMap, started: StartedItems, inToday: ReadonlySet<string> = new Set(), cap = STARRED_CAP): StarredCard | null {
  const starred: StarredEntry[] = [];
  for (const it of items) {
    const record = progress.get(it.id);
    if (!record || !isStarred(record)) continue;
    const done = record.done === true;
    const inProgress = started.has(it.id);
    const state = done ? " · Done" : inProgress ? " · In progress" : "";
    starred.push({ ...it, done, inProgress, starredAt: record.starredAt!, place: `${it.homePlace}${state}` });
  }
  if (starred.length === 0) return null;
  // Array sort is stable, so ties keep content order.
  const ordered = [...starred].sort((a, b) => Number(a.done) - Number(b.done) || Date.parse(b.starredAt) - Date.parse(a.starredAt));
  const pages = MARK_PAGES.map((page) => ({ page, label: PAGE_LABELS[page], count: starred.filter((s) => s.page === page).length, href: `/${page}?status=starred` })).filter(
    (p) => p.count > 0,
  );
  const entries = ordered.filter((s) => !inToday.has(s.id)).slice(0, Math.max(0, cap));
  if (entries.length === 0) return null;
  return { entries, total: starred.length, done: starred.filter((s) => s.done).length, pages };
}

// ---- Insights: the In progress card (12.8)

/** Entries per group; past this, "{n} more on {Page}". */
export const IN_PROGRESS_CAP = 3;
/** From this many days, an age is stale (`warn`): a roadmap phase is about 10 days. */
export const STALE_DAYS = 14;

export interface InProgressEntry extends MarkableItem {
  /** ISO: the first known start (lib/started.ts), or null when none is known. */
  since: string | null;
  /**
   * Whole days to today, in the person's zone: from the person's own mark when there is one, else
   * from `since`. 0 for a time in the future, null with no known start.
   */
  days: number | null;
  /** `days` >= STALE_DAYS, only for an item the person marked themselves (M40, design spec 32.4). */
  stale: boolean;
  /**
   * "started today", "started yesterday", "started 12 days ago"; for a task that is In progress only
   * through its resources or labs, "first activity 12 days ago". "" with no known start.
   */
  age: string;
}

export interface InProgressGroup {
  group: MarkGroup;
  /** "Roadmap tasks". */
  label: string;
  /** Items in progress in the group. */
  total: number;
  /** Up to the cap, oldest start first. */
  entries: InProgressEntry[];
  /** `total` minus the entries shown; 0 means no "more" line. */
  more: number;
  /** "/roadmap?status=in-progress". */
  moreHref: string;
  /** "2 more on Roadmap" (visible). */
  moreText: string;
  /** "2 more on Roadmap, in progress" (the link's name). */
  moreName: string;
}

const ageText = (what: string, days: number) => `${what} ${days <= 0 ? "today" : days === 1 ? "yesterday" : `${days} days ago`}`;

/** The age line: "started today", "started yesterday", "started 12 days ago". Negative counts as today. */
export const startedAge = (days: number): string => ageText("started", days);

/** The same for a task the person didn't mark themselves (M40): "first activity 12 days ago". */
export const firstActivityAge = (days: number): string => ageText("first activity", days);

/** Whole days from `startedAt` (ISO) to `nowMs`, by calendar dates in `zone`; never below 0. */
export function daysSince(startedAt: string, nowMs: number, zone: TimeZone = DEFAULT_TIME_ZONE): number {
  const started = Date.parse(startedAt);
  if (Number.isNaN(started)) return 0;
  return Math.max(0, daysBetween(dateIn(started, zone), dateIn(nowMs, zone)));
}

/**
 * Insights' In progress card: groups with at least one item, in MARK_GROUPS order. Empty when
 * nothing in a shown section is In progress (the card then shows its empty line).
 */
export function inProgressGroups(items: readonly MarkableItem[], started: StartedItems, nowMs: number, zone: TimeZone = DEFAULT_TIME_ZONE, cap = IN_PROGRESS_CAP): InProgressGroup[] {
  const byGroup = new Map<MarkGroup, InProgressEntry[]>();
  for (const it of items) {
    const state = started.get(it.id);
    if (!state) continue;
    const { since, own, ownAt } = state;
    // Their own mark has its own age: marking a task today is never stale because of an older resource.
    const from = own ? ownAt : since;
    const days = from === null ? null : daysSince(from, nowMs, zone);
    const age = days === null ? "" : own ? startedAge(days) : firstActivityAge(days);
    const list = byGroup.get(it.group) ?? [];
    list.push({ ...it, since, days, stale: own && days !== null && days >= STALE_DAYS, age });
    byGroup.set(it.group, list);
  }
  return MARK_GROUPS.flatMap((group) => {
    const list = byGroup.get(group);
    if (!list) return [];
    // Stable: equal start times keep content order.
    const ordered = [...list].sort((a, b) => oldestFirst(a.since, b.since));
    const entries = ordered.slice(0, Math.max(0, cap));
    const more = ordered.length - entries.length;
    const page = PAGE_LABELS[PAGE_OF_GROUP[group]];
    return [
      {
        group,
        label: GROUP_LABELS[group],
        total: ordered.length,
        entries,
        more,
        moreHref: `/${PAGE_OF_GROUP[group]}?status=in-progress`,
        moreText: `${more} more on ${page}`,
        moreName: `${more} more on ${page}, in progress`,
      },
    ];
  });
}
