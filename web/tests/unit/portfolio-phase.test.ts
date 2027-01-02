// M30 (design spec 27): Phase 10 "FDE portfolio projects" is a required phase after AIP-C01's
// certification phase, so the journey ends on 14 Jul 2027; the optional phases follow as Phases 11 and 12 (M39).
// No exam date moves. Made-up progress only.
import { describe, expect, it } from "vitest";
import { COURSES } from "@/content/courses";
import { LABS } from "@/content/labs";
import { PHASE_EXAM } from "@/content/page-copy";
import { STAGES } from "@/content/stages";
import { trackerContent } from "@/content/tracker-data";
import type { TrackerContent } from "@/content/types";
import { EMPTY_RECORD, type ProgressMap } from "@/lib/progress";
import { dashboardModel, learningIds, navCounts, resourceIds } from "@/lib/summary";
import { DEFAULT_TIME_ZONE } from "@/lib/time-zone";
import { roadmapTimeline } from "@/lib/timeline";
import { defaultOpenPhases, roadmapView } from "@/lib/views";
import { readTrackerHtml } from "../../scripts/tracker-source.mjs";

const c: TrackerContent = trackerContent;
const ON = { stages: STAGES, courses: COURSES, certs: true };
const P10 = ["l10-1", "l10-2", "l10-3", "l10-4", "l10-5", "l10-6"];
const timeline = roadmapTimeline(c, STAGES, COURSES);
const ticked = (ids: readonly string[]): ProgressMap => new Map(ids.map((id) => [id, { ...EMPTY_RECORD, done: true, doneAt: "2027-04-21T06:30:00.000Z" }]));
const none: ProgressMap = new Map();
/** Everything planned before Phase 10 is done. */
const earlier = ticked(timeline.filter((e) => e.start < "2027-06-17").flatMap((e) => e.counted));
const card = (p: ProgressMap, day: string) => roadmapView(c, p, day, LABS, undefined, DEFAULT_TIME_ZONE, ON).find((x) => x.key === "phase-10")!;
const home = (p: ProgressMap, day: string) => dashboardModel(c, p, day, DEFAULT_TIME_ZONE, undefined, ON);

describe("Phase 10, FDE portfolio projects", () => {
  it("is required, with its title, dates and six tasks, each with two labs and learning resources", () => {
    const p = c.phases.find((x) => x.n === 10)!;
    expect(p).toMatchObject({ title: "FDE portfolio projects", start: "2027-06-17", end: "2027-07-14" });
    expect(p.optional).toBeUndefined();
    const rows = card(none, "2026-12-24").rows;
    expect(rows.map((r) => r.id)).toEqual(P10);
    for (const r of rows) {
      expect(r.labs, r.id).toHaveLength(2);
      expect(r.resources!.rows.length, r.id).toBeGreaterThanOrEqual(2);
    }
  });

  it("counts in the roadmap's tasks and learning resources", () => {
    for (const id of P10) expect(learningIds(c)).toContain(id);
    expect(resourceIds(c)).toContain("r10-1-1");
    expect(navCounts(c, ticked(P10)).roadmap).toEqual({ done: 6, total: 72 });
  });

  it("is current from 17 Jun to 14 Jul once earlier work is done; AIP-C01's phase still holds 16 Jun", () => {
    expect(home(none, "2027-06-16").now.phase.key).toBe("exam-aip-c01");
    for (const day of ["2027-06-17", "2027-07-14"]) {
      const { now } = home(earlier, day);
      expect(now.phase.key, day).toBe("phase-10");
      expect(now, day).not.toHaveProperty("optionalNext");
      expect(defaultOpenPhases(c, earlier, day, ON), day).toEqual(["phase-10"]);
      expect(card(earlier, day).chip, day).toEqual({ label: "This phase", variant: "now" });
    }
  });

  it("is Behind, and still current, after 14 Jul while a task is open", () => {
    expect(card(earlier, "2027-07-15").chip).toEqual({ label: "Behind", variant: "warn" });
    expect(home(earlier, "2027-07-15").now.phase.key).toBe("phase-10");
    expect(home(earlier, "2027-07-15").now).not.toHaveProperty("optionalNext");
  });

  it("has no exam line: Databricks' exam stays on the optional phase, now 11", () => {
    expect(card(none, "2026-12-24").exam).toBeUndefined();
    expect(PHASE_EXAM).toEqual({ 11: 7 });
  });

  it("links to nothing the tracker already links to", () => {
    const all = Object.entries(c.resources).flatMap(([id, g]) => g.items.map((r) => ({ id, url: r.url })));
    const mine = all.filter((r) => P10.includes(r.id));
    for (const { url } of mine) expect(all.filter((r) => r.url === url), url).toHaveLength(1);
  });
});

describe("the tracker artifact's own totals", () => {
  it("has no hardcoded project total", () => {
    const html = readTrackerHtml();
    expect(html).not.toContain("${pdone}/3");
    expect(html).not.toContain('id="stProjects">0/3<');
    expect(html).toContain("projects:`${pdone}/${REQUIRED_PROJECTS.length}`"); // M39: optional projects never count
  });
});
