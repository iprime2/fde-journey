// What the M6a screens say and show (design spec 11): the admin Content list and form, the "New"
// chip on learner rows, and the notifications page and badge. Pure functions, safe to import
// anywhere, client components included. The rules themselves (ids, links, limits) live in
// lib/content-items.ts; this file only words and arranges them, with the exact copy of spec 11.10.
import { CONTENT_LIMITS, type ContentKind, type ContentLevel, type ContentResourceType, type ContentStatus } from "./content-types";
import { type ContentDraftInput, type DuplicateMatch, NEW_FOR_DAYS, cleanUrl, oneLine } from "./content-items";
import { addDays, dateIn, daysBetween, formatDate, formatDayMonth, formatWeekdayDate, istDate, weekStartOf } from "./dates";
import { DEFAULT_TIME_ZONE, type TimeZone } from "./time-zone";

// =====================================================================================
// Learners: the "New" chip (11.5)

/**
 * True from the day an item was first published through the 13th day after it (14 days in all),
 * counted in the person's time zone (M5c; `todayIso` is today there). The row also hides the chip
 * while the person has the item ticked.
 */
export function isNewOnDay(publishedAt: string | null | undefined, todayIso: string, zone: TimeZone = DEFAULT_TIME_ZONE): boolean {
  const ms = publishedAt ? Date.parse(publishedAt) : Number.NaN;
  if (!Number.isFinite(ms)) return false;
  const days = daysBetween(dateIn(ms, zone), todayIso);
  return days >= 0 && days < NEW_FOR_DAYS;
}

/** The task whose resource list holds the row `item-r1-2-3` or `item-xr1-2-3` ("l1-2"); null for any other element id. */
export function resourceTaskOf(elementId: string): string | null {
  const m = /^item-x?r([1-9][0-9]*)-([1-9][0-9]*)-[1-9][0-9]*$/.exec(elementId);
  return m ? `l${m[1]}-${m[2]}` : null;
}

/**
 * The task whose learning-resource list shows the row `item-r3-7-1`, for a deep link: the task the
 * `moved` index names (lib/views.ts movedResourceIndex; M24, design spec 24.2: "l6-5"), else its own
 * task ("l3-7"). Null for an element id that isn't a learning resource.
 */
export function resourceListOf(elementId: string, moved: Readonly<Record<string, string>> = {}): string | null {
  const own = resourceTaskOf(elementId);
  return own ? (moved[elementId.slice("item-".length)] ?? own) : null;
}

/**
 * The task whose Labs group holds the row `item-lb2-5-1` ("l2-5"); null for any other element id.
 * Home's Starred card, Insights' In progress card and the pickers link to lab rows (design spec 20.5).
 */
export function labTaskOf(elementId: string): string | null {
  const m = /^item-lb([1-9][0-9]*)-([1-9][0-9]*)-[1-9][0-9]*$/.exec(elementId);
  return m ? `l${m[1]}-${m[2]}` : null;
}

/** A task (`l6-1`), a learning resource (`r1-1-3`, `xr2-3-1`) or a lab (`lb2-8-1`); the card is the phase. */
const ROADMAP_ROW = /^item-(?:(l)([1-9][0-9]*)-[1-9][0-9]*|x?r([1-9][0-9]*)-[1-9][0-9]*-[1-9][0-9]*|lb([1-9][0-9]*)-[1-9][0-9]*-[1-9][0-9]*)$/;

/**
 * The Roadmap card that holds the row with this element id, for a deep link (M22, design spec 22.6;
 * M23, 23.8). First `index` (lib/views.ts stageRowIndex: item id → card key), which places the rows
 * of certification and badge phases, the learning resources under a step included (`c1-4` →
 * "exam-aif-c01", `cr17` → "badges-claude", `r7-5-1` → "exam-aip-c01"). Then `item-l6-1`,
 * `item-r1-1-3`, `item-xr2-3-1` and `item-lb2-8-1` by their own phase number ("phase-6"). Null for
 * a retired id (`item-l7-5`), for a learning resource of a retired task the index doesn't place
 * (`item-r7-5-1` with Certifications off), for a lab of a retired task (`item-lb3-7-1`) and for anything else (`item-cr1`, `item-c5-1`): the link only scrolls.
 */
export function roadmapPhaseOf(elementId: string, index: Readonly<Record<string, string>>, retired: readonly string[] = []): string | null {
  if (!elementId.startsWith("item-")) return null;
  const id = elementId.slice("item-".length);
  if (retired.includes(id)) return null;
  const placed = index[id];
  if (placed) return placed;
  // A learning resource of a retired task shows only under the certification step that took it,
  // which the index holds; anywhere else (Certifications off) it has no card.
  const parent = resourceTaskOf(elementId) ?? labTaskOf(elementId);
  // A retired task's labs hide with it (M24: lb3-7-1), so they have no card either.
  if (parent && retired.includes(parent)) return null;
  const own = ROADMAP_ROW.exec(elementId);
  return own ? `phase-${own[2] ?? own[3] ?? own[4]}` : null;
}

/**
 * A suggestion's task for the add form's picker (M23): kept when the picker offers it, otherwise ""
 * so the admin has to choose. A suggestion made before M23 can name a task that is now retired
 * (`l7-5`), which the picker no longer lists.
 */
export function offeredTaskId(taskId: string | null | undefined, groups: readonly { tasks: readonly { id: string }[] }[]): string {
  if (!taskId) return "";
  return groups.some((g) => g.tasks.some((t) => t.id === taskId)) ? taskId : "";
}

/**
 * The Scaler module whose card holds the class row `item-s3-2` (3); null for any other element id.
 * Home's Starred card and Insights' In progress card link to class rows (M9, design spec 12.11).
 */
export function scalerModuleOf(elementId: string): number | null {
  const m = /^item-s([1-9][0-9]*)-[1-9][0-9]*$/.exec(elementId);
  return m ? Number(m[1]) : null;
}

// =====================================================================================
// Notifications (11.6)

/** The badge's figures: "1" to "9", then "9+". Null at 0 (no badge at all). */
export function badgeLabel(unread: number): string | null {
  if (!Number.isFinite(unread) || unread < 1) return null;
  return unread > 9 ? "9+" : String(Math.floor(unread));
}

/**
 * "Today", "Yesterday", "2 days ago" to "6 days ago", then "Mon 30 Nov", or "Mon 30 Nov 2025" for
 * another year: days in the person's time zone (M5c; `todayIso` is today there).
 */
export function notificationDay(createdAt: string, todayIso: string, zone: TimeZone = DEFAULT_TIME_ZONE): string {
  const day = dateIn(Date.parse(createdAt), zone);
  const ago = daysBetween(day, todayIso);
  if (ago <= 0) return "Today";
  if (ago === 1) return "Yesterday";
  if (ago < 7) return `${ago} days ago`;
  const label = formatWeekdayDate(day);
  return day.slice(0, 4) === todayIso.slice(0, 4) ? label : `${label} ${day.slice(0, 4)}`;
}

// =====================================================================================
// Admin list (11.3)

/** The link's host without "www.", as the list shows it under the title: "arxiv.org". */
export function hostOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}

/** A roadmap task as the admin pages name it. */
export interface TaskRef {
  id: string;
  title: string;
  /** Phase number. */
  phase: number;
  /** Task number within the phase. */
  n: number;
}

/** Task number within its phase, from an id "l2-3" (3). */
export const taskNumber = (taskId: string) => Number(/^l\d+-(\d+)$/.exec(taskId)?.[1] ?? 0);

/** The "Where" cell: "Week of 7 Dec" / "Reading"; "Books" / "Reading"; "{task title}" / "Roadmap · Phase 2, task 3". No ids. */
export function contentWhere(item: { kind: ContentKind; week: string | null; taskId: string | null }, task: TaskRef | undefined): { main: string; sub: string } {
  if (item.kind === "paper") return { main: item.week ? `Week of ${formatDayMonth(item.week)}` : "No week", sub: "Reading" };
  if (item.kind === "book") return { main: "Books", sub: "Reading" };
  if (!task) return { main: "A roadmap task", sub: "Roadmap" };
  return { main: task.title, sub: `Roadmap · Phase ${task.phase}, task ${task.n}` };
}

/** "12 items shown" ("1 item shown"; "… or more" when another page exists). */
export function itemsShown(n: number, more: boolean): string {
  return `${n.toLocaleString("en-GB")}${more ? " or more" : ""} ${n === 1 ? "item" : "items"} shown`;
}

// =====================================================================================
// Add and edit form (11.4)

export type ContentFormField = "kind" | "week" | "taskId" | "title" | "url" | "by" | "resourceType" | "length" | "level" | "core" | "why";

/** Form order: focus goes to the first field with a problem. */
export const FORM_FIELDS: readonly ContentFormField[] = ["kind", "week", "taskId", "title", "url", "by", "resourceType", "length", "level", "core", "why"];

export interface ContentFormValues {
  kind: ContentKind | "";
  taskId: string;
  week: string;
  title: string;
  url: string;
  by: string;
  resourceType: ContentResourceType | "";
  length: string;
  level: ContentLevel | "";
  core: boolean;
  why: string;
}

export const EMPTY_FORM: ContentFormValues = {
  kind: "",
  taskId: "",
  week: "",
  title: "",
  url: "",
  by: "",
  resourceType: "",
  length: "",
  level: "",
  core: false,
  why: "",
};

/**
 * One line of plain text, as the server stores it: what the limits measure. The server's own helper
 * (lib/content-items.ts), so a count here never differs from the server's (direction controls included).
 */
export { oneLine };

/** What the server receives. Fields that don't belong to the kind are left out. */
export function formInput(v: ContentFormValues): ContentDraftInput {
  const kind = v.kind as ContentKind;
  return {
    kind,
    ...(kind === "resource" ? { taskId: v.taskId || null } : {}),
    ...(kind === "paper" ? { week: v.week || null } : {}),
    title: v.title,
    url: v.url,
    by: v.by,
    core: v.core,
    why: v.why,
    ...(kind === "resource" ? { resourceType: v.resourceType || null, length: v.length, level: v.level || null } : {}),
  };
}

const PUBLISH_BY: Record<ContentKind, string> = {
  paper: "Add the authors and year.",
  book: "Add the author or publisher.",
  resource: "Add who made it.",
};

/**
 * One field's problem, in the words of spec 11.4, or null. `required`: also report empty fields
 * (on submit; on blur only format and length rules apply). `publish`: also the fields publishing
 * needs ("By", "Why it's worth it" and, for resources, the length).
 */
export function fieldProblem(field: ContentFormField, v: ContentFormValues, { required, publish }: { required: boolean; publish: boolean }): string | null {
  const kind = v.kind;
  const tooLong = (label: string, text: string, max: number) => {
    const n = oneLine(text).length;
    return n > max ? `${label} can be up to ${max} characters. This has ${n.toLocaleString("en-GB")}.` : null;
  };
  switch (field) {
    case "kind":
      return required && kind === "" ? "Choose paper, book or learning resource." : null;
    case "week":
      return required && kind === "paper" && v.week === "" ? "Choose the Monday of the reading week." : null;
    case "taskId":
      return required && kind === "resource" && v.taskId === "" ? "Choose the roadmap task it belongs to." : null;
    case "title":
      if (oneLine(v.title) === "") return required ? "Add a title." : null;
      return tooLong("Titles", v.title, CONTENT_LIMITS.title);
    case "url": {
      if (v.url.trim() === "") return required ? "Add the link." : null;
      const clean = cleanUrl(v.url);
      return clean.ok ? null : clean.message;
    }
    case "by":
      if (oneLine(v.by) === "") return required && publish && kind !== "" ? PUBLISH_BY[kind] : null;
      return tooLong("“By”", v.by, CONTENT_LIMITS.by);
    case "resourceType":
      return required && kind === "resource" && v.resourceType === "" ? "Choose the type: video, article, docs, course or interactive." : null;
    case "length":
      if (kind !== "resource") return null;
      if (oneLine(v.length) === "") return required && publish ? "Add the length, such as 25 min." : null;
      return oneLine(v.length).length > CONTENT_LIMITS.length ? `The length can be up to ${CONTENT_LIMITS.length} characters.` : null;
    case "level":
      return required && kind === "resource" && v.level === "" ? "Choose the level: beginner or intermediate." : null;
    case "core":
      return null;
    case "why":
      if (oneLine(v.why) === "") return required && publish ? "Add a sentence on why it's worth it." : null;
      return tooLong("“Why it's worth it”", v.why, CONTENT_LIMITS.why);
  }
}

export type FormProblems = Partial<Record<ContentFormField, string>>;

/** Every problem for Save draft ("draft") or Publish ("publish"), in form order. */
export function formProblems(v: ContentFormValues, mode: "draft" | "publish"): FormProblems {
  const out: FormProblems = {};
  for (const field of FORM_FIELDS) {
    const problem = fieldProblem(field, v, { required: true, publish: mode === "publish" });
    if (problem) out[field] = problem;
  }
  return out;
}

/** The first field with a problem, in form order. */
export const firstProblem = (problems: FormProblems): ContentFormField | null => FORM_FIELDS.find((f) => problems[f]) ?? null;

/** "Fix the 2 problems above, then publish again." ("1 problem"; "save again" after Save draft or Save changes). */
export function problemsLine(n: number, action: "publish" | "save"): string {
  return `Fix the ${n} ${n === 1 ? "problem" : "problems"} above, then ${action} again.`;
}

/** "212 of 600 characters". */
export const characterCount = (text: string, max: number) => `${oneLine(text).length.toLocaleString("en-GB")} of ${max.toLocaleString("en-GB")} characters`;

/** The fields as the server last saved them, to tell whether anything changed. */
export function sameValues(a: ContentFormValues, b: ContentFormValues): boolean {
  return FORM_FIELDS.every((f) => a[f] === b[f]);
}

/** Week options for papers: every Monday from the roadmap's first week to 26 weeks after the later of this week and its last week. */
export interface WeekOption {
  value: string;
  label: string;
}

/**
 * "Mon 7 Dec 2026 · 2 papers", "Mon 28 Dec 2026 · 1 paper", "Mon 15 Feb 2027"; " · this week" on
 * the current IST week. `counts`: papers per week (code plus published admin papers, without the
 * item being edited). A saved week outside the range stays as an extra option, in date order.
 */
export function weekOptions({
  firstDay,
  lastDay,
  todayIso,
  counts,
  keep,
}: {
  /** The roadmap's first and last dates (any day of their weeks). */
  firstDay: string;
  lastDay: string;
  todayIso: string;
  counts: Readonly<Record<string, number>>;
  /** The item's saved week, if any. */
  keep?: string | null;
}): WeekOption[] {
  const first = weekStartOf(firstDay);
  const thisWeek = weekStartOf(todayIso);
  const last = weekStartOf(lastDay);
  const end = addDays(thisWeek > last ? thisWeek : last, 26 * 7);
  const weeks: string[] = [];
  for (let w = first; w <= end; w = addDays(w, 7)) weeks.push(w);
  if (keep && !weeks.includes(keep)) {
    weeks.push(keep);
    weeks.sort();
  }
  return weeks.map((w) => {
    const n = counts[w] ?? 0;
    const parts = [weekLabel(w)];
    if (n > 0) parts.push(`${n} ${n === 1 ? "paper" : "papers"}`);
    if (w === thisWeek) parts.push("this week");
    return { value: w, label: parts.join(" · ") };
  });
}

/** A week as a date only, "Mon 7 Dec 2026" (a hidden item's read-only Week: no counts, nothing to choose). */
export const weekLabel = (week: string) => `${formatWeekdayDate(week)} ${week.slice(0, 4)}`;

/** "This task has 11 learning resources, 4 of them core. This one becomes number 12." */
export function taskContextLine(t: { resources: number; core: number; nextIndex: number }): string {
  if (t.resources === 0) return "This task has no learning resources yet. This one starts its list.";
  const has =
    t.resources === 1
      ? `This task has 1 learning resource${t.core === 1 ? ", and it's core" : ""}.`
      : `This task has ${t.resources} learning resources${t.core > 0 ? `, ${t.core} of them core` : ""}.`;
  return `${has} This one becomes number ${t.nextIndex}.`;
}

/** "Phase 2, task 3: Embeddings and vector databases" (the fixed task, after the first save). */
export const fixedTaskLabel = (t: TaskRef) => `Phase ${t.phase}, task ${t.n}: ${t.title}`;

/** Where a duplicate lives, for the warning: "on Reading, week of 7 Dec", "under “{task}” on the Roadmap" and so on. */
export function duplicateWhere(m: DuplicateMatch): string {
  if (m.source === "item" && m.status === "draft") return "in Content, as a draft";
  const loc = m.location;
  if (loc.week) return `on Reading, week of ${formatDayMonth(loc.week)}`;
  if (loc.label === "Books") return "on Reading, in Books";
  if (loc.taskTitle) return `under “${loc.taskTitle}” on the Roadmap`;
  if (loc.label === "Courses & badges") return "on Courses & badges";
  return "on the Roadmap";
}

/**
 * "This link is already in the app: “{title}”, {where}. You can still save it." With several:
 * "…, {where}, and 1 more place. You can still save it." Null when there are none.
 */
export function duplicateSentence(matches: readonly DuplicateMatch[]): string | null {
  if (matches.length === 0) return null;
  const [m] = matches;
  const more = matches.length - 1;
  const extra = more > 0 ? `, and ${more} more ${more === 1 ? "place" : "places"}` : "";
  return `This link is already in the app: “${m.title}”, ${duplicateWhere(m)}${extra}. You can still save it.`;
}

/** "Removed tracking parts from the link: utm_source, utm_medium." Null when nothing was removed. */
export function removedSentence(removed: readonly string[]): string | null {
  const names = [...new Set(removed)];
  return names.length > 0 ? `Removed tracking parts from the link: ${names.join(", ")}.` : null;
}

/** The Preview card's sub line. */
export function previewSub(kind: ContentKind, taskTitle: string | null, index: number | null): string {
  if (kind === "paper") return "How it will look in Research papers, on Reading.";
  if (kind === "book") return "How it will look in Books, on Reading.";
  return `How it will look under “${taskTitle ?? "its task"}”${index ? `, as learning resource ${index}` : ""}.`;
}

/**
 * The Publish dialog's body (design spec 11.4, v0.9.1): a lead sentence, then the notification on a
 * line of its own exactly as the list will show it (a last check), then, for core resources, what
 * that means for the task.
 */
export function publishBody(kind: ContentKind, title: string, taskTitle: string | null, core: boolean): { lead: string; notification: string; core: string | null } {
  if (kind !== "resource") return { lead: "Everyone sees it on Reading and gets this notification:", notification: `New reading: ${title}`, core: null };
  const task = taskTitle ?? "its task";
  return {
    lead: `Everyone sees it under “${task}” on the Roadmap and gets this notification:`,
    notification: `New resource for ${task}: ${title}`,
    core: core ? "It's core, so it counts in that task's core resources." : null,
  };
}

/** The Hide dialog's body: published items disappear for everyone; learners never see drafts. */
export const hideBody = (status: ContentStatus) =>
  status === "published" ? "It disappears for everyone. Saved progress is kept." : "Learners can't see drafts, so nothing changes for them. You can unhide it later.";

/** "Hidden on 6 Dec 2026. Unhide it …" (a hidden item can't be edited, so its last change is the hide). */
export const hiddenLine = (hiddenAtIso: string) =>
  `Hidden on ${formatDate(istDate(Date.parse(hiddenAtIso)))}. Unhide it to make it a draft again, then publish it when it's ready.`;

/** Result banners (11.4, "Results and focus"). */
export const RESULT_TEXT = {
  draftSaved: "Draft saved. Learners won't see it until you publish.",
  published: (title: string) => `Published. Everyone can see “${title}” now, and it's in their notifications.`,
  changesSaved: "Changes saved. Everyone sees them now.",
  hidden: (title: string) => `“${title}” is hidden. Saved progress is kept.`,
  unhidden: (title: string) => `“${title}” is a draft again. Publish it when it's ready.`,
  /** After "Load their version" (a stale tab, design spec 11.4, v0.10.2). */
  reloaded: "Loaded their version. Your edits were discarded.",
} as const;

/** A banner text, plus the tracking-parts sentence when the save removed any. */
export const withRemoved = (text: string, removed: readonly string[]) => [text, removedSentence(removed)].filter(Boolean).join(" ");
