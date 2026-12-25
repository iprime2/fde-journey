// M31 (design spec 28): a large roadmap task can show its ordered parts (content/parts.ts), closed
// by default. Parts are text only: no ids, ticks or counts of their own.
import { describe, expect, it } from "vitest";
import { LABS } from "@/content/labs";
import { PARTS } from "@/content/parts";
import { trackerContent } from "@/content/tracker-data";
import type { TrackerContent } from "@/content/types";
import { labId, listTrackerItems, resourceId } from "@/lib/ids";
import { roadmapView, rowSearchText } from "@/lib/views";

const c: TrackerContent = trackerContent;
const rows = roadmapView(c, new Map(), "2026-11-25", LABS).flatMap((card) => card.rows);
const row = (id: string) => rows.find((r) => r.id === id)!;
const upTo = (n: number) => Array.from({ length: n }, (_, i) => i + 1);

describe("content/parts.ts", () => {
  it("names only real roadmap tasks that aren't retired, each with at least two parts", () => {
    const ids = new Set(listTrackerItems(c).map((i) => i.id));
    for (const [id, parts] of Object.entries(PARTS)) {
      expect(id).toMatch(/^l\d+-\d+$/);
      expect(ids.has(id), id).toBe(true);
      expect(c.retired, id).not.toContain(id);
      expect(parts.length, id).toBeGreaterThanOrEqual(2);
    }
  });

  it("puts each of the task's labs and resources in exactly one part, and names no other number", () => {
    for (const [id, parts] of Object.entries(PARTS)) {
      const sorted = (key: "labs" | "resources") => parts.flatMap((p) => p[key]).sort((a, b) => a - b);
      expect(sorted("labs"), id).toEqual(upTo(LABS[id]?.length ?? 0));
      expect(sorted("resources"), id).toEqual(upTo(c.resources[id]?.items.length ?? 0));
    }
  });

  it("titles the parts in order, with no empty text", () => {
    for (const [id, parts] of Object.entries(PARTS)) {
      parts.forEach((p, i) => {
        expect(p.title.startsWith(`Part ${i + 1}: `), `${id}: ${p.title}`).toBe(true);
        for (const text of [p.title, p.why ?? "x", ...(p.learn ?? ["x"])]) expect(text.trim(), id).not.toBe("");
      });
    }
    expect(PARTS["l3-5"].map((p) => p.title)).toEqual([
      "Part 1: Evaluation baseline (measure)",
      "Part 2: Outdated documents in RAG: cancel and restore (fix what you found)",
      "Part 3: Can you trust your score? Recall by page versus by sentence (check the score)",
    ]);
  });
});

describe("the roadmap row's parts", () => {
  it("resolve the numbers to the task's own lab and resource ids and titles", () => {
    const parts = row("l3-5").parts!;
    expect(parts.map((p) => [p.labs.map((l) => l.id), p.resources.map((r) => r.id)])).toEqual([
      [["lb3-5-1", "lb3-5-2"], ["r3-5-1", "r3-5-2"]],
      [["lb3-5-3"], ["r3-5-3", "r3-5-4"]],
      [["lb3-5-4"], ["r3-5-5", "r3-5-6"]],
    ]);
    for (const l of parts.flatMap((p) => p.labs)) expect(LABS["l3-5"].map((x, k) => ({ id: labId("l3-5", k), title: x.title }))).toContainEqual(l);
    for (const r of parts.flatMap((p) => p.resources)) expect(c.resources["l3-5"].items.map((x, k) => ({ id: resourceId("l3-5", k), title: x.title }))).toContainEqual(r);
    expect(parts.map((p) => p.learn?.length)).toEqual([undefined, 5, 5]);
    expect(parts.map((p) => Boolean(p.why))).toEqual([false, true, true]);
  });

  it("are absent from every task without an entry", () => {
    expect(rows.filter((r) => "parts" in r).map((r) => r.id)).toEqual(Object.keys(PARTS));
  });

  it("leave out labs the view wasn't given", () => {
    const bare = roadmapView(c, new Map(), "2026-11-25", {}).flatMap((card) => card.rows).find((r) => r.id === "l3-5")!;
    expect(bare.parts!.map((p) => p.labs)).toEqual([[], [], []]);
  });

  it("are found by search, by title, reason and what to learn", () => {
    for (const words of ["outdated documents in rag", "answers may cite a cancelled rule", "mean reciprocal rank"]) {
      expect(rows.filter((r) => rowSearchText(r).includes(words)).map((r) => r.id), words).toEqual(["l3-5"]);
    }
  });
});
