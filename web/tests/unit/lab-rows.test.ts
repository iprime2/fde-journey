// M18 and M19 (design spec 20): every Lab-tagged roadmap task has one or more labs (content/labs.ts),
// each its own item `lb{phase}-{task}-{n}`, shown as the task's Labs group. A lab's tick is its own:
// it never ticks the task or another lab, the task never ticks it, and no existing count moves when
// it is ticked. Made-up progress only.
import { describe, expect, it } from "vitest";
import { COURSES } from "@/content/courses";
import { LABS } from "@/content/labs";
import { trackerContent as c } from "@/content/tracker-data";
import { OWNER_SECTIONS } from "@/lib/access-types";
import { EMPTY_FILTER, computeVisibility } from "@/lib/filter";
import { itemKind, labId, listItems, listLabItems, listTrackerItems } from "@/lib/ids";
import { computeInsights } from "@/lib/insights";
import { inProgressGroups, listMarkableItems } from "@/lib/marks";
import { EMPTY_RECORD, type ProgressMap } from "@/lib/progress";
import { dashboardModel, navCounts } from "@/lib/summary";
import { ITEM_IDS, noteIdSchema, tickableIdSchema } from "@/lib/validation";
import { LAB_TAG, NOTE_PLACEHOLDERS, filterEntries, resourceProgress, resourceTicks, roadmapView } from "@/lib/views";
import { DEFAULT_TIME_ZONE } from "@/lib/time-zone";
import { startedOf } from "./support/started";

const TODAY = "2026-11-25";
const AT = "2026-11-25T03:30:00.000Z";
const done = { ...EMPTY_RECORD, done: true, doneAt: AT };
const empty: ProgressMap = new Map();
// The app passes content/labs.ts LABS (roadmapView and listMarkableItems require it).
const tasks = (progress: ProgressMap) => roadmapView(c, progress, TODAY, LABS).flatMap((card) => card.rows);
const task = (id: string, progress: ProgressMap = empty) => tasks(progress).find((r) => r.id === id)!;
const titleOf = (id: string) => listTrackerItems(c).find((i) => i.id === id)!.title;
/** Every lab id, tasks in roadmap order, labs in list order. */
const ALL_LAB_IDS = c.labTasks.flatMap((taskId) => (LABS[taskId] ?? []).map((_, k) => labId(taskId, k)));
/** The Lab tasks on the page: a retired one (l3-9, retired into l6-5 in M24) keeps its labs but hides them. */
const SHOWN_LAB_TASKS = c.labTasks.filter((id) => !c.retired.includes(id));
const SHOWN_LAB_IDS = SHOWN_LAB_TASKS.flatMap((taskId) => (LABS[taskId] ?? []).map((_, k) => labId(taskId, k)));

describe("content/labs.ts", () => {
  it("gives every Lab task at least one lab, and names only Lab tasks", () => {
    for (const id of c.labTasks) expect(LABS[id]?.length ?? 0, id).toBeGreaterThanOrEqual(1);
    for (const id of Object.keys(LABS)) expect(c.labTasks, id).toContain(id);
  });

  it("titles every lab, uniquely within its task (and across tasks, so no two labs share a control's name)", () => {
    for (const [id, list] of Object.entries(LABS)) {
      for (const lab of list) expect(lab.title.trim(), id).not.toBe("");
      const titles = list.map((l) => l.title);
      expect(new Set(titles).size, id).toBe(titles.length);
    }
    const all = Object.values(LABS).flatMap((list) => list.map((l) => l.title));
    expect(new Set(all).size).toBe(all.length);
  });

  it("appends l6-5's third lab, the README that l3-9's second lab asked for (M24, design spec 24.2)", () => {
    expect(LABS["l6-5"].map((l) => l.title)).toEqual([
      "Push the NexusRAG image to Amazon ECR",
      "Run the NexusRAG image on Amazon ECS behind HTTPS",
      "NexusRAG README with a 2-minute demo and real eval numbers",
    ]);
    expect(labId("l6-5", 2)).toBe("lb6-5-3");
    // l3-9's labs keep their ids and titles: saved ticks stay on them.
    expect(LABS["l3-9"].map((l) => l.title)).toEqual(["Public HTTPS URL for NexusRAG (the AWS deploy of l6-5)", "README with a 2-minute demo and real eval numbers"]);
  });

  it("gives every link as https, and l2-5's first lab the Lab 01 repo link", () => {
    for (const [id, list] of Object.entries(LABS)) for (const lab of list) if (lab.url) expect(lab.url, id).toMatch(/^https:\/\//);
    expect(LABS["l2-5"][0]).toEqual({
      title: "Lab 01: RAG with Qdrant, answered by Claude or DeepSeek",
      url: "https://github.com/iprime2/ai-engineering-labs/tree/main/labs/01-rag-deepseek-qdrant",
    });
    // Only that one has a link today.
    expect(Object.values(LABS).flatMap((list) => list.filter((l) => l.url))).toHaveLength(1);
  });

  it("splits l2-8 into its Langfuse and Ragas labs", () => {
    expect(LABS["l2-8"].map((l) => l.title)).toEqual(["Trace the retrieval prototype in Langfuse", "First Ragas run: faithfulness, answer relevancy and context precision"]);
  });
});

describe("lab ids", () => {
  it("come from the task's id and the lab's place in its list", () => {
    expect(labId("l2-8", 0)).toBe("lb2-8-1");
    expect(labId("l2-5", 2)).toBe("lb2-5-3");
    expect(labId("l10-12", 9)).toBe("lb10-12-10");
  });

  it("are a Roadmap kind, told apart from the task (lb before l); the two-part M18 id is retired", () => {
    expect(itemKind("lb2-5-1")).toBe("roadmap");
    expect(itemKind("l2-5")).toBe("roadmap");
    for (const id of ["lb", "lb2", "lb2-5", "lb0-1-1", "lb2-0-1", "lb2-5-0", "lb2-5-1-1", "Lb2-5-1", "lb2-5-1 "]) expect(itemKind(id), id).toBeNull();
  });

  it("are one per lab in the content, appended after every other item", () => {
    const items = listItems(c, COURSES, LABS);
    const labs = items.filter((i) => i.id.startsWith("lb"));
    expect(labs).toHaveLength(Object.values(LABS).reduce((n, list) => n + list.length, 0));
    expect(labs.map((i) => i.id)).toEqual(ALL_LAB_IDS);
    expect(items.slice(-labs.length)).toEqual(labs);
    expect(listLabItems(c, LABS).find((i) => i.id === "lb2-8-2")).toEqual({ id: "lb2-8-2", title: LABS["l2-8"][1].title, group: "lab" });
    for (const l of labs) expect(ITEM_IDS.has(l.id), l.id).toBe(true);
  });

  it("can be ticked and take a note only when the lab exists", () => {
    for (const schema of [tickableIdSchema, noteIdSchema]) {
      expect(schema.safeParse("lb2-5-1").success).toBe(true);
      expect(schema.safeParse("lb2-5-3").success).toBe(true);
      // Retired (M18), past the end of the list, or not a Lab task.
      for (const id of ["lb2-5", "lb2-5-4", "lb2-6-1"]) expect(schema.safeParse(id).success, id).toBe(false);
    }
  });
});

describe("the Roadmap's Labs group", () => {
  it("is on exactly the 40 shown Lab tasks (41 stored, l3-9 retired), one row per lab in content order", () => {
    const withLabs = tasks(empty).filter((r) => r.labs);
    expect(SHOWN_LAB_TASKS).toHaveLength(40);
    expect(withLabs.map((r) => r.id)).toEqual(SHOWN_LAB_TASKS);
    for (const r of withLabs) expect(r.labs!.map((l) => [l.id, l.title]), r.id).toEqual(LABS[r.id].map((l, k) => [labId(r.id, k), l.title]));
  });

  it("is left out when the labs argument is empty (it is required; the app passes LABS, the plan's soft lock {})", () => {
    expect(roadmapView(c, empty, TODAY, {}).flatMap((card) => card.rows).some((r) => r.labs)).toBe(false);
    expect(listMarkableItems(c, COURSES, OWNER_SECTIONS, {}).some((i) => i.id.startsWith("lb"))).toBe(false);
  });

  it("gives each row its title, the lab's tag and placeholder, no meta line, and a link only where the content has one", () => {
    const [first, second, third] = task("l2-5").labs!;
    expect(first).toMatchObject({ id: "lb2-5-1", title: LABS["l2-5"][0].title, url: LABS["l2-5"][0].url, tags: [LAB_TAG], notePlaceholder: NOTE_PLACEHOLDERS.lab });
    expect(second).toMatchObject({ id: "lb2-5-2", title: LABS["l2-5"][1].title });
    expect(third).toMatchObject({ id: "lb2-5-3", title: LABS["l2-5"][2].title });
    for (const r of tasks(empty).flatMap((t) => t.labs ?? [])) {
      if (r.id !== "lb2-5-1") expect(r.url, r.id).toBeUndefined();
      expect(r.meta, r.id).toBeUndefined();
      expect(r.why, r.id).toBeUndefined();
    }
  });

  it("ticks each lab on its own: the task, its other labs, its resources and the card's count don't move", () => {
    const lab = new Map([["lb2-8-1", done]]);
    expect(task("l2-8", lab).labs!.map((l) => l.done)).toEqual([true, false]);
    expect(task("l2-8", lab).done).toBe(false);
    expect(resourceProgress(resourceTicks(task("l2-8", lab).resources!))).toEqual(resourceProgress(resourceTicks(task("l2-8").resources!)));
    const card = (p: ProgressMap) => roadmapView(c, p, TODAY, LABS).find((x) => x.key === "phase-2")!.done;
    expect(card(lab)).toBe(0);

    const taskDone = new Map([["l2-8", done]]);
    expect(task("l2-8", taskDone).done).toBe(true);
    expect(task("l2-8", taskDone).labs!.map((l) => l.done)).toEqual([false, false]);
  });

  it("never sits in the resource list: the list's rows are the resources only", () => {
    for (const r of tasks(empty)) for (const child of r.resources?.rows ?? []) expect(child.id.startsWith("lb"), child.id).toBe(false);
  });
});

describe("search and filters", () => {
  const entries = (p: ProgressMap) => filterEntries(roadmapView(c, p, TODAY, LABS));

  it("give every lab an entry under its task, marked as a lab", () => {
    expect(entries(empty).filter((e) => e.lab).map((e) => [e.id, e.parent])).toEqual(
      SHOWN_LAB_TASKS.flatMap((taskId) => LABS[taskId].map((_, k) => [labId(taskId, k), taskId])),
    );
  });

  it("searching a lab's title or id shows it with its task and opens the Labs group, not the resource list (M20)", () => {
    for (const q of ["lb2-5-2", "compared with lab 01"]) {
      const v = computeVisibility(entries(empty), { ...EMPTY_FILTER, q });
      expect([...v.items].filter((id) => id.startsWith("lb")), q).toEqual(["lb2-5-2"]);
      expect(v.items.has("l2-5"), q).toBe(true);
      expect(v.openParents.has("l2-5"), q).toBe(false);
      expect([...v.openLabParents], q).toEqual(["l2-5"]);
    }
  });

  it("searching the task's title shows all its labs, and opens the group (the labs carry the title)", () => {
    const v = computeVisibility(entries(empty), { ...EMPTY_FILTER, q: titleOf("l2-8") });
    expect(v.items.has("l2-8")).toBe(true);
    expect(v.items.has("lb2-8-1")).toBe(true);
    expect(v.items.has("lb2-8-2")).toBe(true);
    expect(v.openLabParents.has("l2-8")).toBe(true);
  });

  it("a match in the resource list opens the list only, never the Labs group", () => {
    const resource = task("l2-8").resources!.rows[0];
    const v = computeVisibility(entries(empty), { ...EMPTY_FILTER, q: resource.id });
    expect(v.openParents.has("l2-8")).toBe(true);
    expect(v.openLabParents.size).toBe(0);
  });

  it("opens no Labs group for a search that matches only a task", () => {
    // (Without any search or filter every row matches, so the set is full, as openParents is; the
    // group reads it only while a search or filter is active.)
    const v = computeVisibility(entries(empty), { ...EMPTY_FILTER, q: "l2-5" });
    expect(v.items.has("l2-5")).toBe(true);
    expect(v.openLabParents.size).toBe(0);
  });

  it("\"Not done\" keeps a done task shown while one of its labs is open, its Labs group closed; once every lab is done, they drop out", () => {
    const resources = task("l2-8").resources!.rows.map((r) => r.id);
    const p = new Map(["l2-8", ...resources, "lb2-8-1"].map((id) => [id, done] as const));
    const open = { ...EMPTY_FILTER, status: "open" as const };
    let v = computeVisibility(entries(p), open);
    expect(v.items.has("l2-8")).toBe(true);
    expect(v.items.has("lb2-8-1")).toBe(false);
    expect(v.items.has("lb2-8-2")).toBe(true);
    expect(v.openParents.has("l2-8")).toBe(false);
    // The open lab matches "Not done", but "Not done" alone leaves the group closed (owner's choice).
    expect(v.openLabParents.has("l2-8")).toBe(false);
    // With a search that matches the lab as well, the group opens.
    expect(computeVisibility(entries(p), { ...open, q: "lb2-8-2" }).openLabParents.has("l2-8")).toBe(true);
    // With "Labs only" as well, it opens as it does without "Not done".
    expect(computeVisibility(entries(p), { ...open, tag: LAB_TAG }).openLabParents.has("l2-8")).toBe(true);
    p.set("lb2-8-2", done);
    v = computeVisibility(entries(p), open);
    expect(v.items.has("l2-8")).toBe(false);
    expect(v.items.has("lb2-8-2")).toBe(false);
    expect(v.openLabParents.has("l2-8")).toBe(false);
  });

  it("\"Labs only\" shows every lab, and every lab matches it directly, so each group opens as each list does", () => {
    const v = computeVisibility(entries(empty), { ...EMPTY_FILTER, tag: LAB_TAG });
    for (const id of SHOWN_LAB_IDS) expect(v.items.has(id), id).toBe(true);
    expect([...v.openLabParents]).toEqual(SHOWN_LAB_TASKS);
  });
});

describe("existing counts are unchanged by ticking every lab", () => {
  const labsDone: ProgressMap = new Map(ALL_LAB_IDS.map((id) => [id, done] as const));

  it("Roadmap nav count, the tiles and each phase card; only the tasks' In progress follows (M40)", () => {
    expect(ALL_LAB_IDS.length).toBeGreaterThan(c.labTasks.length);
    expect(navCounts(c, labsDone)).toEqual(navCounts(c, empty));
    // Tiles and the panel; `hasProgress` turns true, as it does after any save (it hides the first-visit banner).
    const [home, before] = [labsDone, empty].map((p) => dashboardModel(c, p, TODAY, DEFAULT_TIME_ZONE));
    expect(home.now.open.filter((t) => t.inProgress).map((t) => t.id)).toEqual(before.now.open.map((t) => t.id).filter((id) => c.labTasks.includes(id)));
    const open = home.now.open.map((t) => ({ ...t, inProgress: false }));
    expect({ ...home, now: { ...home.now, open }, hasProgress: false }).toEqual(before);
    const cards = (p: ProgressMap) => roadmapView(c, p, TODAY, LABS).map((card) => [card.key, card.done, card.rows.length]);
    expect(cards(labsDone)).toEqual(cards(empty));
  });

  it("Insights: the phase, certifications and learning resources this month; each lab counts as a Roadmap completion", () => {
    const settings = { sections: OWNER_SECTIONS, scalerUnlocked: true };
    const input = { nowMs: Date.parse("2026-11-25T12:00:00.000Z"), events: [], settings, content: c, courses: COURSES, labs: LABS };
    const row = (itemId: string) => ({ itemId, done: true, doneAt: AT });
    const none = computeInsights({ ...input, progress: [] });
    const withLabs = computeInsights({ ...input, progress: ALL_LAB_IDS.map(row) });
    expect(withLabs.phase).toEqual(none.phase);
    expect(withLabs.certs).toEqual(none.certs);
    expect(withLabs.thisMonth.resourcesDone).toBe(0);
    expect(withLabs.weekly.at(-1)!.byKind.roadmap).toBe(ALL_LAB_IDS.length);
    expect(withLabs.weekly.at(-1)!.byKind.resources).toBe(0);
    // A retired two-part id is unknown, so it never counts.
    expect(computeInsights({ ...input, progress: [row("lb2-5")] }).weekly.at(-1)!.byKind.roadmap).toBe(0);
  });
});

describe("Home, Insights, the weekly plan and the pickers (lib/marks.ts)", () => {
  const items = listMarkableItems(c, COURSES, OWNER_SECTIONS, LABS);
  const ids = items.map((i) => i.id);

  it("list each lab once, after its task's resources, in list order, with the Roadmap tasks", () => {
    for (const id of SHOWN_LAB_IDS) expect(ids.filter((x) => x === id), id).toHaveLength(1);
    // A retired task's labs are never offered (M24: l3-9's).
    for (const id of ["lb3-9-1", "lb3-9-2"]) expect(ids, id).not.toContain(id);
    const at = ids.indexOf("l2-8");
    const resources = c.resources["l2-8"]?.items.length ?? 0;
    expect(ids.slice(at + resources + 1, at + resources + 3)).toEqual(["lb2-8-1", "lb2-8-2"]);
    expect(items.find((i) => i.id === "lb2-8-2")).toEqual({
      id: "lb2-8-2",
      title: LABS["l2-8"][1].title,
      page: "roadmap",
      group: "tasks",
      homePlace: "Roadmap · Phase 2",
      insightsPlace: "Phase 2",
      href: "/roadmap#item-lb2-8-2",
    });
  });

  it("show an In progress lab on Insights under Roadmap tasks, with the task it puts In progress (M40)", () => {
    const progress: ProgressMap = new Map([["lb2-5-2", { ...EMPTY_RECORD, startedAt: AT }]]);
    const groups = inProgressGroups(items, startedOf(progress), Date.parse(AT));
    expect(groups.map((g) => [g.group, g.entries.map((e) => e.id)])).toEqual([["tasks", ["l2-5", "lb2-5-2"]]]);
  });
});
