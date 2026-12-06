"use server";
// Learner suggestions (M6c, docs/M6-DESIGN.md "M6c: learner suggestions"). Every action takes the
// user from the server session first (requireUser; waitlisted and suspended users are refused as
// signed out), validates its input, and touches only that user's own rows (lib/suggestions-db.ts).
// Declining is for content.manage holders (lib/suggestions-admin.ts checks it first). Accepting is
// saving a draft from a suggestion: createContentItem(input, suggestionId) in app/actions/content.ts.
// Results are typed (lib/action-result.ts).
//
//   const result = await suggestContent({ kind: "book", title, url, by, why });
//   if (!result.ok && result.error.code === "duplicate") showFieldError("url", result.error.message);
//   else if (!result.ok && result.error.code === "limit") showNotice(result.error.message);
import { revalidatePath } from "next/cache";
import { COURSES } from "@/content/courses";
import { trackerContent } from "@/content/tracker-data";
import { getDb } from "@/db/client";
import { type ActionResult, fail, invalid, ok } from "@/lib/action-result";
import { touchActivity } from "@/lib/activity";
import { readLiveLinks } from "@/lib/content";
import { type DuplicateMatch, codeLinks, findDuplicates, linkKey, roadmapTasks } from "@/lib/content-items";
import { requireUser } from "@/lib/session";
import {
  type AdminSuggestion,
  type AdminSuggestionList,
  type MySuggestion,
  type SuggestionInput,
  SUGGESTION_ALREADY_WAITING_MESSAGE,
  SUGGESTION_DAILY_LIMIT_MESSAGE,
  SUGGESTION_LIMIT_MESSAGE,
  SUGGESTION_NOT_FOUND_MESSAGE,
  SUGGESTION_WITHDRAW_NOT_WAITING_MESSAGE,
  duplicateMessage,
  isSuggestionId,
  validateSuggestion,
} from "@/lib/suggestions";
import { declineWaitingSuggestion, getSuggestionsForAdmin } from "@/lib/suggestions-admin";
import { insertSuggestion, readMyWaitingUrls, withdrawMySuggestion } from "@/lib/suggestions-db";
import { guarded } from "./guard";

const TASK_IDS: ReadonlySet<string> = new Set(roadmapTasks(trackerContent).map((t) => t.id));
const CODE_LINKS = codeLinks(trackerContent, COURSES);

/** The /suggest page (the learner's list) and the admin pages (the waiting count on the Content tab). */
function refresh() {
  revalidatePath("/suggest");
  revalidatePath("/admin", "layout");
}

/** The match to name: something learners can see (code content, a published item) before a draft (named by no title or place). */
const firstShown = (found: DuplicateMatch[]) => found.find((m) => m.source === "code" || m.status === "published") ?? found[0];

/**
 * Sends a suggestion (any active user, admins too). Answers:
 * - `ok({ suggestion, removedParams })`: saved as waiting; `removedParams` names tracking parameters taken out of the link.
 * - `invalid` with `field` ("kind" | "taskId" | "title" | "url" | "by" | "why"): a field broke a rule.
 * - `duplicate` (field "url"): the link is already in the app: code content or a published item
 *   ("This is already in the app: “{title}”, on Reading, week of 30 Nov."), an admin's draft ("An
 *   admin is already adding this link.", never the draft's title or place), or the person already
 *   has a waiting suggestion with it.
 * - `limit`: the person already has 5 waiting, or has sent 20 in the last 24 hours.
 * No audit row: it is the person's own action.
 */
export async function suggestContent(input: SuggestionInput): Promise<ActionResult<{ suggestion: MySuggestion; removedParams: string[] }>> {
  return guarded("Sending a suggestion", async () => {
    const me = await requireUser({ onSignedOut: "throw" });
    const check = validateSuggestion(input, TASK_IDS);
    if (!check.ok) return invalid(check.message, check.field);
    const s = check.suggestion;
    const db = await getDb();
    const [live, waitingUrls] = await Promise.all([readLiveLinks(db), readMyWaitingUrls(me.userId, db)]);
    const found = findDuplicates(s.url, CODE_LINKS, live, trackerContent);
    if (found.length > 0) return fail({ code: "duplicate", field: "url", message: duplicateMessage(firstShown(found)) });
    // The same link spelled another way ("www.", a trailing slash) counts as the same; the insert
    // below also refuses the exact link under the person's lock, for two sends at the same moment.
    const key = linkKey(s.url);
    if (key && waitingUrls.some((u) => linkKey(u) === key)) return fail({ code: "duplicate", field: "url", message: SUGGESTION_ALREADY_WAITING_MESSAGE });
    const saved = await insertSuggestion(me.userId, db, s);
    if (!saved.ok) {
      if (saved.reason === "limit") return fail({ code: "limit", message: SUGGESTION_LIMIT_MESSAGE });
      if (saved.reason === "daily") return fail({ code: "limit", message: SUGGESTION_DAILY_LIMIT_MESSAGE });
      return fail({ code: "duplicate", field: "url", message: SUGGESTION_ALREADY_WAITING_MESSAGE });
    }
    await touchActivity(db, me.userId);
    refresh();
    return ok({ suggestion: saved.suggestion, removedParams: check.removedParams });
  });
}

/**
 * Withdraws one of the person's own waiting suggestions; returns it as now saved (status
 * "withdrawn"). Their own but already decided (or withdrawn): `not-waiting`. Someone else's, or not
 * there: `not-found` (the two look the same). No audit row: it is their own action.
 */
export async function withdrawSuggestion(id: string): Promise<ActionResult<{ suggestion: MySuggestion }>> {
  return guarded("Withdrawing a suggestion", async () => {
    const me = await requireUser({ onSignedOut: "throw" });
    if (!isSuggestionId(id)) return fail({ code: "not-found", message: SUGGESTION_NOT_FOUND_MESSAGE });
    const result = await withdrawMySuggestion(me.userId, await getDb(), id);
    if (!result.ok) {
      return result.reason === "not-waiting"
        ? fail({ code: "not-waiting", message: SUGGESTION_WITHDRAW_NOT_WAITING_MESSAGE })
        : fail({ code: "not-found", message: SUGGESTION_NOT_FOUND_MESSAGE });
    }
    refresh();
    return ok({ suggestion: result.suggestion });
  });
}

/**
 * content.manage. "Decline": marks a waiting suggestion as not added; it can't be undone. Audited
 * as `suggestion_declined` (the suggestion's id only). Already decided or withdrawn: `not-waiting`;
 * no such suggestion: `not-found`.
 */
export async function declineSuggestion(id: string): Promise<ActionResult<{ suggestion: AdminSuggestion }>> {
  return guarded("Declining a suggestion", async () => {
    const result = await declineWaitingSuggestion(id);
    if (result.ok) refresh();
    return result;
  });
}

/** content.manage. "Show 50 more" under Decided: the queue again, with decided ones from `offset`. */
export async function loadSuggestionsForAdmin(offset: number): Promise<ActionResult<AdminSuggestionList>> {
  return guarded("Reading suggestions", async () => ok(await getSuggestionsForAdmin({ offset })));
}
