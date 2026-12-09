// Names and limits for job applications (M8a, docs/M8-DESIGN.md), shared by the database schema,
// the server code and the front end. Pure constants, safe to import anywhere, client components
// included. No "@/" imports: drizzle-kit reads this file through db/schema.ts.

/**
 * Where an application stands, in order: the open stages, then the closed ones. Any stage can move
 * to any other (people skip and go back); the order is only for sorting and counts.
 */
export const JOB_STAGES = ["interested", "applied", "screening", "interviewing", "offer", "accepted", "rejected", "withdrawn", "no_reply"] as const;
export type JobStage = (typeof JOB_STAGES)[number];

/** Stages of an application still in progress. */
export const JOB_OPEN_STAGES = ["interested", "applied", "screening", "interviewing", "offer"] as const satisfies readonly JobStage[];
export type JobOpenStage = (typeof JOB_OPEN_STAGES)[number];

/** Stages of a finished application ("Closed (N)" on the list). */
export const JOB_CLOSED_STAGES = ["accepted", "rejected", "withdrawn", "no_reply"] as const satisfies readonly JobStage[];
export type JobClosedStage = (typeof JOB_CLOSED_STAGES)[number];

/** Where the role was found. Optional. */
export const JOB_SOURCES = ["company_site", "job_board", "linkedin", "referral", "recruiter", "other"] as const;
export type JobSource = (typeof JOB_SOURCES)[number];

/** Field limits (M8-DESIGN "An application"). The database checks the same numbers. */
export const JOB_LIMITS = {
  company: 120,
  role: 120,
  /** Links, as for content and saved progress links. */
  url: 2000,
  contact: 200,
  nextStep: 200,
  notes: 4000,
} as const;

/** Applications a person may keep (M8-DESIGN "Limits"). */
export const JOBS_MAX = 300;

/** The dates a person can enter (applied on, next step due): years 2000 to 2100, as the database checks. */
export const JOB_DATE_MIN = "2000-01-01";
export const JOB_DATE_MAX = "2100-12-31";
