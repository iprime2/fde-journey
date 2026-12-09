// lib/log-view.ts (M10, design spec 13): the learning log's words and arrangements, against the
// copy of 13.6 to 13.16. Pure; made-up topics only.
import { describe, expect, it } from "vitest";
import type { LogOverview, LogTopicRow, WeakAreaRow } from "@/lib/log";
import {
  EMPTY_LOG_FILTER,
  LOG_COPY,
  addedTopicText,
  backdatedLine,
  confidenceLine,
  deleteDialog,
  dialogSub,
  dueFact,
  filterLog,
  historyRow,
  homeLinkName,
  isLogFilterActive,
  learnedTitle,
  logEmptyState,
  logFilterFromParams,
  logFilterFromRecord,
  logFilterSearch,
  logNavCount,
  logNavName,
  logShownLine,
  moreDueText,
  noRevisionsLine,
  nothingDueLine,
  notesCount,
  parseLogStatus,
  pickerOptions,
  pickerSections,
  revisionEffectLine,
  revisionSavedText,
  stageChip,
  topicDueLine,
  unavailableItemLine,
  weakAreaMeta,
} from "@/lib/log-view";
import type { MarkableItem } from "@/lib/marks";

const TODAY = "2026-12-09";

const topic = (over: Partial<LogTopicRow> = {}): LogTopicRow => ({
  id: "t",
  name: "Reranking",
  itemId: null,
  firstLearned: "2026-12-01",
  confidence: null,
  stage: 0,
  nextRevision: "2026-12-12",
  learnedOn: null,
  source: "app",
  notes: "",
  hasOpenWeakArea: false,
  revisionCount: 0,
  latestRevision: null,
  earliestRevision: null,
  createdAt: "2026-12-01T00:00:00.000Z",
  updatedAt: "2026-12-01T00:00:00.000Z",
  ...over,
});
const weak = (over: Partial<WeakAreaRow> = {}): WeakAreaRow => ({
  id: "w",
  text: "Recall vs precision",
  topicId: null,
  topicName: null,
  openedOn: "2026-12-03",
  resolvedOn: null,
  source: "app",
  createdAt: "2026-12-03T00:00:00.000Z",
  updatedAt: "2026-12-03T00:00:00.000Z",
  ...over,
});

describe("stages, due lines and counts", () => {
  it("chips by stage, and Learned", () => {
    expect(stageChip(topic({ stage: 0 }))).toBe("3-day");
    expect(stageChip(topic({ stage: 1 }))).toBe("7-day");
    expect(stageChip(topic({ stage: 2 }))).toBe("21-day");
    expect(stageChip(topic({ stage: 2, nextRevision: null }))).toBe("Learned");
  });

  it("words the due line as Jobs does, and Learned with its date", () => {
    expect(topicDueLine(topic({ nextRevision: "2026-12-08" }), TODAY)).toEqual({ text: "Overdue by 1 day", tone: "danger" });
    expect(topicDueLine(topic({ nextRevision: "2026-11-27" }), TODAY)).toEqual({ text: "Overdue by 12 days", tone: "danger" });
    expect(topicDueLine(topic({ nextRevision: TODAY }), TODAY)).toEqual({ text: "Due today", tone: "strong" });
    expect(topicDueLine(topic({ nextRevision: "2026-12-10" }), TODAY)).toEqual({ text: "Due tomorrow", tone: "strong" });
    expect(topicDueLine(topic({ nextRevision: "2026-12-12" }), TODAY)).toEqual({ text: "Due Sat 12 Dec", tone: "muted" });
    expect(topicDueLine(topic({ nextRevision: "2027-01-04" }), TODAY)).toEqual({ text: "Due Mon 4 Jan 2027", tone: "muted" });
    expect(topicDueLine(topic({ nextRevision: null, learnedOn: "2026-12-04" }), TODAY)).toEqual({ text: "Learned on 4 Dec", tone: "muted" });
    expect(topicDueLine(topic({ nextRevision: null, learnedOn: "2025-12-04" }), TODAY).text).toBe("Learned on 4 Dec 2025");
  });

  it("the summary, the menu count, confidence and the folds", () => {
    expect(dueFact({ due: 3, overdue: 1 })).toBe("3 (1 overdue)");
    expect(dueFact({ due: 3, overdue: 0 })).toBe("3");
    expect(logNavCount(0)).toBeNull();
    expect(logNavCount(null)).toBeNull();
    expect(logNavCount(3)).toBe(3);
    expect(logNavName(3)).toBe("Log, 3 due");
    expect(logNavName(0)).toBe("Log");
    expect(confidenceLine(4)).toBe("Confidence 4 of 5");
    expect(confidenceLine(null)).toBeNull();
    expect(learnedTitle(12)).toBe("Learned (12)");
    expect(nothingDueLine([topic()])).toBe("Nothing due today. Next up: Reranking, Sat 12 Dec.");
    expect(nothingDueLine([])).toBe("Nothing due today.");
    expect(weakAreaMeta(weak({ topicName: "Reranking" }))).toBe("Opened 3 Dec · Topic: Reranking");
    expect(weakAreaMeta(weak({ resolvedOn: "2026-12-08" }))).toBe("Opened 3 Dec · Resolved 8 Dec");
    expect(notesCount("a".repeat(312))).toBe("312 of 2,000 characters");
  });
});

describe("the Record revision Dialog and its results", () => {
  it("says what each result does, from the topic's stage and the chosen date", () => {
    expect(dialogSub(topic({ stage: 1 }))).toBe("Reranking · now on the 7-day stage");
    expect(revisionEffectLine(0, "good", "2026-12-09")).toBe("Moves to the 7-day stage. Next revision: Wed 16 Dec.");
    expect(revisionEffectLine(1, "good", "2026-12-09")).toBe("Moves to the 21-day stage. Next revision: Wed 30 Dec.");
    expect(revisionEffectLine(2, "good", "2026-12-09")).toBe("Marks it learned. No more revisions.");
    expect(revisionEffectLine(0, "shaky", "2026-12-09")).toBe("Stays at the 3-day stage. Next revision: Sat 12 Dec.");
    expect(revisionEffectLine(1, "missed", "2026-12-09")).toBe("Back to the 3-day stage. Next revision: Sat 12 Dec.");
    expect(revisionEffectLine(0, "missed", "2026-12-09")).toBe("Stays at the 3-day stage. Next revision: Sat 12 Dec.");
    expect(backdatedLine("2026-12-10", "2026-12-11")).toBe("This is earlier than your last revision (11 Dec), so it's added to the history without changing the schedule.");
    expect(backdatedLine("2026-12-11", "2026-12-11")).toBeNull();
    expect(backdatedLine("2026-12-01", null)).toBeNull();
  });

  it("words the saved revision", () => {
    expect(revisionSavedText("good", { topic: topic({ nextRevision: "2026-12-30" }), moved: true, weakArea: null })).toBe("Recorded Good for Reranking. Next revision: Wed 30 Dec.");
    expect(revisionSavedText("good", { topic: topic({ nextRevision: null }), moved: true, weakArea: null })).toBe("Recorded Good for Reranking. It's learned: no more revisions.");
    expect(revisionSavedText("missed", { topic: topic(), moved: true, weakArea: { text: "Reranking" } })).toBe(
      "Recorded Missed for Reranking. Next revision: Sat 12 Dec. Added “Reranking” to your weak areas.",
    );
    expect(revisionSavedText("shaky", { topic: topic(), moved: false, weakArea: null })).toBe(
      "Added to the history of Reranking. The schedule didn't change, because a later revision is already recorded.",
    );
    expect(addedTopicText(topic({ name: "Chunking strategies" }), TODAY)).toBe("Added Chunking strategies. First revision: Sat 12 Dec.");
    expect(addedTopicText(topic({ name: "Chunking strategies", nextRevision: "2026-12-08" }), TODAY)).toBe("Added Chunking strategies. It's due for revision today.");
  });
});

describe("the topic page", () => {
  it("history rows, the empty history and the Delete Dialog", () => {
    expect(historyRow({ revisedOn: "2026-12-04", result: "shaky", score: 1, outOf: 3, note: "Mixed up overlap and size", source: "claude", createdAt: "" })).toEqual({
      result: "Shaky · 1 of 3",
      date: "4 Dec 2026",
      note: "Mixed up overlap and size",
      spoken: "Shaky, 1 of 3, 4 Dec 2026, Mixed up overlap and size",
      claude: true,
    });
    expect(historyRow({ revisedOn: "2026-12-04", result: "good", score: null, outOf: null, note: "", source: "app", createdAt: "" }).spoken).toBe("Good, 4 Dec 2026");
    expect(noRevisionsLine("2026-12-12")).toBe("No revisions yet. The first one is due Sat 12 Dec.");
    expect(deleteDialog(topic({ name: "Chunking strategies", revisionCount: 4 }), 1)).toEqual({
      title: "Delete Chunking strategies?",
      body: "This deletes the topic and its 4 revisions for good. A weak area tied to it stays, without the link. It can't be undone.",
    });
    expect(deleteDialog(topic({ revisionCount: 1 }), 0).body).toBe("This deletes the topic and its 1 revision for good. It can't be undone.");
    expect(deleteDialog(topic(), 0).body).toBe("This deletes the topic for good. It can't be undone.");
  });

  it("Home's foot line", () => {
    expect(moreDueText(5, 3)).toBe("and 2 more · ");
    expect(moreDueText(3, 3)).toBe("");
    expect(homeLinkName(5)).toBe("Go to Learning log, 5 due");
    expect(LOG_COPY.homeHref).toBe("/log?status=due");
  });
});

describe("search and filter (13.10)", () => {
  const log: Pick<LogOverview, "due" | "upcoming" | "learned" | "weakAreas"> = {
    due: [topic({ id: "d1", name: "Due one", nextRevision: "2026-12-08", hasOpenWeakArea: true }), topic({ id: "d2", name: "Due by Claude", nextRevision: TODAY, source: "claude" })],
    upcoming: [topic({ id: "u1", name: "Later", notes: "About RAG evaluation" })],
    learned: [topic({ id: "l1", name: "Learned one", nextRevision: null, stage: 2, learnedOn: "2026-12-04" })],
    weakAreas: { open: [weak({ id: "w1", text: "Open gap" }), weak({ id: "w2", text: "Claude gap", source: "claude" })], resolved: [weak({ id: "w3", text: "Old RAG gap", resolvedOn: "2026-12-05" })] },
  };
  const ids = (f: ReturnType<typeof filterLog>) => ({
    due: f.due.map((t) => t.id),
    upcoming: f.upcoming.map((t) => t.id),
    learned: f.learned.map((t) => t.id),
    open: f.weakOpen.map((w) => w.id),
    resolved: f.weakResolved.map((w) => w.id),
  });

  it("reads and writes the address", () => {
    expect(parseLogStatus("due")).toBe("due");
    expect(parseLogStatus("nope")).toBe("all");
    expect(logFilterFromRecord({ q: ["rag", "x"], status: "claude" })).toEqual({ q: "rag", status: "claude" });
    expect(logFilterFromParams(new URLSearchParams("status=weak"))).toEqual({ q: "", status: "weak" });
    expect(logFilterSearch({ q: " rag ", status: "due" }, "?x=1")).toBe("?x=1&q=rag&status=due");
    expect(logFilterSearch(EMPTY_LOG_FILTER, "?q=a&status=due")).toBe("");
    expect(isLogFilterActive(EMPTY_LOG_FILTER)).toBe(false);
    expect(isLogFilterActive({ q: "", status: "learned" })).toBe(true);
  });

  it("keeps the rows of the 13.10 table for each filter", () => {
    expect(ids(filterLog(log, EMPTY_LOG_FILTER))).toEqual({ due: ["d1", "d2"], upcoming: ["u1"], learned: ["l1"], open: ["w1", "w2"], resolved: ["w3"] });
    expect(ids(filterLog(log, { q: "", status: "due" }))).toEqual({ due: ["d1", "d2"], upcoming: [], learned: [], open: [], resolved: [] });
    expect(ids(filterLog(log, { q: "", status: "weak" }))).toEqual({ due: ["d1"], upcoming: [], learned: [], open: ["w1", "w2"], resolved: [] });
    const learned = filterLog(log, { q: "", status: "learned" });
    expect(ids(learned)).toEqual({ due: [], upcoming: [], learned: ["l1"], open: [], resolved: [] });
    expect(learned.openLearned).toBe(true);
    expect(ids(filterLog(log, { q: "", status: "claude" }))).toEqual({ due: ["d2"], upcoming: [], learned: [], open: ["w2"], resolved: [] });
  });

  it("searches names and notes (and weak area text), opening the folds that match", () => {
    const rag = filterLog(log, { q: "RAG", status: "all" });
    expect(ids(rag)).toEqual({ due: [], upcoming: ["u1"], learned: [], open: [], resolved: ["w3"] });
    expect(rag.openResolved).toBe(true);
    expect(logShownLine(rag.topicsShown, rag.weakShown)).toBe("1 topic and 1 weak area shown");
    expect(logShownLine(4, 0)).toBe("4 topics shown");
    expect(logShownLine(4, 2)).toBe("4 topics and 2 weak areas shown");
    expect(filterLog(log, { q: "learned", status: "all" }).openLearned).toBe(true);
  });

  it("says why nothing shows", () => {
    const none = { topicsShown: 0, weakShown: 0 };
    expect(logEmptyState({ topicsShown: 1, weakShown: 0 }, EMPTY_LOG_FILTER)).toBeNull();
    expect(logEmptyState(none, { q: "", status: "due" })).toEqual({ text: "Nothing is due today.", clear: false });
    expect(logEmptyState(none, { q: "", status: "weak" })).toEqual({ text: "No topics have an open weak area.", clear: false });
    expect(logEmptyState(none, { q: "", status: "learned" })?.text).toMatch(/^No learned topics yet\./);
    expect(logEmptyState(none, { q: "", status: "claude" })).toEqual({ text: "Nothing added by Claude yet.", clear: false });
    expect(logEmptyState(none, { q: "zzz", status: "due" })).toEqual({ text: "Nothing matches this search or filter.", clear: true });
  });
});

describe("the linked item picker", () => {
  const item = (id: string, group: MarkableItem["group"], title: string, insightsPlace: string): MarkableItem => ({ id, group, title, insightsPlace, page: "roadmap", homePlace: "", href: `/roadmap#item-${id}` });
  const items = [
    item("l2-1", "tasks", "Task A", "Phase 2"),
    item("r2-1-1", "resources", "Resource A", "Phase 2 · Task A"),
    item("pp1", "reading", "Paper A", "Paper"),
    item("bk1", "reading", "Book A", "Book"),
    item("k1", "career", "Career A", ""),
  ];

  it("lists sections in menu order and groups items as 13.9 says", () => {
    expect(pickerSections(items).map((s) => s.label)).toEqual(["Roadmap tasks", "Learning resources", "Reading", "Career"]);
    expect(pickerOptions(items, "resources")).toEqual([{ label: "Phase 2", options: [{ id: "r2-1-1", text: "Task A: Resource A" }] }]);
    expect(pickerOptions(items, "reading")).toEqual([
      { label: "Papers", options: [{ id: "pp1", text: "Paper A" }] },
      { label: "Books", options: [{ id: "bk1", text: "Book A" }] },
    ]);
    expect(pickerOptions(items, "career")).toEqual([{ label: "Career", options: [{ id: "k1", text: "Career A" }] }]);
    expect(unavailableItemLine("xr12")).toBe("Linked to an item that isn't available now (xr12).");
  });
});
