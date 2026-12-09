"use server";
// The learning log (M10, docs/M10-DESIGN.md; design spec 13). Every action takes the user from the
// server session first (requireUser: signed-out, waitlisted and suspended users are refused as
// signed out, which is the read-only mode's refusal too), validates its input, and touches only
// that user's own rows (lib/log-db.ts). Another person's topic or weak area answers exactly like a
// missing one (not-found). Messages are lib/log.ts LOG_MESSAGES; results are typed
// (lib/action-result.ts). No audit rows: these are the person's own records, and admins never see
// them. Every write records activity ("last active"); a revision also counts as an active day on
// Insights, never as a completion. The actions work whether or not the Log section is shown (a
// hidden section keeps working, with the banner); only POST /api/log refuses while it is off.
//
//   const r = await createTopic({ name: "Chunking strategies" });
//   if (!r.ok && r.error.code === "duplicate" && r.error.field === "name") offerOpen(r.error.topic.id);
//
//   const saved = await recordRevision(topic.id, { result: "good", score: 2, outOf: 3 }, topic.updatedAt);
//   if (saved.ok && !saved.value.stale) setLoadedUpdatedAt(saved.value.topic.updatedAt);
import { revalidatePath } from "next/cache";
import { RedirectType, redirect } from "next/navigation";
import { type Db, getDb } from "@/db/client";
import type { SectionChoices } from "@/lib/access-types";
import { type ActionResult, fail, invalid, ok } from "@/lib/action-result";
import { touchActivity } from "@/lib/activity";
import { dateIn } from "@/lib/dates";
import {
  LOG_MESSAGES,
  type LogTopicRow,
  type NewTopicInput,
  type RevisionInput,
  type TopicEditInput,
  type WeakAreaRow,
  checkFocus,
  checkItemId,
  checkWeakAreaText,
  isLogId,
  parseLoadedAt,
  validateNewTopic,
  validateRevision,
  validateTopicEdit,
} from "@/lib/log";
import { deleteTopic as removeTopic, planAndCommit, setCurrentFocus as saveFocus } from "@/lib/log-db";
import type { DraftRefusal, PlanTopic } from "@/lib/log-plan";
import { visibleItems } from "@/lib/my-log";
import { requireUser } from "@/lib/session";
import { userSettingsFor } from "@/lib/settings";
import { ensureOwnerSettings } from "@/lib/settings-db";
import { guarded } from "./guard";

/** Every page: the log, each topic's page, Home's "Revision due" card and the menu's due count (in the layout). */
function refresh() {
  revalidatePath("/", "layout");
}

const NOT_FOUND = () => fail({ code: "not-found", message: LOG_MESSAGES.notFound });
const WEAK_NOT_FOUND = () => fail({ code: "not-found", message: LOG_MESSAGES.weakNotFound });

/** The signed-in person, the database, their sections and today in their time zone (M5c). */
async function context() {
  const me = await requireUser({ onSignedOut: "throw" });
  const db = await getDb();
  const settings = await userSettingsFor(db, me.userId, me.isSuperAdmin);
  return { me, db, sections: settings.sections, today: dateIn(Date.now(), settings.timeZone) };
}

/** Whether `itemId` is an item the person can see now (only asked when a link is set or changed). */
async function isVisibleItem(db: Db, sections: SectionChoices, itemId: string | null): Promise<boolean> {
  if (itemId === null) return true;
  return (await visibleItems(db, sections)).some((i) => i.id === itemId);
}

/** A refusal from the draft (lib/log-plan.ts) as the action's answer. `weakContext` picks the 50-weak-areas wording. */
function refusal(r: DraftRefusal, topic: Pick<PlanTopic, "name"> | null, weakContext: "add" | "missed" | "reopen" = "add"): ActionResult<never> {
  switch (r.code) {
    case "duplicate":
      return fail({ code: "duplicate", field: "name", message: LOG_MESSAGES.duplicate(r.topic.name), topic: r.topic });
    case "learned":
      return fail({ code: "learned", message: LOG_MESSAGES.learned(topic?.name ?? "This topic") });
    case "not-found":
      return NOT_FOUND();
    case "limit":
      if (r.limit === "topics") return fail({ code: "limit", limit: "topics", message: LOG_MESSAGES.topicsLimit });
      if (r.limit === "revisions") return fail({ code: "limit", limit: "revisions", message: LOG_MESSAGES.revisionsLimit });
      return fail({
        code: "limit",
        limit: "weakAreas",
        message: weakContext === "missed" ? LOG_MESSAGES.weakLimitMissed : weakContext === "reopen" ? LOG_MESSAGES.weakLimitReopen : LOG_MESSAGES.weakLimit,
      });
  }
}

/**
 * `duplicate` when the database's unique index refuses a name the draft let through: Postgres's
 * lower() and JavaScript's toLowerCase() fold a few letters differently (a final Greek sigma), and
 * the index has the last word.
 */
const nameTaken = (saved: { id: string; name: string }): ActionResult<never> => refusal({ code: "duplicate", topic: saved }, null);

/** Activity and fresh pages after a write that changed something. */
async function afterWrite<T>(db: Db, userId: string, result: ActionResult<T>, changed = true): Promise<ActionResult<T>> {
  if (result.ok && changed) {
    await touchActivity(db, userId);
    refresh();
  }
  return result;
}

/**
 * Adds a topic ("Add topic": name, first learned, linked item; confidence and notes may be sent
 * too). Stage 0, due 3 days after first learned. Answers:
 * - `ok({ topic })`: saved, with its first revision date (`topic.nextRevision`).
 * - `invalid` with `field` ("name", "firstLearned", "itemId", "confidence", "notes").
 * - `duplicate` (field "name"): the person has a topic with that name, ignoring letter case,
 *   learned ones included; `topic` is the saved one, for "Open it".
 * - `limit` ("topics"): the person already has 500 topics.
 */
export async function createTopic(input: NewTopicInput): Promise<ActionResult<{ topic: LogTopicRow }>> {
  return guarded("Adding a learning topic", async () => {
    const { me, db, sections, today } = await context();
    const check = validateNewTopic(input, today);
    if (!check.ok) return invalid(check.message, check.field);
    if (!(await isVisibleItem(db, sections, check.value.itemId))) return invalid(LOG_MESSAGES.item, "itemId");
    const result = await planAndCommit<ActionResult<{ topic: LogTopicRow }>>(me.userId, db, "app", (draft) => {
      const added = draft.addTopic(check.value, "app");
      if (!added.ok) return { done: refusal(added.refusal, null) };
      return { draft, finish: () => ok({ topic: draft.topicRow(added.value) }), onNameTaken: nameTaken };
    });
    return afterWrite(db, me.userId, result);
  });
}

/**
 * Saves the topic page's form (/log/{id}): name, linked item, first learned, next revision ("Move
 * to …", today or later when it changes; ignored for a Learned topic), confidence and notes. The
 * form sends every field. `loadedUpdatedAt` is the topic's `updatedAt` as the page loaded it, or as
 * the last save, revision or Revise again returned it (stale-tab guard). The linked item is checked
 * against the items the person can see only when it changes, so a topic whose item was hidden
 * since can still be edited. Answers:
 * - `ok({ topic, changed })`: saved (or nothing had changed, and nothing was written).
 * - `conflict`: it changed since (another tab, device or a Claude session); nothing was written.
 * - `invalid` with `field`, or without one when `loadedUpdatedAt` isn't an ISO date and time.
 * - `duplicate` (field "name"), as createTopic.
 * - `not-found`: not one of the person's topics (deleted, or someone else's).
 */
export async function updateTopic(id: string, input: TopicEditInput, loadedUpdatedAt: string): Promise<ActionResult<{ topic: LogTopicRow; changed: boolean }>> {
  return guarded("Saving a learning topic", async () => {
    const { me, db, sections, today } = await context();
    if (!isLogId(id)) return NOT_FOUND();
    const loadedMs = parseLoadedAt(loadedUpdatedAt);
    if (loadedMs === null) return invalid(LOG_MESSAGES.badLoadedAt);
    const item = checkItemId(input && typeof input === "object" ? (input as { itemId?: unknown }).itemId : undefined);
    const itemVisible = item.ok ? await isVisibleItem(db, sections, item.value) : false;
    const result = await planAndCommit<ActionResult<{ topic: LogTopicRow; changed: boolean }>>(me.userId, db, "app", (draft) => {
      const topic = draft.topicById(id);
      if (!topic) return { done: NOT_FOUND() };
      if (topic.updatedMs !== loadedMs) return { done: fail({ code: "conflict", message: LOG_MESSAGES.conflict }) };
      const check = validateTopicEdit(input, today, { nextRevision: topic.nextRevision, earliestRevision: topic.earliestRevision });
      if (!check.ok) return { done: invalid(check.message, check.field) };
      const v = check.value;
      if (v.itemId !== topic.itemId && !itemVisible) return { done: invalid(LOG_MESSAGES.item, "itemId") };
      const nextRevision = topic.nextRevision === null ? null : v.nextRevision;
      const same =
        v.name === topic.name && v.itemId === topic.itemId && v.firstLearned === topic.firstLearned && nextRevision === topic.nextRevision && v.confidence === topic.confidence && v.notes === topic.notes;
      if (same) return { done: ok({ topic: draft.topicRow(topic), changed: false }) };
      const saved = draft.updateTopic(topic, { name: v.name, itemId: v.itemId, firstLearned: v.firstLearned, nextRevision, confidence: v.confidence, notes: v.notes });
      if (!saved.ok) return { done: refusal(saved.refusal, topic) };
      return { draft, finish: () => ok({ topic: draft.topicRow(topic), changed: true }), onNameTaken: nameTaken };
    });
    return afterWrite(db, me.userId, result, result.ok && result.value.changed);
  });
}

/**
 * Records a revision (the Record revision Dialog): result, date (today when left out; never in the
 * future nor before first learned), optional score and one-line note. It moves the schedule by the
 * rules (M10-DESIGN 4); one dated before the topic's latest revision only joins the history
 * (`moved: false`). With Missed, `weakArea` (text) also opens a weak area tied to the topic, dated
 * like the revision, in the same save: both are saved or neither. It saves whatever the page's
 * copy (no stale-tab refusal); `stale` is true when `loadedUpdatedAt` (optional) is older than the
 * topic was, so the page takes `topic.updatedAt` only when it is false. Answers:
 * - `ok({ topic, stale, moved, weakArea })`; `topic.nextRevision` null means it is now Learned.
 * - `invalid` with `field` ("result", "date", "score", "outOf", "note", "weakArea").
 * - `learned`: the topic is Learned (finished in another tab); nothing was saved.
 * - `limit` ("revisions": the topic has 50; "weakAreas": 50 are open, and nothing was saved).
 * - `not-found`.
 */
export async function recordRevision(
  id: string,
  input: RevisionInput,
  loadedUpdatedAt?: string | null,
): Promise<ActionResult<{ topic: LogTopicRow; stale: boolean; moved: boolean; weakArea: WeakAreaRow | null }>> {
  return guarded("Recording a revision", async () => {
    const { me, db, today } = await context();
    if (!isLogId(id)) return NOT_FOUND();
    const pageMs = loadedUpdatedAt === undefined || loadedUpdatedAt === null ? null : parseLoadedAt(loadedUpdatedAt);
    if (loadedUpdatedAt !== undefined && loadedUpdatedAt !== null && pageMs === null) return invalid(LOG_MESSAGES.badLoadedAt);
    const result = await planAndCommit<ActionResult<{ topic: LogTopicRow; stale: boolean; moved: boolean; weakArea: WeakAreaRow | null }>>(me.userId, db, "app", (draft) => {
      const topic = draft.topicById(id);
      if (!topic) return { done: NOT_FOUND() };
      if (topic.nextRevision === null) return { done: refusal({ code: "learned" }, topic) };
      const check = validateRevision(input, today, topic.firstLearned);
      if (!check.ok) return { done: invalid(check.message, check.field) };
      const previousMs = topic.updatedMs;
      const recorded = draft.recordRevision(topic, check.value, "app");
      if (!recorded.ok) return { done: refusal(recorded.refusal, topic, "missed") };
      let weak = null;
      if (check.value.weakArea !== null) {
        const added = draft.addWeak({ text: check.value.weakArea, topicId: topic.id, openedOn: check.value.date }, "app");
        if (!added.ok) return { done: refusal(added.refusal, topic, "missed") };
        weak = added.value;
      }
      return {
        draft,
        finish: () =>
          ok({ topic: draft.topicRow(topic), stale: pageMs !== null && pageMs !== previousMs, moved: recorded.value.moved, weakArea: weak ? draft.weakRow(weak) : null }),
      };
    });
    return afterWrite(db, me.userId, result);
  });
}

/**
 * "Revise again" on a Learned topic: back to the 3-day stage, due today + 3 (the history stays).
 * A topic that isn't Learned (already brought back elsewhere) is left as it is (`changed: false`).
 * `stale` as for recordRevision. Answers `not-found` for a topic that isn't the person's.
 */
export async function reviseAgain(id: string, loadedUpdatedAt?: string | null): Promise<ActionResult<{ topic: LogTopicRow; stale: boolean; changed: boolean }>> {
  return guarded("Bringing a topic back for revision", async () => {
    const { me, db, today } = await context();
    if (!isLogId(id)) return NOT_FOUND();
    const pageMs = loadedUpdatedAt === undefined || loadedUpdatedAt === null ? null : parseLoadedAt(loadedUpdatedAt);
    if (loadedUpdatedAt !== undefined && loadedUpdatedAt !== null && pageMs === null) return invalid(LOG_MESSAGES.badLoadedAt);
    const result = await planAndCommit<ActionResult<{ topic: LogTopicRow; stale: boolean; changed: boolean }>>(me.userId, db, "app", (draft) => {
      const topic = draft.topicById(id);
      if (!topic) return { done: NOT_FOUND() };
      const previousMs = topic.updatedMs;
      const stale = pageMs !== null && pageMs !== previousMs;
      if (!draft.reviseAgain(topic, today)) return { done: ok({ topic: draft.topicRow(topic), stale, changed: false }) };
      return { draft, finish: () => ok({ topic: draft.topicRow(topic), stale, changed: true }) };
    });
    return afterWrite(db, me.userId, result, result.ok && result.value.changed);
  });
}

/**
 * Deletes a topic and its revisions for good (the page asks first; there is no undo); weak areas
 * tied to it stay, without the link. Then redirects to /log, replacing the deleted page in the
 * history so Back doesn't return to it. `not-found` when it isn't one of the person's topics.
 *
 *   try { await deleteTopic(topic.id) } catch (e) { unstable_rethrow(e) } // the redirect reaches the client as an error
 */
export async function deleteTopic(id: string): Promise<ActionResult<never>> {
  const result = await guarded("Deleting a learning topic", async (): Promise<ActionResult<true>> => {
    const me = await requireUser({ onSignedOut: "throw" });
    if (!isLogId(id)) return NOT_FOUND();
    const db = await getDb();
    if (!(await removeTopic(me.userId, db, id))) return NOT_FOUND();
    await touchActivity(db, me.userId);
    refresh();
    return ok(true);
  });
  if (!result.ok) return result;
  redirect("/log", RedirectType.replace);
}

/**
 * Opens a weak area ("Add weak area"): one line of 1 to 200 characters, optionally tied to one of
 * the person's topics (`topicId`), opened today. Answers `invalid` (field "weakArea"; "topicId"
 * when the topic isn't the person's or is gone), or `limit` ("weakAreas") with 50 open.
 */
export async function addWeakArea(input: { text: string; topicId?: string | null }): Promise<ActionResult<{ weakArea: WeakAreaRow }>> {
  return guarded("Adding a weak area", async () => {
    const { me, db, today } = await context();
    const raw = input && typeof input === "object" ? input : ({} as { text?: unknown; topicId?: unknown });
    const text = checkWeakAreaText(raw.text);
    if (!text.ok) return invalid(text.message, text.field);
    const topicId = raw.topicId === undefined || raw.topicId === null || raw.topicId === "" ? null : raw.topicId;
    if (topicId !== null && !isLogId(topicId)) return invalid(LOG_MESSAGES.notFound, "topicId");
    const result = await planAndCommit<ActionResult<{ weakArea: WeakAreaRow }>>(me.userId, db, "app", (draft) => {
      const added = draft.addWeak({ text: text.value, topicId, openedOn: today }, "app");
      if (!added.ok) return { done: added.refusal.code === "not-found" ? invalid(LOG_MESSAGES.notFound, "topicId") : refusal(added.refusal, null, "add") };
      return { draft, finish: () => ok({ weakArea: draft.weakRow(added.value) }) };
    });
    return afterWrite(db, me.userId, result);
  });
}

/** Resolves or reopens one of the person's weak areas. */
async function setWeakResolved(id: string, resolve: boolean): Promise<ActionResult<{ weakArea: WeakAreaRow; changed: boolean }>> {
  const { me, db, today } = await context();
  if (!isLogId(id)) return WEAK_NOT_FOUND();
  const result = await planAndCommit<ActionResult<{ weakArea: WeakAreaRow; changed: boolean }>>(me.userId, db, "app", (draft) => {
    const weak = draft.weakById(id);
    if (!weak) return { done: WEAK_NOT_FOUND() };
    // Never before it was opened (a date in a zone the person has since left can be "tomorrow").
    const on = resolve ? (weak.openedOn > today ? weak.openedOn : today) : null;
    const changed = draft.setWeakResolved(weak, on);
    if (!changed.ok) return { done: refusal(changed.refusal, null, "reopen") };
    if (!changed.value) return { done: ok({ weakArea: draft.weakRow(weak), changed: false }) };
    return { draft, finish: () => ok({ weakArea: draft.weakRow(weak), changed: true }) };
  });
  return afterWrite(db, me.userId, result, result.ok && result.value.changed);
}

/**
 * Resolves an open weak area (one tap): it moves to "Resolved (N)" with today's date. Already
 * resolved: `changed: false`. `not-found` when it isn't the person's.
 */
export async function resolveWeakArea(id: string): Promise<ActionResult<{ weakArea: WeakAreaRow; changed: boolean }>> {
  return guarded("Resolving a weak area", () => setWeakResolved(id, true));
}

/** Reopens a resolved weak area. `limit` ("weakAreas") with 50 already open; already open: `changed: false`. */
export async function reopenWeakArea(id: string): Promise<ActionResult<{ weakArea: WeakAreaRow; changed: boolean }>> {
  return guarded("Reopening a weak area", () => setWeakResolved(id, false));
}

/**
 * Sets the current focus (one line, up to 200 characters); empty clears it. Not guarded by
 * `updatedAt`: the last save wins, as for a switch. Answers `invalid` (field "focus"). Returns the
 * focus as now saved.
 */
export async function setCurrentFocus(focus: string | null): Promise<ActionResult<{ currentFocus: string | null }>> {
  return guarded("Saving the current focus", async () => {
    const me = await requireUser({ onSignedOut: "throw" });
    const check = checkFocus(focus);
    if (!check.ok) return invalid(check.message, check.field);
    const db = await getDb();
    // As for the section switches: the owner's row starts with every section on (and Scaler
    // unlocked), not the new-user defaults, so make it before a first focus creates the row.
    if (me.isSuperAdmin) await ensureOwnerSettings(me.userId, db);
    const currentFocus = await saveFocus(me.userId, db, check.value);
    await touchActivity(db, me.userId);
    refresh();
    return ok({ currentFocus });
  });
}
