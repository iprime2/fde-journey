// The weekly plan's words and the small rules its screens need (M12, design spec 15.3 to 15.17).
// Pure functions, safe to import anywhere, client components included. The week rules, the entry
// views and the actions' messages are lib/plan.ts; this file only turns them into what the
// screens say.
import { formatDayMonth, formatWeekdayDate } from "./dates";
import {
  PLAN_LIMITS,
  PLAN_MESSAGES,
  PLAN_WEEK_MAX,
  type PlanCarryOver,
  type PlanDay,
  type PlanDayView,
  type PlanEntryView,
  type PlanGoalLine,
  type PlanPickItem,
  type PlanWeekView,
  byPlanOrder,
} from "./plan";

const n = (value: number) => value.toLocaleString("en-GB");
const plural = (count: number, one: string, many: string) => `${n(count)} ${count === 1 ? one : many}`;

export const PLAN_COPY = {
  title: "Weekly plan",
  description: "What you mean to do each week, next to your classes and what's due. Weeks run Monday to Sunday in your time zone. Admins never see this.",
  // Week bar (15.3.1)
  weeksNav: "Weeks",
  previous: "Previous",
  previousName: "Previous week",
  thisWeek: "This week",
  next: "Next",
  nextName: "Next week",
  fourWeeks: PLAN_MESSAGES.tooFar,
  insights: "Insights",
  insightsName: "Insights, weekly goal",
  // Above the days (15.3)
  planSomething: "Plan something",
  pastLine: "This week has passed. You can still tick its entries, but not plan or edit them.",
  limit: PLAN_MESSAGES.limit,
  // Days (15.4)
  today: "Today",
  todaySuffix: ", today",
  nothingPlanned: "Nothing planned",
  anyDayThis: "Any day this week",
  anyDayThat: "Any day that week",
  // Entry rows (15.6)
  task: "Task",
  edit: "Edit",
  sectionOff: "Not shown: section off",
  gone: "No longer available",
  addedByPrefix: "Added by ",
  claudeChip: "Claude",
  // Edit Dialog (15.6)
  editTitle: "Edit entry",
  taskLabel: "Task",
  taskHint: `Up to ${PLAN_LIMITS.task} characters.`,
  dayLabel: "Day",
  noteLabel: "Note",
  noteHint: `Up to ${PLAN_LIMITS.note} characters.`,
  save: "Save changes",
  saving: "Saving…",
  cancel: "Cancel",
  remove: "Remove from plan",
  removing: "Removing…",
  removeItemLine: "Removing it from your plan doesn't untick the item.",
  removeTaskLine: "Removing a task deletes it and its note.",
  saved: "Saved.",
  loadSaved: "Load the saved version",
  loadedSaved: "Loaded the saved version.",
  saveFailed: "Couldn't save your changes. Check your connection and try again.",
  removeFailed: "Couldn't remove the entry. Nothing was changed. Try again.",
  // Plan something (15.7)
  done: "Done",
  whatToPlan: "What to plan",
  pickTab: "Pick an item",
  taskTab: "Write a task",
  searchLabel: "Search items",
  searchPlaceholder: "Search items…",
  inProgress: "In progress",
  starred: "Starred",
  searchMore: "Search to find any other item: tasks, learning resources, papers, classes and more.",
  searchAny:
    "Search for any item you can see: roadmap tasks, learning resources, papers and books, classes, courses, certification and project steps, career milestones.",
  add: "Add",
  adding: "Adding…",
  added: "Added",
  writeAsTask: "Write it as a task",
  taskFieldHint: `A short line, such as “Rewatch CMU lecture 3”. Up to ${PLAN_LIMITS.task} characters.`,
  addTask: "Add task",
  addFailed: "Couldn't add it. Check your connection and try again.",
  offlineAdd: "You're offline. Nothing can be added until you're back online.",
  // Carry-over (15.8)
  notNow: "Not now",
  choose: "Choose…",
  chooseName: "Choose which to move",
  notNowDone: "OK. Last week's entries stay in last week.",
  /** Not in the spec's tables: "Not now" failing to save (nothing moved either way). */
  notNowFailed: "Couldn't save that. Check your connection, then try again.",
  moveFailed: "Couldn't move last week's entries. Nothing was moved. Check your connection, then try again.",
  chooseTitle: "Move entries from last week",
  chooseBody: "They go to “Any day this week” with their notes. Last week keeps a note of where they went.",
  chooseLegend: "Entries to move",
  alreadyPlanned: PLAN_MESSAGES.reasonPlanned,
  moving: "Moving…",
  tickOne: "Tick at least one entry, or choose Cancel.",
  chooseFailed: "Couldn't move the entries. Nothing was moved. Try again.",
  // Empty week (15.9)
  emptyTitle: "Nothing planned yet.",
  emptyWithSuggestions: "Pick what you mean to do this week. Started and starred items are a good place to begin:",
  emptyNoSuggestions: "Use Plan something to pick any item or write a short task.",
  emptyPast: "Nothing was planned this week.",
  // Home (15.10)
  homeTitle: "This week's plan",
  homeNothingToday: "Nothing planned for today.",
  homeLink: "Go to Weekly plan",
  planYourWeek: "Plan your week",
} as const;

const WEEKDAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"] as const;

/** "Wednesday", or "any day" for an entry without one (inside a sentence). */
export const dayWord = (day: PlanDay | null) => (day === null ? "any day" : WEEKDAYS[day - 1]);

// =====================================================================================
// Week bar (15.3.1)

/** "3 of 8 planned done", plus " · 2 moved"; null when the week holds no entries. */
export function countsLine(counts: PlanWeekView["counts"]): string | null {
  if (counts.entries === 0) return null;
  return `${n(counts.done)} of ${n(counts.planned)} planned done${counts.moved > 0 ? ` · ${n(counts.moved)} moved` : ""}`;
}

/** "Weekly goal: 5 of 8 done this week", plus " · goal met" once reached. */
export const goalText = (goal: PlanGoalLine) => `Weekly goal: ${n(goal.done)} of ${n(goal.goal)} done this week${goal.met ? " · goal met" : ""}`;

/** Announced when another week shows (15.13): "Showing 21 to 27 Dec. 2 entries planned." */
export function weekAnnouncement(view: Pick<PlanWeekView, "label" | "tense" | "counts">): string {
  const planned = view.counts.entries === 0 ? "Nothing planned yet." : `${plural(view.counts.entries, "entry", "entries")} planned.`;
  return `Showing ${view.label}${view.tense === "current" ? ", this week" : ""}. ${planned}`;
}

// =====================================================================================
// Days (15.4)

/**
 * A day's summary line: "1 of 3 done · Scaler class · 2 revisions due (1 overdue) · 1 job step",
 * or "Nothing planned". Moved and unavailable entries aren't in "N of M"; a day holding only those
 * says how many ("1 moved").
 */
export function daySummary(day: { auto: readonly PlanDayView["auto"][number][]; entries: readonly PlanEntryView[]; counts: PlanDayView["counts"] }): string {
  const parts: string[] = [];
  if (day.counts.planned > 0) parts.push(`${n(day.counts.done)} of ${n(day.counts.planned)} done`);
  const moved = day.entries.filter((e) => e.movedToWeek !== null).length;
  if (moved > 0 && day.counts.planned === 0) parts.push(`${n(moved)} moved`);
  const unavailable = day.entries.filter((e) => e.movedToWeek === null && e.available !== "yes").length;
  if (unavailable > 0 && day.counts.planned === 0) parts.push(`${n(unavailable)} not available`);
  if (day.auto.some((a) => a.kind === "class")) parts.push("Scaler class");
  const revisions = day.auto.filter((a) => a.kind === "revision");
  if (revisions.length > 0) {
    const overdue = revisions.filter((r) => r.kind === "revision" && r.overdueDays > 0).length;
    parts.push(`${plural(revisions.length, "revision", "revisions")} due${overdue > 0 ? ` (${n(overdue)} overdue)` : ""}`);
  }
  const jobs = day.auto.filter((a) => a.kind === "job").length;
  if (jobs > 0) parts.push(plural(jobs, "job step", "job steps"));
  return parts.length > 0 ? parts.join(" · ") : PLAN_COPY.nothingPlanned;
}

/** "Any day this week"'s summary: "0 of 2 done", or "Nothing planned". */
export function anyDaySummary(entries: readonly PlanEntryView[]): string {
  return daySummary({
    auto: [],
    entries,
    counts: {
      done: entries.filter((e) => e.counted && e.done).length,
      planned: entries.filter((e) => e.counted).length,
    },
  });
}

// =====================================================================================
// Entry rows (15.6)

/** The entry's title as shown: the task's text, the item's title, or a line for an item nothing is known of. */
export const entryTitle = (e: Pick<PlanEntryView, "title" | "itemId">) => e.title ?? `An item that isn't available now (${e.itemId ?? ""})`;

/** The place line: the item's place ("Roadmap · Phase 2"), or "Task". */
export const entryPlace = (e: Pick<PlanEntryView, "kind" | "item">) => (e.kind === "task" ? PLAN_COPY.task : (e.item?.place ?? ""));

/** Why an item entry has no tick: "Not shown: section off", "No longer available", or null. */
export const unavailableLine = (e: Pick<PlanEntryView, "available">) =>
  e.available === "section-off" ? PLAN_COPY.sectionOff : e.available === "gone" ? PLAN_COPY.gone : null;

/** "the week of 14 Dec" (the link inside "Moved to the week of 14 Dec"). */
export const movedWeekText = (week: string) => `the week of ${formatDayMonth(week)}`;

/** "27 of 300 characters". */
export const noteCounter = (length: number) => `${n(length)} of ${n(PLAN_LIMITS.note)} characters`;

/** The Edit Dialog's sub line: "Chunking strategies · Roadmap · Phase 2". */
export const editSub = (e: Pick<PlanEntryView, "title" | "itemId" | "kind" | "item">) => `${entryTitle(e)} · ${entryPlace(e)}`;

/** After an edit: "Saved.", or "Saved. Chunking strategies is now on Friday." when the day changed. */
export const savedText = (title: string, dayChanged: boolean, day: PlanDay | null) =>
  dayChanged ? `Saved. ${title} is now on ${dayWord(day)}.` : PLAN_COPY.saved;

export const removedText = (title: string) => `Removed ${title} from this week.`;

// =====================================================================================
// Plan something (15.7) and the empty week (15.9)

/** "Added: Chunking strategies, Wednesday." / "Added: Rewatch CMU lecture 3, any day." */
export const addedText = (title: string, day: PlanDay | null) => `Added: ${title}, ${dayWord(day)}.`;

/** The empty week's add: "Added: Embeddings and vector databases, any day. Use Plan something to add more." */
export const addedFromEmptyText = (title: string) => `${addedText(title, null)} Use Plan something to add more.`;

/** The Dialog's sub line: "For 14 to 20 Dec. 8 of 15 planned." */
export const dialogSubLine = (label: string, entries: number) => `For ${label}. ${n(entries)} of ${n(PLAN_WEEK_MAX)} planned.`;

/** "12 items found", "1 item found", "No items found". */
export const foundText = (count: number) => (count === 0 ? "No items found" : `${plural(count, "item", "items")} found`);

export const PICK_SHOWN_MAX = 50;
export const PICK_GROUP_MAX = 8;

/** "Showing 50 of 132. Type more to narrow it down." */
export const showingText = (shown: number, total: number) => `Showing ${n(shown)} of ${n(total)}. Type more to narrow it down.`;

/** `No items match “vectr”.` */
export const noMatchText = (query: string) => `No items match “${query.trim()}”.`;

const words = (query: string) => query.toLocaleLowerCase("en-GB").split(/\s+/).filter(Boolean);

/** Whether every word of `query`, in any order, is in the item's title or place line (ignoring case). */
export function matchesPick(item: Pick<PlanPickItem, "title" | "place">, query: string): boolean {
  const text = `${item.title} ${item.place}`.toLocaleLowerCase("en-GB");
  return words(query).every((w) => text.includes(w));
}

const startedFirst = (a: PlanPickItem, b: PlanPickItem) => Date.parse(a.startedAt ?? "") - Date.parse(b.startedAt ?? "");
const starredLatestFirst = (a: PlanPickItem, b: PlanPickItem) => Date.parse(b.starredAt ?? "") - Date.parse(a.starredAt ?? "");

/**
 * The search's list: every match, In progress items first (oldest start first), then starred ones
 * (most recent first), then the rest in menu and content order; at most 50 shown.
 */
export function searchPicks(items: readonly PlanPickItem[], query: string): { shown: PlanPickItem[]; total: number } {
  const matches = items.filter((i) => matchesPick(i, query));
  const started = matches.filter((i) => i.inProgress).sort(startedFirst);
  const starred = matches.filter((i) => !i.inProgress && i.starred).sort(starredLatestFirst);
  const rest = matches.filter((i) => !i.inProgress && !i.starred);
  return {
    shown: [...started, ...starred, ...rest].slice(0, PICK_SHOWN_MAX),
    total: matches.length,
  };
}

/** With the search empty: "In progress" (oldest start first) and "Starred" (most recent first), up to 8 each, done items left out, each item once. */
export function pickGroups(items: readonly PlanPickItem[]): {
  inProgress: PlanPickItem[];
  starred: PlanPickItem[];
} {
  const open = items.filter((i) => !i.done);
  return {
    inProgress: open
      .filter((i) => i.inProgress)
      .sort(startedFirst)
      .slice(0, PICK_GROUP_MAX),
    starred: open
      .filter((i) => i.starred && !i.inProgress)
      .sort(starredLatestFirst)
      .slice(0, PICK_GROUP_MAX),
  };
}

/** The empty week's place line: "Roadmap · Phase 2 · In progress", "Reading · Paper · Starred". */
export const suggestionPlace = (item: Pick<PlanPickItem, "place" | "inProgress">) => `${item.place} · ${item.inProgress ? "In progress" : "Starred"}`;

/**
 * Where focus goes after a picker row's "Add" turns into "Added" (or a reason): the next row that
 * still has an Add, else the previous one, else null (the search field).
 */
export function nextAddable(ids: readonly string[], addable: ReadonlySet<string>, fromId: string): string | null {
  const at = ids.indexOf(fromId);
  if (at < 0) return null;
  for (let i = at + 1; i < ids.length; i++) if (addable.has(ids[i])) return ids[i];
  for (let i = at - 1; i >= 0; i--) if (addable.has(ids[i])) return ids[i];
  return null;
}

// =====================================================================================
// Carry-over (15.8)

/** The banner: "3 entries from last week aren't done. Move them to this week?" */
export const carryBannerText = (count: number) =>
  count === 1 ? "1 entry from last week isn't done. Move it to this week?" : `${n(count)} entries from last week aren't done. Move them to this week?`;

/** "Move them", or "Move it" for one. */
export const carryMoveLabel = (count: number) => (count === 1 ? "Move it" : "Move them");

/**
 * The result banner after a move: "Moved 2 entries to this week.", then what was skipped ("1 was
 * skipped because it's done or already planned.") and what didn't fit ("1 didn't fit: a week holds
 * at most 15."), both when both happened.
 */
export function carryResultText(r: { moved: number; skipped: number; overLimit: number }): string {
  if (r.moved === 0) return "Nothing was moved: those entries are done or already planned this week.";
  const parts = [`Moved ${plural(r.moved, "entry", "entries")} to this week.`];
  if (r.skipped > 0)
    parts.push(`${n(r.skipped)} ${r.skipped === 1 ? "was skipped because it's" : "were skipped because they're"} done or already planned.`);
  if (r.overLimit > 0) parts.push(`${n(r.overLimit)} didn't fit: a week holds at most ${n(PLAN_WEEK_MAX)}.`);
  return parts.join(" ");
}

/**
 * Not in the spec's tables: "Move them", a move from "Choose…" or "Not now" pressed after the
 * person's Monday midnight (the server refuses a week that isn't this one any more, `invalid` with
 * field "week"). Shown as the result banner while the page loads the new week.
 */
export const CARRY_WEEK_CHANGED = "A new week started while this page was open, so nothing was moved. Showing the new week.";

/** Whether an action's answer is the refusal of a week that has turned (`invalid`, field "week"). */
export const isWeekTurned = (error: { code: string; field?: string }) => error.code === "invalid" && error.field === "week";

/**
 * The Choose Dialog's rows (design spec 15.8): the entries that can move and those planned this week
 * meanwhile (`planned`: shown unticked and disabled with "Already planned this week"), together in
 * last week's day order, then "Any day".
 */
export function chooseRows(carryOver: Pick<PlanCarryOver, "entries" | "planned">): { entry: PlanEntryView; planned: boolean }[] {
  const rows = [...carryOver.entries.map((entry) => ({ entry, planned: false })), ...carryOver.planned.map((entry) => ({ entry, planned: true }))];
  return rows.sort((a, b) => byPlanOrder(a.entry, b.entry));
}

/** The Choose Dialog's button: "Move 2 entries", "Move 1 entry", "Move entries" (none ticked). */
export const chooseButtonLabel = (ticked: number) => (ticked === 0 ? "Move entries" : `Move ${plural(ticked, "entry", "entries")}`);

/** The room line, only when more are ticked than fit: "This week has room for 2 more." / "… has no room left: it holds at most 15." */
export function roomLine(room: number, ticked: number): string | null {
  if (ticked <= room) return null;
  return room === 0 ? `This week has no room left: it holds at most ${n(PLAN_WEEK_MAX)}.` : `This week has room for ${n(room)} more.`;
}

/** The error when moving more than fit: "This week has room for 2 more entries. Untick 1, then move them." */
export const roomError = (room: number, ticked: number) =>
  room === 0
    ? `This week has no room left: it holds at most ${n(PLAN_WEEK_MAX)}.`
    : `This week has room for ${plural(room, "more entry", "more entries")}. Untick ${n(ticked - room)}, then move them.`;

// =====================================================================================
// Home (15.10)

/** "3 of 7 planned done this week." */
export const homeSub = (done: number, planned: number) => `${n(done)} of ${n(planned)} planned done this week.`;

/** "Today, Wed 16 Dec". */
export const homeTodayKicker = (date: string) => `Today, ${formatWeekdayDate(date)}`;

/** "and 2 more today · ", or "" with none more. */
export const homeMore = (more: number) => (more > 0 ? `and ${n(more)} more today · ` : "");

/** The link's name: "Go to Weekly plan, 3 of 7 done". */
export const homeLinkName = (done: number, planned: number) => `${PLAN_COPY.homeLink}, ${n(done)} of ${n(planned)} done`;
