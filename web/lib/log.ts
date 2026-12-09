// The learning log (M10, docs/M10-DESIGN.md): the pure rules. No database, no clock, no session:
// the spaced-revision schedule, the field checks, the messages the actions and POST /api/log answer
// with, the shapes the pages get, and the page's order and counts. The database side is
// lib/log-db.ts; the page reads are lib/my-log.ts; the actions are app/actions/log.ts; the
// endpoint is app/api/log/route.ts (lib/log-api.ts). Safe to import anywhere, client components
// included, so the Record revision Dialog's effect lines and the server agree.
//
// Dates ("YYYY-MM-DD") are dates in the person's time zone (M5c); the caller passes "today".
import { oneLine } from "./content-items";
import { addDays, daysBetween, formatDate } from "./dates";
import { cleanNotes } from "./jobs";
import {
  LAST_STAGE,
  LOG_DATE_MAX,
  LOG_DATE_MIN,
  LOG_LIMITS,
  LOG_OPEN_WEAK_MAX,
  LOG_RESULTS,
  LOG_REVISIONS_MAX,
  LOG_SOURCES,
  LOG_TOPICS_MAX,
  STAGE_INTERVALS,
  type LogResult,
  type LogSource,
  type LogStage,
} from "./log-types";

export { LAST_STAGE, LOG_DATE_MAX, LOG_DATE_MIN, LOG_LIMITS, LOG_OPEN_WEAK_MAX, LOG_RESULTS, LOG_REVISIONS_MAX, LOG_SOURCES, LOG_TOPICS_MAX, STAGE_INTERVALS };
export type { LogResult, LogSource, LogStage };

export const isLogResult = (value: unknown): value is LogResult => typeof value === "string" && (LOG_RESULTS as readonly string[]).includes(value);
export const isLogStage = (value: unknown): value is LogStage => value === 0 || value === 1 || value === 2;

/** A topic's or weak area's id: a uuid, as Postgres writes it (any case). */
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const isLogId = (value: unknown): value is string => typeof value === "string" && UUID.test(value);

/** The shape of an item id the app makes (`l1-3`, `r1-1-3`, `xr2-1-4`, `pp7`, `cr14`); whether the person can see it is checked on the server. */
const ITEM_ID = /^[a-z][a-z0-9-]{0,63}$/;
export const isItemIdShape = (value: unknown): value is string => typeof value === "string" && ITEM_ID.test(value);

/** True for a real calendar date "YYYY-MM-DD" from 2000 to 2100. */
export function isLogDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.toISOString().slice(0, 10) === value && value >= LOG_DATE_MIN && value <= LOG_DATE_MAX;
}

// =====================================================================================
// The schedule (M10-DESIGN 4)

/** Where a topic stands: its stage and next revision date; null is Learned (always at the last stage). */
export interface Schedule {
  stage: LogStage;
  nextRevision: string | null;
}

/** Days to the next revision at `stage`: 3, 7 or 21. */
export const intervalOf = (stage: LogStage) => STAGE_INTERVALS[stage];

/** A new topic: stage 0, due 3 days after it was first learned. */
export const firstSchedule = (firstLearned: string): Schedule => ({ stage: 0, nextRevision: addDays(firstLearned, intervalOf(0)) });

/**
 * The schedule after a revision with `result` on `date` from `stage`, counted from the revision's
 * date (not the old due date, so a late revision isn't punished twice):
 * - Good: up one stage, due `date` + that stage's interval; a Good at the last stage makes it Learned.
 * - Shaky: the same stage, due `date` + its interval.
 * - Missed: back to stage 0, due `date` + 3.
 */
export function nextRevision(stage: LogStage, result: LogResult, date: string): Schedule {
  if (result === "good") {
    if (stage >= LAST_STAGE) return { stage: LAST_STAGE, nextRevision: null };
    const up = (stage + 1) as LogStage;
    return { stage: up, nextRevision: addDays(date, intervalOf(up)) };
  }
  if (result === "shaky") return { stage, nextRevision: addDays(date, intervalOf(stage)) };
  return { stage: 0, nextRevision: addDays(date, intervalOf(0)) };
}

/** A revision dated before the topic's latest one: it goes into the history without moving the schedule. The same day counts as the latest. */
export const isBackdated = (date: string, latestRevision: string | null) => latestRevision !== null && date < latestRevision;

/**
 * What recording `result` on `date` does to a topic that isn't Learned: the new schedule, and
 * whether it moved (false for a back-dated revision, which keeps the schedule as it was).
 */
export function applyRevision(topic: Schedule & { latestRevision: string | null }, result: LogResult, date: string): Schedule & { moved: boolean } {
  if (isBackdated(date, topic.latestRevision)) return { stage: topic.stage, nextRevision: topic.nextRevision, moved: false };
  return { ...nextRevision(topic.stage, result, date), moved: true };
}

/** "Revise again" on a Learned topic: back to stage 0, due today + 3. */
export const reviseAgainSchedule = (today: string): Schedule => ({ stage: 0, nextRevision: addDays(today, intervalOf(0)) });

/** Due means the next revision is today or earlier, in the person's time zone. Learned topics are never due. */
export const isDue = (nextRevision: string | null, today: string) => nextRevision !== null && nextRevision <= today;

/** Days overdue (0 when due today or later, or Learned). */
export const daysOverdue = (nextRevision: string | null, today: string) => (nextRevision === null ? 0 : Math.max(0, daysBetween(nextRevision, today)));

// =====================================================================================
// Messages the actions and the endpoint answer with (design spec 13.10). The front end shows them
// as returned.

const count = (n: number) => n.toLocaleString("en-GB");

export const LOG_MESSAGES = {
  name: "Add the topic's name.",
  nameLength: (n: number) => `Topic names can be up to ${count(LOG_LIMITS.name)} characters. This has ${count(n)}.`,
  duplicate: (savedName: string) => `You already have a topic called “${savedName}”.`,
  date: "Use a real date.",
  firstLearnedFuture: "First learned can't be in the future.",
  firstLearnedAfterRevision: (earliest: string) => `First learned can't be after your first revision (${formatDate(earliest)}).`,
  nextRevisionPast: "Choose today or a later date.",
  item: "That item isn't available. Choose another, or choose “No linked item”.",
  confidence: "Choose a confidence from 1 to 5, or Not set.",
  notesLength: (n: number) => `Notes can be up to ${count(LOG_LIMITS.notes)} characters. This has ${count(n)}.`,
  result: "Choose how it went.",
  revisionFuture: "The date can't be in the future.",
  revisionBeforeFirst: (firstLearned: string) => `The date can't be before you first learned this topic (${formatDate(firstLearned)}).`,
  scoreBoth: "Fill in both numbers, such as 2 of 3, or leave both empty.",
  outOf: `The “out of” number can be from 1 to ${LOG_LIMITS.outOf}.`,
  score: (outOf: number) => `The score can be from 0 to ${outOf}.`,
  revisionNoteLength: (n: number) => `The note can be up to ${count(LOG_LIMITS.revisionNote)} characters. This has ${count(n)}.`,
  weakArea: "Add the weak area.",
  weakAreaLength: (n: number) => `Weak areas can be up to ${count(LOG_LIMITS.weakArea)} characters. This has ${count(n)}.`,
  weakAreaDate: "The date can't be in the future.",
  resolvedBeforeOpened: "A weak area can't be resolved before it was opened.",
  focusLength: (n: number) => `The focus can be up to ${count(LOG_LIMITS.focus)} characters. This has ${count(n)}.`,
  /** `limit` ("topics"): adding a 501st. */
  topicsLimit: `You have ${count(LOG_TOPICS_MAX)} topics, the most you can keep. Delete one you no longer need, then add this one.`,
  /** `limit` ("revisions"): a 51st revision of one topic. */
  revisionsLimit: `This topic has ${count(LOG_REVISIONS_MAX)} revisions, the most one topic can keep, so this one wasn't saved.`,
  /** `limit` ("weakAreas"), from "Add weak area". */
  weakLimit: `You have ${count(LOG_OPEN_WEAK_MAX)} open weak areas, the most you can keep. Resolve one, then add this one.`,
  /** `limit` ("weakAreas"), from Missed's "Add as a weak area": nothing was saved, the revision included. */
  weakLimitMissed: `You have ${count(LOG_OPEN_WEAK_MAX)} open weak areas, the most you can keep. Resolve one, or untick “Add as a weak area”.`,
  /** `limit` ("weakAreas"), from Reopen. */
  weakLimitReopen: `You have ${count(LOG_OPEN_WEAK_MAX)} open weak areas, the most you can keep. Resolve one before reopening this.`,
  /** `learned`: recording a revision on a topic that is Learned (finished in another tab). */
  learned: (name: string) => `${name} was marked learned in another tab, so this wasn't saved. Open it to revise it again.`,
  /** POST /api/log while the section is hidden. */
  sectionOff: "The learning log is turned off in Settings.",
  /** A field of the wrong type (only a crafted request sends one). */
  bad: "That can't be saved.",
  /** `not-found`: no such topic, or another person's (the two look the same). */
  notFound: "That topic isn't there any more. Reload the page.",
  weakNotFound: "That weak area isn't there any more. Reload the page.",
  /** `conflict`: the stale-tab guard on the topic page. Pairs with "Load the saved version". */
  conflict:
    "This topic was changed in another tab, on another device or by a Claude session after you opened it, so your edits weren't saved. Copy anything you need, then load the saved version.",
  /** `invalid`: a `loadedUpdatedAt` that isn't a date and time (only a crafted or broken form sends one). */
  badLoadedAt: "This form's copy of the topic is out of date. Reload the page.",
} as const;

/** Which limit a `limit` answer is about. */
export type LogLimit = "topics" | "revisions" | "weakAreas";

// =====================================================================================
// Field checks

/** The fields, as `ActionError.field` names them. */
export type LogField =
  | "name"
  | "firstLearned"
  | "itemId"
  | "nextRevision"
  | "confidence"
  | "notes"
  | "result"
  | "date"
  | "score"
  | "outOf"
  | "note"
  | "weakArea"
  | "topicId"
  | "openedOn"
  | "resolvedOn"
  | "focus";

export type FieldCheck<T> = { ok: true; value: T } | { ok: false; field: LogField; message: string };

const failField = (field: LogField, message: string): { ok: false; field: LogField; message: string } => ({ ok: false, field, message });
const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const isEmpty = (v: unknown) => v === undefined || v === null || v === "";

/** A topic's name: one line, 1 to 120 characters, cleaned as content titles are. */
export function checkTopicName(value: unknown): FieldCheck<string> {
  if (value !== undefined && value !== null && typeof value !== "string") return failField("name", LOG_MESSAGES.bad);
  const name = oneLine(typeof value === "string" ? value : "");
  if (name === "") return failField("name", LOG_MESSAGES.name);
  if (name.length > LOG_LIMITS.name) return failField("name", LOG_MESSAGES.nameLength(name.length));
  return { ok: true, value: name };
}

/** The key two names are compared by: letter case ignored (the database's unique index uses lower()). */
export const nameKey = (name: string) => name.toLowerCase();

/** A date that can't be after today: empty is `fallback` (today when left out), anything else a real date up to `today`. */
function checkPastDate(value: unknown, today: string, field: LogField, futureMessage: string, fallback: string | null = today): FieldCheck<string | null> {
  if (isEmpty(value)) return { ok: true, value: fallback };
  if (!isLogDate(value)) return failField(field, LOG_MESSAGES.date);
  if (value > today) return failField(field, futureMessage);
  return { ok: true, value };
}

/** Confidence: empty is null; otherwise a whole number from 1 to 5 (a number, or its digits as text, as a select sends it). */
export function checkConfidence(value: unknown): FieldCheck<number | null> {
  if (isEmpty(value)) return { ok: true, value: null };
  const n = typeof value === "string" && /^\d{1,2}$/.test(value.trim()) ? Number(value.trim()) : value;
  if (typeof n !== "number" || !Number.isInteger(n) || n < 1 || n > 5) return failField("confidence", LOG_MESSAGES.confidence);
  return { ok: true, value: n };
}

/** Notes: plain text over several lines (cleanNotes), up to 2,000 characters; empty is "". */
export function checkNotes(value: unknown): FieldCheck<string> {
  if (isEmpty(value)) return { ok: true, value: "" };
  if (typeof value !== "string") return failField("notes", LOG_MESSAGES.bad);
  const notes = cleanNotes(value);
  if (notes.length > LOG_LIMITS.notes) return failField("notes", LOG_MESSAGES.notesLength(notes.length));
  return { ok: true, value: notes };
}

/** A linked item's id: empty is null; otherwise the shape of an id (whether the person can see it is the server's check). */
export function checkItemId(value: unknown): FieldCheck<string | null> {
  if (isEmpty(value)) return { ok: true, value: null };
  if (!isItemIdShape(value)) return failField("itemId", LOG_MESSAGES.item);
  return { ok: true, value };
}

/** A weak area's text: one line, 1 to 200 characters. */
export function checkWeakAreaText(value: unknown): FieldCheck<string> {
  if (value !== undefined && value !== null && typeof value !== "string") return failField("weakArea", LOG_MESSAGES.bad);
  const text = oneLine(typeof value === "string" ? value : "");
  if (text === "") return failField("weakArea", LOG_MESSAGES.weakArea);
  if (text.length > LOG_LIMITS.weakArea) return failField("weakArea", LOG_MESSAGES.weakAreaLength(text.length));
  return { ok: true, value: text };
}

/** The current focus: one line, up to 200 characters; empty (or only spaces) is null, which clears it. */
export function checkFocus(value: unknown): FieldCheck<string | null> {
  if (isEmpty(value)) return { ok: true, value: null };
  if (typeof value !== "string") return failField("focus", LOG_MESSAGES.bad);
  const focus = oneLine(value);
  if (focus === "") return { ok: true, value: null };
  if (focus.length > LOG_LIMITS.focus) return failField("focus", LOG_MESSAGES.focusLength(focus.length));
  return { ok: true, value: focus };
}

/** What "Add topic" sends (the rest can be filled in later). Dates are "YYYY-MM-DD". */
export interface NewTopicInput {
  name: string;
  /** Today when left out. */
  firstLearned?: string | null;
  itemId?: string | null;
  confidence?: number | string | null;
  notes?: string | null;
}

/** A checked new topic. */
export interface NewTopicDraft {
  name: string;
  firstLearned: string;
  itemId: string | null;
  confidence: number | null;
  notes: string;
}

/** Checks a new topic: name, first learned (today when empty, never in the future), an optional item id's shape, confidence and notes. */
export function validateNewTopic(input: unknown, today: string): FieldCheck<NewTopicDraft> {
  if (!isRecord(input)) return failField("name", LOG_MESSAGES.name);
  const name = checkTopicName(input.name);
  if (!name.ok) return name;
  const firstLearned = checkPastDate(input.firstLearned, today, "firstLearned", LOG_MESSAGES.firstLearnedFuture);
  if (!firstLearned.ok) return firstLearned;
  const itemId = checkItemId(input.itemId);
  if (!itemId.ok) return itemId;
  const confidence = checkConfidence(input.confidence);
  if (!confidence.ok) return confidence;
  const notes = checkNotes(input.notes);
  if (!notes.ok) return notes;
  return { ok: true, value: { name: name.value, firstLearned: firstLearned.value!, itemId: itemId.value, confidence: confidence.value, notes: notes.value } };
}

/** What the topic page's "Save changes" sends: every field. `nextRevision` is ignored for a Learned topic. */
export interface TopicEditInput {
  name: string;
  firstLearned: string;
  itemId?: string | null;
  nextRevision?: string | null;
  confidence?: number | string | null;
  notes?: string | null;
}

export interface TopicEditDraft {
  name: string;
  firstLearned: string;
  itemId: string | null;
  /** Null for a Learned topic (unchanged). */
  nextRevision: string | null;
  confidence: number | null;
  notes: string;
}

/**
 * Checks the topic page's form against the topic as saved: first learned never in the future nor
 * after the earliest revision; the next revision a real date that, when it changes, is today or
 * later (an unchanged overdue date is kept, so the person can still edit the notes of an overdue
 * topic); nothing to check for a Learned topic's next revision (it stays none).
 */
export function validateTopicEdit(
  input: unknown,
  today: string,
  saved: { nextRevision: string | null; earliestRevision: string | null },
): FieldCheck<TopicEditDraft> {
  if (!isRecord(input)) return failField("name", LOG_MESSAGES.name);
  const name = checkTopicName(input.name);
  if (!name.ok) return name;
  const itemId = checkItemId(input.itemId);
  if (!itemId.ok) return itemId;
  if (isEmpty(input.firstLearned)) return failField("firstLearned", LOG_MESSAGES.date);
  const firstLearned = checkPastDate(input.firstLearned, today, "firstLearned", LOG_MESSAGES.firstLearnedFuture);
  if (!firstLearned.ok) return firstLearned;
  if (saved.earliestRevision !== null && firstLearned.value! > saved.earliestRevision) return failField("firstLearned", LOG_MESSAGES.firstLearnedAfterRevision(saved.earliestRevision));
  let next: string | null = null;
  if (saved.nextRevision !== null) {
    if (!isLogDate(input.nextRevision)) return failField("nextRevision", LOG_MESSAGES.date);
    if (input.nextRevision !== saved.nextRevision && input.nextRevision < today) return failField("nextRevision", LOG_MESSAGES.nextRevisionPast);
    next = input.nextRevision;
  }
  const confidence = checkConfidence(input.confidence);
  if (!confidence.ok) return confidence;
  const notes = checkNotes(input.notes);
  if (!notes.ok) return notes;
  return { ok: true, value: { name: name.value, firstLearned: firstLearned.value!, itemId: itemId.value, nextRevision: next, confidence: confidence.value, notes: notes.value } };
}

/** What the Record revision Dialog sends. */
export interface RevisionInput {
  result: LogResult;
  /** Today when left out. */
  date?: string | null;
  score?: number | string | null;
  outOf?: number | string | null;
  note?: string | null;
  /** Missed only: also add a weak area with this text, in the same save (all or nothing). Ignored for Good and Shaky. */
  weakArea?: string | null;
}

export interface RevisionDraft {
  result: LogResult;
  date: string;
  score: number | null;
  outOf: number | null;
  note: string;
  /** Missed with "Add as a weak area" ticked; null otherwise. */
  weakArea: string | null;
}

/** A whole number from a number field: a number, or its digits as text. Null when it isn't one. */
const wholeNumber = (v: unknown): number | null => {
  if (typeof v === "number") return Number.isInteger(v) ? v : null;
  if (typeof v === "string" && /^-?\d{1,3}$/.test(v.trim())) return Number(v.trim());
  return null;
};

/**
 * Checks a revision of a topic first learned on `firstLearned`: a result; a date (today when empty)
 * never in the future nor before the topic was first learned; a score as both numbers or neither,
 * "out of" 1 to 20 and the score 0 up to it; a one-line note up to 1,000 characters; and, for
 * Missed only, the optional weak area's text.
 */
export function validateRevision(input: unknown, today: string, firstLearned: string): FieldCheck<RevisionDraft> {
  if (!isRecord(input)) return failField("result", LOG_MESSAGES.result);
  if (!isLogResult(input.result)) return failField("result", LOG_MESSAGES.result);
  const date = checkPastDate(input.date, today, "date", LOG_MESSAGES.revisionFuture);
  if (!date.ok) return date;
  if (date.value! < firstLearned) return failField("date", LOG_MESSAGES.revisionBeforeFirst(firstLearned));
  let score: number | null = null;
  let outOf: number | null = null;
  const hasScore = !isEmpty(input.score);
  const hasOutOf = !isEmpty(input.outOf);
  if (hasScore !== hasOutOf) return failField(hasScore ? "outOf" : "score", LOG_MESSAGES.scoreBoth);
  if (hasScore) {
    outOf = wholeNumber(input.outOf);
    if (outOf === null || outOf < 1 || outOf > LOG_LIMITS.outOf) return failField("outOf", LOG_MESSAGES.outOf);
    score = wholeNumber(input.score);
    if (score === null || score < 0 || score > outOf) return failField("score", LOG_MESSAGES.score(outOf));
  }
  if (!isEmpty(input.note) && typeof input.note !== "string") return failField("note", LOG_MESSAGES.bad);
  const note = oneLine(typeof input.note === "string" ? input.note : "");
  if (note.length > LOG_LIMITS.revisionNote) return failField("note", LOG_MESSAGES.revisionNoteLength(note.length));
  let weakArea: string | null = null;
  if (input.result === "missed" && !isEmpty(input.weakArea)) {
    const text = checkWeakAreaText(input.weakArea);
    if (!text.ok) return text;
    weakArea = text.value;
  }
  return { ok: true, value: { result: input.result, date: date.value!, score, outOf, note, weakArea } };
}

// =====================================================================================
// What the pages get. Dates are "YYYY-MM-DD" in the person's time zone; times are ISO timestamps.

/** A topic as the lists show it. */
export interface LogTopicRow {
  id: string;
  name: string;
  itemId: string | null;
  firstLearned: string;
  confidence: number | null;
  stage: LogStage;
  /** Null when Learned. */
  nextRevision: string | null;
  /** The date of the Good that finished it (its latest revision); null unless Learned. */
  learnedOn: string | null;
  source: LogSource;
  /** For search (the lists don't show them). */
  notes: string;
  /** Whether an open weak area is tied to it (the "Weak area" filter). */
  hasOpenWeakArea: boolean;
  revisionCount: number;
  /** The latest revision's date (the Dialog's back-dated line), or null. */
  latestRevision: string | null;
  /** The earliest revision's date ("First learned can't be after your first revision"), or null. */
  earliestRevision: string | null;
  createdAt: string;
  /** To the millisecond: send it back as `loadedUpdatedAt`. */
  updatedAt: string;
}

/** A weak area. */
export interface WeakAreaRow {
  id: string;
  text: string;
  /** Null when not tied to a topic, or the topic was deleted. */
  topicId: string | null;
  topicName: string | null;
  openedOn: string;
  /** Null while open. */
  resolvedOn: string | null;
  source: LogSource;
  createdAt: string;
  updatedAt: string;
}

/** One revision, in the topic's history. */
export interface LogRevision {
  revisedOn: string;
  result: LogResult;
  score: number | null;
  outOf: number | null;
  note: string;
  source: LogSource;
  createdAt: string;
}

/** Where the topic's linked item is: its title and page while the person can see it. */
export interface LinkedItem {
  id: string;
  /** False when the item isn't one the person can see now (unpublished, its section hidden, or gone): the page then shows the id only. */
  available: boolean;
  title: string | null;
  /** "/roadmap#item-l1-3", or null when not available. */
  href: string | null;
  /** "Roadmap tasks", "Reading" … (the picker's Section), or null when not available. */
  sectionLabel: string | null;
}

/** One topic with everything, for /log/{id}. */
export interface LogTopic extends LogTopicRow {
  linkedItem: LinkedItem | null;
  /** By date, oldest first; the same date in the order recorded. */
  revisions: LogRevision[];
  /** Open weak areas tied to it (the Delete Dialog says one stays). */
  weakAreaCount: number;
}

export interface LogCounts {
  /** Topics due today, overdue included. */
  due: number;
  overdue: number;
  learned: number;
  openWeak: number;
  /** Every topic, learned included (the 500 limit). */
  topics: number;
}

/** The /log page. */
export interface LogOverview {
  today: string;
  /** Due today or overdue: oldest next revision first; the same date, oldest first learned first. */
  due: LogTopicRow[];
  /** Not due yet and not learned: soonest first; the same date, name A to Z. */
  upcoming: LogTopicRow[];
  /** Most recently learned first; the same date, name A to Z. */
  learned: LogTopicRow[];
  weakAreas: {
    /** Oldest opened first. */
    open: WeakAreaRow[];
    /** Most recently resolved first. */
    resolved: WeakAreaRow[];
  };
  currentFocus: string | null;
  counts: LogCounts;
  max: { topics: number; openWeak: number; revisions: number };
}

const byName = (a: { name: string }, b: { name: string }) => a.name.localeCompare(b.name, "en", { sensitivity: "base" });
const byDate = (a: string | null, b: string | null) => (a === b ? 0 : (a ?? "") < (b ?? "") ? -1 : 1);

/** The page's lists, orders and counts for `today` (M10-DESIGN 7; design spec 13.6 to 13.8). */
export function logOverview(topics: readonly LogTopicRow[], weakAreas: readonly WeakAreaRow[], currentFocus: string | null, today: string): LogOverview {
  const due = topics.filter((t) => isDue(t.nextRevision, today)).sort((a, b) => byDate(a.nextRevision, b.nextRevision) || byDate(a.firstLearned, b.firstLearned) || byName(a, b));
  const upcoming = topics.filter((t) => t.nextRevision !== null && t.nextRevision > today).sort((a, b) => byDate(a.nextRevision, b.nextRevision) || byName(a, b));
  const learned = topics.filter((t) => t.nextRevision === null).sort((a, b) => byDate(b.learnedOn, a.learnedOn) || byName(a, b));
  const open = weakAreas.filter((w) => w.resolvedOn === null).sort((a, b) => byDate(a.openedOn, b.openedOn) || byDate(a.createdAt, b.createdAt));
  const resolved = weakAreas.filter((w) => w.resolvedOn !== null).sort((a, b) => byDate(b.resolvedOn, a.resolvedOn) || byDate(b.updatedAt, a.updatedAt));
  return {
    today,
    due,
    upcoming,
    learned,
    weakAreas: { open, resolved },
    currentFocus,
    counts: {
      due: due.length,
      overdue: due.filter((t) => t.nextRevision! < today).length,
      learned: learned.length,
      openWeak: open.length,
      topics: topics.length,
    },
    max: { topics: LOG_TOPICS_MAX, openWeak: LOG_OPEN_WEAK_MAX, revisions: LOG_REVISIONS_MAX },
  };
}

// =====================================================================================
// Exports (no row ids)

/** A topic in Download my data and the Claude export: every field the person (or Claude) saved, and its revisions. */
export interface LogTopicExport {
  name: string;
  /** The linked item's id (`l1-3`), or null. */
  itemId: string | null;
  firstLearned: string;
  confidence: number | null;
  stage: LogStage;
  /** Null when Learned. */
  nextRevision: string | null;
  learned: boolean;
  notes: string;
  source: LogSource;
  createdAt: string;
  updatedAt: string;
  /** Oldest first. */
  revisions: LogRevision[];
}

export interface WeakAreaExport {
  text: string;
  /** The tied topic's name, or null. */
  topic: string | null;
  openedOn: string;
  resolvedOn: string | null;
  source: LogSource;
  createdAt: string;
}

/** The learning log in the exports. */
export interface LearningLogExport {
  currentFocus: string | null;
  /** Oldest first. */
  topics: LogTopicExport[];
  /** Oldest opened first. */
  weakAreas: WeakAreaExport[];
}

// =====================================================================================
// The stale-tab guard's copy of `updatedAt`

/** ISO 8601 date and time with seconds and a zone ("2026-12-09T10:15:30.123Z", "…+05:30"), as `updatedAt` is sent. */
const ISO_DATE_TIME = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.\d{1,6})?(?:Z|[+-](\d{2}):(\d{2}))$/;

/** The milliseconds of a form's `loadedUpdatedAt`, or null when it isn't a real ISO date and time (as app/actions/jobs.ts reads it). */
export function parseLoadedAt(value: unknown): number | null {
  if (typeof value !== "string" || value.length > 40) return null;
  const m = ISO_DATE_TIME.exec(value);
  if (!m) return null;
  const [year, month, day, hour, minute, second] = m.slice(1, 7).map(Number) as [number, number, number, number, number, number];
  const days = new Date(Date.UTC(year, month, 0)).getUTCDate();
  if (month < 1 || month > 12 || day < 1 || day > days || hour > 23 || minute > 59 || second > 59) return null;
  if (m[7] !== undefined && (Number(m[7]) > 23 || Number(m[8]) > 59)) return null;
  const ms = Date.parse(value);
  return Number.isFinite(ms) ? ms : null;
}
