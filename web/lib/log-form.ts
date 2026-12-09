// The learning log's forms in the browser (M10, design spec 13.5, 13.6, 13.9 and 13.10): the
// values each form holds, the checks it runs before sending (the server's rules and words, from
// lib/log.ts, so the server's answer is only a fallback), and what it sends. Pure functions, safe
// to import anywhere, client components included.
//
// Checks run on save with `required: true` (an empty name or result is a problem), and on blur with
// `required: false` (only a field with something in it is checked), as the other forms do (11.4).
import {
  LOG_LIMITS,
  LOG_MESSAGES,
  type LogResult,
  type LogTopicRow,
  type NewTopicInput,
  type RevisionInput,
  type TopicEditInput,
  checkNotes,
  checkTopicName,
  checkWeakAreaText,
  isLogDate,
} from "./log";
import { oneLine } from "./content-items";

/** A form's problems, by field; a field without one isn't there. */
export type Problems<F extends string> = Partial<Record<F, string>>;

/** The first field with a problem, in the form's order, or null. */
export function firstProblem<F extends string>(problems: Problems<F>, order: readonly F[]): F | null {
  return order.find((f) => problems[f]) ?? null;
}

/** Whether a field name from the server is one of the form's. */
export const isFieldOf = <F extends string>(field: string | undefined, order: readonly F[]): field is F => field !== undefined && (order as readonly string[]).includes(field);

const nameProblem = (name: string, required: boolean): string | null => {
  if (!required && oneLine(name) === "") return null;
  const check = checkTopicName(name);
  return check.ok ? null : check.message;
};

/** A date that can't be after `today` (first learned, a revision's date). */
const pastDateProblem = (value: string, today: string, future: string, required: boolean): string | null => {
  if (value === "") return required ? LOG_MESSAGES.date : null;
  if (!isLogDate(value)) return LOG_MESSAGES.date;
  if (value > today) return future;
  return null;
};

// =====================================================================================
// Add topic (13.5)

export const ADD_TOPIC_FIELDS = ["name", "firstLearned", "itemId"] as const;
export type AddTopicField = (typeof ADD_TOPIC_FIELDS)[number];

export interface AddTopicValues {
  name: string;
  firstLearned: string;
  /** "" for no linked item. */
  itemId: string;
}

export const emptyAddTopic = (today: string): AddTopicValues => ({ name: "", firstLearned: today, itemId: "" });

export function addTopicProblems(v: AddTopicValues, today: string, opts: { required: boolean } = { required: true }): Problems<AddTopicField> {
  const out: Problems<AddTopicField> = {};
  const name = nameProblem(v.name, opts.required);
  if (name) out.name = name;
  const first = pastDateProblem(v.firstLearned, today, LOG_MESSAGES.firstLearnedFuture, opts.required);
  if (first) out.firstLearned = first;
  return out;
}

export const addTopicInput = (v: AddTopicValues): NewTopicInput => ({ name: v.name, firstLearned: v.firstLearned || null, itemId: v.itemId || null });

// =====================================================================================
// The topic page's form (13.9)

export const EDIT_TOPIC_FIELDS = ["name", "itemId", "firstLearned", "nextRevision", "confidence", "notes"] as const;
export type EditTopicField = (typeof EDIT_TOPIC_FIELDS)[number];

export interface EditTopicValues {
  name: string;
  itemId: string;
  firstLearned: string;
  /** "" for a Learned topic (the field isn't shown). */
  nextRevision: string;
  /** "" for Not set, or "1" to "5". */
  confidence: string;
  notes: string;
}

export const toEditTopicValues = (t: Pick<LogTopicRow, "name" | "itemId" | "firstLearned" | "nextRevision" | "confidence" | "notes">): EditTopicValues => ({
  name: t.name,
  itemId: t.itemId ?? "",
  firstLearned: t.firstLearned,
  nextRevision: t.nextRevision ?? "",
  confidence: t.confidence === null ? "" : String(t.confidence),
  notes: t.notes,
});

export const sameEditTopicValues = (a: EditTopicValues, b: EditTopicValues) => EDIT_TOPIC_FIELDS.every((f) => a[f] === b[f]);

/**
 * The topic page's checks against the topic as saved: first learned never in the future nor after
 * the earliest revision; the next revision (not for a Learned topic) a real date that, when it
 * changed, is today or later; notes up to 2,000 characters.
 */
export function editTopicProblems(
  v: EditTopicValues,
  today: string,
  saved: Pick<LogTopicRow, "nextRevision" | "earliestRevision">,
  opts: { required: boolean } = { required: true },
): Problems<EditTopicField> {
  const out: Problems<EditTopicField> = {};
  const name = nameProblem(v.name, opts.required);
  if (name) out.name = name;
  const first = pastDateProblem(v.firstLearned, today, LOG_MESSAGES.firstLearnedFuture, opts.required);
  if (first) out.firstLearned = first;
  else if (isLogDate(v.firstLearned) && saved.earliestRevision !== null && v.firstLearned > saved.earliestRevision) {
    out.firstLearned = LOG_MESSAGES.firstLearnedAfterRevision(saved.earliestRevision);
  }
  if (saved.nextRevision !== null) {
    if (v.nextRevision === "") {
      if (opts.required) out.nextRevision = LOG_MESSAGES.date;
    } else if (!isLogDate(v.nextRevision)) out.nextRevision = LOG_MESSAGES.date;
    else if (v.nextRevision !== saved.nextRevision && v.nextRevision < today) out.nextRevision = LOG_MESSAGES.nextRevisionPast;
  }
  const notes = checkNotes(v.notes);
  if (!notes.ok) out.notes = notes.message;
  return out;
}

export const editTopicInput = (v: EditTopicValues): TopicEditInput => ({
  name: v.name,
  itemId: v.itemId || null,
  firstLearned: v.firstLearned,
  nextRevision: v.nextRevision || null,
  confidence: v.confidence || null,
  notes: v.notes,
});

// =====================================================================================
// The Record revision Dialog (13.6)

export const REVISION_FIELDS = ["result", "weakArea", "date", "score", "outOf", "note"] as const;
export type RevisionField = (typeof REVISION_FIELDS)[number];

export interface RevisionValues {
  /** "" until one is chosen: none is chosen at first. */
  result: LogResult | "";
  /** Missed only: "Add as a weak area". */
  addWeak: boolean;
  weakArea: string;
  date: string;
  score: string;
  outOf: string;
  note: string;
}

/** The Dialog as it opens: no result, today's date, the weak area's text filled with the topic's name. */
export const emptyRevision = (today: string, topicName: string): RevisionValues => ({
  result: "",
  addWeak: false,
  weakArea: topicName,
  date: today,
  score: "",
  outOf: "",
  note: "",
});

const WHOLE = /^\d{1,3}$/;

/** The Dialog's checks (13.10), with the topic's first-learned date. */
export function revisionProblems(v: RevisionValues, today: string, firstLearned: string, opts: { required: boolean } = { required: true }): Problems<RevisionField> {
  const out: Problems<RevisionField> = {};
  if (v.result === "" && opts.required) out.result = LOG_MESSAGES.result;
  if (v.result === "missed" && v.addWeak) {
    if (opts.required || oneLine(v.weakArea) !== "") {
      const weak = checkWeakAreaText(v.weakArea);
      if (!weak.ok) out.weakArea = weak.message;
    }
  }
  const date = pastDateProblem(v.date, today, LOG_MESSAGES.revisionFuture, opts.required);
  if (date) out.date = date;
  else if (isLogDate(v.date) && v.date < firstLearned) out.date = LOG_MESSAGES.revisionBeforeFirst(firstLearned);
  const score = v.score.trim();
  const outOf = v.outOf.trim();
  if (score !== "" || outOf !== "") {
    if (score === "" || outOf === "") {
      if (opts.required) out[score === "" ? "score" : "outOf"] = LOG_MESSAGES.scoreBoth;
    } else {
      const o = WHOLE.test(outOf) ? Number(outOf) : NaN;
      if (!(o >= 1 && o <= LOG_LIMITS.outOf)) out.outOf = LOG_MESSAGES.outOf;
      else {
        const s = WHOLE.test(score) ? Number(score) : NaN;
        if (!(s >= 0 && s <= o)) out.score = LOG_MESSAGES.score(o);
      }
    }
  }
  const note = oneLine(v.note);
  if (note.length > LOG_LIMITS.revisionNote) out.note = LOG_MESSAGES.revisionNoteLength(note.length);
  return out;
}

export function revisionInput(v: RevisionValues): RevisionInput {
  return {
    result: v.result as LogResult,
    date: v.date || null,
    score: v.score.trim() || null,
    outOf: v.outOf.trim() || null,
    note: v.note || null,
    weakArea: v.result === "missed" && v.addWeak ? v.weakArea : null,
  };
}

/** Where a server field lands in the Dialog ("weakArea" from the checkbox's text). */
export const revisionFieldOf = (field: string | undefined): RevisionField | null => (isFieldOf(field, REVISION_FIELDS) ? field : null);

// =====================================================================================
// After a row leaves a list: which row's button takes focus

/**
 * After the row `goneId` left a list of `ids` (in the order shown): the next row, else the previous
 * one, else null (the caller focuses the card's heading or button).
 */
export function focusAfter(ids: readonly string[], goneId: string): string | null {
  const at = ids.indexOf(goneId);
  if (at < 0) return null;
  return ids[at + 1] ?? ids[at - 1] ?? null;
}
