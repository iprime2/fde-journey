// Reads and writes of a person's own learning log (M10, docs/M10-DESIGN.md): the learning_topic,
// learning_revision, weak_area and log_request tables, and user_settings.current_focus.
// Server-only.
//
// Isolation rule (M4), as in lib/progress-db.ts and lib/jobs-db.ts: every function takes the
// user's id as its required first argument, and every query filters on it. Callers get the id from
// the server session (requireUser() in lib/session.ts), or, for POST /api/log, from the export
// key's reviewed lookup (lib/export-auth.ts). tests/unit/isolation-guard.test.ts fails if a query
// here, or anywhere else, lacks the filter. Nothing reads these tables across users: admins never
// see the log (not in lists, counts or the audit log).
//
// How a write works (planAndCommit): read the person's whole log in ONE statement (one snapshot),
// plan the change in memory (lib/log-plan.ts LogDraft, which keeps every limit and rule), then
// write the planned statements in one transaction under the person's own advisory lock
// (runLockedSteps, lib/places.ts). The transaction's first statement recomputes the log's
// fingerprint (every topic's and weak area's id and updated time) and fails with a division by
// zero when it differs from the one read: then nothing is written and the change is planned again
// from a fresh read (at most three times). Every write to these tables takes the same lock, and
// every change to a topic (revisions included) or weak area moves its updated time, so a plan
// that passes the check was made from the log exactly as it is.
import "server-only";
import { createHash } from "node:crypto";
import { type SQL, sql } from "drizzle-orm";
import type { Db } from "@/db/client";
import { errorChain } from "./safe-log";
import type { LearningLogExport, LogRevision, LogStage } from "./log";
import { LogDraft, type LogState, type Mutation, type PlanTopic, type PlanWeak } from "./log-plan";
import { LOG_REF_DAYS, type LogResult, type LogSource } from "./log-types";
import { runLocked, runLockedSteps } from "./places";
import type { TimeZone } from "./time-zone";

/** A user id from the session or a key: a non-empty string. Anything else is a bug, so it throws. */
function checkUserId(userId: string): void {
  if (typeof userId !== "string" || userId.length === 0) throw new Error("A user id is required for learning log queries.");
}

type Rows<T> = { rows: T[] };
const run = async <T,>(db: Db, query: SQL) => ((await db.execute(query)) as unknown as Rows<T>).rows;

/**
 * The per-user lock for every write to the log: two int4 keys (a space apart from the app's
 * one-key locks, from suggestions' 724310 and from jobs' 724320), the second a hash of the user's
 * id. The same person's writes queue; different people don't wait for each other.
 */
const logLock = (userId: string) => sql`select pg_advisory_xact_lock(724330, hashtext(${userId}))`;

/** The new `updated_at` of a changed row: now, to the millisecond, and at least a millisecond after the old value. */
const NEXT_UPDATED_AT = sql.raw(`greatest(date_trunc('milliseconds', now()), date_trunc('milliseconds', "updated_at") + interval '1 millisecond')`);
const NOW_MS = sql.raw(`date_trunc('milliseconds', now())`);

// =====================================================================================
// Reading

interface TopicJson {
  id: string;
  name: string;
  item_id: string | null;
  first_learned: string;
  confidence: number | null;
  stage: number;
  next_revision: string | null;
  notes: string;
  source: LogSource;
  created_ms: number;
  updated_ms: number;
}
interface RevisionAggJson {
  topic_id: string;
  n: number;
  latest: string;
  earliest: string;
}
interface WeakJson {
  id: string;
  text: string;
  topic_id: string | null;
  opened_on: string;
  resolved_on: string | null;
  source: LogSource;
  created_ms: number;
  updated_ms: number;
}

/** json from the driver: PGlite and Neon parse it; a string (another driver) is parsed here. */
const parsed = <T,>(value: unknown): T => (typeof value === "string" ? (JSON.parse(value) as T) : (value as T));

/**
 * The fingerprint a write is checked against: md5 of "id:updatedMs" for every topic, then "|",
 * then the same for every weak area, each list in id order (byte order, as Postgres's "C"
 * collation sorts). logFingerprintSql computes the same in SQL.
 */
function logFingerprint(topics: readonly { id: string; updatedMs: number }[], weak: readonly { id: string; updatedMs: number }[]): string {
  const list = (rows: readonly { id: string; updatedMs: number }[]) =>
    [...rows]
      .sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))
      .map((r) => `${r.id}:${r.updatedMs}`)
      .join(",");
  return createHash("md5").update(`${list(topics)}|${list(weak)}`, "utf8").digest("hex");
}

/** The same fingerprint, computed by the database from the rows as they are now. */
function logFingerprintSql(userId: string): SQL {
  return sql`md5(coalesce((select string_agg("id"::text || ':' || floor(extract(epoch from "updated_at") * 1000)::bigint::text, ',' order by "id"::text collate "C") from "learning_topic" where "user_id" = ${userId}), '') || '|' || coalesce((select string_agg("id"::text || ':' || floor(extract(epoch from "updated_at") * 1000)::bigint::text, ',' order by "id"::text collate "C") from "weak_area" where "user_id" = ${userId}), ''))`;
}

/**
 * The person's whole log in one statement (so one snapshot): every topic with its revision count
 * and first and latest revision dates, every weak area, the current focus, and the fingerprint.
 * At most 500 topics and their aggregates; weak areas are kept forever, but each is one short line.
 */
export async function readLogState(userId: string, db: Db): Promise<LogState> {
  checkUserId(userId);
  const [row] = await run<{ topics: unknown; revisions: unknown; weak: unknown; focus: string | null }>(
    db,
    sql`select
      (select coalesce(json_agg(json_build_object('id', "id", 'name', "name", 'item_id', "item_id", 'first_learned', to_char("first_learned", 'YYYY-MM-DD'), 'confidence', "confidence", 'stage', "stage", 'next_revision', to_char("next_revision", 'YYYY-MM-DD'), 'notes', "notes", 'source', "source", 'created_ms', floor(extract(epoch from "created_at") * 1000)::bigint, 'updated_ms', floor(extract(epoch from "updated_at") * 1000)::bigint)), '[]'::json) from "learning_topic" where "user_id" = ${userId}) as topics,
      (select coalesce(json_agg(json_build_object('topic_id', agg."topic_id", 'n', agg.n, 'latest', agg.latest, 'earliest', agg.earliest)), '[]'::json) from (select "topic_id", count(*)::int as n, to_char(max("revised_on"), 'YYYY-MM-DD') as latest, to_char(min("revised_on"), 'YYYY-MM-DD') as earliest from "learning_revision" where "user_id" = ${userId} group by "topic_id") agg) as revisions,
      (select coalesce(json_agg(json_build_object('id', "id", 'text', "text", 'topic_id', "topic_id", 'opened_on', to_char("opened_on", 'YYYY-MM-DD'), 'resolved_on', to_char("resolved_on", 'YYYY-MM-DD'), 'source', "source", 'created_ms', floor(extract(epoch from "created_at") * 1000)::bigint, 'updated_ms', floor(extract(epoch from "updated_at") * 1000)::bigint)), '[]'::json) from "weak_area" where "user_id" = ${userId}) as weak,
      (select "current_focus" from "user_settings" where "user_id" = ${userId}) as focus`,
  );
  const aggs = new Map(parsed<RevisionAggJson[]>(row?.revisions ?? []).map((a) => [a.topic_id, a]));
  const topics: PlanTopic[] = parsed<TopicJson[]>(row?.topics ?? []).map((t) => {
    const agg = aggs.get(t.id);
    return {
      id: t.id,
      name: t.name,
      itemId: t.item_id,
      firstLearned: t.first_learned,
      confidence: t.confidence,
      stage: t.stage as LogStage,
      nextRevision: t.next_revision,
      notes: t.notes,
      source: t.source,
      createdMs: Number(t.created_ms),
      updatedMs: Number(t.updated_ms),
      revisionCount: agg ? Number(agg.n) : 0,
      latestRevision: agg?.latest ?? null,
      earliestRevision: agg?.earliest ?? null,
    };
  });
  const weak: PlanWeak[] = parsed<WeakJson[]>(row?.weak ?? []).map((w) => ({
    id: w.id,
    text: w.text,
    topicId: w.topic_id,
    openedOn: w.opened_on,
    resolvedOn: w.resolved_on,
    source: w.source,
    createdMs: Number(w.created_ms),
    updatedMs: Number(w.updated_ms),
  }));
  return { topics, weak, focus: row?.focus ?? null, fingerprint: logFingerprint(topics, weak) };
}

interface RevisionRow {
  revised_on: string;
  result: LogResult;
  score: number | null;
  out_of: number | null;
  note: string;
  source: LogSource;
  created_ms: number | string;
}

const toRevision = (r: RevisionRow): LogRevision => ({
  revisedOn: r.revised_on,
  result: r.result,
  score: r.score === null ? null : Number(r.score),
  outOf: r.out_of === null ? null : Number(r.out_of),
  note: r.note,
  source: r.source,
  createdAt: new Date(Number(r.created_ms)).toISOString(),
});

/** One topic's revisions: by date, oldest first; the same date in the order recorded. Empty for a topic that isn't the user's. */
export async function readRevisions(userId: string, db: Db, topicId: string): Promise<LogRevision[]> {
  checkUserId(userId);
  const rows = await run<RevisionRow>(
    db,
    sql`select to_char("revised_on", 'YYYY-MM-DD') as revised_on, "result", "score", "out_of", "note", "source", floor(extract(epoch from "created_at") * 1000)::float8 as created_ms
    from "learning_revision" where "user_id" = ${userId} and "topic_id" = ${topicId}::uuid order by "revised_on", "id"`,
  );
  return rows.map(toRevision);
}

/** How many of the user's topics are due on or before `today` (their date), for the menu count. One count on the (user_id, next_revision) index. */
export async function countDueTopics(userId: string, db: Db, today: string): Promise<number> {
  checkUserId(userId);
  const [row] = await run<{ n: number | string }>(db, sql`select count(*)::int as n from "learning_topic" where "user_id" = ${userId} and "next_revision" <= ${today}::date`);
  return Number(row?.n ?? 0);
}

/**
 * Revisions recorded per day in the person's zone from `since` on, for Insights (a revision counts
 * as an active day, never a completion). Counted by when they were recorded, not their date.
 */
export async function readRevisionDays(userId: string, db: Db, since: Date, timeZone: TimeZone): Promise<{ day: string; count: number }[]> {
  checkUserId(userId);
  const rows = await run<{ day: string; n: number | string }>(
    db,
    sql`select to_char(("created_at" at time zone ${timeZone})::date, 'YYYY-MM-DD') as day, count(*)::int as n
    from "learning_revision" where "user_id" = ${userId} and "created_at" >= ${since.toISOString()}::timestamptz group by 1`,
  );
  return rows.map((r) => ({ day: r.day, count: Number(r.n) }));
}

/** An answer kept for a ref: the hash of the operation it answered, and the answer. */
export interface KeptAnswer {
  opHash: string;
  result: Record<string, unknown>;
}

/** The answers already sent for these refs in the last 30 days, by ref. */
export async function readLogRefs(userId: string, db: Db, refs: readonly string[]): Promise<Map<string, KeptAnswer>> {
  checkUserId(userId);
  if (refs.length === 0) return new Map();
  const rows = await run<{ ref: string; op_hash: string; result: unknown }>(
    db,
    sql`select "ref", "op_hash", "result" from "log_request" where "user_id" = ${userId} and "ref" in (select jsonb_array_elements_text(${JSON.stringify(refs)}::jsonb)) and "created_at" >= now() - make_interval(days => ${LOG_REF_DAYS}::int)`,
  );
  return new Map(rows.map((r) => [r.ref, { opHash: r.op_hash, result: parsed<Record<string, unknown>>(r.result) }]));
}

/**
 * The person's topic whose name equals `name` ignoring letter case as the database's unique index
 * compares them (lower()), other than `exceptId`; null when there is none. Used when a save trips
 * that index although the names differed in JavaScript (lower() and toLowerCase() fold some
 * letters differently, such as a final Greek sigma).
 */
async function findTopicByFoldedName(userId: string, db: Db, name: string, exceptId: string): Promise<{ id: string; name: string } | null> {
  checkUserId(userId);
  const [row] = await run<{ id: string; name: string }>(
    db,
    sql`select "id", "name" from "learning_topic" where "user_id" = ${userId} and lower("name") = lower(${name}) and "id" <> ${exceptId}::uuid order by "created_at" limit 1`,
  );
  return row ?? null;
}

// =====================================================================================
// Writing

/** One mutation as a statement. Topic and weak area statements return the row's id and times. */
function mutationSql(userId: string, m: Mutation, source: LogSource): SQL {
  switch (m.kind) {
    case "insertTopic": {
      const t = m.topic;
      return sql`insert into "learning_topic" ("id", "user_id", "name", "item_id", "first_learned", "confidence", "stage", "next_revision", "notes", "source", "created_at", "updated_at")
        values (${t.id}::uuid, ${userId}, ${t.name}, ${t.itemId}, ${t.firstLearned}::date, ${t.confidence}::smallint, ${t.stage}::smallint, ${t.nextRevision}::date, ${t.notes}, ${source}, ${NOW_MS}, ${NOW_MS})
        returning "id", 'topic' as kind, floor(extract(epoch from "created_at") * 1000)::float8 as created_ms, floor(extract(epoch from "updated_at") * 1000)::float8 as updated_ms`;
    }
    case "updateTopic": {
      const t = m.topic;
      return sql`update "learning_topic" set "name" = ${t.name}, "item_id" = ${t.itemId}, "first_learned" = ${t.firstLearned}::date, "confidence" = ${t.confidence}::smallint,
        "stage" = ${t.stage}::smallint, "next_revision" = ${t.nextRevision}::date, "notes" = ${t.notes}, "updated_at" = ${NEXT_UPDATED_AT}
        where "user_id" = ${userId} and "id" = ${t.id}::uuid
        returning "id", 'topic' as kind, floor(extract(epoch from "created_at") * 1000)::float8 as created_ms, floor(extract(epoch from "updated_at") * 1000)::float8 as updated_ms`;
    }
    case "insertRevision": {
      const r = m.revision;
      return sql`insert into "learning_revision" ("topic_id", "user_id", "revised_on", "result", "score", "out_of", "note", "source")
        values (${m.topicId}::uuid, ${userId}, ${r.revisedOn}::date, ${r.result}, ${r.score}::smallint, ${r.outOf}::smallint, ${r.note}, ${source})`;
    }
    case "insertWeak": {
      const w = m.weak;
      return sql`insert into "weak_area" ("id", "user_id", "text", "topic_id", "opened_on", "resolved_on", "source", "created_at", "updated_at")
        values (${w.id}::uuid, ${userId}, ${w.text}, ${w.topicId}::uuid, ${w.openedOn}::date, ${w.resolvedOn}::date, ${source}, ${NOW_MS}, ${NOW_MS})
        returning "id", 'weak' as kind, floor(extract(epoch from "created_at") * 1000)::float8 as created_ms, floor(extract(epoch from "updated_at") * 1000)::float8 as updated_ms`;
    }
    case "setWeakResolved":
      return sql`update "weak_area" set "resolved_on" = ${m.resolvedOn}::date, "updated_at" = ${NEXT_UPDATED_AT}
        where "user_id" = ${userId} and "id" = ${m.id}::uuid
        returning "id", 'weak' as kind, floor(extract(epoch from "created_at") * 1000)::float8 as created_ms, floor(extract(epoch from "updated_at") * 1000)::float8 as updated_ms`;
    case "setFocus":
      return sql`insert into "user_settings" ("user_id", "current_focus", "updated_at") values (${userId}, ${m.focus}, now())
        on conflict ("user_id") do update set "current_focus" = excluded."current_focus", "updated_at" = excluded."updated_at"`;
  }
}

/** Fails (division by zero) unless the log's fingerprint is still `expected`, so the whole transaction is refused. */
function guardSql(userId: string, expected: string): SQL {
  return sql`select 1 / (case when ${logFingerprintSql(userId)} = ${expected} then 1 else 0 end) as ok`;
}

/** Keeps the answer to an endpoint operation that carried a `ref`, with the operation's hash. */
function storeRefSql(userId: string, ref: string, opHash: string, result: Record<string, unknown>): SQL {
  return sql`insert into "log_request" ("user_id", "ref", "op_hash", "result") values (${userId}, ${ref}, ${opHash}, ${JSON.stringify(result)}::jsonb)`;
}

/** Forgets the person's answers older than 30 days. */
function pruneRefsSql(userId: string): SQL {
  return sql`delete from "log_request" where "user_id" = ${userId} and "created_at" < now() - make_interval(days => ${LOG_REF_DAYS}::int)`;
}

/** The ids and times the database gave each written topic and weak area (the last write of each wins). */
export interface Written {
  topics: Map<string, { createdMs: number; updatedMs: number }>;
  weak: Map<string, { createdMs: number; updatedMs: number }>;
}

/** Postgres codes that mean "the log changed while this was being written": the guard's division by zero, and the unique and foreign keys a concurrent write could trip. */
const RACE_CODES = new Set(["22012", "23505", "23503"]);
const isRace = (error: unknown) => errorChain(error).some((link) => typeof link === "object" && link !== null && RACE_CODES.has(String((link as { code?: unknown }).code)));

/** The unique index on (user_id, lower(name)): tripping it means the name is taken, not a race to retry blindly. */
const NAME_INDEX = "learning_topic_user_name_idx";
const isNameTaken = (error: unknown) =>
  errorChain(error).some((link) => typeof link === "object" && link !== null && String((link as { code?: unknown }).code) === "23505" && (link as { constraint?: unknown }).constraint === NAME_INDEX);

/** An answer the endpoint keeps for a ref. */
export interface RefToKeep {
  ref: string;
  opHash: string;
  result: Record<string, unknown>;
}

/**
 * Writes `mutations` (and the endpoint's `refs`) in one transaction under the person's lock, and
 * forgets the person's kept answers older than 30 days, unless the log's fingerprint is no longer
 * `fingerprint`: then nothing is written and the answer is "race" (plan again). A topic name the
 * unique index refuses answers "name-taken". `source` marks every new topic, revision and weak area.
 */
async function commitLog(
  userId: string,
  db: Db,
  fingerprint: string,
  mutations: readonly Mutation[],
  source: LogSource,
  refs: readonly RefToKeep[] = [],
): Promise<Written | "race" | "name-taken"> {
  checkUserId(userId);
  const statements = [guardSql(userId, fingerprint), ...mutations.map((m) => mutationSql(userId, m, source)), pruneRefsSql(userId)];
  statements.push(...refs.map((r) => storeRefSql(userId, r.ref, r.opHash, r.result)));
  let results: { id?: string; kind?: string; created_ms?: number | string; updated_ms?: number | string }[][];
  try {
    results = await runLockedSteps(db, statements, logLock(userId));
  } catch (error) {
    if (isNameTaken(error)) return "name-taken";
    if (isRace(error)) return "race";
    throw error;
  }
  const written: Written = { topics: new Map(), weak: new Map() };
  for (const rows of results.slice(1)) {
    for (const r of rows) {
      if (!r.id || (r.kind !== "topic" && r.kind !== "weak")) continue;
      (r.kind === "topic" ? written.topics : written.weak).set(r.id, { createdMs: Number(r.created_ms), updatedMs: Number(r.updated_ms) });
    }
  }
  return written;
}

/** What a plan decides: an answer without writing (a refusal, or nothing to change), or mutations and how to answer once they are written. */
export type Plan<T> =
  | { done: T }
  | {
      draft: LogDraft;
      /** Endpoint answers to keep, by ref. */
      refs?: readonly RefToKeep[];
      finish: (written: Written) => T;
      /**
       * The answer when the database's unique index refuses a topic name the draft let through
       * (the names fold alike only in SQL): `saved` is the person's topic holding it, `attempted`
       * the name this plan wrote. Without it, that refusal is an error.
       */
      onNameTaken?: (saved: { id: string; name: string }, attempted: string) => T;
    };

/**
 * Reads the person's log, plans a change on it (`plan`, given a fresh LogDraft and the state as
 * read), and writes the draft's mutations in one transaction, checked against the read. When the
 * log changed in between, plans again from a fresh read, at most three times; then throws.
 * `source` marks new rows ("app" for the person's actions, "claude" for POST /api/log). `refs`
 * (POST /api/log only): the answers already kept for them are passed to `plan` as `earlier`.
 */
export async function planAndCommit<T>(
  userId: string,
  db: Db,
  source: LogSource,
  plan: (draft: LogDraft, state: LogState, earlier: Map<string, KeptAnswer>) => Plan<T>,
  refs: readonly string[] = [],
): Promise<T> {
  checkUserId(userId);
  for (let attempt = 0; attempt < 3; attempt++) {
    // The refs are read afresh on every attempt: when the same ref is being written at the same
    // moment, this commit trips its unique key (a race), and the next attempt replays its answer.
    const [state, earlier] = await Promise.all([readLogState(userId, db), readLogRefs(userId, db, refs)]);
    const outcome = plan(new LogDraft(state), state, earlier);
    if ("done" in outcome) return outcome.done;
    if (outcome.draft.mutations.length === 0 && !outcome.refs?.length) return outcome.finish({ topics: new Map(), weak: new Map() });
    const written = await commitLog(userId, db, state.fingerprint, outcome.draft.mutations, source, outcome.refs);
    if (written === "name-taken") {
      // Which name: the first new or renamed topic whose name the database folds onto another's.
      for (const m of outcome.draft.mutations) {
        if (m.kind !== "insertTopic" && m.kind !== "updateTopic") continue;
        const saved = await findTopicByFoldedName(userId, db, m.topic.name, m.topic.id);
        if (!saved) continue;
        if (outcome.onNameTaken) return outcome.onNameTaken(saved, m.topic.name);
        throw new Error("A learning topic's name was refused as taken.");
      }
      continue; // The topic holding it was deleted meanwhile: plan again.
    }
    if (written !== "race") {
      // The database's times for what was written, so the answers carry the real updatedAt.
      for (const t of outcome.draft.topics) Object.assign(t, written.topics.get(t.id) ?? {});
      for (const w of outcome.draft.weak) Object.assign(w, written.weak.get(w.id) ?? {});
      return outcome.finish(written);
    }
  }
  throw new Error("The learning log kept changing while it was being saved.");
}

/** Deletes one of the user's topics for good; its revisions go with it (cascade), and weak areas tied to it lose the link (set null). False when it isn't theirs or isn't there. */
export async function deleteTopic(userId: string, db: Db, id: string): Promise<boolean> {
  checkUserId(userId);
  const rows = await runLocked<{ id: string }>(db, sql`delete from "learning_topic" where "user_id" = ${userId} and "id" = ${id}::uuid returning "id"`, logLock(userId));
  return rows.length > 0;
}

/**
 * Sets (or, with null, clears) the user's current focus, creating their settings row with the
 * defaults when they have none (the caller makes the owner's row first, as the settings actions do).
 * Last save wins; returns the focus as now stored.
 */
export async function setCurrentFocus(userId: string, db: Db, focus: string | null): Promise<string | null> {
  checkUserId(userId);
  const rows = await runLocked<{ current_focus: string | null }>(
    db,
    sql`insert into "user_settings" ("user_id", "current_focus", "updated_at") values (${userId}, ${focus}, now())
    on conflict ("user_id") do update set "current_focus" = excluded."current_focus", "updated_at" = excluded."updated_at" returning "current_focus"`,
    logLock(userId),
  );
  return rows[0]?.current_focus ?? null;
}

// =====================================================================================
// Exports

/** The user's whole log for the exports: topics (oldest first) with their revisions, weak areas (oldest opened first) and the current focus. No row ids. */
export async function readLogForExport(userId: string, db: Db): Promise<LearningLogExport> {
  checkUserId(userId);
  const [state, revisions] = await Promise.all([
    readLogState(userId, db),
    run<RevisionRow & { topic_id: string }>(
      db,
      sql`select "topic_id", to_char("revised_on", 'YYYY-MM-DD') as revised_on, "result", "score", "out_of", "note", "source", floor(extract(epoch from "created_at") * 1000)::float8 as created_ms
      from "learning_revision" where "user_id" = ${userId} order by "revised_on", "id"`,
    ),
  ]);
  const byTopic = new Map<string, LogRevision[]>();
  for (const r of revisions) byTopic.set(r.topic_id, [...(byTopic.get(r.topic_id) ?? []), toRevision(r)]);
  const names = new Map(state.topics.map((t) => [t.id, t.name]));
  const iso = (ms: number) => new Date(ms).toISOString();
  return {
    currentFocus: state.focus,
    topics: [...state.topics]
      .sort((a, b) => a.createdMs - b.createdMs || (a.id < b.id ? -1 : 1))
      .map((t) => ({
        name: t.name,
        itemId: t.itemId,
        firstLearned: t.firstLearned,
        confidence: t.confidence,
        stage: t.stage,
        nextRevision: t.nextRevision,
        learned: t.nextRevision === null,
        notes: t.notes,
        source: t.source,
        createdAt: iso(t.createdMs),
        updatedAt: iso(t.updatedMs),
        revisions: byTopic.get(t.id) ?? [],
      })),
    weakAreas: [...state.weak]
      .sort((a, b) => (a.openedOn === b.openedOn ? a.createdMs - b.createdMs : a.openedOn < b.openedOn ? -1 : 1))
      .map((w) => ({
        text: w.text,
        topic: w.topicId === null ? null : (names.get(w.topicId) ?? null),
        openedOn: w.openedOn,
        resolvedOn: w.resolvedOn,
        source: w.source,
        createdAt: iso(w.createdMs),
      })),
  };
}
