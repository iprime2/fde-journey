// What the Jobs screens say and show (M8a, design spec 11.15): the /jobs list, the add form, the
// stage selects and the application's own page. Pure functions, safe to import anywhere, client
// components included. The rules themselves (limits, the messages the server answers with, the
// list's order and counts) live in lib/jobs.ts; this file words and arranges them with the exact
// copy of spec 11.15.12.
import { cleanUrl, oneLine } from "./content-items";
import { problemsLine, removedSentence } from "./content-view";
import { dateIn, formatDate, formatWeekdayDate } from "./dates";
import {
  JOB_CLOSED_STAGES,
  JOB_LIMITS,
  JOB_MESSAGES,
  JOB_OPEN_STAGES,
  JOB_STAGE_LABELS,
  JOBS_MAX,
  type JobApplication,
  type JobInput,
  type JobListItem,
  type JobSource,
  type JobStage,
  type JobStageEvent,
  cleanNotes,
  dueState,
  isJobDate,
  isJobSource,
  isJobStage,
  isOpenStage,
} from "./jobs";
import type { TimeZone } from "./time-zone";

const n = (count: number) => count.toLocaleString("en-GB");

// =====================================================================================
// Copy (11.15.12)

export const JOBS_COPY = {
  title: "Jobs",
  description: "The roles you're applying for: where each one stands and what to do next. Admins never see these.",
  add: "Add application",
  formTitle: "New application",
  save: "Save application",
  saving: "Saving…",
  cancel: "Cancel",
  companyHint: `Up to ${n(JOB_LIMITS.company)} characters.`,
  roleHint: `Up to ${n(JOB_LIMITS.role)} characters.`,
  linkHint: "Starts with https://. Tracking parts such as utm_source are removed when you save.",
  addStageHint: "Applied or later fills in today as the date you applied.",
  addFailed: "Couldn't save the application. Check your connection and try again.",
  limitLine: `You have ${n(JOBS_MAX)} applications, the most you can keep. Delete one you no longer need to add another.`,
  addDetails: "Add details",
  searchPlaceholder: "Search jobs…",
  allStages: "All stages",
  stageFilterLabel: "Stage",
  openTitle: "Open",
  openSub: "Soonest next step first.",
  openEmpty: "No open applications. Closed ones are below.",
  closedSub: "Accepted, rejected, withdrawn or no reply.",
  empty: "No applications yet. Add a role you're applying for, then keep its stage and next step up to date here.",
  noMatch: "Nothing matches this search or filter.",
  clear: "Clear search and filter",
  next: "Next:",
  noNextStep: "No next step yet",
  rowDeleted: "This application was deleted in another tab or on another device.",
  tryAgain: "Try again",
  // The application's page (11.15.6)
  pageTitle: "Job application",
  back: "Jobs",
  added: "Added",
  lastChanged: "Last changed",
  stageCard: "Stage",
  stageLabel: "Stage",
  stageHint: "Saves as soon as you choose. The first move to Applied or later fills in the date you applied.",
  saved: "Saved.",
  nextStepCard: "Next step",
  detailsCard: "Details",
  historyCard: "Stage history",
  historySub: "Oldest first. Each change of stage, with its date.",
  deleteCard: "Delete application",
  saveChanges: "Save changes",
  saveFailed: "Couldn't save your changes. Check your connection and try again.",
  deletedForm: "This application was deleted, so your changes weren't saved.",
  goToJobs: "Go to Jobs",
  conflict: JOB_MESSAGES.conflict,
  loadSaved: "Load the saved version",
  loading: "Loading…",
  reloaded: "Loaded the saved version. Your edits were discarded.",
  deleteText: "Deletes this application, its notes and its stage history for good. It can't be undone.",
  deleteButton: "Delete application",
  deleteBody: "This deletes the application, its notes and its stage history for good. It can't be undone.",
  deleteConfirm: "Delete",
  deleting: "Deleting…",
  deleteFailed: "Couldn't delete the application. Nothing was deleted. Try again.",
  alreadyDeleted: "That application was already deleted.",
  notSet: "Not set",
} as const;

/** The edit page's field labels and hints (11.15.6). */
export const JOB_FIELD_COPY = {
  nextStep: { label: "Next step", hint: `The next thing to do, such as “Send take-home” or “Prep system design round”. Up to ${n(JOB_LIMITS.nextStep)} characters.` },
  nextStepDue: { label: "Next step due", hint: "Needs a next step." },
  company: { label: "Company", hint: JOBS_COPY.companyHint },
  role: { label: "Role", hint: JOBS_COPY.roleHint },
  url: { label: "Link to the posting", hint: JOBS_COPY.linkHint },
  source: { label: "Where you found it", hint: "" },
  appliedOn: { label: "Applied on", hint: "Filled in with today the first time the stage moves to Applied or later. Change it if you applied on another day." },
  contact: { label: "Contact", hint: "A name or a profile link. Don't keep phone numbers or email addresses here." },
  notes: {
    label: "Notes",
    hint: `Anything worth keeping, such as what they asked or what to prepare. Up to ${n(JOB_LIMITS.notes)} characters. Don't keep phone numbers or email addresses here.`,
  },
} as const;

/** The stage options in their two groups (11.15.5): the groups tell which choices close a row. */
export const STAGE_GROUPS: readonly { label: "Open" | "Closed"; stages: readonly JobStage[] }[] = [
  { label: "Open", stages: JOB_OPEN_STAGES },
  { label: "Closed", stages: JOB_CLOSED_STAGES },
];

// =====================================================================================
// Words built from an application

/** "AI Engineer at Example Corp": an application's name in sentences and accessible names. */
export const jobName = (j: Pick<JobListItem, "role" | "company">) => `${j.role} at ${j.company}`;

/** The menu's count (11.15.2): the number of open applications, or null (no count) at 0 or when unknown. */
export const jobsNavCount = (open: number | null | undefined): number | null =>
  typeof open === "number" && Number.isFinite(open) && open > 0 ? open : null;

/** The posting's host as a row shows it ("jobs.example.com", without "www."), or "" when there's no usable link. */
export function postingHost(url: string): string {
  if (!url) return "";
  try {
    const u = new URL(url);
    return u.protocol === "https:" ? u.hostname.replace(/^www\./, "") : "";
  } catch {
    return "";
  }
}

/** A date for the person: "4 Dec 2026", in their time zone (M5c). */
export const jobDate = (iso: string, zone: TimeZone) => formatDate(dateIn(Date.parse(iso), zone));

export type DueTone = "danger" | "strong" | "muted";

/**
 * The due line under a next step (11.15.4), against `today` (both "YYYY-MM-DD" in the person's
 * zone): "Overdue by 2 days" (danger), "Due today", "Due tomorrow" (ink, weight 500), "Due Fri 18
 * Dec", or with another year "Due Mon 4 Jan 2027" (muted).
 */
export function dueLine(today: string, due: string): { text: string; tone: DueTone } {
  const { state, days } = dueState(today, due);
  if (state === "overdue") return { text: `Overdue by ${-days} ${days === -1 ? "day" : "days"}`, tone: "danger" };
  if (state === "today") return { text: "Due today", tone: "strong" };
  if (days === 1) return { text: "Due tomorrow", tone: "strong" };
  const sameYear = due.slice(0, 4) === today.slice(0, 4);
  return { text: `Due ${formatWeekdayDate(due)}${sameYear ? "" : ` ${due.slice(0, 4)}`}`, tone: "muted" };
}

/**
 * The summary's due line (11.15.3): "3 next steps due this week", "1 next step due this week" or
 * "Nothing due this week.", then " · 2 overdue" when any open next step is past its date. With
 * nothing due this week but something overdue: "Nothing due this week · 2 overdue" (the full stop
 * goes, so the line reads as one).
 */
export function dueSummary(dueThisWeek: number, overdue: number): string {
  const extra = overdue > 0 ? ` · ${n(overdue)} overdue` : "";
  if (dueThisWeek === 0) return extra ? `Nothing due this week${extra}` : "Nothing due this week.";
  return `${n(dueThisWeek)} next ${dueThisWeek === 1 ? "step" : "steps"} due this week${extra}`;
}

/** The live region after a search or filter change: "4 applications shown" ("1 application shown"). */
export const shownLine = (count: number) => `${n(count)} ${count === 1 ? "application" : "applications"} shown`;

/** The Open card's count, as a screen reader hears it: "11 applications" ("1 application"). */
export const applicationsWord = (count: number) => `${n(count)} ${count === 1 ? "application" : "applications"}`;

/** The fold's title: "Closed (4)". */
export const closedTitle = (count: number) => `Closed (${n(count)})`;

/** Announced after a stage save on /jobs: "Stage saved: Screening, AI Engineer at Example Corp." */
export const stageSavedText = (stage: JobStage, name: string) => `Stage saved: ${JOB_STAGE_LABELS[stage]}, ${name}.`;

/** A failed stage save: "Couldn't save the stage. It's still Applied." */
export const stageFailedText = (saved: JobStage) => `Couldn't save the stage. It's still ${JOB_STAGE_LABELS[saved]}.`;

/** A row held in place after its stage moved it to the other list (11.15.5). */
export const movesLine = (to: "open" | "closed") => `Moves to ${to === "open" ? "Open" : "Closed"} the next time you open Jobs.`;

/** The edit page's stage line when the server filled in the date applied: "Saved. The date you applied is set to 9 Dec 2026." */
export const appliedSetText = (appliedOn: string) => `Saved. The date you applied is set to ${formatDate(appliedOn)}.`;

/** The add form's result: "Added AI Engineer at Example Corp." plus the removed tracking parts, if any. */
export const addedText = (name: string, removed: readonly string[] = []) => [`Added ${name}.`, removedSentence(removed)].filter(Boolean).join(" ");

/** The edit form's result: "Saved." plus the removed tracking parts, if any. */
export const savedText = (removed: readonly string[] = []) => [JOBS_COPY.saved, removedSentence(removed)].filter(Boolean).join(" ");

/** The banner on /jobs after a delete: "Deleted AI Engineer at Example Corp." */
export const deletedText = (name: string) => `Deleted ${name}.`;

/** The Delete dialog's title: "Delete AI Engineer at Example Corp?" */
export const deleteTitle = (name: string) => `Delete ${name}?`;

/** "Fix the 2 problems above, then save again." ("1 problem"). */
export const fixProblemsLine = (count: number) => problemsLine(count, "save");

/** The Notes counter: "212 of 4,000 characters" (counted as saved: line breaks kept, ends trimmed). */
export const notesCount = (text: string) => `${n(cleanNotes(text).length)} of ${n(JOB_LIMITS.notes)} characters`;

/** The Stage history rows (11.15.6): each change's stage and its date in the person's zone. */
export const historyRows = (history: readonly JobStageEvent[], zone: TimeZone) =>
  history.map((e) => ({ stage: JOB_STAGE_LABELS[e.to], date: jobDate(e.at, zone) }));

// =====================================================================================
// Search and the stage filter (?q=, ?stage=)

export interface JobsFilter {
  q: string;
  stage: JobStage | "all";
}

export const EMPTY_JOBS_FILTER: JobsFilter = { q: "", stage: "all" };

const first = (v: string | string[] | null | undefined) => (Array.isArray(v) ? v[0] : v);
export const parseStageFilter = (raw: string | null | undefined): JobStage | "all" => (isJobStage(raw) ? raw : "all");

/** From the page's `searchParams` object. */
export const jobsFilterFromRecord = (sp: Record<string, string | string[] | undefined>): JobsFilter => ({
  q: first(sp.q) ?? "",
  stage: parseStageFilter(first(sp.stage)),
});

/** From `URLSearchParams` (or Next.js's read-only version). */
export const jobsFilterFromParams = (params: { get(name: string): string | null }): JobsFilter => ({
  q: params.get("q") ?? "",
  stage: parseStageFilter(params.get("stage")),
});

export const jobsFilterKey = (f: JobsFilter) => JSON.stringify([f.q, f.stage]);
export const isJobsFilterActive = (f: JobsFilter) => f.q.trim() !== "" || f.stage !== "all";

/** The query string for `f`, keeping any other parameters in `currentSearch`. "" when empty. */
export function jobsFilterSearch(f: JobsFilter, currentSearch: string): string {
  const params = new URLSearchParams(currentSearch);
  if (f.q) params.set("q", f.q);
  else params.delete("q");
  if (f.stage !== "all") params.set("stage", f.stage);
  else params.delete("stage");
  const out = params.toString();
  return out ? `?${out}` : "";
}

/** Search matches company, role and next step only (the scope), case-insensitive. */
export function matchesSearch(j: Pick<JobListItem, "company" | "role" | "nextStep">, q: string): boolean {
  const needle = q.trim().toLowerCase();
  if (!needle) return true;
  return [j.company, j.role, j.nextStep].some((text) => text.toLowerCase().includes(needle));
}

/** Whether a row shows: it matches the search, and the stage filter unless its place is held (11.15.5). */
export const jobShown = (j: Pick<JobListItem, "company" | "role" | "nextStep" | "status">, f: JobsFilter, held = false) =>
  matchesSearch(j, f.q) && (held || f.stage === "all" || j.status === f.stage);

// =====================================================================================
// Held placement (11.15.5): a row whose stage changed stays where it was for the rest of the visit.

export type JobList = "open" | "closed";
export interface HeldPlace {
  list: JobList;
  index: number;
}

export const listOf = (stage: JobStage): JobList => (isOpenStage(stage) ? "open" : "closed");

/**
 * The lists as shown: the server's order (lib/jobs.ts jobsOverview), except that every held row
 * keeps the list and position it had when its stage first changed this visit. Held rows that are
 * gone (deleted) are left out.
 */
export function placeRows<T extends { id: string }>(server: { open: readonly T[]; closed: readonly T[] }, held: ReadonlyMap<string, HeldPlace>): { open: T[]; closed: T[] } {
  if (held.size === 0) return { open: [...server.open], closed: [...server.closed] };
  const byId = new Map<string, T>([...server.open, ...server.closed].map((j) => [j.id, j]));
  const place = (list: JobList): T[] => {
    const out = (list === "open" ? server.open : server.closed).filter((j) => !held.has(j.id));
    const insert = [...held.entries()].filter(([id, h]) => h.list === list && byId.has(id)).sort((a, b) => a[1].index - b[1].index);
    for (const [id, h] of insert) out.splice(Math.min(h.index, out.length), 0, byId.get(id)!);
    return out;
  };
  return { open: place("open"), closed: place("closed") };
}

/** Where focus goes when a row's application is gone (11.15.5): the next row, else the previous one, else null. */
export function focusAfterRemoval(ids: readonly string[], goneId: string): string | null {
  const at = ids.indexOf(goneId);
  if (at < 0) return null;
  return ids[at + 1] ?? ids[at - 1] ?? null;
}

// =====================================================================================
// The forms

export type AddField = "company" | "role" | "url" | "status";
export type EditField = "nextStep" | "nextStepDue" | "company" | "role" | "url" | "source" | "appliedOn" | "contact" | "notes";
export type JobFormField = AddField | EditField;

/** Form order on each page: focus goes to the first field with a problem. */
export const ADD_FIELDS: readonly AddField[] = ["company", "role", "url", "status"];
export const EDIT_FIELDS: readonly EditField[] = ["nextStep", "nextStepDue", "company", "role", "url", "source", "appliedOn", "contact", "notes"];

export interface AddValues {
  company: string;
  role: string;
  url: string;
  status: JobStage;
}

export const EMPTY_ADD: AddValues = { company: "", role: "", url: "", status: "interested" };

export interface EditValues {
  nextStep: string;
  nextStepDue: string;
  company: string;
  role: string;
  url: string;
  source: JobSource | "";
  appliedOn: string;
  contact: string;
  notes: string;
}

/** The form's values for a saved application (empty text and dates are ""). */
export const toEditValues = (j: JobApplication): EditValues => ({
  nextStep: j.nextStep,
  nextStepDue: j.nextStepDue ?? "",
  company: j.company,
  role: j.role,
  url: j.url,
  source: j.source ?? "",
  appliedOn: j.appliedOn ?? "",
  contact: j.contact,
  notes: j.notes,
});

export const sameEditValues = (a: EditValues, b: EditValues) => EDIT_FIELDS.every((f) => a[f] === b[f]);

/** What updateJob receives: every field (one left out is saved empty). */
export const editInput = (v: EditValues): JobInput => ({
  company: v.company,
  role: v.role,
  url: v.url,
  source: isJobSource(v.source) ? v.source : null,
  appliedOn: v.appliedOn || null,
  contact: v.contact,
  nextStep: v.nextStep,
  nextStepDue: v.nextStepDue || null,
  notes: v.notes,
});

/** What createJob receives from the short form. */
export const addInput = (v: AddValues): JobInput => ({ company: v.company, role: v.role, url: v.url, status: v.status });

type AnyValues = Partial<AddValues & EditValues>;

/**
 * One field's problem in the server's words (lib/jobs.ts JOB_MESSAGES and cleanUrl), or null.
 * `required`: also report empty required fields and "a due date needs a next step" (on save; on blur
 * only format and length rules apply, and only when the field isn't empty).
 */
export function jobFieldProblem(field: JobFormField, v: AnyValues, { required }: { required: boolean }): string | null {
  switch (field) {
    case "company": {
      const len = oneLine(v.company ?? "").length;
      if (len === 0) return required ? JOB_MESSAGES.company : null;
      return len > JOB_LIMITS.company ? JOB_MESSAGES.companyLength(len) : null;
    }
    case "role": {
      const len = oneLine(v.role ?? "").length;
      if (len === 0) return required ? JOB_MESSAGES.role : null;
      return len > JOB_LIMITS.role ? JOB_MESSAGES.roleLength(len) : null;
    }
    case "url": {
      const url = v.url ?? "";
      if (url.trim() === "") return null;
      const clean = cleanUrl(url);
      return clean.ok ? null : clean.message;
    }
    case "status":
      return v.status === undefined || isJobStage(v.status) ? null : JOB_MESSAGES.status;
    case "source":
      return !v.source || isJobSource(v.source) ? null : JOB_MESSAGES.source;
    case "appliedOn":
      return v.appliedOn && !isJobDate(v.appliedOn) ? JOB_MESSAGES.date : null;
    case "nextStepDue": {
      if (!v.nextStepDue) return null;
      if (!isJobDate(v.nextStepDue)) return JOB_MESSAGES.date;
      return required && oneLine(v.nextStep ?? "") === "" ? JOB_MESSAGES.dueNeedsStep : null;
    }
    case "contact": {
      const len = oneLine(v.contact ?? "").length;
      return len > JOB_LIMITS.contact ? JOB_MESSAGES.contactLength(len) : null;
    }
    case "nextStep": {
      const len = oneLine(v.nextStep ?? "").length;
      return len > JOB_LIMITS.nextStep ? JOB_MESSAGES.nextStepLength(len) : null;
    }
    case "notes": {
      const len = cleanNotes(v.notes ?? "").length;
      return len > JOB_LIMITS.notes ? JOB_MESSAGES.notesLength(len) : null;
    }
  }
}

export type JobProblems = Partial<Record<JobFormField, string>>;

/** Every problem on save, in form order. */
export function jobProblems(v: AnyValues, fields: readonly JobFormField[]): JobProblems {
  const out: JobProblems = {};
  for (const field of fields) {
    const problem = jobFieldProblem(field, v, { required: true });
    if (problem) out[field] = problem;
  }
  return out;
}

/** The first field with a problem, in `fields` order. */
export const firstJobProblem = <F extends JobFormField>(problems: JobProblems, fields: readonly F[]): F | null => fields.find((f) => problems[f]) ?? null;

/** Whether `field` is one of `fields` (an `invalid` answer's `field`). */
export const isFormField = <F extends JobFormField>(field: unknown, fields: readonly F[]): field is F => (fields as readonly unknown[]).includes(field);
