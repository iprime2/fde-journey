// M16 (design spec 18): roadmap tasks whose result runs carry a "Lab" chip, in the app and in the
// tracker artifact. The list is pinned here so a change to it is a deliberate one.
import { describe, expect, it } from "vitest";
import { trackerContent as c } from "@/content/tracker-data";
import { EMPTY_FILTER, computeVisibility } from "@/lib/filter";
import { listTrackerItems } from "@/lib/ids";
import { CORE_CHIP, LAB_CHIP, filterEntries, roadmapView, rowSearchText } from "@/lib/views";
import { extractContent, readTrackerHtml } from "../../scripts/tracker-source.mjs";

const PLAN_LABS = [
  "l1-5", "l1-6", "l1-7",
  "l2-5", "l2-7", "l2-8",
  "l3-1", "l3-2", "l3-3", "l3-4", "l3-6", "l3-7",
  "l4-6", "l4-7", "l4-9", "l4-10", "l4-11", "l4-12",
  "l5-1", "l5-2", "l5-3", "l5-4", "l5-6",
  "l6-5",
  "l7-3", "l7-4",
  "l8-3",
];

const html = readTrackerHtml();
const TODAY = "2026-11-25";
const taskIds = listTrackerItems(c).filter((i) => /^l\d+-\d+$/.test(i.id)).map((i) => i.id);
const cards = roadmapView(c, new Map(), TODAY);
const tasks = cards.flatMap((card) => card.rows);
const task = (id: string) => tasks.find((r) => r.id === id)!;
/** One of the task's own resources has the whole word "lab" in its title or author. */
const resourcesSayLab = (id: string) =>
  ((c.resources as Record<string, { items: { title: string; by: string }[] }>)[id]?.items ?? []).some((r) => /\blab\b/i.test(`${r.title} ${r.by}`));

describe("the lab list", () => {
  it("is exactly the plan's 27 tasks, in roadmap order, in the tracker and the app", () => {
    expect(PLAN_LABS).toHaveLength(27);
    expect(c.labTasks).toEqual(PLAN_LABS);
    expect(extractContent(html).labTasks).toEqual(PLAN_LABS);
  });

  it("names only real roadmap tasks, once each", () => {
    expect(new Set(c.labTasks).size).toBe(c.labTasks.length);
    for (const id of c.labTasks) expect(taskIds, id).toContain(id);
    // Roadmap order: the same order the tasks have on the page.
    expect(taskIds.filter((id) => c.labTasks.includes(id))).toEqual(c.labTasks);
  });
});

describe("roadmap rows", () => {
  it("give every lab task the outlined Lab chip and no other task a chip", () => {
    expect(LAB_CHIP).toEqual({ label: "Lab", variant: "tag" });
    expect(tasks).toHaveLength(taskIds.length);
    for (const r of tasks) {
      if (PLAN_LABS.includes(r.id)) expect(r.chips, r.id).toEqual([LAB_CHIP]);
      else expect(r.chips, r.id).toBeUndefined();
    }
    expect(task("l1-5").chips).toEqual([LAB_CHIP]);
    expect(task("l1-1").chips).toBeUndefined();
    expect(task("l2-6").chips).toBeUndefined();
  });

  it("keep resource rows as they were: only Core chips", () => {
    for (const r of tasks.flatMap((t) => t.resources?.rows ?? [])) {
      if (r.chips) expect(r.chips, r.id).toEqual([CORE_CHIP]);
    }
  });

  it("put the chip in a lab row's search text, beside its resources", () => {
    expect(rowSearchText(task("l1-5"))).toMatch(/\blab\b/);
    // Resource titles stay searchable on a lab row.
    const withResources = PLAN_LABS.find((id) => task(id).resources)!;
    expect(rowSearchText(task(withResources))).toContain(task(withResources).resources!.rows[0].title.toLowerCase());
    expect(rowSearchText(task("l2-6"))).not.toMatch(/\blab\b/);
  });

  it("show every lab task when searching \"lab\"", () => {
    const v = computeVisibility(filterEntries(cards), { ...EMPTY_FILTER, q: "lab" });
    for (const id of PLAN_LABS) expect(v.items.has(id), id).toBe(true);
    // A task that isn't a lab has the word only through a resource title ("Hands-on lab: …"), never a chip.
    const whole = filterEntries(cards).filter((e) => /^l\d+-\d+$/.test(e.id) && /\blab\b/.test(e.text));
    for (const e of whole.filter((x) => !PLAN_LABS.includes(x.id))) expect(resourcesSayLab(e.id), e.id).toBe(true);
  });
});

describe("the tracker artifact", () => {
  // Runs the tracker's own data and rendering code (no browser needed: nothing here touches the page).
  const start = html.indexOf("const PHASES");
  const end = html.indexOf("function renderScaler");
  const rendered: string = new Function(`${html.slice(start, end)}\nreturn renderRoadmap();`)();
  const rows = [...rendered.matchAll(/<li class="item[^"]*" data-id="(l\d+-\d+)" data-search="([^"]*)">([\s\S]*?)<\/label>/g)].map(
    ([, id, search, label]) => ({ id, search, label }),
  );

  it("shows a Lab chip after the tag on exactly the lab tasks", () => {
    expect(rows.map((r) => r.id)).toEqual(taskIds);
    const chip = '<span class="chip">Lab</span>';
    expect(rows.filter((r) => r.label.includes(chip)).map((r) => r.id)).toEqual(PLAN_LABS);
    const l15 = rows.find((r) => r.id === "l1-5")!;
    expect(l15.label).toContain(`<span class="meta">Hands-on</span>${chip}`);
  });

  it("puts \"lab\" in a lab row's search text", () => {
    for (const r of rows) {
      if (PLAN_LABS.includes(r.id)) expect(r.search, r.id).toMatch(/\blab\b/);
      else if (/\blab\b/.test(r.search)) expect(resourcesSayLab(r.id), r.id).toBe(true);
    }
  });
});
