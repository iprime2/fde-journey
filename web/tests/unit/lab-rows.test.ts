// M18 (design spec 20): a Lab row under every Lab-tagged roadmap task, with its own id
// `lb{phase}-{task}`. Its tick is its own: it never ticks the task, the task never ticks it, and no
// existing count moves when it is ticked. Made-up progress only.
import { describe, expect, it } from "vitest";
import { COURSES } from "@/content/courses";
import { LABS } from "@/content/labs";
import { trackerContent as c } from "@/content/tracker-data";
import { OWNER_SECTIONS } from "@/lib/access-types";
import { EMPTY_FILTER, computeVisibility } from "@/lib/filter";
import { DEFAULT_LAB_TITLE, itemKind, labId, labName, labTitle, listItems, listLabItems, listTrackerItems } from "@/lib/ids";
import { computeInsights } from "@/lib/insights";
import { inProgressGroups, listMarkableItems } from "@/lib/marks";
import { EMPTY_RECORD, type ProgressMap } from "@/lib/progress";
import { dashboardModel, navCounts } from "@/lib/summary";
import { ITEM_IDS, noteIdSchema, tickableIdSchema } from "@/lib/validation";
import { LAB_META, LAB_TAG, NOTE_PLACEHOLDERS, filterEntries, resourceProgress, resourceTicks, roadmapView } from "@/lib/views";

const TODAY = "2026-11-25";
const AT = "2026-11-25T03:30:00.000Z";
const done = { ...EMPTY_RECORD, done: true, doneAt: AT };
const empty: ProgressMap = new Map();
// The app passes content/labs.ts LABS (roadmapView and listMarkableItems default to no overrides).
const tasks = (progress: ProgressMap) => roadmapView(c, progress, TODAY, undefined, undefined, LABS).flatMap((card) => card.rows);
const task = (id: string, progress: ProgressMap = empty) => tasks(progress).find((r) => r.id === id)!;
const titleOf = (id: string) => listTrackerItems(c).find((i) => i.id === id)!.title;

describe("lab ids", () => {
  it("come from the task's id", () => {
    expect(labId("l2-8")).toBe("lb2-8");
    expect(labId("l2-5")).toBe("lb2-5");
    expect(labId("l10-12")).toBe("lb10-12");
  });

  it("are a Roadmap kind, told apart from the task (lb before l)", () => {
    expect(itemKind("lb2-5")).toBe("roadmap");
    expect(itemKind("l2-5")).toBe("roadmap");
    for (const id of ["lb", "lb2", "lb0-1", "lb2-0", "lb2-5-1", "Lb2-5", "lb2-5 "]) expect(itemKind(id), id).toBeNull();
  });

  it("are exactly 27, one per Lab task, appended after every other item", () => {
    const items = listItems(c, COURSES, LABS);
    const labs = items.filter((i) => i.id.startsWith("lb"));
    expect(labs).toHaveLength(27);
    expect(labs.map((i) => i.id)).toEqual(c.labTasks.map(labId));
    expect(items.slice(-27)).toEqual(labs);
    // Ids never depend on the content's titles.
    expect(listLabItems(c).map((i) => i.id)).toEqual(listLabItems(c, LABS).map((i) => i.id));
    for (const l of labs) expect(ITEM_IDS.has(l.id), l.id).toBe(true);
    expect(tickableIdSchema.safeParse("lb2-5").success).toBe(true);
    // A task that isn't a lab has no Lab row.
    expect(tickableIdSchema.safeParse("lb2-6").success).toBe(false);
  });

  it("take a note and a link (Add note), only on a Lab task", () => {
    expect(noteIdSchema.safeParse("lb2-5").success).toBe(true);
    expect(noteIdSchema.safeParse("lb2-6").success).toBe(false);
  });
});

describe("content/labs.ts", () => {
  it("only names Lab tasks", () => {
    for (const id of Object.keys(LABS)) expect(c.labTasks, id).toContain(id);
  });

  it("gives every link as https, and l2-5 its Lab 01 title and repo link", () => {
    for (const [id, lab] of Object.entries(LABS)) if (lab.url) expect(lab.url, id).toMatch(/^https:\/\//);
    expect(LABS["l2-5"]).toEqual({
      title: "Lab 01: RAG with Qdrant, answered by Claude or DeepSeek",
      url: "https://github.com/iprime2/ai-engineering-labs/tree/main/labs/01-rag-deepseek-qdrant",
    });
  });

  it("titles and names rows: the content's own, or the defaults", () => {
    expect(DEFAULT_LAB_TITLE).toBe("Hands-on lab");
    expect(labTitle("l2-5", LABS)).toBe(LABS["l2-5"].title);
    expect(labTitle("l2-8", LABS)).toBe("Hands-on lab");
    expect(labName("l2-5", "Anything", LABS)).toBe(LABS["l2-5"].title);
    expect(labName("l2-8", titleOf("l2-8"), LABS)).toBe(`Hands-on lab for ${titleOf("l2-8")}`);
  });
});

describe("the Roadmap's Lab row", () => {
  it("takes its overrides only from the labs argument (every function defaults to none; the app passes LABS)", () => {
    const plain = roadmapView(c, empty, TODAY).flatMap((card) => card.rows).find((r) => r.id === "l2-5")!.lab!;
    expect(plain.title).toBe(DEFAULT_LAB_TITLE);
    expect(plain.url).toBeUndefined();
    expect(listMarkableItems(c, COURSES, OWNER_SECTIONS).find((i) => i.id === "lb2-5")!.title).toBe(`Hands-on lab for ${titleOf("l2-5")}`);
    expect(listLabItems(c).find((i) => i.id === "lb2-5")!.title).toBe(DEFAULT_LAB_TITLE);
    expect(task("l2-5").lab!.title).toBe(LABS["l2-5"].title);
  });

  it("is on exactly the 27 Lab tasks", () => {
    const withLab = tasks(empty).filter((r) => r.lab).map((r) => r.id);
    expect(withLab).toEqual(c.labTasks);
  });

  it("shows the title, the meta line, the lab's tag, and a link only where the content has one", () => {
    const l25 = task("l2-5").lab!;
    expect(l25).toMatchObject({ id: "lb2-5", title: LABS["l2-5"].title, name: LABS["l2-5"].title, url: LABS["l2-5"].url, meta: LAB_META, tags: [LAB_TAG], notePlaceholder: NOTE_PLACEHOLDERS.lab });
    const l28 = task("l2-8").lab!;
    expect(l28).toMatchObject({ id: "lb2-8", title: "Hands-on lab", name: `Hands-on lab for ${titleOf("l2-8")}`, meta: LAB_META });
    expect(l28.url).toBeUndefined();
    expect(l28.why).toBeUndefined();
    // Every other Lab row is the default one.
    for (const r of tasks(empty).filter((t) => t.lab && t.id !== "l2-5")) expect(r.lab!.url, r.id).toBeUndefined();
  });

  it("ticks on its own: the task, its resources and the card's count don't move", () => {
    const lab = new Map([["lb2-8", done]]);
    expect(task("l2-8", lab).lab!.done).toBe(true);
    expect(task("l2-8", lab).done).toBe(false);
    expect(resourceProgress(resourceTicks(task("l2-8", lab).resources!))).toEqual(resourceProgress(resourceTicks(task("l2-8").resources!)));
    const card = (p: ProgressMap) => roadmapView(c, p, TODAY).find((x) => x.key === "phase-2")!.done;
    expect(card(lab)).toBe(0);

    const taskDone = new Map([["l2-8", done]]);
    expect(task("l2-8", taskDone).done).toBe(true);
    expect(task("l2-8", taskDone).lab!.done).toBe(false);
  });

  it("never sits in the resource list: the list's rows are the resources only", () => {
    for (const r of tasks(empty)) for (const child of r.resources?.rows ?? []) expect(child.id.startsWith("lb"), child.id).toBe(false);
  });
});

describe("search and filters", () => {
  const entries = (p: ProgressMap) => filterEntries(roadmapView(c, p, TODAY, undefined, undefined, LABS));

  it("searching a Lab row's title or id shows it with its task, without opening the list", () => {
    for (const q of ["lb2-5", "qdrant, answered"]) {
      const v = computeVisibility(entries(empty), { ...EMPTY_FILTER, q });
      expect(v.items.has("lb2-5"), q).toBe(true);
      expect(v.items.has("l2-5"), q).toBe(true);
      expect(v.openParents.has("l2-5"), q).toBe(false);
    }
  });

  it("searching the task's title shows its Lab row too", () => {
    const v = computeVisibility(entries(empty), { ...EMPTY_FILTER, q: titleOf("l2-8") });
    expect(v.items.has("l2-8")).toBe(true);
    expect(v.items.has("lb2-8")).toBe(true);
  });

  it("\"Not done\" keeps a done task shown while its lab is still open; a done lab drops out", () => {
    const resources = task("l2-8").resources!.rows.map((r) => r.id);
    const allDone = new Map(["l2-8", ...resources].map((id) => [id, done] as const));
    const open = { ...EMPTY_FILTER, status: "open" as const };
    let v = computeVisibility(entries(allDone), open);
    expect(v.items.has("l2-8")).toBe(true);
    expect(v.items.has("lb2-8")).toBe(true);
    expect(v.openParents.has("l2-8")).toBe(false);
    allDone.set("lb2-8", done);
    v = computeVisibility(entries(allDone), open);
    expect(v.items.has("l2-8")).toBe(false);
    expect(v.items.has("lb2-8")).toBe(false);
  });

  it("searching the meta line's words finds no Lab row (it is the same on every lab)", () => {
    expect(task("l2-5").lab!.meta).toBe(LAB_META);
    const labEntries = entries(empty).filter((e) => e.id.startsWith("lb"));
    expect(labEntries).toHaveLength(27);
    for (const e of labEntries) expect(e.text, e.id).not.toContain("built and runs");
    for (const q of ["built and runs", "done when"]) {
      const v = computeVisibility(entries(empty), { ...EMPTY_FILTER, q });
      expect([...v.items].filter((id) => id.startsWith("lb")), q).toEqual([]);
    }
  });

  it("\"Labs only\" shows every Lab row", () => {
    const v = computeVisibility(entries(empty), { ...EMPTY_FILTER, tag: LAB_TAG });
    for (const id of c.labTasks) expect(v.items.has(labId(id)), id).toBe(true);
  });
});

describe("existing counts are unchanged by ticking every Lab row", () => {
  const labsDone: ProgressMap = new Map(c.labTasks.map((id) => [labId(id), done] as const));

  it("Roadmap nav count, the tiles and each phase card", () => {
    expect(navCounts(c, labsDone)).toEqual(navCounts(c, empty));
    // Tiles and the panel; `hasProgress` turns true, as it does after any save (it hides the first-visit banner).
    expect({ ...dashboardModel(c, labsDone, TODAY), hasProgress: false }).toEqual(dashboardModel(c, empty, TODAY));
    const cards = (p: ProgressMap) => roadmapView(c, p, TODAY).map((card) => [card.key, card.done, card.rows.length]);
    expect(cards(labsDone)).toEqual(cards(empty));
  });

  it("Insights: the phase, certifications and learning resources this month; labs count as Roadmap completions", () => {
    const settings = { sections: OWNER_SECTIONS, scalerUnlocked: true };
    const input = { nowMs: Date.parse("2026-11-25T12:00:00.000Z"), events: [], settings, content: c, courses: COURSES };
    const row = (itemId: string) => ({ itemId, done: true, doneAt: AT });
    const none = computeInsights({ ...input, progress: [] });
    const withLabs = computeInsights({ ...input, progress: c.labTasks.map((id) => row(labId(id))) });
    expect(withLabs.phase).toEqual(none.phase);
    expect(withLabs.certs).toEqual(none.certs);
    expect(withLabs.thisMonth.resourcesDone).toBe(0);
    expect(withLabs.weekly.at(-1)!.byKind.roadmap).toBe(27);
    expect(withLabs.weekly.at(-1)!.byKind.resources).toBe(0);
  });
});

describe("Home, Insights, the weekly plan and the pickers (lib/marks.ts)", () => {
  const items = listMarkableItems(c, COURSES, OWNER_SECTIONS, undefined, LABS);
  const ids = items.map((i) => i.id);

  it("list each Lab row once, after its task's resources, with the Roadmap tasks", () => {
    for (const taskId of c.labTasks) expect(ids.filter((id) => id === labId(taskId)), taskId).toHaveLength(1);
    const at = ids.indexOf("l2-8");
    const resources = c.resources["l2-8"]?.items.length ?? 0;
    expect(ids[at + resources + 1]).toBe("lb2-8");
    expect(items.find((i) => i.id === "lb2-8")).toEqual({
      id: "lb2-8",
      title: `Hands-on lab for ${titleOf("l2-8")}`,
      page: "roadmap",
      group: "tasks",
      homePlace: "Roadmap · Phase 2",
      insightsPlace: "Phase 2",
      href: "/roadmap#item-lb2-8",
    });
    expect(items.find((i) => i.id === "lb2-5")!.title).toBe(LABS["l2-5"].title);
  });

  it("show an In progress Lab row on Insights under Roadmap tasks", () => {
    const progress: ProgressMap = new Map([["lb2-5", { ...EMPTY_RECORD, startedAt: AT }]]);
    const groups = inProgressGroups(items, progress, Date.parse(AT));
    expect(groups.map((g) => [g.group, g.entries.map((e) => e.id)])).toEqual([["tasks", ["lb2-5"]]]);
  });
});
