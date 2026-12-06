// The admin "Content" tab's data and changes (M6a, docs/M6-DESIGN.md). Server-only.
//
// - Every exported function starts with `await requirePermission("content.manage")`, which re-reads
//   the caller's status and permissions from the database (the super admin holds every permission).
//   tests/unit/isolation-guard.test.ts fails if one doesn't; tests/unit/content-db.test.ts proves
//   each one refuses without the permission and changes nothing then.
// - Only public learning content lives here. The one per-user table touched is content_suggestion
//   (M6c), by createItem only: saving a draft from a learner's suggestion marks it accepted in the
//   same statement (a reviewed admin function in tests/unit/isolation-guard.test.ts).
// - Every change is ONE statement that also writes its audit row (item id, kind, title and which
//   fields changed; never anything about a learner), so the change and its record land together.
// - Ids are never reused. A new item's number is taken under its own advisory lock (runLocked,
//   lib/places.ts explains the two-statement transaction), so two admins adding at the same moment
//   get different ids. Nothing is ever deleted: hiding keeps the id and everyone's saved progress.
// - Publishing writes the item's one notification, in the same statement, only the first time
//   (the unique index on notification.content_item_id makes a second one impossible). That first
//   publish also schedules the browser push to every subscribed device (M6b, lib/push.ts).
//
// Changes return an ActionResult; app/actions/content.ts turns a refused session or permission into
// its "signed-out" or "forbidden" answer.
import "server-only";
import { type SQL, sql } from "drizzle-orm";
import { COURSES } from "@/content/courses";
import { trackerContent } from "@/content/tracker-data";
import { type Db, getDb } from "@/db/client";
import { ADMIN_PAGE_SIZE } from "./access-types";
import { type ActionResult, fail, invalid, ok } from "./action-result";
import { accountView } from "./account";
import type { AdminPerson } from "./admin-db";
import { contentColumns, readLiveLinks } from "./content";
import {
  type ContentDraft,
  type ContentDraftInput,
  type ContentItem,
  type ContentRow,
  type DuplicateMatch,
  changedFields,
  cleanUrl,
  codeLinks,
  contentIdNumberPattern,
  contentItemHref,
  contentIdPrefix,
  findDuplicates,
  itemDraft,
  notificationPrefix,
  type PickerData,
  pickerData,
  placeLabel,
  publishProblem,
  roadmapTasks,
  rowToItem,
  taskTitle,
  validateDraft,
} from "./content-items";
import { CONTENT_KINDS, CONTENT_STATUSES, type ContentStatus, isContentItemId } from "./content-types";
import { runLocked } from "./places";
import { PUSH_TITLE, schedulePushToAll } from "./push";
import { withSafeErrors } from "./safe-log";
import { requirePermission } from "./session";
import { SUGGESTION_NOT_FOUND_MESSAGE, SUGGESTION_STALE_MESSAGE, isSuggestionId } from "./suggestions";

type Rows<T> = { rows: T[] };
const run = async <T,>(db: Db, query: SQL) => ((await db.execute(query)) as unknown as Rows<T>).rows;

/** The lock for taking a new item's number: one key for all content (adds are rare). */
export const CONTENT_LOCK = sql.raw("select pg_advisory_xact_lock(7243100002)");

const TASK_IDS: ReadonlySet<string> = new Set(roadmapTasks(trackerContent).map((t) => t.id));
const CODE_LINKS = codeLinks(trackerContent, COURSES);

const NOT_THERE = "That item isn't there any more. Reload the page.";
const HIDDEN_READ_ONLY = "Hidden items can't be edited. Unhide it first.";
const CONFLICT_MESSAGE = "Someone changed this item after you opened it, so your edits weren't saved. Copy anything you need, then load their version.";
const BAD_LOADED_AT = "This form's copy of the item is out of date. Reload the page.";

/** ISO 8601 date and time with seconds and a zone ("2026-12-05T10:15:30.123Z", "…+05:30"), as `updatedAt` is sent. */
const ISO_DATE_TIME = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.\d{1,6})?(?:Z|[+-](\d{2}):(\d{2}))$/;

/**
 * The milliseconds of a form's `loadedUpdatedAt`, or null when it isn't a real ISO date and time
 * (wrong type, too long, wrong shape, or a day like 30 February).
 */
function parseLoadedAt(value: unknown): number | null {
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

// ---- What the admin pages get

/** An item as the admin list and form show it. */
export interface AdminContentItem extends ContentItem {
  /** The admin who added it; null once that account is deleted. Never an email address. */
  addedBy: AdminPerson | null;
  /** Where it belongs: "Reading · Week of 7 Dec", "Reading · Books", "Phase 1 · {task}". */
  place: string;
}

/**
 * A saved item, with any code content or live admin items (draft or published) that already have
 * its link: a warning only, the item is saved. The front end words the warning from `duplicates`.
 */
export interface SavedContent {
  item: AdminContentItem;
  duplicates: DuplicateMatch[];
  /** Tracking parameters taken out of the link ("utm_source"). */
  removedParams: string[];
}

type AdminRow = ContentRow & { added_by_id: string | null; added_by_name: string | null; added_by_login: string | null; added_by_image: string | null };

function adminItem(row: AdminRow): AdminContentItem {
  const item = rowToItem(row);
  const view = row.added_by_id ? accountView({ name: row.added_by_name, image: row.added_by_image }) : null;
  return {
    ...item,
    addedBy: row.added_by_id && view ? { id: row.added_by_id, name: view.name, githubLogin: row.added_by_login, initials: view.initials, avatar: view.avatar } : null,
    place: placeLabel(item, trackerContent),
  };
}

const ADDED_BY = sql.raw(`u."id" as added_by_id, u."name" as added_by_name, u."github_login" as added_by_login, u."image" as added_by_image`);

async function readAdminItem(db: Db, id: string): Promise<AdminContentItem | null> {
  const [row] = await run<AdminRow>(
    db,
    sql`select ${contentColumns("c")}, ${ADDED_BY} from "content_item" c left join "user" u on u."id" = c."created_by" where c."id" = ${id}`,
  );
  return row ? adminItem(row) : null;
}

const duplicatesOf = async (db: Db, url: string, exceptId: string | null) => findDuplicates(url, CODE_LINKS, await readLiveLinks(db), trackerContent, exceptId);

async function saved(db: Db, row: ContentRow | undefined, removedParams: string[]): Promise<ActionResult<SavedContent>> {
  if (!row) return fail({ code: "not-found", message: NOT_THERE });
  const item = await readAdminItem(db, row.id);
  if (!item) return fail({ code: "not-found", message: NOT_THERE });
  return ok({ item, duplicates: await duplicatesOf(db, item.url, item.id), removedParams });
}

/** Audit details for a content action: public fields only. */
const auditDetails = (alias: string, extra: SQL = sql``) =>
  sql`jsonb_build_object('itemId', ${sql.raw(alias)}."id", 'kind', ${sql.raw(alias)}."kind", 'title', ${sql.raw(alias)}."title"${extra})`;

// =====================================================================================
// Reads

export const CONTENT_STATUS_FILTERS = ["all", ...CONTENT_STATUSES] as const;
export type ContentStatusFilter = (typeof CONTENT_STATUS_FILTERS)[number];
export const CONTENT_KIND_FILTERS = ["all", ...CONTENT_KINDS] as const;
export type ContentKindFilter = (typeof CONTENT_KIND_FILTERS)[number];

export interface AdminContentFilters {
  status?: ContentStatusFilter;
  kind?: ContentKindFilter;
  /** Matches the title, the link or "by", anywhere, any case. */
  q?: string;
  offset?: number;
}

export interface AdminContentPage {
  rows: AdminContentItem[];
  /** Items matching the filters, on every page. */
  total: number;
  /** The offset for "Show 50 more", or null when there are no more. */
  nextOffset: number | null;
  /** Items per status, ignoring the filters (for the filter's counts). */
  counts: Record<ContentStatus, number>;
}

/** A LIKE pattern matching `text` anywhere, with the wildcard characters escaped. */
const containsPattern = (text: string) => `%${text.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
const isOffset = (value: unknown): value is number => Number.isInteger(value) && (value as number) >= 0 && (value as number) <= 1_000_000;

/** The Content tab's list: newest added first, 50 at a time, every status (drafts and hidden too). */
export async function listItemsForAdmin(filters: AdminContentFilters = {}): Promise<AdminContentPage> {
  await requirePermission("content.manage");
  const f = (typeof filters === "object" && filters !== null ? filters : {}) as Record<string, unknown>;
  const status = (CONTENT_STATUS_FILTERS as readonly unknown[]).includes(f.status) ? (f.status as ContentStatusFilter) : "all";
  const kind = (CONTENT_KIND_FILTERS as readonly unknown[]).includes(f.kind) ? (f.kind as ContentKindFilter) : "all";
  const search = typeof f.q === "string" ? f.q.trim().slice(0, 100) : "";
  const start = isOffset(f.offset) ? f.offset : 0;
  return withSafeErrors("Reading content items", async () => {
    const db = await getDb();
    const where = sql.join(
      [
        status === "all" ? sql`true` : sql`c."status" = ${status}`,
        kind === "all" ? sql`true` : sql`c."kind" = ${kind}`,
        search
          ? sql`(c."title" ilike ${containsPattern(search)} escape '\\' or c."url" ilike ${containsPattern(search)} escape '\\' or c."by_line" ilike ${containsPattern(search)} escape '\\')`
          : sql`true`,
      ],
      sql` and `,
    );
    const [rows, [count], perStatus] = await Promise.all([
      run<AdminRow>(
        db,
        sql`select ${contentColumns("c")}, ${ADDED_BY} from "content_item" c left join "user" u on u."id" = c."created_by"
          where ${where} order by c."created_at" desc, c."id" desc limit ${ADMIN_PAGE_SIZE + 1} offset ${start}`,
      ),
      run<{ n: number | string }>(db, sql`select count(*)::int as n from "content_item" c where ${where}`),
      run<{ status: ContentStatus; n: number | string }>(db, sql`select "status", count(*)::int as n from "content_item" group by "status"`),
    ]);
    const counts: Record<ContentStatus, number> = { draft: 0, published: 0, hidden: 0 };
    for (const r of perStatus) if (Object.hasOwn(counts, r.status)) counts[r.status] = Number(r.n);
    return {
      rows: rows.slice(0, ADMIN_PAGE_SIZE).map(adminItem),
      total: Number(count?.n ?? 0),
      nextOffset: rows.length > ADMIN_PAGE_SIZE ? start + ADMIN_PAGE_SIZE : null,
      counts,
    };
  });
}

/** One item for the edit form, any status, or null when there is no such item. */
export async function getItemForAdmin(id: unknown): Promise<AdminContentItem | null> {
  await requirePermission("content.manage");
  if (!isContentItemId(id)) return null;
  return withSafeErrors("Reading a content item", async () => readAdminItem(await getDb(), id));
}

export interface LinkCheck {
  /** The link as it would be saved (tracking parameters removed). */
  url: string;
  removedParams: string[];
  duplicates: DuplicateMatch[];
}

/**
 * The form's link check, before saving: the cleaned link and anything already in the app with it
 * (code content, or another item that isn't hidden; `exceptId` is the item being edited).
 */
export async function checkLink(url: unknown, exceptId: unknown = null): Promise<ActionResult<LinkCheck>> {
  await requirePermission("content.manage");
  const clean = cleanUrl(url);
  if (!clean.ok) return invalid(clean.message, "url");
  const except = isContentItemId(exceptId) ? exceptId : null;
  return ok({ url: clean.url, removedParams: clean.removed, duplicates: await duplicatesOf(await getDb(), clean.url, except) });
}

/**
 * Counts for the form's pickers: papers per week, and per roadmap task its resources, core
 * resources and the number the next published one gets (lib/content-items.ts pickerData).
 */
export async function getPickerData(): Promise<PickerData> {
  await requirePermission("content.manage");
  return withSafeErrors("Reading the content pickers", async () => {
    const rows = await run<{ kind: ContentItem["kind"]; task_id: string | null; week: string | null; status: ContentStatus; core: boolean }>(
      await getDb(),
      sql`select "kind", "task_id", to_char("week", 'YYYY-MM-DD') as week, "status", "core" from "content_item" where "status" <> 'hidden'`,
    );
    return pickerData(
      trackerContent,
      rows.map((r) => ({ kind: r.kind, taskId: r.task_id, week: r.week, status: r.status, core: r.core === true })),
    );
  });
}

// =====================================================================================
// Changes

/** Values of a draft for the SQL below, each cast so both drivers send the same types. */
const draftValues = (d: ContentDraft) => ({
  kind: sql`${d.kind}::text`,
  taskId: sql`${d.taskId}::text`,
  week: sql`${d.week}::date`,
  title: sql`${d.title}::text`,
  url: sql`${d.url}::text`,
  by: sql`${d.by}::text`,
  resourceType: sql`${d.resourceType}::text`,
  length: sql`${d.length}::text`,
  level: sql`${d.level}::text`,
  core: sql`${d.core}::boolean`,
  why: sql`${d.why}::text`,
});

/**
 * Adds an item as a draft. Its id is the next number for its kind (and task, for resources), taken
 * under the content lock. Audited as `content_added`. A duplicate link is reported, not refused.
 *
 * From a learner's suggestion (M6c "Use as draft"), with `suggestionId`: in the same statement, the
 * suggestion must still be waiting; it is then marked accepted, linked to the new item, with when
 * and by whom, and audited as `suggestion_accepted` (the suggestion's and the item's ids only).
 * When it is no longer waiting (declined, withdrawn or accepted meanwhile), nothing is inserted and
 * the answer is `not-waiting` (SUGGESTION_STALE_MESSAGE); no such suggestion: `not-found`. The admin may
 * have changed any field, the kind and the task included: the suggestion is only a starting point.
 */
export async function createItem(input: ContentDraftInput, suggestionId: unknown = null): Promise<ActionResult<SavedContent>> {
  const actor = await requirePermission("content.manage");
  const check = validateDraft(input, TASK_IDS);
  if (!check.ok) return invalid(check.message, check.field);
  const fromSuggestion = suggestionId !== null && suggestionId !== undefined;
  if (fromSuggestion && !isSuggestionId(suggestionId)) return fail({ code: "not-found", message: SUGGESTION_NOT_FOUND_MESSAGE });
  const sid = fromSuggestion ? (suggestionId as string) : null;
  const d = check.draft;
  const v = draftValues(d);
  const prefix = contentIdPrefix(d.kind, d.taskId);
  const db = await getDb();
  const [row] = await runLocked<ContentRow>(
    db,
    sql`
    with next as (
      select ${prefix}::text || (coalesce(max(substring("id" from ${contentIdNumberPattern(prefix)}::text)::int), 0) + 1)::text as id
      from "content_item" where "id" like ${`${prefix}%`}::text
    )${
      sid
        ? sql`, sug as (
      update "content_suggestion" set "status" = 'accepted', "content_item_id" = (select next.id from next), "decided_at" = now(), "decided_by" = ${actor.userId}::text
      where "id" = ${sid}::uuid and "status" = 'waiting'
      returning "id"
    )`
        : sql``
    }, ins as (
      insert into "content_item" ("id", "kind", "task_id", "week", "title", "url", "by_line", "resource_type", "length", "level", "core", "why", "status", "created_by")
      select next.id, ${v.kind}, ${v.taskId}, ${v.week}, ${v.title}, ${v.url}, ${v.by}, ${v.resourceType}, ${v.length}, ${v.level}, ${v.core}, ${v.why}, 'draft', ${actor.userId}::text
      from next${sid ? sql` where exists (select 1 from sug)` : sql``}
      returning ${contentColumns()}
    ), aud as (
      insert into "admin_audit" ("actor_user_id", "action", "target_user_id", "details")
      select ${actor.userId}, 'content_added', null, ${auditDetails("ins")} from ins
    )${
      sid
        ? sql`, accepted as (
      insert into "admin_audit" ("actor_user_id", "action", "target_user_id", "details")
      select ${actor.userId}, 'suggestion_accepted', null, jsonb_build_object('suggestionId', sug."id", 'itemId', ins."id") from sug cross join ins
    )`
        : sql``
    }
    select * from ins`,
    CONTENT_LOCK,
  );
  if (!row && sid) {
    // Nothing was inserted: the suggestion stopped waiting (or never existed). Which one, for the answer.
    const [exists] = await run<{ status: string }>(db, sql`select "status" from "content_suggestion" where "id" = ${sid}::uuid`);
    return exists ? fail({ code: "not-waiting", message: SUGGESTION_STALE_MESSAGE }) : fail({ code: "not-found", message: SUGGESTION_NOT_FOUND_MESSAGE });
  }
  return saved(db, row, check.removedParams);
}

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

/**
 * Edits a draft or a published item (hidden items are read-only: unhide first). The kind and the
 * task can't change (the id carries them): add a new item instead. A published item must keep
 * what publishing needs ("by", "why", and the length for resources). Saving with nothing changed
 * writes nothing. Audited as `content_updated` with the names of the fields that changed.
 *
 * Stale-tab guard: `loadedUpdatedAt` is the item's `updatedAt` (ISO) as the form loaded it, or as
 * the last successful save returned it. Omitted: the later save wins (only saves landing at the
 * same moment are caught). Given: not a real ISO date and time answers `invalid`; any difference
 * from the current row, at millisecond grain, answers `conflict` and writes nothing, also when
 * nothing changed, and also when another save lands between our read and our write.
 */
export async function updateItem(id: unknown, input: ContentDraftInput, loadedUpdatedAt?: unknown): Promise<ActionResult<SavedContent>> {
  const actor = await requirePermission("content.manage");
  if (!isContentItemId(id)) return invalid(NOT_THERE);
  const db = await getDb();
  const current = await readAdminItem(db, id);
  if (!current) return fail({ code: "not-found", message: NOT_THERE });
  if (current.status === "hidden") return fail({ code: "not-found", message: HIDDEN_READ_ONLY });
  // Stale-tab guard: before validation, so a stale tab hears about the conflict first. Both sides
  // are whole milliseconds (`updatedAt` is read truncated to them, see the UPDATE below).
  const staleGuard = loadedUpdatedAt !== undefined;
  if (staleGuard) {
    const loaded = parseLoadedAt(loadedUpdatedAt);
    if (loaded === null) return invalid(BAD_LOADED_AT);
    if (loaded !== Date.parse(current.updatedAt)) return fail({ code: "conflict", message: CONFLICT_MESSAGE });
  }
  if (!isRecord(input)) return invalid("Choose paper, book or learning resource.", "kind");
  if (input.kind !== current.kind) return invalid("The kind can't be changed. Add a new item instead, and hide this one.", "kind");
  if (current.kind === "resource" && input.taskId !== current.taskId) {
    return invalid("The roadmap task can't be changed. Add a new item instead, and hide this one.", "taskId");
  }
  const check = validateDraft(input, TASK_IDS);
  if (!check.ok) return invalid(check.message, check.field);
  const d = check.draft;
  if (current.status === "published") {
    const problem = publishProblem(d);
    if (problem) return invalid(problem.message, problem.field);
  }
  const changes = changedFields(itemDraft(current), d);
  if (changes.length === 0) {
    return ok({ item: current, duplicates: await duplicatesOf(db, current.url, current.id), removedParams: check.removedParams });
  }
  const v = draftValues(d);
  // Only the row as it was read: same status, and not saved by anyone since. Otherwise (a publish,
  // a hide or another admin's edit in between) nothing is written, so the publish-time rule and the
  // list of changed fields, both worked out from that read, can never apply to a different row.
  // `updatedAt` came back to the millisecond; Postgres keeps microseconds, so compare at that grain.
  const [row] = await run<ContentRow>(
    db,
    sql`
    with upd as (
      update "content_item" set "week" = ${v.week}, "title" = ${v.title}, "url" = ${v.url}, "by_line" = ${v.by}, "resource_type" = ${v.resourceType},
        "length" = ${v.length}, "level" = ${v.level}, "core" = ${v.core}, "why" = ${v.why}, "updated_at" = now()
      where "id" = ${id} and "kind" = ${v.kind} and "status" = ${current.status}
        and date_trunc('milliseconds', "updated_at") = ${current.updatedAt}::timestamptz
      returning ${contentColumns()}
    ), aud as (
      insert into "admin_audit" ("actor_user_id", "action", "target_user_id", "details")
      select ${actor.userId}, 'content_updated', null, ${auditDetails("upd", sql`, 'fields', ${JSON.stringify(changes)}::jsonb`)} from upd
    )
    select * from upd`,
  );
  if (!row) return staleGuard ? lostRace(db, id) : stateProblem(db, id, {});
  return saved(db, row, check.removedParams);
}

/**
 * A guarded edit (one that sent `loadedUpdatedAt`) whose UPDATE matched no row: someone saved or
 * published it between our read and our write. Gone or hidden in between keep their usual answers.
 */
async function lostRace(db: Db, id: string): Promise<ActionResult<never>> {
  const item = await readAdminItem(db, id);
  if (!item) return fail({ code: "not-found", message: NOT_THERE });
  if (item.status === "hidden") return fail({ code: "not-found", message: HIDDEN_READ_ONLY });
  return fail({ code: "conflict", message: CONFLICT_MESSAGE });
}

/** Why a status change found nothing to change: the item is gone, or already in that state. */
async function stateProblem(db: Db, id: string, already: Partial<Record<ContentStatus, string>>): Promise<ActionResult<never>> {
  const item = await readAdminItem(db, id);
  if (!item) return fail({ code: "not-found", message: NOT_THERE });
  return fail({ code: "not-found", message: already[item.status] ?? "That item changed meanwhile. Reload the page." });
}

/**
 * Publishes a draft: everyone sees it from now on. Publishing needs "by" and "why", and the length
 * for resources (answered as `invalid` on that field). The first publish sets `published_at`
 * (never reset) and writes the item's one notification ("New reading: …", "New resource for
 * {task}: …"); publishing again after hide and unhide reuses that notification (the unique index on
 * notification.content_item_id). Audited as `content_published` (with `notified`). `notified` in
 * the result says whether this publish wrote the notification. Only then is the browser push sent
 * to every subscribed device (after the response, with the same text and link; nothing with push
 * off), so re-publishing after unhide sends none.
 */
export async function publishItem(id: unknown): Promise<ActionResult<{ item: AdminContentItem; notified: boolean }>> {
  const actor = await requirePermission("content.manage");
  if (!isContentItemId(id)) return invalid(NOT_THERE);
  const db = await getDb();
  const current = await readAdminItem(db, id);
  if (!current) return fail({ code: "not-found", message: NOT_THERE });
  if (current.status === "published") return fail({ code: "not-found", message: "It's already published. Reload the page." });
  if (current.status === "hidden") return fail({ code: "not-found", message: "It's hidden. Unhide it first, then publish it." });
  const problem = publishProblem(current);
  if (problem) return invalid(problem.message, problem.field);
  const prefix = notificationPrefix(current.kind, current.taskId ? taskTitle(trackerContent, current.taskId) : null);
  const [row] = await run<ContentRow & { notified: number | string }>(
    db,
    sql`
    with before as (
      select "status" from "content_item" where "id" = ${id}
    ), upd as (
      update "content_item" set "status" = 'published', "published_at" = coalesce("published_at", now()), "updated_at" = now()
      where "id" = ${id} and "status" = 'draft'
        and "by_line" <> '' and "why" <> '' and ("kind" <> 'resource' or "length" <> '')
      returning ${contentColumns()}
    ), note as (
      insert into "notification" ("content_item_id", "title")
      select upd.id, left(${prefix}::text || upd.title, 500) from upd
      on conflict ("content_item_id") do nothing
      returning "id"
    ), aud as (
      insert into "admin_audit" ("actor_user_id", "action", "target_user_id", "details")
      select ${actor.userId}, 'content_published', null,
        ${auditDetails("upd", sql`, 'from', (select "status" from before), 'notified', exists (select 1 from note)`)} from upd
    )
    select upd.*, (select count(*)::int from note) as notified from upd`,
  );
  if (!row) return stateProblem(db, id, { published: "It's already published. Reload the page.", hidden: "It's hidden. Unhide it first, then publish it." });
  const notified = Number(row.notified) > 0;
  // M6b: the first publish (the one that wrote the notification) also goes to every subscribed
  // browser, after the response, with the in-app notice's text and link. Never throws.
  if (notified) schedulePushToAll({ title: PUSH_TITLE, body: `${prefix}${row.title}`, url: contentItemHref({ id: row.id, kind: row.kind }), tag: `item-${row.id}` });
  const item = await readAdminItem(db, row.id);
  if (!item) return fail({ code: "not-found", message: NOT_THERE });
  return ok({ item, notified });
}

/**
 * Hides a draft or a published item: it disappears from every page, list, count, export and
 * notification, but keeps its id, and saved progress on it stays in the database. Hidden items are
 * read-only, so `updatedAt` is when it was hidden (there is no separate column). Audited as
 * `content_hidden` (with the status it had).
 */
export async function hideItem(id: unknown): Promise<ActionResult<{ item: AdminContentItem }>> {
  const actor = await requirePermission("content.manage");
  if (!isContentItemId(id)) return invalid(NOT_THERE);
  const db = await getDb();
  const [row] = await run<ContentRow>(
    db,
    sql`
    with before as (
      select "status" from "content_item" where "id" = ${id}
    ), upd as (
      update "content_item" set "status" = 'hidden', "updated_at" = now()
      where "id" = ${id} and "status" in ('draft', 'published')
      returning ${contentColumns()}
    ), aud as (
      insert into "admin_audit" ("actor_user_id", "action", "target_user_id", "details")
      select ${actor.userId}, 'content_hidden', null, ${auditDetails("upd", sql`, 'from', (select "status" from before)`)} from upd
    )
    select * from upd`,
  );
  if (!row) return stateProblem(db, id, { hidden: "It's already hidden. Reload the page." });
  const item = await readAdminItem(db, row.id);
  return item ? ok({ item }) : fail({ code: "not-found", message: NOT_THERE });
}

/**
 * Unhides an item: always back to a draft, to check and publish again (design spec 11.11). Its
 * first-publish date and its notification are kept, so publishing again sends no new notice.
 * Audited as `content_unhidden`.
 */
export async function unhideItem(id: unknown): Promise<ActionResult<{ item: AdminContentItem }>> {
  const actor = await requirePermission("content.manage");
  if (!isContentItemId(id)) return invalid(NOT_THERE);
  const db = await getDb();
  const [row] = await run<ContentRow>(
    db,
    sql`
    with upd as (
      update "content_item" set "status" = 'draft', "updated_at" = now()
      where "id" = ${id} and "status" = 'hidden'
      returning ${contentColumns()}
    ), aud as (
      insert into "admin_audit" ("actor_user_id", "action", "target_user_id", "details")
      select ${actor.userId}, 'content_unhidden', null, ${auditDetails("upd", sql`, 'status', upd."status"`)} from upd
    )
    select * from upd`,
  );
  if (!row) return stateProblem(db, id, { draft: "It isn't hidden. Reload the page.", published: "It isn't hidden. Reload the page." });
  const item = await readAdminItem(db, row.id);
  return item ? ok({ item }) : fail({ code: "not-found", message: NOT_THERE });
}
