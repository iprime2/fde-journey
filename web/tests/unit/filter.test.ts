import { describe, expect, it } from "vitest";
import {
  EMPTY_FILTER,
  type FilterEntry,
  STATUS_OPTIONS,
  computeVisibility,
  emptyKind,
  filterFromParams,
  filterFromRecord,
  filterKey,
  filterSearch,
  isFilterActive,
  matchesEntry,
  parseStatus,
  syncFromUrl,
} from "@/lib/filter";

const e = (id: string, text: string, extra: Partial<FilterEntry> = {}): FilterEntry => ({
  id,
  text: text.toLowerCase(),
  done: false,
  noted: false,
  starred: false,
  inProgress: false,
  section: "s1",
  ...extra,
});

describe("filter state in the URL", () => {
  it("accepts only known statuses", () => {
    expect(parseStatus("done")).toBe("done");
    expect(parseStatus("noted")).toBe("noted");
    expect(parseStatus("bogus")).toBe("all");
    expect(parseStatus(null)).toBe("all");
  });

  it("reads a page's searchParams, taking the first of repeated values", () => {
    expect(filterFromRecord({ q: ["rag", "x"], status: "open" })).toEqual({ q: "rag", status: "open" });
    expect(filterFromRecord({})).toEqual(EMPTY_FILTER);
  });

  it("reads URLSearchParams", () => {
    expect(filterFromParams(new URLSearchParams("q=qdrant&status=done"))).toEqual({ q: "qdrant", status: "done" });
  });

  it("writes only what is set and keeps other parameters", () => {
    expect(filterSearch({ q: "rag", status: "all" }, "")).toBe("?q=rag");
    expect(filterSearch({ q: "", status: "open" }, "?q=old")).toBe("?status=open");
    expect(filterSearch(EMPTY_FILTER, "?q=old&status=done")).toBe("");
    expect(filterSearch({ q: "a b", status: "done" }, "?x=1")).toBe("?x=1&q=a+b&status=done");
  });

  it("knows when a filter is active", () => {
    expect(isFilterActive(EMPTY_FILTER)).toBe(false);
    expect(isFilterActive({ q: "   ", status: "all" })).toBe(false);
    expect(isFilterActive({ q: "rag", status: "all" })).toBe(true);
    expect(isFilterActive({ q: "", status: "noted" })).toBe(true);
    expect(filterKey({ q: "a", status: "all" })).not.toBe(filterKey({ q: "a", status: "open" }));
  });
});

describe("matching", () => {
  it("matches case-insensitively and ignores surrounding spaces", () => {
    const row = e("l1-1", "Python for AI, FastAPI");
    expect(matchesEntry(row, { q: "  fastapi ", status: "all" })).toBe(true);
    expect(matchesEntry(row, { q: "qdrant", status: "all" })).toBe(false);
  });

  it("applies the status filter", () => {
    const done = e("a", "x", { done: true });
    const open = e("b", "x");
    const noted = e("c", "x", { noted: true });
    expect(matchesEntry(done, { q: "", status: "done" })).toBe(true);
    expect(matchesEntry(open, { q: "", status: "done" })).toBe(false);
    expect(matchesEntry(open, { q: "", status: "open" })).toBe(true);
    expect(matchesEntry(done, { q: "", status: "open" })).toBe(false);
    expect(matchesEntry(noted, { q: "", status: "noted" })).toBe(true);
    expect(matchesEntry(open, { q: "", status: "noted" })).toBe(false);
  });

  it("shows weekly notes under All items and With notes only", () => {
    const journal = e("journal", "weekly notes journal", { journal: true });
    expect(matchesEntry(journal, { q: "", status: "all" })).toBe(true);
    expect(matchesEntry(journal, { q: "", status: "noted" })).toBe(true);
    expect(matchesEntry(journal, { q: "", status: "open" })).toBe(false);
    expect(matchesEntry(journal, { q: "", status: "done" })).toBe(false);
    expect(matchesEntry(journal, { q: "blocker", status: "all" })).toBe(false);
  });
});

describe("visibility", () => {
  const entries: FilterEntry[] = [
    e("l2-1", "Embeddings and vector databases", { section: "phase-2" }),
    e("r2-1-1", "Vector Databases simply explained", { section: "phase-2", parent: "l2-1" }),
    e("r2-1-3", "Qdrant Beginner Course", { section: "phase-2", parent: "l2-1" }),
    e("l3-1", "FastAPI architecture", { section: "phase-3", done: true }),
    e("s1-1", "Your Playbook", { section: "mod-1", group: "core" }),
    e("s11-1", "Designing Your Cloud Network", { section: "mod-11", group: "elective" }),
  ];

  it("shows everything without a filter", () => {
    const v = computeVisibility(entries, EMPTY_FILTER);
    expect(v.items.size).toBe(entries.length);
    expect([...v.groups].sort()).toEqual(["core", "elective"]);
  });

  it("keeps a task visible, and its list open, when only a resource matches", () => {
    const v = computeVisibility(entries, { q: "qdrant", status: "all" });
    expect([...v.items].sort()).toEqual(["l2-1", "r2-1-3"]);
    expect(v.openParents.has("l2-1")).toBe(true);
    expect([...v.sections]).toEqual(["phase-2"]);
  });

  it("does not show a resource just because its task matches", () => {
    const v = computeVisibility(entries, { q: "embeddings", status: "all" });
    expect([...v.items]).toEqual(["l2-1"]);
    expect(v.openParents.size).toBe(0);
  });

  it("hides group labels with nothing under them", () => {
    const v = computeVisibility(entries, { q: "cloud", status: "all" });
    expect([...v.groups]).toEqual(["elective"]);
  });

  it("combines search and status", () => {
    const v = computeVisibility(entries, { q: "fastapi", status: "open" });
    expect(v.items.size).toBe(0);
    expect(v.sections.size).toBe(0);
  });

  it("explains an empty result", () => {
    const none = { anyNotes: false, anyDone: false };
    expect(emptyKind({ q: "", status: "noted" }, none)).toBe("no-notes");
    expect(emptyKind({ q: "", status: "noted" }, { anyNotes: true, anyDone: false })).toBe("no-match");
    expect(emptyKind({ q: "", status: "done" }, none)).toBe("no-done");
    expect(emptyKind({ q: "  ", status: "done" }, none)).toBe("no-done");
    expect(emptyKind({ q: "rag", status: "done" }, none)).toBe("no-match");
    expect(emptyKind({ q: "", status: "done" }, { anyNotes: false, anyDone: true })).toBe("no-match");
    expect(emptyKind({ q: "zzz", status: "all" }, none)).toBe("no-match");
  });
});

describe("In progress and Starred (M9, design spec 12.7)", () => {
  it("lists the options in the spec's order, with the new values in the URL", () => {
    expect(STATUS_OPTIONS.map((o) => o.label)).toEqual(["All items", "Not done", "In progress", "Done", "With notes", "Starred"]);
    expect(parseStatus("in-progress")).toBe("in-progress");
    expect(parseStatus("starred")).toBe("starred");
    expect(filterFromRecord({ status: "starred" })).toEqual({ q: "", status: "starred" });
    expect(filterSearch({ q: "", status: "in-progress" }, "")).toBe("?status=in-progress");
    expect(isFilterActive({ q: "", status: "starred" })).toBe(true);
  });

  it("matches rows by their saved state, with search, and never the weekly notes", () => {
    const started = e("a", "chunking", { inProgress: true });
    const starred = e("b", "hybrid search", { starred: true, done: true });
    const plain = e("c", "starred progress");
    const journal = e("journal", "weekly notes journal", { journal: true, noted: true });
    expect(matchesEntry(started, { q: "", status: "in-progress" })).toBe(true);
    expect(matchesEntry(starred, { q: "", status: "in-progress" })).toBe(false);
    expect(matchesEntry(starred, { q: "", status: "starred" })).toBe(true);
    expect(matchesEntry(started, { q: "", status: "starred" })).toBe(false);
    expect(matchesEntry(starred, { q: "hybrid", status: "starred" })).toBe(true);
    expect(matchesEntry(starred, { q: "chunk", status: "starred" })).toBe(false);
    // Search text never includes the states: "starred" in the title is just text.
    expect(matchesEntry(plain, { q: "", status: "starred" })).toBe(false);
    expect(matchesEntry(plain, { q: "", status: "in-progress" })).toBe(false);
    expect(matchesEntry(journal, { q: "", status: "starred" })).toBe(false);
    expect(matchesEntry(journal, { q: "", status: "in-progress" })).toBe(false);
  });

  it("keeps a task visible when only one of its resources is starred", () => {
    const entries = [
      e("l2-1", "Embeddings", { section: "phase-2" }),
      e("r2-1-1", "Vector databases", { section: "phase-2", parent: "l2-1", starred: true }),
      e("l2-2", "Hybrid search", { section: "phase-2" }),
    ];
    const v = computeVisibility(entries, { q: "", status: "starred" });
    expect([...v.items].sort()).toEqual(["l2-1", "r2-1-1"]);
    expect(v.openParents.has("l2-1")).toBe(true);
  });

  it("explains an empty result: nothing in progress or starred on the page, whatever the search", () => {
    const none = { anyNotes: false, anyDone: false, anyInProgress: false, anyStarred: false };
    expect(emptyKind({ q: "", status: "in-progress" }, none)).toBe("no-in-progress");
    expect(emptyKind({ q: "rag", status: "in-progress" }, none)).toBe("no-in-progress");
    expect(emptyKind({ q: "", status: "starred" }, none)).toBe("no-starred");
    expect(emptyKind({ q: "rag", status: "starred" }, none)).toBe("no-starred");
    // Left out counts as none.
    expect(emptyKind({ q: "", status: "starred" }, { anyNotes: true, anyDone: true })).toBe("no-starred");
    // Something matches the state but the search hides it: the usual message and its button.
    expect(emptyKind({ q: "zzz", status: "in-progress" }, { ...none, anyInProgress: true })).toBe("no-match");
    expect(emptyKind({ q: "zzz", status: "starred" }, { ...none, anyStarred: true })).toBe("no-match");
    // Other filters are unaffected by the new counts.
    expect(emptyKind({ q: "", status: "open" }, none)).toBe("no-match");
  });
});

describe("following the URL", () => {
  const k = (q: string) => filterKey({ q, status: "all" });

  it("does nothing when the URL has not changed", () => {
    expect(syncFromUrl({ seen: k("rag"), pending: [] }, k("rag"))).toBeNull();
  });

  it("does not follow the page's own writes, and drops each one (and older ones) as it lands", () => {
    const sync = { seen: k(""), pending: [k("r"), k("rag"), k("")] };
    expect(syncFromUrl(sync, k("r"))).toEqual({ sync: { seen: k("r"), pending: [k("rag"), k("")] }, follow: false });
    // The router can skip intermediate URLs: a later write landing clears the older ones too.
    expect(syncFromUrl(sync, k("rag"))).toEqual({ sync: { seen: k("rag"), pending: [k("")] }, follow: false });
  });

  it("follows Back, Forward or a link to the plain page", () => {
    expect(syncFromUrl({ seen: k("rag"), pending: [] }, k(""))).toEqual({ sync: { seen: k(""), pending: [] }, follow: true });
    // An earlier own write that already landed doesn't block returning to it later.
    const afterOwnWrite = syncFromUrl({ seen: k(""), pending: [k("kafka")] }, k("kafka"))!.sync;
    const afterLink = syncFromUrl(afterOwnWrite, k(""))!.sync;
    expect(syncFromUrl(afterLink, k("kafka"))?.follow).toBe(true);
  });
});
