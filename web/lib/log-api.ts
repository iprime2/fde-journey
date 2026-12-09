// POST /api/log (M10, docs/M10-DESIGN.md "The mentor endpoint"): what a Claude session may write to
// the key's person's learning log, and how. Server-only.
//
// A request is one JSON object, at most 16 KB, holding 1 to 20 operations:
//
//   { "operations": [
//       { "op": "upsertTopic", "ref": "2026-12-09-t-7f3a", "name": "Chunking strategies", "firstLearned": "2026-12-01", "itemId": "l1-3", "confidence": 3, "notes": "…" },
//       { "op": "recordRevision", "ref": "2026-12-09-r-7f3b", "topic": "Chunking strategies", "result": "good", "date": "2026-12-04", "score": 2, "outOf": 3, "note": "…" },
//       { "op": "addWeakArea", "text": "Mixing up recall and precision", "topic": "Eval metrics", "openedOn": "2026-12-03" },
//       { "op": "resolveWeakArea", "text": "Mixing up recall and precision", "resolvedOn": "2026-12-08" },
//       { "op": "setFocus", "focus": "RAG evaluation this week" }
//   ] }
//
// - upsertTopic adds a topic, or updates the one with that name (letter case ignored): only the
//   fields sent change (confidence, notes, linked item; null clears). `firstLearned` is for adding;
//   on an existing topic it must be left out or match.
// - recordRevision records a revision of a topic found by its name, with the app's rules.
// - addWeakArea opens a weak area, optionally tied to a topic by name; one already open with the
//   same text is left as it is ("unchanged").
// - resolveWeakArea resolves the oldest open weak area with exactly that text, on `resolvedOn`, or
//   today (never before the day it was opened) when left out.
// - setFocus sets the current focus; null or "" clears it.
// Nothing can be deleted, and nothing outside the log changes. Every field is checked with the same
// rules as the app's forms; operations run in order (a later one sees what an earlier one added),
// and all of them are saved or none. Each may carry a `ref` (1 to 64 printable characters, no
// spaces; make each one unique, such as "2026-12-09-r-7f3a"): a later request with the same ref
// and the same operation (within 30 days) gets the first answer back, marked `"replayed": true`,
// and writes nothing for it. The same ref with a different operation is refused (422).
import "server-only";
import { createHash } from "node:crypto";
import { type Db } from "@/db/client";
import type { SectionChoices } from "./access-types";
import { formatDate } from "./dates";
import {
  LOG_MESSAGES,
  checkConfidence,
  checkFocus,
  checkItemId,
  checkNotes,
  checkTopicName,
  checkWeakAreaText,
  isLogDate,
  validateRevision,
} from "./log";
import { type RefToKeep, planAndCommit } from "./log-db";
import type { LogDraft, PlanTopic, PlanWeak } from "./log-plan";
import { LOG_API_MAX_OPERATIONS, LOG_LIMITS, STAGE_INTERVALS, type LogStage } from "./log-types";
import { visibleItems } from "./my-log";
import { ensureOwnerSettings } from "./settings-db";

export const LOG_OPS = ["upsertTopic", "recordRevision", "addWeakArea", "resolveWeakArea", "setFocus"] as const;
export type LogOp = (typeof LOG_OPS)[number];

/** The fields each operation may carry, besides `op` and `ref`. Anything else is refused. */
const FIELDS: Record<LogOp, readonly string[]> = {
  upsertTopic: ["name", "firstLearned", "confidence", "notes", "itemId"],
  recordRevision: ["topic", "result", "date", "score", "outOf", "note"],
  addWeakArea: ["text", "topic", "openedOn"],
  resolveWeakArea: ["text", "resolvedOn"],
  setFocus: ["focus"],
};

/** An operation as sent: its kind, its ref, and its other fields unchecked (checked when applied). */
export interface LogOperation {
  op: LogOp;
  ref: string | null;
  fields: Record<string, unknown>;
}

/** A ref: 1 to 64 printable ASCII characters, no spaces. */
const REF = /^[\x21-\x7e]{1,64}$/;

/** A refusal, with the 1-based number of the operation it is about (none for the body as a whole). */
export interface LogApiError {
  status: 400 | 422;
  error: string;
  operation?: number;
}

const lowerFirst = (text: string) => text.charAt(0).toLowerCase() + text.slice(1);
const atOp = (n: number, message: string): LogApiError => ({ status: 422, error: `Operation ${n}: ${lowerFirst(message)}`, operation: n });
const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

/** The body's shape: `{ "operations": [ … ] }` with 1 to 20 operations, each a known kind with only its own fields, and refs unique. */
export function parseLogRequest(body: unknown): { ok: true; operations: LogOperation[] } | { ok: false; error: LogApiError } {
  const shape = `The body must be a JSON object: {"operations": [ … ]} with 1 to ${LOG_API_MAX_OPERATIONS} operations.`;
  if (!isRecord(body) || !Array.isArray(body.operations) || Object.keys(body).some((k) => k !== "operations")) return { ok: false, error: { status: 400, error: shape } };
  const list = body.operations;
  if (list.length === 0 || list.length > LOG_API_MAX_OPERATIONS) return { ok: false, error: { status: 400, error: shape } };
  const operations: LogOperation[] = [];
  const refs = new Map<string, number>();
  for (const [i, raw] of list.entries()) {
    const n = i + 1;
    if (!isRecord(raw)) return { ok: false, error: atOp(n, "Each operation must be a JSON object.") };
    const op = raw.op;
    if (typeof op !== "string" || !(LOG_OPS as readonly string[]).includes(op)) return { ok: false, error: atOp(n, `"op" must be one of ${LOG_OPS.join(", ")}.`) };
    const kind = op as LogOp;
    let ref: string | null = null;
    if (raw.ref !== undefined && raw.ref !== null) {
      if (typeof raw.ref !== "string" || !REF.test(raw.ref)) return { ok: false, error: atOp(n, `"ref" must be 1 to ${LOG_LIMITS.ref} printable characters without spaces.`) };
      const earlier = refs.get(raw.ref);
      if (earlier !== undefined) return { ok: false, error: atOp(n, `The ref is used by operation ${earlier} too.`) };
      refs.set(raw.ref, n);
      ref = raw.ref;
    }
    const fields: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(raw)) {
      if (key === "op" || key === "ref") continue;
      if (!FIELDS[kind].includes(key)) return { ok: false, error: atOp(n, `${kind} has no field "${key}".`) };
      fields[key] = value;
    }
    operations.push({ op: kind, ref, fields });
  }
  return { ok: true, operations };
}

// =====================================================================================
// Answers

/** A topic as the answer gives it: enough to tell the person "Next revision: 16 Dec". */
export interface TopicAnswer {
  name: string;
  stage: LogStage;
  /** "3-day", "7-day", "21-day" (the gap before the next revision), or "Learned". */
  stageLabel: string;
  /** "YYYY-MM-DD", or null when Learned. */
  nextRevision: string | null;
  learned: boolean;
}

export interface WeakAreaAnswer {
  text: string;
  topic: string | null;
  openedOn: string;
  resolvedOn: string | null;
}

/** What an operation did. */
export type OperationBody =
  | { op: "upsertTopic"; change: "created" | "updated" | "unchanged"; topic: TopicAnswer }
  | { op: "recordRevision"; change: "recorded"; scheduleMoved: boolean; topic: TopicAnswer }
  | { op: "addWeakArea"; change: "created" | "unchanged"; weakArea: WeakAreaAnswer }
  | { op: "resolveWeakArea"; change: "resolved"; weakArea: WeakAreaAnswer }
  | { op: "setFocus"; change: "set" | "cleared" | "unchanged"; focus: string | null };

/** One operation's answer: its 1-based `index`, its `ref` when it had one, and `replayed` when it comes from an earlier request with the same ref. */
export type OperationResult = { index: number; ref?: string; replayed: boolean } & OperationBody;

const topicAnswer = (t: PlanTopic): TopicAnswer => ({
  name: t.name,
  stage: t.stage,
  stageLabel: t.nextRevision === null ? "Learned" : `${STAGE_INTERVALS[t.stage]}-day`,
  nextRevision: t.nextRevision,
  learned: t.nextRevision === null,
});

const weakAnswer = (w: PlanWeak, draft: LogDraft): WeakAreaAnswer => ({
  text: w.text,
  topic: w.topicId === null ? null : (draft.topicById(w.topicId)?.name ?? null),
  openedOn: w.openedOn,
  resolvedOn: w.resolvedOn,
});

// =====================================================================================
// Applying

export interface LogApiContext {
  /** Today in the person's time zone. */
  today: string;
  sections: SectionChoices;
  isOwner: boolean;
}

/** A date field that can't be after today; empty is today. */
function pastDate(n: number, field: string, value: unknown, today: string): { ok: true; value: string } | { ok: false; error: LogApiError } {
  if (value === undefined || value === null || value === "") return { ok: true, value: today };
  if (!isLogDate(value)) return { ok: false, error: atOp(n, `"${field}" must be a real date, "YYYY-MM-DD".`) };
  if (value > today) return { ok: false, error: atOp(n, `"${field}" can't be in the future.`) };
  return { ok: true, value };
}

type Applied = { ok: true; result: OperationBody } | { ok: false; error: LogApiError };

/** Applies one operation to the draft, with the app's rules. `visible` tells whether an item id is one the person can see. */
function applyOne(draft: LogDraft, o: LogOperation, n: number, ctx: LogApiContext, visible: (id: string) => boolean): Applied {
  const f = o.fields;
  const err = (message: string): Applied => ({ ok: false, error: atOp(n, message) });
  switch (o.op) {
    case "upsertTopic": {
      const name = checkTopicName(f.name);
      if (!name.ok) return err(name.message);
      const has = (key: string) => Object.hasOwn(f, key);
      const confidence = checkConfidence(f.confidence);
      if (!confidence.ok) return err(confidence.message);
      const notes = checkNotes(f.notes);
      if (!notes.ok) return err(notes.message);
      const item = checkItemId(f.itemId);
      if (!item.ok) return err(`No item with the id ${String(f.itemId).slice(0, 64)} that you can see.`);
      const existing = draft.topicByName(name.value);
      if (item.value !== null && item.value !== existing?.itemId && !visible(item.value)) return err(`No item with the id ${item.value} that you can see.`);
      if (!existing) {
        const first = pastDate(n, "firstLearned", f.firstLearned, ctx.today);
        if (!first.ok) return first;
        const added = draft.addTopic({ name: name.value, firstLearned: first.value, itemId: item.value, confidence: confidence.value, notes: notes.value }, "claude");
        if (!added.ok) return err(added.refusal.code === "limit" ? LOG_MESSAGES.topicsLimit : LOG_MESSAGES.bad);
        return { ok: true, result: { op: "upsertTopic", change: "created", topic: topicAnswer(added.value) } };
      }
      if (has("firstLearned") && f.firstLearned !== null && f.firstLearned !== "" && f.firstLearned !== existing.firstLearned) {
        return err(`${existing.name} was first learned on ${formatDate(existing.firstLearned)}; "firstLearned" can only be set when a topic is added.`);
      }
      const changes: Partial<Pick<PlanTopic, "confidence" | "notes" | "itemId">> = {};
      if (has("confidence") && confidence.value !== existing.confidence) changes.confidence = confidence.value;
      if (has("notes") && notes.value !== existing.notes) changes.notes = notes.value;
      if (has("itemId") && item.value !== existing.itemId) changes.itemId = item.value;
      if (Object.keys(changes).length === 0) return { ok: true, result: { op: "upsertTopic", change: "unchanged", topic: topicAnswer(existing) } };
      draft.updateTopic(existing, changes);
      return { ok: true, result: { op: "upsertTopic", change: "updated", topic: topicAnswer(existing) } };
    }
    case "recordRevision": {
      const name = checkTopicName(f.topic);
      if (!name.ok) return err(`"topic" must name one of your topics.`);
      const topic = draft.topicByName(name.value);
      if (!topic) return err(`No topic called “${name.value}”.`);
      if (topic.nextRevision === null) return err(`${topic.name} is learned, so it takes no revisions. Bring it back with Revise again in the app first.`);
      const check = validateRevision({ result: f.result, date: f.date, score: f.score, outOf: f.outOf, note: f.note }, ctx.today, topic.firstLearned);
      if (!check.ok) return err(check.message);
      const recorded = draft.recordRevision(topic, check.value, "claude");
      if (!recorded.ok) return err(LOG_MESSAGES.revisionsLimit);
      return { ok: true, result: { op: "recordRevision", change: "recorded", scheduleMoved: recorded.value.moved, topic: topicAnswer(topic) } };
    }
    case "addWeakArea": {
      const text = checkWeakAreaText(f.text);
      if (!text.ok) return err(text.message);
      let topicId: string | null = null;
      if (f.topic !== undefined && f.topic !== null && f.topic !== "") {
        const name = checkTopicName(f.topic);
        const topic = name.ok ? draft.topicByName(name.value) : null;
        if (!topic) return err(`No topic called “${name.ok ? name.value : String(f.topic).slice(0, LOG_LIMITS.name)}”.`);
        topicId = topic.id;
      }
      const opened = pastDate(n, "openedOn", f.openedOn, ctx.today);
      if (!opened.ok) return opened;
      const same = draft.openWeakByText(text.value);
      if (same) return { ok: true, result: { op: "addWeakArea", change: "unchanged", weakArea: weakAnswer(same, draft) } };
      const added = draft.addWeak({ text: text.value, topicId, openedOn: opened.value }, "claude");
      if (!added.ok) return err(LOG_MESSAGES.weakLimit);
      return { ok: true, result: { op: "addWeakArea", change: "created", weakArea: weakAnswer(added.value, draft) } };
    }
    case "resolveWeakArea": {
      const text = checkWeakAreaText(f.text);
      if (!text.ok) return err(text.message);
      const weak = draft.openWeakByText(text.value);
      if (!weak) return err("No open weak area with that text.");
      const given = f.resolvedOn !== undefined && f.resolvedOn !== null && f.resolvedOn !== "";
      const on = pastDate(n, "resolvedOn", f.resolvedOn, ctx.today);
      if (!on.ok) return on;
      if (given && on.value < weak.openedOn) return err(LOG_MESSAGES.resolvedBeforeOpened);
      // Left out: today, but never before it was opened (a date in a zone the person has since
      // left can be "tomorrow"), as the app's Resolve does.
      draft.setWeakResolved(weak, on.value < weak.openedOn ? weak.openedOn : on.value);
      return { ok: true, result: { op: "resolveWeakArea", change: "resolved", weakArea: weakAnswer(weak, draft) } };
    }
    case "setFocus": {
      if (!Object.hasOwn(f, "focus")) return err(`"focus" is required (null clears it).`);
      const focus = checkFocus(f.focus);
      if (!focus.ok) return err(focus.message);
      const changed = draft.setFocus(focus.value);
      return { ok: true, result: { op: "setFocus", change: !changed ? "unchanged" : focus.value === null ? "cleared" : "set", focus: focus.value } };
    }
  }
}

/** A value as JSON with every object's keys sorted, so the same operation always reads the same. */
function canonical(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonical).join(",")}]`;
  if (value !== null && typeof value === "object") {
    const record = value as Record<string, unknown>;
    return `{${Object.keys(record)
      .sort()
      .map((k) => `${JSON.stringify(k)}:${canonical(record[k])}`)
      .join(",")}}`;
  }
  return JSON.stringify(value) ?? "null";
}

/**
 * SHA-256 (hex) of an operation as sent: its kind and its fields with their keys sorted (the ref
 * itself left out). Kept with each ref, so a ref reused for a different operation is refused rather
 * than answered with the other operation's result.
 */
export const operationHash = (o: Pick<LogOperation, "op" | "fields">) => createHash("sha256").update(canonical({ op: o.op, fields: o.fields }), "utf8").digest("hex");

export type LogApiOutcome = { ok: true; results: OperationResult[]; wrote: boolean } | { ok: false; error: LogApiError };

/**
 * Applies the operations to `userId`'s log, all or nothing, marking every new row as Claude's, and
 * keeps the answer of each operation that carried a new ref. The caller has checked the key, the
 * person and that the Log section is on.
 */
export async function applyLogOperations(userId: string, db: Db, operations: readonly LogOperation[], ctx: LogApiContext): Promise<LogApiOutcome> {
  const refs = operations.flatMap((o) => (o.ref ? [o.ref] : []));
  const items = operations.some((o) => o.op === "upsertTopic" && typeof o.fields.itemId === "string" && o.fields.itemId !== "") ? await visibleItems(db, ctx.sections) : [];
  const visibleIds = new Set(items.map((i) => i.id));
  // The owner's settings row starts with every section on, not the new-user defaults: make it
  // before setFocus can create one (as the settings actions do). It changes nothing once made.
  if (ctx.isOwner && operations.some((o) => o.op === "setFocus")) await ensureOwnerSettings(userId, db);
  const hashes = operations.map(operationHash);
  return planAndCommit<LogApiOutcome>(userId, db, "claude", (draft, _state, earlier) => {
    const results: OperationResult[] = [];
    const keep: RefToKeep[] = [];
    /** Which operation added each topic, by name (for a name the database refuses). */
    const addedBy = new Map<string, number>();
    for (const [i, o] of operations.entries()) {
      const index = i + 1;
      const kept = o.ref ? earlier.get(o.ref) : undefined;
      if (kept) {
        if (kept.opHash !== hashes[i]) return { done: { ok: false, error: atOp(index, "This ref was already used for a different operation. Use a new ref.") } };
        results.push({ ...(kept.result as OperationResult), index, ref: o.ref!, replayed: true });
        continue;
      }
      const applied = applyOne(draft, o, index, ctx, (id) => visibleIds.has(id));
      if (!applied.ok) return { done: { ok: false, error: applied.error } };
      if (applied.result.op === "upsertTopic" && applied.result.change === "created") addedBy.set(applied.result.topic.name, index);
      const result = { index, ...(o.ref ? { ref: o.ref } : {}), replayed: false, ...applied.result } as OperationResult;
      results.push(result);
      if (o.ref) keep.push({ ref: o.ref, opHash: hashes[i], result: { ...result } as unknown as Record<string, unknown> });
    }
    const wrote = draft.mutations.length > 0;
    return {
      draft,
      refs: keep,
      finish: () => ({ ok: true, results, wrote }),
      // The database folds names a little differently from JavaScript (lower() against
      // toLowerCase(), such as a final Greek sigma): its unique index has the last word.
      onNameTaken: (saved, attempted) => ({ ok: false, error: atOp(addedBy.get(attempted) ?? 1, LOG_MESSAGES.duplicate(saved.name)) }),
    };
  }, refs);
}
