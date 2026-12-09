// The admin queue of learner suggestions (M6c, docs/M6-DESIGN.md): the Suggestions view under the
// Content tab, "Use as draft" and "Decline". Server-only.
//
// - Every exported function starts with `await requirePermission("content.manage")`, which re-reads
//   the caller's status and permissions from the database (the super admin holds every permission).
//   tests/unit/isolation-guard.test.ts fails if one doesn't (this is a reviewed admin module there);
//   tests/unit/suggestions.test.ts proves each one refuses without the permission.
// - These are the reviewed cross-user reads of content_suggestion: admins see each suggestion's
//   text with the suggester's name and GitHub username (never an email address). Withdrawn
//   suggestions are the learner's own business and aren't listed.
// - Declining is ONE statement that also writes its audit row (`suggestion_declined`, the
//   suggestion's id only: never its text, link or the learner). Accepting happens when an admin
//   saves a draft from it (lib/content-db.ts createItem), in the same statement as the insert.
import "server-only";
import { type SQL, sql } from "drizzle-orm";
import { trackerContent } from "@/content/tracker-data";
import { type Db, getDb } from "@/db/client";
import { type ActionResult, fail, ok } from "./action-result";
import { accountView } from "./account";
import type { AdminPerson } from "./admin-db";
import { taskLocation } from "./content-items";
import type { ContentKind, ContentStatus, SuggestionStatus } from "./content-types";
import { withSafeErrors } from "./safe-log";
import { requirePermission } from "./session";
import {
  type AdminSuggestion,
  type AdminSuggestionList,
  type SuggestionForDraft,
  SUGGESTIONS_ADMIN_DECIDED_LIMIT,
  SUGGESTIONS_ADMIN_WAITING_LIMIT,
  SUGGESTION_DECLINE_NOT_WAITING_MESSAGE,
  SUGGESTION_NOT_FOUND_MESSAGE,
  isSuggestionId,
} from "./suggestions";

type Rows<T> = { rows: T[] };
const run = async <T,>(db: Db, query: SQL) => ((await db.execute(query)) as unknown as Rows<T>).rows;

interface QueueRow {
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
  by_id: string;
  by_name: string | null;
  by_login: string | null;
  by_image: string | null;
  decider_id: string | null;
  decider_name: string | null;
  decider_login: string | null;
  decider_image: string | null;
  item_id: string | null;
  item_status: ContentStatus | null;
}

/**
 * The columns every queue read selects, for a suggestion `s`, its suggester `u`, the deciding admin
 * `d` and the item made from it `c`. Names no table, so it can live outside the reviewed functions.
 */
const QUEUE_COLUMNS = sql.raw(
  [
    `s."id", s."kind", s."task_id", s."title", s."url", s."by_line", s."why", s."status"`,
    `(extract(epoch from s."created_at") * 1000)::float8 as created_ms`,
    `(extract(epoch from s."decided_at") * 1000)::float8 as decided_ms`,
    `u."id" as by_id, u."name" as by_name, u."github_login" as by_login, u."image" as by_image`,
    `d."id" as decider_id, d."name" as decider_name, d."github_login" as decider_login, d."image" as decider_image`,
    `c."id" as item_id, c."status" as item_status`,
  ].join(", "),
);

const iso = (ms: number | string | null) => (ms === null || ms === undefined ? null : new Date(Number(ms)).toISOString());

function person(id: string, name: string | null, login: string | null, image: string | null): AdminPerson {
  const view = accountView({ name, image });
  return { id, name: view.name, githubLogin: login, initials: view.initials, avatar: view.avatar };
}

function toAdmin(r: QueueRow): AdminSuggestion {
  return {
    id: r.id,
    kind: r.kind,
    taskId: r.task_id,
    taskLabel: r.task_id ? taskLocation(trackerContent, r.task_id).label : null,
    title: r.title,
    url: r.url,
    by: r.by_line,
    why: r.why,
    status: r.status as AdminSuggestion["status"],
    suggestedBy: person(r.by_id, r.by_name, r.by_login, r.by_image),
    createdAt: iso(r.created_ms) ?? "",
    decidedAt: iso(r.decided_ms),
    decidedBy: r.decider_id ? person(r.decider_id, r.decider_name, r.decider_login, r.decider_image) : null,
    item: r.status === "accepted" && r.item_id && r.item_status ? { id: r.item_id, status: r.item_status } : null,
  };
}

const isOffset = (value: unknown): value is number => Number.isInteger(value) && (value as number) >= 0 && (value as number) <= 1_000_000;

/**
 * The Suggestions view: every waiting suggestion, oldest first (at most 500, with the total), then
 * accepted and declined ones, newest decision first, 50 from `offset` ("Show 50 more" passes the
 * last answer's `nextOffset`). Withdrawn ones aren't listed: they are the learner's own business.
 */
export async function getSuggestionsForAdmin({ offset = 0 }: { offset?: unknown } = {}): Promise<AdminSuggestionList> {
  await requirePermission("content.manage");
  const start = isOffset(offset) ? offset : 0;
  return withSafeErrors("Reading suggestions", async () => {
    const db = await getDb();
    const [waiting, decided, [count]] = await Promise.all([
      run<QueueRow>(
        db,
        sql`select ${QUEUE_COLUMNS}
          from "content_suggestion" s join "user" u on u."id" = s."user_id"
          left join "user" d on d."id" = s."decided_by" left join "content_item" c on c."id" = s."content_item_id"
          where s."status" = 'waiting'
          order by s."created_at", s."id" limit ${SUGGESTIONS_ADMIN_WAITING_LIMIT}`,
      ),
      run<QueueRow>(
        db,
        sql`select ${QUEUE_COLUMNS}
          from "content_suggestion" s join "user" u on u."id" = s."user_id"
          left join "user" d on d."id" = s."decided_by" left join "content_item" c on c."id" = s."content_item_id"
          where s."status" in ('accepted', 'declined')
          order by s."decided_at" desc, s."id" desc limit ${SUGGESTIONS_ADMIN_DECIDED_LIMIT + 1} offset ${start}`,
      ),
      run<{ n: number | string }>(db, sql`select count(*)::int as n from "content_suggestion" where "status" = 'waiting'`),
    ]);
    return {
      waiting: waiting.map(toAdmin),
      waitingTotal: Number(count?.n ?? 0),
      decided: decided.slice(0, SUGGESTIONS_ADMIN_DECIDED_LIMIT).map(toAdmin),
      nextOffset: decided.length > SUGGESTIONS_ADMIN_DECIDED_LIMIT ? start + SUGGESTIONS_ADMIN_DECIDED_LIMIT : null,
    };
  });
}

/**
 * "Use as draft": one waiting suggestion, to prefill the add form, with who suggested it and when.
 * Null when there is no such suggestion or it isn't waiting any more (the page then says "That
 * suggestion isn't waiting any more, so nothing was filled in.").
 */
export async function getSuggestionForDraft(id: unknown): Promise<SuggestionForDraft | null> {
  await requirePermission("content.manage");
  if (!isSuggestionId(id)) return null;
  return withSafeErrors("Reading a suggestion", async () => {
    const [row] = await run<QueueRow>(
      await getDb(),
      sql`select ${QUEUE_COLUMNS}
        from "content_suggestion" s join "user" u on u."id" = s."user_id"
        left join "user" d on d."id" = s."decided_by" left join "content_item" c on c."id" = s."content_item_id"
        where s."id" = ${id}::uuid and s."status" = 'waiting'`,
    );
    if (!row) return null;
    const s = toAdmin(row);
    return { id: s.id, kind: s.kind, taskId: s.taskId, title: s.title, url: s.url, by: s.by, why: s.why, suggestedBy: s.suggestedBy, createdAt: s.createdAt };
  });
}

/** How many suggestions are waiting, for the Content tab. One count on the (status, created_at) index. */
export async function getWaitingSuggestionCount(): Promise<number> {
  await requirePermission("content.manage");
  return withSafeErrors("Counting suggestions", async () => {
    const [row] = await run<{ n: number | string }>(await getDb(), sql`select count(*)::int as n from "content_suggestion" where "status" = 'waiting'`);
    return Number(row?.n ?? 0);
  });
}

/**
 * "Decline": marks a waiting suggestion as not added (the learner sees "Not added"). It can't be
 * undone. Audited as `suggestion_declined` with the suggestion's id only. Already decided or
 * withdrawn: `not-waiting`; no such suggestion: `not-found`. Nothing changes then.
 */
export async function declineWaitingSuggestion(id: unknown): Promise<ActionResult<{ suggestion: AdminSuggestion }>> {
  const actor = await requirePermission("content.manage");
  if (!isSuggestionId(id)) return fail({ code: "not-found", message: SUGGESTION_NOT_FOUND_MESSAGE });
  const db = await getDb();
  const [row] = await run<QueueRow>(
    db,
    sql`
    with upd as (
      update "content_suggestion" set "status" = 'declined', "decided_at" = now(), "decided_by" = ${actor.userId}::text
      where "id" = ${id}::uuid and "status" = 'waiting'
      returning *
    ), aud as (
      insert into "admin_audit" ("actor_user_id", "action", "target_user_id", "details")
      select ${actor.userId}, 'suggestion_declined', null, jsonb_build_object('suggestionId', upd."id") from upd
    )
    select ${QUEUE_COLUMNS}
    from upd s join "user" u on u."id" = s."user_id"
    left join "user" d on d."id" = s."decided_by" left join "content_item" c on c."id" = s."content_item_id"`,
  );
  if (row) return ok({ suggestion: toAdmin(row) });
  const [exists] = await run<{ status: SuggestionStatus }>(db, sql`select "status" from "content_suggestion" where "id" = ${id}::uuid`);
  return exists ? fail({ code: "not-waiting", message: SUGGESTION_DECLINE_NOT_WAITING_MESSAGE }) : fail({ code: "not-found", message: SUGGESTION_NOT_FOUND_MESSAGE });
}
