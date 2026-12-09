// What the learning log's screens say and show (M10, design spec 13): /log, the Record revision
// Dialog, the topic page /log/{id}, Home's "Revision due" card and the menu count. Pure functions,
// safe to import anywhere, client components included. The rules themselves (the schedule, the
// limits, the messages the server answers with, the page's orders and counts) live in lib/log.ts;
// this file words and arranges them with the exact copy of spec 13.16, 13.6 to 13.11.
import { formatDate, formatDayMonth, formatWeekdayDate } from "./dates";
import { problemsLine } from "./content-view";
import { cleanNotes } from "./jobs";
import { type DueTone, dueLine } from "./jobs-view";
import {
  LOG_LIMITS,
  LOG_OPEN_WEAK_MAX,
  LOG_REVISIONS_MAX,
  LOG_TOPICS_MAX,
  type LogOverview,
  type LogResult,
  type LogRevision,
  type LogStage,
  type LogTopicRow,
  type WeakAreaRow,
  STAGE_INTERVALS,
  isBackdated,
  nextRevision,
} from "./log";
import { GROUP_LABELS, type MarkGroup, type MarkableItem } from "./marks";

const n = (count: number) => count.toLocaleString("en-GB");

// =====================================================================================
// Copy (13.16)

export const LOG_COPY = {
  navLabel: "Log",
  title: "Learning log",
  description:
    "Topics you've learned and when to revise each one. Spaced revision: you revise a topic after 3 days, then 7, then 21, and a good result moves it to the next gap. Admins never see this.",
  // Summary and focus (13.3, 13.4)
  dueFact: "Due today",
  learnedFact: "Learned",
  openWeakFact: "Open weak areas",
  focusLabel: "Current focus",
  focusNotSet: "Not set.",
  focusEdit: "Edit",
  focusSet: "Set a focus",
  focusFieldLabel: "Current focus (optional)",
  focusHint: `What you're concentrating on, such as “RAG evaluation this week”. Up to ${n(LOG_LIMITS.focus)} characters. Claude sessions can see and change it.`,
  focusSave: "Save focus",
  focusSaved: "Current focus saved.",
  focusCleared: "Current focus cleared.",
  focusFailed: "Couldn't save the focus. Check your connection and try again.",
  cancel: "Cancel",
  saving: "Saving…",
  // Add topic (13.5)
  add: "Add topic",
  formTitle: "New topic",
  nameLabel: "Topic",
  nameHint: `A short name, such as “Chunking strategies”. Up to ${n(LOG_LIMITS.name)} characters.`,
  firstLearnedLabel: "First learned",
  firstLearnedHint: "Today, unless you learned it earlier.",
  itemLabel: "Linked item (optional)",
  itemHint: "An item this topic comes from, such as a roadmap task or a paper. It links from here to the item.",
  saveTopic: "Save topic",
  addDetails: "Add details",
  addFailed: "Couldn't save the topic. Check your connection and try again.",
  topicsLimitLine: `You have ${n(LOG_TOPICS_MAX)} topics, the most you can keep. Delete one you no longer need to add another.`,
  // Due (13.6)
  dueTitle: "Due for revision",
  dueSub: "Oldest first. Record how a quick self-quiz went.",
  record: "Record revision",
  // Record revision Dialog (13.6)
  dialogTitle: "Record revision",
  resultLegend: "How did it go?",
  resultLabels: { good: "Good", shaky: "Shaky", missed: "Missed" } as Record<LogResult, string>,
  addWeakArea: "Add as a weak area",
  weakAreaLabel: "Weak area",
  weakAreaShortHint: `Up to ${n(LOG_LIMITS.weakArea)} characters.`,
  dateLabel: "Date",
  dateHint: "Today, unless you revised on an earlier day.",
  scoreLegend: "Score (optional)",
  scoreHint: "If you answered questions: how many you got right, out of how many.",
  scoreOf: "of",
  scoreRight: "Right answers",
  scoreOutOf: "Out of",
  noteLabel: "Note (optional)",
  noteHint: `One line, such as “Mixed up recall and precision”. Up to ${n(LOG_LIMITS.revisionNote)} characters.`,
  saveRevision: "Save revision",
  revisionFailed: "Couldn't save the revision. Check your connection and try again.",
  // Topics, Learned (13.7)
  topicsTitle: "Topics",
  topicsSub: "Not due yet, soonest first. The chip shows the gap before the next revision.",
  learnedSub: "Off your revision lists. Open one and use Revise again to bring it back.",
  claudeChip: "Claude",
  learnedChip: "Learned",
  stagePrefix: "Stage: ",
  addedByPrefix: "Added by ",
  // Weak areas (13.8)
  weakTitle: "Weak areas",
  weakSub: "Things you keep getting wrong. Resolve one when it stops tripping you up.",
  resolve: "Resolve",
  reopen: "Reopen",
  noOpenWeak: "No open weak areas.",
  addWeak: "Add weak area",
  weakHint: `One line, such as “Mixing up recall and precision”. Up to ${n(LOG_LIMITS.weakArea)} characters.`,
  weakTopicLabel: "Topic (optional)",
  noTopic: "No topic",
  saveWeak: "Save weak area",
  resolveFailed: "Couldn't resolve this. Try again.",
  reopenFailed: "Couldn't reopen this. Try again.",
  weakLimitLine: `You have ${n(LOG_OPEN_WEAK_MAX)} open weak areas, the most you can keep. Resolve one to add another.`,
  // Toolbar and empties (13.10)
  searchPlaceholder: "Search log…",
  filterLabel: "Show",
  empty: "Nothing in your log yet. Add a topic you've just learned, and the app works out when to revise it: after 3 days, then 7, then 21.",
  noMatch: "Nothing matches this search or filter.",
  clear: "Clear search and filter",
  // Topic page (13.9)
  topicPageTitle: "Learning topic",
  back: "Learning log",
  facts: { firstLearned: "First learned", stage: "Stage", nextRevision: "Next revision", addedBy: "Added by" },
  revisionCard: "Revision",
  detailsCard: "Details",
  historyCard: "Revision history",
  historySub: "Oldest first. Only the latest revision sets the schedule.",
  historyLimitLine: `This topic has ${n(LOG_REVISIONS_MAX)} revisions, the most one topic can keep.`,
  reviseAgain: "Revise again",
  reviseAgainFailed: "Couldn't bring it back. Try again.",
  saveChanges: "Save changes",
  saved: "Saved.",
  topicGone: "This topic was deleted, so your changes weren't saved.",
  goToLog: "Go to Learning log",
  saveFailed: "Couldn't save your changes. Check your connection and try again.",
  loadSaved: "Load the saved version",
  loadedSaved: "Loaded the saved version. Your edits were discarded.",
  confidenceOptions: [
    { value: "", label: "Not set" },
    { value: "1", label: "1 (not sure)" },
    { value: "2", label: "2" },
    { value: "3", label: "3" },
    { value: "4", label: "4" },
    { value: "5", label: "5 (very sure)" },
  ],
  // Picker (13.9)
  pickerSection: "Section",
  pickerItem: "Item",
  pickerNone: "No linked item",
  pickerChoose: "Choose an item",
  chooseAnother: "Choose another",
  removeLink: "Remove the link",
  // Delete (13.9)
  deleteCard: "Delete topic",
  deleteText: "Deletes this topic and its revision history for good. Weak areas tied to it stay. It can't be undone.",
  deleteButton: "Delete",
  deleting: "Deleting…",
  alreadyDeleted: "That topic was already deleted.",
  deleteFailed: "Couldn't delete the topic. Nothing was deleted. Try again.",
  // Home (13.11)
  homeTitle: "Revision due",
  homeSub: "Topics to quiz yourself on today.",
  homeLink: "Go to Learning log",
  homeHref: "/log?status=due",
  // Settings (13.2, 13.16)
  keyCheckbox: "Can add to my learning log",
  keyCheckboxHint: "Lets Claude record topics, revision results and weak areas. It can't delete anything or change anything else. You can't turn this on later: make a new key instead.",
  keyReadOnly: "Read only",
  keyCanWrite: "Can add to your learning log",
  newKeyCanWrite: "This key can also add to your learning log.",
  hiddenBanner: "You've hidden the learning log from your menu.",
  hiddenBannerAction: "Turn it back on in Settings",
} as const;

// =====================================================================================
// Stages, due lines and counts

/** The stage chip: "3-day", "7-day", "21-day" (the gap before the next revision), or "Learned". */
export const stageChip = (t: Pick<LogTopicRow, "stage" | "nextRevision">) => (t.nextRevision === null ? LOG_COPY.learnedChip : `${STAGE_INTERVALS[t.stage]}-day`);

/** "the 7-day stage". */
const stageName = (stage: LogStage) => `the ${STAGE_INTERVALS[stage]}-day stage`;

/**
 * The due line of a topic (13.6), against `today` in the person's zone: "Overdue by 2 days"
 * (danger), "Due today", "Due tomorrow" (strong), "Due Sat 12 Dec" or "Due Mon 4 Jan 2027"
 * (muted); a Learned topic "Learned on 4 Dec" (muted; with the year when it isn't this year's).
 */
export function topicDueLine(t: Pick<LogTopicRow, "nextRevision" | "learnedOn">, today: string): { text: string; tone: DueTone } {
  if (t.nextRevision === null) {
    if (t.learnedOn === null) return { text: LOG_COPY.learnedChip, tone: "muted" };
    const sameYear = t.learnedOn.slice(0, 4) === today.slice(0, 4);
    return { text: `Learned on ${sameYear ? formatDayMonth(t.learnedOn) : formatDate(t.learnedOn)}`, tone: "muted" };
  }
  return dueLine(today, t.nextRevision);
}

/** The summary's "Due today" fact: "3", or "3 (1 overdue)". */
export const dueFact = (counts: Pick<LogOverview["counts"], "due" | "overdue">) => (counts.overdue > 0 ? `${n(counts.due)} (${n(counts.overdue)} overdue)` : n(counts.due));

/** The menu count: the number due, none at 0 or when unknown. */
export const logNavCount = (due: number | null | undefined): number | null => (typeof due === "number" && due > 0 ? due : null);

/** The menu entry's accessible name: "Log, 3 due", or "Log". */
export const logNavName = (due: number | null | undefined) => {
  const c = logNavCount(due);
  return c === null ? LOG_COPY.navLabel : `${LOG_COPY.navLabel}, ${n(c)} due`;
};

/** "Confidence 4 of 5", or null when not set. */
export const confidenceLine = (confidence: number | null) => (confidence === null ? null : `Confidence ${confidence} of 5`);

/** "Learned (12)". */
export const learnedTitle = (count: number) => `Learned (${n(count)})`;

/** "Resolved (2)". */
export const resolvedTitle = (count: number) => `Resolved (${n(count)})`;

/** The Due card's empty line: "Nothing due today. Next up: Reranking, Sat 12 Dec.", or just "Nothing due today." with nothing upcoming. */
export function nothingDueLine(upcoming: readonly Pick<LogTopicRow, "name" | "nextRevision">[]): string {
  const next = upcoming.find((t) => t.nextRevision !== null);
  return next ? `Nothing due today. Next up: ${next.name}, ${formatWeekdayDate(next.nextRevision!)}.` : "Nothing due today.";
}

/** "Opened 3 Dec · Topic: Reranking" / "Opened 3 Dec · Resolved 8 Dec". */
export function weakAreaMeta(w: Pick<WeakAreaRow, "openedOn" | "resolvedOn" | "topicName">): string {
  const parts = [`Opened ${formatDayMonth(w.openedOn)}`];
  if (w.resolvedOn !== null) parts.push(`Resolved ${formatDayMonth(w.resolvedOn)}`);
  else if (w.topicName !== null) parts.push(`Topic: ${w.topicName}`);
  return parts.join(" · ");
}

/** The live announcements of Resolve and Reopen: "Resolved: …" / "Reopened: …". */
export const weakToggledText = (resolved: boolean, text: string) => `${resolved ? "Resolved" : "Reopened"}: ${text}`;

// =====================================================================================
// Add topic and the Record revision Dialog

/** After "Add topic": "Added Chunking strategies. First revision: Sat 12 Dec." or "… It's due for revision today." */
export function addedTopicText(t: Pick<LogTopicRow, "name" | "nextRevision">, today: string): string {
  if (t.nextRevision === null || t.nextRevision <= today) return `Added ${t.name}. It's due for revision today.`;
  return `Added ${t.name}. First revision: ${formatWeekdayDate(t.nextRevision)}.`;
}

/** The Dialog's sub line: "{topic} · now on the 7-day stage". */
export const dialogSub = (t: Pick<LogTopicRow, "name" | "stage">) => `${t.name} · now on ${stageName(t.stage)}`;

/**
 * The effect line under each result (13.6), worked out from the topic's stage and the Date field
 * with the server's rules (lib/log.ts nextRevision): "Moves to the 7-day stage. Next revision: Wed
 * 16 Dec.", "Marks it learned. No more revisions.", "Stays at the 3-day stage. …", "Back to the
 * 3-day stage. …".
 */
export function revisionEffectLine(stage: LogStage, result: LogResult, date: string): string {
  const next = nextRevision(stage, result, date);
  if (next.nextRevision === null) return "Marks it learned. No more revisions.";
  const when = `Next revision: ${formatWeekdayDate(next.nextRevision)}.`;
  if (result === "good") return `Moves to ${stageName(next.stage)}. ${when}`;
  if (result === "missed" && stage !== 0) return `Back to ${stageName(0)}. ${when}`;
  return `Stays at ${stageName(next.stage)}. ${when}`;
}

/**
 * The line that replaces the three effect lines when the Date is before the latest revision:
 * "This is earlier than your last revision (11 Dec), so it's added to the history without changing
 * the schedule." Null when it isn't back-dated.
 */
export function backdatedLine(date: string, latestRevision: string | null): string | null {
  if (!isBackdated(date, latestRevision)) return null;
  return `This is earlier than your last revision (${formatDayMonth(latestRevision!)}), so it's added to the history without changing the schedule.`;
}

/**
 * The Due card's status line after a revision (13.6): "Recorded Good for Reranking. Next revision:
 * Wed 30 Dec.", "… It's learned: no more revisions.", plus " Added “Reranking” to your weak
 * areas." with a weak area; a back-dated one: "Added to the history of Reranking. The schedule
 * didn't change, because a later revision is already recorded."
 */
export function revisionSavedText(
  result: LogResult,
  saved: { topic: Pick<LogTopicRow, "name" | "nextRevision">; moved: boolean; weakArea: Pick<WeakAreaRow, "text"> | null },
): string {
  const name = saved.topic.name;
  if (!saved.moved) return `Added to the history of ${name}. The schedule didn't change, because a later revision is already recorded.`;
  const next = saved.topic.nextRevision === null ? "It's learned: no more revisions." : `Next revision: ${formatWeekdayDate(saved.topic.nextRevision)}.`;
  const weak = saved.weakArea ? ` Added “${saved.weakArea.text}” to your weak areas.` : "";
  return `Recorded ${LOG_COPY.resultLabels[result]} for ${name}. ${next}${weak}`;
}

/** The card line when the topic was deleted elsewhere: "Reranking was deleted in another tab or on another device." */
export const topicGoneText = (name: string) => `${name} was deleted in another tab or on another device.`;

/** After Revise again: "Back on your revision list. Next revision: Sat 12 Dec." */
export const revisedAgainText = (nextRevisionDate: string) => `Back on your revision list. Next revision: ${formatWeekdayDate(nextRevisionDate)}.`;

/** A Learned topic's Revision card: "Learned on 4 Dec 2026. It's off your revision lists." */
export const learnedCardText = (learnedOn: string) => `Learned on ${formatDate(learnedOn)}. It's off your revision lists.`;

/** "312 of 2,000 characters" under the notes. */
export const notesCount = (text: string) => `${n(cleanNotes(text).length)} of ${n(LOG_LIMITS.notes)} characters`;

// =====================================================================================
// The topic page: history and Delete

/** One history row (13.9): "Shaky · 1 of 3" and "4 Dec 2026", the note, and its screen-reader text. */
export function historyRow(r: LogRevision): { result: string; date: string; note: string; spoken: string; claude: boolean } {
  const score = r.score !== null && r.outOf !== null ? `${r.score} of ${r.outOf}` : null;
  const word = LOG_COPY.resultLabels[r.result];
  return {
    result: score ? `${word} · ${score}` : word,
    date: formatDate(r.revisedOn),
    note: r.note,
    spoken: [word, score, formatDate(r.revisedOn), r.note || null].filter(Boolean).join(", "),
    claude: r.source === "claude",
  };
}

/** The empty history: "No revisions yet. The first one is due Sat 12 Dec." */
export const noRevisionsLine = (nextRevisionDate: string | null) =>
  nextRevisionDate === null ? "No revisions yet." : `No revisions yet. The first one is due ${formatWeekdayDate(nextRevisionDate)}.`;

/** The Delete Dialog: title and body (13.9). */
export function deleteDialog(t: Pick<LogTopicRow, "name" | "revisionCount">, tiedWeakAreas: number): { title: string; body: string } {
  const what = t.revisionCount === 0 ? "the topic" : `the topic and its ${n(t.revisionCount)} ${t.revisionCount === 1 ? "revision" : "revisions"}`;
  const weak = tiedWeakAreas > 0 ? " A weak area tied to it stays, without the link." : "";
  return { title: `Delete ${t.name}?`, body: `This deletes ${what} for good.${weak} It can't be undone.` };
}

/** After Delete: "Deleted Chunking strategies." */
export const deletedText = (name: string) => `Deleted ${name}.`;

// =====================================================================================
// Home's card

/** The foot line before the link: "and 2 more · " with more than shown, else "". */
export const moreDueText = (total: number, shown: number) => (total > shown ? `and ${n(total - shown)} more · ` : "");

/** The foot link's accessible name: "Go to Learning log, 5 due". */
export const homeLinkName = (total: number) => `${LOG_COPY.homeLink}, ${n(total)} due`;

// =====================================================================================
// Search and filter (13.10): `?q=` and `?status=due|weak|learned|claude`

export const LOG_STATUSES = ["all", "due", "weak", "learned", "claude"] as const;
export type LogStatus = (typeof LOG_STATUSES)[number];

/** The filter select's options, in order. */
export const LOG_STATUS_LABELS: Record<LogStatus, string> = { all: "All topics", due: "Due", weak: "Weak area", learned: "Learned", claude: "Added by Claude" };

export interface LogFilter {
  q: string;
  status: LogStatus;
}

export const EMPTY_LOG_FILTER: LogFilter = { q: "", status: "all" };

export const parseLogStatus = (raw: string | null | undefined): LogStatus => ((LOG_STATUSES as readonly string[]).includes(raw ?? "") ? (raw as LogStatus) : "all");

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

/** From a page's `searchParams`. */
export const logFilterFromRecord = (sp: Record<string, string | string[] | undefined>): LogFilter => ({ q: first(sp.q) ?? "", status: parseLogStatus(first(sp.status)) });

/** From `useSearchParams()`. */
export const logFilterFromParams = (params: { get(name: string): string | null }): LogFilter => ({ q: params.get("q") ?? "", status: parseLogStatus(params.get("status")) });

export const isLogFilterActive = (f: LogFilter) => f.q.trim() !== "" || f.status !== "all";

/** The address's search part for a filter, keeping other parameters: "?q=rag&status=due", or "". */
export function logFilterSearch(f: LogFilter, currentSearch: string): string {
  const params = new URLSearchParams(currentSearch);
  const q = f.q.trim();
  if (q) params.set("q", q);
  else params.delete("q");
  if (f.status !== "all") params.set("status", f.status);
  else params.delete("status");
  const s = params.toString();
  return s ? `?${s}` : "";
}

const contains = (text: string, q: string) => text.toLowerCase().includes(q);
const topicMatches = (t: Pick<LogTopicRow, "name" | "notes">, q: string) => q === "" || contains(t.name, q) || contains(t.notes, q);

/** What the page shows for a filter: the four lists, whether to force the folds open, and the counts for the live line. */
export interface FilteredLog {
  due: LogTopicRow[];
  upcoming: LogTopicRow[];
  learned: LogTopicRow[];
  weakOpen: WeakAreaRow[];
  weakResolved: WeakAreaRow[];
  /** Open "Learned (N)": a search matched in it, or the Learned filter. */
  openLearned: boolean;
  /** Open "Resolved (N)": a search matched a resolved weak area. */
  openResolved: boolean;
  topicsShown: number;
  weakShown: number;
}

/** The table of 13.10: which rows each list keeps for a search text and a filter. */
export function filterLog(log: Pick<LogOverview, "due" | "upcoming" | "learned" | "weakAreas">, f: LogFilter): FilteredLog {
  const q = f.q.trim().toLowerCase();
  const keepTopic = (t: LogTopicRow) =>
    topicMatches(t, q) && (f.status === "all" || f.status === "due" || f.status === "learned" || (f.status === "weak" ? t.hasOpenWeakArea : t.source === "claude"));
  const keepWeak = (w: WeakAreaRow) => q === "" || contains(w.text, q);
  const due = f.status === "learned" ? [] : log.due.filter(keepTopic);
  const upcoming = f.status === "due" || f.status === "learned" ? [] : log.upcoming.filter(keepTopic);
  const learned = f.status === "due" ? [] : log.learned.filter(keepTopic);
  const showWeak = f.status === "all" || f.status === "weak" || f.status === "claude";
  const weakFilter = (w: WeakAreaRow) => keepWeak(w) && (f.status !== "claude" || w.source === "claude");
  const weakOpen = showWeak ? log.weakAreas.open.filter(weakFilter) : [];
  const weakResolved = showWeak && f.status !== "weak" ? log.weakAreas.resolved.filter(weakFilter) : [];
  return {
    due,
    upcoming,
    learned,
    weakOpen,
    weakResolved,
    openLearned: learned.length > 0 && (f.status === "learned" || q !== ""),
    openResolved: weakResolved.length > 0 && q !== "",
    topicsShown: due.length + upcoming.length + learned.length,
    weakShown: weakOpen.length + weakResolved.length,
  };
}

/** The live line: "4 topics shown", "1 topic shown", "4 topics and 2 weak areas shown". */
export function logShownLine(topics: number, weak: number): string {
  const t = `${n(topics)} ${topics === 1 ? "topic" : "topics"}`;
  if (weak === 0) return `${t} shown`;
  return `${t} and ${n(weak)} ${weak === 1 ? "weak area" : "weak areas"} shown`;
}

/**
 * The empty state when nothing on the page matches (13.10), with whether to offer "Clear search
 * and filter". Null when something matches.
 */
export function logEmptyState(shown: Pick<FilteredLog, "topicsShown" | "weakShown">, f: LogFilter): { text: string; clear: boolean } | null {
  if (shown.topicsShown + shown.weakShown > 0) return null;
  if (f.q.trim() === "") {
    if (f.status === "due") return { text: "Nothing is due today.", clear: false };
    if (f.status === "weak") return { text: "No topics have an open weak area.", clear: false };
    if (f.status === "learned") return { text: "No learned topics yet. A topic is learned after a Good revision at the 21-day stage.", clear: false };
    if (f.status === "claude") return { text: "Nothing added by Claude yet.", clear: false };
  }
  return { text: LOG_COPY.noMatch, clear: true };
}

// =====================================================================================
// The linked item picker (13.9)

/** The picker's Section options, in menu order. */
export const PICKER_GROUPS: readonly MarkGroup[] = ["tasks", "resources", "reading", "scaler", "certs", "courses", "projects", "career"];

/** The sections that have items to pick, in menu order, with their labels ("Roadmap tasks" …). */
export function pickerSections(items: readonly Pick<MarkableItem, "group">[]): { group: MarkGroup; label: string }[] {
  const present = new Set(items.map((i) => i.group));
  return PICKER_GROUPS.filter((g) => present.has(g)).map((g) => ({ group: g, label: GROUP_LABELS[g] }));
}

/** The `<optgroup>` an item goes in, and its option text. */
function pickerPlace(i: Pick<MarkableItem, "group" | "title" | "insightsPlace">): { label: string; text: string } {
  switch (i.group) {
    case "tasks":
    case "scaler":
    case "certs":
    case "projects":
      return { label: i.insightsPlace, text: i.title };
    case "resources": {
      // "Phase 2 · {task title}" → "Phase 2" and "{task title}: {resource title}".
      const at = i.insightsPlace.indexOf(" · ");
      return at < 0 ? { label: i.insightsPlace, text: i.title } : { label: i.insightsPlace.slice(0, at), text: `${i.insightsPlace.slice(at + 3)}: ${i.title}` };
    }
    case "reading":
      return { label: i.insightsPlace === "Book" ? "Books" : "Papers", text: i.title };
    case "courses":
    case "career":
      return { label: GROUP_LABELS[i.group], text: i.title };
  }
}

/** The Item select for a section: `<optgroup>`s in the items' order ("Phase 2", "Papers" …), each with its options. */
export function pickerOptions(items: readonly MarkableItem[], group: MarkGroup): { label: string; options: { id: string; text: string }[] }[] {
  const groups: { label: string; options: { id: string; text: string }[] }[] = [];
  for (const i of items) {
    if (i.group !== group) continue;
    const { label, text } = pickerPlace(i);
    let g = groups.find((x) => x.label === label);
    if (!g) groups.push((g = { label, options: [] }));
    g.options.push({ id: i.id, text });
  }
  return groups;
}

/** The line for a linked id the picker doesn't know: "Linked to an item that isn't available now (xr12)." */
export const unavailableItemLine = (id: string) => `Linked to an item that isn't available now (${id}).`;

/** The link under the picker: "Open: {title}", and its accessible name. */
export const openItemLink = (title: string) => ({ text: `Open: ${title}`, name: `Open the linked item: ${title}` });

/** "Fix the 2 problems above, then save again." */
export const fixProblemsLine = (count: number) => problemsLine(count, "save");
