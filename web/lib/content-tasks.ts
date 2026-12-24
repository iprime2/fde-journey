// Roadmap facts the admin Content pages need (design spec 11.3 and 11.4), read from the code
// content on the server so the client never loads the whole roadmap: task names, the task
// picker's phase groups, and the reading weeks' range.
import "server-only";
import { COURSES } from "@/content/courses";
import { STAGES } from "@/content/stages";
import { trackerContent } from "@/content/tracker-data";
import type { TrackerContent } from "@/content/types";
import { type ContentItem, type PickerData, type PublishedContent, roadmapTasks } from "./content-items";
import { type TaskRef, type WeekOption, taskContextLine, taskNumber, weekOptions } from "./content-view";
import { journeySpan, roadmapTimeline } from "./timeline";

/** Every roadmap task, in order, with its phase and number ("Phase 2, task 3"). */
export const adminTaskRefs = (): TaskRef[] =>
  roadmapTasks(trackerContent).map((t) => ({ id: t.id, title: t.title, phase: t.phase, n: taskNumber(t.id) }));

/** One task in the picker: "2.3 · {title}", and the line under the select once it's chosen. */
export interface TaskChoice extends TaskRef {
  label: string;
  /** "This task has 11 learning resources, 4 of them core. This one becomes number 12." */
  context: string;
  nextIndex: number;
}

/** The picker's `<optgroup label="Phase 2 · RAG and retrieval">` groups, in roadmap order. */
export interface TaskGroup {
  label: string;
  tasks: TaskChoice[];
}

/** Retired tasks (M23, design spec 23.2) are never offered in a picker. */
const offered = (taskId: string) => !trackerContent.retired.includes(taskId);

export function taskGroups(picker: PickerData): TaskGroup[] {
  return trackerContent.phases.map((phase) => ({
    label: `Phase ${phase.n} · ${phase.title}`,
    tasks: picker.tasks
      .filter((t) => t.phase === phase.n && offered(t.id))
      .map((t) => {
        const n = taskNumber(t.id);
        return { id: t.id, title: t.title, phase: t.phase, n, label: `${t.phase}.${n} · ${t.title}`, context: taskContextLine(t), nextIndex: t.nextIndex };
      }),
  }));
}

/**
 * The roadmap's first and last days, over the whole timeline (M23: the certification and badge
 * phases included, an optional phase not, so it ends 24 Jul 2027 since M30): the paper weeks run from the first one's Monday.
 */
export function roadmapSpan(): { firstDay: string; lastDay: string } {
  const { start, end } = journeySpan(roadmapTimeline(trackerContent, STAGES, COURSES));
  return { firstDay: start, lastDay: end };
}

/** One task by id, as the admin pages name it; null when the roadmap has no such task. */
export function taskRef(taskId: string): TaskRef | null {
  return adminTaskRefs().find((t) => t.id === taskId) ?? null;
}

/**
 * The form's pickers: the paper weeks with their counts (code plus published admin papers, not
 * counting `item` itself) and the task groups.
 */
export function formPickers(picker: PickerData, todayIso: string, item: Pick<ContentItem, "kind" | "week" | "status"> | null): { weeks: WeekOption[]; groups: TaskGroup[] } {
  const counts: Record<string, number> = {};
  for (const w of picker.weeks) counts[w.week] = w.papers;
  if (item?.kind === "paper" && item.status === "published" && item.week && counts[item.week]) counts[item.week] -= 1;
  const { firstDay, lastDay } = roadmapSpan();
  return { weeks: weekOptions({ firstDay, lastDay, todayIso, counts, keep: item?.kind === "paper" ? item.week : null }), groups: taskGroups(picker) };
}

/**
 * A learning resource's number in its task's list ("12."): its place after the code resources and
 * the published admin ones before it; the next number for an item not published now.
 */
export function resourcePosition(item: Pick<ContentItem, "id" | "taskId" | "status">, picker: PickerData, published: PublishedContent): number | null {
  if (!item.taskId) return null;
  const resources: TrackerContent["resources"] = trackerContent.resources;
  const code = resources[item.taskId]?.items.length ?? 0;
  const at = (published.resources[item.taskId] ?? []).findIndex((r) => r.id === item.id);
  if (item.status === "published" && at >= 0) return code + at + 1;
  return picker.tasks.find((t) => t.id === item.taskId)?.nextIndex ?? null;
}

/** The learner's task picker on /suggest (design spec 11.14.2): the phase groups, with no counts. */
export interface SuggestTaskGroup {
  label: string;
  tasks: { id: string; label: string }[];
}

export function suggestTaskGroups(): SuggestTaskGroup[] {
  const tasks = adminTaskRefs();
  return trackerContent.phases.map((phase) => ({
    label: `Phase ${phase.n} · ${phase.title}`,
    tasks: tasks.filter((t) => t.phase === phase.n && offered(t.id)).map((t) => ({ id: t.id, label: `${t.phase}.${t.n} · ${t.title}` })),
  }));
}

/** A roadmap task id from the address (`?task=l2-3`), or null when it isn't one. */
export function roadmapTaskParam(value: unknown): string | null {
  const v = Array.isArray(value) ? value[0] : value;
  if (typeof v !== "string") return null;
  return offered(v) && adminTaskRefs().some((t) => t.id === v) ? v : null;
}
