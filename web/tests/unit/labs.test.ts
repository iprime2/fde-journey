// M16 (design spec 18): roadmap tasks whose result runs carry a "Lab" chip, in the app and in the
// tracker artifact. The list is pinned here so a change to it is a deliberate one.
import { describe, expect, it } from "vitest";
import { LABS } from "@/content/labs";
import { trackerContent as c } from "@/content/tracker-data";
import type { PublishedContent } from "@/lib/content-items";
import { EMPTY_FILTER, type FilterState, computeVisibility, filterFromRecord, matchesEntry, parseTag } from "@/lib/filter";
import { EMPTY_RECORD, type ProgressMap } from "@/lib/progress";
import { labId, listTrackerItems } from "@/lib/ids";
import { CORE_CHIP, LAB_CHIP, LAB_TAG, ROADMAP_TAG_OPTIONS, filterEntries, roadmapView, rowSearchText } from "@/lib/views";
import { extractContent, readTrackerHtml } from "../../scripts/tracker-source.mjs";

const PLAN_LABS = [
  "l1-5", "l1-6", "l1-7",
  "l2-5", "l2-7", "l2-8",
  "l3-1", "l3-2", "l3-3", "l3-4", "l3-5", "l3-6", "l3-9",
  "l4-6", "l4-7", "l4-9", "l4-10", "l4-11", "l4-12",
  "l5-1", "l5-2", "l5-3", "l5-4", "l5-6",
  "l6-5",
  "l7-3", "l7-4", "l7-7", "l7-8",
  "l8-3",
  "l10-1", "l10-2", "l10-3", "l10-4", "l10-5", "l10-6",
  "l11-1", "l11-2", "l11-3",
  "l12-1", "l12-2",
];

const html = readTrackerHtml();
const TODAY = "2026-11-25";
/** Every stored roadmap task, retired ones included. */
const storedTaskIds = listTrackerItems(c).filter((i) => /^l\d+-\d+$/.test(i.id)).map((i) => i.id);
/** The roadmap tasks on the page: retired ones (l7-5, l9-6; M23; l3-9, M24) are kept but never shown. */
const taskIds = storedTaskIds.filter((id) => !c.retired.includes(id));
/** The lab tasks on the page: l3-9, a lab, is retired into l6-5 (M24, design spec 24.2). */
const SHOWN_LABS = PLAN_LABS.filter((id) => !c.retired.includes(id));
const cards = roadmapView(c, new Map(), TODAY, LABS);
const tasks = cards.flatMap((card) => card.rows);
const task = (id: string) => tasks.find((r) => r.id === id)!;
/** One of the task's own resources has the whole word "lab" in its title or author. */
const resourcesSayLab = (id: string) =>
  ((c.resources as Record<string, { items: { title: string; by: string }[] }>)[id]?.items ?? []).some((r) => /\blab\b/i.test(`${r.title} ${r.by}`));

describe("the lab list", () => {
  it("is exactly the plan's 41 tasks, in roadmap order, in the tracker and the app", () => {
    expect(PLAN_LABS).toHaveLength(41);
    expect(c.labTasks).toEqual(PLAN_LABS);
    expect(extractContent(html).labTasks).toEqual(PLAN_LABS);
  });

  it("names only real roadmap tasks, once each", () => {
    expect(new Set(c.labTasks).size).toBe(c.labTasks.length);
    for (const id of c.labTasks) expect(storedTaskIds, id).toContain(id);
    // Roadmap order: the same order the tasks have in the content.
    expect(storedTaskIds.filter((id) => c.labTasks.includes(id))).toEqual(c.labTasks);
    // A retired lab task (l3-9, M24) stays in the list but isn't on the page.
    expect(taskIds.filter((id) => c.labTasks.includes(id))).toEqual(SHOWN_LABS);
  });
});

describe("roadmap rows", () => {
  it("give every lab task the outlined Lab chip and no other task a chip", () => {
    expect(LAB_CHIP).toEqual({ label: "Lab", variant: "tag" });
    expect(tasks).toHaveLength(taskIds.length);
    for (const r of tasks) {
      if (SHOWN_LABS.includes(r.id)) expect(r.chips, r.id).toEqual([LAB_CHIP]);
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
    const withResources = SHOWN_LABS.find((id) => task(id).resources)!;
    expect(rowSearchText(task(withResources))).toContain(task(withResources).resources!.rows[0].title.toLowerCase());
    expect(rowSearchText(task("l2-6"))).not.toMatch(/\blab\b/);
  });

  it("show every lab task when searching \"lab\"", () => {
    const v = computeVisibility(filterEntries(cards), { ...EMPTY_FILTER, q: "lab" });
    for (const id of SHOWN_LABS) expect(v.items.has(id), id).toBe(true);
    // A task that isn't a lab has the word only through a resource title ("Hands-on lab: …"), never a chip.
    const whole = filterEntries(cards).filter((e) => /^l\d+-\d+$/.test(e.id) && /\blab\b/.test(e.text));
    for (const e of whole.filter((x) => !SHOWN_LABS.includes(x.id))) expect(resourcesSayLab(e.id), e.id).toBe(true);
  });
});

describe("the \"Labs only\" page filter (M16b, design spec 18.5)", () => {
  const entries = filterEntries(cards);
  const TAGS = ROADMAP_TAG_OPTIONS.map((o) => o.value).filter(Boolean);
  const labsOnly: FilterState = { ...EMPTY_FILTER, tag: LAB_TAG };
  /** Shown task ids, in page order. */
  const shownTasks = (s: FilterState, from = entries) => {
    const v = computeVisibility(from, s);
    return taskIds.filter((id) => v.items.has(id));
  };
  const resourcesOf = (id: string) => task(id).resources?.rows ?? [];

  it("offers \"All tasks\" (the default) and \"Labs only\"", () => {
    expect(LAB_TAG).toBe("lab");
    expect(ROADMAP_TAG_OPTIONS).toEqual([
      { value: "", label: "All tasks" },
      { value: "lab", label: "Labs only" },
    ]);
    expect(TAGS).toEqual(["lab"]);
  });

  it("tags exactly the 40 shown lab tasks and their learning resources, and nothing else", () => {
    for (const r of tasks) {
      const lab = SHOWN_LABS.includes(r.id);
      expect(r.tags, r.id).toEqual(lab ? [LAB_TAG] : undefined);
      for (const child of resourcesOf(r.id)) expect(child.tags, child.id).toEqual(lab ? [LAB_TAG] : undefined);
    }
    // Every lab has resources here, so the resource rule is really exercised.
    expect(SHOWN_LABS.filter((id) => resourcesOf(id).length > 0).length).toBeGreaterThan(0);
    const tagged = entries.filter((e) => e.tags?.includes(LAB_TAG));
    expect(tagged.filter((e) => !e.parent).map((e) => e.id)).toEqual(SHOWN_LABS);
    expect(tagged.filter((e) => e.parent).every((e) => SHOWN_LABS.includes(e.parent!))).toBe(true);
    // Their resources, plus each task's labs (M19, marked as labs: they open the Labs group, never the list).
    expect(tagged.filter((e) => e.parent && !e.lab)).toHaveLength(SHOWN_LABS.flatMap(resourcesOf).length);
    expect(tagged.filter((e) => e.lab).map((e) => [e.id, e.parent])).toEqual(SHOWN_LABS.flatMap((id) => LABS[id].map((_, k) => [labId(id, k), id])));
  });

  it("keeps the chips as they were: Lab on the task, only Core on resources", () => {
    for (const id of SHOWN_LABS) {
      expect(task(id).chips, id).toEqual([LAB_CHIP]);
      for (const child of resourcesOf(id)) expect(child.chips ?? [CORE_CHIP], child.id).toEqual([CORE_CHIP]);
    }
  });

  it("tags an admin-added resource under a lab task, not one under another task", () => {
    const added: PublishedContent = {
      papers: [],
      books: [],
      ids: ["xr1-5-1", "xr2-1-1"],
      resources: {
        "l1-5": [{ id: "xr1-5-1", taskId: "l1-5", publishedAt: "2026-11-20T03:30:00.000Z", title: "Example Lab Guide", url: "https://example.com/a", by: "Example", type: "article", length: "10 min", level: "beginner", why: "Made up.", core: false }],
        "l2-1": [{ id: "xr2-1-1", taskId: "l2-1", publishedAt: "2026-11-20T03:30:00.000Z", title: "Example Guide", url: "https://example.com/b", by: "Example", type: "article", length: "10 min", level: "beginner", why: "Made up.", core: false }],
      },
    };
    const rows = roadmapView(c, new Map(), TODAY, LABS, added).flatMap((card) => card.rows.flatMap((r) => r.resources?.rows ?? []));
    expect(rows.find((r) => r.id === "xr1-5-1")!.tags).toEqual([LAB_TAG]);
    expect(rows.find((r) => r.id === "xr2-1-1")!.tags).toBeUndefined();
  });

  it("shows exactly the 40 shown lab tasks, and only the phase cards that hold one", () => {
    expect(shownTasks(labsOnly)).toEqual(SHOWN_LABS);
    const v = computeVisibility(entries, labsOnly);
    const phasesWithLabs = [...new Set(SHOWN_LABS.map((id) => `phase-${id.slice(1).split("-")[0]}`))];
    expect([...v.sections].sort()).toEqual(phasesWithLabs.sort());
    // Phase 8 shows only l8-3 (18.5).
    expect(shownTasks(labsOnly).filter((id) => id.startsWith("l8-"))).toEqual(["l8-3"]);
    // A resource shows only under a shown lab task, and no non-lab row ever shows.
    for (const id of v.items) {
      const e = entries.find((x) => x.id === id)!;
      expect(SHOWN_LABS.includes(e.parent ?? e.id), id).toBe(true);
    }
  });

  it("combines with \"Not done\": the labs still to do", () => {
    const done = { ...EMPTY_RECORD, done: true, doneAt: "2026-11-25T03:30:00.000Z" };
    // l1-5, all its resources and all its labs done; l3-1 done with its resources still open; l2-1 (not a lab) done.
    const labsOf = (id: string) => LABS[id].map((_, k) => labId(id, k));
    const progress: ProgressMap = new Map([
      ...["l1-5", ...resourcesOf("l1-5").map((r) => r.id), ...labsOf("l1-5"), "l3-1", "l2-1"].map((id) => [id, done] as const),
    ]);
    const withProgress = filterEntries(roadmapView(c, progress, TODAY, LABS));
    expect(resourcesOf("l3-1").length).toBeGreaterThan(0);
    // The ticked lab with nothing left drops out; l3-1 stays, through its open resources (with its list
    // open), as under "Not done" without the page filter.
    const v = computeVisibility(withProgress, { ...labsOnly, status: "open" });
    expect(shownTasks({ ...labsOnly, status: "open" }, withProgress)).toEqual(SHOWN_LABS.filter((id) => id !== "l1-5"));
    expect(v.openParents.has("l3-1")).toBe(true);
    expect(v.openParents.has("l2-5")).toBe(true);
    expect(shownTasks({ ...EMPTY_FILTER, status: "open" }, withProgress)).toContain("l3-1");
    // Direct matches: the lab task rows themselves that aren't ticked.
    const direct = withProgress.filter((e) => !e.parent && matchesEntry(e, { ...labsOnly, status: "open" })).map((e) => e.id);
    expect(direct).toEqual(SHOWN_LABS.filter((id) => id !== "l1-5" && id !== "l3-1"));
    expect(shownTasks({ ...labsOnly, status: "done" }, withProgress)).toEqual(["l1-5", "l3-1"]);
  });

  it("combines with search: a lab task is found through one of its resources, with its list open", () => {
    const entryText = (id: string) => entries.find((e) => e.id === id)!.text;
    // A resource's why line: in the resource's search text, not in its task's (which has titles and authors only).
    const pick = (ids: readonly string[]) =>
      ids
        .flatMap((id) => resourcesOf(id).map((r) => ({ task: id, resource: r.id, q: (r.why ?? "").toLowerCase() })))
        .find(({ task: t, resource, q }) => q.length > 20 && !entryText(t).includes(q) && entries.filter((e) => e.text.includes(q)).map((e) => e.id).join() === resource);
    const lab = pick(SHOWN_LABS);
    expect(lab, "a lab resource with a why line only it has").toBeDefined();
    const v = computeVisibility(entries, { ...labsOnly, q: lab!.q });
    expect(shownTasks({ ...labsOnly, q: lab!.q })).toEqual([lab!.task]);
    expect(v.items.has(lab!.resource)).toBe(true);
    expect(v.openParents.has(lab!.task)).toBe(true);

    // The same kind of search for a task that isn't a lab: shown under "All tasks", nothing under "Labs only".
    const other = pick(taskIds.filter((id) => !SHOWN_LABS.includes(id)));
    expect(other, "a non-lab resource with a why line only it has").toBeDefined();
    expect(shownTasks({ ...EMPTY_FILTER, q: other!.q })).toEqual([other!.task]);
    expect(computeVisibility(entries, { ...labsOnly, q: other!.q }).items.size).toBe(0);
  });

  it("reads ?tag=lab from the URL and drops any tag the Roadmap doesn't offer", () => {
    expect(parseTag("lab", TAGS)).toBe("lab");
    for (const raw of ["badge", "phase-1", "claude-fde", "Lab", "LAB", " lab", "", null, undefined]) expect(parseTag(raw, TAGS), String(raw)).toBe("");
    expect(filterFromRecord({ tag: "lab" }, TAGS)).toEqual({ q: "", status: "all", tag: "lab" });
    expect(filterFromRecord({ tag: "badge", status: "open" }, TAGS)).toEqual({ q: "", status: "open" });
    // Without the page's tags (as before M16b) the tag is ignored.
    expect(filterFromRecord({ tag: "lab" })).toEqual({ q: "", status: "all" });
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
    expect(rows.filter((r) => r.label.includes(chip)).map((r) => r.id)).toEqual(SHOWN_LABS);
    const l15 = rows.find((r) => r.id === "l1-5")!;
    expect(l15.label).toContain(`<span class="meta">Hands-on</span>${chip}`);
  });

  it("puts \"lab\" in a lab row's search text", () => {
    for (const r of rows) {
      if (SHOWN_LABS.includes(r.id)) expect(r.search, r.id).toMatch(/\blab\b/);
      else if (/\blab\b/.test(r.search)) expect(resourcesSayLab(r.id), r.id).toBe(true);
    }
  });
});
