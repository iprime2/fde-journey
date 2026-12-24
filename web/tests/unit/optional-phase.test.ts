// M29 (design spec 26; renumbered and re-dated in M30, section 27): Phase 11 is optional. It is shown and tickable, but it never moves a total,
// a date or the current phase, and never reads as behind. Made-up progress only.
import { describe, expect, it } from "vitest";
import { COURSES } from "@/content/courses";
import { LABS } from "@/content/labs";
import { OPTIONAL_PHASE_NOTE } from "@/content/page-copy";
import { STAGES } from "@/content/stages";
import { trackerContent } from "@/content/tracker-data";
import type { TrackerContent } from "@/content/types";
import type { PublishedContent } from "@/lib/content-items";
import { roadmapSpan } from "@/lib/content-tasks";
import { EMPTY_FILTER, computeVisibility } from "@/lib/filter";
import { computeInsights } from "@/lib/insights";
import { outsideRoadmap } from "@/lib/insights-view";
import { EMPTY_RECORD, type ProgressMap } from "@/lib/progress";
import { OWNER_SECTIONS } from "@/lib/access-types";
import { required } from "@/lib/status";
import { dashboardModel, learningIds, milestoneIds, navCounts, resourceIds } from "@/lib/summary";
import { DEFAULT_TIME_ZONE } from "@/lib/time-zone";
import { journeySpan, roadmapTimeline } from "@/lib/timeline";
import { OPTIONAL_CHIP, defaultOpenPhases, filterEntries, roadmapView, stageRowIndex } from "@/lib/views";
import { readTrackerHtml } from "../../scripts/tracker-source.mjs";

const c: TrackerContent = trackerContent;
const ON = { stages: STAGES, courses: COURSES, certs: true };
const timeline = roadmapTimeline(c, STAGES, COURSES);
const REQUIRED_IDS = required(timeline).flatMap((e) => e.counted);
const P11 = ["l11-1", "l11-2", "l11-3"];
const at = (day: string) => `${day}T06:30:00.000Z`;
const ticked = (ids: readonly string[], day = "2027-05-01"): ProgressMap => new Map(ids.map((id) => [id, { ...EMPTY_RECORD, done: true, doneAt: at(day) }]));
const none: ProgressMap = new Map();
const allRequired = ticked(REQUIRED_IDS);
const home = (p: ProgressMap, day: string, on = ON) => dashboardModel(c, p, day, DEFAULT_TIME_ZONE, undefined, on);
const card = (p: ProgressMap, day: string, on = ON) => roadmapView(c, p, day, LABS, undefined, DEFAULT_TIME_ZONE, on).find((x) => x.key === "phase-11")!;
const insights = (p: ProgressMap, day: string) =>
  computeInsights({
    nowMs: Date.parse(at(day)),
    progress: [...p].map(([itemId, r]) => ({ itemId, done: r.done, doneAt: r.doneAt })),
    events: [],
    settings: { sections: OWNER_SECTIONS, scalerUnlocked: true },
    content: c,
    courses: COURSES,
    labs: LABS,
  });

/** The last required day, the first optional one, mid-phase, its last day, the day after, and later. */
const DAYS = ["2027-07-24", "2027-07-25", "2027-08-10", "2027-08-21", "2027-08-22", "2027-08-28"];

describe("the content", () => {
  it("marks Phase 11, the last card, and nothing else as optional", () => {
    expect(c.phases.filter((p) => p.optional).map((p) => [p.n, p.title, p.start, p.end])).toEqual([[11, "Data and ML depth", "2027-07-25", "2027-08-21"]]);
    expect(timeline.filter((e) => e.isOptional).map((e) => e.key)).toEqual(["phase-11"]);
    expect(timeline.at(-1)!.key).toBe("phase-11");
  });
});

describe.each(DAYS)("on %s", (day) => {
  it("with required work open: Optional chip, and the current phase is a required one everywhere", () => {
    expect(card(none, day).chip).toEqual(OPTIONAL_CHIP);
    const key = day === "2027-07-24" ? "phase-10" : "phase-1";
    const model = home(none, day);
    expect(model.now.phase.key).toBe(key);
    expect(model.now).not.toHaveProperty("optionalNext");
    expect(defaultOpenPhases(c, none, day, ON)).toEqual([key]);
    expect(insights(none, day).phase.key).toBe(key);
  });

  it("with required work complete: still Optional, never current or opened by itself, and Home links to it", () => {
    expect(card(allRequired, day).chip).toEqual(OPTIONAL_CHIP);
    const model = home(allRequired, day);
    expect(model.now.phase.key).toBe("phase-10");
    expect(model.now.optionalNext).toEqual({ label: "Phase 11 · Data and ML depth", href: "/roadmap#item-l11-1" });
    expect(model.tiles.find((t) => t.key === "learning")).toMatchObject({ value: "70/70", percent: 100 });
    expect(defaultOpenPhases(c, allRequired, day, ON)).toEqual(["phase-10"]);
    expect(insights(allRequired, day).phase.key).toBe("phase-10");
  });

  it("partly done stays Optional with its own count; all done is Complete", () => {
    expect(card(ticked(["l11-2"]), day)).toMatchObject({ chip: OPTIONAL_CHIP, done: 1 });
    expect(card(ticked(P11), day)).toMatchObject({ chip: { label: "Complete", variant: "ok" }, done: 3 });
  });

  it("the roadmap has ended after 24 Jul, whatever Phase 11 says", () => {
    expect(outsideRoadmap(day)?.text ?? null).toBe(day === "2027-07-24" ? null : "The roadmap's last phase ended on 24 Jul 2027.");
  });
});

describe("totals and dates", () => {
  it("count no Phase 11 task or learning resource, stored or added by an admin", () => {
    const ids = [...learningIds(c), ...milestoneIds(c), ...resourceIds(c)];
    expect(ids.filter((id) => /^[lr]11-/.test(id))).toEqual([]);
    expect(ids).toContain("l1-1");
    expect(ids).toContain("r1-1-1");
    const phase11 = ticked([...P11, "r11-1-1", "xr11-1-1"]);
    const extra = { title: "Example", url: "https://example.com/a", by: "Example", type: "article", length: "", level: "beginner", why: "Made up.", core: false, publishedAt: at("2027-06-01") } as const;
    const added: PublishedContent = {
      papers: [],
      books: [],
      ids: ["xr1-1-1", "xr11-1-1"],
      resources: { "l1-1": [{ ...extra, id: "xr1-1-1", taskId: "l1-1" }], "l11-1": [{ ...extra, id: "xr11-1-1", taskId: "l11-1" }] },
    };
    expect(navCounts(c, phase11, added).roadmap).toEqual({ done: 0, total: 70 });
    const tiles = dashboardModel(c, phase11, "2027-08-10", DEFAULT_TIME_ZONE, added).tiles;
    for (const key of ["milestones", "learning", "resources"]) expect(tiles.find((t) => t.key === key)!.percent, key).toBe(0);
    expect(tiles.find((t) => t.key === "resources")!.value).toBe(`0/${resourceIds(c).length + 1}`);
  });

  it("the journey ends on 24 Jul 2027", () => {
    expect(journeySpan(timeline)).toEqual({ start: "2026-11-24", end: "2027-07-24" });
    expect(roadmapSpan().lastDay).toBe("2027-07-24");
  });
});

describe("the card", () => {
  it("has suggested dates, the note, three tasks and the exam line to c8's steps on Certifications", () => {
    const p11 = card(none, "2026-12-24");
    expect(p11).toMatchObject({
      title: "Phase 11 · Data and ML depth",
      sub: "Suggested: 25 Jul – 21 Aug 2027",
      desc: "Optional, not counted in your roadmap progress. Applications and exams come first; do any part, any time, or skip it.",
      exam: { text: "Exam: Databricks Certified Generative AI Engineer Associate. Its steps are on Certifications.", href: "/certs#item-c8-1" },
    });
    expect(p11.desc).toBe(OPTIONAL_PHASE_NOTE);
    expect(p11.rows.map((r) => r.id)).toEqual(P11);
    expect(p11.rows.every((r) => r.labs?.length === 2)).toBe(true);
    expect(c.certs[7].name).toBe("Databricks Certified Generative AI Engineer Associate");
  });

  it("is the only numbered phase with a note or exam line, which goes while Certifications is off", () => {
    const others = roadmapView(c, none, "2026-12-24", LABS, undefined, undefined, ON).filter((x) => x.key !== "phase-11");
    for (const x of others) {
      expect(x.sub, x.key).not.toMatch(/^Suggested/);
      expect(x.desc, x.key).toBeUndefined();
      expect(x.exam, x.key).toBeUndefined();
    }
    expect(card(none, "2026-12-24", { ...ON, certs: false }).exam).toBeUndefined();
  });

  it("says when it was completed, never early or late", () => {
    for (const day of ["2027-06-01", "2027-08-21", "2027-08-28"]) {
      expect(card(ticked(P11, day), "2027-09-01").completion, day).toMatch(/^Completed \d+ (Jun|Aug) 2027$/);
    }
  });

  it("is found by search and by id", () => {
    const cards = roadmapView(c, none, "2026-12-24", LABS, undefined, undefined, ON);
    expect([...computeVisibility(filterEntries(cards), { ...EMPTY_FILTER, q: "scikit-learn" }).sections]).toEqual(["phase-11"]);
    expect(stageRowIndex(cards)).not.toHaveProperty("l11-1");
  });
});

describe("Home's link", () => {
  it("goes once Phase 11 is done too, and waits for every required entry", () => {
    expect(home(ticked([...REQUIRED_IDS, ...P11]), "2027-08-10").now).not.toHaveProperty("optionalNext");
    expect(home(ticked(REQUIRED_IDS.filter((id) => id !== "l1-1")), "2027-08-10").now).not.toHaveProperty("optionalNext");
  });

  it("comes early too, if every required entry is done before the roadmap ends", () => {
    expect(home(allRequired, "2027-06-01").now.optionalNext?.label).toBe("Phase 11 · Data and ML depth");
  });
});

describe("the tracker artifact follows the same rules", () => {
  // Runs the tracker's own code up to its rendering; `today` and ticks are set from outside.
  const html = readTrackerHtml();
  const code = html.slice(html.indexOf("const PHASES"), html.indexOf("function renderScaler"));
  const run = (day: string, ids: readonly string[]) => {
    const dated = code.replace(/const todayISO = [^\n]+/, `const todayISO = ${JSON.stringify(day)};`);
    expect(dated).not.toBe(code);
    return new Function(
      "ticks",
      `${dated}\nticks.forEach(id => progress.set(id, {done:true}));
       return { chip: phaseState(PHASES[10])[1], current: currentPhase().n, learning: LEARNING_IDS, resources: RES_IDS, roadmap: ROADMAP_IDS, html: renderRoadmap() };`,
    )(ids) as { chip: string; current: number; learning: string[]; resources: string[]; roadmap: string[]; html: string };
  };

  it.each(DAYS)("on %s: Optional until done, never the current phase", (day) => {
    expect(run(day, [])).toMatchObject({ chip: "Optional", current: day === "2027-07-24" ? 10 : 1 });
    expect(run(day, learningIds(c))).toMatchObject({ chip: "Optional", current: 10 });
    expect(run(day, P11).chip).toBe("Complete");
  });

  it("counts what the app counts, and shows the note and suggested dates", () => {
    const t = run("2027-08-10", []);
    expect(t.learning).toEqual(learningIds(c));
    expect([...t.resources].sort()).toEqual([...resourceIds(c)].sort());
    expect([...t.roadmap].sort()).toEqual([...milestoneIds(c)].sort());
    expect(t.html).toContain("Suggested: ");
    expect(t.html).toContain(OPTIONAL_PHASE_NOTE);
  });
});
