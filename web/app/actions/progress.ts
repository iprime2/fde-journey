"use server";
// Saving progress. Every action takes the signed-in user from the server session first
// (requireUser), then validates its input, then writes that user's row and its event in one
// statement (lib/progress-db.ts) and refreshes the pages. Results are typed (lib/save-result.ts); raw
// database errors never reach the browser.
//
// Call from a client component, for example inside startTransition:
//   const result = await toggleDone("l1-1", true);
//   if (!result.ok && result.error.code === "signed-out") showSignedOutBanner();
//
// Stars and In progress (M9, design spec 12.13): toggleStar and toggleStarted have the same checks
// and results, but write no progress_event row (they are not activity on Insights) and leave
// `updatedAt` alone. Ticking done clears In progress in the same write (setDone).
import { revalidatePath } from "next/cache";
import { type Db, getDb } from "@/db/client";
import { touchActivity } from "@/lib/activity";
import { isPublishedItem } from "@/lib/content";
import { isContentItemId } from "@/lib/content-types";
import { JOURNAL_ID } from "@/lib/ids";
import type { ProgressEntry } from "@/lib/progress";
import { setDone, setLink, setNote, setStarred, setStarted } from "@/lib/progress-db";
import { SCALER_LOCKED_MESSAGE, isScalerItemId } from "@/lib/sections";
import { sectionSettingsFor } from "@/lib/settings";
import { describeError } from "@/lib/safe-log";
import { FAILED_ERROR, SIGNED_OUT_ERROR, type SaveError, type SaveResult } from "@/lib/save-result";
import { SignedOutError, requireUser } from "@/lib/session";
import { CANT_SAVE, type Parsed, STARTED_DONE_MESSAGE, doneSchema, flagSchema, linkSchema, noteIdSchema, noteSchema, parseField, tickableIdSchema } from "@/lib/validation";

async function save<T>(
  parse: () => Parsed<T>,
  itemIdOf: (input: T) => string,
  /** The saved record, or an `invalid` refusal when the write found the item in a state it can't change (nothing was written). */
  write: (userId: string, db: Db, input: T) => Promise<ProgressEntry | Extract<SaveError, { code: "invalid" }>>,
): Promise<SaveResult> {
  try {
    // The user comes from the session only, never from the action's arguments.
    // Waitlisted users are refused here too (WaitlistedError is a SignedOutError).
    const { userId, isSuperAdmin } = await requireUser({ onSignedOut: "throw" });
    const input = parse();
    if (!input.ok) return { ok: false, error: input.error };
    const db = await getDb();
    const itemId = itemIdOf(input.value);
    // Admin-added items (M6a) save only while published: drafts, hidden and unknown ids are refused.
    // Code ids were checked in memory by the parse above and never reach this lookup.
    if (isContentItemId(itemId) && !(await isPublishedItem(db, itemId))) {
      return { ok: false, error: { code: "invalid", field: "itemId", message: CANT_SAVE } };
    }
    // Scaler items save only once the section is unlocked (the access code; always for the owner).
    // The page itself is not found while locked, so only a crafted request gets this answer.
    if (isScalerItemId(itemId) && !(await sectionSettingsFor(db, userId, isSuperAdmin)).scalerUnlocked) {
      return { ok: false, error: { code: "invalid", field: "itemId", message: SCALER_LOCKED_MESSAGE } };
    }
    const record = await write(userId, db, input.value);
    if ("code" in record) {
      // Refused because the item changed elsewhere (ticked done in another tab): refresh the pages
      // so this one shows the item as it is now.
      revalidatePath("/", "layout");
      return { ok: false, error: record };
    }
    // Saving counts as being active (at most one write an hour; never fails the save).
    await touchActivity(db, userId);
    // Every page shows done counts (sidebar, Home tiles), so refresh them all. The current page
    // re-renders in this response; other pages refresh when next visited.
    revalidatePath("/", "layout");
    return { ok: true, record };
  } catch (error) {
    if (error instanceof SignedOutError) return { ok: false, error: SIGNED_OUT_ERROR };
    // Names and codes only: messages and details can quote the row, which holds personal notes.
    console.error(`Saving progress failed (${describeError(error)})`);
    return { ok: false, error: FAILED_ERROR };
  }
}

function both<A, B>(a: Parsed<A>, b: Parsed<B>): Parsed<[A, B]> {
  if (!a.ok) return a;
  if (!b.ok) return b;
  return { ok: true, value: [a.value, b.value] };
}

/**
 * Ticks or unticks an item. Sets `doneAt` when ticked and clears it when unticked. Ticking also
 * clears `startedAt` (In progress, M9) in the same write; unticking doesn't bring it back.
 */
export async function toggleDone(itemId: string, done: boolean): Promise<SaveResult> {
  return save(
    () => both(parseField(tickableIdSchema, itemId, "itemId"), parseField(doneSchema, done, "done")),
    ([id]) => id,
    (userId, db, [id, value]) => setDone(userId, db, id, value),
  );
}

/**
 * Stars or unstars an item (M9). Any item that can be ticked; not the weekly notes. Starring an
 * item already starred keeps its first `starredAt`. No progress_event row; `updatedAt` unchanged.
 */
export async function toggleStar(itemId: string, starred: boolean): Promise<SaveResult> {
  return save(
    () => both(parseField(tickableIdSchema, itemId, "itemId"), parseField(flagSchema, starred, "starred")),
    ([id]) => id,
    (userId, db, [id, value]) => setStarred(userId, db, id, value),
  );
}

/**
 * Marks an item In progress (`on` true: `startedAt` = now) or clears it (null). A done item is
 * refused with `invalid` (field `started`) and nothing changes. No progress_event row; `updatedAt`
 * unchanged.
 */
export async function toggleStarted(itemId: string, on: boolean): Promise<SaveResult> {
  return save(
    () => both(parseField(tickableIdSchema, itemId, "itemId"), parseField(flagSchema, on, "started")),
    ([id]) => id,
    async (userId, db, [id, value]) => {
      const result = await setStarted(userId, db, id, value);
      return result.ok ? result.entry : { code: "invalid", field: "started", message: STARTED_DONE_MESSAGE };
    },
  );
}

/** Saves an item's note (up to 10,000 characters; empty clears it). */
export async function saveNote(itemId: string, note: string): Promise<SaveResult> {
  return save(
    () => both(parseField(noteIdSchema, itemId, "itemId"), parseField(noteSchema, note, "note")),
    ([id]) => id,
    (userId, db, [id, value]) => setNote(userId, db, id, value),
  );
}

/** Saves an item's link: empty, or https:// and up to 2,000 characters. */
export async function saveLink(itemId: string, link: string): Promise<SaveResult> {
  return save(
    () => both(parseField(tickableIdSchema, itemId, "itemId"), parseField(linkSchema, link, "link")),
    ([id]) => id,
    (userId, db, [id, value]) => setLink(userId, db, id, value),
  );
}

/** Saves the weekly notes on Career (item id `journal`). */
export async function saveJournal(note: string): Promise<SaveResult> {
  return save(
    () => parseField(noteSchema, note, "note"),
    () => JOURNAL_ID,
    (userId, db, value) => setNote(userId, db, JOURNAL_ID, value),
  );
}
