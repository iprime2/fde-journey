// The learning log's writes, planned in memory (M10, docs/M10-DESIGN.md). Pure: no database, no
// clock. lib/log-db.ts reads a person's whole log (LogState), the caller applies its changes to a
// LogDraft here (the same rules for the app's actions and for POST /api/log), and lib/log-db.ts
// then writes the draft's mutations in one transaction, refusing if the log changed since it was
// read (and then the caller plans again from a fresh read). The draft keeps every limit and rule
// that depends on what is already saved: 500 topics, 50 revisions per topic, 50 open weak areas,
// unique names ignoring letter case, Learned topics taking no revision, the schedule.
import { type LogRevision, type LogTopicRow, type Schedule, type WeakAreaRow, applyRevision, firstSchedule, nameKey, reviseAgainSchedule } from "./log";
import { LOG_OPEN_WEAK_MAX, LOG_REVISIONS_MAX, LOG_TOPICS_MAX, type LogResult, type LogSource, type LogStage } from "./log-types";

/** A saved topic, as read with everything the rules need. Times are epoch ms. */
export interface PlanTopic {
  id: string;
  name: string;
  itemId: string | null;
  firstLearned: string;
  confidence: number | null;
  stage: LogStage;
  nextRevision: string | null;
  notes: string;
  source: LogSource;
  createdMs: number;
  updatedMs: number;
  revisionCount: number;
  latestRevision: string | null;
  earliestRevision: string | null;
}

export interface PlanWeak {
  id: string;
  text: string;
  topicId: string | null;
  openedOn: string;
  resolvedOn: string | null;
  source: LogSource;
  createdMs: number;
  updatedMs: number;
}

/** A person's whole log as read in one statement, and the fingerprint the write checks it against. */
export interface LogState {
  topics: PlanTopic[];
  weak: PlanWeak[];
  focus: string | null;
  /** md5 of every topic's and weak area's id and updated time (lib/log-db.ts logFingerprint). */
  fingerprint: string;
}

/** What to write, in order. Every topic change rewrites the whole row and moves its `updated_at`. */
export type Mutation =
  | { kind: "insertTopic"; topic: PlanTopic }
  | { kind: "updateTopic"; topic: PlanTopic }
  | { kind: "insertRevision"; topicId: string; revision: Omit<LogRevision, "createdAt"> }
  | { kind: "insertWeak"; weak: PlanWeak }
  | { kind: "setWeakResolved"; id: string; resolvedOn: string | null }
  | { kind: "setFocus"; focus: string | null };

export type DraftRefusal =
  | { code: "limit"; limit: "topics" | "revisions" | "weakAreas" }
  | { code: "duplicate"; topic: { id: string; name: string } }
  | { code: "learned" }
  | { code: "not-found" };

export type DraftResult<T> = { ok: true; value: T } | { ok: false; refusal: DraftRefusal };

const refuse = (refusal: DraftRefusal): { ok: false; refusal: DraftRefusal } => ({ ok: false, refusal });

/** A new row id. Made here, so later changes in the same write (a revision of a topic added in the same request) can name it. */
export const newId = (): string => globalThis.crypto.randomUUID();

/**
 * A person's log with pending changes. Start from a LogState; each change checks the rules against
 * the log as it stands with the earlier changes applied, and records the mutation to write.
 */
export class LogDraft {
  readonly topics: PlanTopic[];
  readonly weak: PlanWeak[];
  focus: string | null;
  readonly mutations: Mutation[] = [];

  constructor(state: LogState) {
    this.topics = state.topics.map((t) => ({ ...t }));
    this.weak = state.weak.map((w) => ({ ...w }));
    this.focus = state.focus;
  }

  topicById(id: string): PlanTopic | null {
    return this.topics.find((t) => t.id === id) ?? null;
  }

  /** The topic with this name, ignoring letter case. */
  topicByName(name: string): PlanTopic | null {
    const key = nameKey(name);
    return this.topics.find((t) => nameKey(t.name) === key) ?? null;
  }

  weakById(id: string): PlanWeak | null {
    return this.weak.find((w) => w.id === id) ?? null;
  }

  /** The oldest open weak area with exactly this text (already cleaned), or null. */
  openWeakByText(text: string): PlanWeak | null {
    return this.weak.filter((w) => w.resolvedOn === null && w.text === text).sort((a, b) => (a.openedOn === b.openedOn ? a.createdMs - b.createdMs : a.openedOn < b.openedOn ? -1 : 1))[0] ?? null;
  }

  get openWeakCount(): number {
    return this.weak.filter((w) => w.resolvedOn === null).length;
  }

  /**
   * Adds a topic at stage 0, due 3 days after first learned. Refuses a 501st (`limit` "topics") and
   * a name the person already has, ignoring letter case, learned topics included (`duplicate`,
   * with the saved topic).
   */
  addTopic(fields: { name: string; firstLearned: string; itemId: string | null; confidence: number | null; notes: string }, source: LogSource): DraftResult<PlanTopic> {
    const same = this.topicByName(fields.name);
    if (same) return refuse({ code: "duplicate", topic: { id: same.id, name: same.name } });
    if (this.topics.length >= LOG_TOPICS_MAX) return refuse({ code: "limit", limit: "topics" });
    const schedule = firstSchedule(fields.firstLearned);
    const topic: PlanTopic = {
      id: newId(),
      ...fields,
      ...schedule,
      source,
      createdMs: 0,
      updatedMs: 0,
      revisionCount: 0,
      latestRevision: null,
      earliestRevision: null,
    };
    this.topics.push(topic);
    this.mutations.push({ kind: "insertTopic", topic: { ...topic } });
    return { ok: true, value: topic };
  }

  /** Changes a topic's fields (never its source). A new name the person already has on another topic is `duplicate`. */
  updateTopic(topic: PlanTopic, fields: Partial<Pick<PlanTopic, "name" | "itemId" | "firstLearned" | "confidence" | "notes" | "stage" | "nextRevision">>): DraftResult<PlanTopic> {
    if (fields.name !== undefined) {
      const same = this.topicByName(fields.name);
      if (same && same.id !== topic.id) return refuse({ code: "duplicate", topic: { id: same.id, name: same.name } });
    }
    Object.assign(topic, fields);
    this.mutations.push({ kind: "updateTopic", topic: { ...topic } });
    return { ok: true, value: topic };
  }

  /**
   * Records a revision and moves the schedule by the rules (a back-dated one only joins the
   * history). Refuses a Learned topic (`learned`) and a 51st revision (`limit` "revisions"). The
   * caller has checked the fields (lib/log.ts validateRevision).
   */
  recordRevision(
    topic: PlanTopic,
    revision: { result: LogResult; date: string; score: number | null; outOf: number | null; note: string },
    source: LogSource,
  ): DraftResult<Schedule & { moved: boolean }> {
    if (topic.nextRevision === null) return refuse({ code: "learned" });
    if (topic.revisionCount >= LOG_REVISIONS_MAX) return refuse({ code: "limit", limit: "revisions" });
    const next = applyRevision({ stage: topic.stage, nextRevision: topic.nextRevision, latestRevision: topic.latestRevision }, revision.result, revision.date);
    this.mutations.push({
      kind: "insertRevision",
      topicId: topic.id,
      revision: { revisedOn: revision.date, result: revision.result, score: revision.score, outOf: revision.outOf, note: revision.note, source },
    });
    topic.revisionCount += 1;
    topic.latestRevision = topic.latestRevision === null || revision.date > topic.latestRevision ? revision.date : topic.latestRevision;
    topic.earliestRevision = topic.earliestRevision === null || revision.date < topic.earliestRevision ? revision.date : topic.earliestRevision;
    // The topic row changes too (its schedule, or only its updated time for a back-dated one), so
    // the stale-tab guard and the write's fingerprint both see the revision.
    topic.stage = next.stage;
    topic.nextRevision = next.nextRevision;
    this.mutations.push({ kind: "updateTopic", topic: { ...topic } });
    return { ok: true, value: next };
  }

  /** "Revise again": a Learned topic back to stage 0, due today + 3. A topic that isn't Learned is left as it is (`false`). */
  reviseAgain(topic: PlanTopic, today: string): boolean {
    if (topic.nextRevision !== null) return false;
    Object.assign(topic, reviseAgainSchedule(today));
    this.mutations.push({ kind: "updateTopic", topic: { ...topic } });
    return true;
  }

  /** Opens a weak area, optionally tied to one of the person's topics. Refuses a 51st open one (`limit` "weakAreas"). */
  addWeak(fields: { text: string; topicId: string | null; openedOn: string }, source: LogSource): DraftResult<PlanWeak> {
    if (this.openWeakCount >= LOG_OPEN_WEAK_MAX) return refuse({ code: "limit", limit: "weakAreas" });
    if (fields.topicId !== null && !this.topicById(fields.topicId)) return refuse({ code: "not-found" });
    const weak: PlanWeak = { id: newId(), ...fields, resolvedOn: null, source, createdMs: 0, updatedMs: 0 };
    this.weak.push(weak);
    this.mutations.push({ kind: "insertWeak", weak: { ...weak } });
    return { ok: true, value: weak };
  }

  /**
   * Resolves (a date) or reopens (null) a weak area. Reopening counts against the 50 open ones
   * (`limit` "weakAreas"). Returns false when it was already in that state (nothing to write).
   */
  setWeakResolved(weak: PlanWeak, resolvedOn: string | null): DraftResult<boolean> {
    if ((weak.resolvedOn === null) === (resolvedOn === null)) return { ok: true, value: false };
    if (resolvedOn === null && this.openWeakCount >= LOG_OPEN_WEAK_MAX) return refuse({ code: "limit", limit: "weakAreas" });
    weak.resolvedOn = resolvedOn;
    this.mutations.push({ kind: "setWeakResolved", id: weak.id, resolvedOn });
    return { ok: true, value: true };
  }

  /** Sets (or, with null, clears) the current focus. Returns false when it was already that. */
  setFocus(focus: string | null): boolean {
    if (this.focus === focus) return false;
    this.focus = focus;
    this.mutations.push({ kind: "setFocus", focus });
    return true;
  }

  /** A topic as the lists show it, with the draft's current weak areas. `updatedMs`/`createdMs` are filled in after the write. */
  topicRow(topic: PlanTopic): LogTopicRow {
    return toTopicRow(topic, this.weak);
  }

  weakRow(weak: PlanWeak): WeakAreaRow {
    return toWeakRow(weak, this.topics);
  }
}

const iso = (ms: number) => new Date(ms).toISOString();

/** A topic as the lists show it. */
export function toTopicRow(t: PlanTopic, weak: readonly PlanWeak[]): LogTopicRow {
  return {
    id: t.id,
    name: t.name,
    itemId: t.itemId,
    firstLearned: t.firstLearned,
    confidence: t.confidence,
    stage: t.stage,
    nextRevision: t.nextRevision,
    learnedOn: t.nextRevision === null ? t.latestRevision : null,
    source: t.source,
    notes: t.notes,
    hasOpenWeakArea: weak.some((w) => w.topicId === t.id && w.resolvedOn === null),
    revisionCount: t.revisionCount,
    latestRevision: t.latestRevision,
    earliestRevision: t.earliestRevision,
    createdAt: iso(t.createdMs),
    updatedAt: iso(t.updatedMs),
  };
}

export function toWeakRow(w: PlanWeak, topics: readonly PlanTopic[]): WeakAreaRow {
  const topic = w.topicId === null ? null : (topics.find((t) => t.id === w.topicId) ?? null);
  return {
    id: w.id,
    text: w.text,
    topicId: topic ? topic.id : null,
    topicName: topic ? topic.name : null,
    openedOn: w.openedOn,
    resolvedOn: w.resolvedOn,
    source: w.source,
    createdAt: iso(w.createdMs),
    updatedAt: iso(w.updatedMs),
  };
}
