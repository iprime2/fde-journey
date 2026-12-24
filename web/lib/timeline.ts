// The Roadmap's whole timeline (M23, design spec 23.4): the numbered phases (tracker PHASES) and the
// certification and badge phases (content/stages.ts), merged by start date. Everything that asks
// "which phase" reads it: the Roadmap, Home's phase panel, Insights' current phase, the first-visit
// open phase and the journey's first and last days. Pure functions.
import type { BadgeStage, Stage } from "@/content/stages";
import { stageLabel } from "@/content/stages";
import type { Cert, Course, Phase, TrackerContent } from "@/content/types";
import { dateIn, daysBetween, formatDate } from "./dates";
import { certTaskId, courseId, phaseTaskId } from "./ids";
import { type ProgressMap, isDone as isDoneIn } from "./progress";
import { type ChipState, OPTIONAL_CHIP, phaseChip, required } from "./status";
import type { TimeZone } from "./time-zone";

export type TimelineKind = "phase" | "cert" | "badges";

export interface TimelineEntry {
  kind: TimelineKind;
  /** "phase-3", "exam-aif-c01", "badges-claude": the card's open-state and filter key. */
  key: string;
  /** "Phase 3 · {title}", "Certification · AWS AI Practitioner (AIF-C01)", "Badges · Claude Academy". */
  label: string;
  /** ISO dates, inclusive. */
  start: string;
  end: string;
  /** What the head counts: the visible tasks, the steps in order, or the core badges. */
  counted: string[];
  /** A numbered phase's number. */
  n?: number;
  /** A certification phase's CERTS index. */
  cert?: number;
  /** A badge phase's optional badges: listed, never counted. */
  optional?: string[];
  /** An optional numbered phase (M29, design spec 26): shown, never current, behind, or in a total. */
  isOptional?: boolean;
}

/** An id the content keeps but never shows or counts (design spec 23.2). */
export const isRetired = (c: Pick<TrackerContent, "retired">, id: string) => c.retired.includes(id);

/** A numbered phase's task ids, retired tasks left out. */
export const visibleTaskIds = (c: Pick<TrackerContent, "retired">, phase: Pick<Phase, "n" | "tasks">): string[] =>
  phase.tasks.map((_, j) => phaseTaskId(phase.n, j)).filter((id) => !isRetired(c, id));

/** A task id in an optional phase (M29): it, its learning resources and its labs are in no total. */
export const inOptionalPhase = (c: Pick<TrackerContent, "phases">, taskId: string): boolean =>
  c.phases.some((p) => p.optional === true && taskId.startsWith(`l${p.n}-`));

/**
 * A certification's step ids in display order (design spec 23.3): its `order`, then any task not in
 * it, retired ids left out. The last one is the exam: "Passed" means it is ticked.
 */
export function certStepIds(cert: Pick<Cert, "tasks" | "order">, index: number, retired: readonly string[]): string[] {
  const order = cert.order ?? [];
  const numbers = [...order, ...cert.tasks.map((_, j) => j + 1).filter((n) => !order.includes(n))];
  return numbers.map((n) => certTaskId(index, n - 1)).filter((id) => !retired.includes(id));
}

/** The exam step's id (the last step in order), or null for a certification with no steps. */
export const certExamId = (cert: Pick<Cert, "tasks" | "order">, index: number, retired: readonly string[]): string | null =>
  certStepIds(cert, index, retired).at(-1) ?? null;

/** Which of the person's sections the timeline depends on: certification phases need Certifications on. */
export interface TimelineOptions {
  certs: boolean;
}

/**
 * Phases plus stages, sorted by start date. Certification phases only while the person's
 * Certifications section is on (`certs`); badge phases always (Courses & badges has no switch).
 * A badge id that isn't a course is left out of the counts.
 */
export function roadmapTimeline(
  c: TrackerContent,
  stages: readonly Stage[],
  courses: readonly Course[],
  { certs }: TimelineOptions = { certs: true },
): TimelineEntry[] {
  const known = new Set(courses.map((_, i) => courseId(i)));
  const phases: TimelineEntry[] = c.phases.map((p) => ({
    kind: "phase",
    key: `phase-${p.n}`,
    label: `Phase ${p.n} · ${p.title}`,
    start: p.start,
    end: p.end,
    counted: visibleTaskIds(c, p),
    n: p.n,
    ...(p.optional ? { isOptional: true } : {}),
  }));
  const fromStages: TimelineEntry[] = stages.flatMap((s): TimelineEntry[] => {
    if (s.kind === "cert") {
      if (!certs) return [];
      return [{ kind: "cert", key: s.key, label: stageLabel(s), start: s.start, end: s.end, counted: certStepIds(c.certs[s.cert], s.cert, c.retired), cert: s.cert }];
    }
    return [
      {
        kind: "badges",
        key: s.key,
        label: stageLabel(s),
        start: s.start,
        end: s.end,
        counted: s.core.filter((id) => known.has(id)),
        optional: s.optional.filter((id) => known.has(id)),
      },
    ];
  });
  return [...phases, ...fromStages].sort((a, b) => (a.start < b.start ? -1 : a.start > b.start ? 1 : 0));
}

/** The journey's first and last days: an optional phase after the end never moves it (M29). */
export function journeySpan(timeline: readonly TimelineEntry[]): { start: string; end: string } {
  const entries = required(timeline);
  return { start: entries[0].start, end: entries[entries.length - 1].end };
}

/** The optional phase to offer next: the first one not done, once every required entry is complete (M29); else undefined. */
export const nextOptional = (timeline: readonly TimelineEntry[], isDone: (id: string) => boolean): TimelineEntry | undefined =>
  required(timeline).every((e) => entryComplete(e, isDone)) ? timeline.find((e) => e.isOptional && !entryComplete(e, isDone)) : undefined;

/** A certification phase is passed once its exam step (the last counted) is ticked. False for other kinds. */
export const entryPassed = (entry: TimelineEntry, isDone: (id: string) => boolean): boolean =>
  entry.kind === "cert" && entry.counted.length > 0 && isDone(entry.counted[entry.counted.length - 1]);

/**
 * Done, for picking the current phase (design spec 23.8): a phase when every visible task is done; a
 * certification phase when it is passed; a badge phase when every core badge is done.
 */
export const entryComplete = (entry: TimelineEntry, isDone: (id: string) => boolean): boolean =>
  entry.kind === "cert" ? entryPassed(entry, isDone) : entry.counted.every(isDone);

/** When an entry was finished: the day in the person's zone, and days before its planned end (0 on it, negative after it). */
export interface Completion {
  day: string;
  daysEarly: number;
}

/**
 * When a finished entry was finished (M28, design spec 25), from its ticks' own times; nothing is
 * stored. A certification phase: when its exam step was ticked, whatever the other steps say.
 * Otherwise the latest tick over everything counted. Null when it isn't finished, counts nothing, or
 * a deciding time is missing, unreadable or after the person's `today`.
 */
export function entryCompletion(
  entry: Pick<TimelineEntry, "kind" | "end" | "counted">,
  doneAtOf: (id: string) => string | null | undefined,
  isDone: (id: string) => boolean,
  zone: TimeZone,
  today: string,
): Completion | null {
  const deciding = entry.kind === "cert" ? entry.counted.slice(-1) : entry.counted;
  if (deciding.length === 0 || !deciding.every(isDone)) return null;
  const last = Math.max(...deciding.map((id) => Date.parse(doneAtOf(id) ?? "")));
  // One missing or unreadable time makes the maximum NaN.
  if (Number.isNaN(last)) return null;
  const day = dateIn(last, zone);
  return daysBetween(today, day) > 0 ? null : { day, daysEarly: daysBetween(day, entry.end) };
}

/**
 * "Completed 10 Dec 2026 · 5 days early", "… · on time", "… · 2 days late". A certification phase
 * says "Exam ticked", never "Passed on": the tick's day isn't the exam's (design spec 10.2 F). An
 * optional phase's dates are only suggested, so it says just the day (M29).
 */
export function completionText(kind: TimelineKind, { day, daysEarly }: Completion, isOptional = false): string {
  if (isOptional) return `Completed ${formatDate(day)}`;
  const days = Math.abs(daysEarly);
  const against = days === 0 ? "on time" : `${days} ${days === 1 ? "day" : "days"} ${daysEarly > 0 ? "early" : "late"}`;
  return `${kind === "cert" ? "Exam ticked" : "Completed"} ${formatDate(day)} · ${against}`;
}

/** An entry's completion line from saved progress: the one text the Roadmap and Home both show. */
export function savedCompletionText(entry: TimelineEntry, progress: ProgressMap, zone: TimeZone, today: string): string | undefined {
  const completion = entryCompletion(entry, (id) => progress.get(id)?.doneAt, (id) => isDoneIn(progress, id), zone, today);
  return completion ? completionText(entry.kind, completion, entry.isOptional) : undefined;
}

/**
 * A head's chip: "Passed" once a certification phase's exam step is ticked, whatever else is;
 * an optional phase says "Optional" until it is done, whatever the date (M29); otherwise the phase
 * chip by dates (Complete, This phase, Behind, Upcoming).
 */
export function timelineChip(entry: Pick<TimelineEntry, "kind" | "start" | "end" | "isOptional">, todayIso: string, done: number, total: number, passed: boolean): ChipState {
  if (entry.kind === "cert" && passed) return { label: "Passed", variant: "ok" };
  if (entry.isOptional && done < total) return OPTIONAL_CHIP;
  return phaseChip(entry, todayIso, done, total);
}

/** What a kind's count counts: "2/7 steps done", "2/7 core badges done", "1/5 tasks done". */
export const COUNT_NOUN: Record<TimelineKind, { one: string; many: string }> = {
  phase: { one: "task", many: "tasks" },
  cert: { one: "step", many: "steps" },
  badges: { one: "core badge", many: "core badges" },
};

/** "All tasks in this phase are done." / "All steps are done." / "All core badges are done." */
export const ALL_DONE_LINE: Record<TimelineKind, string> = {
  phase: "All tasks in this phase are done.",
  cert: "All steps are done.",
  badges: "All core badges are done.",
};

/** The badge phase whose core or optional list holds this course id, if any. */
export const badgeStageOf = (stages: readonly Stage[], id: string): BadgeStage | undefined =>
  stages.find((s): s is BadgeStage => s.kind === "badges" && (s.core.includes(id) || s.optional.includes(id)));

/**
 * The badges to earn before applying (design spec 23.6, owner's decision 23.16.3): every core
 * badge of every badge phase, in timeline order. All three badge phases end before wave 1.
 */
export const beforeApplyingIds = (stages: readonly Stage[]): string[] => stages.flatMap((s) => (s.kind === "badges" ? s.core : []));
