// M24 (design spec 24.2 and 24.3): projects follow the roadmap. `l3-9` is retired into `l6-5`: kept
// in every id list, never shown, counted or offered; `l6-5` carries its text, shows its learning
// resources after its own and appends a third lab. Each project task names the roadmap phases it
// belongs to, in its meta line, in the app and in the tracker artifact. Made-up progress only.
import { describe, expect, it } from "vitest";
import { COURSES } from "@/content/courses";
import { LABS } from "@/content/labs";
import { TASK_RESOURCES_FROM } from "@/content/resources-from";
import { STAGES } from "@/content/stages";
import { trackerContent as c } from "@/content/tracker-data";
import type { TrackerContent } from "@/content/types";
import { OWNER_SECTIONS } from "@/lib/access-types";
import type { PublishedContent } from "@/lib/content-items";
import { resourceListOf, roadmapPhaseOf } from "@/lib/content-view";
import { EMPTY_FILTER, computeVisibility } from "@/lib/filter";
import { listItems, listTrackerItems, resourceId } from "@/lib/ids";
import { listMarkableItems } from "@/lib/marks";
import { EMPTY_RECORD, type ProgressMap } from "@/lib/progress";
import { withDescription } from "@/lib/settings";
import { learningIds, milestoneIds } from "@/lib/summary";
import { LAB_TAG, filterEntries, movedResourceIndex, projectPhasesText, projectsView, roadmapView, rowSearchText, stageRowIndex } from "@/lib/views";
import { extractContent, readTrackerHtml } from "../../scripts/tracker-source.mjs";

const TODAY = "2026-12-19";
const empty: ProgressMap = new Map();
const ALL = { stages: STAGES, courses: COURSES, certs: true };
const html = readTrackerHtml();
const L65_DESCRIPTION =
  "Portfolio v1 by 31 Jan, in the first week of this phase: public HTTPS deploy of NexusRAG, README, 2-minute demo and real eval numbers";

/** Made-up published admin resources: one under l3-9 (made before M24), one under l6-5. */
const ADDED: PublishedContent = {
  papers: [],
  books: [],
  ids: ["xr3-9-1", "xr6-5-1"],
  resources: {
    "l3-9": [{ id: "xr3-9-1", taskId: "l3-9", publishedAt: "2026-12-01T03:30:00.000Z", title: "A made-up admin deploy guide", url: "https://example.com/xr37", by: "", type: "article", length: "", level: "beginner", why: "" }],
    "l6-5": [{ id: "xr6-5-1", taskId: "l6-5", publishedAt: "2026-12-01T03:30:00.000Z", title: "A made-up admin ECS note", url: "https://example.com/xr65", by: "", type: "article", length: "", level: "beginner", why: "" }],
  },
};

const rowsOf = (cards: ReturnType<typeof roadmapView>) => cards.flatMap((card) => card.rows);
const resources = c.resources as TrackerContent["resources"];
const ownResources = (taskId: string) => (resources[taskId]?.items ?? []).map((_, k) => resourceId(taskId, k));

describe("l3-9 retired into l6-5 (24.2)", () => {
  const cards = roadmapView(c, empty, TODAY, LABS, undefined, undefined, ALL);
  const l65 = rowsOf(cards).find((r) => r.id === "l6-5")!;

  it("is retired and still stored, with its resources and labs", () => {
    expect(c.retired).toContain("l3-9");
    expect(TASK_RESOURCES_FROM).toEqual({ "l6-5": "l3-9" });
    const stored = new Set(listItems(c, COURSES, LABS).map((i) => i.id));
    for (const id of ["l3-9", "r3-9-1", "r3-9-2", "lb3-9-1", "lb3-9-2", "lb6-5-3"]) expect(stored.has(id), id).toBe(true);
    expect(listTrackerItems(c).find((i) => i.id === "l3-9")?.title).toBe("Portfolio v1: public deploy");
  });

  it("names only a retired task as a source, shown under a task that isn't retired", () => {
    for (const [host, from] of Object.entries(TASK_RESOURCES_FROM)) {
      expect(c.retired, from).toContain(from);
      expect(c.retired, host).not.toContain(host);
      expect(resources[from]?.items.length ?? 0, from).toBeGreaterThan(0);
    }
  });

  it("is never shown, counted or offered; its labs hide with it", () => {
    const ids = rowsOf(cards).flatMap((r) => [r.id, ...(r.labs?.map((l) => l.id) ?? [])]);
    for (const id of ["l3-9", "lb3-9-1", "lb3-9-2"]) expect(ids, id).not.toContain(id);
    expect(cards.find((card) => card.key === "phase-3")!.rows.map((r) => r.id)).toEqual(["l3-1", "l3-2", "l3-3", "l3-4", "l3-5", "l3-6", "l3-7", "l3-8"]);
    expect(learningIds(c)).not.toContain("l3-9");
    expect(milestoneIds(c)).not.toContain("l3-9");
    const offered = listMarkableItems(c, COURSES, OWNER_SECTIONS, LABS).map((i) => i.id);
    for (const id of ["l3-9", "lb3-9-1", "lb3-9-2"]) expect(offered, id).not.toContain(id);
    expect(withDescription({ itemId: "l3-9", done: true, note: "", link: "", doneAt: null, updatedAt: null, starredAt: null, startedAt: null }).retired).toBe(true);
  });

  it("gives l6-5 the description and keeps its title", () => {
    expect(l65.title).toBe("Deploy NexusRAG or major components to AWS");
    expect(l65.description).toBe(L65_DESCRIPTION);
  });

  it("shows l3-9's resources under l6-5, after its own, numbered on, with their own ids", () => {
    const own = ownResources("l6-5");
    expect(own.length).toBeGreaterThan(0);
    expect(l65.resources!.taskId).toBe("l6-5");
    expect(l65.resources!.rows.map((r) => r.id)).toEqual([...own, "r3-9-1", "r3-9-2"]);
    expect(l65.resources!.rows.map((r) => r.index)).toEqual([...own, "r3-9-1", "r3-9-2"].map((_, k) => `${k + 1}.`));
    // The "start here" advice stays l6-5's own.
    expect(l65.resources!.start).toBe(resources["l6-5"].start);
    // Their titles are in l6-5's search text; as a Lab task's resources they carry the lab tag.
    for (const r of resources["l3-9"].items) expect(rowSearchText(l65)).toContain(r.title.toLowerCase());
    for (const r of l65.resources!.rows) expect(r.tags, r.id).toEqual([LAB_TAG]);
  });

  it("puts admin resources after each list's code ones: l6-5's, then l3-9's", () => {
    const row = rowsOf(roadmapView(c, empty, TODAY, LABS, ADDED)).find((r) => r.id === "l6-5")!;
    expect(row.resources!.rows.map((r) => r.id)).toEqual([...ownResources("l6-5"), "xr6-5-1", "r3-9-1", "r3-9-2", "xr3-9-1"]);
  });

  it("counts their ticks in l6-5's list only", () => {
    const done = { ...EMPTY_RECORD, done: true, doneAt: "2026-12-19T03:30:00.000Z" };
    const row = rowsOf(roadmapView(c, new Map([["r3-9-1", done]]), TODAY, LABS)).find((r) => r.id === "l6-5")!;
    expect(row.resources!.done).toBe(1);
    expect(row.done).toBe(false);
  });

  it("appends lb6-5-3 to l6-5's labs", () => {
    expect(l65.labs!.map((l) => [l.id, l.title])).toEqual([
      ["lb6-5-1", "Push the NexusRAG image to Amazon ECR"],
      ["lb6-5-2", "Run the NexusRAG image on Amazon ECS behind HTTPS"],
      ["lb6-5-3", "NexusRAG README with a 2-minute demo and real eval numbers"],
    ]);
  });

  it("finds a moved resource by search, under l6-5 in Phase 6, with l6-5's list open", () => {
    const v = computeVisibility(filterEntries(cards), { ...EMPTY_FILTER, q: "r3-9-1" });
    expect([...v.items].sort()).toEqual(["l6-5", "r3-9-1"]);
    expect([...v.sections]).toEqual(["phase-6"]);
    expect(v.openParents.has("l6-5")).toBe(true);
  });

  it("deep links: #item-r3-9-1 opens Phase 6 and l6-5's list; l3-9 and its labs open nothing", () => {
    const index = stageRowIndex(cards);
    const moved = movedResourceIndex(cards);
    expect(moved).toEqual({ "r3-9-1": "l6-5", "r3-9-2": "l6-5" });
    for (const id of ["r3-9-1", "r3-9-2"]) {
      expect(index[id], id).toBe("phase-6");
      expect(roadmapPhaseOf(`item-${id}`, index, c.retired), id).toBe("phase-6");
      expect(resourceListOf(`item-${id}`, moved), id).toBe("l6-5");
    }
    // Unmoved resources keep their own list (AIP-C01 step 1's list keeps l7-5's id, M23).
    expect(resourceListOf("item-r6-5-1", moved)).toBe("l6-5");
    expect(resourceListOf("item-r7-5-1", moved)).toBe("l7-5");
    expect(resourceListOf("item-xr2-3-1", moved)).toBe("l2-3");
    expect(resourceListOf("item-l6-5", moved)).toBeNull();
    for (const id of ["item-l3-9", "item-lb3-9-1", "item-lb3-9-2"]) expect(roadmapPhaseOf(id, index, c.retired), id).toBeNull();
    expect(roadmapPhaseOf("item-lb6-5-3", index, c.retired)).toBe("phase-6");
    // An admin resource made under l3-9 moves too.
    const withAdmin = roadmapView(c, empty, TODAY, LABS, ADDED);
    expect(movedResourceIndex(withAdmin)["xr3-9-1"]).toBe("l6-5");
    expect(stageRowIndex(withAdmin)["xr3-9-1"]).toBe("phase-6");
  });

  it("offers them on Home and Insights right after l6-5's own resources, placed in Phase 6", () => {
    const items = listMarkableItems(c, COURSES, OWNER_SECTIONS, LABS, ADDED);
    const ids = items.map((i) => i.id);
    const at = ids.indexOf("l6-5");
    expect(ids.slice(at, at + ownResources("l6-5").length + 5)).toEqual(["l6-5", ...ownResources("l6-5"), "xr6-5-1", "r3-9-1", "r3-9-2", "xr3-9-1"]);
    for (const id of ["r3-9-1", "xr3-9-1"]) {
      expect(items.find((i) => i.id === id), id).toMatchObject({
        page: "roadmap",
        group: "resources",
        homePlace: "Roadmap · Phase 6 · learning resource",
        insightsPlace: "Phase 6 · Deploy NexusRAG or major components to AWS",
        href: `/roadmap#item-${id}`,
      });
    }
    for (const id of ["r3-9-1", "r3-9-2", "xr3-9-1", "lb6-5-3"]) expect(ids.filter((x) => x === id), id).toHaveLength(1);
  });

  it("is retired in the tracker artifact too: no l3-9 row, l6-5 with its description", () => {
    expect(extractContent(html).retired).toContain("l3-9");
    const start = html.indexOf("const PHASES");
    const end = html.indexOf("function renderScaler");
    const rendered: string = new Function(`${html.slice(start, end)}\nreturn renderRoadmap();`)();
    expect(rendered).not.toContain('data-id="l3-9"');
    expect(rendered).toContain('data-id="l6-5"');
    expect(rendered).toContain(L65_DESCRIPTION);
  });
});

describe("phase tags on project tasks (24.3)", () => {
  it("give every project task a non-empty list of phase numbers from 1 to 10 (an optional project: 12), one list per task", () => {
    for (const p of c.projects) {
      expect(p.phases, p.name).toHaveLength(p.tasks.length);
      for (const list of p.phases) {
        expect(list.length, p.name).toBeGreaterThan(0);
        for (const n of list) {
          expect(Number.isInteger(n), p.name).toBe(true);
          expect(p.optional ? n === 12 : n >= 1 && n <= 10, `${p.name}: ${n}`).toBe(true);
        }
        expect([...list].sort((a, b) => a - b), p.name).toEqual(list);
        expect(new Set(list).size, p.name).toBe(list.length);
      }
    }
  });

  it("are exactly 24.3's, in the tracker and the app", () => {
    const expected = [
      [[2], [3], [3, 7], [3, 7], [3, 5, 7], [3, 6], [10], [10]],
      [[5], [5], [5], [5], [5, 7], [5], [5], [10]],
      [[7], [7], [7], [7], [7], [7], [7]],
      [[10], [10], [10], [10], [10], [10]],
      [[12], [12], [12], [12], [12], [12]],
      [[12], [12], [12], [12], [12], [12]],
    ];
    expect(c.projects.map((p) => p.phases)).toEqual(expected);
    expect(extractContent(html).projects.map((p: { phases: number[][] }) => p.phases)).toEqual(expected);
  });

  it("read \"Phase 3\", \"Phases 3 and 7\", \"Phases 3, 5 and 7\"", () => {
    expect(projectPhasesText([3])).toBe("Phase 3");
    expect(projectPhasesText([3, 7])).toBe("Phases 3 and 7");
    expect(projectPhasesText([3, 5, 7])).toBe("Phases 3, 5 and 7");
    expect(projectPhasesText([1, 3, 5, 7])).toBe("Phases 1, 3, 5 and 7");
    expect(projectPhasesText([])).toBe("");
    expect(projectPhasesText(undefined)).toBe("");
  });

  it("show in each project task row's meta line, and search finds them", () => {
    const cards = projectsView(c, empty);
    const meta = Object.fromEntries(cards.flatMap((card) => card.rows.map((r) => [r.id, r.meta])));
    expect(meta).toMatchObject({ "p1-1": "Phase 2", "p1-2": "Phase 3", "p1-3": "Phases 3 and 7", "p1-5": "Phases 3, 5 and 7", "p1-6": "Phases 3 and 6", "p2-5": "Phases 5 and 7", "p2-7": "Phase 5", "p3-1": "Phase 7", "p1-7": "Phase 10", "p2-8": "Phase 10", "p4-1": "Phase 10", "p3-7": "Phase 7", "p5-1": "Phase 12", "p6-6": "Phase 12" });
    for (const card of cards) for (const r of card.rows) expect(r.meta, r.id).toMatch(/^Phases? \d/);
    const found = (q: string) => [...computeVisibility(filterEntries(cards), { ...EMPTY_FILTER, q }).items].sort();
    expect(found("phases 3, 5 and 7")).toEqual(["p1-5"]);
    expect(found("phases 3 and 6")).toEqual(["p1-6"]);
  });

  it("show the same text in the tracker artifact's project rows", () => {
    const start = html.indexOf("const PHASES");
    const end = html.indexOf("function renderCareer");
    const rendered: string = new Function(`${html.slice(start, end)}\nreturn renderProjects();`)();
    const rows = [...rendered.matchAll(/data-id="(p\d+-\d+)" data-search="([^"]*)">[\s\S]*?<span class="meta">([^<]*)<\/span>/g)].map(([, id, search, m]) => [id, search, m]);
    expect(rows).toHaveLength(c.projects.reduce((n, p) => n + p.tasks.length, 0));
    const p15 = rows.find(([id]) => id === "p1-5")!;
    expect(p15[2]).toBe("Phases 3, 5 and 7");
    expect(p15[1]).toContain("phases 3, 5 and 7");
    expect(rows.find(([id]) => id === "p1-1")![2]).toBe("Phase 2");
  });
});
