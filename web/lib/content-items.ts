// Admin-added content (M6a, docs/M6-DESIGN.md): the pure rules. No database, no clock, no session:
// ids, the link cleaner, field checks, the duplicate-link check, and mapping a `content_item` row to
// the shapes the pages already use for code content (Resource, Paper, Book). The database side is
// lib/content-db.ts (admin writes) and lib/content.ts (learner reads). Safe to import anywhere.
import type { Book, Course, Paper, Resource, TrackerContent } from "@/content/types";
import {
  CONTENT_ID_PATTERN,
  CONTENT_KINDS,
  CONTENT_LEVELS,
  CONTENT_LIMITS,
  CONTENT_RESOURCE_TYPES,
  type ContentKind,
  type ContentLevel,
  type ContentResourceType,
  type ContentStatus,
} from "./content-types";
import { formatDayMonth } from "./dates";
import { bookId, courseId, paperId, phaseTaskId, resourceId } from "./ids";

// =====================================================================================
// Ids

/** A roadmap task id, `l{phase}-{task}`. */
const TASK_ID = /^l([1-9][0-9]*)-([1-9][0-9]*)$/;

/**
 * The fixed start of a new item's id: `xp` (papers), `xb` (books) or `xr{phase}-{task}-` (resources
 * of task `l{phase}-{task}`). The number after it is one more than the highest already taken.
 */
export function contentIdPrefix(kind: ContentKind, taskId: string | null): string {
  if (kind === "paper") return "xp";
  if (kind === "book") return "xb";
  if (!taskId || !TASK_ID.test(taskId)) throw new Error("A resource needs a roadmap task id.");
  return `xr${taskId.slice(1)}-`;
}

/** What an admin-added id says: its kind, its task (resources) and its number. Null for anything else. */
export function parseContentId(id: string): { kind: ContentKind; taskId: string | null; n: number } | null {
  if (!CONTENT_ID_PATTERN.test(id)) return null;
  if (id.startsWith("xp")) return { kind: "paper", taskId: null, n: Number(id.slice(2)) };
  if (id.startsWith("xb")) return { kind: "book", taskId: null, n: Number(id.slice(2)) };
  const [phase, task, n] = id.slice(2).split("-").map(Number);
  return { kind: "resource", taskId: `l${phase}-${task}`, n };
}

/**
 * The next id for a new item, given every id already taken (hidden items included: an id is never
 * freed). The rule lib/content-db.ts applies in SQL under the content lock; kept here so it is
 * written down once and tested on its own.
 */
export function nextContentId(kind: ContentKind, taskId: string | null, taken: Iterable<string>): string {
  const prefix = contentIdPrefix(kind, taskId);
  let max = 0;
  for (const id of taken) {
    const parsed = parseContentId(id);
    if (parsed && parsed.kind === kind && parsed.taskId === (kind === "resource" ? taskId : null)) max = Math.max(max, parsed.n);
  }
  return `${prefix}${max + 1}`;
}

/** The regular expression (Postgres syntax) that reads the number from an id with this prefix. */
export const contentIdNumberPattern = (prefix: string) => `^${prefix}([0-9]+)$`;

// =====================================================================================
// Links

/** Query parameters removed from every link (M6-DESIGN): names starting `utm_`, and these. */
const TRACKING_PARAMS = new Set(["fbclid", "gclid", "ref"]);
const isTrackingParam = (name: string) => {
  const lower = name.toLowerCase();
  return lower.startsWith("utm_") || TRACKING_PARAMS.has(lower);
};

export const CONTENT_LINK_ERROR = "Use a link that starts with https://";

export type CleanedUrl = { ok: true; url: string; removed: string[] } | { ok: false; message: string };

/** A parameter's name as the browser would read it ("utm%5Fsource" is utm_source). */
function paramName(part: string): string {
  const raw = part.split("=", 1)[0].replaceAll("+", " ");
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}

/**
 * The link as it will be saved: trimmed, https only (no user name or password), with tracking
 * parameters removed. The other parameters keep their order and their exact spelling. `removed`
 * lists the names taken out, so the form can say so.
 */
export function cleanUrl(input: unknown): CleanedUrl {
  if (typeof input !== "string") return { ok: false, message: CONTENT_LINK_ERROR };
  const text = input.trim();
  if (text === "") return { ok: false, message: "Add the link." };
  if (text.length > CONTENT_LIMITS.url) return { ok: false, message: "Links can be up to 2,000 characters." };
  if (!/^https:\/\/\S+$/i.test(text)) return { ok: false, message: CONTENT_LINK_ERROR };
  let url: URL;
  try {
    url = new URL(text);
  } catch {
    return { ok: false, message: CONTENT_LINK_ERROR };
  }
  if (url.protocol !== "https:" || !url.hostname) return { ok: false, message: CONTENT_LINK_ERROR };
  if (url.username || url.password) return { ok: false, message: "Links can't include a user name or password." };
  const removed: string[] = [];
  if (url.search.length > 1) {
    const kept = url.search
      .slice(1)
      .split("&")
      .filter((part) => {
        if (part === "") return false;
        const name = paramName(part);
        if (!isTrackingParam(name)) return true;
        removed.push(name);
        return false;
      });
    url.search = kept.length > 0 ? `?${kept.join("&")}` : "";
  }
  const clean = url.toString();
  if (clean.length > CONTENT_LIMITS.url) return { ok: false, message: "Links can be up to 2,000 characters." };
  return { ok: true, url: clean, removed };
}

/**
 * What two links are compared on for the duplicate warning: host without "www.", path without a
 * trailing slash, and the query without tracking parameters, ignoring case in the host, the
 * scheme (http or https) and any #fragment. Null when it isn't a web address.
 */
export function linkKey(link: string): string | null {
  let url: URL;
  try {
    url = new URL(link.trim());
  } catch {
    return null;
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return null;
  const query = url.search
    .slice(1)
    .split("&")
    .filter((part) => part !== "" && !isTrackingParam(paramName(part)))
    .join("&");
  const host = url.hostname.toLowerCase().replace(/^www\./, "");
  const path = url.pathname.replace(/\/+$/, "");
  return `${host}${url.port ? `:${url.port}` : ""}${path}${query ? `?${query}` : ""}`;
}

// =====================================================================================
// Duplicate links

/** Something already in the app with the same link. */
export interface DuplicateMatch {
  /** "code": written in web/content; "item": another admin-added item that isn't hidden. */
  source: "code" | "item";
  id: string;
  title: string;
  /** Admin items only. */
  status?: ContentStatus;
}

export interface LinkedThing {
  id: string;
  title: string;
  url: string;
}

/** Every link in the code content: resources, papers, books and courses, with their ids. */
export function codeLinks(c: TrackerContent, courses: readonly Course[]): LinkedThing[] {
  const out: LinkedThing[] = [];
  for (const [taskId, group] of Object.entries(c.resources)) group.items.forEach((r, k) => out.push({ id: resourceId(taskId, k), title: r.title, url: r.url }));
  c.papers.forEach((p, i) => out.push({ id: paperId(i), title: p.title, url: p.url }));
  c.books.forEach((b, i) => out.push({ id: bookId(i), title: b.title, url: b.url }));
  courses.forEach((x, i) => out.push({ id: courseId(i), title: x.title, url: x.url }));
  return out;
}

/**
 * The code items and live admin items (drafts and published, never hidden) with the same link
 * (linkKey), leaving out `exceptId` (the item being edited). A warning only: saving still works.
 */
export function findDuplicates(
  url: string,
  code: readonly LinkedThing[],
  items: readonly (LinkedThing & { status: ContentStatus })[],
  exceptId: string | null = null,
): DuplicateMatch[] {
  const key = linkKey(url);
  if (!key) return [];
  const out: DuplicateMatch[] = [];
  for (const c of code) if (linkKey(c.url) === key) out.push({ source: "code", id: c.id, title: c.title });
  for (const item of items) {
    if (item.id === exceptId || item.status === "hidden") continue;
    if (linkKey(item.url) === key) out.push({ source: "item", id: item.id, title: item.title, status: item.status });
  }
  return out;
}

/** The form's warning: "This link is already in the app: “Title”." Null when there are none. */
export function duplicateWarning(matches: readonly DuplicateMatch[]): string | null {
  if (matches.length === 0) return null;
  const titles = matches.slice(0, 3).map((m) => `“${m.title}”`);
  const more = matches.length > 3 ? ` and ${matches.length - 3} more` : "";
  return `This link is already in the app: ${titles.join(", ")}${more}. You can still save it.`;
}

// =====================================================================================
// Roadmap tasks (resources belong to one)

export interface TaskOption {
  id: string;
  /** "Phase 1 · Python for AI, FastAPI, Pydantic and async programming" */
  label: string;
  title: string;
  phase: number;
}

/** Every roadmap task, in order, for the form's task picker and the task-exists rule. */
export const roadmapTasks = (c: TrackerContent): TaskOption[] =>
  c.phases.flatMap((p) => p.tasks.map(([title], j) => ({ id: phaseTaskId(p.n, j), label: `Phase ${p.n} · ${title}`, title, phase: p.n })));

/** A task's title, or null when the roadmap has no such task. */
export function taskTitle(c: TrackerContent, taskId: string): string | null {
  const m = TASK_ID.exec(taskId);
  if (!m) return null;
  const phase = c.phases.find((p) => p.n === Number(m[1]));
  return phase?.tasks[Number(m[2]) - 1]?.[0] ?? null;
}

// =====================================================================================
// Field checks

/** The form's fields, as `ActionError.field` names them. */
export type ContentField = "kind" | "taskId" | "week" | "title" | "url" | "by" | "resourceType" | "length" | "level" | "core" | "why";

/** What the add or edit form sends. Everything is checked on the server; types are only a guide. */
export interface ContentDraftInput {
  kind: ContentKind;
  /** Resources: the roadmap task, "l1-2". */
  taskId?: string | null;
  /** Papers: the reading week's Monday, "YYYY-MM-DD". */
  week?: string | null;
  title: string;
  url: string;
  by?: string;
  /** Resources only. */
  resourceType?: ContentResourceType | null;
  /** Resources only. */
  length?: string;
  /** Resources only. */
  level?: ContentLevel | null;
  core?: boolean;
  why?: string;
}

/** A checked draft, as it is stored. */
export interface ContentDraft {
  kind: ContentKind;
  taskId: string | null;
  week: string | null;
  title: string;
  url: string;
  by: string;
  resourceType: ContentResourceType | null;
  length: string;
  level: ContentLevel | null;
  core: boolean;
  why: string;
}

export type DraftCheck = { ok: true; draft: ContentDraft; removedParams: string[] } | { ok: false; field: ContentField; message: string };

/** One line of plain text: control characters removed, runs of spaces made one, trimmed. */
const oneLine = (value: string) => value.replace(/[\u0000-\u001f\u007f]+/g, " ").replace(/\s+/g, " ").trim();

const fail = (field: ContentField, message: string): DraftCheck => ({ ok: false, field, message });
const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const optionalText = (v: unknown) => (v === undefined || v === null ? "" : typeof v === "string" ? v : null);

/** True for a real calendar date "YYYY-MM-DD" that is a Monday. */
export function isMondayIso(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.toISOString().slice(0, 10) === value && date.getUTCDay() === 1 && y >= 2000 && y <= 2100;
}

/**
 * Checks and tidies a draft (M6-DESIGN "Validation on save"). `taskIds` are the roadmap's tasks.
 * Resources need a task, a type and a level; papers need a week (a Monday). Type, length and level
 * belong to resources only, so they are cleared for papers and books, as are task and week where
 * they don't belong. The link is cleaned (cleanUrl).
 */
export function validateDraft(input: unknown, taskIds: ReadonlySet<string>): DraftCheck {
  if (!isRecord(input)) return fail("kind", "Choose paper, book or learning resource.");
  const kind = input.kind;
  if (!(CONTENT_KINDS as readonly unknown[]).includes(kind)) return fail("kind", "Choose paper, book or learning resource.");
  const k = kind as ContentKind;

  let taskId: string | null = null;
  if (k === "resource") {
    if (typeof input.taskId !== "string" || !taskIds.has(input.taskId)) return fail("taskId", "Choose the roadmap task it belongs to.");
    taskId = input.taskId;
  }
  let week: string | null = null;
  if (k === "paper") {
    if (!isMondayIso(input.week)) return fail("week", "Choose the Monday of the reading week.");
    week = input.week;
  }

  if (typeof input.title !== "string") return fail("title", "Add a title.");
  const title = oneLine(input.title);
  if (title === "") return fail("title", "Add a title.");
  if (title.length > CONTENT_LIMITS.title) return fail("title", `Titles can be up to ${CONTENT_LIMITS.title} characters.`);

  const link = cleanUrl(input.url);
  if (!link.ok) return fail("url", link.message);

  const byRaw = optionalText(input.by);
  if (byRaw === null) return fail("by", "That can't be saved.");
  const by = oneLine(byRaw);
  if (by.length > CONTENT_LIMITS.by) return fail("by", `“By” can be up to ${CONTENT_LIMITS.by} characters.`);

  const whyRaw = optionalText(input.why);
  if (whyRaw === null) return fail("why", "That can't be saved.");
  const why = oneLine(whyRaw);
  if (why.length > CONTENT_LIMITS.why) return fail("why", `“Why it's worth it” can be up to ${CONTENT_LIMITS.why} characters.`);

  if (input.core !== undefined && typeof input.core !== "boolean") return fail("core", "Choose core or optional.");
  const core = input.core === true;

  let resourceType: ContentResourceType | null = null;
  let level: ContentLevel | null = null;
  let length = "";
  if (k === "resource") {
    if (!(CONTENT_RESOURCE_TYPES as readonly unknown[]).includes(input.resourceType)) return fail("resourceType", "Choose the type: video, article, docs, course or interactive.");
    resourceType = input.resourceType as ContentResourceType;
    if (!(CONTENT_LEVELS as readonly unknown[]).includes(input.level)) return fail("level", "Choose the level: beginner or intermediate.");
    level = input.level as ContentLevel;
    const lengthRaw = optionalText(input.length);
    if (lengthRaw === null) return fail("length", "That can't be saved.");
    length = oneLine(lengthRaw);
    if (length.length > CONTENT_LIMITS.length) return fail("length", `The length can be up to ${CONTENT_LIMITS.length} characters.`);
  }

  return { ok: true, draft: { kind: k, taskId, week, title, url: link.url, by, resourceType, length, level, core, why }, removedParams: link.removed };
}

/** The fields whose values differ between two drafts, in form order. */
export function changedFields(before: ContentDraft, after: ContentDraft): (keyof ContentDraft)[] {
  const order: (keyof ContentDraft)[] = ["week", "title", "url", "by", "resourceType", "length", "level", "core", "why"];
  return order.filter((f) => before[f] !== after[f]);
}

// =====================================================================================
// Rows and the shapes the pages use

/** An admin-added item, as the server reads it. Dates are ISO timestamps. */
export interface ContentItem extends ContentDraft {
  id: string;
  status: ContentStatus;
  /** The admin who added it (a user id), or null once that account is deleted. */
  createdBy: string | null;
  createdAt: string;
  updatedAt: string;
  /** The first publish; null for an item never published. */
  publishedAt: string | null;
}

/** A `content_item` row as the SQL in lib/content-db.ts and lib/content.ts selects it (CONTENT_COLUMNS). */
export interface ContentRow {
  id: string;
  kind: ContentKind;
  task_id: string | null;
  week: string | null;
  title: string;
  url: string;
  by_line: string;
  resource_type: ContentResourceType | null;
  length: string;
  level: ContentLevel | null;
  core: boolean;
  why: string;
  status: ContentStatus;
  created_by: string | null;
  created_ms: number | string;
  updated_ms: number | string;
  published_ms: number | string | null;
}

const isoFromMs = (ms: number | string | null) => (ms === null || ms === undefined ? null : new Date(Number(ms)).toISOString());

export function rowToItem(row: ContentRow): ContentItem {
  return {
    id: row.id,
    kind: row.kind,
    taskId: row.task_id,
    week: row.week,
    title: row.title,
    url: row.url,
    by: row.by_line,
    resourceType: row.resource_type,
    length: row.length,
    level: row.level,
    core: row.core === true,
    why: row.why,
    status: row.status,
    createdBy: row.created_by,
    createdAt: isoFromMs(row.created_ms) ?? "",
    updatedAt: isoFromMs(row.updated_ms) ?? "",
    publishedAt: isoFromMs(row.published_ms),
  };
}

/** The draft part of an item (what the form edits). */
export const itemDraft = (item: ContentItem): ContentDraft => ({
  kind: item.kind,
  taskId: item.taskId,
  week: item.week,
  title: item.title,
  url: item.url,
  by: item.by,
  resourceType: item.resourceType,
  length: item.length,
  level: item.level,
  core: item.core,
  why: item.why,
});

/** A published paper, as code papers are, with its id. */
export interface AddedPaper extends Paper {
  id: string;
}
/** A published book, as code books are, with its id. */
export interface AddedBook extends Book {
  id: string;
}
/** A published learning resource, as code resources are, with its id and task. */
export interface AddedResource extends Resource {
  id: string;
  taskId: string;
}

export const toPaper = (item: ContentItem): AddedPaper => ({ id: item.id, week: item.week ?? "", core: item.core, title: item.title, url: item.url, by: item.by, why: item.why });
export const toBook = (item: ContentItem): AddedBook => ({ id: item.id, core: item.core, title: item.title, by: item.by, url: item.url, why: item.why });
export const toResource = (item: ContentItem): AddedResource => ({
  id: item.id,
  taskId: item.taskId ?? "",
  title: item.title,
  url: item.url,
  by: item.by,
  type: item.resourceType ?? "article",
  length: item.length,
  level: item.level ?? "beginner",
  why: item.why,
  ...(item.core ? { core: true } : {}),
});

/**
 * Published admin items, grouped as the pages need them. Every list is in the order the pages show
 * it, after the code items: papers by week, then by first publish; books and each task's resources
 * by first publish. `ids` holds every published id (saving, Insights, exports).
 */
export interface PublishedContent {
  papers: AddedPaper[];
  books: AddedBook[];
  /** By roadmap task id ("l1-2"). */
  resources: Record<string, AddedResource[]>;
  ids: string[];
}

export const EMPTY_PUBLISHED: PublishedContent = Object.freeze({ papers: [], books: [], resources: {}, ids: [] }) as PublishedContent;

const byPublish = (a: ContentItem, b: ContentItem) => (a.publishedAt ?? "").localeCompare(b.publishedAt ?? "") || a.id.localeCompare(b.id, "en", { numeric: true });

/** Groups items for the pages. Anything not published is left out, whatever the caller passed. */
export function groupPublished(items: readonly ContentItem[]): PublishedContent {
  const live = items.filter((i) => i.status === "published").sort(byPublish);
  const resources: Record<string, AddedResource[]> = {};
  for (const item of live) {
    if (item.kind !== "resource" || !item.taskId) continue;
    (resources[item.taskId] ??= []).push(toResource(item));
  }
  return {
    papers: live
      .filter((i) => i.kind === "paper")
      .sort((a, b) => (a.week ?? "").localeCompare(b.week ?? "") || byPublish(a, b))
      .map(toPaper),
    books: live.filter((i) => i.kind === "book").map(toBook),
    resources,
    ids: live.map((i) => i.id),
  };
}

/** Published ids of resources (Insights' "resources") and of papers and books ("reading"). */
export const addedResourceIds = (added: PublishedContent) => Object.values(added.resources).flatMap((list) => list.map((r) => r.id));
export const addedReadingIds = (added: PublishedContent) => [...added.papers.map((p) => p.id), ...added.books.map((b) => b.id)];

// =====================================================================================
// Notifications and places

/** The notice publishing creates (M6-DESIGN): "New reading: {title}" or "New resource for {task}: {title}". */
export function notificationPrefix(kind: ContentKind, taskName: string | null): string {
  return kind === "resource" ? `New resource for ${taskName ?? "a roadmap task"}: ` : "New reading: ";
}

/** Where an item shows, for links from the notifications list: its row on Reading or the roadmap. */
export const contentItemHref = (item: { id: string; kind: ContentKind }) => (item.kind === "resource" ? `/roadmap#item-${item.id}` : `/reading#item-${item.id}`);

export const CONTENT_KIND_LABELS: Record<ContentKind, string> = { paper: "Paper", book: "Book", resource: "Learning resource" };
export const CONTENT_STATUS_LABELS: Record<ContentStatus, string> = { draft: "Draft", published: "Published", hidden: "Hidden" };

/** Where an item belongs, for the admin list: "Reading · Week of 7 Dec", "Reading · Books", "Phase 1 · {task}". */
export function placeLabel(item: Pick<ContentItem, "kind" | "taskId" | "week">, c: TrackerContent): string {
  if (item.kind === "paper") return item.week ? `Reading · Week of ${formatDayMonth(item.week)}` : "Reading";
  if (item.kind === "book") return "Reading · Books";
  const m = item.taskId ? TASK_ID.exec(item.taskId) : null;
  const title = item.taskId ? taskTitle(c, item.taskId) : null;
  return m && title ? `Phase ${m[1]} · ${title}` : "Roadmap";
}
