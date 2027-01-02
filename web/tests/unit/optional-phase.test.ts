// M29 (design spec 26; renumbered and re-dated in M30, section 27): Phase 11 is optional. It is shown and tickable, but it never moves a total,
// a date or the current phase, and never reads as behind. M39 adds a second one, Phase 12. Made-up progress only.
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
const P12 = ["l12-1", "l12-2"];
const at = (day: string) => `${day}T06:30:00.000Z`;
const ticked = (ids: readonly string[], day = "2027-04-21"): ProgressMap => new Map(ids.map((id) => [id, { ...EMPTY_RECORD, done: true, doneAt: at(day) }]));
const none: ProgressMap = new Map();
const allRequired = ticked(REQUIRED_IDS);
const home = (p: ProgressMap, day: string, on = ON) => dashboardModel(c, p, day, DEFAULT_TIME_ZONE, undefined, on);
const card = (p: ProgressMap, day: string, on = ON, key = "phase-11") => roadmapView(c, p, day, LABS, undefined, DEFAULT_TIME_ZONE, on).find((x) => x.key === key)!;
const card12 = (p: ProgressMap, day: string) => card(p, day, ON, "phase-12");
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

/** The last required day; Phase 11's first day, middle and last day; Phase 12's first day, middle and last day; and the day after. */
const DAYS = ["2027-07-14", "2027-07-15", "2027-07-31", "2027-08-11", "2027-08-12", "2027-08-18", "2027-09-08", "2027-09-09"];

describe("the content", () => {
  it("marks Phases 11 and 12, the last two cards, and nothing else as optional", () => {
    expect(c.phases.filter((p) => p.optional).map((p) => [p.n, p.title, p.start, p.end])).toEqual([
      [11, "Data and ML depth", "2027-07-15", "2027-08-11"],
      [12, "Extra portfolio projects", "2027-08-12", "2027-09-08"],
    ]);
    expect(timeline.filter((e) => e.isOptional).map((e) => e.key)).toEqual(["phase-11", "phase-12"]);
    expect(timeline.slice(-2).map((e) => e.key)).toEqual(["phase-11", "phase-12"]);
  });
});

describe.each(DAYS)("on %s", (day) => {
  it("with required work open: Optional chip, and the current phase is a required one everywhere", () => {
    expect(card(none, day).chip).toEqual(OPTIONAL_CHIP);
    expect(card12(none, day).chip).toEqual(OPTIONAL_CHIP);
    const key = day === "2027-07-14" ? "phase-10" : "phase-1";
    const model = home(none, day);
    expect(model.now.phase.key).toBe(key);
    expect(model.now).not.toHaveProperty("optionalNext");
    expect(defaultOpenPhases(c, none, day, ON)).toEqual([key]);
    expect(insights(none, day).phase.key).toBe(key);
  });

  it("with required work complete: still Optional, never current or opened by itself, and Home links to it", () => {
    expect(card(allRequired, day).chip).toEqual(OPTIONAL_CHIP);
    expect(card12(allRequired, day).chip).toEqual(OPTIONAL_CHIP);
    const model = home(allRequired, day);
    expect(model.now.phase.key).toBe("phase-10");
    expect(model.now.optionalNext).toEqual({ label: "Phase 11 · Data and ML depth", open: P11 });
    expect(model.tiles.find((t) => t.key === "learning")).toMatchObject({ value: "72/72", percent: 100 });
    expect(defaultOpenPhases(c, allRequired, day, ON)).toEqual(["phase-10"]);
    expect(insights(allRequired, day).phase.key).toBe("phase-10");
  });

  it("partly done stays Optional with its own count; all done is Complete", () => {
    expect(card(ticked(["l11-2"]), day)).toMatchObject({ chip: OPTIONAL_CHIP, done: 1 });
    expect(card(ticked(P11), day)).toMatchObject({ chip: { label: "Complete", variant: "ok" }, done: 3 });
    expect(card12(ticked(["l12-2"]), day)).toMatchObject({ chip: OPTIONAL_CHIP, done: 1 });
    expect(card12(ticked(P12), day)).toMatchObject({ chip: { label: "Complete", variant: "ok" }, done: 2 });
  });

  it("the roadmap has ended after 14 Jul, whatever the optional phases say", () => {
    expect(outsideRoadmap(day)?.text ?? null).toBe(day === "2027-07-14" ? null : "The roadmap's last phase ended on 14 Jul 2027.");
  });
});

describe("totals and dates", () => {
  it("count no Phase 11 or 12 task or learning resource, stored or added by an admin", () => {
    const ids = [...learningIds(c), ...milestoneIds(c), ...resourceIds(c)];
    expect(ids.filter((id) => /^[lr]1[12]-/.test(id))).toEqual([]);
    expect(ids).toContain("l1-1");
    expect(ids).toContain("r1-1-1");
    const optional = ticked([...P11, ...P12, "r11-1-1", "r11-2-4", "r12-1-1", "xr11-1-1"]);
    const extra = { title: "Example", url: "https://example.com/a", by: "Example", type: "article", length: "", level: "beginner", why: "Made up.", core: false, publishedAt: at("2027-05-22") } as const;
    const added: PublishedContent = {
      papers: [],
      books: [],
      ids: ["xr1-1-1", "xr11-1-1"],
      resources: { "l1-1": [{ ...extra, id: "xr1-1-1", taskId: "l1-1" }], "l11-1": [{ ...extra, id: "xr11-1-1", taskId: "l11-1" }] },
    };
    expect(navCounts(c, optional, added).roadmap).toEqual({ done: 0, total: 72 });
    const tiles = dashboardModel(c, optional, "2027-07-31", DEFAULT_TIME_ZONE, added).tiles;
    for (const key of ["milestones", "learning", "resources"]) expect(tiles.find((t) => t.key === key)!.percent, key).toBe(0);
    expect(tiles.find((t) => t.key === "resources")!.value).toBe(`0/${resourceIds(c).length + 1}`);
  });

  it("the journey ends on 14 Jul 2027", () => {
    expect(journeySpan(timeline)).toEqual({ start: "2026-11-24", end: "2027-07-14" });
    expect(roadmapSpan().lastDay).toBe("2027-07-14");
  });
});

describe("the card", () => {
  it("has suggested dates, the note, three tasks and the exam line to c8's steps on Certifications", () => {
    const p11 = card(none, "2026-12-24");
    expect(p11).toMatchObject({
      title: "Phase 11 · Data and ML depth",
      sub: "Suggested: 15 Jul – 11 Aug 2027",
      desc: "Optional, not counted in your roadmap progress. Applications and exams come first; do any part, any time, or skip it.",
      exam: { text: "Exam: Databricks Certified Generative AI Engineer Associate. Its steps are on Certifications.", href: "/certs#item-c8-1" },
    });
    expect(p11.desc).toBe(OPTIONAL_PHASE_NOTE);
    expect(p11.rows.map((r) => r.id)).toEqual(P11);
    expect(p11.rows.map((r) => r.labs?.length)).toEqual([2, 3, 2]); // l11-2's third came in M39
    expect(c.certs[7].name).toBe("Databricks Certified Generative AI Engineer Associate");
  });

  it("Phase 12's has the same note, its own suggested dates, two Lab tasks and no exam line", () => {
    const p12 = card12(none, "2026-12-24");
    expect(p12).toMatchObject({ title: "Phase 12 · Extra portfolio projects", sub: "Suggested: 12 Aug – 8 Sep 2027", desc: OPTIONAL_PHASE_NOTE });
    expect(p12.exam).toBeUndefined();
    expect(p12.rows.map((r) => r.id)).toEqual(P12);
    for (const r of p12.rows) expect(r.labs, r.id).toHaveLength(2);
    expect(p12.rows.map((r) => r.resources!.rows.length)).toEqual([5, 3]);
  });

  it("the optional phases are the only numbered ones with a note, and Phase 11 with an exam line, which goes while Certifications is off", () => {
    const others = roadmapView(c, none, "2026-12-24", LABS, undefined, undefined, ON).filter((x) => x.key !== "phase-11" && x.key !== "phase-12");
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
  it("offers Phase 11, then Phase 12, in date order, whatever the day", () => {
    for (const day of ["2027-07-31", "2027-08-20", "2027-10-01"]) {
      expect(home(allRequired, day).now.optionalNext, day).toEqual({ label: "Phase 11 · Data and ML depth", open: P11 });
      expect(home(ticked([...REQUIRED_IDS, ...P11]), day).now.optionalNext, day).toEqual({ label: "Phase 12 · Extra portfolio projects", open: P12 });
      expect(home(ticked([...REQUIRED_IDS, ...P12]), day).now.optionalNext?.label, day).toBe("Phase 11 · Data and ML depth");
    }
  });

  it("goes once both are done too, and waits for every required entry", () => {
    expect(home(ticked([...REQUIRED_IDS, ...P11, ...P12]), "2027-07-31").now).not.toHaveProperty("optionalNext");
    expect(home(ticked(REQUIRED_IDS.filter((id) => id !== "l1-1")), "2027-07-31").now).not.toHaveProperty("optionalNext");
  });

  it("comes early too, if every required entry is done before the roadmap ends", () => {
    expect(home(allRequired, "2027-05-22").now.optionalNext?.label).toBe("Phase 11 · Data and ML depth");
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
       return { chip: phaseState(PHASES[10])[1], chip12: phaseState(PHASES[11])[1], current: currentPhase().n, learning: LEARNING_IDS, resources: RES_IDS, roadmap: ROADMAP_IDS, html: renderRoadmap() };`,
    )(ids) as { chip: string; chip12: string; current: number; learning: string[]; resources: string[]; roadmap: string[]; html: string };
  };

  it.each(DAYS)("on %s: Optional until done, never the current phase", (day) => {
    expect(run(day, [])).toMatchObject({ chip: "Optional", chip12: "Optional", current: day === "2027-07-14" ? 10 : 1 });
    expect(run(day, learningIds(c))).toMatchObject({ chip: "Optional", chip12: "Optional", current: 10 });
    expect(run(day, P11)).toMatchObject({ chip: "Complete", chip12: "Optional" });
    expect(run(day, P12)).toMatchObject({ chip: "Optional", chip12: "Complete" });
  });

  it("counts what the app counts, and shows the note and suggested dates", () => {
    const t = run("2027-07-31", []);
    expect(t.learning).toEqual(learningIds(c));
    expect([...t.resources].sort()).toEqual([...resourceIds(c)].sort());
    expect([...t.roadmap].sort()).toEqual([...milestoneIds(c)].sort());
    expect(t.html).toContain("Suggested: ");
    expect(t.html).toContain(OPTIONAL_PHASE_NOTE);
  });
});
