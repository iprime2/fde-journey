// M39 (design spec 31): Projects 5 and 6 are optional, like Phases 11 and 12. They are shown and
// tickable, count as activity, and are in no total, in the app or the tracker. Made-up progress only.
import { describe, expect, it } from "vitest";
import { OPTIONAL_PROJECT_NOTE } from "@/content/page-copy";
import { COURSES } from "@/content/courses";
import { LABS } from "@/content/labs";
import { trackerContent } from "@/content/tracker-data";
import type { TrackerContent } from "@/content/types";
import { OWNER_SECTIONS } from "@/lib/access-types";
import { listItems } from "@/lib/ids";
import { computeInsights } from "@/lib/insights";
import { EMPTY_RECORD, type ProgressMap } from "@/lib/progress";
import { OPTIONAL_CHIP, projectChip } from "@/lib/status";
import { dashboardModel, milestoneIds, navCounts, projectsComplete } from "@/lib/summary";
import { DEFAULT_TIME_ZONE } from "@/lib/time-zone";
import { defaultOpenCard, projectsView } from "@/lib/views";
import { readTrackerHtml } from "../../scripts/tracker-source.mjs";

const c: TrackerContent = trackerContent;
const AT = "2026-12-10T10:00:00.000Z";
const NOW = "2026-12-12";
const done = (ids: readonly string[]): ProgressMap => new Map(ids.map((id) => [id, { ...EMPTY_RECORD, done: true, doneAt: AT }]));
const started = (id: string): ProgressMap => new Map([[id, { ...EMPTY_RECORD, startedAt: AT }]]);
const none: ProgressMap = new Map();
/** Every item that belongs to an optional project or to Phase 12. */
const OPTIONAL_IDS = listItems(c, COURSES, LABS).map((i) => i.id).filter((id) => /^(p[56]|l12|r12|lb12)-/.test(id));
const steps = (i: number) => projectsView(c, none)[i].rows.map((r) => r.id);
const requiredSteps = [0, 1, 2, 3].flatMap(steps);

describe("the content", () => {
  it("appends Projects 5 and 6, optional, six steps each, all in Phase 12", () => {
    expect(c.projects.map((p) => [p.name, p.optional ?? false])).toEqual([
      ["Project 1 — NexusRAG", false],
      ["Project 2 — AI SRE / Incident Management Agent", false],
      ["Project 3 — AI Research Agent", false],
      ["Project 4 — AI Legacy Migration", false],
      ["Project 5 — AI Software Factory", true],
      ["Project 6 — Voice Interview Coach", true],
    ]);
    for (const p of c.projects.slice(4)) expect(p.phases, p.name).toEqual(Array(6).fill([12]));
    expect(OPTIONAL_IDS).toEqual(expect.arrayContaining(["p5-1", "p5-6", "p6-1", "p6-6", "l12-1", "l12-2", "r12-1-5", "r12-2-3", "lb12-1-2", "lb12-2-2"]));
    expect(OPTIONAL_IDS).toHaveLength(12 + 2 + 8 + 4);
  });
});

describe("totals", () => {
  it("roadmap milestones grow by exactly one: p3-7 (168 before M39)", () => {
    const ids = milestoneIds(c);
    expect(ids).toContain("p3-7");
    expect(ids).toHaveLength(168 + 1);
    expect(ids.filter((id) => OPTIONAL_IDS.includes(id))).toEqual([]);
  });

  it("no total moves when every optional step, task, resource and lab is ticked", () => {
    expect(navCounts(c, done(OPTIONAL_IDS))).toEqual(navCounts(c, none));
    const tiles = (p: ProgressMap) => dashboardModel(c, p, NOW, DEFAULT_TIME_ZONE).tiles;
    expect(tiles(done(OPTIONAL_IDS))).toEqual(tiles(none));
    expect(projectsComplete(c, done(OPTIONAL_IDS))).toEqual({ done: 0, total: 4 });
  });

  it("four of four without them, each project by its own ids", () => {
    expect(projectsComplete(c, done(requiredSteps))).toEqual({ done: 4, total: 4 });
    expect(projectsComplete(c, done(steps(3)))).toEqual({ done: 1, total: 4 });
  });

  it("keep ids tied to array position, wherever an optional project stands", () => {
    const moved: TrackerContent = { ...c, projects: [c.projects[4], ...c.projects.slice(0, 4)] };
    expect(milestoneIds(moved)).not.toContain("p1-1");
    expect(milestoneIds(moved)).toContain("p2-1");
    expect(projectsComplete(moved, done(c.projects[0].tasks.map((_, j) => `p2-${j + 1}`)))).toEqual({ done: 1, total: 4 });
    expect(projectsComplete(moved, done(c.projects[4].tasks.map((_, j) => `p1-${j + 1}`)))).toEqual({ done: 0, total: 4 });
  });

  it("a ticked optional step counts as activity", () => {
    const insights = computeInsights({
      nowMs: Date.parse(`${NOW}T06:30:00.000Z`),
      progress: [{ itemId: "p5-1", done: true, doneAt: AT }],
      events: [],
      settings: { sections: OWNER_SECTIONS, scalerUnlocked: true },
      content: c,
      courses: COURSES,
      labs: LABS,
    });
    expect(insights.weekly.reduce((n, w) => n + w.byKind.projects, 0)).toBe(1);
  });
});

describe("the card", () => {
  it("says Optional until every step is ticked, then Complete", () => {
    expect(projectChip(0, 6, true)).toEqual(OPTIONAL_CHIP);
    expect(projectChip(5, 6, true)).toEqual(OPTIONAL_CHIP);
    expect(projectChip(6, 6, true)).toEqual({ label: "Complete", variant: "ok" });
    for (const i of [4, 5]) {
      expect(projectsView(c, none)[i].chip, `${i}`).toEqual(OPTIONAL_CHIP);
      expect(projectsView(c, done(steps(i).slice(1)))[i].chip, `${i}`).toEqual(OPTIONAL_CHIP);
      expect(projectsView(c, done(steps(i)))[i].chip?.label, `${i}`).toBe("Complete");
    }
  });

  it("has the note, and a required project has neither note nor Optional chip", () => {
    expect(OPTIONAL_PROJECT_NOTE).toBe("Optional, not counted in your project or roadmap progress. Applications and exams come first; do any step, any time, or skip it.");
    const cards = projectsView(c, none);
    expect(cards.map((card) => card.note)).toEqual([undefined, undefined, undefined, undefined, OPTIONAL_PROJECT_NOTE, OPTIONAL_PROJECT_NOTE]);
    for (const card of cards.slice(0, 4)) expect(card.chip, card.key).toEqual({ label: "Not started", variant: "neutral" });
  });
});

describe("the project open on a first visit", () => {
  const open = (p: ProgressMap) => defaultOpenCard(projectsView(c, p));

  it("is never an untouched optional one, even with the four others finished", () => {
    expect(open(none)).toEqual(["proj-0"]);
    expect(open(done(requiredSteps))).toEqual([]);
    expect(open(done([...requiredSteps, ...steps(4)]))).toEqual([]);
  });

  it("may be an optional one that was started", () => {
    expect(open(new Map([...done(requiredSteps), ...done(["p6-1"])]))).toEqual(["proj-5"]);
    expect(open(started("p5-2"))).toEqual(["proj-4"]);
  });
});

describe("the tracker artifact follows the same rules", () => {
  // Runs the tracker's own code, up to where it starts talking to its database, on a stub page.
  const html = readTrackerHtml();
  const code = html.slice(html.indexOf("const PHASES"), html.indexOf("function patchItem"));
  /** `setup` runs after the lists are declared and before any id is made from them. */
  const MARK = "PROJECTS.forEach((p,i)";
  const run = (ids: readonly string[], setup = "") =>
    new Function(
      "ticks",
      `const els = new Map();
       const el = (k) => { if (!els.has(k)) els.set(k, { style: {}, dataset: {}, textContent: "", innerHTML: "" }); return els.get(k); };
       const chips = PAGE_KEYS.map((k) => ({ dataset: { chip: k }, className: "", textContent: "" }));
       const document = { querySelector: el, querySelectorAll: (s) => (s === "[data-chip]" ? chips : []), getElementById: (k) => el("#" + k) };
       ${code.replace(MARK, `${setup}\n${MARK}`)}
       ticks.forEach((id) => progress.set(id, { done: true }));
       updateSummary();
       updateCounts();
       return {
         milestones: el("#stRoadmapLbl").textContent,
         learning: el("#stLearning").textContent,
         resources: el("#stRes").textContent,
         projects: el("#stProjects").textContent,
         tab: el("#tab-projects").innerHTML,
         roadmap: ROADMAP_IDS,
         chips: Object.fromEntries(chips.map((x) => [x.dataset.chip, x.textContent])),
         html: renderProjects(),
       };`.replace("PAGE_KEYS", JSON.stringify(c.projects.map((_, i) => `proj-${i}`))),
    )(ids) as Record<"milestones" | "learning" | "resources" | "projects" | "tab" | "html", string> & { roadmap: string[]; chips: Record<string, string> };

  it("counts what the app counts, with no total moved by optional ticks", () => {
    const before = run([]);
    const after = run(OPTIONAL_IDS);
    expect([...before.roadmap].sort()).toEqual([...milestoneIds(c)].sort());
    expect(before.projects).toBe("0/4");
    for (const key of ["milestones", "learning", "resources", "projects", "tab"] as const) expect(after[key], key).toBe(before[key]);
    expect(before.tab).toContain("0/4");
    expect(run(requiredSteps).projects).toBe("4/4");
    expect(run(steps(3)).projects).toBe("1/4");
  });

  it("keeps ids by array position when an optional project comes first", () => {
    expect(code.split(MARK)).toHaveLength(2);
    const moved = run(["p2-1", "p2-2", "p2-3", "p2-4", "p2-5", "p2-6", "p2-7", "p2-8"], "PROJECTS.unshift(PROJECTS.splice(4, 1)[0]);");
    expect(moved.roadmap.filter((id) => id.startsWith("p1-"))).toEqual([]);
    expect(moved.roadmap).toContain("p2-8");
    expect(moved.projects).toBe("1/4");
  });

  it("shows the Optional chip until the project is complete, and the note on those two only", () => {
    expect(run([]).chips).toEqual({ "proj-0": "Not started", "proj-1": "Not started", "proj-2": "Not started", "proj-3": "Not started", "proj-4": "Optional", "proj-5": "Optional" });
    expect(run(["p5-1", ...steps(5)]).chips).toMatchObject({ "proj-4": "Optional", "proj-5": "Complete" });
    expect(run([]).html.split(OPTIONAL_PROJECT_NOTE)).toHaveLength(3);
  });
});
