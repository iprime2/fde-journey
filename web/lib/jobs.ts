// Job applications (M8a, docs/M8-DESIGN.md): the pure rules. No database, no clock, no session: the
// stages and sources with their labels, the field checks, the messages the actions answer with,
// the shapes the pages get, and the list's order and counts. The database side is
// lib/jobs-db.ts; the page reads are lib/my-jobs.ts; the actions are app/actions/jobs.ts. Safe to
// import anywhere, client components included.
import { CONTENT_LINK_ERROR, cleanUrl, oneLine } from "./content-items";
import { addDays, daysBetween, weekStartOf } from "./dates";
import {
  JOB_CLOSED_STAGES,
  JOB_DATE_MAX,
  JOB_DATE_MIN,
  JOB_LIMITS,
  JOB_OPEN_STAGES,
  JOB_SOURCES,
  JOB_STAGES,
  JOBS_MAX,
  type JobClosedStage,
  type JobOpenStage,
  type JobSource,
  type JobStage,
} from "./jobs-types";

export { JOB_CLOSED_STAGES, JOB_DATE_MAX, JOB_DATE_MIN, JOB_LIMITS, JOB_OPEN_STAGES, JOB_SOURCES, JOB_STAGES, JOBS_MAX };
export type { JobClosedStage, JobOpenStage, JobSource, JobStage };

// =====================================================================================
// Stages and sources

/** Stage names as the page says them (M8-DESIGN 2). */
export const JOB_STAGE_LABELS: Record<JobStage, string> = {
  interested: "Interested",
  applied: "Applied",
  screening: "Screening",
  interviewing: "Interviewing",
  offer: "Offer",
  accepted: "Accepted",
  rejected: "Rejected",
  withdrawn: "Withdrawn",
  no_reply: "No reply",
};

/** "Where it came from" choices as the form says them (M8-DESIGN 2). */
export const JOB_SOURCE_LABELS: Record<JobSource, string> = {
  company_site: "Company site",
  job_board: "Job board",
  linkedin: "LinkedIn",
  referral: "Referral",
  recruiter: "Recruiter",
  other: "Other",
};

export const isJobStage = (value: unknown): value is JobStage => typeof value === "string" && (JOB_STAGES as readonly string[]).includes(value);
export const isJobSource = (value: unknown): value is JobSource => typeof value === "string" && (JOB_SOURCES as readonly string[]).includes(value);
export const isOpenStage = (stage: JobStage): stage is JobOpenStage => (JOB_OPEN_STAGES as readonly string[]).includes(stage);

/**
 * The stages that fill in "Applied on" (with today, in the person's time zone) when it is empty:
 * Applied and every later stage except Withdrawn, which can mean giving up before applying.
 */
export const APPLIED_ON_STAGES: ReadonlySet<JobStage> = new Set<JobStage>(["applied", "screening", "interviewing", "offer", "accepted", "rejected", "no_reply"]);
export const fillsAppliedOn = (stage: JobStage) => APPLIED_ON_STAGES.has(stage);

/** An application's id: a uuid, as Postgres writes it (any case). */
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const isJobId = (value: unknown): value is string => typeof value === "string" && UUID.test(value);

// =====================================================================================
// Messages the actions answer with. The front end shows them as returned; the design spec (11.15)
// may reword them here.

const count = (n: number) => n.toLocaleString("en-GB");

export const JOB_MESSAGES = {
  company: "Add the company.",
  companyLength: (n: number) => `Company names can be up to ${count(JOB_LIMITS.company)} characters. This has ${count(n)}.`,
  role: "Add the role.",
  roleLength: (n: number) => `Roles can be up to ${count(JOB_LIMITS.role)} characters. This has ${count(n)}.`,
  /** The link's messages come from cleanUrl (lib/content-items.ts), as on the other forms; these are the ones it gives. */
  url: CONTENT_LINK_ERROR,
  urlLength: "Links can be up to 2,000 characters.",
  urlCredentials: "Links can't include a user name or password.",
  source: "Choose where you found it, or leave it empty.",
  status: "Choose a stage.",
  date: `Use a real date between ${JOB_DATE_MIN.slice(0, 4)} and ${JOB_DATE_MAX.slice(0, 4)}.`,
  contactLength: (n: number) => `The contact can be up to ${count(JOB_LIMITS.contact)} characters. This has ${count(n)}.`,
  nextStepLength: (n: number) => `The next step can be up to ${count(JOB_LIMITS.nextStep)} characters. This has ${count(n)}.`,
  dueNeedsStep: "Add the next step, or clear its due date.",
  notesLength: (n: number) => `Notes can be up to ${count(JOB_LIMITS.notes)} characters. This has ${count(n)}.`,
  /** A field of the wrong type (only a crafted request sends one). */
  bad: "That can't be saved.",
  /** `not-found`: no such application, or another person's (the two look the same). */
  notFound: "That application isn't there any more. Reload the page.",
  /** `limit`: adding a 301st. */
  limit: `You have ${count(JOBS_MAX)} applications, the most you can keep. Delete one you no longer need, then add this one.`,
  /** `conflict`: the stale-tab guard (edits or a stage change saved since the form loaded). Nothing was written. Pairs with "Load the saved version". */
  conflict:
    "This application was changed in another tab or on another device after you opened it, so your edits weren't saved. Copy anything you need, then load the saved version.",
  /** `invalid`: the form's `loadedUpdatedAt` isn't a date and time (only a crafted or broken form sends one). */
  badLoadedAt: "This form's copy of the application is out of date. Reload the page.",
} as const;

// =====================================================================================
// Field checks

/** The form's fields, as `ActionError.field` names them. */
export type JobField = "company" | "role" | "url" | "source" | "status" | "appliedOn" | "contact" | "nextStep" | "nextStepDue" | "notes";

/**
 * What the add and edit forms send. Everything is checked on the server; types are only a guide.
 * Optional fields left out (or null, or "") are saved empty. Dates are "YYYY-MM-DD".
 */
export interface JobInput {
  company: string;
  role: string;
  url?: string | null;
  source?: JobSource | null;
  /** Adding only (default Interested). Edits ignore it: the stage changes through setJobStage. */
  status?: JobStage;
  appliedOn?: string | null;
  contact?: string | null;
  nextStep?: string | null;
  nextStepDue?: string | null;
  notes?: string | null;
}

/** A checked application, as it is stored. Empty text is "", an empty choice or date is null. */
export interface JobDraft {
  company: string;
  role: string;
  /** "" or a cleaned https link. */
  url: string;
  source: JobSource | null;
  status: JobStage;
  appliedOn: string | null;
  contact: string;
  nextStep: string;
  nextStepDue: string | null;
  notes: string;
}

export type JobCheck = { ok: true; job: JobDraft; removedParams: string[] } | { ok: false; field: JobField; message: string };

/** True for a real calendar date "YYYY-MM-DD" from 2000 to 2100. */
export function isJobDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.toISOString().slice(0, 10) === value && value >= JOB_DATE_MIN && value <= JOB_DATE_MAX;
}

/**
 * Notes as saved: plain text over several lines. Line breaks become "\n", control characters other
 * than line breaks and tabs are dropped, as are the direction overrides (as oneLine does), and the
 * ends are trimmed.
 */
export const cleanNotes = (value: string) =>
  value
    .replace(/\r\n?/g, "\n")
    .replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, "")
    .replace(/[‪-‮⁦-⁩]/g, "")
    .trim();

const fail = (field: JobField, message: string): JobCheck => ({ ok: false, field, message });
const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
/** An optional field: missing or null is "", a string is itself, anything else is null (refused). */
const optional = (v: unknown): string | null => (v === undefined || v === null ? "" : typeof v === "string" ? v : null);

/**
 * Checks and tidies an application (M8-DESIGN 2): company and role 1 to 120 characters; an
 * optional https link, cleaned (cleanUrl); an optional source from the list; a stage (Interested
 * when left out); optional dates as real "YYYY-MM-DD" days; contact and next step up to 200; a due
 * date only with a next step; notes up to 4,000. One-line fields are cleaned as content titles are
 * (oneLine); notes keep their line breaks (cleanNotes). Fields are checked in form order, and the
 * first problem is returned.
 */
export function validateJob(input: unknown): JobCheck {
  if (!isRecord(input)) return fail("company", JOB_MESSAGES.company);

  if (input.company !== undefined && input.company !== null && typeof input.company !== "string") return fail("company", JOB_MESSAGES.bad);
  const company = oneLine(typeof input.company === "string" ? input.company : "");
  if (company === "") return fail("company", JOB_MESSAGES.company);
  if (company.length > JOB_LIMITS.company) return fail("company", JOB_MESSAGES.companyLength(company.length));

  if (input.role !== undefined && input.role !== null && typeof input.role !== "string") return fail("role", JOB_MESSAGES.bad);
  const role = oneLine(typeof input.role === "string" ? input.role : "");
  if (role === "") return fail("role", JOB_MESSAGES.role);
  if (role.length > JOB_LIMITS.role) return fail("role", JOB_MESSAGES.roleLength(role.length));

  const urlRaw = optional(input.url);
  if (urlRaw === null) return fail("url", JOB_MESSAGES.bad);
  let url = "";
  let removedParams: string[] = [];
  if (urlRaw.trim() !== "") {
    const link = cleanUrl(urlRaw);
    if (!link.ok) return fail("url", link.message);
    url = link.url;
    removedParams = link.removed;
  }

  let source: JobSource | null = null;
  if (input.source !== undefined && input.source !== null && input.source !== "") {
    if (!isJobSource(input.source)) return fail("source", JOB_MESSAGES.source);
    source = input.source;
  }

  let status: JobStage = "interested";
  if (input.status !== undefined) {
    if (!isJobStage(input.status)) return fail("status", JOB_MESSAGES.status);
    status = input.status;
  }

  let appliedOn: string | null = null;
  if (input.appliedOn !== undefined && input.appliedOn !== null && input.appliedOn !== "") {
    if (!isJobDate(input.appliedOn)) return fail("appliedOn", JOB_MESSAGES.date);
    appliedOn = input.appliedOn;
  }

  const contactRaw = optional(input.contact);
  if (contactRaw === null) return fail("contact", JOB_MESSAGES.bad);
  const contact = oneLine(contactRaw);
  if (contact.length > JOB_LIMITS.contact) return fail("contact", JOB_MESSAGES.contactLength(contact.length));

  const nextStepRaw = optional(input.nextStep);
  if (nextStepRaw === null) return fail("nextStep", JOB_MESSAGES.bad);
  const nextStep = oneLine(nextStepRaw);
  if (nextStep.length > JOB_LIMITS.nextStep) return fail("nextStep", JOB_MESSAGES.nextStepLength(nextStep.length));

  let nextStepDue: string | null = null;
  if (input.nextStepDue !== undefined && input.nextStepDue !== null && input.nextStepDue !== "") {
    if (!isJobDate(input.nextStepDue)) return fail("nextStepDue", JOB_MESSAGES.date);
    if (nextStep === "") return fail("nextStepDue", JOB_MESSAGES.dueNeedsStep);
    nextStepDue = input.nextStepDue;
  }

  const notesRaw = optional(input.notes);
  if (notesRaw === null) return fail("notes", JOB_MESSAGES.bad);
  const notes = cleanNotes(notesRaw);
  if (notes.length > JOB_LIMITS.notes) return fail("notes", JOB_MESSAGES.notesLength(notes.length));

  return { ok: true, job: { company, role, url, source, status, appliedOn, contact, nextStep, nextStepDue, notes }, removedParams };
}

// =====================================================================================
// What the pages get. Dates ("appliedOn", "nextStepDue") are "YYYY-MM-DD" in the person's time
// zone; times ("createdAt", "updatedAt", "at") are ISO timestamps.

/** A row of the list on /jobs. No contact or notes: the edit page has them. */
export interface JobListItem {
  id: string;
  company: string;
  role: string;
  /** "" when there is no link. */
  url: string;
  source: JobSource | null;
  status: JobStage;
  appliedOn: string | null;
  /** "" when there is none. */
  nextStep: string;
  nextStepDue: string | null;
  createdAt: string;
  /** To the millisecond: send it back as `loadedUpdatedAt` when editing. */
  updatedAt: string;
}

/** One stage change: `from` is null for the row written when the application was added. */
export interface JobStageEvent {
  from: JobStage | null;
  to: JobStage;
  at: string;
}

/** One application with everything, for its page /jobs/{id}. */
export interface JobApplication extends JobListItem {
  contact: string;
  notes: string;
  /** Oldest first. */
  history: JobStageEvent[];
}

/** The /jobs page: the list in its order, and the numbers at the top. */
export interface JobsOverview {
  /** Today in the person's time zone, "YYYY-MM-DD". */
  today: string;
  /** This week, Monday to Sunday, in the person's time zone. */
  week: { start: string; end: string };
  /** Open applications: next step due soonest first, then those without a date (most recently changed first). */
  open: JobListItem[];
  /** Closed applications ("Closed (N)"), most recently changed first. */
  closed: JobListItem[];
  /** Open applications per open stage. */
  counts: Record<JobOpenStage, number>;
  /** Open applications whose next step is due this week (Monday to Sunday), overdue days of this week included. */
  dueThisWeek: number;
  /** Open applications whose next step was due before today (this week's or earlier). */
  overdue: number;
  /** Every application, open and closed. */
  total: number;
  /** The most a person may keep (JOBS_MAX). */
  max: number;
}

/** Newest change first; the id breaks ties so the order is stable. */
const byUpdatedDesc = (a: JobListItem, b: JobListItem) => (a.updatedAt === b.updatedAt ? (a.id < b.id ? -1 : 1) : a.updatedAt < b.updatedAt ? 1 : -1);

/**
 * The list's order and numbers (M8-DESIGN 3) for `today` ("YYYY-MM-DD" in the person's time zone):
 * open applications first, by next step due (soonest first, then those without a date), then
 * closed ones; counts by open stage; next steps due this week (Monday to Sunday) and overdue.
 */
export function jobsOverview(items: readonly JobListItem[], today: string): JobsOverview {
  const start = weekStartOf(today);
  const end = addDays(start, 6);
  const open = items.filter((j) => isOpenStage(j.status));
  const closed = items.filter((j) => !isOpenStage(j.status)).sort(byUpdatedDesc);
  open.sort((a, b) => {
    if (a.nextStepDue !== b.nextStepDue) {
      if (a.nextStepDue === null) return 1;
      if (b.nextStepDue === null) return -1;
      return a.nextStepDue < b.nextStepDue ? -1 : 1;
    }
    return byUpdatedDesc(a, b);
  });
  const counts = Object.fromEntries(JOB_OPEN_STAGES.map((s) => [s, 0])) as Record<JobOpenStage, number>;
  for (const j of open) counts[j.status as JobOpenStage] += 1;
  const due = open.filter((j) => j.nextStepDue !== null && j.nextStep !== "");
  return {
    today,
    week: { start, end },
    open,
    closed,
    counts,
    dueThisWeek: due.filter((j) => j.nextStepDue! >= start && j.nextStepDue! <= end).length,
    overdue: due.filter((j) => j.nextStepDue! < today).length,
    total: items.length,
    max: JOBS_MAX,
  };
}

/**
 * Where a next step's due date stands against today (both "YYYY-MM-DD" in the person's zone), for
 * "Due today" and "Overdue by 2 days" (the words are the design spec's). `days` is how many days
 * away it is: negative when overdue.
 */
export function dueState(today: string, due: string): { state: "overdue" | "today" | "upcoming"; days: number } {
  const days = daysBetween(today, due);
  return { state: days < 0 ? "overdue" : days === 0 ? "today" : "upcoming", days };
}

// =====================================================================================
// Exports (no ids)

/** An application in Download my data: everything the person wrote, and its stage history. No ids. */
export interface JobExport {
  company: string;
  role: string;
  url: string;
  source: JobSource | null;
  status: JobStage;
  appliedOn: string | null;
  contact: string;
  nextStep: string;
  nextStepDue: string | null;
  notes: string;
  createdAt: string;
  updatedAt: string;
  /** Oldest first. */
  history: JobStageEvent[];
}

/**
 * An application in the Claude export (/api/export): the same without the Contact line, which may
 * name someone else and isn't needed to help with what's next (as little third-party data as
 * possible, M8-DESIGN "Rules").
 */
export type ClaudeJobExport = Omit<JobExport, "contact">;
