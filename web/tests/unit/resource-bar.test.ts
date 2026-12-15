// The resource-list bar's state by colour (M18 addition, design spec 20.6): empty, in progress,
// core done (only with core resources) and complete. Made-up progress and admin items only.
import { describe, expect, it } from "vitest";
import { LABS } from "@/content/labs";
import { trackerContent as c } from "@/content/tracker-data";
import type { PublishedContent } from "@/lib/content-items";
import { EMPTY_RECORD, type ProgressMap } from "@/lib/progress";
import { RESOURCE_BAR_TEXT, type ResourceTick, resourceBarState, resourceProgress, resourceTicks, roadmapView, withResourceTick } from "@/lib/views";

const state = (list: ResourceTick[]) => resourceBarState(resourceProgress(list));
const tick = (id: string, core = false, done = false): ResourceTick => ({ id, core, done });

describe("resourceBarState", () => {
  // Five resources, 1 and 3 core.
  const list = [tick("r1", true), tick("r2"), tick("r3", true), tick("r4"), tick("r5")];
  const withDone = (...ids: string[]) => ids.reduce((l, id) => withResourceTick(l, { id, done: true }), list);

  it("is empty with nothing ticked, and with no resources at all", () => {
    expect(state(list)).toBe("empty");
    expect(state([])).toBe("empty");
  });

  it("is in progress while some are ticked and a core one is still open", () => {
    expect(state(withDone("r2"))).toBe("in-progress");
    expect(state(withDone("r1"))).toBe("in-progress");
    expect(state(withDone("r1", "r2", "r4", "r5"))).toBe("in-progress");
  });

  it("is core done once every core resource is ticked and others are left", () => {
    expect(state(withDone("r1", "r3"))).toBe("core-done");
    expect(state(withDone("r1", "r3", "r2", "r4"))).toBe("core-done");
  });

  it("is complete once every resource is ticked", () => {
    expect(state(withDone("r1", "r2", "r3", "r4", "r5"))).toBe("complete");
  });

  it("goes back down as resources are unticked", () => {
    const all = withDone("r1", "r2", "r3", "r4", "r5");
    expect(state(withResourceTick(all, { id: "r5", done: false }))).toBe("core-done");
    expect(state(withResourceTick(all, { id: "r1", done: false }))).toBe("in-progress");
  });

  it("has no core-done state for a task without core resources", () => {
    const plain = [tick("a"), tick("b"), tick("c")];
    const seen = new Set<string>();
    let l = plain;
    seen.add(state(l));
    for (const r of plain) {
      l = withResourceTick(l, { id: r.id, done: true });
      seen.add(state(l));
    }
    expect([...seen]).toEqual(["empty", "in-progress", "complete"]);
  });

  it("goes straight to complete when every resource is core", () => {
    const allCore = [tick("a", true), tick("b", true)];
    expect(state(withResourceTick(allCore, { id: "a", done: true }))).toBe("in-progress");
    expect(state(allCore.map((r) => ({ ...r, done: true })))).toBe("complete");
  });

  it("says each state in words, for the button's description", () => {
    expect(RESOURCE_BAR_TEXT).toEqual({
      empty: "Not started",
      "in-progress": "In progress",
      "core-done": "Core resources done, others left",
      complete: "All resources done",
    });
  });
});

describe("on the Roadmap, with real content and admin-added resources", () => {
  const TODAY = "2026-11-25";
  const done = { ...EMPTY_RECORD, done: true, doneAt: "2026-11-25T03:30:00.000Z" };
  /** A made-up published admin resource under l1-2 (not core): it counts in the bar like the code ones. */
  const ADDED: PublishedContent = {
    papers: [],
    books: [],
    ids: ["xr1-2-1"],
    resources: {
      "l1-2": [{ id: "xr1-2-1", taskId: "l1-2", publishedAt: "2026-11-20T03:30:00.000Z", title: "A made-up admin resource", url: "https://example.com/xr", by: "", type: "article", length: "", level: "beginner", why: "", core: false }],
    },
  };
  const barOf = (progress: ProgressMap, added?: PublishedContent) => {
    const t = roadmapView(c, progress, TODAY, LABS, added).flatMap((card) => card.rows).find((r) => r.id === "l1-2")!;
    return resourceBarState(resourceProgress(resourceTicks(t.resources!)));
  };
  const codeIds = (c.resources["l1-2"]?.items ?? []).map((_, k) => `r1-2-${k + 1}`);
  const coreIds = codeIds.filter((_, k) => c.resources["l1-2"]!.items[k].core);

  it("l1-2 has core resources and others, so all four states apply", () => {
    expect(coreIds.length).toBeGreaterThan(0);
    expect(coreIds.length).toBeLessThan(codeIds.length);
    expect(barOf(new Map())).toBe("empty");
    expect(barOf(new Map([[codeIds.find((id) => !coreIds.includes(id))!, done]]))).toBe("in-progress");
    expect(barOf(new Map(coreIds.map((id) => [id, done] as const)))).toBe("core-done");
    expect(barOf(new Map(codeIds.map((id) => [id, done] as const)))).toBe("complete");
  });

  it("an admin-added resource counts: with it open, every code resource ticked is core done, not complete", () => {
    const allCode = new Map(codeIds.map((id) => [id, done] as const));
    expect(barOf(allCode, ADDED)).toBe("core-done");
    expect(barOf(new Map([...allCode, ["xr1-2-1", done]]), ADDED)).toBe("complete");
  });

  it("a task without core resources (l1-1) goes from in progress to complete", () => {
    const ids = (c.resources["l1-1"]?.items ?? []).map((_, k) => `r1-1-${k + 1}`);
    expect(c.resources["l1-1"]!.items.some((r) => "core" in r && r.core)).toBe(false);
    const bar = (p: ProgressMap) => {
      const t = roadmapView(c, p, TODAY, LABS).flatMap((card) => card.rows).find((r) => r.id === "l1-1")!;
      return resourceBarState(resourceProgress(resourceTicks(t.resources!)));
    };
    expect(bar(new Map([[ids[0], done]]))).toBe("in-progress");
    expect(bar(new Map(ids.slice(0, -1).map((id) => [id, done] as const)))).toBe("in-progress");
    expect(bar(new Map(ids.map((id) => [id, done] as const)))).toBe("complete");
  });
});
