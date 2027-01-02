// The soft lock on roadmap task ticks (design spec 4, ItemRow, v0.8.3): when to ask, the hint line
// and the dialog's copy.
import { describe, expect, it } from "vitest";
import { LABS } from "@/content/labs";
import { COURSES, COURSE_GROUPS, COURSE_PHASE_NAMES, COURSE_PHASE_SHORT_NAMES } from "@/content/courses";
import { trackerContent as c } from "@/content/tracker-data";
import { askBeforeDone, coreHint, coreLockCopy, coreUnfinished, taskHint } from "@/lib/core-lock";
import type { ProgressMap } from "@/lib/progress";
import {
  type CardModel,
  certsView,
  careerView,
  coursesView,
  projectsView,
  readingView,
  resourceProgress,
  resourceTicks,
  roadmapView,
  scalerView,
  withResourceTick,
} from "@/lib/views";
import { startedOf } from "./support/started";

const TODAY = "2026-11-25";
const empty: ProgressMap = new Map();

describe("askBeforeDone: whether ticking a task asks first", () => {
  it("asks when a task that isn't done is ticked on with core resources unfinished", () => {
    expect(askBeforeDone(true, false, { done: 2, total: 4 })).toBe(true);
    expect(askBeforeDone(true, false, { done: 0, total: 4 })).toBe(true);
    expect(askBeforeDone(true, false, { done: 0, total: 1 })).toBe(true);
    expect(askBeforeDone(true, false, { done: 3, total: 4 })).toBe(true);
  });

  it("never asks once every core resource is ticked", () => {
    expect(askBeforeDone(true, false, { done: 4, total: 4 })).toBe(false);
    expect(askBeforeDone(true, false, { done: 1, total: 1 })).toBe(false);
  });

  it("never asks for a task without core resources", () => {
    expect(askBeforeDone(true, false, { done: 0, total: 0 })).toBe(false);
  });

  it("never asks when unticking, whatever the core count", () => {
    expect(askBeforeDone(false, true, { done: 0, total: 4 })).toBe(false);
    expect(askBeforeDone(false, true, { done: 4, total: 4 })).toBe(false);
    expect(askBeforeDone(false, false, { done: 1, total: 4 })).toBe(false);
  });

  it("never asks for a task that is already done", () => {
    expect(askBeforeDone(true, true, { done: 1, total: 4 })).toBe(false);
  });

  it("reads the live count: a core resource ticked a moment ago counts at once", () => {
    const list = resourceTicks(roadmapView(c, empty, TODAY, LABS).flatMap((card) => card.rows).find((r) => r.id === "l3-1")!.resources!);
    const live = (l: typeof list) => {
      const p = resourceProgress(l);
      return { done: p.coreDone, total: p.coreTotal };
    };
    expect(askBeforeDone(true, false, live(list))).toBe(true);
    // Every l3-1 resource is core: tick them all, optimistically, and it no longer asks.
    const allTicked = list.reduce((l, r) => withResourceTick(l, { id: r.id, done: true }), list);
    expect(askBeforeDone(true, false, live(allTicked))).toBe(false);
    // A resource save that fails puts the box back, and with it the question.
    expect(askBeforeDone(true, false, live(withResourceTick(allTicked, { id: list[0].id, done: false })))).toBe(true);
  });
});

describe("coreUnfinished", () => {
  it("is true only with core resources and not all of them done", () => {
    expect(coreUnfinished({ done: 0, total: 2 })).toBe(true);
    expect(coreUnfinished({ done: 2, total: 2 })).toBe(false);
    expect(coreUnfinished({ done: 0, total: 0 })).toBe(false);
  });
});

describe("taskHint: the line once resources are done (M40)", () => {
  const counts = (done: number, total: number, coreDone: number, coreTotal: number) => ({ done, total, coreDone, coreTotal });
  it("keeps the core line while core resources are left, even with every other one done", () => {
    expect(taskHint(false, counts(3, 5, 2, 4))).toBe("Finish the core resources first (2 of 4 done)");
    expect(taskHint(false, counts(0, 1, 0, 1))).toBe("Finish the core resource first (0 of 1 done)");
  });
  it("says the core ones are done while others are left", () => {
    expect(taskHint(false, counts(4, 5, 4, 4))).toBe("Core resources done. Tick this task when you've finished it.");
    expect(taskHint(false, counts(1, 5, 1, 1))).toBe("Core resource done. Tick this task when you've finished it.");
  });
  it("says every resource is done, with core ones or without", () => {
    expect(taskHint(false, counts(5, 5, 4, 4))).toBe("All resources done. Tick this task when you've finished it.");
    expect(taskHint(false, counts(3, 3, 0, 0))).toBe("All resources done. Tick this task when you've finished it.");
    expect(taskHint(false, counts(1, 1, 0, 0))).toBe("Resource done. Tick this task when you've finished it.");
    expect(taskHint(false, counts(1, 1, 1, 1))).toBe("Resource done. Tick this task when you've finished it.");
  });
  it("says nothing on a done task, without resources, or with some done and none core", () => {
    for (const r of [counts(5, 5, 4, 4), counts(4, 5, 4, 4), counts(0, 5, 0, 4)]) expect(taskHint(true, r)).toBeNull();
    expect(taskHint(false, counts(0, 0, 0, 0))).toBeNull();
    expect(taskHint(false, counts(0, 3, 0, 0))).toBeNull();
    expect(taskHint(false, counts(2, 3, 0, 0))).toBeNull();
  });
});

describe("coreHint: the muted line on the task row", () => {
  it("says how many core resources are done while the task isn't", () => {
    expect(coreHint(false, { done: 2, total: 4 })).toBe("Finish the core resources first (2 of 4 done)");
    expect(coreHint(false, { done: 0, total: 1 })).toBe("Finish the core resource first (0 of 1 done)");
  });

  it("goes once every core resource is done, or the task is done", () => {
    expect(coreHint(false, { done: 4, total: 4 })).toBeNull();
    // A done task never shows it, even when a core resource is unticked later.
    expect(coreHint(true, { done: 1, total: 4 })).toBeNull();
  });

  it("never shows for a task without core resources", () => {
    expect(coreHint(false, { done: 0, total: 0 })).toBeNull();
  });
});

describe("coreLockCopy: the dialog", () => {
  it("names the task, gives the count and uses the owner's words", () => {
    expect(coreLockCopy("Embeddings and vector databases", { done: 2, total: 4 })).toEqual({
      title: "Mark “Embeddings and vector databases” done?",
      body: "You've done 2 of 4 core resources for this task. Mark it done anyway?",
      confirm: "Mark done anyway",
      cancel: "Not yet",
    });
    expect(coreLockCopy("A task", { done: 0, total: 1 }).body).toBe("You've done 0 of 1 core resource for this task. Mark it done anyway?");
  });
});

describe("only roadmap tasks can be locked", () => {
  const rowsOf = (cards: CardModel[]) => cards.flatMap((card) => card.rows);
  const coreTotalOf = (row: CardModel["rows"][number]) => (row.resources ? resourceProgress(resourceTicks(row.resources)).coreTotal : 0);

  it("no row outside the roadmap's tasks has resources, so none can ask", () => {
    const others = [
      ...rowsOf(readingView(c, empty, TODAY)),
      ...rowsOf(scalerView(c, empty)),
      ...rowsOf(certsView(c, empty, startedOf(empty))),
      ...rowsOf(projectsView(c, empty)),
      ...careerView(c, empty).milestones.rows,
      ...rowsOf(coursesView(COURSES, COURSE_GROUPS, { full: COURSE_PHASE_NAMES, short: COURSE_PHASE_SHORT_NAMES }, empty)),
    ];
    expect(others.length).toBeGreaterThan(0);
    for (const row of others) expect(row.resources, row.id).toBeUndefined();
    // Resources never have resources of their own.
    const resources = rowsOf(roadmapView(c, empty, TODAY, LABS)).flatMap((r) => r.resources?.rows ?? []);
    expect(resources.length).toBeGreaterThan(0);
    for (const r of resources) expect(r.resources, r.id).toBeUndefined();
  });

  it("a task without core resources (l1-1) never asks", () => {
    const tasks = rowsOf(roadmapView(c, empty, TODAY, LABS));
    const noCore = tasks.filter((r) => coreTotalOf(r) === 0);
    // Since every phase got core picks, l1-1 (all done, no core picks) is the one roadmap task left
    // without core resources. The rule still holds for any task with none.
    expect(noCore.map((r) => r.id)).toContain("l1-1");
    for (const row of noCore) {
      expect(askBeforeDone(true, false, { done: 0, total: 0 }), row.id).toBe(false);
      expect(coreHint(false, { done: 0, total: 0 }), row.id).toBeNull();
    }
  });

  it("every roadmap task except l1-1 has core resources, but Phase 9's, which have no learning resources yet (M21; l9-6 retired, M23)", () => {
    const tasks = rowsOf(roadmapView(c, empty, TODAY, LABS));
    const phase9 = ["l9-1", "l9-2", "l9-3", "l9-4", "l9-5"];
    expect(tasks.filter((r) => coreTotalOf(r) === 0 && !phase9.includes(r.id)).map((r) => r.id)).toEqual(["l1-1"]);
    // Phase 9 (design spec 21.2) came without learning resources: its tasks never ask (no soft lock).
    expect(tasks.filter((r) => phase9.includes(r.id)).map((r) => [r.id, r.resources])).toEqual(phase9.map((id) => [id, undefined]));
  });

  it("a task with core resources asks on a fresh tracker", () => {
    const l12 = rowsOf(roadmapView(c, empty, TODAY, LABS)).find((r) => r.id === "l1-2")!;
    expect(askBeforeDone(true, false, { done: 0, total: coreTotalOf(l12) })).toBe(true);
  });
});
