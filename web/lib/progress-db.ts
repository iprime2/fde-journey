// Reads and writes of the progress and progress_event tables. Server-only.
//
// Isolation rule (M4): every function takes the user's id as its required first argument, and
// every query filters on it. Callers get the id from the server session only (requireUser() in
// lib/session.ts), never from the request, and validate the input (lib/validation.ts) first.
// tests/unit/isolation-guard.test.ts fails if a query here, or anywhere else, lacks the filter.
import "server-only";
import { type SQL, and, asc, eq, gte, inArray, sql } from "drizzle-orm";
import type { Db } from "@/db/client";
import { type ProgressEventKind, progress, progressEvent } from "@/db/schema";
import { DEFAULT_TIME_ZONE, type TimeZone, canonicalZone } from "./time-zone";
import type { ProgressEntry, ProgressRecord } from "./progress";

type Row = typeof progress.$inferSelect;

const iso = (d: Date | null) => (d ? d.toISOString() : null);

/** A user id from the session: a non-empty string. Anything else is a bug, so it throws. */
function checkUserId(userId: string): void {
  if (typeof userId !== "string" || userId.length === 0) throw new Error("A user id is required for progress queries.");
}

export function toEntry(row: Pick<Row, "itemId" | "done" | "note" | "link" | "doneAt" | "updatedAt" | "starredAt" | "startedAt">): ProgressEntry {
  return {
    itemId: row.itemId,
    done: row.done,
    note: row.note,
    link: row.link,
    doneAt: iso(row.doneAt),
    updatedAt: iso(row.updatedAt),
    starredAt: iso(row.starredAt),
    startedAt: iso(row.startedAt),
  };
}

/** Every record the user has saved, keyed by item id. */
export async function readProgress(userId: string, db: Db): Promise<Map<string, ProgressRecord>> {
  checkUserId(userId);
  const rows = await db.select().from(progress).where(eq(progress.userId, userId));
  return new Map(
    rows.map((row) => {
      const { itemId, ...record } = toEntry(row);
      return [itemId, record];
    }),
  );
}

export interface ProgressEvent {
  itemId: string;
  kind: ProgressEventKind;
  at: string;
}

/** The user's save history, oldest first. Holds no note or link text (the table has none). */
export async function readEvents(userId: string, db: Db): Promise<ProgressEvent[]> {
  checkUserId(userId);
  const rows = await db
    .select({ itemId: progressEvent.itemId, kind: progressEvent.kind, at: progressEvent.at })
    .from(progressEvent)
    .where(eq(progressEvent.userId, userId))
    .orderBy(asc(progressEvent.at), asc(progressEvent.id));
  return rows.map((r) => ({ itemId: r.itemId, kind: r.kind, at: r.at.toISOString() }));
}

export interface InsightRows {
  /** The user's done items: id and completion time only, never note or link text. */
  done: { itemId: string; done: true; doneAt: string | null }[];
  /** The user's saves from `since` on, counted per item and day in their zone ("YYYY-MM-DD"), in no order. */
  events: { itemId: string; day: string; count: number }[];
  /** Items with a note saved (a `note` event) from `notesSince` on, each once, in no order. */
  notedItems: string[];
}

/**
 * The calendar date of an event in the zone (M5c), by Postgres's own time-zone rules. The zone is a
 * bound parameter, checked by the caller (lib/time-zone.ts); Postgres knows every zone the app offers.
 */
const eventDayIn = (zone: TimeZone) => sql`(${progressEvent.at} at time zone ${zone})::date`;

/**
 * The saves that count as activity (streaks, the weekly chart, the calendar). Named one by one, so a
 * kind added later never counts by accident.
 */
const ACTIVITY_KINDS: ProgressEventKind[] = ["done", "undone", "note", "link"];

const isValidDate = (d: unknown): d is Date => d instanceof Date && !Number.isNaN(d.getTime());

/**
 * What the Insights page needs (M5-DESIGN "Speed"): three queries, run together, each scoped to the
 * user, selecting only item ids, done flags, times and counts (never note or link text):
 * - the user's done items;
 * - their ticks, unticks, notes and links (ACTIVITY_KINDS) from `since` (the activity window, lib/insights.ts activityWindowStart), counted in
 *   SQL per item and day in the user's zone (`timeZone`, M5c; Asia/Kolkata when left out), so note autosaves (one every 800 ms of typing) never send thousands
 *   of rows;
 * - the distinct items with a note saved from `notesSince` (lib/insights.ts monthStart).
 * Both event queries are range scans on the (user_id, at) index, progress_event_user_at_idx.
 */
export async function readInsightRows(userId: string, db: Db, window: { since: Date; notesSince: Date; timeZone?: TimeZone }): Promise<InsightRows> {
  checkUserId(userId);
  const { since, notesSince, timeZone = DEFAULT_TIME_ZONE } = window ?? {};
  if (!isValidDate(since) || !isValidDate(notesSince)) throw new Error("Valid start times are required for the insights queries.");
  if (canonicalZone(timeZone) !== timeZone) throw new Error("A valid time zone is required for the insights queries.");
  const eventDay = eventDayIn(timeZone);
  const [doneRows, dayRows, noteRows] = await Promise.all([
    db
      .select({ itemId: progress.itemId, doneAt: progress.doneAt })
      .from(progress)
      .where(and(eq(progress.userId, userId), eq(progress.done, true))),
    db
      .select({ itemId: progressEvent.itemId, day: sql<string>`to_char(${eventDay}, 'YYYY-MM-DD')`, count: sql<number>`count(*)::int` })
      // Grouped by position (`2`, the day): the day expression holds the zone as a bound parameter,
      // and Postgres can't tell that two separately numbered parameters are the same expression.
      .from(progressEvent)
      .where(and(eq(progressEvent.userId, userId), inArray(progressEvent.kind, ACTIVITY_KINDS), gte(progressEvent.at, since)))
      .groupBy(progressEvent.itemId, sql`2`),
    db
      .selectDistinct({ itemId: progressEvent.itemId })
      .from(progressEvent)
      .where(and(eq(progressEvent.userId, userId), eq(progressEvent.kind, "note"), gte(progressEvent.at, notesSince))),
  ]);
  return {
    done: doneRows.map((r) => ({ itemId: r.itemId, done: true as const, doneAt: iso(r.doneAt) })),
    events: dayRows.map((r) => ({ itemId: r.itemId, day: r.day, count: Number(r.count) })),
    notedItems: noteRows.map((r) => r.itemId),
  };
}

// ---- Saving
//
// Each save is ONE SQL statement with data-modifying CTEs: the upsert of the progress row and the
// insert of its progress_event row. A single statement is atomic on every driver, so the event can
// never be written without the change or the change without the event. (The Neon HTTP driver has
// no interactive transactions, and `db.batch` exists only there, not on PGlite; one statement
// behaves the same on both.)
//
// - The update only runs when the value really changes (`IS DISTINCT FROM`), so saving the same
//   value again writes nothing: no event, and `updated_at` and `done_at` stay as they were.
// - A new row gets an event only when its value differs from the default (a first untick or an
//   empty note on an item never saved changes nothing a user can see).
// - `(xmax = 0)` is true for a row this statement inserted, false for one it updated. This relies on
//   how Postgres stores row versions (not a documented API); on Postgres 18 and later,
//   `RETURNING old.*` can replace it.

type Field = "done" | "note" | "link";

/** Per field: the column, its default, and the event kind for the value saved. */
const FIELDS: Record<Field, { column: SQL; isDefault: SQL; kind: SQL }> = {
  done: { column: sql.raw(`"done"`), isDefault: sql.raw(`up.done = false`), kind: sql.raw(`case when up.done then 'done' else 'undone' end`) },
  note: { column: sql.raw(`"note"`), isDefault: sql.raw(`up.note = ''`), kind: sql.raw(`'note'`) },
  link: { column: sql.raw(`"link"`), isDefault: sql.raw(`up.link = ''`), kind: sql.raw(`'link'`) },
};

/** Raw rows from `db.execute`. The Neon HTTP driver returns timestamps as text, so they come back as epoch milliseconds. */
interface SavedRow {
  item_id: string;
  done: boolean;
  note: string;
  link: string;
  done_at_ms: number | string | null;
  updated_at_ms: number | string;
  starred_at_ms: number | string | null;
  started_at_ms: number | string | null;
}

const fromMs = (ms: number | string | null) => (ms === null ? null : new Date(Number(ms)));

/** The columns every save returns, as SavedRow names them (`source`: the row's table or CTE name). */
const savedColumns = (source: string) => {
  const c = (column: string) => sql.raw(`${source}."${column}"`);
  const ms = (column: string) => sql`(extract(epoch from ${c(column)}) * 1000)::float8`;
  return sql`${c("item_id")} as item_id, ${c("done")} as done, ${c("note")} as note, ${c("link")} as link,
      ${ms("done_at")} as done_at_ms, ${ms("updated_at")} as updated_at_ms,
      ${ms("starred_at")} as starred_at_ms, ${ms("started_at")} as started_at_ms`;
};

function fromSaved(saved: SavedRow, now: Date): ProgressEntry {
  return toEntry({
    itemId: saved.item_id,
    done: saved.done,
    note: saved.note,
    link: saved.link,
    doneAt: fromMs(saved.done_at_ms),
    updatedAt: fromMs(saved.updated_at_ms) ?? now,
    starredAt: fromMs(saved.starred_at_ms),
    startedAt: fromMs(saved.started_at_ms),
  });
}

/** The user's row for one item as it is now, or null when they never saved anything on it. */
async function readRow(userId: string, db: Db, itemId: string): Promise<ProgressEntry | null> {
  const [row] = await db
    .select()
    .from(progress)
    .where(and(eq(progress.userId, userId), eq(progress.itemId, itemId)));
  return row ? toEntry(row) : null;
}

async function saveField(userId: string, db: Db, itemId: string, field: Field, value: boolean | string, now: Date): Promise<ProgressEntry> {
  checkUserId(userId);
  const { column, isDefault, kind } = FIELDS[field];
  // Sent as ISO text with explicit casts, so both drivers pass the same value and Postgres never
  // has to guess a parameter's type.
  const at = now.toISOString();
  const doneAt = field === "done" && value === true ? at : null;
  // Only the done field sets done_at; note and link saves leave it alone. Ticking also clears In
  // progress (M9, design spec 12.4) in the same write; unticking leaves started_at null (it never
  // comes back). A new row starts with started_at null, so the insert needs nothing.
  const setDoneAt =
    field === "done" ? sql`, "done_at" = excluded."done_at"${value === true ? sql`, "started_at" = null` : sql``}` : sql``;
  const query = sql`
    with up as (
      insert into "progress" ("user_id", "item_id", ${column}, "done_at", "updated_at")
      values (${userId}, ${itemId}, ${value}, ${doneAt}::timestamptz, ${at}::timestamptz)
      on conflict ("user_id", "item_id") do update
        set ${column} = excluded.${column}${setDoneAt}, "updated_at" = excluded."updated_at"
        where "progress"."user_id" = ${userId} and "progress".${column} is distinct from excluded.${column}
      returning "progress".*, (xmax = 0) as inserted
    ), ev as (
      insert into "progress_event" ("user_id", "item_id", "kind", "at")
      select up.user_id, up.item_id, ${kind}, ${at}::timestamptz from up
      where up.user_id = ${userId} and not (up.inserted and ${isDefault})
    )
    select ${savedColumns("up")}
    from up where up.user_id = ${userId}`;
  const result = (await db.execute(query)) as unknown as { rows: SavedRow[] };
  const [saved] = result.rows;
  if (saved) return fromSaved(saved, now);
  // Nothing changed (same value saved again): return the row as it is.
  const row = await readRow(userId, db, itemId);
  if (!row) throw new Error("The saved row could not be read back.");
  return row;
}

/**
 * Marks an item done or not done. Ticking sets `done_at` and clears `started_at` (In progress, M9);
 * ticking an item that is already done changes nothing (so `done_at` keeps the first time).
 * Unticking clears `done_at` and leaves `started_at` null.
 */
export function setDone(userId: string, db: Db, itemId: string, done: boolean, now = new Date()): Promise<ProgressEntry> {
  return saveField(userId, db, itemId, "done", done, now);
}

export function setNote(userId: string, db: Db, itemId: string, note: string, now = new Date()): Promise<ProgressEntry> {
  return saveField(userId, db, itemId, "note", note, now);
}

export function setLink(userId: string, db: Db, itemId: string, link: string, now = new Date()): Promise<ProgressEntry> {
  return saveField(userId, db, itemId, "link", link, now);
}

// ---- Stars and In progress (M9, design spec 12)
//
// Both are a time on the progress row (`starred_at`, `started_at`; null = off), private to the
// person. Unlike done, note and link they are not progress:
// - no progress_event row, ever: Insights counts every event as activity (streaks, the weekly
//   chart, the activity calendar, This month), and these must move none of it;
// - `updated_at` doesn't change: it is the time of the last done, note or link change, the
//   tracker's field, which the import compares (scripts/lib/import-core.mjs) and the exports give.
//   A row created by a star or In progress gets it as any new row does (its default, now).
// Turning one on keeps the first time if it is already on; turning it off on an item never saved
// writes nothing (no empty row). Each is one statement, scoped to the user.

/** The result of a star or In progress save. `refused`: In progress on a done item (nothing changed). */
export type MarkResult = { ok: true; entry: ProgressEntry } | { ok: false; refused: "done" };

/** The entry for an item with no saved row: every field at its default. */
const emptyEntry = (itemId: string): ProgressEntry => ({ itemId, done: false, note: "", link: "", doneAt: null, updatedAt: null, starredAt: null, startedAt: null });

/** Stars (`starred` true) or unstars an item. Starring an item already starred keeps its first time. */
export async function setStarred(userId: string, db: Db, itemId: string, starred: boolean, now = new Date()): Promise<ProgressEntry> {
  checkUserId(userId);
  const at = now.toISOString();
  const query = starred
    ? sql`
    insert into "progress" ("user_id", "item_id", "starred_at", "updated_at")
    values (${userId}, ${itemId}, ${at}::timestamptz, ${at}::timestamptz)
    on conflict ("user_id", "item_id") do update
      set "starred_at" = excluded."starred_at"
      where "progress"."user_id" = ${userId} and "progress"."starred_at" is null
    returning ${savedColumns(`"progress"`)}`
    : sql`
    update "progress" set "starred_at" = null
    where "user_id" = ${userId} and "item_id" = ${itemId} and "starred_at" is not null
    returning ${savedColumns(`"progress"`)}`;
  const [saved] = ((await db.execute(query)) as unknown as { rows: SavedRow[] }).rows;
  if (saved) return fromSaved(saved, now);
  // Nothing changed (already in that state, or never saved): the row as it is.
  return (await readRow(userId, db, itemId)) ?? emptyEntry(itemId);
}

/**
 * Marks an item In progress (`on` true) or clears it. A done item can't be marked: the result is
 * `refused` and nothing changes (also when it was ticked by another tab a moment ago: the update
 * re-checks `done` on the row as it is when it runs). Marking an item already In progress keeps its
 * first time; clearing and marking again starts from now.
 */
export async function setStarted(userId: string, db: Db, itemId: string, on: boolean, now = new Date()): Promise<MarkResult> {
  checkUserId(userId);
  const at = now.toISOString();
  const query = on
    ? sql`
    insert into "progress" ("user_id", "item_id", "started_at", "updated_at")
    values (${userId}, ${itemId}, ${at}::timestamptz, ${at}::timestamptz)
    on conflict ("user_id", "item_id") do update
      set "started_at" = excluded."started_at"
      where "progress"."user_id" = ${userId} and "progress"."started_at" is null and "progress"."done" = false
    returning ${savedColumns(`"progress"`)}`
    : sql`
    update "progress" set "started_at" = null
    where "user_id" = ${userId} and "item_id" = ${itemId} and "started_at" is not null
    returning ${savedColumns(`"progress"`)}`;
  const [saved] = ((await db.execute(query)) as unknown as { rows: SavedRow[] }).rows;
  if (saved) return { ok: true, entry: fromSaved(saved, now) };
  const row = await readRow(userId, db, itemId);
  if (on && row?.done) return { ok: false, refused: "done" };
  return { ok: true, entry: row ?? emptyEntry(itemId) };
}
