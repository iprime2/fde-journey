"use server";
// The weekly plan (M12, docs/M12-DESIGN.md; design spec 15.18). Every action takes the user from the
// server session first (requireUser: signed-out, waitlisted and suspended users are refused as
// signed out, which is the read-only mode's refusal too), validates its input, and touches only
// that user's own rows (lib/plan-db.ts). Another person's entry answers exactly like a missing one
// (not-found). Messages are lib/plan.ts PLAN_MESSAGES; results are typed (lib/action-result.ts). No
// audit rows: these are the person's own records, and admins never see them. Every write that
// changes something records activity ("last active", M12-DESIGN 9). The actions work whether or not
// the Plan section is shown (a hidden section keeps working, with the banner), as the log's do.
//
// Weeks: entries can be added, edited and removed in the current week and up to 4 weeks ahead
// (`past`, `too-far` otherwise); ticks work in every week. An item entry is ticked with the item's
// own tick (toggleDone in app/actions/progress.ts: one tick everywhere); only tasks are ticked here.
// A task tick counts as an active day on Insights, never as a completion.
//
//   const r = await addPlanEntry({ week: "2026-12-14", itemId: "l2-3", day: 3 });
//   if (!r.ok && r.error.code === "limit") showLimit(r.error.message);
//
//   const saved = await updatePlanEntry(entry.id, { day: null, note: "After the class" }, entry.updatedAt);
//   if (saved.ok) setLoadedUpdatedAt(saved.value.entry.updatedAt);
import { revalidatePath } from "next/cache";
import { type Db, getDb } from "@/db/client";
import { type ActionResult, fail, invalid, ok } from "@/lib/action-result";
import { touchActivity } from "@/lib/activity";
import { addDays, dateIn } from "@/lib/dates";
import { parseLoadedAt } from "@/lib/log";
import { itemContext } from "@/lib/my-plan";
import {
  type EntryEditInput,
  type ItemContext,
  type NewEntryInput,
  PLAN_MESSAGES,
  type PlanEntryView,
  carryOverCandidates,
  checkCarryChoice,
  checkPlanWeek,
  entryKind,
  entryView,
  isPlanId,
  planWeekOf,
  selectCarryOver,
  validateEntryEdit,
  validateNewEntry,
  weekProblem,
} from "@/lib/plan";
import {
  deletePlanEntry,
  insertPlanEntry,
  moveEntries,
  readPlanEntry,
  readPlanRange,
  setCarryOverDismissed,
  setPlanTaskDone,
  updatePlanEntry as saveEntryEdit,
} from "@/lib/plan-db";
import { requireUser } from "@/lib/session";
import { userSettingsFor } from "@/lib/settings";
import { guarded } from "./guard";

/** /plan, Home's Today card, and the item pages whose ticks the plan shows: the whole layout. */
function refresh() {
  revalidatePath("/plan");
  revalidatePath("/", "layout");
}

const NOT_FOUND = () => fail({ code: "not-found", message: PLAN_MESSAGES.notFound });
const LIMIT = () => fail({ code: "limit", limit: "planWeek", message: PLAN_MESSAGES.limit });

/** No item lookups: a task's view needs none. */
const NO_ITEMS: ItemContext = { visible: new Map(), existing: new Map(), progress: new Map() };

/** The signed-in person, the database, their settings, and today and this week in their time zone (M5c). */
async function context() {
  const me = await requireUser({ onSignedOut: "throw" });
  const db = await getDb();
  const settings = await userSettingsFor(db, me.userId, me.isSuperAdmin);
  const today = dateIn(Date.now(), settings.timeZone);
  return { me, db, settings, today, currentWeek: planWeekOf(today) };
}

/** The refusal for a week that can't be planned or changed: before this one (`past`), or more than 4 ahead (`too-far`). */
function weekRefusal(week: string, currentWeek: string, adding: boolean): ActionResult<never> | null {
  const problem = weekProblem(week, currentWeek);
  if (problem === "past") return fail({ code: "past", message: adding ? PLAN_MESSAGES.pastAdd : PLAN_MESSAGES.pastEdit });
  if (problem === "too-far") return fail({ code: "too-far", message: PLAN_MESSAGES.tooFar });
  return null;
}

/** Activity and fresh pages after a write that changed something. */
async function afterWrite<T>(db: Db, userId: string, result: ActionResult<T>, changed = true): Promise<ActionResult<T>> {
  if (result.ok && changed) {
    await touchActivity(db, userId);
    refresh();
  }
  return result;
}

/**
 * Plans something ("Plan something"): an item the person can see (`itemId`) or a task (`text`, one
 * line of 1 to 120 characters), in a week from this one to 4 ahead (`week`, its Monday or any date
 * of it), with an optional day (1 = Monday to 7 = Sunday; null or "" for "Any day this week") and
 * note. Answers:
 * - `ok({ entry })`: saved. For an item, `entry.done` is the item's own done state.
 * - `invalid` with `field` ("week", "itemId", "text", "day", "note").
 * - `past` / `too-far`: the week can't be planned.
 * - `unavailable`: not an item the person can see now (hidden, its section off, or unknown).
 * - `done` (with `doneAt`): the item is already done ("Chunking strategies was already done on 4 Dec.").
 * - `duplicate` (field "itemId"): the item is already planned that week (perhaps from another tab).
 * - `limit` ("planWeek"): the week already holds 15 entries.
 */
export async function addPlanEntry(input: NewEntryInput): Promise<ActionResult<{ entry: PlanEntryView }>> {
  return guarded("Planning something", async () => {
    const { me, db, settings, today, currentWeek } = await context();
    const check = validateNewEntry(input);
    if (!check.ok) return invalid(check.message, check.field);
    const draft = check.value;
    const refused = weekRefusal(draft.week, currentWeek, true);
    if (refused) return refused;
    let ctx = NO_ITEMS;
    if (draft.itemId !== null) {
      ctx = await itemContext(db, me.userId, settings);
      const item = ctx.visible.get(draft.itemId);
      if (!item) return fail({ code: "unavailable", message: PLAN_MESSAGES.unavailable });
      const record = ctx.progress.get(draft.itemId);
      if (record?.done) {
        const doneAt = record.doneAt ?? null;
        const doneMs = doneAt === null ? NaN : Date.parse(doneAt);
        const doneOn = Number.isNaN(doneMs) ? null : dateIn(doneMs, settings.timeZone);
        return fail({ code: "done", message: PLAN_MESSAGES.alreadyDone(item.title, doneOn, today), doneAt });
      }
    }
    const saved = await insertPlanEntry(me.userId, db, draft);
    if (!saved.ok) {
      if (saved.reason === "limit") return LIMIT();
      const title = ctx.visible.get(draft.itemId ?? "")?.title ?? "That item";
      return fail({ code: "duplicate", field: "itemId", message: PLAN_MESSAGES.alreadyPlanned(title) });
    }
    return afterWrite(db, me.userId, ok({ entry: entryView(saved.entry, ctx) }));
  });
}

/**
 * Edits an entry (the Edit Dialog): its day (null for "Any day this week"), its note (empty clears
 * it) and, for a task, its text. Only the fields sent change. `loadedUpdatedAt` is the entry's
 * `updatedAt` as the page loaded it, or as the last save returned it (stale-tab guard). Answers:
 * - `ok({ entry, changed })`: saved (or nothing had changed, and nothing was written).
 * - `conflict`: it changed since (another tab or device); nothing was written.
 * - `past`: the entry's week has passed (only ticks work there).
 * - `invalid` with `field` ("text", "day", "note"), or without one when `loadedUpdatedAt` isn't an
 *   ISO date and time.
 * - `not-found`: not one of the person's entries.
 */
export async function updatePlanEntry(id: string, input: EntryEditInput, loadedUpdatedAt: string): Promise<ActionResult<{ entry: PlanEntryView; changed: boolean }>> {
  return guarded("Saving a plan entry", async () => {
    const { me, db, settings, currentWeek } = await context();
    if (!isPlanId(id)) return NOT_FOUND();
    const loadedMs = parseLoadedAt(loadedUpdatedAt);
    if (loadedMs === null) return invalid(PLAN_MESSAGES.badLoadedAt);
    const current = await readPlanEntry(me.userId, db, id);
    if (!current) return NOT_FOUND();
    const refused = weekRefusal(current.week, currentWeek, false);
    if (refused) return refused;
    const check = validateEntryEdit(input, entryKind(current));
    if (!check.ok) return invalid(check.message, check.field);
    const saved = await saveEntryEdit(me.userId, db, current, check.value, loadedMs);
    if (!saved.ok) return saved.reason === "conflict" ? fail({ code: "conflict", message: PLAN_MESSAGES.conflict }) : NOT_FOUND();
    const ctx = saved.entry.itemId === null ? NO_ITEMS : await itemContext(db, me.userId, settings);
    return afterWrite(db, me.userId, ok({ entry: entryView(saved.entry, ctx), changed: saved.changed }), saved.changed);
  });
}

/**
 * Removes an entry from its week, for good. Removing an item entry never unticks the item. Answers
 * `ok({ removed: true })`, `past` (the week has passed), or `not-found` (not the person's, or
 * already removed).
 */
export async function removePlanEntry(id: string): Promise<ActionResult<{ removed: true }>> {
  return guarded("Removing a plan entry", async () => {
    const { me, db, currentWeek } = await context();
    if (!isPlanId(id)) return NOT_FOUND();
    const current = await readPlanEntry(me.userId, db, id);
    if (!current) return NOT_FOUND();
    const refused = weekRefusal(current.week, currentWeek, false);
    if (refused) return refused;
    if (!(await deletePlanEntry(me.userId, db, id))) return NOT_FOUND();
    return afterWrite(db, me.userId, ok({ removed: true as const }));
  });
}

/**
 * Ticks (`done` true) or unticks a task, in any week (past weeks included, so a forgotten tick can
 * be recorded). Counts as an active day on Insights, never as a completion. Ticking it the same way
 * again changes nothing (`changed: false`). Answers `ok({ entry, changed })`; `invalid` for an item
 * entry (field "itemId": tick the item with toggleDone), an entry moved to a later week, or a
 * `done` that isn't true or false; `not-found` when it isn't the person's.
 */
export async function togglePlanTask(id: string, done: boolean): Promise<ActionResult<{ entry: PlanEntryView; changed: boolean }>> {
  return guarded("Ticking a planned task", async () => {
    const { me, db } = await context();
    if (!isPlanId(id)) return NOT_FOUND();
    if (typeof done !== "boolean") return invalid(PLAN_MESSAGES.bad, "done");
    const current = await readPlanEntry(me.userId, db, id);
    if (!current) return NOT_FOUND();
    if (current.itemId !== null) return invalid(PLAN_MESSAGES.itemTick, "itemId");
    if (current.movedToWeek !== null) return invalid(PLAN_MESSAGES.moved(current.movedToWeek));
    const saved = await setPlanTaskDone(me.userId, db, id, done);
    if (!saved.ok) return NOT_FOUND();
    return afterWrite(db, me.userId, ok({ entry: entryView(saved.entry, NO_ITEMS), changed: saved.changed }), saved.changed);
  });
}

/**
 * The carry-over banner's "Move them" (`"all"`) and "Choose…" (the ticked entries' ids), for the
 * week the banner was shown on (`week`, the page's week, which must still be this week in the
 * person's zone): last week's unfinished entries become new entries in this week (day cleared,
 * note kept), and the old ones read "Moved to the week of …". Skips entries done or moved since,
 * items now done, hidden or already planned this week, and whatever doesn't fit in this week's 15.
 * A move also answers this week's banner (lead's decision, 2026-12-10: it doesn't come back for the
 * entries left behind), in the same transaction as the move: both are saved, or neither. The
 * owner's settings row is made first (every section on), as the settings actions do.
 * Answers:
 * - `ok({ week, moved, skipped, overLimit })`: `moved` are the new entries; `skipped` counts the
 *   chosen ids that couldn't move (done, moved or planned since); `overLimit` those left for lack
 *   of room.
 * - `limit` ("planWeek"): this week is full, so nothing moved (the banner stays).
 * - `invalid` (field "week") when the week has changed since the page loaded (past the person's
 *   Monday midnight): nothing moves, and the new week's banner isn't answered.
 * - `invalid` (field "ids") for a malformed choice.
 */
export async function moveCarryOver(week: string, choice: string[] | "all"): Promise<ActionResult<{ week: string; moved: PlanEntryView[]; skipped: number; overLimit: number }>> {
  return guarded("Moving last week's entries", async () => {
    const { me, db, settings, currentWeek } = await context();
    const shown = checkPlanWeek(week);
    if (!shown.ok) return invalid(shown.message, shown.field);
    if (shown.value !== currentWeek) return invalid(PLAN_MESSAGES.carryWeek, "week");
    const check = checkCarryChoice(choice);
    if (!check.ok) return invalid(check.message, check.field);
    const lastWeek = addDays(currentWeek, -7);
    const [rows, ctx] = await Promise.all([readPlanRange(me.userId, db, lastWeek, currentWeek), itemContext(db, me.userId, settings)]);
    const thisWeek = rows.filter((r) => r.week === currentWeek);
    const candidates = carryOverCandidates(
      rows.filter((r) => r.week === lastWeek),
      thisWeek,
      ctx,
    );
    const { move, skipped, overLimit } = selectCarryOver(candidates, check.value, thisWeek.length);
    if (move.length === 0 && overLimit > 0) return LIMIT();
    const moved = await moveEntries(
      me.userId,
      db,
      lastWeek,
      currentWeek,
      move.map((m) => m.id),
      { isOwner: me.isSuperAdmin },
    );
    // Anything picked that the statement itself skipped (ticked or planned between the read and the move) counts as skipped.
    return afterWrite(db, me.userId, ok({ week: currentWeek, moved: moved.map((r) => entryView(r, ctx)), skipped: skipped + (move.length - moved.length), overLimit }));
  });
}

/**
 * The carry-over banner's "Not now": hides it for this week (`week`, the week the page shows, which
 * must be this week). Nothing moves. The owner's settings row is made first, in the same
 * transaction. Answers `ok({ week })`, or `invalid` (field "week") when the week has changed since
 * the page loaded.
 */
export async function answerCarryOver(week: string): Promise<ActionResult<{ week: string }>> {
  return guarded("Hiding the carry-over", async () => {
    const { me, db, currentWeek } = await context();
    const check = checkPlanWeek(week);
    if (!check.ok) return invalid(check.message, check.field);
    if (check.value !== currentWeek) return invalid(PLAN_MESSAGES.carryWeek, "week");
    await setCarryOverDismissed(me.userId, db, currentWeek, { isOwner: me.isSuperAdmin });
    return afterWrite(db, me.userId, ok({ week: currentWeek }));
  });
}
