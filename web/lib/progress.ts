// Saved progress, keyed by item id (lib/ids.ts). The tracker's fields, plus the app-only star and
// In progress times (M9).
// Safe to import from client components: no database code here. The database read is
// `getProgress()` in lib/data.ts; saving goes through the Server Actions in app/actions/progress.ts.

export interface ProgressRecord {
  done: boolean;
  note: string;
  link: string;
  /** ISO timestamp, or null when not done. */
  doneAt: string | null;
  /**
   * The last change to `done`, `note` or `link` (the tracker's field). Starring and In progress
   * (M9) leave it alone on a saved row; they carry their own times below. A row that a star or
   * In progress creates gets the time of that first mark here, because the column can't be empty.
   */
  updatedAt: string | null;
  /** M9, app only: ISO time the item was starred, or null when it isn't starred. */
  starredAt: string | null;
  /** M9, app only: ISO time the item was marked In progress, or null. Always null on a done item. */
  startedAt: string | null;
}

/** One saved record with its item id, as returned by the save actions. */
export interface ProgressEntry extends ProgressRecord {
  itemId: string;
}

export type ProgressMap = ReadonlyMap<string, ProgressRecord>;

export const EMPTY_RECORD: ProgressRecord = { done: false, note: "", link: "", doneAt: null, updatedAt: null, starredAt: null, startedAt: null };

export const isDone = (progress: ProgressMap, id: string) => progress.get(id)?.done === true;

export const countDone = (progress: ProgressMap, ids: readonly string[]) => ids.filter((id) => isDone(progress, id)).length;

/** Starred (M9): the saved record has a star time. */
export const isStarred = (record: Pick<ProgressRecord, "starredAt"> | undefined) => !!record?.starredAt;

/**
 * In progress (M9): the saved record has a start time and isn't done. The database never holds
 * both (check progress_started_not_done), so `done` here is only a second guard.
 */
export const isInProgress = (record: Pick<ProgressRecord, "done" | "startedAt"> | undefined) => !!record?.startedAt && record.done !== true;
