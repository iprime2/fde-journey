// Reads and writes of a learner's own rows in the content_suggestion table (M6c). Server-only.
//
// Isolation rule (M4), as in lib/progress-db.ts and lib/settings-db.ts: every function takes the
// user's id as its required first argument, and every query on content_suggestion filters on it.
// Callers get the id from the server session only (requireUser() in lib/session.ts).
// tests/unit/isolation-guard.test.ts fails if a query here, or anywhere else, lacks the filter. The
// admin queue reads across users through content.manage in lib/suggestions-admin.ts, and accepting
// happens in lib/content-db.ts (createItem), both reviewed admin functions.
import "server-only";
import { sql } from "drizzle-orm";
import { trackerContent } from "@/content/tracker-data";
import type { Db } from "@/db/client";
import { contentItemHref, taskTitle } from "./content-items";
import type { ContentKind, ContentStatus, SuggestionStatus } from "./content-types";
import { runLocked } from "./places";
import { type MySuggestion, type SuggestionDraft, type SuggestionExport, MY_SUGGESTIONS_LIMIT, SUGGESTIONS_DAILY_MAX, SUGGESTIONS_WAITING_MAX, isSuggestionId } from "./suggestions";

/** A user id from the session: a non-empty string. Anything else is a bug, so it throws. */
function checkUserId(userId: string): void {
  if (typeof userId !== "string" || userId.length === 0) throw new Error("A user id is required for suggestion queries.");
}

type Rows<T> = { rows: T[] };

/**
 * The per-user lock for sending a suggestion: two int4 keys (a space apart from the app's one-key
 * locks, PLACES_LOCK and CONTENT_LOCK), the second a hash of the user's id. Two sends by the same
 * person queue; different people don't wait for each other (a hash collision only makes them wait).
 */
const suggestLock = (userId: string) => sql`select pg_advisory_xact_lock(724310, hashtext(${userId}))`;

interface SuggestionRow {
  id: string;
  kind: ContentKind;
  task_id: string | null;
  title: string;
  url: string;
  by_line: string;
  why: string;
  status: SuggestionStatus;
  created_ms: number | string;
  decided_ms: number | string | null;
  item_id: string | null;
  item_kind: ContentKind | null;
  item_status: ContentStatus | null;
}

const iso = (ms: number | string | null) => (ms === null || ms === undefined ? null : new Date(Number(ms)).toISOString());

function toMine(r: SuggestionRow): MySuggestion {
  const item =
    r.status === "accepted" && r.item_id && r.item_kind && r.item_status
      ? r.item_status === "published"
        ? { status: r.item_status, href: contentItemHref({ id: r.item_id, kind: r.item_kind }), place: r.item_kind === "resource" ? ("the Roadmap" as const) : ("Reading" as const) }
        : { status: r.item_status, href: null, place: null }
      : null;
  return {
    id: r.id,
    kind: r.kind,
    taskId: r.task_id,
    taskTitle: r.task_id ? taskTitle(trackerContent, r.task_id) : null,
    title: r.title,
    url: r.url,
    by: r.by_line,
    why: r.why,
    status: r.status,
    createdAt: iso(r.created_ms) ?? "",
    decidedAt: iso(r.decided_ms),
    item,
  };
}

/**
 * The user's own suggestions, newest first (at most `limit`, every waiting one included), each with the item made from it when
 * accepted. Never who decided.
 */
export async function readMySuggestions(userId: string, db: Db, limit: number = MY_SUGGESTIONS_LIMIT): Promise<MySuggestion[]> {
  checkUserId(userId);
  const n = Number.isInteger(limit) && limit > 0 ? Math.min(limit, 1000) : MY_SUGGESTIONS_LIMIT;
  const result = (await db.execute(sql`
    select s."id", s."kind", s."task_id", s."title", s."url", s."by_line", s."why", s."status",
      (extract(epoch from s."created_at") * 1000)::float8 as created_ms,
      (extract(epoch from s."decided_at") * 1000)::float8 as decided_ms,
      c."id" as item_id, c."kind" as item_kind, c."status" as item_status
    from "content_suggestion" s left join "content_item" c on c."id" = s."content_item_id"
    where s."user_id" = ${userId}
    order by (s."status" = 'waiting') desc, s."created_at" desc, s."id" desc limit ${n}`)) as unknown as Rows<SuggestionRow>;
  // Waiting ones always make the cut (they can be withdrawn and the limit line counts them), then
  // the rest newest first; shown newest first whatever their status.
  return result.rows.map(toMine).sort((a, b) => (a.createdAt < b.createdAt ? 1 : a.createdAt > b.createdAt ? -1 : 0));
}

/** The links of the user's waiting suggestions, for the "already suggested" check before sending. */
export async function readMyWaitingUrls(userId: string, db: Db): Promise<string[]> {
  checkUserId(userId);
  const result = (await db.execute(sql`
    select "url" from "content_suggestion" where "user_id" = ${userId} and "status" = 'waiting'`)) as unknown as Rows<{ url: string }>;
  return result.rows.map((r) => r.url);
}

export type InsertSuggestionResult = { ok: true; suggestion: MySuggestion } | { ok: false; reason: "limit" | "daily" | "duplicate" };

/**
 * Saves a checked suggestion as waiting, unless the user already has SUGGESTIONS_WAITING_MAX (5)
 * waiting ("limit"), has sent SUGGESTIONS_DAILY_MAX (20) in the last 24 hours ("daily"), or has a
 * waiting one with exactly this (cleaned) link ("duplicate"). The counts, the
 * link check and the insert are one statement run under the user's own advisory lock (runLocked,
 * lib/places.ts explains why the lock is a statement of its own), so two quick sends can't both
 * see four waiting and make a sixth.
 */
export async function insertSuggestion(userId: string, db: Db, s: SuggestionDraft): Promise<InsertSuggestionResult> {
  checkUserId(userId);
  const [row] = await runLocked<SuggestionRow & { waiting: number | string; recent: number | string; same: boolean; inserted: boolean }>(
    db,
    sql`
    with mine as (
      select count(*) filter (where "status" = 'waiting')::int as waiting,
        count(*) filter (where "created_at" > now() - interval '24 hours')::int as recent,
        coalesce(bool_or("status" = 'waiting' and "url" = ${s.url}::text), false) as same
      from "content_suggestion" where "user_id" = ${userId}
    ), ins as (
      insert into "content_suggestion" ("user_id", "kind", "task_id", "title", "url", "by_line", "why")
      select ${userId}, ${s.kind}::text, ${s.taskId}::text, ${s.title}::text, ${s.url}::text, ${s.by}::text, ${s.why}::text
      from mine where mine.waiting < ${SUGGESTIONS_WAITING_MAX}::int and mine.recent < ${SUGGESTIONS_DAILY_MAX}::int and not mine.same
      returning "id", "kind", "task_id", "title", "url", "by_line", "why", "status",
        (extract(epoch from "created_at") * 1000)::float8 as created_ms
    )
    select ins.*, null::float8 as decided_ms, null::text as item_id, null::text as item_kind, null::text as item_status,
      mine.waiting, mine.recent, mine.same, ins.id is not null as inserted
    from mine left join ins on true`,
    suggestLock(userId),
  );
  if (row?.inserted) return { ok: true, suggestion: toMine(row) };
  if (row?.same) return { ok: false, reason: "duplicate" };
  return { ok: false, reason: Number(row?.waiting ?? 0) >= SUGGESTIONS_WAITING_MAX ? "limit" : "daily" };
}

export type WithdrawResult = { ok: true; suggestion: MySuggestion } | { ok: false; reason: "not-found" | "not-waiting" };

/**
 * Withdraws one of the user's own waiting suggestions, returning it as now saved. "not-found" when
 * it isn't theirs or isn't there (someone else's looks exactly like a missing one); "not-waiting"
 * when it is theirs but already decided or withdrawn.
 */
export async function withdrawMySuggestion(userId: string, db: Db, id: string): Promise<WithdrawResult> {
  checkUserId(userId);
  if (!isSuggestionId(id)) return { ok: false, reason: "not-found" };
  const result = (await db.execute(sql`
    update "content_suggestion" set "status" = 'withdrawn'
    where "user_id" = ${userId} and "id" = ${id}::uuid and "status" = 'waiting'
    returning "id", "kind", "task_id", "title", "url", "by_line", "why", "status",
      (extract(epoch from "created_at") * 1000)::float8 as created_ms,
      null::float8 as decided_ms, null::text as item_id, null::text as item_kind, null::text as item_status`)) as unknown as Rows<SuggestionRow>;
  if (result.rows[0]) return { ok: true, suggestion: toMine(result.rows[0]) };
  const still = (await db.execute(sql`
    select "status" from "content_suggestion" where "user_id" = ${userId} and "id" = ${id}::uuid`)) as unknown as Rows<{ status: SuggestionStatus }>;
  return { ok: false, reason: still.rows.length > 0 ? "not-waiting" : "not-found" };
}

/** Every suggestion of the user, oldest first, for Download my data: their own words and what happened, never who decided. */
export async function readSuggestionsForExport(userId: string, db: Db): Promise<SuggestionExport[]> {
  checkUserId(userId);
  const result = (await db.execute(sql`
    select "kind", "task_id", "title", "url", "by_line", "why", "status",
      (extract(epoch from "created_at") * 1000)::float8 as created_ms,
      (extract(epoch from "decided_at") * 1000)::float8 as decided_ms
    from "content_suggestion" where "user_id" = ${userId}
    order by "created_at", "id"`)) as unknown as Rows<Omit<SuggestionRow, "id" | "item_id" | "item_kind" | "item_status">>;
  return result.rows.map((r) => ({
    kind: r.kind,
    taskId: r.task_id,
    title: r.title,
    url: r.url,
    by: r.by_line,
    why: r.why,
    status: r.status,
    createdAt: iso(r.created_ms) ?? "",
    decidedAt: iso(r.decided_ms),
  }));
}
