// The weekly plan's screen words and small rules (lib/plan-view.ts; design spec 15.3 to 15.17):
// the counts and goal lines, the week announcement, day summaries, entry lines, the picker's search
// and groups, carry-over's words, and Home's card. Made-up items and tasks only.
import { describe, expect, it } from "vitest";
import type { ActionError } from "@/lib/action-result";
import { PLAN_MESSAGES, type PlanAutoRow, type PlanEntryView, type PlanPickItem } from "@/lib/plan";
import {
  CARRY_WEEK_CHANGED,
  PLAN_COPY,
  addedFromEmptyText,
  addedText,
  anyDaySummary,
  carryBannerText,
  carryMoveLabel,
  carryResultText,
  chooseButtonLabel,
  chooseRows,
  countsLine,
  daySummary,
  dialogSubLine,
  editSub,
  entryPlace,
  entryTitle,
  foundText,
  goalText,
  homeCount,
  homeLinkName,
  isWeekTurned,
  matchesPick,
  movedWeekText,
  nextAddable,
  noMatchText,
  noteCounter,
  pickGroups,
  removedText,
  roomError,
  roomLine,
  savedText,
  searchPicks,
  showingText,
  suggestionPlace,
  unavailableLine,
  weekAnnouncement,
} from "@/lib/plan-view";

const entry = (over: Partial<PlanEntryView> = {}): PlanEntryView => ({
  id: "00000000-0000-4000-8000-000000000001",
  kind: "task",
  week: "2026-12-14",
  itemId: null,
  title: "Rewatch CMU lecture 3",
  item: null,
  available: "yes",
  day: 3,
  date: "2026-12-16",
  note: null,
  done: false,
  doneAt: null,
  movedToWeek: null,
  source: "app",
  createdAt: "2026-12-10T08:00:00.000Z",
  updatedAt: "2026-12-10T08:00:00.000Z",
  canTick: true,
  counted: true,
  ...over,
});

const pick = (id: string, over: Partial<PlanPickItem> = {}): PlanPickItem => ({
  id,
  title: `Item ${id}`,
  href: `/roadmap#item-${id}`,
  place: "Roadmap · Phase 2",
  group: "tasks",
  sectionLabel: "Roadmap tasks",
  inProgress: false,
  starred: false,
  done: false,
  startedAt: null,
  starredAt: null,
  doneAt: null,
  planned: false,
  reason: null,
  ...over,
});

const revision = (overdueDays: number): PlanAutoRow => ({
  kind: "revision",
  kicker: "Revision due",
  text: "Reranking",
  href: "/log/t1",
  detail: null,
  tone: null,
  extra: null,
  key: `revision-${overdueDays}`,
  date: "2026-12-16",
  day: 3,
  topicId: "t1",
  name: "Reranking",
  dueOn: "2026-12-14",
  overdueDays,
});

describe("the week bar", () => {
  it("counts planned entries, with moved ones apart, and hides with none", () => {
    expect(countsLine({ done: 3, planned: 8, moved: 0, entries: 8, max: 15, room: 7 })).toBe("3 of 8 planned done");
    expect(countsLine({ done: 3, planned: 8, moved: 2, entries: 10, max: 15, room: 5 })).toBe("3 of 8 planned done · 2 moved");
    expect(countsLine({ done: 0, planned: 0, moved: 0, entries: 0, max: 15, room: 15 })).toBeNull();
  });

  it("words the weekly goal", () => {
    expect(goalText({ goal: 8, done: 5, met: false, toGo: 3 })).toBe("Weekly goal: 5 of 8 done this week");
    expect(goalText({ goal: 8, done: 9, met: true, toGo: 0 })).toBe("Weekly goal: 9 of 8 done this week · goal met");
  });

  it("announces another week", () => {
    const counts = { done: 0, planned: 2, moved: 0, entries: 2, max: 15, room: 13 };
    expect(weekAnnouncement({ label: "21 to 27 Dec", tense: "future", counts })).toBe("Showing 21 to 27 Dec. 2 entries planned.");
    expect(weekAnnouncement({ label: "14 to 20 Dec", tense: "current", counts: { ...counts, planned: 0, entries: 0 } })).toBe(
      "Showing 14 to 20 Dec, this week. Nothing planned yet.",
    );
    expect(weekAnnouncement({ label: "7 to 13 Dec", tense: "past", counts: { ...counts, entries: 1 } })).toBe("Showing 7 to 13 Dec. 1 entry planned.");
  });
});

describe("days", () => {
  it("summarises a day in the spec's order, or says nothing is planned", () => {
    const cls: PlanAutoRow = { ...revision(0), kind: "class", kicker: "Scaler class", key: "c" } as unknown as PlanAutoRow;
    const job = { ...revision(0), kind: "job", key: "j" } as unknown as PlanAutoRow;
    expect(daySummary({ auto: [], entries: [], counts: { done: 0, planned: 0 } })).toBe("Nothing planned");
    expect(daySummary({ auto: [cls, revision(2), revision(0), job], entries: [entry(), entry(), entry()], counts: { done: 1, planned: 3 } })).toBe(
      "1 of 3 done · Scaler class · 2 revisions due (1 overdue) · 1 job step",
    );
    expect(daySummary({ auto: [revision(0)], entries: [], counts: { done: 0, planned: 0 } })).toBe("1 revision due");
    expect(daySummary({ auto: [], entries: [entry({ movedToWeek: "2026-12-21", counted: false })], counts: { done: 0, planned: 0 } })).toBe("1 moved");
  });

  it("summarises Any day", () => {
    expect(anyDaySummary([])).toBe("Nothing planned");
    expect(anyDaySummary([entry({ day: null }), entry({ day: null, done: true })])).toBe("1 of 2 done");
  });
});

describe("entry rows", () => {
  it("titles and places items and tasks", () => {
    expect(entryTitle(entry())).toBe("Rewatch CMU lecture 3");
    expect(entryTitle(entry({ kind: "item", title: null, itemId: "xr12" }))).toBe("An item that isn't available now (xr12)");
    expect(entryPlace(entry())).toBe("Task");
    const item = {
      id: "l2-1",
      title: "Chunking strategies",
      href: "/roadmap#item-l2-1",
      place: "Roadmap · Phase 2",
      group: "tasks" as const,
      sectionLabel: "Roadmap tasks",
    };
    expect(entryPlace(entry({ kind: "item", item }))).toBe("Roadmap · Phase 2");
    expect(editSub(entry({ kind: "item", title: "Chunking strategies", item }))).toBe("Chunking strategies · Roadmap · Phase 2");
  });

  it("says why an item has no tick", () => {
    expect(unavailableLine(entry({ available: "section-off" }))).toBe("Not shown: section off");
    expect(unavailableLine(entry({ available: "gone" }))).toBe("No longer available");
    expect(unavailableLine(entry())).toBeNull();
    expect(movedWeekText("2026-12-14")).toBe("the week of 14 Dec");
  });

  it("words the Edit Dialog's results", () => {
    expect(noteCounter(27)).toBe("27 of 300 characters");
    expect(savedText("Chunking strategies", false, 5)).toBe("Saved.");
    expect(savedText("Chunking strategies", true, 5)).toBe("Saved. Chunking strategies is now on Friday.");
    expect(savedText("Chunking strategies", true, null)).toBe("Saved. Chunking strategies is now on any day.");
    expect(removedText("Chunking strategies")).toBe("Removed Chunking strategies from this week.");
  });
});

describe("Plan something", () => {
  it("words adds, counts and results", () => {
    expect(addedText("Chunking strategies", 3)).toBe("Added: Chunking strategies, Wednesday.");
    expect(addedText("Rewatch CMU lecture 3", null)).toBe("Added: Rewatch CMU lecture 3, any day.");
    expect(addedFromEmptyText("Embeddings")).toBe("Added: Embeddings, any day. Use Plan something to add more.");
    expect(dialogSubLine("14 to 20 Dec", 8)).toBe("For 14 to 20 Dec. 8 of 15 planned.");
    expect([0, 1, 12].map(foundText)).toEqual(["No items found", "1 item found", "12 items found"]);
    expect(showingText(50, 132)).toBe("Showing 50 of 132. Type more to narrow it down.");
    expect(noMatchText(" vectr ")).toBe("No items match “vectr”.");
  });

  it("matches every word, in any order, in the title or the place, ignoring case", () => {
    const item = pick("l2-1", { title: "Chunking strategies", place: "Roadmap · Phase 2" });
    expect(matchesPick(item, "chunk")).toBe(true);
    expect(matchesPick(item, "phase CHUNKING")).toBe(true);
    expect(matchesPick(item, "chunking reading")).toBe(false);
  });

  it("lists In progress first (oldest start first), then starred (latest first), then content order, at most 50", () => {
    const items = [
      pick("a"),
      pick("b", { starred: true, starredAt: "2026-12-01T00:00:00Z" }),
      pick("c", { inProgress: true, startedAt: "2026-12-05T00:00:00Z" }),
      pick("d", { starred: true, starredAt: "2026-12-08T00:00:00Z" }),
      pick("e", { inProgress: true, startedAt: "2026-12-02T00:00:00Z", starred: true, starredAt: "2026-12-09T00:00:00Z" }),
    ];
    expect(searchPicks(items, "item").shown.map((i) => i.id)).toEqual(["e", "c", "d", "b", "a"]);
    const many = Array.from({ length: 60 }, (_, i) => pick(`x${i}`));
    expect(searchPicks(many, "item")).toMatchObject({ total: 60 });
    expect(searchPicks(many, "item").shown).toHaveLength(50);
  });

  it("puts an In progress item with no known start after the dated ones (M40)", () => {
    const items = [
      pick("a", { inProgress: true, startedAt: null }),
      pick("b", { inProgress: true, startedAt: "2026-12-05T00:00:00Z" }),
      pick("c", { inProgress: true, startedAt: null }),
      pick("d", { inProgress: true, startedAt: "2026-12-02T00:00:00Z" }),
    ];
    expect(searchPicks(items, "item").shown.map((i) => i.id)).toEqual(["d", "b", "a", "c"]);
    expect(pickGroups(items).inProgress.map((i) => i.id)).toEqual(["d", "b", "a", "c"]);
  });

  it("groups the empty search: In progress, then starred, done left out, each once, 8 at most", () => {
    const items = [
      pick("a", { inProgress: true, startedAt: "2026-12-05T00:00:00Z", starred: true, starredAt: "2026-12-06T00:00:00Z" }),
      pick("b", { starred: true, starredAt: "2026-12-01T00:00:00Z", done: true }),
      pick("c", { starred: true, starredAt: "2026-12-02T00:00:00Z" }),
      ...Array.from({ length: 10 }, (_, i) => pick(`s${i}`, { starred: true, starredAt: `2026-11-${String(10 + i).padStart(2, "0")}T00:00:00Z` })),
    ];
    const groups = pickGroups(items);
    expect(groups.inProgress.map((i) => i.id)).toEqual(["a"]);
    expect(groups.starred.map((i) => i.id)).toEqual(["c", "s9", "s8", "s7", "s6", "s5", "s4", "s3"]);
  });

  it("moves focus to the next Add, else the previous one, else nowhere", () => {
    const ids = ["a", "b", "c", "d"];
    expect(nextAddable(ids, new Set(["a", "d"]), "b")).toBe("d");
    expect(nextAddable(ids, new Set(["a"]), "c")).toBe("a");
    expect(nextAddable(ids, new Set(), "c")).toBeNull();
    expect(nextAddable(ids, new Set(["a"]), "zz")).toBeNull();
  });

  it("ends an empty week's suggestion with why it's there", () => {
    expect(suggestionPlace(pick("a", { inProgress: true }))).toBe("Roadmap · Phase 2 · In progress");
    expect(suggestionPlace(pick("a", { starred: true }))).toBe("Roadmap · Phase 2 · Starred");
  });
});

describe("carry-over", () => {
  it("asks, with Move it for one", () => {
    expect(carryBannerText(3)).toBe("3 entries from last week aren't done. Move them to this week?");
    expect(carryBannerText(1)).toBe("1 entry from last week isn't done. Move it to this week?");
    expect([carryMoveLabel(3), carryMoveLabel(1)]).toEqual(["Move them", "Move it"]);
  });

  it("says what moved", () => {
    expect(carryResultText({ moved: 3, skipped: 0, overLimit: 0 })).toBe("Moved 3 entries to this week.");
    expect(carryResultText({ moved: 1, skipped: 0, overLimit: 0 })).toBe("Moved 1 entry to this week.");
    expect(carryResultText({ moved: 2, skipped: 1, overLimit: 0 })).toBe("Moved 2 entries to this week. 1 was skipped because it's done or already planned.");
    expect(carryResultText({ moved: 2, skipped: 2, overLimit: 0 })).toBe("Moved 2 entries to this week. 2 were skipped because they're done or already planned.");
    expect(carryResultText({ moved: 2, skipped: 0, overLimit: 1 })).toBe("Moved 2 entries to this week. 1 didn't fit: a week holds at most 15.");
    expect(carryResultText({ moved: 0, skipped: 2, overLimit: 0 })).toBe("Nothing was moved: those entries are done or already planned this week.");
    // Both: what was skipped, then what didn't fit.
    expect(carryResultText({ moved: 2, skipped: 1, overLimit: 1 })).toBe(
      "Moved 2 entries to this week. 1 was skipped because it's done or already planned. 1 didn't fit: a week holds at most 15.",
    );
    expect(carryResultText({ moved: 1, skipped: 2, overLimit: 3 })).toBe(
      "Moved 1 entry to this week. 2 were skipped because they're done or already planned. 3 didn't fit: a week holds at most 15.",
    );
  });

  it("knows a press refused because the week turned, and says so", () => {
    const refused: ActionError = { code: "invalid", field: "week", message: PLAN_MESSAGES.carryWeek };
    expect(isWeekTurned(refused)).toBe(true);
    expect(isWeekTurned({ code: "invalid", field: "ids" })).toBe(false);
    expect(isWeekTurned({ code: "invalid" })).toBe(false);
    expect(isWeekTurned({ code: "failed" })).toBe(false);
    expect(CARRY_WEEK_CHANGED).toBe("A new week started while this page was open, so nothing was moved. Showing the new week.");
  });

  it("lists the Choose Dialog's entries in last week's day order, those planned meanwhile among them", () => {
    const at = (n: number, day: PlanEntryView["day"], createdAt: string) =>
      entry({ id: `00000000-0000-4000-8000-00000000000${n}`, day, createdAt, title: `Entry ${n}` });
    const anyDay = at(1, null, "2026-12-01T08:00:00.000Z");
    const tuesday = at(2, 2, "2026-12-02T08:00:00.000Z");
    const monday = at(3, 1, "2026-12-03T08:00:00.000Z");
    const tuesdayEarlier = at(4, 2, "2026-12-01T09:00:00.000Z");
    const rows = chooseRows({ entries: [tuesday, anyDay], planned: [monday, tuesdayEarlier] });
    expect(rows.map((r) => [r.entry.title, r.planned])).toEqual([
      ["Entry 3", true],
      ["Entry 4", true],
      ["Entry 2", false],
      ["Entry 1", false],
    ]);
    expect(chooseRows({ entries: [anyDay], planned: [] })).toEqual([{ entry: anyDay, planned: false }]);
  });

  it("words the Choose Dialog's button, room line and errors", () => {
    expect([0, 1, 2].map(chooseButtonLabel)).toEqual(["Move entries", "Move 1 entry", "Move 2 entries"]);
    expect(roomLine(2, 2)).toBeNull();
    expect(roomLine(2, 3)).toBe("This week has room for 2 more.");
    expect(roomLine(0, 1)).toBe("This week has no room left: it holds at most 15.");
    expect(roomError(2, 3)).toBe("This week has room for 2 more entries. Untick 1, then move them.");
    expect(roomError(1, 3)).toBe("This week has room for 1 more entry. Untick 2, then move them.");
  });
});

describe("Home's Today card", () => {
  it("words the plan link, its count and its name", () => {
    expect(PLAN_COPY.homeLink).toBe("Weekly plan");
    expect(homeCount(1, 5)).toBe("1/5");
    expect(homeLinkName(1, 5)).toBe("Weekly plan, 1 of 5 done this week");
    // Nothing that counts (every entry unavailable), or not known: no "0/0".
    expect(homeCount(0, 0)).toBe("");
    expect(homeLinkName(0, 0)).toBe("Weekly plan");
    expect(PLAN_COPY.homeFailed).toBe("Couldn't load today's plan. Refresh to try again.");
  });
});
