// The weekly plan (M12, docs/M12-DESIGN.md; design spec 15): the pure rules. No database, no clock,
// no session: the week (Monday to Sunday in the person's time zone), its `?week=` parameter, its
// label, kicker and day list, past, current and future weeks and the 4-weeks-ahead rule, the field
// checks and the messages the actions answer with, carry-over, the rows the app fills in by itself
// (Scaler classes, revisions due, job next steps), and the shapes /plan and Home's card get. The
// database side is lib/plan-db.ts; the page reads are lib/my-plan.ts; the actions are
// app/actions/plan.ts. Safe to import anywhere, client components included.
//
// Dates ("YYYY-MM-DD") are dates in the person's time zone (M5c); the caller passes "today". Scaler
// class times are India's (content/schedule.ts) and are converted to the person's zone for display.
import { CLASS_SCHEDULE } from "@/content/schedule";
import type { SectionChoices } from "./access-types";
import { oneLine } from "./content-items";
import { addDays, daysBetween, formatDayMonth, istDayStartMs, weekStartOf, zonedClock } from "./dates";
import { JOB_OPEN_STAGES, type JobStage } from "./jobs-types";
import { GROUP_LABELS, type MarkGroup, type MarkableItem } from "./marks";
import {
  PLAN_DAYS,
  PLAN_EXPORT_WEEKS,
  PLAN_FIRST_WEEK,
  PLAN_LAST_WEEK,
  PLAN_LIMITS,
  PLAN_SOURCES,
  PLAN_WEEKS_AHEAD,
  PLAN_WEEK_MAX,
  type PlanDay,
  type PlanSource,
} from "./plan-types";
import { type ProgressMap, isInProgress, isStarred } from "./progress";
import type { TimeZone } from "./time-zone";
import type { WeeklyGoal } from "./weekly-goal";

export { PLAN_DAYS, PLAN_EXPORT_WEEKS, PLAN_FIRST_WEEK, PLAN_LAST_WEEK, PLAN_LIMITS, PLAN_SOURCES, PLAN_WEEKS_AHEAD, PLAN_WEEK_MAX };
export type { PlanDay, PlanSource };

/** The menu's name for the section (Settings and the hidden-section banner say "Weekly plan", lib/nav.ts). */
export const PLAN_NAV_LABEL = "Plan";
/** Suggestions in an empty week (design spec 15.9). */
export const PLAN_SUGGESTIONS_MAX = 5;

// =====================================================================================
// Ids, dates and weeks

/** An entry's id: a uuid, as Postgres writes it (any case). */
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const isPlanId = (value: unknown): value is string => typeof value === "string" && UUID.test(value);

/** The shape of an item id the app makes (`l1-3`, `r1-1-3`, `xr2-1-4`, `pp7`, `cr14`); whether the person can see it is the server's check. */
const ITEM_ID = /^[a-z][a-z0-9-]{0,63}$/;
export const isPlanItemIdShape = (value: unknown): value is string => typeof value === "string" && ITEM_ID.test(value);

/** True for a real calendar date "YYYY-MM-DD" (any year). */
export function isIsoDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toISOString().slice(0, 10) === value;
}

/** The ISO day of a date: 1 = Monday to 7 = Sunday. */
export function isoDayOf(dateIso: string): PlanDay {
  const weekday = new Date(`${dateIso}T00:00:00Z`).getUTCDay();
  return (weekday === 0 ? 7 : weekday) as PlanDay;
}

/** True for a real date that is a Monday. */
export const isMonday = (value: unknown): value is string => isIsoDate(value) && isoDayOf(value) === 1;

/** The week (its Monday) holding `today`, a date in the person's zone. */
export const planWeekOf = (today: string) => weekStartOf(today);

/** The date of `day` (1 to 7) in the week starting on `week`. */
export const dayDate = (week: string, day: number) => addDays(week, day - 1);

/** The Sunday that ends the week. */
export const weekEndOf = (week: string) => addDays(week, 6);

/** The last week planning reaches from the current one: 4 weeks after it (never past the last week of 2100). */
export function lastPlannableWeek(currentWeek: string): string {
  const last = addDays(currentWeek, 7 * PLAN_WEEKS_AHEAD);
  return last < PLAN_LAST_WEEK ? last : PLAN_LAST_WEEK;
}

export type WeekTense = "past" | "current" | "future";

export const weekTense = (week: string, currentWeek: string): WeekTense => (week < currentWeek ? "past" : week === currentWeek ? "current" : "future");

/**
 * The week a `?week=` value opens (design spec 15.3): missing or empty is the current week; a real
 * date that isn't a Monday moves to its week's Monday; anything else (not a date, a repeated
 * parameter) is the current week. Weeks after the last plannable one (4 ahead) open that one; there
 * is no limit looking back beyond the first week of 2000. `canonical` is false when the address
 * should be replaced (router.replace) with `weekHref(week, currentWeek)`.
 */
export function resolveWeekParam(param: unknown, currentWeek: string): { week: string; canonical: boolean } {
  if (param === undefined || param === null || param === "") return { week: currentWeek, canonical: true };
  if (!isIsoDate(param)) return { week: currentWeek, canonical: false };
  let week = weekStartOf(param);
  const last = lastPlannableWeek(currentWeek);
  if (week > last) week = last;
  if (week < PLAN_FIRST_WEEK) week = PLAN_FIRST_WEEK;
  return { week, canonical: week === param };
}

/** The page's address for a week: `/plan` for the current week, `/plan?week={Monday}` otherwise. */
export const weekHref = (week: string, currentWeek: string) => (week === currentWeek ? "/plan" : `/plan?week=${week}`);

/** Why entries can't be added to (or changed in) `week`, or null when they can (the current week and up to 4 ahead). */
export function weekProblem(week: string, currentWeek: string): "past" | "too-far" | null {
  if (week < currentWeek) return "past";
  if (week > lastPlannableWeek(currentWeek)) return "too-far";
  return null;
}

const yearOf = (iso: string) => iso.slice(0, 4);

/**
 * The week's range (design spec 15.3.1; "to" rather than section 8's dash, which reads better aloud in
 * a heading that changes, lead's decision 2026-12-10): "14 to 20 Dec", "28 Dec to 3 Jan"; with the
 * year when the week isn't in today's year or spans two: "4 to 10 Jan 2027", "28 Dec 2026 to 3 Jan 2027".
 */
export function weekLabel(week: string, today: string): string {
  const end = weekEndOf(week);
  const spansYears = yearOf(week) !== yearOf(end);
  const withYear = spansYears || yearOf(week) !== yearOf(today);
  const [startDay, startMonth] = formatDayMonth(week).split(" ");
  const endText = `${formatDayMonth(end)}${withYear ? ` ${yearOf(end)}` : ""}`;
  if (spansYears) return `${formatDayMonth(week)} ${yearOf(week)} to ${endText}`;
  return formatDayMonth(end).endsWith(` ${startMonth}`) ? `${startDay} to ${endText}` : `${formatDayMonth(week)} to ${endText}`;
}

/** The week bar's kicker (design spec 15.3.1): "This week", "Next week", "In 3 weeks", "Last week", "5 weeks ago". */
export function weekKicker(week: string, currentWeek: string): string {
  const n = Math.round(daysBetween(currentWeek, week) / 7);
  if (n === 0) return "This week";
  if (n === 1) return "Next week";
  if (n === -1) return "Last week";
  return n > 1 ? `In ${n} weeks` : `${-n} weeks ago`;
}

const WEEKDAY_NAMES = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"] as const;

/** A day's heading: "Wednesday 16 Dec", with the year when it isn't today's year. */
export function dayHeading(date: string, today: string): string {
  return `${WEEKDAY_NAMES[isoDayOf(date) - 1]} ${formatDayMonth(date)}${yearOf(date) !== yearOf(today) ? ` ${yearOf(date)}` : ""}`;
}

/** The Day selects' options for a week (design spec 15.6 and 15.7): "Any day" (null), then "Monday 14 Dec" … "Sunday 20 Dec". */
export function dayOptions(week: string, today: string): { value: PlanDay | null; label: string }[] {
  return [{ value: null, label: "Any day" }, ...PLAN_DAYS.map((day) => ({ value: day, label: dayHeading(dayDate(week, day), today) }))];
}

// =====================================================================================
// Messages the actions answer with (design spec 15.6 and 15.7). The front end shows them as returned.

const count = (n: number) => n.toLocaleString("en-GB");

/** "4 Dec", or "4 Dec 2025" in another year than `today`'s. */
const shortDate = (date: string, today: string) => `${formatDayMonth(date)}${yearOf(date) !== yearOf(today) ? ` ${yearOf(date)}` : ""}`;

export const PLAN_MESSAGES = {
  task: "Write the task first.",
  taskLength: (n: number) => `Tasks can be up to ${count(PLAN_LIMITS.task)} characters. This has ${count(n)}.`,
  noteLength: (n: number) => `Notes can be up to ${count(PLAN_LIMITS.note)} characters. This has ${count(n)}.`,
  day: "Choose a day from Monday to Sunday, or Any day.",
  week: "That week can't be opened. Reload the page.",
  /** `past`, adding: the week shown has passed. */
  pastAdd: "This week has passed, so it can't be planned any more.",
  /** `past`, editing or removing. */
  pastEdit: "This week has passed, so its entries can't be changed any more. You can still tick them.",
  /** `too-far`. */
  tooFar: `You can plan up to ${PLAN_WEEKS_AHEAD} weeks ahead.`,
  /** `unavailable`. */
  unavailable: "That item isn't available now.",
  /** `invalid` (field "itemId" or "task"): both or neither sent (only a crafted request does that). */
  kind: "Pick an item or write a task.",
  /** `duplicate`: "Chunking strategies is already planned this week." */
  alreadyPlanned: (title: string) => `${title} is already planned this week.`,
  /** `done`: "Chunking strategies was already done on 4 Dec." */
  alreadyDone: (title: string, doneOn: string | null, today: string) => (doneOn ? `${title} was already done on ${shortDate(doneOn, today)}.` : `${title} is already done.`),
  /** The picker's reasons, shown in place of "Add". */
  reasonPlanned: "Already planned this week",
  reasonDone: (doneOn: string | null, today: string) => (doneOn ? `Already done on ${shortDate(doneOn, today)}` : "Already done"),
  /** `limit` ("planWeek"). */
  limit: `This week has ${PLAN_WEEK_MAX} entries, the most a week can hold. Remove one to plan something else.`,
  /** Editing a task's text on an item entry (only a crafted request sends one). */
  notATask: "Only a task's text can be changed.",
  /** Ticking an item entry through the task tick (items are ticked with the item's own tick, toggleDone). */
  itemTick: "Tick this item with its own tick.",
  /** Ticking an entry that was moved to a later week. */
  moved: (week: string) => `This moved to the week of ${formatDayMonth(week)}. Tick it there.`,
  /** A field of the wrong type (only a crafted request sends one). */
  bad: "That can't be saved.",
  /** `not-found`: no such entry, or another person's (the two look the same). */
  notFound: "That entry was already removed in another tab or on another device.",
  /** `conflict`: the stale-tab guard (design spec 15.6). */
  conflict: "This entry was changed in another tab or on another device after you opened it, so your changes weren't saved. Copy anything you need, then load the saved version.",
  /** `invalid`: a `loadedUpdatedAt` that isn't a date and time (only a crafted or broken form sends one). */
  badLoadedAt: "This form's copy of the entry is out of date. Reload the page.",
  /** Carry-over or "Not now" from a tab still showing last week as this week. */
  carryWeek: "The week has changed since this page loaded. Reload the page.",
} as const;

// =====================================================================================
// Field checks

/** The fields, as `ActionError.field` names them. */
export type PlanField = "week" | "itemId" | "text" | "day" | "note" | "ids" | "done";

export type PlanCheck<T> = { ok: true; value: T } | { ok: false; field: PlanField; message: string };

const failField = (field: PlanField, message: string): { ok: false; field: PlanField; message: string } => ({ ok: false, field, message });
const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const isEmpty = (v: unknown) => v === undefined || v === null || v === "";

/**
 * A task's text or a note as the server measures it: its length after the one-line clean-up
 * (oneLine, as content titles are cleaned) that saving applies. The Edit Dialog's counter and checks
 * use it, so the client never refuses what the server accepts.
 */
export const planTextLength = (value: string) => oneLine(value).length;

/** A task's text: one line (cleaned as content titles are), 1 to 120 characters. */
export function checkTaskText(value: unknown): PlanCheck<string> {
  if (value !== undefined && value !== null && typeof value !== "string") return failField("text", PLAN_MESSAGES.bad);
  const text = oneLine(typeof value === "string" ? value : "");
  if (text === "") return failField("text", PLAN_MESSAGES.task);
  if (text.length > PLAN_LIMITS.task) return failField("text", PLAN_MESSAGES.taskLength(text.length));
  return { ok: true, value: text };
}

/** A note: one line, up to 300 characters; empty (or only spaces) is null. */
export function checkPlanNote(value: unknown): PlanCheck<string | null> {
  if (isEmpty(value)) return { ok: true, value: null };
  if (typeof value !== "string") return failField("note", PLAN_MESSAGES.bad);
  const note = oneLine(value);
  if (note === "") return { ok: true, value: null };
  if (note.length > PLAN_LIMITS.note) return failField("note", PLAN_MESSAGES.noteLength(note.length));
  return { ok: true, value: note };
}

/** A day: empty is null ("Any day this week"); otherwise 1 (Monday) to 7 (Sunday), as a number or its digit as text (as a select sends it). */
export function checkPlanDay(value: unknown): PlanCheck<PlanDay | null> {
  if (isEmpty(value)) return { ok: true, value: null };
  const n = typeof value === "string" && /^[1-7]$/.test(value.trim()) ? Number(value.trim()) : value;
  if (typeof n !== "number" || !Number.isInteger(n) || n < 1 || n > 7) return failField("day", PLAN_MESSAGES.day);
  return { ok: true, value: n as PlanDay };
}

/** A week sent by a form: a real date between 2000 and 2100, moved to its Monday. */
export function checkPlanWeek(value: unknown): PlanCheck<string> {
  if (!isIsoDate(value)) return failField("week", PLAN_MESSAGES.week);
  const week = weekStartOf(value);
  if (week < PLAN_FIRST_WEEK || week > PLAN_LAST_WEEK) return failField("week", PLAN_MESSAGES.week);
  return { ok: true, value: week };
}

/** What "Plan something" sends: the week (any date of it; the page sends its Monday), an item id or a task's text, and optionally a day and a note. */
export interface NewEntryInput {
  week: string;
  itemId?: string | null;
  text?: string | null;
  day?: number | string | null;
  note?: string | null;
}

export interface NewEntryDraft {
  week: string;
  itemId: string | null;
  title: string | null;
  day: PlanDay | null;
  note: string | null;
}

/**
 * Checks a new entry: the week, exactly one of an item id (its shape only; whether the person can
 * see it is the server's check) or a task's text (1 to 120 characters, one line), the day and the note.
 */
export function validateNewEntry(input: unknown): PlanCheck<NewEntryDraft> {
  if (!isRecord(input)) return failField("text", PLAN_MESSAGES.kind);
  const week = checkPlanWeek(input.week);
  if (!week.ok) return week;
  const hasItem = !isEmpty(input.itemId);
  const hasText = input.text !== undefined && input.text !== null;
  if (hasItem === hasText) return failField(hasItem ? "text" : "itemId", PLAN_MESSAGES.kind);
  let itemId: string | null = null;
  let title: string | null = null;
  if (hasItem) {
    if (!isPlanItemIdShape(input.itemId)) return failField("itemId", PLAN_MESSAGES.unavailable);
    itemId = input.itemId;
  } else {
    const text = checkTaskText(input.text);
    if (!text.ok) return text;
    title = text.value;
  }
  const day = checkPlanDay(input.day);
  if (!day.ok) return day;
  const note = checkPlanNote(input.note);
  if (!note.ok) return note;
  return { ok: true, value: { week: week.value, itemId, title, day: day.value, note: note.value } };
}

/** What the Edit Dialog sends: only the fields to change (left out: unchanged). `text` only on a task. */
export interface EntryEditInput {
  day?: number | string | null;
  note?: string | null;
  text?: string;
}

export interface EntryEditDraft {
  day?: PlanDay | null;
  note?: string | null;
  title?: string;
}

/** Checks an edit of an entry of `kind`: day, note, and (tasks only) the text. Fields left out stay as they are. */
export function validateEntryEdit(input: unknown, kind: PlanEntryKind): PlanCheck<EntryEditDraft> {
  if (!isRecord(input)) return failField("day", PLAN_MESSAGES.bad);
  const out: EntryEditDraft = {};
  if (input.day !== undefined) {
    const day = checkPlanDay(input.day);
    if (!day.ok) return day;
    out.day = day.value;
  }
  if (input.note !== undefined) {
    const note = checkPlanNote(input.note);
    if (!note.ok) return note;
    out.note = note.value;
  }
  if (input.text !== undefined) {
    if (kind !== "task") return failField("text", PLAN_MESSAGES.notATask);
    const text = checkTaskText(input.text);
    if (!text.ok) return text;
    out.title = text.value;
  }
  return { ok: true, value: out };
}

/** Carry-over's choice: every candidate ("all"), or the ids ticked in "Choose…" (1 to 15 distinct entry ids). */
export function checkCarryChoice(value: unknown): PlanCheck<"all" | string[]> {
  if (value === "all") return { ok: true, value: "all" };
  if (!Array.isArray(value) || value.length === 0 || value.length > PLAN_WEEK_MAX || !value.every(isPlanId)) return failField("ids", PLAN_MESSAGES.bad);
  return { ok: true, value: [...new Set(value.map((id) => id.toLowerCase()))] };
}

// =====================================================================================
// Entries

export type PlanEntryKind = "item" | "task";

/** An entry as stored (lib/plan-db.ts), with times as ISO strings. */
export interface PlanEntryRow {
  id: string;
  /** The week's Monday. */
  week: string;
  itemId: string | null;
  /** A task's text; null for an item. */
  title: string | null;
  day: PlanDay | null;
  note: string | null;
  /** When a task was ticked; always null for an item. */
  doneAt: string | null;
  movedToWeek: string | null;
  source: PlanSource;
  createdAt: string;
  /** To the millisecond: send it back as `loadedUpdatedAt` when editing. */
  updatedAt: string;
}

export const entryKind = (row: Pick<PlanEntryRow, "itemId">): PlanEntryKind => (row.itemId === null ? "task" : "item");

/**
 * Whether an item entry's item shows (design spec 15.6): "yes"; "section-off" (the item exists but
 * its section is switched off: "Not shown: section off"); or "gone" (an admin item hidden since,
 * or an id the content no longer knows: "No longer available"). Tasks are always "yes".
 */
export type PlanAvailability = "yes" | "section-off" | "gone";

/** Where an item lives, as the plan shows it. */
export interface PlanItemInfo {
  id: string;
  title: string;
  /** "/roadmap#item-l2-1". */
  href: string;
  /** "Roadmap · Phase 2" (Home's Starred place line, lib/marks.ts). */
  place: string;
  group: MarkGroup;
  /** "Roadmap tasks", "Reading" … */
  sectionLabel: string;
}

/** An entry as /plan and Home show it. */
export interface PlanEntryView {
  id: string;
  kind: PlanEntryKind;
  week: string;
  itemId: string | null;
  /** The task's text, or the item's title; null for an item that is gone. */
  title: string | null;
  /** The item's place and link while it exists (shown greyed unless `available` is "yes"); null for a task or a gone item. */
  item: PlanItemInfo | null;
  available: PlanAvailability;
  day: PlanDay | null;
  /** The day's date, or null for "Any day this week". */
  date: string | null;
  note: string | null;
  /** A task: its own tick. An item: the item's own done state now (progress), the one tick everywhere. */
  done: boolean;
  /** When it was done (ISO), or null. */
  doneAt: string | null;
  /** Set when carry-over moved it to a later week ("Moved to the week of 14 Dec"). */
  movedToWeek: string | null;
  /** "claude": the "Claude" chip (M12b; nothing writes it in M12a). */
  source: PlanSource;
  createdAt: string;
  /** Send back as `loadedUpdatedAt` when editing. */
  updatedAt: string;
  /** The plan offers a tick: not moved, and (items) available. */
  canTick: boolean;
  /** Counted in "N of M planned done": not moved and available (design spec 15.3.1). */
  counted: boolean;
}

/** What an entry view needs to know about items: those the person can see, those that exist with every section on, and their progress. */
export interface ItemContext {
  visible: ReadonlyMap<string, MarkableItem>;
  existing: ReadonlyMap<string, MarkableItem>;
  progress: ProgressMap;
}

const itemInfo = (i: MarkableItem): PlanItemInfo => ({ id: i.id, title: i.title, href: i.href, place: i.homePlace, group: i.group, sectionLabel: GROUP_LABELS[i.group] });

/** One stored entry as the pages show it. */
export function entryView(row: PlanEntryRow, ctx: ItemContext): PlanEntryView {
  const base = { id: row.id, week: row.week, itemId: row.itemId, day: row.day, date: row.day === null ? null : dayDate(row.week, row.day), note: row.note, movedToWeek: row.movedToWeek, source: row.source, createdAt: row.createdAt, updatedAt: row.updatedAt };
  const notMoved = row.movedToWeek === null;
  if (row.itemId === null) {
    return { ...base, kind: "task", title: row.title, item: null, available: "yes", done: row.doneAt !== null, doneAt: row.doneAt, canTick: notMoved, counted: notMoved };
  }
  const visible = ctx.visible.get(row.itemId);
  const existing = visible ?? ctx.existing.get(row.itemId);
  const available: PlanAvailability = visible ? "yes" : existing ? "section-off" : "gone";
  const record = ctx.progress.get(row.itemId);
  const done = record?.done === true;
  const counted = available === "yes" && notMoved;
  return { ...base, kind: "item", title: existing?.title ?? null, item: existing ? itemInfo(existing) : null, available, done, doneAt: done ? (record?.doneAt ?? null) : null, canTick: counted, counted };
}

/** Entries in the plan's order: by day (Any day last), then by when they were added. */
export const byPlanOrder = (a: Pick<PlanEntryRow, "day" | "createdAt" | "id">, b: Pick<PlanEntryRow, "day" | "createdAt" | "id">) =>
  (a.day ?? 8) - (b.day ?? 8) || (a.createdAt < b.createdAt ? -1 : a.createdAt > b.createdAt ? 1 : 0) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);

/** "N of M planned done" and the moved count, from a list of entry views (design spec 15.3.1). */
export function entryCounts(views: readonly PlanEntryView[]): { done: number; planned: number; moved: number } {
  const counted = views.filter((v) => v.counted);
  return { done: counted.filter((v) => v.done).length, planned: counted.length, moved: views.filter((v) => v.movedToWeek !== null).length };
}

// =====================================================================================
// Carry-over (design spec 15.8)

/**
 * Last week's entries offered for this week: not moved and not done (a task not ticked; an item not
 * done now), skipping items not available now (hidden, or their section off) and items already
 * planned this week. In the plan's order.
 */
export function carryOverCandidates(lastWeek: readonly PlanEntryRow[], thisWeek: readonly PlanEntryRow[], ctx: ItemContext): PlanEntryRow[] {
  const planned = new Set(thisWeek.flatMap((r) => (r.itemId === null ? [] : [r.itemId])));
  return lastWeek
    .filter((r) => {
      if (r.movedToWeek !== null) return false;
      if (r.itemId === null) return r.doneAt === null;
      return ctx.visible.has(r.itemId) && ctx.progress.get(r.itemId)?.done !== true && !planned.has(r.itemId);
    })
    .sort(byPlanOrder);
}

/**
 * Last week's unfinished item entries that can't move only because the item is already planned this
 * week (planned meanwhile): the Choose Dialog lists them unticked and disabled with "Already planned
 * this week" (design spec 15.8). Not moved, the item visible and not done. In the plan's order.
 */
export function carryOverPlanned(lastWeek: readonly PlanEntryRow[], thisWeek: readonly PlanEntryRow[], ctx: ItemContext): PlanEntryRow[] {
  const planned = new Set(thisWeek.flatMap((r) => (r.itemId === null ? [] : [r.itemId])));
  return lastWeek
    .filter((r) => r.movedToWeek === null && r.itemId !== null && planned.has(r.itemId) && ctx.visible.has(r.itemId) && ctx.progress.get(r.itemId)?.done !== true)
    .sort(byPlanOrder);
}

/**
 * Which candidates to move for a choice ("all", or the ids ticked), within the room this week has
 * left (15 minus its entries). Ids that aren't candidates (done or planned since, someone else's)
 * are ignored: `skipped` counts the chosen ids that aren't candidates, `overLimit` the candidates
 * left behind for lack of room.
 */
export function selectCarryOver(candidates: readonly PlanEntryRow[], choice: "all" | readonly string[], thisWeekCount: number): { move: PlanEntryRow[]; skipped: number; overLimit: number } {
  const wanted = choice === "all" ? [...candidates] : candidates.filter((c) => choice.includes(c.id.toLowerCase()));
  const room = Math.max(0, PLAN_WEEK_MAX - thisWeekCount);
  return { move: wanted.slice(0, room), skipped: choice === "all" ? 0 : choice.length - wanted.length, overLimit: Math.max(0, wanted.length - room) };
}

// =====================================================================================
// Rows the app fills in (design spec 15.5): shown, never stored

/** How an automatic row reads (design spec 15.5): the kicker, the main line, its link, and the second line with its tone. */
export interface AutoRowText {
  /** "Scaler class", "Revision due", "Job next step". */
  kicker: string;
  /** The main line: "09:00 to 11:30 IST", "03:30 to 06:00", the topic name, the next step's text. */
  text: string;
  /** The main line's link, or null (the class row has none). */
  href: string | null;
  /** The second line, or null: "09:00 to 11:30 IST" outside India, "Due today", "Overdue by 2 days", "Example Co · Backend engineer". */
  detail: string | null;
  /** The second line's tone: "muted", "strong" (ink 500), "danger" (danger 500). */
  tone: "muted" | "strong" | "danger" | null;
  /** A job row's company and role when it also carries a due line (the due line is `detail` then). */
  extra: string | null;
}

export interface ClassRow extends AutoRowText {
  kind: "class";
  /** Stable for React lists. */
  key: string;
  /** The day in the person's zone. */
  date: string;
  day: PlanDay;
  /** Start and end in the person's zone, "HH:MM". */
  start: string;
  end: string;
  /** The class ends on the next day in the person's zone ("23:30 to 02:00 next day"). */
  endsNextDay: boolean;
  /** The IST times it is set in ("09:00", "11:30"). */
  istStart: string;
  istEnd: string;
  /** The person's times are India's (their zone's clock reads the same as IST): show "09:00 to 11:30 IST" alone. */
  sameAsIst: boolean;
}

export interface RevisionRow extends AutoRowText {
  kind: "revision";
  key: string;
  /** The due day, or today for an overdue topic. */
  date: string;
  day: PlanDay;
  topicId: string;
  name: string;
  /** The topic's next revision date. */
  dueOn: string;
  /** Days overdue (0 when due on its day): "Overdue by N days". */
  overdueDays: number;
  /** The topic page (/log/{id}), which has Record revision. */
  href: string;
}

export interface JobRow extends AutoRowText {
  kind: "job";
  key: string;
  /** The due day, or today for a step overdue in the current week. */
  date: string;
  day: PlanDay;
  jobId: string;
  company: string;
  role: string;
  nextStep: string;
  /** The step's due date. */
  dueOn: string;
  /** Days overdue against today (0 when due today or later). */
  overdueDays: number;
  /** The application's page (/jobs/{id}). */
  href: string;
}

export type PlanAutoRow = ClassRow | RevisionRow | JobRow;

/** "Overdue by 1 day", "Overdue by 2 days" (the log's and jobs' wording, 13.6). */
const overdueText = (days: number) => `Overdue by ${days} ${days === 1 ? "day" : "days"}`;

/** A due line on today: "Due today" (strong) or "Overdue by N days" (danger); none on other days. */
const dueLine = (date: string, today: string, overdueDays: number): Pick<AutoRowText, "detail" | "tone"> =>
  date !== today ? { detail: null, tone: null } : overdueDays > 0 ? { detail: overdueText(overdueDays), tone: "danger" } : { detail: "Due today", tone: "strong" };

const hhmm = (minutes: number) => `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;

/**
 * Scaler classes in the week (CLASS_SCHEDULE: Monday, Wednesday and Friday, 09:00 to 11:30 IST),
 * on the person's own day and times: a class is in the week when it starts on one of its days in
 * the person's zone (Monday's class can sit on Sunday in Los Angeles).
 */
export function classRows(week: string, zone: TimeZone, schedule: { weekdays: readonly number[]; startMinutes: number; endMinutes: number } = CLASS_SCHEDULE): ClassRow[] {
  const end = weekEndOf(week);
  const out: ClassRow[] = [];
  // IST dates from the day before the week to the day after: a zone's day is within a day of India's.
  for (let ist = addDays(week, -1); ist <= addDays(end, 1); ist = addDays(ist, 1)) {
    const weekday = new Date(`${ist}T00:00:00Z`).getUTCDay();
    if (!schedule.weekdays.includes(weekday)) continue;
    const startMs = istDayStartMs(ist) + schedule.startMinutes * 60_000;
    const endMs = istDayStartMs(ist) + schedule.endMinutes * 60_000;
    const s = zonedClock(startMs, zone);
    if (s.date < week || s.date > end) continue;
    const e = zonedClock(endMs, zone);
    const sameAsIst = s.date === ist && s.minutes === schedule.startMinutes && e.minutes === schedule.endMinutes;
    const istText = `${hhmm(schedule.startMinutes)} to ${hhmm(schedule.endMinutes)} IST`;
    out.push({
      kind: "class",
      kicker: "Scaler class",
      text: sameAsIst ? istText : `${hhmm(s.minutes)} to ${hhmm(e.minutes)}${e.date !== s.date ? " next day" : ""}`,
      href: null,
      detail: sameAsIst ? null : istText,
      tone: sameAsIst ? null : "muted",
      extra: null,
      key: `class-${ist}`,
      date: s.date,
      day: isoDayOf(s.date),
      start: hhmm(s.minutes),
      end: hhmm(e.minutes),
      endsNextDay: e.date !== s.date,
      istStart: hhmm(schedule.startMinutes),
      istEnd: hhmm(schedule.endMinutes),
      sameAsIst,
    });
  }
  return out;
}

/** A learning topic, as the revision rows need it (Learned topics have no next revision). */
export interface DueTopic {
  id: string;
  name: string;
  nextRevision: string | null;
}

/**
 * Revisions due (M10) in the week: on their due day when that is today or later; overdue ones
 * (due before today) on today, when today is in the week. So a past week shows none (anything due
 * then is overdue now, and shows on today). Most overdue first, then by name.
 */
export function revisionRows(week: string, today: string, topics: readonly DueTopic[]): RevisionRow[] {
  const end = weekEndOf(week);
  const todayInWeek = today >= week && today <= end;
  const out: RevisionRow[] = [];
  for (const t of topics) {
    if (t.nextRevision === null) continue;
    const overdue = t.nextRevision < today;
    const date = overdue ? today : t.nextRevision;
    if (overdue ? !todayInWeek : date < week || date > end) continue;
    const overdueDays = overdue ? daysBetween(t.nextRevision, today) : 0;
    const href = `/log/${t.id}`;
    out.push({ kind: "revision", kicker: "Revision due", text: t.name, href, ...dueLine(date, today, overdueDays), extra: null, key: `revision-${t.id}`, date, day: isoDayOf(date), topicId: t.id, name: t.name, dueOn: t.nextRevision, overdueDays });
  }
  return out.sort((a, b) => (a.dueOn < b.dueOn ? -1 : a.dueOn > b.dueOn ? 1 : a.name.localeCompare(b.name, "en", { sensitivity: "base" })));
}

/** A job application, as the next-step rows need it. */
export interface DueJob {
  id: string;
  company: string;
  role: string;
  status: JobStage;
  nextStep: string;
  nextStepDue: string | null;
}

/**
 * Next steps of open applications (M8a), soonest first (lead's decision, 2026-12-10, like
 * revisions): in the current week, a step due before today (this week or earlier) shows on today,
 * overdue; one due today or later this week on its day. Future and past weeks show the steps due
 * in them, on their day.
 */
export function jobRows(week: string, today: string, jobs: readonly DueJob[]): JobRow[] {
  const end = weekEndOf(week);
  const current = today >= week && today <= end;
  const out: JobRow[] = [];
  for (const j of jobs) {
    if (!(JOB_OPEN_STAGES as readonly string[]).includes(j.status) || j.nextStep === "" || j.nextStepDue === null) continue;
    const due = j.nextStepDue;
    const overdue = due < today;
    let date: string;
    if (current && overdue) date = today;
    else if (due >= week && due <= end) date = due;
    else continue;
    const overdueDays = overdue ? daysBetween(due, today) : 0;
    const who = `${j.company} · ${j.role}`;
    const line = dueLine(date, today, overdueDays);
    out.push({
      kind: "job",
      kicker: "Job next step",
      text: j.nextStep,
      href: `/jobs/${j.id}`,
      ...(line.detail === null ? { detail: who, tone: "muted" as const, extra: null } : { ...line, extra: who }),
      key: `job-${j.id}`,
      date,
      day: isoDayOf(date),
      jobId: j.id,
      company: j.company,
      role: j.role,
      nextStep: j.nextStep,
      dueOn: due,
      overdueDays,
    });
  }
  return out.sort((a, b) => (a.dueOn < b.dueOn ? -1 : a.dueOn > b.dueOn ? 1 : a.company.localeCompare(b.company, "en", { sensitivity: "base" })));
}

/**
 * Every row the app fills in for the week, by day, classes then revisions then job next steps:
 * classes only while the Scaler section shows (it is off while locked), revisions only while the
 * Log section shows, job next steps only while the Jobs section shows.
 */
export function automaticRows(input: { week: string; today: string; timeZone: TimeZone; sections: SectionChoices; topics: readonly DueTopic[]; jobs: readonly DueJob[] }): PlanAutoRow[] {
  const rows: PlanAutoRow[] = [
    ...(input.sections.scaler ? classRows(input.week, input.timeZone) : []),
    ...(input.sections.log ? revisionRows(input.week, input.today, input.topics) : []),
    ...(input.sections.jobs ? jobRows(input.week, input.today, input.jobs) : []),
  ];
  const order = { class: 0, revision: 1, job: 2 } as const;
  // Stable: each kind keeps its own order within a day.
  return rows.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : order[a.kind] - order[b.kind]));
}

// =====================================================================================
// The picker and suggestions (design spec 15.7 and 15.9)

export interface PlanPickItem extends PlanItemInfo {
  inProgress: boolean;
  starred: boolean;
  done: boolean;
  /** ISO times from progress, or null. */
  startedAt: string | null;
  starredAt: string | null;
  doneAt: string | null;
  /** Already planned in this week. */
  planned: boolean;
  /** Shown in place of "Add" ("Already planned this week", "Already done on 4 Dec"), or null when it can be added. */
  reason: string | null;
}

/**
 * The "Pick an item" list for a week: every item the person can see, in content order, each with
 * why it can't be added (already planned this week, already done; `doneOn` turns a done time into a
 * date in the person's zone), and the suggestions: In progress items first (oldest start first),
 * then starred ones (most recently starred first), each once, never done or already planned.
 */
export function planPicker(
  items: readonly MarkableItem[],
  progress: ProgressMap,
  plannedIds: ReadonlySet<string>,
  today: string,
  doneOn: (doneAt: string | null) => string | null,
): { items: PlanPickItem[]; suggested: PlanPickItem[] } {
  const list = items.map((i): PlanPickItem => {
    const record = progress.get(i.id);
    const done = record?.done === true;
    const planned = plannedIds.has(i.id);
    return {
      ...itemInfo(i),
      inProgress: isInProgress(record),
      starred: isStarred(record),
      done,
      startedAt: record?.startedAt ?? null,
      starredAt: record?.starredAt ?? null,
      doneAt: done ? (record?.doneAt ?? null) : null,
      planned,
      reason: planned ? PLAN_MESSAGES.reasonPlanned : done ? PLAN_MESSAGES.reasonDone(doneOn(record?.doneAt ?? null), today) : null,
    };
  });
  const open = list.filter((i) => i.reason === null);
  const started = open.filter((i) => i.inProgress).sort((a, b) => Date.parse(a.startedAt!) - Date.parse(b.startedAt!));
  const starred = open.filter((i) => i.starred && !i.inProgress).sort((a, b) => Date.parse(b.starredAt!) - Date.parse(a.starredAt!));
  return { items: list, suggested: [...started, ...starred] };
}

// =====================================================================================
// The /plan page (design spec 15.3 and 15.4)

export interface PlanDayView {
  day: PlanDay;
  date: string;
  /** "Wednesday 16 Dec". */
  heading: string;
  isToday: boolean;
  /** Filled in by the app; shown first. */
  auto: PlanAutoRow[];
  /** Planned entries for this day, in the order added. */
  entries: PlanEntryView[];
  /** The day's "1 of 3 done" (moved and unavailable entries left out). */
  counts: { done: number; planned: number };
}

/** The header's weekly goal line, from Insights' own count: the current week only, and only with a goal. */
export interface PlanGoalLine {
  goal: number;
  /** Items completed this week, as Insights counts them. */
  done: number;
  met: boolean;
  toGo: number;
}

export interface PlanCarryOver {
  /** Last week's Monday. */
  fromWeek: string;
  count: number;
  /** Unfinished entries of last week that can move. */
  entries: PlanEntryView[];
  /** Unfinished item entries of last week already planned this week: shown disabled in the Choose Dialog, never counted. */
  planned: PlanEntryView[];
}

export interface PlanWeekView {
  today: string;
  timeZone: TimeZone;
  currentWeek: string;
  week: string;
  weekEnd: string;
  /** "14 to 20 Dec". */
  label: string;
  /** "This week", "Next week", "In 3 weeks", "Last week", "5 weeks ago". */
  kicker: string;
  tense: WeekTense;
  /** The address of the week before (no limit looking back, beyond the first week of 2000), or null. */
  prevWeek: string | null;
  /** The week after, or null at the last week planning reaches (4 ahead). */
  nextWeek: string | null;
  /** Entries can be added, edited and removed (the current week and up to 4 ahead). Ticks work in every week. */
  canPlan: boolean;
  /** The week holds 15 entries (moved ones included): nothing more can be added. */
  atLimit: boolean;
  days: PlanDayView[];
  /** Entries with no day: "Any day this week". */
  anyDay: PlanEntryView[];
  /** "3 of 8 planned done · 1 moved"; `entries` is what the 15 limit counts, `room` what can still be added. */
  counts: { done: number; planned: number; moved: number; entries: number; max: number; room: number };
  /** The current week only, with a goal; null otherwise. */
  weeklyGoal: PlanGoalLine | null;
  /** The carry-over banner, or null (not the current week, nothing to move, or answered this week). */
  carryOver: PlanCarryOver | null;
  /** Up to 5 one-tap suggestions for an empty week: In progress, then starred. */
  suggestions: PlanPickItem[];
}

/** The weekly goal line from Insights' numbers, for the current week only (lead's decision, 2026-12-10); null without a goal or on any other week. */
export function goalLineFor(week: string, insights: { thisWeek: { weekStart: string; done: number; goal: WeeklyGoal } }): PlanGoalLine | null {
  const { goal, weekStart, done } = insights.thisWeek;
  if (goal === null || week !== weekStart) return null;
  return { goal, done, met: done >= goal, toGo: Math.max(0, goal - done) };
}

export interface PlanWeekInput {
  today: string;
  timeZone: TimeZone;
  week: string;
  /** The week's entries (and, for the current week, last week's, for carry-over), any order. */
  rows: readonly PlanEntryRow[];
  ctx: ItemContext;
  auto: readonly PlanAutoRow[];
  weeklyGoal: PlanGoalLine | null;
  /** user_settings.plan_carryover_dismissed: the week whose banner was answered (Not now, or a move). */
  carryOverAnswered: string | null;
  suggestions: readonly PlanPickItem[];
}

/** The /plan page for a week. */
export function planWeekView(input: PlanWeekInput): PlanWeekView {
  const { today, week } = input;
  const currentWeek = planWeekOf(today);
  const tense = weekTense(week, currentWeek);
  const mine = input.rows.filter((r) => r.week === week).sort(byPlanOrder);
  const views = mine.map((r) => entryView(r, input.ctx));
  const days = PLAN_DAYS.map((day): PlanDayView => {
    const date = dayDate(week, day);
    const entries = views.filter((v) => v.day === day);
    const { done, planned } = entryCounts(entries);
    return { day, date, heading: dayHeading(date, today), isToday: date === today, auto: input.auto.filter((a) => a.date === date), entries, counts: { done, planned } };
  });
  let carryOver: PlanCarryOver | null = null;
  if (tense === "current" && input.carryOverAnswered !== week) {
    const lastWeek = addDays(week, -7);
    const lastRows = input.rows.filter((r) => r.week === lastWeek);
    const candidates = carryOverCandidates(lastRows, mine, input.ctx);
    if (candidates.length > 0)
      carryOver = {
        fromWeek: lastWeek,
        count: candidates.length,
        entries: candidates.map((r) => entryView(r, input.ctx)),
        planned: carryOverPlanned(lastRows, mine, input.ctx).map((r) => entryView(r, input.ctx)),
      };
  }
  const last = lastPlannableWeek(currentWeek);
  return {
    today,
    timeZone: input.timeZone,
    currentWeek,
    week,
    weekEnd: weekEndOf(week),
    label: weekLabel(week, today),
    kicker: weekKicker(week, currentWeek),
    tense,
    prevWeek: week > PLAN_FIRST_WEEK ? addDays(week, -7) : null,
    nextWeek: week < last ? addDays(week, 7) : null,
    canPlan: weekProblem(week, currentWeek) === null,
    atLimit: mine.length >= PLAN_WEEK_MAX,
    days,
    anyDay: views.filter((v) => v.day === null),
    counts: { ...entryCounts(views), entries: mine.length, max: PLAN_WEEK_MAX, room: Math.max(0, PLAN_WEEK_MAX - mine.length) },
    weeklyGoal: tense === "current" ? input.weeklyGoal : null,
    carryOver,
    suggestions: input.suggestions.slice(0, PLAN_SUGGESTIONS_MAX),
  };
}

// =====================================================================================
// Home's card (design spec 15.10)

/** Today's entries Home shows; past this, "and N more today". */
export const PLAN_TODAY_CAP = 3;

export interface PlanTodayCard {
  /** Today's date. */
  date: string;
  week: string;
  /** "3 of 7 planned done this week": the page's N and M. */
  done: number;
  planned: number;
  /** Today's entries (not moved), up to three: not done first, then done, each in the order added. */
  today: PlanEntryView[];
  /** All of today's entries (not moved). */
  todayTotal: number;
  /** `todayTotal` minus those shown ("and 2 more today"). */
  more: number;
  /** Nothing planned this week (moved entries aside): the one line "Plan your week". */
  empty: boolean;
}

/** Home's card from this week's entries. */
export function planTodayCard(today: string, rows: readonly PlanEntryRow[], ctx: ItemContext, cap = PLAN_TODAY_CAP): PlanTodayCard {
  const week = planWeekOf(today);
  const views = rows
    .filter((r) => r.week === week)
    .sort(byPlanOrder)
    .map((r) => entryView(r, ctx));
  const { done, planned } = entryCounts(views);
  const todays = views.filter((v) => v.date === today && v.movedToWeek === null);
  const ordered = [...todays.filter((v) => !v.done), ...todays.filter((v) => v.done)];
  const shown = ordered.slice(0, Math.max(0, cap));
  return { date: today, week, done, planned, today: shown, todayTotal: todays.length, more: todays.length - shown.length, empty: views.every((v) => v.movedToWeek !== null) };
}

// =====================================================================================
// Exports (no row ids)

/** An entry in Download my data: every field saved, no ids. */
export interface PlanEntryExport {
  week: string;
  day: PlanDay | null;
  kind: PlanEntryKind;
  itemId: string | null;
  task: string | null;
  note: string | null;
  /** When a task was ticked; null for an item (its done state is in `progress`). */
  doneAt: string | null;
  movedToWeek: string | null;
  source: PlanSource;
  createdAt: string;
  updatedAt: string;
}

/** An entry in the Claude export. */
export interface ClaudePlanEntry {
  week: string;
  day: PlanDay | null;
  kind: PlanEntryKind;
  itemId: string | null;
  task: string | null;
  note: string | null;
  /** A task's own tick; for an item, the item's own done state. */
  done: boolean;
  movedToWeek: string | null;
  source: PlanSource;
}

/** The Claude export's `weeklyPlan` (M12-DESIGN "Claude sessions"): the current week and 4 before and after it. */
export interface WeeklyPlanExport {
  currentWeek: string;
  /** The first and last Monday covered. */
  fromWeek: string;
  toWeek: string;
  /** By week, then day (Any day last), then when added. */
  entries: ClaudePlanEntry[];
}

/** The weeks the Claude export covers around the current week. */
export const exportWeeks = (currentWeek: string) => ({ fromWeek: addDays(currentWeek, -7 * PLAN_EXPORT_WEEKS), toWeek: addDays(currentWeek, 7 * PLAN_EXPORT_WEEKS) });

/** Download my data's entry: field by field, so nothing added to the row later reaches it without a decision here. */
export const exportedEntry = (r: PlanEntryRow): PlanEntryExport => ({
  week: r.week,
  day: r.day,
  kind: entryKind(r),
  itemId: r.itemId,
  task: r.title,
  note: r.note,
  doneAt: r.doneAt,
  movedToWeek: r.movedToWeek,
  source: r.source,
  createdAt: r.createdAt,
  updatedAt: r.updatedAt,
});

/** The Claude export's entry: field by field too; an item's `done` is its own progress. */
export const claudeEntry = (r: PlanEntryRow, progress: ProgressMap): ClaudePlanEntry => ({
  week: r.week,
  day: r.day,
  kind: entryKind(r),
  itemId: r.itemId,
  task: r.title,
  note: r.note,
  done: r.itemId === null ? r.doneAt !== null : progress.get(r.itemId)?.done === true,
  movedToWeek: r.movedToWeek,
  source: r.source,
});
