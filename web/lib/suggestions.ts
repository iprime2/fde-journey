// Learner suggestions (M6c, docs/M6-DESIGN.md "M6c: learner suggestions"): the pure rules. No
// database, no clock, no session: the field checks, the messages the actions answer with, the
// status labels and the shapes the pages get. The database side is lib/suggestions-db.ts (a
// learner's own rows) and lib/suggestions-admin.ts (the admin queue). Safe to import anywhere,
// client components included.
import type { AdminPerson } from "./admin-db";
import { type DuplicateMatch, cleanUrl, oneLine } from "./content-items";
import { CONTENT_KINDS, CONTENT_LIMITS, type ContentKind, type ContentStatus, SUGGESTION_STATUSES, SUGGESTIONS_WAITING_MAX, type SuggestionStatus } from "./content-types";

export { SUGGESTION_STATUSES, SUGGESTIONS_WAITING_MAX, type SuggestionStatus };

/**
 * At most this many suggestions sent in any 24 hours, whatever became of them: withdrawn ones are
 * kept, so without it sending and withdrawing in a loop would grow the table without end.
 */
export const SUGGESTIONS_DAILY_MAX = 20;

// =====================================================================================
// Field checks

/** The form's fields, as `ActionError.field` names them. */
export type SuggestionField = "kind" | "taskId" | "title" | "url" | "by" | "why";

/** What the Suggest form sends. Everything is checked on the server; types are only a guide. */
export interface SuggestionInput {
  kind: ContentKind;
  /** Learning resources only: the roadmap task, "l1-2". Ignored for papers and books. */
  taskId?: string | null;
  title: string;
  url: string;
  /** Optional: author and year, or publisher. */
  by?: string;
  why: string;
}

/** A checked suggestion, as it is stored. */
export interface SuggestionDraft {
  kind: ContentKind;
  taskId: string | null;
  title: string;
  /** Cleaned: https only, tracking parameters removed. */
  url: string;
  by: string;
  why: string;
}

export type SuggestionCheck = { ok: true; suggestion: SuggestionDraft; removedParams: string[] } | { ok: false; field: SuggestionField; message: string };

/** The field messages (design spec 11.14.2, "Field messages"). The length ones say how long the text is. */
export const SUGGESTION_MESSAGES = {
  kind: "Choose paper, book or learning resource.",
  taskId: "Choose the roadmap task it helps with.",
  title: "Add a title.",
  titleLength: (n: number) => `Titles can be up to ${CONTENT_LIMITS.title} characters. This has ${n}.`,
  byLength: (n: number) => `“By” can be up to ${CONTENT_LIMITS.by} characters. This has ${n}.`,
  why: "Add a sentence on why it's worth it.",
  whyLength: (n: number) => `“Why it's worth it” can be up to ${CONTENT_LIMITS.why} characters. This has ${n}.`,
  bad: "That can't be sent.",
} as const;

const fail = (field: SuggestionField, message: string): SuggestionCheck => ({ ok: false, field, message });
const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

/**
 * Checks and tidies a learner's suggestion (M6c "Checks on the server", the same rules as M6a for
 * these fields): kind; a roadmap task in `taskIds` for learning resources (cleared for papers and
 * books); title 1 to 200 characters; an https link, cleaned (cleanUrl); "by" up to 120 (optional);
 * "why" 1 to 600 (required). Text is made one line, as on the admin form. Fields are checked in
 * form order, and the first problem is returned.
 */
export function validateSuggestion(input: unknown, taskIds: ReadonlySet<string>): SuggestionCheck {
  if (!isRecord(input)) return fail("kind", SUGGESTION_MESSAGES.kind);
  if (!(CONTENT_KINDS as readonly unknown[]).includes(input.kind)) return fail("kind", SUGGESTION_MESSAGES.kind);
  const kind = input.kind as ContentKind;

  let taskId: string | null = null;
  if (kind === "resource") {
    if (typeof input.taskId !== "string" || !taskIds.has(input.taskId)) return fail("taskId", SUGGESTION_MESSAGES.taskId);
    taskId = input.taskId;
  }

  if (typeof input.title !== "string") return fail("title", SUGGESTION_MESSAGES.title);
  const title = oneLine(input.title);
  if (title === "") return fail("title", SUGGESTION_MESSAGES.title);
  if (title.length > CONTENT_LIMITS.title) return fail("title", SUGGESTION_MESSAGES.titleLength(title.length));

  const link = cleanUrl(input.url);
  if (!link.ok) return fail("url", link.message);

  const byRaw = input.by === undefined || input.by === null ? "" : input.by;
  if (typeof byRaw !== "string") return fail("by", SUGGESTION_MESSAGES.bad);
  const by = oneLine(byRaw);
  if (by.length > CONTENT_LIMITS.by) return fail("by", SUGGESTION_MESSAGES.byLength(by.length));

  if (input.why !== undefined && input.why !== null && typeof input.why !== "string") return fail("why", SUGGESTION_MESSAGES.bad);
  const why = oneLine(typeof input.why === "string" ? input.why : "");
  if (why === "") return fail("why", SUGGESTION_MESSAGES.why);
  if (why.length > CONTENT_LIMITS.why) return fail("why", SUGGESTION_MESSAGES.whyLength(why.length));

  return { ok: true, suggestion: { kind, taskId, title, url: link.url, by, why }, removedParams: link.removed };
}

/** A suggestion's id: a uuid, as Postgres writes it (any case). */
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const isSuggestionId = (value: unknown): value is string => typeof value === "string" && UUID.test(value);

// =====================================================================================
// Messages the actions answer with (design spec 11.14.2, 11.14.4, 11.14.5)

/** `limit`: a sixth waiting suggestion. */
export const SUGGESTION_LIMIT_MESSAGE = `You have ${SUGGESTIONS_WAITING_MAX} suggestions waiting, the most at one time. Withdraw one below, or wait until an admin looks at them.`;
/** `limit`: a 21st suggestion sent within 24 hours (SUGGESTIONS_DAILY_MAX). */
export const SUGGESTION_DAILY_LIMIT_MESSAGE = `You've sent ${SUGGESTIONS_DAILY_MAX} suggestions in the last day, the most for now. Try again tomorrow.`;
/** `duplicate`: the same person is already waiting on a suggestion with this link. */
export const SUGGESTION_ALREADY_WAITING_MESSAGE = "You've already suggested this link, and it's still waiting.";
/** `duplicate`: an admin has the link in a draft. Never the draft's title or place: drafts are admin-only. */
export const SUGGESTION_DRAFT_DUPLICATE_MESSAGE = "An admin is already adding this link.";
/** `not-found` for withdraw, decline and saving from a suggestion: no such suggestion (or, for withdraw, not the caller's). */
export const SUGGESTION_NOT_FOUND_MESSAGE = "That suggestion isn't there any more. Reload the page.";
/** `not-waiting` for withdraw: an admin decided it a moment ago (or it was already withdrawn). */
export const SUGGESTION_WITHDRAW_NOT_WAITING_MESSAGE = "An admin already looked at it, so it can't be withdrawn.";
/** `not-waiting` for decline: another admin acted, or the learner withdrew it. */
export const SUGGESTION_DECLINE_NOT_WAITING_MESSAGE = "That suggestion isn't waiting any more, so nothing changed.";
/** `not-waiting` when saving a draft from a suggestion that stopped waiting meanwhile. Nothing is saved. */
export const SUGGESTION_STALE_MESSAGE =
  "Nothing was saved: this suggestion isn't waiting any more. Another admin may have used it, or the learner withdrew it. Check Suggestions before adding it.";

/**
 * `duplicate`: where the link already is, for the learner: "This is already in the app: “{title}”,
 * on Reading, week of 30 Nov." (code content and published items are public). A draft gets
 * SUGGESTION_DRAFT_DUPLICATE_MESSAGE, with no title or place.
 */
export function duplicateMessage(match: DuplicateMatch): string {
  if (match.source === "item" && match.status !== "published") return SUGGESTION_DRAFT_DUPLICATE_MESSAGE;
  const where = match.location;
  const place = where.week
    ? `on Reading, ${where.label.charAt(0).toLowerCase()}${where.label.slice(1)}`
    : where.label === "Books"
      ? "on Reading, in Books"
      : where.taskId
        ? `under “${where.taskTitle ?? where.label}” on the Roadmap`
        : where.label === "Courses & badges"
          ? "on Courses & badges"
          : null;
  return place ? `This is already in the app: “${match.title}”, ${place}.` : `This is already in the app: “${match.title}”.`;
}

// =====================================================================================
// Labels

/** The learner's list (M6c): "Not added" for declined. */
export const SUGGESTION_STATUS_LABELS: Record<SuggestionStatus, string> = { waiting: "Waiting", accepted: "Accepted", declined: "Not added", withdrawn: "Withdrawn" };

// =====================================================================================
// What the pages get. Dates are ISO timestamps.

/** One of the signed-in person's own suggestions ("Your suggestions" on /suggest). */
export interface MySuggestion {
  id: string;
  kind: ContentKind;
  /** Learning resources: the roadmap task ("l1-2"); null for papers and books. */
  taskId: string | null;
  /** The task's title, for "Learning resource for “{task title}”"; null for papers and books. */
  taskTitle: string | null;
  title: string;
  url: string;
  by: string;
  why: string;
  status: SuggestionStatus;
  createdAt: string;
  /** When an admin accepted or declined it; null while waiting and when withdrawn. */
  decidedAt: string | null;
  /**
   * Accepted: the item made from it, with its status now and, once published, where it shows
   * (`href`, "/reading#item-xp3", and `place`; both null while a draft or hidden, so an unpublished
   * item's id, kind or task never reaches the learner). Null otherwise. Never who decided.
   */
  item: { status: ContentStatus; href: string | null; place: "Reading" | "the Roadmap" | null } | null;
}

/** A suggestion in the admin queue (/admin/content/suggestions, content.manage). */
export interface AdminSuggestion {
  id: string;
  kind: ContentKind;
  taskId: string | null;
  /** Learning resources: "Phase 1 · {task}"; null for papers and books. */
  taskLabel: string | null;
  title: string;
  url: string;
  by: string;
  why: string;
  status: Exclude<SuggestionStatus, "withdrawn">;
  /** Who suggested it: name and GitHub username, as on the Users tab. Never an email address. */
  suggestedBy: AdminPerson;
  createdAt: string;
  decidedAt: string | null;
  /** The admin who decided; null while waiting, or once that account is deleted. */
  decidedBy: AdminPerson | null;
  /** Accepted: the item made from it, for a link to its edit page. */
  item: { id: string; status: ContentStatus } | null;
}

export interface AdminSuggestionList {
  /** Waiting, oldest first (at most SUGGESTIONS_ADMIN_WAITING_LIMIT: in practice all of them). */
  waiting: AdminSuggestion[];
  /** Every waiting suggestion, also beyond the ones listed. */
  waitingTotal: number;
  /** Accepted and declined, newest decision first, a page of SUGGESTIONS_ADMIN_DECIDED_LIMIT (50) from the offset asked for. Withdrawn ones aren't shown to admins. */
  decided: AdminSuggestion[];
  /** The offset for "Show 50 more" of `decided`, or null when there are no more. */
  nextOffset: number | null;
}

/** How many waiting and decided suggestions the admin queue lists. */
export const SUGGESTIONS_ADMIN_WAITING_LIMIT = 500;
export const SUGGESTIONS_ADMIN_DECIDED_LIMIT = 50;
/** How many of their own suggestions a person's list shows, newest first. */
export const MY_SUGGESTIONS_LIMIT = 100;

/** "Use as draft": what the add form is prefilled with (/admin/content/new?suggestion={id}). Only for a waiting suggestion. */
export interface SuggestionForDraft {
  id: string;
  kind: ContentKind;
  taskId: string | null;
  title: string;
  url: string;
  by: string;
  why: string;
  suggestedBy: AdminPerson;
  createdAt: string;
}

/** A suggestion in Download my data: the person's own words and what happened, never which admin decided. */
export interface SuggestionExport {
  kind: ContentKind;
  taskId: string | null;
  title: string;
  url: string;
  by: string;
  why: string;
  status: SuggestionStatus;
  createdAt: string;
  decidedAt: string | null;
}
