import { describe, expect, it } from "vitest";
import { LABS } from "@/content/labs";
import { COURSES, COURSE_GROUPS, COURSE_PHASE_NAMES, COURSE_PHASE_SHORT_NAMES } from "@/content/courses";
import { STAGES } from "@/content/stages";
import { trackerContent as c } from "@/content/tracker-data";
import type { Resource, TrackerContent } from "@/content/types";
import { JOURNAL_ID, certTaskId, listItems, projectTaskId, scalerClassId } from "@/lib/ids";
import type { ProgressMap, ProgressRecord } from "@/lib/progress";
import {
  careerView,
  certsView,
  coursesView,
  filterEntries,
  journalEntry,
  projectsView,
  readingView,
  resourceMeta,
  resourceProgress,
  resourceTicks,
  roadmapView,
  CORE_CHIP,
  rowSearchText,
  scalerView,
  withResourceTick,
} from "@/lib/views";
import { startedOf } from "./support/started";

const empty: ProgressMap = new Map();
const rec = (patch: Partial<ProgressRecord>): ProgressRecord => ({
  done: false,
  note: "",
  link: "",
  doneAt: null,
  updatedAt: null,
  starredAt: null,
  startedAt: null,
  ...patch,
});
// Made-up example note from the design spec.
const NOTE = "Finished the quickstart. Next: try hybrid search on the sample set.";
const LINK = "https://example.com/demo";

const TODAY = "2026-11-25";

function allPageEntries(progress: ProgressMap) {
  return [
    ...filterEntries(roadmapView(c, progress, TODAY, LABS)),
    ...filterEntries(readingView(c, progress, TODAY)),
    ...filterEntries(scalerView(c, progress)),
    ...filterEntries(certsView(c, progress, startedOf(progress))),
    ...filterEntries(projectsView(c, progress)),
    ...filterEntries([careerView(c, progress).milestones]),
    ...filterEntries(coursesView(COURSES, COURSE_GROUPS, { full: COURSE_PHASE_NAMES, short: COURSE_PHASE_SHORT_NAMES }, progress)),
    journalEntry(careerView(c, progress).journalNote),
  ];
}

describe("pages show every item, under its tracker id", () => {
  it("cover exactly the tracker's ids and the courses, once each, retired ids left out (M23)", () => {
    const shown = allPageEntries(empty).map((e) => e.id);
    expect(new Set(shown).size).toBe(shown.length);
    // Without its stages the Roadmap has nowhere for l7-5's resources: they live under AIP-C01 step 1.
    const underStage = (id: string) => id.startsWith("r7-5-");
    // A retired task's labs hide with it (M24: lb3-9-1, lb3-9-2); its resources (r3-9-…) show under l6-5.
    const labOfRetired = (id: string) => /^lb\d+-\d+-\d+$/.test(id) && c.retired.includes(`l${id.slice(2).split("-").slice(0, 2).join("-")}`);
    const expected = listItems(c, COURSES, LABS)
      .map((i) => i.id)
      .filter((id) => !c.retired.includes(id) && !underStage(id) && !labOfRetired(id));
    expect(new Set(shown)).toEqual(new Set([...expected, JOURNAL_ID]));
    const withStages = filterEntries(roadmapView(c, empty, TODAY, LABS, undefined, undefined, { stages: STAGES, courses: COURSES, certs: true })).map((e) => e.id);
    expect(withStages.filter(underStage)).toEqual(listItems(c, COURSES, LABS).map((i) => i.id).filter(underStage));
    for (const id of c.retired) expect(withStages).not.toContain(id);
  });

  it("show each item with the tracker's title", () => {
    const titles = new Map(listItems(c, COURSES, LABS).map((i) => [i.id, i.title]));
    const rows = [
      ...roadmapView(c, empty, TODAY, LABS).flatMap((card) => card.rows.flatMap((r) => [r, ...(r.resources?.rows ?? []), ...(r.labs ?? [])])),
      ...readingView(c, empty, TODAY).flatMap((card) => card.rows),
      ...scalerView(c, empty).flatMap((card) => card.rows),
      ...certsView(c, empty, startedOf(empty)).flatMap((card) => card.rows),
      ...projectsView(c, empty).flatMap((card) => card.rows),
      ...careerView(c, empty).milestones.rows,
      ...coursesView(COURSES, COURSE_GROUPS, { full: COURSE_PHASE_NAMES, short: COURSE_PHASE_SHORT_NAMES }, empty).flatMap((card) => card.rows),
    ];
    for (const r of rows) expect(r.title, r.id).toBe(titles.get(r.id));
  });
});

describe("roadmap", () => {
  const cards = roadmapView(c, empty, TODAY, LABS);

  it("has one card per phase with the phase dates", () => {
    expect(cards.map((x) => x.key)).toEqual(c.phases.map((p) => `phase-${p.n}`));
    expect(cards[0].title).toBe("Phase 1 · Foundations");
    expect(cards[0].sub).toBe("24 Nov – 1 Dec 2026");
    expect(cards[0].chip).toEqual({ label: "This phase", variant: "now" });
    expect(cards[1].chip?.label).toBe("Upcoming");
  });

  it("attaches learning resources to their task, numbered from 1", () => {
    const task = cards[0].rows[0];
    expect(task.id).toBe("l1-1");
    expect(task.resources?.rows[0].id).toBe("r1-1-1");
    expect(task.resources?.rows[0].index).toBe("1.");
    expect(task.resources?.start).toBe(c.resources["l1-1"].start);
  });

  it("lets search find a task by its resources", () => {
    const task = cards[1].rows[0];
    expect(rowSearchText(task)).toContain("qdrant beginner course");
  });

  it("formats resource meta like the tracker", () => {
    expect(resourceMeta({ title: "t", url: "https://x", by: "Qdrant", type: "docs", length: "~20 min", level: "beginner", why: "" })).toBe(
      "Qdrant · Docs · ~20 min · Beginner",
    );
    expect(resourceMeta({ title: "t", url: "https://x", by: "Pinecone", type: "article", length: "", level: "intermediate", why: "" })).toBe(
      "Pinecone · Article · Intermediate",
    );
  });
});

describe("reading", () => {
  it("indexes papers by week and marks this week's", () => {
    const [papers] = readingView(c, empty, "2026-12-02");
    expect(papers.rows[0].index).toBe("Week of 30 Nov");
    expect(papers.rows[0].meta).toMatch(/· Core · This week$/);
    expect(papers.rows[2].meta).not.toContain("This week");
  });

  it("marks nothing before the first reading week", () => {
    const [papers] = readingView(c, empty, TODAY);
    expect(papers.rows.some((r) => r.meta?.includes("This week"))).toBe(false);
  });
});

describe("scaler", () => {
  it("numbers classes M{n}·{01} and opens the first unfinished module", () => {
    const cards = scalerView(c, empty);
    expect(cards[0].rows[0].index).toBe("M1·01");
    expect(cards[0].isCurrent).toBe(true);
    expect(cards[0].chip?.label).toBe("Current");
    expect(cards.filter((m) => m.kind === "core")).toHaveLength(10);
    expect(cards.filter((m) => m.kind === "elective")).toHaveLength(4);
  });

  it("moves to the next module once every class is done", () => {
    const progress = new Map(c.scaler[0].classes.map((_, j) => [scalerClassId(1, j), rec({ done: true })]));
    const cards = scalerView(c, progress);
    expect(cards[0].chip?.label).toBe("Complete");
    expect(cards[1].isCurrent).toBe(true);
  });
});

describe("certifications", () => {
  it("are in rank order but keep ids from their array position", () => {
    const cards = certsView(c, empty, startedOf(empty));
    expect(cards[0].title).toContain("AIF-C01");
    expect(cards[0].key).toBe("cert-0");
    const saa = cards.findIndex((x) => x.title.includes("SAA-C03"));
    expect(saa).toBe(1); // second in display order
    expect(cards[saa].key).toBe("cert-6");
    // Steps in display order (M23): SAA-C03 starts with its new step c7-5.
    expect(cards[saa].rows[0].id).toBe("c7-5");
    expect(cards[saa].rows.map((r) => r.id)).toEqual(["c7-5", "c7-6", "c7-1", "c7-3", "c7-7", "c7-8", "c7-4"]);
  });

  it("count as passed only when the exam step (the last in display order) is ticked (M23)", () => {
    expect(certsView(c, empty, startedOf(empty))[0].chip).toEqual({ label: "First", variant: "neutral" });
    // M9 (design spec 12.6): a step done (or In progress) shows "In progress" instead of the priority.
    const someDone = new Map([[certTaskId(0, 0), rec({ done: true })]]);
    expect(certsView(c, someDone, startedOf(someDone))[0].chip).toEqual({ label: "In progress", variant: "neutral" });
    const examDone = new Map([["c1-3", rec({ done: true })]]);
    expect(certsView(c, examDone, startedOf(examDone))[0].chip).toEqual({ label: "Passed", variant: "ok" });
    // c1-7 is the last stored step but a mock, not the exam.
    const mockDone = new Map([[certTaskId(0, 6), rec({ done: true })]]);
    expect(certsView(c, mockDone, startedOf(mockDone))[0].chip).toEqual({ label: "In progress", variant: "neutral" });
  });
});

describe("notes and search", () => {
  it("include a row's note and link in its search text and mark it noted", () => {
    const progress = new Map([[projectTaskId(0, 0), rec({ note: NOTE, link: LINK })]]);
    const entry = filterEntries(projectsView(c, progress)).find((e) => e.id === "p1-1");
    expect(entry?.noted).toBe(true);
    expect(entry?.text).toContain("hybrid search on the sample set");
    expect(entry?.text).toContain("example.com/demo");
  });

  it("give resources their task as parent", () => {
    const entry = filterEntries(roadmapView(c, empty, TODAY, LABS)).find((e) => e.id === "r1-1-1");
    expect(entry?.parent).toBe("l1-1");
    expect(entry?.section).toBe("phase-1");
  });

  it("only link https URLs", () => {
    const rows = roadmapView(c, empty, TODAY, LABS).flatMap((card) => card.rows.flatMap((r) => r.resources?.rows ?? []));
    for (const r of rows) expect(r.url?.startsWith("https://"), r.id).toBe(true);
  });
});

describe("a task's learning-resource progress (count and bar)", () => {
  const task = (progress: ProgressMap) => roadmapView(c, progress, TODAY, LABS)[0].rows.find((r) => r.id === "l1-2")!;
  const resources = (progress: ProgressMap) => resourceTicks(task(progress).resources!);

  it("starts from the saved progress, in list order, with an empty bar", () => {
    const list = resources(empty);
    expect(list.map((r) => r.id)).toEqual(Array.from({ length: c.resources["l1-2"].items.length }, (_, k) => `r1-2-${k + 1}`));
    expect(resourceProgress(list)).toMatchObject({ done: 0, total: list.length, percent: 0 });
  });

  it("counts the saved ticks and matches the task's resource count", () => {
    const progress = new Map([
      ["r1-2-1", rec({ done: true })],
      ["r1-2-4", rec({ done: true })],
      ["r1-2-5", rec({ note: NOTE })],
    ]);
    const list = resources(progress);
    const { done, total, percent } = resourceProgress(list);
    expect(done).toBe(2);
    expect(done).toBe(task(progress).resources!.done);
    expect(percent).toBeCloseTo((2 / total) * 100);
  });

  it("is full only when every resource is done", () => {
    const ids = resources(empty).map((r) => r.id);
    const allButOne = new Map(ids.slice(1).map((id) => [id, rec({ done: true })]));
    expect(resourceProgress(resources(allButOne)).percent).toBeLessThan(100);
    const all = new Map(ids.map((id) => [id, rec({ done: true })]));
    expect(resourceProgress(resources(all))).toMatchObject({ done: ids.length, total: ids.length, percent: 100 });
  });

  it("follows a resource's tick and untick at once (optimistic)", () => {
    const list = resources(empty);
    const ticked = withResourceTick(list, { id: "r1-2-3", done: true });
    expect(resourceProgress(ticked).done).toBe(1);
    expect(ticked.find((r) => r.id === "r1-2-3")?.done).toBe(true);
    expect(list.every((r) => !r.done)).toBe(true); // the saved list is not changed
    expect(resourceProgress(withResourceTick(ticked, { id: "r1-2-3", done: false })).done).toBe(0);
    // Ticking twice is the same as ticking once.
    expect(resourceProgress(withResourceTick(ticked, { id: "r1-2-3", done: true })).done).toBe(1);
  });

  it("is never changed by the task's own tick or another task's resources", () => {
    const list = resources(empty);
    expect(withResourceTick(list, { id: "l1-2", done: true })).toEqual(list);
    expect(withResourceTick(list, { id: "r1-3-1", done: true })).toEqual(list);
    // A ticked task with nothing ticked inside still shows an empty bar.
    expect(resourceProgress(resources(new Map([["l1-2", rec({ done: true })]])))).toMatchObject({ done: 0, percent: 0 });
  });

  it("gives an empty bar for an empty list", () => {
    expect(resourceProgress([])).toEqual({ done: 0, total: 0, percent: 0, coreDone: 0, coreTotal: 0 });
  });
});

describe("core learning resources", () => {
  const groupOf = (progress: ProgressMap, taskId: string) =>
    roadmapView(c, progress, TODAY, LABS).flatMap((card) => card.rows).find((r) => r.id === taskId)!.resources!;
  const items = (taskId: string): readonly Resource[] => (c.resources as TrackerContent["resources"])[taskId].items;
  const coreIndexes = (taskId: string) => items(taskId).flatMap((r, k) => (r.core ? [k + 1] : []));

  it("marks a core resource with the outlined Core chip, and leaves the others plain", () => {
    const rows = groupOf(empty, "l1-2").rows;
    const core = coreIndexes("l1-2");
    expect(core.length).toBeGreaterThan(0);
    expect(core.length).toBeLessThan(rows.length);
    for (const [k, r] of rows.entries()) {
      if (core.includes(k + 1)) {
        expect(r.core, r.id).toBe(true);
        expect(r.chips, r.id).toEqual([CORE_CHIP]);
      } else {
        expect(r.core, r.id).toBeUndefined();
        expect(r.chips, r.id).toBeUndefined();
      }
    }
    expect(CORE_CHIP).toEqual({ label: "Core", variant: "tag" });
  });

  it("lets search find a core resource by its chip", () => {
    const [k] = coreIndexes("l1-2");
    const entry = filterEntries(roadmapView(c, empty, TODAY, LABS)).find((e) => e.id === `r1-2-${k}`);
    expect(entry?.text).toContain("core");
  });

  it("counts core resources done and in all, apart from the others", () => {
    const core = coreIndexes("l1-2");
    const plain = items("l1-2").map((_, k) => k + 1).find((n) => !core.includes(n))!;
    const progress = new Map([
      [`r1-2-${core[0]}`, rec({ done: true })],
      [`r1-2-${plain}`, rec({ done: true })],
    ]);
    const p = resourceProgress(resourceTicks(groupOf(progress, "l1-2")));
    expect(p).toMatchObject({ done: 2, coreDone: 1, coreTotal: core.length });
    // The bar keeps counting every resource.
    expect(p.percent).toBeCloseTo((2 / items("l1-2").length) * 100);
  });

  it("gives no core count to a task without core resources", () => {
    expect(coreIndexes("l1-1")).toEqual([]);
    const p = resourceProgress(resourceTicks(groupOf(new Map([["r1-1-1", rec({ done: true })]]), "l1-1")));
    expect(p).toMatchObject({ done: 1, coreDone: 0, coreTotal: 0 });
    expect(groupOf(empty, "l1-1").rows.every((r) => !r.chips)).toBe(true);
  });

  it("follows a core resource's tick at once and keeps it core", () => {
    const [k] = coreIndexes("l2-1");
    const list = resourceTicks(groupOf(empty, "l2-1"));
    const ticked = withResourceTick(list, { id: `r2-1-${k}`, done: true });
    expect(ticked.find((r) => r.id === `r2-1-${k}`)).toEqual({ id: `r2-1-${k}`, done: true, core: true });
    expect(resourceProgress(ticked)).toMatchObject({ done: 1, coreDone: 1, coreTotal: coreIndexes("l2-1").length });
    expect(resourceProgress(withResourceTick(ticked, { id: `r2-1-${k}`, done: false }))).toMatchObject({ done: 0, coreDone: 0 });
  });

  it("marks every resource of the Phase 3 lists core", () => {
    // l3-9 is retired (M24); its list shows under l6-5 as optional reading (the deploy is on AWS).
    for (let t = 1; t <= 8; t++) {
      if (t === 7) continue;
      const list = resourceTicks(groupOf(empty, `l3-${t}`));
      expect(list.length, `l3-${t}`).toBeGreaterThan(0);
      expect(resourceProgress(list).coreTotal, `l3-${t}`).toBe(list.length);
    }
    const moved = resourceTicks(groupOf(empty, "l6-5")).filter((r) => r.id.startsWith("r3-9-"));
    expect(moved.length).toBe(items("l3-9").length);
    expect(moved.some((r) => r.core)).toBe(false);
  });
});
