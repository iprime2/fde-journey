// Numbers for the Home tiles, the current-phase panel and the navigation counts. Same rules as
// the tracker. Pure functions; every id comes from lib/ids.ts.
import { COURSES } from "@/content/courses";
import { LABS } from "@/content/labs";
import { STAGES, type Stage } from "@/content/stages";
import type { Course, TrackerContent } from "@/content/types";
import { EMPTY_PUBLISHED, type PublishedContent, addedReadingIds, addedResourceIds } from "@/lib/content-items";
import { formatRange } from "@/lib/dates";
import { bookId, careerId, courseId, paperId, projectTaskId, resourceId, scalerClassId } from "@/lib/ids";
import { type ProgressMap, countDone, isDone } from "@/lib/progress";
import { type StartedItems, startedItems } from "@/lib/started";
import { type ChipState, pickCurrentPhase } from "@/lib/status";
import { type TimelineKind, certStepIds, entryComplete, entryPassed, inOptionalPhase, nextOptional, roadmapTimeline, savedCompletionText, timelineChip, visibleTaskIds } from "@/lib/timeline";
import type { TimeZone } from "@/lib/time-zone";
import { courseFacts, currentModuleNumber } from "@/lib/views";

export interface Fraction {
  done: number;
  total: number;
}

export const percent = (f: Fraction) => (f.total ? Math.round((f.done / f.total) * 100) : 0);

const fraction = (progress: ProgressMap, ids: readonly string[]): Fraction => ({ done: countDone(progress, ids), total: ids.length });

const moduleIds = (m: TrackerContent["scaler"][number]) => m.classes.map((_, j) => scalerClassId(m.n, j));
/** A certification's visible steps in display order (M23): the last one is the exam. */
const certIds = (c: TrackerContent, i: number) => certStepIds(c.certs[i], i, c.retired);
const projectIds = (c: TrackerContent, i: number) => c.projects[i].tasks.map((_, j) => projectTaskId(i, j));
/** Each required project's step ids: an optional project (M39) is in no total. Ids follow the array position, so the index comes before the filter. */
const requiredProjects = (c: TrackerContent) => c.projects.flatMap((p, i) => (p.optional ? [] : [projectIds(c, i)]));

/** Roadmap tasks only (l ids, retired ones and an optional phase's, M29, left out): what the tracker calls technical learning. */
export const learningIds = (c: TrackerContent) => c.phases.flatMap((p) => visibleTaskIds(c, p)).filter((id) => !inOptionalPhase(c, id));
const countedResources = <T>(c: TrackerContent, byTask: Readonly<Record<string, T>>) => Object.entries(byTask).filter(([taskId]) => !inOptionalPhase(c, taskId));
export const careerIds = (c: TrackerContent) => c.career.map((_, i) => careerId(i));
export const scalerIds = (c: TrackerContent) => c.scaler.flatMap(moduleIds);
/** Learning resources, an optional phase's (M29) left out. */
export const resourceIds = (c: TrackerContent) =>
  countedResources(c, c.resources).flatMap(([taskId, g]) => g.items.map((_, k) => resourceId(taskId, k)));
export const readingIds = (c: TrackerContent) => [...c.papers.map((_, i) => paperId(i)), ...c.books.map((_, i) => bookId(i))];
/** Courses & badges (cr ids), from content/courses.ts rather than the tracker content. */
export const courseIds = (courses: readonly Course[] = COURSES) => courses.map((_, i) => courseId(i));

/** Roadmap milestones: visible tasks, visible certification steps, required projects' steps and career milestones. */
export const milestoneIds = (c: TrackerContent) => [
  ...learningIds(c),
  ...c.certs.flatMap((_, i) => certIds(c, i)),
  ...requiredProjects(c).flat(),
  ...careerIds(c),
];

/** A certification is passed when its exam step (the last step in display order, M23) is ticked. */
export const certsPassed = (c: TrackerContent, progress: ProgressMap): Fraction => ({
  done: c.certs.filter((_, i) => isDone(progress, certIds(c, i).at(-1) ?? "")).length,
  total: c.certs.length,
});

/** A project is complete when every step is ticked. Required projects only (M39). */
export const projectsComplete = (c: TrackerContent, progress: ProgressMap): Fraction => {
  const projects = requiredProjects(c);
  return { done: projects.filter((ids) => ids.every((id) => isDone(progress, id))).length, total: projects.length };
};

export type SectionKey = "roadmap" | "reading" | "scaler" | "certs" | "courses" | "projects" | "career";

/**
 * The counts beside each navigation item (the tracker's tab counts). Published admin papers and
 * books (M6a, `added`) count in Reading like the code ones.
 */
export function navCounts(c: TrackerContent, progress: ProgressMap, added: PublishedContent = EMPTY_PUBLISHED): Record<SectionKey, Fraction> {
  return {
    roadmap: fraction(progress, learningIds(c)),
    reading: fraction(progress, [...readingIds(c), ...addedReadingIds(added)]),
    scaler: fraction(progress, scalerIds(c)),
    certs: certsPassed(c, progress),
    courses: fraction(progress, courseIds()),
    projects: projectsComplete(c, progress),
    career: fraction(progress, careerIds(c)),
  };
}

export interface TileModel {
  key: string;
  /** "42%" or "3/57". */
  value: string;
  /** For screen readers: "3 of 57 done". */
  valueLabel: string;
  label: string;
  percent: number;
  href: "/roadmap" | "/scaler" | "/certs" | "/courses" | "/projects";
}

export interface NowModel {
  /**
   * The current timeline entry (M23, design spec 23.9): a numbered phase, a certification phase or
   * a badge phase. `label` is its Roadmap title; `kind` names what its count counts; `completion`
   * is its Roadmap card's completion line, only when finished (M28, section 25).
   */
  phase: { key: string; kind: TimelineKind; label: string; range: string; chip: ChipState; completion?: string } & Fraction;
  /**
   * Every task, step (in order) or core badge of the entry not yet done. Today cuts it to three, once
   * what is planned for today is out (lib/today-card.ts). `inProgress` (M9, design spec 12.11):
   * In progress, by its own mark or its resources or labs (M40, lib/started.ts).
   */
  open: { id: string; title: string; inProgress: boolean }[];
  /** The optional phase and its open tasks, only once every required entry is complete (M29, design spec 26). */
  optionalNext?: { label: string; open: string[] };
  module: { n: number; title: string; sub: string; nextClass: { id: string; title: string } | null } & Fraction;
}

export interface DashboardModel {
  tiles: TileModel[];
  now: NowModel;
  /** Anything saved at all: any tick, note, link or In progress mark (M40). A star alone isn't. */
  hasProgress: boolean;
}

const tile = (key: string, f: Fraction, label: string, href: TileModel["href"]): TileModel => ({
  key,
  value: `${f.done}/${f.total}`,
  valueLabel: `${f.done} of ${f.total} done`,
  label,
  percent: percent(f),
  href,
});

/** Courses done, with the badges earned in the label ("Courses done · 2 badges earned"). */
function coursesTile(progress: ProgressMap): TileModel {
  const f = courseFacts(COURSES, progress);
  const badges = `${f.badgesEarned} ${f.badgesEarned === 1 ? "badge" : "badges"} earned`;
  return tile("courses", { done: f.done, total: f.total }, `Courses done · ${badges}`, "/courses");
}

/** What the phase panel picks from besides the tracker content (M23): the stages, the courses, and whether Certifications is on. */
export interface TimelineInput {
  stages: readonly Stage[];
  courses: readonly Course[];
  certs: boolean;
}

const ALL_STAGES: TimelineInput = { stages: STAGES, courses: COURSES, certs: true };

/** An item's title for "Up next": a task's, a step's or a course's. */
function titleOf(c: TrackerContent, courses: readonly Course[], id: string): string {
  let m = /^l(\d+)-(\d+)$/.exec(id);
  if (m) return c.phases.find((p) => p.n === Number(m![1]))?.tasks[Number(m[2]) - 1]?.[0] ?? id;
  m = /^c(\d+)-(\d+)$/.exec(id);
  if (m) return c.certs[Number(m[1]) - 1]?.tasks[Number(m[2]) - 1] ?? id;
  m = /^cr(\d+)$/.exec(id);
  return (m && courses[Number(m[1]) - 1]?.title) || id;
}

/**
 * Home's tiles and panel. Published admin resources (M6a, `added`) count in the resources tile.
 * The panel shows the current timeline entry (M23): certification phases only while `timeline.certs`.
 * `zone` is the person's, for the day a finished entry was completed (M28). `started` is what is In
 * progress (M40); left out, it is worked out from the same content and progress.
 */
export function dashboardModel(
  c: TrackerContent,
  progress: ProgressMap,
  todayIso: string,
  zone: TimeZone,
  added: PublishedContent = EMPTY_PUBLISHED,
  timeline: TimelineInput = ALL_STAGES,
  started: StartedItems = startedItems(c, LABS, timeline.stages, added, progress),
): DashboardModel {
  const milestones = fraction(progress, milestoneIds(c));
  const moduleN = currentModuleNumber(c, progress);
  const mod = c.scaler.find((m) => m.n === moduleN) ?? c.scaler[c.scaler.length - 1];
  const tiles: TileModel[] = [
    {
      key: "milestones",
      value: `${percent(milestones)}%`,
      valueLabel: `${percent(milestones)}%`,
      label: `${milestones.done} of ${milestones.total} roadmap milestones`,
      percent: percent(milestones),
      href: "/roadmap",
    },
    tile("learning", fraction(progress, learningIds(c)), "Technical learning", "/roadmap"),
    tile("resources", fraction(progress, [...resourceIds(c), ...addedResourceIds({ ...added, resources: Object.fromEntries(countedResources(c, added.resources)) })]), "Learning resources studied", "/roadmap"),
    tile("scaler", fraction(progress, scalerIds(c)), "Scaler classes", "/scaler"),
    tile("certs", certsPassed(c, progress), "Certifications passed", "/certs"),
    coursesTile(progress),
    tile("projects", projectsComplete(c, progress), "Portfolio projects complete", "/projects"),
  ];

  const done = (id: string) => isDone(progress, id);
  const entries = roadmapTimeline(c, timeline.stages, timeline.courses, { certs: timeline.certs });
  const phase = pickCurrentPhase(entries, todayIso, (e) => entryComplete(e, done));
  const optional = nextOptional(entries, done);
  const ids = phase.counted;
  const completion = savedCompletionText(phase, progress, zone, todayIso);
  const phaseDone = fraction(progress, ids);
  const open = ids.filter((id) => !done(id)).map((id) => ({ id, title: titleOf(c, timeline.courses, id), inProgress: started.has(id) }));
  const mIds = moduleIds(mod);
  const nextClassIndex = mIds.findIndex((id) => !isDone(progress, id));

  return {
    tiles,
    now: {
      phase: {
        key: phase.key,
        kind: phase.kind,
        label: phase.label,
        range: formatRange(phase.start, phase.end),
        chip: timelineChip(phase, todayIso, phaseDone.done, phaseDone.total, entryPassed(phase, done)),
        ...(completion ? { completion } : {}),
        ...phaseDone,
      },
      open,
      ...(optional ? { optionalNext: { label: optional.label, open: optional.counted.filter((id) => !done(id)) } } : {}),
      module: {
        n: mod.n,
        title: mod.title,
        sub: mod.sub,
        nextClass: nextClassIndex >= 0 ? { id: mIds[nextClassIndex], title: mod.classes[nextClassIndex] } : null,
        ...fraction(progress, mIds),
      },
    },
    hasProgress: [...progress.values()].some((p) => p.done || p.note !== "" || p.link !== "" || p.startedAt !== null),
  };
}
