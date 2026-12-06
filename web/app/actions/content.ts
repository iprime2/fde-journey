"use server";
// Admin actions for the Content tab (M6a, docs/M6-DESIGN.md). Each one is a thin wrapper: the work,
// the permission check (requirePermission("content.manage"), first, every time) and the audit row
// live in lib/content-db.ts. Results are typed (lib/action-result.ts): a missing permission answers
// { code: "forbidden", message: "You no longer have permission to do this." }, a bad field
// { code: "invalid", field: "title" | "url" | …, message }.
//
//   const result = await createContentItem({ kind: "paper", week: "2026-12-07", title, url, by, why, core: true });
//   if (!result.ok) showError(result.error);
//   else if (result.value.duplicates.length > 0) showDuplicateWarning(result.value.duplicates); // saved anyway
import { revalidatePath } from "next/cache";
import type { ActionResult } from "@/lib/action-result";
import * as contentDb from "@/lib/content-db";
import type { ContentDraftInput, PickerData } from "@/lib/content-items";
import { guarded } from "./guard";

/** Published items show on Roadmap, Reading, Home, the navigation counts and the bell. */
function refreshed<T>(result: ActionResult<T>): ActionResult<T> {
  if (result.ok) revalidatePath("/", "layout");
  return result;
}

const read = <T,>(what: string, work: () => Promise<T>) => guarded(what, async () => ({ ok: true as const, value: await work() }));

/**
 * content.manage. Adds a draft; returns it with its new id, and any duplicate-link warning.
 * `suggestionId` (M6c "Use as draft", from `/admin/content/new?suggestion={id}`): the suggestion is
 * marked accepted and linked to the new item in the same statement. If it is no longer waiting,
 * nothing is saved and the answer is { code: "not-waiting", message: SUGGESTION_STALE_MESSAGE }
 * (`not-found` for an id that isn't a suggestion).
 */
export async function createContentItem(input: ContentDraftInput, suggestionId?: string | null): Promise<ActionResult<contentDb.SavedContent>> {
  // Revalidating the "/" layout also refreshes the learner's /suggest list and the admin queue.
  return refreshed(await guarded("Adding a content item", () => contentDb.createItem(input, suggestionId ?? null)));
}

/**
 * content.manage. Edits a draft or published item (hidden ones are read-only). The kind and the roadmap task can't change.
 * `loadedUpdatedAt`: the item's `updatedAt` as the form loaded it (or as the last save returned it). When given and the
 * item has changed since, nothing is written and the answer is { code: "conflict" }. Omitted: the later save wins.
 */
export async function updateContentItem(id: string, input: ContentDraftInput, loadedUpdatedAt?: unknown): Promise<ActionResult<contentDb.SavedContent>> {
  return refreshed(await guarded("Editing a content item", () => contentDb.updateItem(id, input, loadedUpdatedAt)));
}

/** content.manage. Publishes a draft ("by", "why" and, for resources, length required). `notified` is true on the first publish only. */
export async function publishContentItem(id: string): Promise<ActionResult<{ item: contentDb.AdminContentItem; notified: boolean }>> {
  return refreshed(await guarded("Publishing a content item", () => contentDb.publishItem(id)));
}

/** content.manage. Hides an item everywhere. Never deletes it or frees its id. */
export async function hideContentItem(id: string): Promise<ActionResult<{ item: contentDb.AdminContentItem }>> {
  return refreshed(await guarded("Hiding a content item", () => contentDb.hideItem(id)));
}

/** content.manage. Back to a draft. Publishing it again reuses its first notification (none new). */
export async function unhideContentItem(id: string): Promise<ActionResult<{ item: contentDb.AdminContentItem }>> {
  return refreshed(await guarded("Unhiding a content item", () => contentDb.unhideItem(id)));
}

/** content.manage. The form's link check before saving: the cleaned link and any duplicates. */
export async function checkContentLink(url: string, exceptId?: string): Promise<ActionResult<contentDb.LinkCheck>> {
  return guarded("Checking a link", () => contentDb.checkLink(url, exceptId ?? null));
}

/** content.manage. "Show 50 more" on the Content tab, and changing its filters. */
export async function loadContentItems(filters: contentDb.AdminContentFilters): Promise<ActionResult<contentDb.AdminContentPage>> {
  return read("Reading content items", () => contentDb.listItemsForAdmin(filters));
}

/** content.manage. Counts for the form's week and task pickers ("This one becomes number 12"). */
export async function loadContentPickers(): Promise<ActionResult<PickerData>> {
  return read("Reading the content pickers", () => contentDb.getPickerData());
}
