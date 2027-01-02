// M23 (design spec 23.13): certification and badge phases on the Roadmap. The stages' content, the
// merged timeline, certification step order, retired ids, and what reads them (the Roadmap, Home,
// the current phase and the Claude export). Made-up progress only.
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { COURSES } from "@/content/courses";
import { LABS } from "@/content/labs";
import { READINESS_REVIEW } from "@/content/schedule";
import { type BadgeStage, type CertStage, STAGES, stageLabel } from "@/content/stages";
import { trackerContent as c } from "@/content/tracker-data";
import { targetDateOf } from "@/lib/insights";
import { courseId, listTrackerItems } from "@/lib/ids";
import type { ProgressMap, ProgressRecord } from "@/lib/progress";
import { withDescription } from "@/lib/settings";
import { pickCurrentPhase } from "@/lib/status";
import { certsPassed, dashboardModel, learningIds, milestoneIds } from "@/lib/summary";
import { ALL_DONE_LINE, COUNT_NOUN, beforeApplyingIds, certExamId, certStepIds, entryComplete, journeySpan, roadmapTimeline, visibleTaskIds } from "@/lib/timeline";
import { OPTIONAL_CHIP, certsView, defaultOpenPhases, roadmapView } from "@/lib/views";
import { DEFAULT_TIME_ZONE } from "@/lib/time-zone";
import { startedOf } from "./support/started";

const rec = (patch: Partial<ProgressRecord> = {}): ProgressRecord => ({
  done: false,
  note: "",
  link: "",
  doneAt: null,
  updatedAt: null,
  starredAt: null,
  startedAt: null,
  ...patch,
});
const done = (...ids: string[]): ProgressMap => new Map(ids.map((id) => [id, rec({ done: true })]));
const empty: ProgressMap = new Map();
const TODAY = "2026-12-17";
const ALL = { stages: STAGES, courses: COURSES, certs: true };
const timeline = roadmapTimeline(c, STAGES, COURSES);
const certStages = STAGES.filter((s): s is CertStage => s.kind === "cert");
const badgeStages = STAGES.filter((s): s is BadgeStage => s.kind === "badges");
const dayAfter = (iso: string) => new Date(Date.parse(`${iso}T00:00:00Z`) + 86_400_000).toISOString().slice(0, 10);

/** 23.3's seven steps, in order, word for word. */
const STEP_TITLES = [
  "Read the exam guide and do the official 20-question practice set (free)",
  "Take the official exam prep course on AWS Skill Builder",
  "Review the domains where you're weakest",
  "Mock 1: the Official Practice Exam on Skill Builder",
  "Mock 2, from another practice source",
  "Mock 3; book the exam only once mocks score 80% or more",
  "Take the exam and claim the 50% voucher for your next exam",
];
const EXAM_NOTE =
  "Only Mock 1 is official: AWS has one Official Practice Exam per certification, it needs a Skill Builder subscription ($29 a month), and a retake shows the same questions in a new order. Take Mocks 2 and 3 from another source you choose. A pass earns a 50% voucher for your next AWS exam.";
// M24 (design spec 24.2) appends l3-9, retired into l6-5.
const RETIRED = ["l7-5", "l9-6", "c3-2", "c3-4", "c7-2", "l3-9"];

describe("stages (23.4)", () => {
  it("have unique keys that never start with phase- or cert-", () => {
    const keys = STAGES.map((s) => s.key);
    expect(new Set(keys).size).toBe(keys.length);
    for (const k of keys) expect(k).not.toMatch(/^(phase|cert)-/);
  });

  it("have the labels, dates, facts and notes of 23.4, word for word", () => {
    expect(STAGES.map((s) => [s.key, stageLabel(s), s.start, s.end])).toEqual([
      // M24 (design spec 24.1) moved every stage.
      ["exam-aif-c01", "Certification · AWS AI Practitioner (AIF-C01)", "2027-02-08", "2027-02-21"],
      ["badges-claude", "Badges · Claude Academy", "2027-02-22", "2027-02-28"],
      ["badges-openai", "Badges · OpenAI", "2027-03-22", "2027-03-25"],
      ["exam-saa-c03", "Certification · AWS Solutions Architect Associate (SAA-C03)", "2027-04-01", "2027-04-28"],
      // M27 retitled the third badge phase (its key stays).
      ["badges-msft-google-mongodb", "Badges · Microsoft, Google and more", "2027-04-29", "2027-05-05"],
      ["exam-aip-c01", "Certification · AWS Generative AI Developer Professional (AIP-C01)", "2027-05-20", "2027-06-16"],
    ]);
    expect(certStages.map((s) => [s.key, s.cert, s.facts, s.note, s.resourcesFrom])).toEqual([
      ["exam-aif-c01", 0, "65 questions · 90 min · pass mark 700 · $100", EXAM_NOTE, undefined],
      ["exam-saa-c03", 6, "65 questions · 130 min · pass mark 720 · $150", `${EXAM_NOTE} Book it with the 50% voucher from AIF-C01.`, undefined],
      ["exam-aip-c01", 2, "75 questions · 180 min · pass mark 750 · $300", `${EXAM_NOTE} Book it with the 50% voucher from SAA-C03.`, "l7-5"],
    ]);
    expect(Object.fromEntries(badgeStages.map((s) => [s.key, s.note]))).toEqual({
      "badges-claude": "Free. Claude Academy limits how many badges you can earn in a day: check the limit there and spread these over the week.",
      "badges-openai": "Free. Each badge needs 80% or more on the course's assessment. Optimize AI Application Performance builds on the evals from Phase 7.",
      "badges-msft-google-mongodb":
        "Microsoft Applied Skills: each is a 45-minute lab assessment, with a 72-hour wait before another attempt. Google Skills labs use credits; the free plan's monthly credits may not cover all four. MongoDB University courses, the AWS microcredential and the Databricks accreditation are free.",
    });
  });

  it("merge with the numbered phases into one timeline from 24 Nov 2026 to 14 Jul 2027 (M33), then the optional Phases 11 and 12 (M39), each start the day after the last end", () => {
    expect(timeline.map((e) => e.key)).toEqual([
      "phase-1", "phase-2", "phase-3", "phase-4", "phase-5", "phase-6",
      "exam-aif-c01", "badges-claude", "phase-7", "badges-openai", "phase-8",
      "exam-saa-c03", "badges-msft-google-mongodb", "phase-9", "exam-aip-c01", "phase-10", "phase-11", "phase-12",
    ]);
    expect(timeline[0].start).toBe("2026-11-24");
    expect(timeline.at(-3)!.end).toBe("2027-07-14");
    expect(journeySpan(timeline).end).toBe("2027-07-14");
    for (let i = 1; i < timeline.length; i++) expect(timeline[i].start, timeline[i].key).toBe(dayAfter(timeline[i - 1].end));
    for (const e of timeline) expect(e.start <= e.end, e.key).toBe(true);
  });

  it("leave Phases 1 and 2 on their old dates and move Phases 3 to 9 (M24, then M33, design spec 24.1)", () => {
    expect(c.phases.map((p) => [p.n, p.start, p.end])).toEqual([
      [1, "2026-11-24", "2026-12-01"],
      [2, "2026-12-02", "2026-12-15"],
      [3, "2026-12-16", "2026-12-30"],
      [4, "2026-12-31", "2027-01-10"],
      [5, "2027-01-11", "2027-01-24"],
      [6, "2027-01-25", "2027-02-07"],
      [7, "2027-03-01", "2027-03-21"],
      [8, "2027-03-26", "2027-03-31"],
      [9, "2027-05-06", "2027-05-19"],
      [10, "2027-06-17", "2027-07-14"],
      [11, "2027-07-15", "2027-08-11"],
      [12, "2027-08-12", "2027-09-08"],
    ]);
    expect(c.phases[8].title).toBe("System design and applications");
    // The readiness review (decision 23.16.1) sits at Phase 8's end: 31 Mar 2027 since M33.
    expect(READINESS_REVIEW).toBe(c.phases[7].end);
    expect(READINESS_REVIEW).toBe("2027-03-31");
    expect(c.career.find((k) => k.title === "Readiness review")?.date).toBe("March 26–31, 2027");
  });
});

describe("certification steps (23.3)", () => {
  /** CERTS array index; its ids are `c10-…`. */
  const AGENTIC_ARCHITECT = 9;
  const STEP_IDS: Record<number, string[]> = {
    0: ["c1-1", "c1-4", "c1-2", "c1-5", "c1-6", "c1-7", "c1-3"],
    6: ["c7-5", "c7-6", "c7-1", "c7-3", "c7-7", "c7-8", "c7-4"],
    2: ["c3-6", "c3-7", "c3-1", "c3-3", "c3-8", "c3-9", "c3-5"],
  };

  it("cover every task number once through order or the retired list, with 23.3's titles in order", () => {
    for (const s of certStages) {
      const cert = c.certs[s.cert];
      const order = cert.order ?? [];
      const retiredNumbers = c.retired.filter((id) => id.startsWith(`c${s.cert + 1}-`)).map((id) => Number(id.split("-")[1]));
      expect([...order, ...retiredNumbers].sort((a, b) => a - b), cert.name).toEqual(cert.tasks.map((_, j) => j + 1));
      const ids = certStepIds(cert, s.cert, c.retired);
      expect(ids, cert.name).toEqual(STEP_IDS[s.cert]);
      expect(ids.map((id) => cert.tasks[Number(id.split("-")[1]) - 1]), cert.name).toEqual(STEP_TITLES);
    }
  });

  it("end with the exam step: c1-3, c7-4 and c3-5", () => {
    expect(certStages.map((s) => certExamId(c.certs[s.cert], s.cert, c.retired))).toEqual(["c1-3", "c7-4", "c3-5"]);
  });

  it("count down to their stage's end (targetDateOf)", () => {
    for (const s of certStages) expect(targetDateOf(c.certs[s.cert].date), s.key).toBe(s.end);
  });

  it("leave the ten other certifications without a stage, and without order except the Agentic Architect (M36: its mock exam comes before the exam)", () => {
    const staged = new Set(certStages.map((s) => s.cert));
    const others = c.certs.map((cert, i) => ({ cert, i })).filter(({ i }) => !staged.has(i));
    expect(others).toHaveLength(10);
    for (const { cert, i } of others) {
      if (i === AGENTIC_ARCHITECT) continue;
      expect(cert.order, cert.name).toBeUndefined();
      expect(certStepIds(cert, i, c.retired)).toEqual(cert.tasks.map((_, j) => `c${i + 1}-${j + 1}`));
    }
  });

  it("end the Agentic Architect with its exam: the mock (c10-5) comes before c10-4, and only c10-4 is a pass (M36)", () => {
    const cert = c.certs[AGENTIC_ARCHITECT];
    expect(cert.name).toBe("Google Cloud Professional Agentic Architect");
    expect(certStepIds(cert, AGENTIC_ARCHITECT, c.retired)).toEqual(["c10-1", "c10-2", "c10-3", "c10-5", "c10-4"]);
    expect(certsPassed(c, done("c10-5")).done).toBe(0);
    expect(certsPassed(c, done("c10-4")).done).toBe(1);
  });

  it("make certsPassed follow the exam step: c1-7 alone is not a pass, c1-3 alone is", () => {
    expect(certsPassed(c, done("c1-7")).done).toBe(0);
    expect(certsPassed(c, done("c1-3")).done).toBe(1);
    expect(certsPassed(c, done("c7-4", "c3-5")).done).toBe(2);
  });
});

describe("badge stages (23.4, 23.6)", () => {
  const byId = new Map(COURSES.map((course, i) => [courseId(i), course]));

  it("list exactly 23.4's courses", () => {
    expect(badgeStages.map((s) => [s.key, s.core, s.optional])).toEqual([
      // M27 appended optional badges only: cr14; cr9 to cr11; cr42 to cr44 (AWS, Databricks, Google). M37: cr45 to cr47 to OpenAI.
      ["badges-claude", ["cr28", "cr17", "cr18", "cr20", "cr26", "cr27", "cr25"], ["cr12", "cr19", "cr14"]],
      ["badges-openai", ["cr4", "cr5", "cr6", "cr7", "cr8"], ["cr33", "cr9", "cr10", "cr11", "cr45", "cr46", "cr47"]],
      ["badges-msft-google-mongodb", ["cr34", "cr35", "cr37", "cr40", "cr41"], ["cr36", "cr38", "cr39", "cr42", "cr43", "cr44"]],
    ]);
  });

  it("name only real badge courses, each in at most one list of one stage", () => {
    const all = badgeStages.flatMap((s) => [...s.core, ...s.optional]);
    expect(new Set(all).size).toBe(all.length);
    for (const id of all) expect(byId.get(id)?.badge, id).toBe(true);
  });

  it("put every priced course in an optional list", () => {
    const optional = new Set(badgeStages.flatMap((s) => s.optional));
    const priced = COURSES.flatMap((course, i) => (course.price ? [courseId(i)] : []));
    expect(priced.length).toBeGreaterThan(0);
    for (const id of priced) expect(optional.has(id), id).toBe(true);
  });

  it("derive the 17 Before applying badges, the same list as COURSES.md", () => {
    const ids = beforeApplyingIds(STAGES);
    expect(ids).toHaveLength(17);
    const doc = readFileSync(path.join(__dirname, "../../docs/COURSES.md"), "utf8");
    const line = doc.split("\n").find((l) => l.startsWith("Before applying: "))!;
    expect(line.replace("Before applying: ", "").replace(/\.$/, "").split(", ")).toEqual(ids);
  });
});

describe("retired ids (23.2)", () => {
  it("are exactly the six (five from M23, l3-9 from M24), and every one is still a tracker item", () => {
    expect(c.retired).toEqual(RETIRED);
    const items = new Set(listTrackerItems(c).map((i) => i.id));
    for (const id of RETIRED) expect(items.has(id), id).toBe(true);
  });

  it("are never rendered on the Roadmap or Certifications, nor counted", () => {
    const rows = [...roadmapView(c, empty, TODAY, LABS, undefined, undefined, ALL), ...certsView(c, empty, startedOf(empty), STAGES)].flatMap((card) => [
      ...card.rows,
      ...(card.stage?.optional ?? []),
    ]);
    const counted = [...learningIds(c), ...milestoneIds(c), ...timeline.flatMap((e) => e.counted)];
    for (const id of RETIRED) {
      expect(rows.map((r) => r.id), id).not.toContain(id);
      expect(counted, id).not.toContain(id);
    }
    // Ticked retired steps don't make a pass.
    expect(certsPassed(c, done(...RETIRED)).done).toBe(0);
  });

  it("leave 77 visible tasks of the 80 stored ones, 72 of them counted (M24: l3-9 retired; M25: Phase 3 shows 8; M30: Phase 11 optional; M36: l4-13; M38: l6-7; M39: optional Phase 12)", () => {
    expect(c.phases.map((p) => visibleTaskIds(c, p).length)).toEqual([7, 8, 8, 13, 6, 7, 7, 5, 5, 6, 3, 2]);
    expect(c.phases.map((p) => p.tasks.length)).toEqual([7, 8, 9, 13, 6, 7, 8, 5, 6, 6, 3, 2]);
    expect(learningIds(c)).toHaveLength(72);
  });

  it("carry retired: true in the Claude export, on those ids only", () => {
    const item = (itemId: string) => withDescription({ itemId, done: true, note: "", link: "", doneAt: null, updatedAt: null, starredAt: null, startedAt: null });
    for (const id of RETIRED) expect(item(id).retired, id).toBe(true);
    // The labs of a retired task (l3-9, M24) are hidden with it: flagged, and still tied to their task.
    for (const id of ["lb3-9-1", "lb3-9-2"]) expect(item(id), id).toMatchObject({ labFor: "l3-9", retired: true });
    for (const id of ["l7-4", "l9-5", "c3-1", "c3-5", "c7-1", "r7-5-1", "cr33", "k4", "lb6-5-1", "lb6-5-3"]) expect(item(id), id).not.toHaveProperty("retired");
  });
});

describe("the Roadmap (roadmapView with stages, 23.5)", () => {
  const cards = roadmapView(c, empty, TODAY, LABS, undefined, undefined, ALL);

  it("has 18 cards in timeline order with the stage labels as titles", () => {
    expect(cards.map((card) => card.key)).toEqual(timeline.map((e) => e.key));
    for (const s of STAGES) expect(cards.find((card) => card.key === s.key)?.title, s.key).toBe(stageLabel(s));
  });

  it("gives a certification card its seven steps in order, and Passed once the exam step is done", () => {
    const aif = cards.find((card) => card.key === "exam-aif-c01")!;
    expect(aif.rows.map((r) => r.id)).toEqual(["c1-1", "c1-4", "c1-2", "c1-5", "c1-6", "c1-7", "c1-3"]);
    const passed = roadmapView(c, done("c1-3"), "2027-02-15", LABS, undefined, undefined, ALL).find((card) => card.key === "exam-aif-c01")!;
    expect(passed.chip).toEqual({ label: "Passed", variant: "ok" });
    const mock = roadmapView(c, done("c1-7"), "2027-02-15", LABS, undefined, undefined, ALL).find((card) => card.key === "exam-aif-c01")!;
    expect(mock.chip?.label).not.toBe("Passed");
  });

  it("counts a badge card's core badges only, with the optional ones after them carrying the Optional chip", () => {
    const claude = cards.find((card) => card.key === "badges-claude")!;
    expect(claude.rows.map((r) => r.id)).toEqual(["cr28", "cr17", "cr18", "cr20", "cr26", "cr27", "cr25"]);
    expect(claude.stage?.optional.map((r) => r.id)).toEqual(["cr12", "cr19", "cr14"]);
    for (const r of claude.stage!.optional) expect(r.chips, r.id).toContainEqual(OPTIONAL_CHIP);
    const ticked = roadmapView(c, done("cr17", "cr12"), TODAY, LABS, undefined, undefined, ALL).find((card) => card.key === "badges-claude")!;
    expect([ticked.done, ticked.rows.length]).toEqual([1, 7]);
  });

  it("shows l7-5's learning resources under AIP-C01's step 1", () => {
    const aip = cards.find((card) => card.key === "exam-aip-c01")!;
    expect(aip.rows[0].id).toBe("c3-6");
    expect(aip.rows[0].resources?.rows.map((r) => r.id)).toEqual(["r7-5-1", "r7-5-2"]);
  });

  it("shows no id twice", () => {
    const ids = cards.flatMap((card) => [...card.rows, ...(card.stage?.optional ?? [])].flatMap((r) => [r.id, ...(r.resources?.rows.map((x) => x.id) ?? []), ...(r.labs?.map((x) => x.id) ?? [])]));
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("has no certification card while Certifications is off", () => {
    const off = roadmapView(c, empty, TODAY, LABS, undefined, undefined, { ...ALL, certs: false });
    expect(off.map((card) => card.key)).toEqual(timeline.filter((e) => e.kind !== "cert").map((e) => e.key));
  });
});

describe("the current phase over the whole timeline (pickCurrentPhase, 23.8)", () => {
  const current = (today: string, progress: ProgressMap = empty) =>
    pickCurrentPhase(timeline, today, (e) => entryComplete(e, (id) => progress.get(id)?.done === true)).key;

  it.each([
    // M24 (design spec 24.1) dates.
    ["2026-12-17", "phase-3"],
    ["2026-12-30", "phase-3"],
    ["2026-12-31", "phase-4"],
    ["2027-01-31", "phase-6"],
    ["2027-02-15", "exam-aif-c01"],
    ["2027-02-24", "badges-claude"],
    ["2027-03-10", "phase-7"],
    ["2027-03-23", "badges-openai"],
    ["2027-04-10", "exam-saa-c03"],
    ["2027-05-02", "badges-msft-google-mongodb"],
    ["2027-05-10", "phase-9"],
    ["2027-05-31", "exam-aip-c01"],
    ["2027-06-16", "exam-aip-c01"],
    ["2027-06-17", "phase-10"],
    ["2027-07-14", "phase-10"],
  ])("%s → %s, and the first-visit open phase is the same", (day, key) => {
    expect(current(day)).toBe(key);
    expect(defaultOpenPhases(c, empty, day, ALL)).toEqual([key]);
  });

  it("after 14 Jul (M33) is the first entry not complete, else Phase 10", () => {
    expect(current("2027-07-14")).toBe("phase-10");
    expect(current("2027-07-15")).toBe("phase-1");
    const everything = done(...timeline.flatMap((e) => e.counted));
    expect(current("2027-07-15", everything)).toBe("phase-10");
    // A passed certification phase is complete even with steps left.
    const allButAif = done(...timeline.filter((e) => e.key !== "exam-aif-c01").flatMap((e) => e.counted), "c1-3");
    expect(current("2027-07-15", allButAif)).toBe("phase-10");
  });
});

describe("Home's phase panel for each kind (23.9)", () => {
  it("a numbered phase: its label, tasks and the first three open ones", () => {
    const m = dashboardModel(c, done("l3-1"), TODAY, DEFAULT_TIME_ZONE);
    // l3-9 is retired (M24): Phase 3 counts 8 tasks.
    expect(m.now.phase).toMatchObject({ key: "phase-3", kind: "phase", label: `Phase 3 · ${c.phases[2].title}`, done: 1, total: 8 });
    expect(m.now.open.slice(0, 3).map((t) => t.id)).toEqual(["l3-2", "l3-3", "l3-4"]);
    expect(COUNT_NOUN.phase.many).toBe("tasks");
  });

  it("a certification phase: its steps in order", () => {
    const m = dashboardModel(c, done("c1-1"), "2027-02-15", DEFAULT_TIME_ZONE);
    expect(m.now.phase).toMatchObject({ key: "exam-aif-c01", kind: "cert", label: "Certification · AWS AI Practitioner (AIF-C01)", done: 1, total: 7 });
    expect(m.now.open.slice(0, 3).map((t) => [t.id, t.title])).toEqual([
      ["c1-4", STEP_TITLES[1]],
      ["c1-2", STEP_TITLES[2]],
      ["c1-5", STEP_TITLES[3]],
    ]);
    expect(COUNT_NOUN.cert.many).toBe("steps");
    expect(dashboardModel(c, done("c1-3"), "2027-02-15", DEFAULT_TIME_ZONE).now.phase.chip).toEqual({ label: "Passed", variant: "ok" });
  });

  it("a badge phase: its core badges, with course titles", () => {
    const m = dashboardModel(c, empty, "2027-02-24", DEFAULT_TIME_ZONE);
    expect(m.now.phase).toMatchObject({ key: "badges-claude", kind: "badges", label: "Badges · Claude Academy", done: 0, total: 7 });
    expect(m.now.open.slice(0, 3).map((t) => [t.id, t.title])).toEqual(["cr28", "cr17", "cr18"].map((id) => [id, COURSES[Number(id.slice(2)) - 1].title]));
    expect(COUNT_NOUN.badges.many).toBe("core badges");
    expect(ALL_DONE_LINE.badges).toBe("All core badges are done.");
  });

  it("skips certification phases while Certifications is off: a gap day picks the first entry not complete", () => {
    const OFF = { ...ALL, certs: false };
    // 2027-02-15 falls in AIF-C01's phase (M33 dates), which isn't shown: no entry holds the day.
    expect(dashboardModel(c, empty, "2027-02-15", DEFAULT_TIME_ZONE, undefined, OFF).now.phase.key).toBe("phase-1");
    expect(defaultOpenPhases(c, empty, "2027-02-15", OFF)).toEqual(["phase-1"]);
    const phases1to6 = done(...c.phases.filter((p) => p.n <= 6).flatMap((p) => visibleTaskIds(c, p)));
    // Phases 1 to 6 done: the next entry not complete is the Claude badges (all core badges open), not a certification.
    const next = dashboardModel(c, phases1to6, "2027-02-15", DEFAULT_TIME_ZONE, undefined, OFF).now.phase.key;
    expect(next).toBe("badges-claude");
    // With the Claude badges done too, Phase 7.
    const claude = (STAGES.find((s) => s.key === "badges-claude") as BadgeStage).core;
    expect(dashboardModel(c, done(...[...phases1to6.keys()], ...claude), "2027-02-15", DEFAULT_TIME_ZONE, undefined, OFF).now.phase.key).toBe("phase-7");
    expect(defaultOpenPhases(c, done(...[...phases1to6.keys()], ...claude), "2027-02-15", OFF)).toEqual(["phase-7"]);
  });
});

describe("the roadmap's span (roadmapSpan, the admin paper weeks)", () => {
  it("runs over the whole timeline, 24 Nov 2026 to 14 Jul 2027 (M33)", async () => {
    const { roadmapSpan } = await import("@/lib/content-tasks");
    expect(roadmapSpan()).toEqual({ firstDay: "2026-11-24", lastDay: "2027-07-14" });
  });
});
