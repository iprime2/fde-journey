// M28 (design spec 25): when a phase, certification phase or badge phase was finished, and how that
// compares with its planned end. Derived from the ticks' own times, never stored. Made-up dates only.
import { describe, expect, it } from "vitest";
import { COURSES } from "@/content/courses";
import { LABS } from "@/content/labs";
import { STAGES } from "@/content/stages";
import { trackerContent as c } from "@/content/tracker-data";
import type { ProgressMap, ProgressRecord } from "@/lib/progress";
import { required } from "@/lib/status";
import { dashboardModel } from "@/lib/summary";
import type { TimeZone } from "@/lib/time-zone";
import { type TimelineEntry, completionText, entryCompletion, roadmapTimeline } from "@/lib/timeline";
import { roadmapView } from "@/lib/views";

const IST: TimeZone = "Asia/Kolkata";
const TODAY = "2027-09-01";
const ALL = { stages: STAGES, courses: COURSES, certs: true };
const timeline = roadmapTimeline(c, STAGES, COURSES);
const entryOf = (key: string) => timeline.find((e) => e.key === key)!;

/** id → doneAt for ticked items; an id left out isn't ticked. */
type Ticks = Record<string, string | null>;
const completion = (entry: TimelineEntry, ticks: Ticks, { zone = IST, today = TODAY }: { zone?: TimeZone; today?: string } = {}) =>
  entryCompletion(entry, (id) => ticks[id], (id) => id in ticks, zone, today);

/** Noon in India on a day. */
const noon = (day: string) => `${day}T06:30:00.000Z`;
const phase: TimelineEntry = { kind: "phase", key: "phase-2", label: "Phase 2", start: "2026-12-02", end: "2026-12-15", counted: ["l2-1", "l2-2", "l2-3"], n: 2 };
const cert: TimelineEntry = { kind: "cert", key: "exam-x", label: "Certification", start: "2027-01-27", end: "2027-02-09", counted: ["c1-1", "c1-4", "c1-3"], cert: 0 };
const badges: TimelineEntry = { kind: "badges", key: "badges-x", label: "Badges", start: "2027-03-04", end: "2027-03-10", counted: ["cr17", "cr18"], optional: ["cr19"] };

describe("entryCompletion: a numbered phase", () => {
  it("is the day of the latest tick, whatever the order, against the inclusive planned end", () => {
    expect(completion(phase, { "l2-1": noon("2026-12-08"), "l2-2": noon("2026-12-10"), "l2-3": noon("2026-12-03") })).toEqual({ day: "2026-12-10", daysEarly: 5 });
  });

  it("compares times, not strings", () => {
    // 20:00 at -05:00 is 01:00 UTC the next day: later than the 23:00Z string that sorts after it.
    expect(completion(phase, { "l2-1": "2026-12-10T20:00:00-05:00", "l2-2": "2026-12-10T23:00:00Z", "l2-3": noon("2026-12-03") }, { zone: "UTC" })?.day).toBe("2026-12-11");
  });

  it("is on time on the planned end day, and late from the day after", () => {
    const at = (day: string) => completion(phase, { "l2-1": noon("2026-12-03"), "l2-2": noon("2026-12-03"), "l2-3": noon(day) })?.daysEarly;
    expect(at("2026-12-14")).toBe(1);
    expect(at("2026-12-15")).toBe(0);
    expect(at("2026-12-16")).toBe(-1);
    expect(at("2027-01-02")).toBe(-18);
  });

  it("is null while a task is open or when nothing is counted", () => {
    expect(completion(phase, { "l2-1": noon("2026-12-03"), "l2-2": noon("2026-12-03") })).toBeNull();
    expect(completion({ ...phase, counted: [] }, {})).toBeNull();
    expect(completion({ ...cert, counted: [] }, {})).toBeNull();
  });

  it("is null when a deciding date is missing, invalid or after today", () => {
    const with3 = (doneAt: string | null) => completion(phase, { "l2-1": noon("2026-12-03"), "l2-2": noon("2026-12-04"), "l2-3": doneAt }, { today: "2026-12-10" });
    expect(with3(noon("2026-12-10"))).toEqual({ day: "2026-12-10", daysEarly: 5 });
    for (const bad of [null, "", "not a date", "2026-13-45T00:00:00Z", noon("2026-12-11")]) expect(with3(bad), String(bad)).toBeNull();
  });

  it("follows a re-tick and a task added later", () => {
    const ticks: Ticks = { "l2-1": noon("2026-12-03"), "l2-2": noon("2026-12-04"), "l2-3": noon("2026-12-05") };
    expect(completion(phase, ticks)?.day).toBe("2026-12-05");
    expect(completion(phase, { ...ticks, "l2-1": noon("2026-12-12") })?.day).toBe("2026-12-12");
    const grown = { ...phase, counted: [...phase.counted, "l2-4"] };
    expect(completion(grown, ticks)).toBeNull();
    expect(completion(grown, { ...ticks, "l2-4": noon("2026-12-17") })).toEqual({ day: "2026-12-17", daysEarly: -2 });
  });
});

describe("entryCompletion: a certification phase", () => {
  it("is the exam step's day alone: prep left open, or ticked after the exam, changes nothing", () => {
    const expected = { day: "2027-02-08", daysEarly: 1 };
    expect(completion(cert, { "c1-3": noon("2027-02-08") })).toEqual(expected);
    expect(completion(cert, { "c1-3": noon("2027-02-08"), "c1-1": noon("2027-02-20"), "c1-4": null })).toEqual(expected);
  });

  it("is null until the exam is ticked, even with every other step done", () => {
    expect(completion(cert, { "c1-1": noon("2027-02-01"), "c1-4": noon("2027-02-02") })).toBeNull();
  });
});

describe("entryCompletion: a badge phase", () => {
  it("is the latest core badge's day; optional badges never matter", () => {
    const core: Ticks = { cr17: noon("2027-03-05"), cr18: noon("2027-03-10") };
    expect(completion(badges, core)).toEqual({ day: "2027-03-10", daysEarly: 0 });
    expect(completion(badges, { ...core, cr19: noon("2027-04-01") })).toEqual({ day: "2027-03-10", daysEarly: 0 });
    expect(completion(badges, { ...core, cr19: null })).toEqual({ day: "2027-03-10", daysEarly: 0 });
    expect(completion(badges, { cr17: noon("2027-03-05"), cr19: noon("2027-03-05") })).toBeNull();
  });
});

describe("entryCompletion: the person's day", () => {
  const at = (doneAt: string, zone: TimeZone, today = TODAY) => completion({ ...phase, counted: ["l2-1"] }, { "l2-1": doneAt }, { zone, today });

  it("turns at midnight in India (18:30 UTC)", () => {
    expect(at("2026-12-15T18:29:59.999Z", IST)).toEqual({ day: "2026-12-15", daysEarly: 0 });
    expect(at("2026-12-15T18:30:00.000Z", IST)).toEqual({ day: "2026-12-16", daysEarly: -1 });
  });

  it("follows daylight saving in New York, and counts whole days across the change", () => {
    // Clocks go forward on 14 Mar 2027: midnight is 05:00 UTC before it and 04:00 UTC after.
    const spring = (doneAt: string) => completion({ ...phase, end: "2027-03-15", counted: ["l2-1"] }, { "l2-1": doneAt }, { zone: "America/New_York" });
    expect(spring("2027-03-14T04:59:00Z")).toEqual({ day: "2027-03-13", daysEarly: 2 });
    expect(spring("2027-03-14T05:00:00Z")).toEqual({ day: "2027-03-14", daysEarly: 1 });
    expect(spring("2027-03-16T03:59:00Z")).toEqual({ day: "2027-03-15", daysEarly: 0 });
    expect(spring("2027-03-16T04:00:00Z")).toEqual({ day: "2027-03-16", daysEarly: -1 });
  });

  it("judges the future by the person's today", () => {
    // 20:00 UTC on 10 Dec is already 11 Dec in India.
    expect(at("2026-12-10T20:00:00Z", IST, "2026-12-10")).toBeNull();
    expect(at("2026-12-10T20:00:00Z", "UTC", "2026-12-10")?.day).toBe("2026-12-10");
  });
});

describe("completionText", () => {
  it.each([
    ["phase", { day: "2026-12-10", daysEarly: 5 }, "Completed 10 Dec 2026 · 5 days early"],
    ["phase", { day: "2026-12-14", daysEarly: 1 }, "Completed 14 Dec 2026 · 1 day early"],
    ["phase", { day: "2026-12-15", daysEarly: 0 }, "Completed 15 Dec 2026 · on time"],
    ["phase", { day: "2026-12-16", daysEarly: -1 }, "Completed 16 Dec 2026 · 1 day late"],
    ["badges", { day: "2026-12-17", daysEarly: -2 }, "Completed 17 Dec 2026 · 2 days late"],
    ["cert", { day: "2027-02-08", daysEarly: 1 }, "Exam ticked 8 Feb 2027 · 1 day early"],
  ] as const)("%s %o → %s", (kind, value, text) => {
    expect(completionText(kind, value)).toBe(text);
  });
});

describe("the Roadmap's cards and Home's panel", () => {
  const rec = (doneAt: string | null): ProgressRecord => ({ done: true, note: "", link: "", doneAt, updatedAt: null, starredAt: null, startedAt: null });
  const doneOn = (ids: readonly string[], doneAt: string | null): ProgressMap => new Map(ids.map((id) => [id, rec(doneAt)]));
  const onRoadmap = (progress: ProgressMap, key: string, zone: TimeZone = IST, stages: typeof ALL | null = ALL) =>
    roadmapView(c, progress, TODAY, LABS, undefined, zone, stages).find((card) => card.key === key)!.completion;

  it("each kind of card carries its line; an open one carries none", () => {
    const p2 = entryOf("phase-2");
    expect(onRoadmap(doneOn(p2.counted, noon(p2.end)), "phase-2")).toMatch(/^Completed .* · on time$/);
    const claude = entryOf("badges-claude");
    expect(onRoadmap(doneOn(claude.counted, noon(claude.end)), "badges-claude")).toMatch(/^Completed .* · on time$/);
    const aif = entryOf("exam-aif-c01");
    expect(onRoadmap(doneOn(aif.counted.slice(-1), noon(aif.end)), "exam-aif-c01")).toMatch(/^Exam ticked .* · on time$/);
    for (const card of roadmapView(c, new Map(), TODAY, LABS, undefined, IST, ALL)) expect(card, card.key).not.toHaveProperty("completion");
  });

  it("numbered phases carry it without the stages too", () => {
    const p2 = entryOf("phase-2");
    expect(onRoadmap(doneOn(p2.counted, noon(p2.end)), "phase-2", IST, null)).toMatch(/ · on time$/);
  });

  it("a retired task neither holds the line back nor moves its date", () => {
    const p3 = entryOf("phase-3");
    expect(p3.counted).not.toContain("l3-7");
    const progress = doneOn(p3.counted, noon(p3.end));
    expect(onRoadmap(progress, "phase-3")).toMatch(/ · on time$/);
    expect(onRoadmap(new Map([...progress, ["l3-7", rec(noon("2027-08-01"))]]), "phase-3")).toMatch(/ · on time$/);
  });

  it("Home and the Roadmap give the same text for every required entry (Home never shows an optional one, M29), in the person's zone", () => {
    // 20:00 UTC on the last planned day: on time in New York, a day late in India.
    for (const e of required(timeline)) {
      const progress = doneOn(e.counted, `${e.end}T20:00:00Z`);
      const texts = (["Asia/Kolkata", "America/New_York"] as const).map((zone) => {
        const home = dashboardModel(c, progress, e.end, zone, undefined, ALL).now.phase;
        const roadmap = roadmapView(c, progress, e.end, LABS, undefined, zone, ALL).find((card) => card.key === e.key)!;
        expect(home.key).toBe(e.key);
        expect(home.completion, `${e.key} ${zone}`).toBe(roadmap.completion);
        return onRoadmap(progress, e.key, zone);
      });
      expect(texts[0], e.key).toMatch(/ · 1 day late$/);
      expect(texts[1], e.key).toMatch(/ · on time$/);
      // While the planned end is today in New York, Home says so.
      expect(dashboardModel(c, progress, e.end, "America/New_York", undefined, ALL).now.phase.completion).toBe(texts[1]);
    }
  });

  it("Home shows nothing while the phase is open", () => {
    expect(dashboardModel(c, new Map(), "2026-12-17", IST).now.phase).not.toHaveProperty("completion");
  });
});
