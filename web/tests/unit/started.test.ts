// What is In progress (M40, design spec 32.1, lib/started.ts): a roadmap task's own mark, or a
// resource or lab under it that is started or done. Real content, made-up progress.
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { COURSES } from "@/content/courses";
import { LABS } from "@/content/labs";
import { STAGES } from "@/content/stages";
import { trackerContent as c } from "@/content/tracker-data";
import { type AddedResource, EMPTY_PUBLISHED, type PublishedContent } from "@/lib/content-items";
import { computeVisibility } from "@/lib/filter";
import { resourceId } from "@/lib/ids";
import { EMPTY_RECORD, type ProgressMap, type ProgressRecord } from "@/lib/progress";
import type { TrackerContent } from "@/content/types";
import { oldestFirst, startedItems, startsParent } from "@/lib/started";
import { dashboardModel, navCounts } from "@/lib/summary";
import { DEFAULT_TIME_ZONE } from "@/lib/time-zone";
import { type RowModel, certFinished, certsView, childTicks, defaultOpenCard, filterEntries, roadmapView, withResourceTick } from "@/lib/views";
import { startedOf } from "./support/started";

const TODAY = "2026-12-05";
const D1 = "2026-12-01T10:00:00.000Z";
const D2 = "2026-12-02T10:00:00.000Z";
const D3 = "2026-12-03T10:00:00.000Z";
const map = (entries: Record<string, Partial<ProgressRecord>>): ProgressMap => new Map(Object.entries(entries).map(([id, p]) => [id, { ...EMPTY_RECORD, ...p }]));
const started = (at = D1) => ({ startedAt: at });
const done = (at: string | null = D1) => ({ done: true, doneAt: at });
const stateOf = (id: string, entries: Record<string, Partial<ProgressRecord>>, added?: PublishedContent) => startedOf(map(entries), added).get(id);
const fromChildren = (since: string | null, ownAt: string | null = null) => ({ since, own: ownAt !== null, ownAt, fromChildren: true });
const ownOnly = (at: string) => ({ since: at, own: true, ownAt: at, fromChildren: false });

const cards = (progress: ProgressMap, added = EMPTY_PUBLISHED) => roadmapView(c, progress, TODAY, LABS, added, DEFAULT_TIME_ZONE, { stages: STAGES, courses: COURSES, certs: true });
const rowOf = (id: string, progress: ProgressMap, added?: PublishedContent): RowModel => cards(progress, added).flatMap((card) => card.rows).find((r) => r.id === id)!;

describe("a roadmap task", () => {
  // l1-2: 13 resources, core ones included (r1-2-5); l1-1: 11, none core.
  const core = c.resources["l1-2"].items.flatMap((r, k) => (r.core ? [resourceId("l1-2", k)] : []));
  const all = c.resources["l1-2"].items.map((_, k) => resourceId("l1-2", k));
  const doneAll = (ids: readonly string[]) => Object.fromEntries(ids.map((id) => [id, done()]));

  it("is not In progress with nothing under it started; notes, links and stars don't count", () => {
    expect(startedOf(map({})).size).toBe(0);
    expect(stateOf("l1-2", { "r1-2-1": { note: "x", link: "https://example.com", starredAt: D1 }, "l1-2": { note: "x", starredAt: D1 } })).toBeUndefined();
  });

  it("is once a resource is started", () => {
    expect(stateOf("l1-2", { "r1-2-1": started() })).toEqual(fromChildren(D1));
  });

  it("is once a resource is done, core or not", () => {
    expect(core).toContain("r1-2-5");
    expect(stateOf("l1-2", { "r1-2-5": done() })).toEqual(fromChildren(D1));
    expect(core).not.toContain("r1-2-1");
    expect(stateOf("l1-2", { "r1-2-1": done() })).toEqual(fromChildren(D1));
    expect(stateOf("l1-1", { "r1-1-3": done() })).toEqual(fromChildren(D1));
  });

  it("is once a lab is started or done", () => {
    expect(stateOf("l2-5", { "lb2-5-2": started() })).toEqual(fromChildren(D1));
    expect(stateOf("l2-5", { "lb2-5-2": done() })).toEqual(fromChildren(D1));
  });

  it("stays In progress, never ticked, with every core resource done, and with all of them done", () => {
    for (const ids of [core, all]) {
      const progress = map(doneAll(ids));
      expect(startedOf(progress).get("l1-2")).toEqual(fromChildren(D1));
      expect(rowOf("l1-2", progress)).toMatchObject({ done: false, inProgress: true, ownStarted: false, fromChildren: true });
    }
  });

  it("keeps its own mark alone, with a child, and after that child is undone", () => {
    expect(stateOf("l1-2", { "l1-2": started(D2) })).toEqual(ownOnly(D2));
    expect(stateOf("l1-2", { "l1-2": started(D2), "r1-2-1": done(D1) })).toEqual(fromChildren(D1, D2));
    expect(stateOf("l1-2", { "l1-2": started(D2), "r1-2-1": {} })).toEqual(ownOnly(D2));
  });

  it("stays while a lab is still started after a resource is undone", () => {
    expect(stateOf("l2-5", { "r2-5-1": {}, "lb2-5-1": started(D3) })).toEqual(fromChildren(D3));
  });

  it("stops when the last child is undone", () => {
    expect(stateOf("l1-2", { "r1-2-1": {}, "r1-2-2": done(D2) })).toEqual(fromChildren(D2));
    expect(stateOf("l1-2", { "r1-2-1": {}, "r1-2-2": {} })).toBeUndefined();
  });

  it("is never In progress while done, whatever changes under it, and is again once unticked", () => {
    const below = { "r1-2-1": started(), "r1-2-2": done() };
    expect(stateOf("l1-2", { "l1-2": done(D3), ...below })).toBeUndefined();
    // The done row still carries that something under it is active: unticked, it says so at once.
    expect(rowOf("l1-2", map({ "l1-2": done(D3), ...below }))).toMatchObject({ done: true, inProgress: false, fromChildren: true });
    expect(rowOf("l1-2", map({ "l1-2": done(D3) })).fromChildren).toBeUndefined();
    expect(stateOf("l1-2", { "l1-2": {}, ...below })).toEqual(fromChildren(D1));
  });

  it("takes the earliest date under it, and none when every tick is undated", () => {
    expect(stateOf("l1-2", { "r1-2-1": done(D3), "r1-2-2": started(D2), "r1-2-3": done(null) })).toEqual(fromChildren(D2));
    expect(stateOf("l1-2", { "r1-2-1": done(null) })).toEqual(fromChildren(null));
  });

  it("only has its own mark when nothing is under it", () => {
    // Every real task has resources today, so this one's are taken away.
    const { ["l1-1"]: _gone, ...resources } = c.resources as TrackerContent["resources"];
    const bare = { ...c, resources } as TrackerContent;
    const progress = (own: Partial<ProgressRecord>) => map({ "l1-1": own, "r1-1-1": done() });
    expect(_gone).toBeDefined();
    expect(startedItems(bare, LABS, STAGES, EMPTY_PUBLISHED, progress(started())).get("l1-1")).toEqual(ownOnly(D1));
    expect(startedItems(bare, LABS, STAGES, EMPTY_PUBLISHED, progress({})).has("l1-1")).toBe(false);
  });

  it("works the same in an optional phase", () => {
    expect(stateOf("l12-1", { "r12-1-1": started() })).toEqual(fromChildren(D1));
  });

  it("counts the resources its list shows from a retired task; the retired task has no state (l3-9 under l6-5)", () => {
    const states = startedOf(map({ "r3-9-1": done(), "l3-9": started() }));
    expect(states.get("l6-5")).toEqual(fromChildren(D1));
    expect(states.has("l3-9")).toBe(false);
    // Its labs show nowhere.
    expect(startedOf(map({ "lb3-9-1": started() })).size).toBe(0);
  });
});

describe("published admin resources", () => {
  const extra = { id: "xr1-3-1", taskId: "l1-3", title: "Made up", url: "https://example.com/x", by: "", type: "article", length: "", level: "", why: "", publishedAt: D1 } as unknown as AddedResource;
  const published: PublishedContent = { ...EMPTY_PUBLISHED, resources: { "l1-3": [extra] }, ids: [extra.id] };

  it("count while published; hidden they don't, and republishing brings the state back", () => {
    const entries = { [extra.id]: done() };
    expect(stateOf("l1-3", entries, published)).toEqual(fromChildren(D1));
    expect(stateOf("l1-3", entries)).toBeUndefined();
    expect(startedOf(map({ [extra.id]: started() })).size).toBe(0);
    expect(stateOf("l1-3", entries, published)).toEqual(fromChildren(D1));
  });
});

describe("a certification's first step that carries learning resources (AIP-C01, l7-5's)", () => {
  // Its first step in display order.
  const STEP = "c3-6";
  const progress = map({ "r7-5-1": done() });

  it("is In progress the same on the Roadmap and on Certifications", () => {
    const onRoadmap = rowOf(STEP, progress);
    const certs = certsView(c, progress, startedOf(progress), STAGES);
    const onCerts = certs.flatMap((card) => card.rows).find((r) => r.id === STEP)!;
    for (const row of [onRoadmap, onCerts]) expect(row).toMatchObject({ inProgress: true, ownStarted: false, fromChildren: true });
    // The chip and the card open on a first visit follow.
    const card = certs.find((x) => x.rows.includes(onCerts))!;
    expect(card.chip).toEqual({ label: "In progress", variant: "neutral" });
    expect(defaultOpenCard(certs, certFinished)).toEqual([card.key]);
    expect(startedOf(progress).has("l7-5")).toBe(false);
  });

  it("carries it on a done step too, where Certifications has no resources to read it from", () => {
    const both = map({ "r7-5-1": done(), [STEP]: done(D2) });
    const row = certsView(c, both, startedOf(both), STAGES).flatMap((card) => card.rows).find((r) => r.id === STEP)!;
    expect(row).toMatchObject({ done: true, inProgress: false, ownStarted: false, fromChildren: true });
    expect(startedOf(both).has(STEP)).toBe(false);
  });

  it("is the only step that can be: every other step has its own mark alone", () => {
    expect([...startedOf(progress).keys()]).toEqual([STEP]);
  });
});

describe("every other item", () => {
  it("has its own mark alone", () => {
    const ids = ["r1-1-1", "lb2-5-1", "pp1", "bk1", "s1-1", "cr1", "p1-1", "k1", "c1-1"];
    const states = startedOf(map(Object.fromEntries(ids.map((id) => [id, started()]))));
    for (const id of ids) expect(states.get(id), id).toEqual(ownOnly(D1));
    // And the two tasks above the resource and the lab.
    expect([...states.keys()].filter((id) => !ids.includes(id))).toEqual(["l1-1", "l2-5"]);
  });
});

describe("what reads it", () => {
  const progress = map({ "r2-1-1": done(D2), "lb2-5-1": started() });

  it("the In progress filter finds the task", () => {
    const entries = filterEntries(cards(progress));
    expect(entries.filter((e) => e.inProgress).map((e) => e.id)).toEqual(["l2-1", "l2-5", "lb2-5-1"]);
    expect(computeVisibility(entries, { q: "", status: "in-progress", tag: "" }).items.has("l2-1")).toBe(true);
  });

  it("Home's open tasks say so, and no total or count moves", () => {
    const home = dashboardModel(c, progress, "2026-12-08", DEFAULT_TIME_ZONE);
    expect(home.now.open.filter((t) => t.inProgress).map((t) => t.id)).toEqual(["l2-1", "l2-5"]);
    const before = dashboardModel(c, map({}), "2026-12-08", DEFAULT_TIME_ZONE);
    // The one resource ticked counts as a resource, as before; nothing else changes.
    expect(home.tiles.filter((t) => t.key !== "resources")).toEqual(before.tiles.filter((t) => t.key !== "resources"));
    expect(navCounts(c, progress)).toEqual(navCounts(c, map({})));
    expect(home.now.phase).toEqual(before.now.phase);
    expect(cards(progress).map((card) => [card.key, card.done, card.chip])).toEqual(cards(map({})).map((card) => [card.key, card.done, card.chip]));
  });
});

describe("the row's live list", () => {
  it("agrees with the saved rule, and follows a tick or an In progress press", () => {
    const list = childTicks(rowOf("l2-5", map({ "lb2-5-1": started() })).labs!);
    expect(list.some(startsParent)).toBe(true);
    // Ticking clears In progress in the same step; unticking leaves neither.
    const ticked = withResourceTick(list, { id: "lb2-5-1", done: true });
    expect(ticked[0]).toEqual({ id: "lb2-5-1", done: true, core: false });
    const unticked = withResourceTick(ticked, { id: "lb2-5-1", done: false });
    expect(unticked.some(startsParent)).toBe(false);
    const pressed = withResourceTick(unticked, { id: "lb2-5-2", started: true });
    expect(pressed[1]).toEqual({ id: "lb2-5-2", done: false, core: false, started: true });
    expect(withResourceTick(pressed, { id: "lb2-5-2", started: false }).some(startsParent)).toBe(false);
  });
});

describe("oldestFirst", () => {
  it("sorts by date, unknown last, equal ones in place", () => {
    expect([null, D3, D1, null, D2].sort(oldestFirst)).toEqual([D1, D2, D3, null, null]);
  });
});

describe("one rule, one place", () => {
  const filesWith = (pattern: RegExp) => {
    const root = path.resolve(import.meta.dirname, "../..");
    const files = ["app", "components", "lib"].flatMap((dir) => readdirSync(path.join(root, dir), { recursive: true, encoding: "utf8" }).map((f) => path.join(dir, f)));
    return files.filter((f) => /\.tsx?$/.test(f) && pattern.test(readFileSync(path.join(root, f), "utf8"))).sort();
  };

  it("only lib/started.ts uses isInProgress", () => {
    expect(filesWith(/\bisInProgress\b/)).toEqual(["lib/progress.ts", "lib/started.ts"]);
  });

  it("only these files read startedAt, so a new screen can't decide In progress from the raw mark", () => {
    // `.startedAt`, `["startedAt"]` or a destructured one.
    const reads = /\.startedAt\b|\[["']startedAt["']\]|\{[^{}]*\bstartedAt\b[^{}]*\}\s*(=[^>=]|of\b|\)\s*=>)/;
    for (const probe of ["r.startedAt", "r?.startedAt", 'r["startedAt"]', "const { startedAt } = r;", "rows.map(({ id, startedAt }) => id)"]) expect(reads.test(probe), probe).toBe(true);
    expect(filesWith(reads)).toEqual([
      "lib/plan-view.ts", // the picker item's own field, filled from the rule
      "lib/plan.ts", // the same
      "lib/progress-db.ts", // the database row
      "lib/progress.ts", // isInProgress
      "lib/settings.ts", // the exports' raw field
      "lib/started.ts", // the rule
      "lib/summary.ts", // Home's first visit: anything saved at all
    ]);
  });
});
