// The Settings card "Weekly goal" (M5b, design spec 10.10.2): the check the card runs before it
// sends anything, and every line of its copy. Pure, no browser or server code, so the card
// (components/settings/WeeklyGoalCard.tsx) and the unit tests share them. The server checks again
// with parseWeeklyGoal (lib/weekly-goal.ts) and has the last word.
import type { ChipState } from "./status";
import { WEEKLY_GOAL_INVALID, WEEKLY_GOAL_MAX, WEEKLY_GOAL_MIN, type WeeklyGoal } from "./weekly-goal";

/** The card's `id`, and the anchor Insights links to (`/settings#weekly-goal`). */
export const WEEKLY_GOAL_ANCHOR = "weekly-goal";
export const WEEKLY_GOAL_HREF = `/settings#${WEEKLY_GOAL_ANCHOR}`;

const itemsAWeek = (goal: number) => `${goal} ${goal === 1 ? "item" : "items"} a week`;

export const GOAL_COPY = {
  title: "Weekly goal",
  intro:
    "Pick how many items you want to mark done each week, Monday to Sunday. Every item you tick in a section you show counts. Missing the goal never breaks your streak.",
  label: "Items per week",
  hint: `A whole number from ${WEEKLY_GOAL_MIN} to ${WEEKLY_GOAL_MAX}.`,
  save: "Save goal",
  saving: "Saving…",
  turnOff: "Turn off goal",
  turningOff: "Turning off…",
  turnedOff: "Weekly goal turned off.",
  empty: `Enter a number from ${WEEKLY_GOAL_MIN} to ${WEEKLY_GOAL_MAX}.`,
  /** The same words as the server's (one message for every bad value, 10.10.10). */
  invalid: WEEKLY_GOAL_INVALID,
  saveFailed: "Couldn't save your goal. Check your connection and try again.",
} as const;

/** "Saved. Your goal is 8 items a week." ("1 item a week"). */
export const savedLine = (goal: number) => `Saved. Your goal is ${itemsAWeek(goal)}.`;

/** "Couldn't turn off your goal. It's still 8 items a week. Try again." */
export const turnOffFailedLine = (goal: number) => `Couldn't turn off your goal. It's still ${itemsAWeek(goal)}. Try again.`;

/** The head's chip: it follows the saved goal, not what's typed. */
export const goalChip = (saved: WeeklyGoal): ChipState => (saved === null ? { label: "Off", variant: "neutral" } : { label: "On", variant: "ok" });

export type GoalTextCheck = { ok: true; goal: number } | { ok: false; message: string };

/**
 * The card's check before sending (10.10.2, "Checks before sending"): spaces trimmed; empty is
 * "Enter a number…"; anything but digits, or a number outside 1 to 50, is "Enter a whole number…".
 * Leading zeros are fine ("08" is 8). Returns the number to send, never the text.
 */
export function checkGoalText(text: string): GoalTextCheck {
  const clean = text.trim();
  if (clean === "") return { ok: false, message: GOAL_COPY.empty };
  if (!/^\d+$/.test(clean)) return { ok: false, message: GOAL_COPY.invalid };
  const goal = Number(clean);
  if (!Number.isSafeInteger(goal) || goal < WEEKLY_GOAL_MIN || goal > WEEKLY_GOAL_MAX) return { ok: false, message: GOAL_COPY.invalid };
  return { ok: true, goal };
}
