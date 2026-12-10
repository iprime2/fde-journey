// Reads and writes of a person's own weekly plan (M12, docs/M12-DESIGN.md): the plan_entry table,
// and user_settings.plan_carryover_dismissed. Server-only.
//
// Isolation rule (M4), as in lib/progress-db.ts, lib/jobs-db.ts and lib/log-db.ts: every function
// takes the user's id as its required first argument, and every query filters on it. Callers get
// the id from the server session only (requireUser() in lib/session.ts), or, for the Claude export,
// from the export key's reviewed lookup (lib/export-auth.ts). tests/unit/isolation-guard.test.ts
// fails if a query here, or anywhere else, lacks the filter. Nothing reads this table across users:
// admins never see plans (not in lists, counts or the audit log).
//
// Every write is one statement (Neon's HTTP driver has no interactive transactions), or, where one
// change needs two, one batch of statements in a single transaction (runLockedSteps). Adding and
// carry-over also run under the person's own advisory lock (runLocked, lib/places.ts), so the
// 15-per-week limit and "an item once per week" are checked in the insert's own transaction and
// two quick adds can't both see 14. A carry-over move and its answer to the banner are one
// transaction: both are saved, or neither.
//
// The stale-tab guard (`updated_at`) is for edits (day, note, a task's text) and carry-over only. A
// task's tick (`done_at`) leaves `updated_at` alone, as an item's tick (its progress row) does, so
// ticking never makes a later edit read "changed in another tab".
import "server-only";
import { type SQL, sql } from "drizzle-orm";
import type { Db } from "@/db/client";
import { type PlanEntryRow, isPlanId } from "./plan";
import { PLAN_WEEK_MAX, type PlanDay, type PlanSource } from "./plan-types";
import { runLocked, runLockedSteps } from "./places";
import { ownerSettingsStatement } from "./settings-db";
import type { TimeZone } from "./time-zone";

/** A user id from the session or a key: a non-empty string. Anything else is a bug, so it throws. */
function checkUserId(userId: string): void {
  if (typeof userId !== "string" || userId.length === 0) throw new Error("A user id is required for weekly plan queries.");
}

type Rows<T> = { rows: T[] };
const run = async <T,>(db: Db, query: SQL) => ((await db.execute(query)) as unknown as Rows<T>).rows;

/**
 * The per-user lock for adding entries and carry-over: two int4 keys (a space apart from the app's
 * one-key locks, from suggestions' 724310, jobs' 724320 and the log's 724330), the second a hash of
 * the user's id. The same person's writes queue; different people don't wait for each other.
 */
const planLock = (userId: string) => sql`select pg_advisory_xact_lock(724340, hashtext(${userId}))`;

/** The new `updated_at` of a changed row: now, to the millisecond, and at least a millisecond after the old value (the stale-tab guard). */
const NEXT_UPDATED_AT = sql.raw(`greatest(date_trunc('milliseconds', now()), date_trunc('milliseconds', "updated_at") + interval '1 millisecond')`);

/** The columns every read returns. Times are whole milliseconds; dates are "YYYY-MM-DD". */
const PLAN_COLUMNS = sql.raw(
  [
    `"id"`,
    `to_char("week_start", 'YYYY-MM-DD') as week_start`,
    `"item_id"`,
    `"title"`,
    `"day"`,
    `"note"`,
    `floor(extract(epoch from "done_at") * 1000)::float8 as done_ms`,
    `to_char("moved_to_week", 'YYYY-MM-DD') as moved_to_week`,
    `"source"`,
    `floor(extract(epoch from "created_at") * 1000)::float8 as created_ms`,
    `floor(extract(epoch from "updated_at") * 1000)::float8 as updated_ms`,
  ].join(", "),
);

interface EntryRow {
  id: string;
  week_start: string;
  item_id: string | null;
  title: string | null;
  day: number | null;
  note: string | null;
  done_ms: number | string | null;
  moved_to_week: string | null;
  source: PlanSource;
  created_ms: number | string;
  updated_ms: number | string;
}

const iso = (ms: number | string) => new Date(Number(ms)).toISOString();

function toRow(r: EntryRow): PlanEntryRow {
  return {
    id: r.id,
    week: r.week_start,
    itemId: r.item_id,
    title: r.title,
    day: r.day === null ? null : (Number(r.day) as PlanDay),
    note: r.note,
    doneAt: r.done_ms === null ? null : iso(r.done_ms),
    movedToWeek: r.moved_to_week,
    source: r.source,
    createdAt: iso(r.created_ms),
    updatedAt: iso(r.updated_ms),
  };
}

// =====================================================================================
// Reading

/** The user's entries in the weeks from `fromWeek` to `toWeek` (Mondays, both included), by week, day (Any day last), then when added. */
export async function readPlanRange(userId: string, db: Db, fromWeek: string, toWeek: string): Promise<PlanEntryRow[]> {
  checkUserId(userId);
  const rows = await run<EntryRow>(
    db,
    sql`select ${PLAN_COLUMNS} from "plan_entry" where "user_id" = ${userId} and "week_start" between ${fromWeek}::date and ${toWeek}::date
    order by "week_start", "day" nulls last, "created_at", "id"`,
  );
  return rows.map(toRow);
}

/** One of the user's entries, or null (not theirs, or not there). */
export async function readPlanEntry(userId: string, db: Db, id: string): Promise<PlanEntryRow | null> {
  checkUserId(userId);
  if (!isPlanId(id)) return null;
  const [row] = await run<EntryRow>(db, sql`select ${PLAN_COLUMNS} from "plan_entry" where "user_id" = ${userId} and "id" = ${id}::uuid`);
  return row ? toRow(row) : null;
}

/** Every entry of the user, oldest week first, for Download my data. */
export async function readAllPlanEntries(userId: string, db: Db): Promise<PlanEntryRow[]> {
  checkUserId(userId);
  const rows = await run<EntryRow>(db, sql`select ${PLAN_COLUMNS} from "plan_entry" where "user_id" = ${userId} order by "week_start", "day" nulls last, "created_at", "id"`);
  return rows.map(toRow);
}

/** The Monday of the week whose carry-over banner the user dismissed ("Not now"), or null. */
export async function readCarryOverDismissed(userId: string, db: Db): Promise<string | null> {
  checkUserId(userId);
  const [row] = await run<{ week: string | null }>(db, sql`select to_char("plan_carryover_dismissed", 'YYYY-MM-DD') as week from "user_settings" where "user_id" = ${userId}`);
  return row?.week ?? null;
}

/**
 * Tasks ticked per day in the person's zone from `since` on, for Insights (a task tick counts as an
 * active day, never a completion; M12-DESIGN 9). Counted by the tick's time; a task ticked and then
 * unticked no longer counts, as an item ticked and unticked isn't a completion.
 */
export async function readPlanTickDays(userId: string, db: Db, since: Date, timeZone: TimeZone): Promise<{ day: string; count: number }[]> {
  checkUserId(userId);
  const rows = await run<{ day: string; n: number | string }>(
    db,
    sql`select to_char(("done_at" at time zone ${timeZone})::date, 'YYYY-MM-DD') as day, count(*)::int as n
    from "plan_entry" where "user_id" = ${userId} and "done_at" >= ${since.toISOString()}::timestamptz group by 1`,
  );
  return rows.map((r) => ({ day: r.day, count: Number(r.n) }));
}

// =====================================================================================
// Writing

export interface NewEntry {
  week: string;
  itemId: string | null;
  title: string | null;
  day: PlanDay | null;
  note: string | null;
}

export type InsertEntryResult = { ok: true; entry: PlanEntryRow } | { ok: false; reason: "limit" | "duplicate" };

/**
 * Adds a checked entry to the user's week, unless the week already holds PLAN_WEEK_MAX (15)
 * entries ("limit") or the item is already planned in it ("duplicate"); then nothing is written.
 * The count, the duplicate check and the insert are one statement under the user's own lock.
 */
export async function insertPlanEntry(userId: string, db: Db, entry: NewEntry, source: PlanSource = "app"): Promise<InsertEntryResult> {
  checkUserId(userId);
  const [row] = await runLocked<EntryRow & { inserted: boolean; n: number; dup: boolean }>(
    db,
    sql`
    with mine as (
      select count(*)::int as n, coalesce(bool_or("item_id" = ${entry.itemId}::text), false) as dup
      from "plan_entry" where "user_id" = ${userId} and "week_start" = ${entry.week}::date
    ), ins as (
      insert into "plan_entry" ("user_id", "week_start", "item_id", "title", "day", "note", "source", "created_at", "updated_at")
      select ${userId}, ${entry.week}::date, ${entry.itemId}::text, ${entry.title}::text, ${entry.day}::smallint, ${entry.note}::text, ${source}::text, date_trunc('milliseconds', now()), date_trunc('milliseconds', now())
      from mine where mine.n < ${PLAN_WEEK_MAX}::int and not mine.dup
      returning ${PLAN_COLUMNS}
    )
    select ins.*, ins."id" is not null as inserted, mine.n, mine.dup from mine left join ins on true`,
    planLock(userId),
  );
  if (row?.inserted) return { ok: true, entry: toRow(row) };
  return { ok: false, reason: row?.dup ? "duplicate" : "limit" };
}

export interface EntryChanges {
  day?: PlanDay | null;
  note?: string | null;
  title?: string;
}

export type UpdateEntryResult = { ok: true; entry: PlanEntryRow; changed: boolean } | { ok: false; reason: "not-found" | "conflict" };

/**
 * Saves an edit of one of the user's entries: the fields given (day, note; a task's text).
 * Stale-tab guard: `loadedMs` is the entry's `updatedAt` (epoch ms) as the page loaded it, or as
 * the last save returned it; any difference from the stored value answers "conflict" and writes
 * nothing, also when another save lands between the read and the write. Nothing changed: nothing
 * is written (`changed: false`). Not the user's, or not there: "not-found". The caller has read
 * `current` (and checked its week).
 */
export async function updatePlanEntry(userId: string, db: Db, current: PlanEntryRow, changes: EntryChanges, loadedMs: number): Promise<UpdateEntryResult> {
  checkUserId(userId);
  if (Date.parse(current.updatedAt) !== loadedMs) return { ok: false, reason: "conflict" };
  const day = changes.day === undefined ? current.day : changes.day;
  const note = changes.note === undefined ? current.note : changes.note;
  const title = changes.title === undefined || current.itemId !== null ? current.title : changes.title;
  if (day === current.day && note === current.note && title === current.title) return { ok: true, entry: current, changed: false };
  const loaded = new Date(loadedMs).toISOString();
  const [row] = await run<EntryRow>(
    db,
    sql`
    update "plan_entry" set "day" = ${day}::smallint, "note" = ${note}::text, "title" = ${title}::text, "updated_at" = ${NEXT_UPDATED_AT}
    where "user_id" = ${userId} and "id" = ${current.id}::uuid and date_trunc('milliseconds', "updated_at") = ${loaded}::timestamptz
    returning ${PLAN_COLUMNS}`,
  );
  if (!row) return (await readPlanEntry(userId, db, current.id)) ? { ok: false, reason: "conflict" } : { ok: false, reason: "not-found" };
  return { ok: true, entry: toRow(row), changed: true };
}

/** Deletes one of the user's entries for good. Never touches the item's progress. False when it isn't theirs or isn't there. */
export async function deletePlanEntry(userId: string, db: Db, id: string): Promise<boolean> {
  checkUserId(userId);
  if (!isPlanId(id)) return false;
  const rows = await run<{ id: string }>(db, sql`delete from "plan_entry" where "user_id" = ${userId} and "id" = ${id}::uuid returning "id"`);
  return rows.length > 0;
}

export type TickTaskResult = { ok: true; entry: PlanEntryRow; changed: boolean } | { ok: false; reason: "not-found" };

/**
 * Ticks (`done_at` = now) or unticks (null) one of the user's tasks; ticking one already ticked
 * keeps its first time. Never an item entry (its done state is the item's progress): "not-found"
 * then, as for an entry that isn't the user's. Ticking the same way again writes nothing. Leaves
 * `updated_at` alone: the edit guard compares it, and a tick isn't an edit (`done_at` records it).
 */
export async function setPlanTaskDone(userId: string, db: Db, id: string, done: boolean): Promise<TickTaskResult> {
  checkUserId(userId);
  if (!isPlanId(id)) return { ok: false, reason: "not-found" };
  const [row] = await run<EntryRow>(
    db,
    sql`
    update "plan_entry" set "done_at" = case when ${done}::boolean then date_trunc('milliseconds', now()) else null end
    where "user_id" = ${userId} and "id" = ${id}::uuid and "item_id" is null and ("done_at" is null) = ${done}::boolean
    returning ${PLAN_COLUMNS}`,
  );
  if (row) return { ok: true, entry: toRow(row), changed: true };
  const current = await readPlanEntry(userId, db, id);
  if (!current || current.itemId !== null) return { ok: false, reason: "not-found" };
  return { ok: true, entry: current, changed: false };
}

/**
 * Carry-over (M12-DESIGN 6): copies the given entries of `fromWeek` into `toWeek` as new entries
 * (day cleared, note kept, added by the person), in the order given, and marks each original
 * "moved to" `toWeek`. In one statement under the user's lock, it skips any that were moved or
 * ticked since, items already planned in `toWeek`, and whatever doesn't fit in `toWeek`'s room
 * (15 minus its entries). It also answers `toWeek`'s carry-over banner (setCarryOverDismissed), in
 * the same transaction: if that write fails, nothing moves. Returns the new entries, in order.
 */
export async function moveEntries(userId: string, db: Db, fromWeek: string, toWeek: string, ids: readonly string[], answer: { isOwner: boolean }): Promise<PlanEntryRow[]> {
  checkUserId(userId);
  const wanted = ids.filter(isPlanId);
  const answerSteps = carryOverAnswerSteps(userId, db, toWeek, answer.isOwner);
  if (wanted.length === 0) {
    await runLockedSteps(db, answerSteps, planLock(userId));
    return [];
  }
  const [rows] = await runLockedSteps<EntryRow>(
    db,
    [
      sql`
    with mine as (
      select count(*)::int as n from "plan_entry" where "user_id" = ${userId} and "week_start" = ${toWeek}::date
    ), wanted as (
      select (value)::uuid as id, ordinality as ord from jsonb_array_elements_text(${JSON.stringify(wanted)}::jsonb) with ordinality
    ), cand as (
      select p."id", p."item_id", p."title", p."note", row_number() over (order by w.ord) as rn
      from "plan_entry" p join wanted w on w.id = p."id"
      where p."user_id" = ${userId} and p."week_start" = ${fromWeek}::date and p."moved_to_week" is null and p."done_at" is null
        and (p."item_id" is null or p."item_id" not in (select q."item_id" from "plan_entry" q where q."user_id" = ${userId} and q."week_start" = ${toWeek}::date and q."item_id" is not null))
    ), pick as (
      select cand.* from cand, mine where cand.rn <= ${PLAN_WEEK_MAX}::int - mine.n
    ), ins as (
      insert into "plan_entry" ("user_id", "week_start", "item_id", "title", "note", "source", "created_at", "updated_at")
      select ${userId}, ${toWeek}::date, pick."item_id", pick."title", pick."note", 'app', date_trunc('milliseconds', now()) + (pick.rn - 1) * interval '1 millisecond', date_trunc('milliseconds', now()) + (pick.rn - 1) * interval '1 millisecond'
      from pick
      returning ${PLAN_COLUMNS}
    ), moved as (
      update "plan_entry" set "moved_to_week" = ${toWeek}::date, "updated_at" = ${NEXT_UPDATED_AT}
      where "user_id" = ${userId} and "id" in (select pick."id" from pick)
      returning "id"
    )
    select ins.* from ins order by ins.created_ms, ins."id"`,
      ...answerSteps,
    ],
    planLock(userId),
  );
  return rows.map(toRow);
}

/**
 * The statements that answer the carry-over banner for the week starting `week`: the owner's
 * settings row first when `isOwner` (every section on; ensureOwnerSettings), then the answer, which
 * creates a settings row with the new-user defaults when there is none.
 */
function carryOverAnswerSteps(userId: string, db: Db, week: string, isOwner: boolean): SQL[] {
  const answer = sql`insert into "user_settings" ("user_id", "plan_carryover_dismissed", "updated_at") values (${userId}, ${week}::date, now())
    on conflict ("user_id") do update set "plan_carryover_dismissed" = excluded."plan_carryover_dismissed", "updated_at" = excluded."updated_at"`;
  return isOwner ? [ownerSettingsStatement(userId, db), answer] : [answer];
}

/**
 * Remembers "Not now" on the carry-over banner for the week starting `week` (the owner's settings
 * row is made first, in the same transaction, when `isOwner`). A move answers the banner itself
 * (moveEntries).
 */
export async function setCarryOverDismissed(userId: string, db: Db, week: string, answer: { isOwner: boolean }): Promise<void> {
  checkUserId(userId);
  await runLockedSteps(db, carryOverAnswerSteps(userId, db, week, answer.isOwner), planLock(userId));
}
