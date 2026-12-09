// Names and limits for the learning log (M10, docs/M10-DESIGN.md), shared by the database schema,
// the server code and the front end. Pure constants, safe to import anywhere, client components
// included. No "@/" imports: drizzle-kit reads this file through db/schema.ts.

/** How a revision went (M10-DESIGN 3). This is what moves the schedule. */
export const LOG_RESULTS = ["good", "shaky", "missed"] as const;
export type LogResult = (typeof LOG_RESULTS)[number];

/** Who wrote a topic, revision or weak area: the person in the app, or a Claude session through POST /api/log. */
export const LOG_SOURCES = ["app", "claude"] as const;
export type LogSource = (typeof LOG_SOURCES)[number];

/**
 * Days before the next revision, by stage (M10-DESIGN 4): stage 0 → 3 days, 1 → 7, 2 → 21. A Good
 * at the last stage makes the topic Learned (no next revision).
 */
export const STAGE_INTERVALS = [3, 7, 21] as const;
export type LogStage = 0 | 1 | 2;
/** The last stage: a Good here makes the topic Learned. */
export const LAST_STAGE: LogStage = 2;

/** Field limits (M10-DESIGN 2, 3, 5 and 6). The database checks the same numbers. */
export const LOG_LIMITS = {
  /** A topic's name. */
  name: 120,
  /** A topic's notes. */
  notes: 2000,
  /** A revision's one-line note. */
  revisionNote: 1000,
  /** A weak area's text. */
  weakArea: 200,
  /** The current focus. */
  focus: 200,
  /** The highest "out of" number of a score. */
  outOf: 20,
  /** An item id (`l1-3`, `xr2-1-4`): the longest the app makes is far shorter. */
  itemId: 64,
  /** An endpoint operation's `ref`. */
  ref: 64,
} as const;

/** Topics a person may keep, learned ones included (M10-DESIGN 9). */
export const LOG_TOPICS_MAX = 500;
/** Revisions one topic may keep (M10-DESIGN 9). */
export const LOG_REVISIONS_MAX = 50;
/** Open weak areas a person may keep (M10-DESIGN 5). */
export const LOG_OPEN_WEAK_MAX = 50;

/** The dates a person can enter: years 2000 to 2100, as the database checks (as for Jobs). */
export const LOG_DATE_MIN = "2000-01-01";
export const LOG_DATE_MAX = "2100-12-31";

/** POST /api/log: at most this many operations per request, and this many bytes of body. */
export const LOG_API_MAX_OPERATIONS = 20;
export const LOG_API_MAX_BYTES = 16 * 1024;
/** Days an operation's `ref` is remembered (log_request rows older than this are deleted on the next write). */
export const LOG_REF_DAYS = 30;
