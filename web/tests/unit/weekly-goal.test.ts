// The weekly goal's input rule and arithmetic (M5b, lib/weekly-goal.ts), and how the Insights view
// helpers carry it (lib/insights-view.ts). Pure; the action and the database are tested in
// settings.test.ts and migration-0006.test.ts. All progress here is made up.
import { describe, expect, it } from "vitest";
import { LABS } from "@/content/labs";
import { OWNER_SECTIONS } from "@/lib/access-types";
import { chartKinds, weekGlance, weeklyRows } from "@/lib/insights-view";
import { INSIGHT_KINDS, computeInsights } from "@/lib/insights";
import type { ProgressRecord } from "@/lib/progress";
import type { SectionSettings } from "@/lib/sections";
import { WEEKLY_GOAL_INVALID, WEEKLY_GOAL_MAX, WEEKLY_GOAL_MIN, goalProgress, parseWeeklyGoal, validGoalOrNull } from "@/lib/weekly-goal";
import { trackerContent } from "@/content/tracker-data";

describe("parseWeeklyGoal (server-side validation)", () => {
  it("accepts whole numbers from 1 to 50, and null to turn the goal off", () => {
    expect([WEEKLY_GOAL_MIN, WEEKLY_GOAL_MAX]).toEqual([1, 50]);
    for (const n of [1, 2, 8, 49, 50]) expect(parseWeeklyGoal(n)).toEqual({ ok: true, goal: n });
    expect(parseWeeklyGoal(null)).toEqual({ ok: true, goal: null });
    // 8.0 is the number 8.
    expect(parseWeeklyGoal(8.0)).toEqual({ ok: true, goal: 8 });
  });

  it("refuses numbers out of range", () => {
    for (const n of [0, -0, -1, 51, 100, 32767, 32768, Number.MAX_SAFE_INTEGER, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY]) {
      expect(parseWeeklyGoal(n)).toEqual({ ok: false, message: WEEKLY_GOAL_INVALID });
    }
  });

  it("refuses fractions", () => {
    for (const n of [1.5, 0.5, 49.999, 50.0001]) expect(parseWeeklyGoal(n)).toEqual({ ok: false, message: WEEKLY_GOAL_INVALID });
  });

  it("refuses anything that isn't a number, numeric strings included", () => {
    for (const v of ["8", "", " 8 ", "eight", "1e1", Number.NaN, undefined, true, false, {}, [], [8], { goal: 8 }, BigInt(8)]) {
      expect(parseWeeklyGoal(v)).toEqual({ ok: false, message: WEEKLY_GOAL_INVALID });
    }
  });

  it("answers in plain English, with the words the design spec gives (10.10.9)", () => {
    expect(WEEKLY_GOAL_INVALID).toBe("Enter a whole number from 1 to 50.");
  });

  it("validGoalOrNull keeps a valid goal and drops anything else", () => {
    expect(validGoalOrNull(12)).toBe(12);
    for (const v of [null, undefined, 0, 51, 2.5, "12"]) expect(validGoalOrNull(v)).toBeNull();
  });
});

describe("goalProgress", () => {
  it("counts what's left, never below zero, and whether the goal is met", () => {
    expect(goalProgress(5, 8)).toEqual({ goal: 8, toGo: 3, met: false });
    expect(goalProgress(0, 8)).toEqual({ goal: 8, toGo: 8, met: false });
    expect(goalProgress(8, 8)).toEqual({ goal: 8, toGo: 0, met: true });
    expect(goalProgress(11, 8)).toEqual({ goal: 8, toGo: 0, met: true });
  });

  it("is all null without a goal", () => {
    expect(goalProgress(5, null)).toEqual({ goal: null, toGo: null, met: null });
  });
});

describe("the Insights view helpers carry the goal", () => {
  const NOW = Date.parse("2026-11-26T04:30:00Z"); // Thu 26 Nov, 10:00 IST; this week starts Mon 23 Nov
  const rec = (doneAt: string | null, done = true): ProgressRecord => ({ done, note: "", link: "", doneAt, updatedAt: doneAt, starredAt: null, startedAt: null });
  const progress = new Map<string, ProgressRecord>([
    ["l1-1", rec("2026-11-24T05:00:00Z")],
    ["pp1", rec("2026-11-25T05:00:00Z")],
    ["l1-2", rec("2026-11-17T05:00:00Z")],
    ["l1-3", rec("2026-11-25T05:00:00Z", false)], // unticked: never counts
  ]);
  const OWNER: SectionSettings = { sections: OWNER_SECTIONS, scalerUnlocked: true };

  it("Home's weekGlance takes the goal from the settings getMySettings() gives, as the Insights page does", () => {
    expect(weekGlance(progress, { ...OWNER, weeklyGoal: 3 }, NOW)).toMatchObject({ done: 2, goal: 3, toGo: 1, met: false });
    expect(weekGlance(progress, { ...OWNER, weeklyGoal: 2 }, NOW)).toMatchObject({ done: 2, goal: 2, toGo: 0, met: true });
    expect(weekGlance(progress, { ...OWNER, weeklyGoal: null }, NOW)).toMatchObject({ done: 2, goal: null, toGo: null, met: null });
    expect(weekGlance(progress, OWNER, NOW)).toMatchObject({ goal: null, met: null });
    const rows = [...progress].map(([itemId, r]) => ({ itemId, done: r.done, doneAt: r.doneAt }));
    const page = computeInsights({ nowMs: NOW, progress: rows, events: [], settings: OWNER, content: trackerContent, courses: [], labs: LABS, weeklyGoal: 3 });
    expect(weekGlance(progress, { ...OWNER, weeklyGoal: 3 }, NOW)).toEqual(page.thisWeek);
  });

  it("the weekly table rows carry each week's 'Goal met'", () => {
    const rows = [...progress].map(([itemId, r]) => ({ itemId, done: r.done, doneAt: r.doneAt }));
    const i = computeInsights({ nowMs: NOW, progress: rows, events: [], settings: OWNER, content: trackerContent, courses: [], labs: LABS, weeklyGoal: 2 });
    const table = weeklyRows(i.weekly, chartKinds(INSIGHT_KINDS), i.thisWeek.weekStart);
    expect(table.slice(0, 3).map((r) => [r.weekStart, r.total, r.metGoal])).toEqual([
      ["2026-11-23", 2, true],
      ["2026-11-16", 1, false],
      ["2026-11-09", 0, false],
    ]);
    const none = computeInsights({ nowMs: NOW, progress: rows, events: [], settings: OWNER, content: trackerContent, courses: [], labs: LABS });
    expect(weeklyRows(none.weekly, chartKinds(INSIGHT_KINDS), none.thisWeek.weekStart).every((r) => r.metGoal === null)).toBe(true);
  });
});
