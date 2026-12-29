// Home's Today card (M35, design spec 30): one view of the day from what Home already reads. Pure, so
// every rule is tested without a database or a clock (tests/unit/today-card.test.ts).
import { addDays, dateIn } from "./dates";
import type { StarredCard } from "./marks";
import type { RevisionDue } from "./my-log";
import { type ClassRow, type PlanTodayCard, classRows, planWeekOf } from "./plan";
import type { ReadResult } from "./safe-log";
import type { NowModel } from "./summary";
import { ALL_DONE_LINE } from "./timeline";
import type { TimeZone } from "./time-zone";

/** Tasks "Up next this phase" shows. */
export const UP_NEXT_CAP = 3;

export const TODAY_COPY = {
  title: "Today",
  classHead: "Scaler class",
  upNextHead: "Up next this phase",
  plannedHead: "Planned",
  reviseHead: "Revise",
  /** Tasks are open, and today's plan holds them all. */
  restPlanned: "The rest of this phase is in today's plan.",
} as const;

export interface TodayInput {
  /** The request's one clock reading. */
  nowMs: number;
  timeZone: TimeZone;
  /** Scaler is on. */
  scaler: boolean;
  now: NowModel;
  /** The value is null while the weekly plan is off. */
  plan: ReadResult<PlanTodayCard | null>;
  /** The value is null while the learning log is off, or when nothing is due. */
  revision: ReadResult<RevisionDue | null>;
  /** The first-visit banner shows, so "Plan your week" waits. */
  firstVisit: boolean;
}

/** A group whose data couldn't be read: it says so, and never that there is nothing. */
export interface FailedGroup {
  failed: true;
}

export interface TodayModel {
  date: string;
  /** Today's class, how its time reads, and the next class to tick; null on a day without one. */
  scalerClass: { row: ClassRow; text: string; next: { id: string; title: string } | null } | null;
  upNext: {
    items: NowModel["open"];
    /** In place of the tasks when there are none to list. */
    line: string | null;
    /** The optional phase's label and its first open task that isn't planned for today. */
    optionalNext: { id: string; label: string } | null;
  };
  planned: FailedGroup | ({ failed: false } & Pick<PlanTodayCard, "week" | "done" | "planned" | "today">) | null;
  revise: FailedGroup | ({ failed: false } & RevisionDue) | null;
  /** The foot line: the week has entries but today has none, or the week is empty. */
  foot: { kind: "nothing-today"; done: number; planned: number } | { kind: "plan-your-week" } | null;
  /** Every item the card lists, so nothing else on Home repeats one. */
  listed: ReadonlySet<string>;
}

/**
 * The class that is today's in the person's zone, from the same rows as /plan: one that starts today,
 * or one that began before their midnight and is still running (09:00 IST is 22:30 the day before in
 * New York). Yesterday can be in last week's rows.
 */
export function classToday(nowMs: number, zone: TimeZone): ClassRow | null {
  const today = dateIn(nowMs, zone);
  const yesterday = addDays(today, -1);
  const running = classRows(planWeekOf(yesterday), zone).find((r) => r.date === yesterday && r.startMs <= nowMs && nowMs < r.endMs);
  return running ?? classRows(planWeekOf(today), zone).find((r) => r.date === today) ?? null;
}

/** The class's time as on /plan, or, for one that began yesterday, "Since 22:30 yesterday, until 01:00": "next day" would mean tomorrow. */
const classText = (row: ClassRow, today: string) => (row.date < today ? `Since ${row.start} yesterday, until ${row.end}` : row.text);

export function todayModel({ nowMs, timeZone, scaler, now, plan, revision, firstVisit }: TodayInput): TodayModel {
  const date = dateIn(nowMs, timeZone);
  const card = plan.ok ? plan.value : null;
  const entries = card?.today ?? [];
  const plannedIds = new Set(entries.flatMap((e) => (e.itemId === null ? [] : [e.itemId])));

  const row = scaler ? classToday(nowMs, timeZone) : null;
  const nextClass = now.module.nextClass;
  const scalerClass = row && { row, text: classText(row, date), next: nextClass && !plannedIds.has(nextClass.id) ? nextClass : null };

  const items = now.open.filter((t) => !plannedIds.has(t.id)).slice(0, UP_NEXT_CAP);
  const line = items.length > 0 ? null : now.phase.done === now.phase.total ? ALL_DONE_LINE[now.phase.kind] : TODAY_COPY.restPlanned;

  const optionalId = now.optionalNext?.open.find((id) => !plannedIds.has(id));
  const optionalNext = now.optionalNext && optionalId ? { id: optionalId, label: now.optionalNext.label } : null;

  const planned: TodayModel["planned"] = !plan.ok
    ? { failed: true }
    : card && entries.length > 0
      ? { failed: false, week: card.week, done: card.done, planned: card.planned, today: entries }
      : null;
  const revise: TodayModel["revise"] = !revision.ok ? { failed: true } : revision.value && { failed: false, ...revision.value };

  let foot: TodayModel["foot"] = null;
  if (card?.empty) foot = firstVisit ? null : { kind: "plan-your-week" };
  else if (card && entries.length === 0) foot = { kind: "nothing-today", done: card.done, planned: card.planned };

  return {
    date,
    scalerClass,
    upNext: { items, line, optionalNext },
    planned,
    revise,
    foot,
    listed: new Set([...plannedIds, ...items.map((t) => t.id), ...(optionalNext ? [optionalNext.id] : []), ...(scalerClass?.next ? [scalerClass.next.id] : [])]),
  };
}

/**
 * The phase panel's "Next class" line, only on days without a class (Today has it on the others).
 * `title` is the next class to tick, or null when Today or the Starred card already lists it.
 */
export function panelNextClass(today: TodayModel, now: NowModel, starred: StarredCard | null): { title: string | null } | null {
  if (today.scalerClass) return null;
  const next = now.module.nextClass;
  const listed = next !== null && (today.listed.has(next.id) || (starred?.entries.some((e) => e.id === next.id) ?? false));
  return { title: next && !listed ? next.title : null };
}
