// The weekly goal in the UI (M5b, design spec 10.10): the Settings card's check and copy
// (lib/weekly-goal-card.ts), and how Insights and Home show the goal (lib/insights-view.ts): the
// tile, the chart's scale, line, label, sub line, name, summary and table, and Home's line. Pure.
// All progress here is made up.
import { describe, expect, it } from "vitest";
import { addDays } from "@/lib/dates";
import { INSIGHT_KINDS, type KindCounts, type WeekCompletions } from "@/lib/insights";
import {
  GOAL_DASH,
  PLOT_HEIGHTS,
  TOTALS_ROOM,
  barLayout,
  chartKinds,
  glanceTiles,
  goalLabel,
  goalLineY,
  goalMetCell,
  goalSummary,
  homeWeekLine,
  homeWeekText,
  scaleMax,
  weekLabels,
  weeklyCaption,
  weeklyChartName,
  weeklySub,
  weeklySummary,
} from "@/lib/insights-view";
import { GOAL_COPY, WEEKLY_GOAL_ANCHOR, WEEKLY_GOAL_HREF, checkGoalText, goalChip, savedLine, turnOffFailedLine } from "@/lib/weekly-goal-card";
import { WEEKLY_GOAL_INVALID, goalProgress } from "@/lib/weekly-goal";

const zero = (): KindCounts => ({ roadmap: 0, resources: 0, reading: 0, scaler: 0, certs: 0, courses: 0, projects: 0, career: 0 });
const THIS_WEEK = "2026-11-23";
const MONDAYS = Array.from({ length: 12 }, (_, i) => addDays(THIS_WEEK, -7 * (11 - i)));
/** 12 weeks with these totals (all roadmap tasks), oldest first, compared with `goal`. */
const weeks = (totals: readonly number[], goal: number | null = null): WeekCompletions[] =>
  MONDAYS.map((weekStart, i) => {
    const total = totals[i] ?? 0;
    return { weekStart, total, byKind: { ...zero(), roadmap: total }, metGoal: goalProgress(total, goal).met };
  });
const KINDS = chartKinds(INSIGHT_KINDS);
const thisWeek = (done: number, goal: number | null, lastWeek = 7) => ({
  ...goalProgress(done, goal),
  weekStart: THIS_WEEK,
  done,
  lastWeek,
  currentStreak: 3,
  longestStreak: 6,
});

describe("the Settings card's check before sending (spec 10.10.2)", () => {
  it("sends whole numbers from 1 to 50 as numbers, trimmed, leading zeros dropped", () => {
    expect(checkGoalText("8")).toEqual({ ok: true, goal: 8 });
    expect(checkGoalText(" 12 ")).toEqual({ ok: true, goal: 12 });
    expect(checkGoalText("08")).toEqual({ ok: true, goal: 8 });
    expect(checkGoalText("1")).toEqual({ ok: true, goal: 1 });
    expect(checkGoalText("50")).toEqual({ ok: true, goal: 50 });
    expect(checkGoalText("0050")).toEqual({ ok: true, goal: 50 });
  });

  it("asks for a number when the field is empty", () => {
    for (const text of ["", "   ", "\t"]) expect(checkGoalText(text)).toEqual({ ok: false, message: "Enter a number from 1 to 50." });
  });

  it("asks for a whole number from 1 to 50 for anything else, with the server's words", () => {
    for (const text of ["0", "00", "51", "100", "8.5", "-3", "+3", "eight", "1e1", "8 8", "８", "99999999999999999999"]) {
      expect(checkGoalText(text)).toEqual({ ok: false, message: WEEKLY_GOAL_INVALID });
    }
    expect(GOAL_COPY.invalid).toBe("Enter a whole number from 1 to 50.");
  });

  it("words the results, the chip and the anchor", () => {
    expect(savedLine(8)).toBe("Saved. Your goal is 8 items a week.");
    expect(savedLine(1)).toBe("Saved. Your goal is 1 item a week.");
    expect(turnOffFailedLine(8)).toBe("Couldn't turn off your goal. It's still 8 items a week. Try again.");
    expect(turnOffFailedLine(1)).toBe("Couldn't turn off your goal. It's still 1 item a week. Try again.");
    expect(GOAL_COPY.turnedOff).toBe("Weekly goal turned off.");
    expect(GOAL_COPY.saveFailed).toBe("Couldn't save your goal. Check your connection and try again.");
    expect(goalChip(null)).toEqual({ label: "Off", variant: "neutral" });
    expect(goalChip(8)).toEqual({ label: "On", variant: "ok" });
    expect(WEEKLY_GOAL_ANCHOR).toBe("weekly-goal");
    expect(WEEKLY_GOAL_HREF).toBe("/settings#weekly-goal");
  });
});

describe("the This week tile (spec 10.10.3)", () => {
  it("under the goal: '5 of 8', a part-filled bar, '3 to go' and the hidden sentence", () => {
    const [w] = glanceTiles(thisWeek(5, 8));
    expect(w.value).toBe("5");
    expect(w.label).toBe("done this week · 7 last week");
    expect(w.goal).toEqual({ of: " of 8", percent: 62.5, met: false, text: "3 to go" });
    expect(w.sr).toBe("5 items done this week, out of your goal of 8: 3 to go. 7 last week.");
    expect(w.setGoalLink).toBeNull();
    expect(glanceTiles(thisWeek(1, 2))[0].goal?.text).toBe("1 to go");
    expect(glanceTiles(thisWeek(1, 2))[0].sr).toBe("1 item done this week, out of your goal of 2: 1 to go. 7 last week.");
    expect(glanceTiles(thisWeek(0, 8))[0].goal).toMatchObject({ percent: 0, text: "8 to go" });
  });

  it("at or over the goal: a full bar and 'Goal met'", () => {
    expect(glanceTiles(thisWeek(8, 8))[0].goal).toEqual({ of: " of 8", percent: 100, met: true, text: "Goal met" });
    const [over] = glanceTiles(thisWeek(9, 8));
    expect(over.goal).toEqual({ of: " of 8", percent: 100, met: true, text: "Goal met" });
    expect(over.sr).toBe("9 items done this week: your goal of 8 is met. 7 last week.");
  });

  it("without a goal: as before, plus the 'Set a weekly goal' link", () => {
    const [w] = glanceTiles(thisWeek(5, null));
    expect(w).toEqual({ value: "5", label: "done this week · 7 last week", sr: "5 items done this week, 7 last week", goal: null, setGoalLink: "Set a weekly goal" });
  });

  it("leaves the streak tiles alone", () => {
    expect(glanceTiles(thisWeek(5, 8)).slice(1)).toEqual(glanceTiles(thisWeek(5, null)).slice(1));
  });
});

describe("the goal line on Done per week (spec 10.10.4)", () => {
  it("scales to the largest week, the goal and 5, whichever is most", () => {
    expect(scaleMax(weeks([2, 3]), 8)).toBe(8);
    expect(scaleMax(weeks([2, 11]), 8)).toBe(11);
    expect(scaleMax(weeks([1, 2]), 3)).toBe(5);
    expect(scaleMax(weeks([1, 2]), null)).toBe(5);
    expect(scaleMax(weeks([2, 9]))).toBe(9);
  });

  it("puts the line where a bar that exactly met the goal ends, on a whole pixel", () => {
    for (const H of [PLOT_HEIGHTS.phone, PLOT_HEIGHTS.wide]) {
      const w = weeks([3, 8, 5, 11], 8);
      const y = goalLineY(w, 8, H);
      expect(Number.isInteger(y)).toBe(true);
      // Week 2 has exactly 8: its bar's top is the line (within the rounding).
      const bar = barLayout(w, KINDS, H, THIS_WEEK, 8)[1];
      expect(Math.abs(H - bar.height - y)).toBeLessThanOrEqual(0.5);
    }
    // A goal above every week tops the scale: the line sits at the totals' room.
    expect(goalLineY(weeks([1, 2]), 8, 200)).toBe(TOTALS_ROOM);
    expect(goalLineY(weeks([1, 2]), 50, 160)).toBe(TOTALS_ROOM);
    // 4 of a scale of 8 over 178 px: 89 px above the baseline.
    expect(goalLineY(weeks([8]), 4, 200)).toBe(111);
  });

  it("measures the bars against the goal", () => {
    const H = PLOT_HEIGHTS.wide;
    const without = barLayout(weeks([2]), KINDS, H, THIS_WEEK)[0];
    const withGoal = barLayout(weeks([2]), KINDS, H, THIS_WEEK, 10)[0];
    expect(without.height).toBeCloseTo((2 / 5) * (H - TOTALS_ROOM));
    expect(withGoal.height).toBeCloseTo((2 / 10) * (H - TOTALS_ROOM));
  });

  it("dashes repeat every column on both plots", () => {
    for (const dash of [GOAL_DASH.phone, GOAL_DASH.wide]) {
      const [on, off] = dash.split(" ").map(Number);
      expect(100 % (on + off)).toBe(0);
    }
    expect(GOAL_DASH).toEqual({ phone: "30 20", wide: "15 10" });
  });

  it("labels the line, and words the sub line, name and caption only with a goal", () => {
    expect(goalLabel(8)).toBe("Goal 8");
    expect(weeklySub(null)).toBe("Last 12 weeks. An item counts in the week you marked it done; if you untick it, it leaves the chart.");
    expect(weeklySub(8)).toBe(
      "Last 12 weeks. An item counts in the week you marked it done; if you untick it, it leaves the chart. The dashed line is your weekly goal; earlier weeks are compared with today's goal.",
    );
    expect(weeklyChartName(null)).toBe("Bar chart of items done per week, last 12 weeks");
    expect(weeklyChartName(8)).toBe("Bar chart of items done per week, last 12 weeks, with a dashed line at your weekly goal of 8");
    expect(weeklyCaption(null)).toBe("Items done per week, last 12 weeks, newest first");
    expect(weeklyCaption(8)).toBe("Items done per week, last 12 weeks, newest first, with your weekly goal of 8");
  });

  it("adds the goal to the summary, after this week and before the busiest week", () => {
    const totals = [5, 3, 0, 8, 6, 9, 4, 7, 6, 9, 7, 5];
    const w = weeks(totals, 8);
    expect(goalSummary(w, 8)).toBe("Your weekly goal is 8: you met it in 3 of these 12 weeks.");
    expect(goalSummary(weeks([8]), 8)).toBe("Your weekly goal is 8: you met it in 1 of these 12 weeks.");
    expect(goalSummary(weeks([1, 2]), 8)).toBe("Your weekly goal is 8: you haven't met it in these 12 weeks yet.");
    // This week counts as met once it reaches the goal.
    expect(goalSummary(weeks([...Array(11).fill(0), 8]), 8)).toBe("Your weekly goal is 8: you met it in 1 of these 12 weeks.");
    const keys = KINDS.filter((k) => k.key === "roadmap");
    expect(weeklySummary(w, keys, THIS_WEEK, 8)).toBe(
      "Over the last 12 weeks you marked 69 items done. This week so far: 5; last week: 7. Your weekly goal is 8: you met it in 3 of these 12 weeks. Busiest week: week of Mon 9 Nov, with 9.",
    );
    expect(weeklySummary(w, keys, THIS_WEEK)).not.toContain("goal");
  });

  it("fills the Goal met column with Yes, No and Not yet", () => {
    expect(goalMetCell({ metGoal: true, current: false })).toBe("Yes");
    expect(goalMetCell({ metGoal: true, current: true })).toBe("Yes");
    expect(goalMetCell({ metGoal: false, current: false })).toBe("No");
    expect(goalMetCell({ metGoal: false, current: true })).toBe("Not yet");
    expect(goalMetCell({ metGoal: null, current: true })).toBeNull();
  });
});

describe("week labels below 375 px with a goal (spec 10.10.4, v0.11.1)", () => {
  /** 12 Mondays starting on `first`. */
  const mondays = (first: string) => Array.from({ length: 12 }, (_, i) => addDays(first, 7 * i));
  /** The days shown at that width, with their month when they carry one: "21 Sep", "19". */
  const narrow = (first: string) =>
    weekLabels(mondays(first))
      .filter((l) => l.narrowDay)
      .map((l) => (l.narrowMonth ? `${l.day} ${l.narrowMonth}` : l.day));

  it("shows every other week back from this week, plus each month's first Monday (the spec's example)", () => {
    const labels = weekLabels(mondays("2026-09-14"));
    expect(labels.map((l) => l.day)).toEqual(["14", "21", "28", "5", "12", "19", "26", "2", "9", "16", "23", "30"]);
    expect(narrow("2026-09-14")).toEqual(["21 Sep", "5 Oct", "19", "2 Nov", "16", "30"]);
    expect(labels.filter((l) => !l.narrowDay).map((l) => l.day)).toEqual(["14", "28", "12", "26", "9", "23"]);
    // The first column's hidden day hands its month to the second; wider, nothing changes.
    expect(labels.map((l) => l.month)).toEqual(["Sep", null, null, "Oct", null, null, null, "Nov", null, null, null, null]);
    expect(labels.map((l) => l.narrowMonth)).toEqual([null, "Sep", null, "Oct", null, null, null, "Nov", null, null, null, null]);
    // This week's column always shows.
    expect(labels.at(-1)?.narrowDay).toBe(true);
  });

  it("shows a month's first Monday even on a column skipped by turn", () => {
    // 21 Sep to 7 Dec: index 2 is 5 Oct, so "28 5 12" with "Oct" under 5.
    const labels = weekLabels(mondays("2026-09-21"));
    expect(labels.slice(1, 4).map((l) => [l.day, l.narrowDay])).toEqual([
      ["28", true],
      ["5", true],
      ["12", true],
    ]);
    expect(labels[2].narrowMonth).toBe("Oct");
    expect(narrow("2026-09-21")).toEqual(["28 Sep", "5 Oct", "12", "26", "2 Nov", "9", "23", "7 Dec"]);
  });

  it("keeps a first column that is itself a month start, with its month", () => {
    // 7 Sep to 23 Nov: 7 is skipped by turn, but it's September's first Monday.
    const labels = weekLabels(mondays("2026-09-07"));
    expect(labels[0]).toEqual({ day: "7", month: "Sep", narrowDay: true, narrowMonth: "Sep" });
    expect(labels[1]).toMatchObject({ day: "14", narrowMonth: null });
  });

  it("moves nothing when the second column starts a month", () => {
    // 28 Sep to 14 Dec: the first column has no month (the existing rule), and is skipped by turn.
    const labels = weekLabels(mondays("2026-09-28"));
    expect(labels[0]).toEqual({ day: "28", month: null, narrowDay: false, narrowMonth: null });
    expect(labels[1]).toEqual({ day: "5", month: "Oct", narrowDay: true, narrowMonth: "Oct" });
    expect(labels.every((l) => l.narrowMonth === l.month)).toBe(true);
  });
});

describe("Home's line (spec 10.10.5)", () => {
  it("is unchanged without a goal", () => {
    expect(homeWeekText(5, null, 3)).toBe("This week: 5 done · 3-week streak");
    expect(homeWeekText(0, null, 0)).toBe("This week: 0 done · no streak yet");
    expect(homeWeekText(2, null, 1)).toBe("This week: 2 done · 1-week streak");
  });

  it("folds the goal in, and says when it's met", () => {
    expect(homeWeekText(5, 8, 3)).toBe("This week: 5 of 8 done · 3-week streak");
    expect(homeWeekText(8, 8, 3)).toBe("This week: 8 of 8 done · goal met · 3-week streak");
    expect(homeWeekText(9, 8, 3)).toBe("This week: 9 of 8 done · goal met · 3-week streak");
    expect(homeWeekText(0, 8, 0)).toBe("This week: 0 of 8 done · no streak yet");
    expect(homeWeekText(1, 8, 1)).toBe("This week: 1 of 8 done · 1-week streak");
  });

  it("marks the numbers for type-num", () => {
    expect(homeWeekLine(5, 8, 3).filter((p) => p.num).map((p) => p.text)).toEqual(["5", "8", "3"]);
    expect(homeWeekLine(0, null, 0).filter((p) => p.num).map((p) => p.text)).toEqual(["0"]);
  });
});
