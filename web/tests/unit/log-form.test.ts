// The learning log's forms in the browser (lib/log-form.ts; design spec 13.5, 13.6, 13.9, 13.10):
// the checks run before sending use the server's words, what each form sends, and focus order.
import { describe, expect, it } from "vitest";
import {
  REVISION_FIELDS,
  addTopicInput,
  addTopicProblems,
  editTopicInput,
  editTopicProblems,
  emptyAddTopic,
  emptyRevision,
  firstProblem,
  focusAfter,
  isFieldOf,
  revisionFieldOf,
  revisionInput,
  revisionProblems,
  sameEditTopicValues,
  toEditTopicValues,
} from "@/lib/log-form";

const TODAY = "2026-12-09";

describe("Add topic checks", () => {
  it("starts with today and no link, and needs a name only on save", () => {
    const v = emptyAddTopic(TODAY);
    expect(v).toEqual({ name: "", firstLearned: TODAY, itemId: "" });
    expect(addTopicProblems(v, TODAY)).toEqual({ name: "Add the topic's name." });
    expect(addTopicProblems(v, TODAY, { required: false })).toEqual({});
  });

  it("refuses long names, unreal and future dates with the server's words", () => {
    const long = "x".repeat(131);
    expect(addTopicProblems({ name: long, firstLearned: "2026-02-30", itemId: "" }, TODAY)).toEqual({
      name: "Topic names can be up to 120 characters. This has 131.",
      firstLearned: "Use a real date.",
    });
    expect(addTopicProblems({ name: "Reranking", firstLearned: "2026-12-10", itemId: "" }, TODAY)).toEqual({ firstLearned: "First learned can't be in the future." });
  });

  it("sends empty link as null", () => {
    expect(addTopicInput({ name: "Reranking", firstLearned: TODAY, itemId: "" })).toEqual({ name: "Reranking", firstLearned: TODAY, itemId: null });
    expect(addTopicInput({ name: "Reranking", firstLearned: TODAY, itemId: "l1-3" }).itemId).toBe("l1-3");
  });
});

describe("the topic page's checks", () => {
  const topic = {
    name: "Chunking strategies",
    itemId: null,
    firstLearned: "2026-12-01",
    nextRevision: "2026-12-07",
    confidence: 4,
    notes: "",
    earliestRevision: "2026-12-04",
  };

  it("round-trips the saved topic", () => {
    const v = toEditTopicValues(topic);
    expect(v).toEqual({ name: "Chunking strategies", itemId: "", firstLearned: "2026-12-01", nextRevision: "2026-12-07", confidence: "4", notes: "" });
    expect(sameEditTopicValues(v, { ...v })).toBe(true);
    expect(sameEditTopicValues(v, { ...v, notes: "x" })).toBe(false);
    expect(editTopicProblems(v, TODAY, topic)).toEqual({});
  });

  it("keeps an unchanged overdue date but refuses moving it into the past", () => {
    const v = toEditTopicValues(topic);
    expect(editTopicProblems({ ...v, nextRevision: "2026-12-08" }, TODAY, topic)).toEqual({ nextRevision: "Choose today or a later date." });
    expect(editTopicProblems({ ...v, nextRevision: TODAY }, TODAY, topic)).toEqual({});
  });

  it("refuses a first learned date after the first revision", () => {
    const v = toEditTopicValues(topic);
    expect(editTopicProblems({ ...v, firstLearned: "2026-12-05" }, TODAY, topic)).toEqual({ firstLearned: "First learned can't be after your first revision (4 Dec 2026)." });
  });

  it("doesn't check the next revision of a Learned topic, and counts notes", () => {
    const learned = { ...topic, nextRevision: null };
    const v = { ...toEditTopicValues(learned), notes: "n".repeat(2120) };
    expect(editTopicProblems(v, TODAY, learned)).toEqual({ notes: "Notes can be up to 2,000 characters. This has 2,120." });
    expect(editTopicInput(v)).toMatchObject({ nextRevision: null, itemId: null, confidence: "4" });
  });
});

describe("the Record revision Dialog's checks", () => {
  const empty = emptyRevision(TODAY, "Reranking");

  it("opens with no result, today and the topic's name as the weak area", () => {
    expect(empty).toMatchObject({ result: "", addWeak: false, weakArea: "Reranking", date: TODAY });
    expect(revisionProblems(empty, TODAY, "2026-12-01")).toEqual({ result: "Choose how it went." });
  });

  it("checks the date against today and first learned", () => {
    expect(revisionProblems({ ...empty, result: "good", date: "2026-12-10" }, TODAY, "2026-12-01")).toEqual({ date: "The date can't be in the future." });
    expect(revisionProblems({ ...empty, result: "good", date: "2026-11-30" }, TODAY, "2026-12-01")).toEqual({
      date: "The date can't be before you first learned this topic (1 Dec 2026).",
    });
  });

  it("wants both score numbers, out of 1 to 20, and the score up to it", () => {
    const base = { ...empty, result: "shaky" as const };
    expect(revisionProblems({ ...base, score: "2" }, TODAY, "2026-12-01")).toEqual({ outOf: "Fill in both numbers, such as 2 of 3, or leave both empty." });
    expect(revisionProblems({ ...base, score: "2" }, TODAY, "2026-12-01", { required: false })).toEqual({});
    expect(revisionProblems({ ...base, score: "2", outOf: "21" }, TODAY, "2026-12-01")).toEqual({ outOf: "The “out of” number can be from 1 to 20." });
    expect(revisionProblems({ ...base, score: "4", outOf: "3" }, TODAY, "2026-12-01")).toEqual({ score: "The score can be from 0 to 3." });
    expect(revisionProblems({ ...base, score: "2", outOf: "3" }, TODAY, "2026-12-01")).toEqual({});
  });

  it("checks and sends the weak area only for Missed with the box ticked", () => {
    const missed = { ...empty, result: "missed" as const, addWeak: true, weakArea: "" };
    expect(revisionProblems(missed, TODAY, "2026-12-01")).toEqual({ weakArea: "Add the weak area." });
    expect(revisionInput({ ...missed, weakArea: "Reranking" }).weakArea).toBe("Reranking");
    expect(revisionInput({ ...missed, result: "good", weakArea: "Reranking" }).weakArea).toBeNull();
    expect(revisionInput({ ...missed, addWeak: false, weakArea: "Reranking" }).weakArea).toBeNull();
    expect(revisionProblems({ ...missed, result: "good" }, TODAY, "2026-12-01")).toEqual({});
  });

  it("counts a long note", () => {
    expect(revisionProblems({ ...empty, result: "good", note: "n".repeat(1040) }, TODAY, "2026-12-01")).toEqual({
      note: "The note can be up to 1,000 characters. This has 1,040.",
    });
  });

  it("orders problems and maps the server's fields", () => {
    expect(firstProblem({ note: "x", date: "y" }, REVISION_FIELDS)).toBe("date");
    expect(firstProblem({}, REVISION_FIELDS)).toBeNull();
    expect(revisionFieldOf("outOf")).toBe("outOf");
    expect(revisionFieldOf("name")).toBeNull();
    expect(isFieldOf("score", REVISION_FIELDS)).toBe(true);
    expect(isFieldOf(undefined, REVISION_FIELDS)).toBe(false);
  });
});

describe("focus after a row leaves a list", () => {
  it("goes to the next row, else the previous, else nothing", () => {
    expect(focusAfter(["a", "b", "c"], "b")).toBe("c");
    expect(focusAfter(["a", "b", "c"], "c")).toBe("b");
    expect(focusAfter(["a"], "a")).toBeNull();
    expect(focusAfter(["a"], "z")).toBeNull();
  });
});
