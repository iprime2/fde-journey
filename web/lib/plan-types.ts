// Names and limits for the weekly plan (M12, docs/M12-DESIGN.md), shared by the database schema,
// the server code and the front end. Pure constants, safe to import anywhere, client components
// included. No "@/" imports: drizzle-kit reads this file through db/schema.ts.

/** Who added an entry: the person in the app, or a Claude session (M12b; nothing writes "claude" in M12a). */
export const PLAN_SOURCES = ["app", "claude"] as const;
export type PlanSource = (typeof PLAN_SOURCES)[number];

/** Field limits (M12-DESIGN 4). The database checks the same numbers. */
export const PLAN_LIMITS = {
  /** A task's text. */
  task: 120,
  /** An entry's note. */
  note: 300,
  /** An item id (`l1-3`, `xr2-1-4`): the longest the app makes is far shorter. */
  itemId: 64,
} as const;

/** Planned entries per week (M12-DESIGN 10, decision 2). */
export const PLAN_WEEK_MAX = 15;
/** Planning reaches at most this many weeks after the current one (M12-DESIGN 2). */
export const PLAN_WEEKS_AHEAD = 4;
/** The Claude export holds the current week and this many weeks before and after it (M12-DESIGN "Claude sessions"). */
export const PLAN_EXPORT_WEEKS = 4;

/** Days of the week as stored: 1 = Monday to 7 = Sunday (ISO). */
export const PLAN_DAYS = [1, 2, 3, 4, 5, 6, 7] as const;
export type PlanDay = (typeof PLAN_DAYS)[number];

/** The weeks a person can reach: the first Monday of 2000 to the last of 2100, as the database checks. */
export const PLAN_FIRST_WEEK = "2000-01-03";
export const PLAN_LAST_WEEK = "2100-12-27";
