// The weekly goal (M5b, docs/M5-DESIGN.md "M5b: weekly goal"): an optional number of items to mark
// done per IST week, 1 to 50, null when off. Pure, safe to import anywhere (client components too).
//
// The database enforces the same range (check user_settings_weekly_goal, migration 0006); this is
// the server-side check that answers a person in plain English first.

export const WEEKLY_GOAL_MIN = 1;
export const WEEKLY_GOAL_MAX = 50;

/** The goal as stored: a whole number from WEEKLY_GOAL_MIN to WEEKLY_GOAL_MAX, or null for no goal. */
export type WeeklyGoal = number | null;

/**
 * The server's answer to any value it refuses (design spec 10.10.9: "invalid (client and server)").
 * The form's own "empty" message is the front end's; the server never sees an empty field.
 */
export const WEEKLY_GOAL_INVALID = `Enter a whole number from ${WEEKLY_GOAL_MIN} to ${WEEKLY_GOAL_MAX}.`;

export type WeeklyGoalParse = { ok: true; goal: WeeklyGoal } | { ok: false; message: string };

/**
 * Checks an untrusted value: a whole number from 1 to 50, or null to turn the goal off. Anything
 * else is refused: strings (even "8": the form sends a number), undefined, booleans, objects, NaN,
 * Infinity, fractions and numbers out of range (-0 included).
 */
export function parseWeeklyGoal(value: unknown): WeeklyGoalParse {
  if (value === null) return { ok: true, goal: null };
  if (typeof value !== "number" || !Number.isInteger(value) || value < WEEKLY_GOAL_MIN || value > WEEKLY_GOAL_MAX) {
    return { ok: false, message: WEEKLY_GOAL_INVALID };
  }
  return { ok: true, goal: value };
}

/** A stored value read back, defensively: anything that isn't a valid goal counts as no goal. */
export const validGoalOrNull = (value: unknown): WeeklyGoal => {
  const parsed = parseWeeklyGoal(value);
  return parsed.ok ? parsed.goal : null;
};

export interface GoalProgress {
  /** The goal, or null when the person has none. */
  goal: WeeklyGoal;
  /** Items still to do to reach it: 0 once met; null without a goal. */
  toGo: number | null;
  /** `done` reached the goal; null without a goal. */
  met: boolean | null;
}

/** How `done` items compare with the goal. */
export function goalProgress(done: number, goal: WeeklyGoal): GoalProgress {
  if (goal === null) return { goal: null, toGo: null, met: null };
  return { goal, toGo: Math.max(0, goal - done), met: done >= goal };
}
