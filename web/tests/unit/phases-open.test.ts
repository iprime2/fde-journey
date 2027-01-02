// M22 (design spec 22): each Roadmap phase card opens and closes, remembered on the device under
// `fde-open-phases`; on a first visit only the current phase is open. A search or filter opens the
// phases with a match without storing anything ("Not done" alone opens none), deep links open their
// phase first, and "Collapse all" / "Expand all" changes the phases only. Counts don't change.
// M23 (design spec 23.8): the certification and badge phases are cards like any phase: 18 keys with the optional Phases 11 and 12 (M39).
import { describe, expect, it } from "vitest";
import { COURSES } from "@/content/courses";
import { LABS } from "@/content/labs";
import { STAGES } from "@/content/stages";
import { trackerContent as c } from "@/content/tracker-data";
import { roadmapPhaseOf } from "@/lib/content-view";
import { type FilterState, computeVisibility } from "@/lib/filter";
import { phaseTaskId } from "@/lib/ids";
import {
  OPEN_LABS_KEY,
  OPEN_MODULES_KEY,
  OPEN_PHASES_AUTO_KEY,
  OPEN_PHASES_KEY,
  OPEN_RESOURCES_KEY,
  allPhasesStored,
  autoOpenPhase,
  parseStoredList,
  phaseMaster,
  phaseOpen,
  withMember,
} from "@/lib/open-state";
import { EMPTY_RECORD, type ProgressMap } from "@/lib/progress";
import { dashboardModel } from "@/lib/summary";
import { roadmapTimeline, visibleTaskIds } from "@/lib/timeline";
import { defaultOpenPhases, filterEntries, roadmapView, stageRowIndex } from "@/lib/views";
import { DEFAULT_TIME_ZONE } from "@/lib/time-zone";

const TODAY = "2026-12-17";
const ON = { stages: STAGES, courses: COURSES, certs: true };
/** Every card on the Roadmap, in timeline order (M23; M39: 18). */
const MEMBERS = roadmapTimeline(c, STAGES, COURSES).map((e) => e.key);
/** Every timeline entry complete: every visible task, every step, every core badge. */
const everythingDone = () => done(...roadmapTimeline(c, STAGES, COURSES).flatMap((e) => e.counted));
const done = (...ids: string[]): ProgressMap => new Map(ids.map((id) => [id, { ...EMPTY_RECORD, done: true, doneAt: "2026-12-10T10:00:00.000Z" }]));
const phaseDone = (...phases: number[]) =>
  done(...c.phases.filter((p) => phases.includes(p.n)).flatMap((p) => p.tasks.map((_, j) => phaseTaskId(p.n, j))));
const cardsWith = (progress: ProgressMap = new Map()) => roadmapView(c, progress, TODAY, LABS, undefined, undefined, ON);
const filter = (s: Partial<FilterState>): FilterState => ({ q: "", status: "all", ...s });
const openFor = (s: Partial<FilterState>, progress: ProgressMap = new Map()) =>
  [...computeVisibility(filterEntries(cardsWith(progress)), filter(s)).openSections].sort();
const sorted = (xs: Iterable<string>) => [...xs].sort();

describe("the open phases' key (lib/open-state)", () => {
  it("is fde-open-phases, apart from the other remembered disclosures", () => {
    expect(OPEN_PHASES_KEY).toBe("fde-open-phases");
    const keys = [OPEN_PHASES_KEY, OPEN_PHASES_AUTO_KEY, OPEN_MODULES_KEY, OPEN_RESOURCES_KEY, OPEN_LABS_KEY];
    expect(new Set(keys).size).toBe(keys.length);
  });

  it("stores phase keys as strings, with the shared helpers", () => {
    expect(parseStoredList('["phase-3","phase-6"]')).toEqual(["phase-3", "phase-6"]);
    expect(withMember(["phase-3"], "phase-6", true)).toEqual(["phase-3", "phase-6"]);
    expect(withMember(["phase-3", "phase-6"], "phase-3", false)).toEqual(["phase-6"]);
  });
});

describe("the phase open on a first visit (defaultOpenPhases)", () => {
  it("is the phase whose dates hold today: Phase 3 on 17 Dec 2026", () => {
    expect(defaultOpenPhases(c, new Map(), TODAY, ON)).toEqual(["phase-3"]);
  });

  it("is Phase 1 before the roadmap starts", () => {
    expect(defaultOpenPhases(c, new Map(), "2026-11-23", ON)).toEqual(["phase-1"]);
  });

  it("after the roadmap ends (14 Jul 2027 since M33), is the first entry not complete, else Phase 10", () => {
    expect(defaultOpenPhases(c, new Map(), "2027-07-15", ON)).toEqual(["phase-1"]);
    expect(defaultOpenPhases(c, phaseDone(1, 2), "2027-07-15", ON)).toEqual(["phase-3"]);
    expect(defaultOpenPhases(c, phaseDone(...c.phases.map((p) => p.n)), "2027-07-15", ON)).toEqual(["exam-aif-c01"]);
    expect(defaultOpenPhases(c, everythingDone(), "2027-07-15", ON)).toEqual(["phase-10"]);
  });

  it("is the phase Home's phase panel shows on the same day", () => {
    const cases: [string, ProgressMap][] = [
      [TODAY, new Map()],
      ["2026-11-01", new Map()],
      ["2027-01-22", new Map()],
      ["2027-02-10", new Map()],
      ["2027-04-30", new Map()],
      ["2027-05-22", phaseDone(1, 2, 3)],
      ["2027-05-22", everythingDone()],
    ];
    for (const [day, progress] of cases) {
      expect(defaultOpenPhases(c, progress, day, ON), day).toEqual([dashboardModel(c, progress, day, DEFAULT_TIME_ZONE).now.phase.key]);
    }
  });
});

describe("phases opened by a search or filter (computeVisibility().openSections)", () => {
  it("opens none with no filter", () => {
    expect(openFor({})).toEqual([]);
  });

  it("a search opens only the cards with a match, through a task, a resource, a lab, a step or a badge", () => {
    expect(openFor({ q: "l6-1" })).toEqual(["phase-6"]);
    expect(openFor({ q: "r1-1-3" })).toEqual(["phase-1"]);
    expect(openFor({ q: "lb2-8-1" })).toEqual(["phase-2"]);
    expect(openFor({ q: "cr25" })).toEqual(["badges-claude"]);
    expect(openFor({ q: "c7-1" })).toEqual(["exam-saa-c03"]);
    expect(openFor({ q: "r7-5-1" })).toEqual(["exam-aip-c01"]);
  });

  it("\"Not done\" alone opens none; with a search it opens the phases with a match", () => {
    expect(openFor({ status: "open" })).toEqual([]);
    expect(openFor({ status: "open", q: "l6-1" })).toEqual(["phase-6"]);
  });

  it("\"Labs only\" opens exactly the phases with Lab tasks", () => {
    const labPhases = sorted(new Set(c.labTasks.map((id) => `phase-${/^l(\d+)-/.exec(id)![1]}`)));
    expect(openFor({ tag: "lab" })).toEqual(labPhases);
    expect(openFor({ tag: "lab", status: "open" })).toEqual(labPhases);
  });

  it("Done, In progress, Starred and With notes alone open the phases with such rows", () => {
    expect(openFor({ status: "done" }, done("l4-2", "r1-1-1"))).toEqual(["phase-1", "phase-4"]);
    const marked: ProgressMap = new Map([
      ["l5-1", { ...EMPTY_RECORD, startedAt: "2026-12-10T10:00:00.000Z" }],
      ["l7-2", { ...EMPTY_RECORD, starredAt: "2026-12-10T10:00:00.000Z" }],
      ["c1-2", { ...EMPTY_RECORD, note: "A made-up note" }],
    ]);
    expect(openFor({ status: "in-progress" }, marked)).toEqual(["phase-5"]);
    expect(openFor({ status: "starred" }, marked)).toEqual(["phase-7"]);
    expect(openFor({ status: "noted" }, marked)).toEqual(["exam-aif-c01"]);
  });

  it("leaves the other sets as they were (exact sets for no filter, \"Not done\", \"Labs only\" and a search)", () => {
    const cards = cardsWith();
    const entries = filterEntries(cards);
    const tasks = cards.flatMap((card) => card.rows);
    const ids = (xs: Iterable<string>) => sorted(xs);
    const labPhases = sorted(new Set(c.labTasks.map((id) => `phase-${/^l(\d+)-/.exec(id)![1]}`)));
    const asArrays = (s: Partial<FilterState>) =>
      Object.fromEntries(Object.entries(computeVisibility(entries, filter(s))).map(([k, v]) => [k, ids(v as ReadonlySet<string>)]));

    // Nothing filtered: every row and card shows. The older sets list every parent (the components
    // only read them while a filter is active, as before M22); the new one is empty.
    expect(asArrays({})).toEqual({
      items: ids(entries.map((e) => e.id)),
      sections: sorted(MEMBERS),
      groups: [],
      openParents: ids(tasks.filter((t) => t.resources).map((t) => t.id)),
      openLabParents: ids(tasks.filter((t) => t.labs?.length).map((t) => t.id)),
      openSections: [],
    });
    // "Not done" with nothing ticked: every row shows; resource lists open (20.4), Labs groups and
    // phases don't (the v0.27 rule).
    expect(asArrays({ status: "open" })).toEqual({
      items: ids(entries.map((e) => e.id)),
      sections: sorted(MEMBERS),
      groups: [],
      openParents: ids(tasks.filter((t) => t.resources).map((t) => t.id)),
      openLabParents: [],
      openSections: [],
    });
    // "Labs only": Lab tasks, their resources and labs; their lists and Labs groups open; steps and badges hide.
    const labTasks = tasks.filter((t) => c.labTasks.includes(t.id));
    expect(asArrays({ tag: "lab" })).toEqual({
      items: ids(labTasks.flatMap((t) => [t.id, ...(t.resources?.rows.map((r) => r.id) ?? []), ...(t.labs?.map((l) => l.id) ?? [])])),
      sections: labPhases,
      groups: [],
      openParents: ids(labTasks.filter((t) => t.resources).map((t) => t.id)),
      openLabParents: ids(labTasks.filter((t) => t.labs?.length).map((t) => t.id)),
      openSections: labPhases,
    });
    // A search: l2-7 and l2-8 match through their resources, l2-8's two labs match too.
    expect(asArrays({ q: "langfuse" })).toEqual({
      items: ids(["l2-7", "r2-7-3", "r2-7-4", "l2-8", "r2-8-1", "r2-8-2", "r2-8-3", "r2-8-5", "lb2-8-1", "lb2-8-2"]),
      sections: ["phase-2"],
      groups: [],
      openParents: ["l2-7", "l2-8"],
      openLabParents: ["l2-8"],
      openSections: ["phase-2"],
    });
  });
});

describe("deep links to a Roadmap row (roadmapPhaseOf, M23 design spec 23.8)", () => {
  const index = stageRowIndex(cardsWith());
  const retired = c.retired;

  it("finds the card from the stage index first, then from the id", () => {
    expect(roadmapPhaseOf("item-l6-1", index, retired)).toBe("phase-6");
    expect(roadmapPhaseOf("item-r1-1-3", index, retired)).toBe("phase-1");
    expect(roadmapPhaseOf("item-xr2-3-1", index, retired)).toBe("phase-2");
    expect(roadmapPhaseOf("item-lb2-8-1", index, retired)).toBe("phase-2");
    expect(roadmapPhaseOf("item-c1-4", index, retired)).toBe("exam-aif-c01");
    expect(roadmapPhaseOf("item-c1-2", index, retired)).toBe("exam-aif-c01");
    expect(roadmapPhaseOf("item-cr17", index, retired)).toBe("badges-claude");
    expect(roadmapPhaseOf("item-cr25", index, retired)).toBe("badges-claude");
    expect(roadmapPhaseOf("item-cr33", index, retired)).toBe("badges-openai");
    // The index wins: l7-5's resources sit under AIP-C01's step 1, not in Phase 7.
    expect(roadmapPhaseOf("item-r7-5-1", index, retired)).toBe("exam-aip-c01");
  });

  it("is null for a retired task's learning resource when no certification phase shows it (Certifications off)", () => {
    const off = stageRowIndex(roadmapView(c, new Map(), TODAY, LABS, undefined, undefined, { ...ON, certs: false }));
    for (const id of ["item-r7-5-1", "item-r7-5-2", "item-xr7-5-1"]) expect(roadmapPhaseOf(id, off, retired), id).toBeNull();
    // Other tasks' resources still find their phase.
    expect(roadmapPhaseOf("item-r7-4-1", off, retired)).toBe("phase-7");
    expect(roadmapPhaseOf("item-xr7-4-1", off, retired)).toBe("phase-7");
  });

  it("is null for retired ids and anything not on the Roadmap", () => {
    for (const id of ["item-l7-5", "item-l9-6", "item-c7-2", "item-c3-4", "item-cr1", "item-c5-1", "item-s3-2", "item-k1", "item-pp1", "item-l6", "item-lb2-8", "item-r1-1", "l6-1", "main"]) {
      expect(roadmapPhaseOf(id, index, retired), id).toBeNull();
    }
  });
});

describe("one phase's open state and the master button (phaseOpen, phaseMaster)", () => {
  const base = { member: "phase-3", stored: null, defaults: ["phase-3"], forced: false };

  it("uses the defaults until something is stored, then the stored list (even [])", () => {
    expect(phaseOpen(base)).toBe(true);
    expect(phaseOpen({ ...base, member: "phase-1" })).toBe(false);
    expect(phaseOpen({ ...base, stored: [] })).toBe(false);
    expect(phaseOpen({ ...base, member: "phase-1", stored: ["phase-1", "not-a-phase"] })).toBe(true);
  });

  it("opens while a search or filter shows a row inside, without storing", () => {
    expect(phaseOpen({ ...base, member: "phase-1", forced: true })).toBe(true);
    expect(phaseOpen({ ...base, member: "phase-1", stored: [], forced: true })).toBe(true);
  });

  it("lets the person's choice under the current filter win", () => {
    expect(phaseOpen({ ...base, forced: true, choice: false })).toBe(false);
    expect(phaseOpen({ ...base, stored: [], choice: true })).toBe(true);
  });

  it("labels the master button by the shown phases", () => {
    expect(phaseMaster([{ open: false }, { open: true }])).toEqual({ action: "collapse", label: "Collapse all", disabled: false });
    expect(phaseMaster([{ open: false }, { open: false }])).toEqual({ action: "expand", label: "Expand all", disabled: false });
    expect(phaseMaster([])).toEqual({ action: "expand", label: "Expand all", disabled: true });
  });

  it("Collapse all stores [], Expand all stores the 18 keys in timeline order (M23, M29, M30, M39)", () => {
    expect(allPhasesStored(MEMBERS, false)).toEqual([]);
    expect(allPhasesStored(MEMBERS, true)).toEqual([
      "phase-1", "phase-2", "phase-3", "phase-4", "phase-5", "phase-6",
      "exam-aif-c01", "badges-claude", "phase-7", "badges-openai", "phase-8",
      "exam-saa-c03", "badges-msft-google-mongodb", "phase-9", "exam-aip-c01", "phase-10", "phase-11", "phase-12",
    ]);
  });
});

describe("a new current phase opens once per device (autoOpenPhase)", () => {
  it("remembers the current phase on a first visit, storing nothing else", () => {
    expect(autoOpenPhase(null, null, "phase-3")).toEqual({ stored: null, auto: ["phase-3"] });
  });

  it("adds a new current phase to the stored list once", () => {
    expect(autoOpenPhase(["phase-1"], ["phase-3"], "phase-4")).toEqual({ stored: ["phase-1", "phase-4"], auto: ["phase-3", "phase-4"] });
    expect(autoOpenPhase(["phase-4"], ["phase-3"], "phase-4")).toEqual({ stored: null, auto: ["phase-3", "phase-4"] });
  });

  it("does nothing once the phase has been opened by itself, so closing it again sticks", () => {
    expect(autoOpenPhase([], ["phase-3", "phase-4"], "phase-4")).toBeNull();
  });
});

describe("counts (roadmapView)", () => {
  it("each phase counts its own visible tasks only; a stage its steps or core badges (M23)", () => {
    for (const card of cardsWith().filter((x) => x.key.startsWith("phase-"))) {
      const phase = c.phases.find((p) => `phase-${p.n}` === card.key)!;
      expect(card.rows.length).toBe(visibleTaskIds(c, phase).length);
      expect(card.done).toBe(0);
    }
    const ticked = cardsWith(done("l3-1", "r3-1-1", "lb2-8-1", "c1-1", "cr25", "cr12"));
    expect(ticked.find((x) => x.key === "phase-3")!.done).toBe(1);
    expect(ticked.find((x) => x.key === "exam-aif-c01")!.done).toBe(1);
    expect(ticked.find((x) => x.key === "badges-claude")!.done).toBe(1);
    expect(ticked.filter((x) => !["phase-3", "exam-aif-c01", "badges-claude"].includes(x.key)).every((x) => x.done === 0)).toBe(true);
  });
});
