// Reads and writes of a person's own job applications (M8a, docs/M8-DESIGN.md): the job_application
// and job_application_event tables. Server-only.
//
// Isolation rule (M4), as in lib/progress-db.ts and lib/suggestions-db.ts: every function takes the
// user's id as its required first argument, and every query filters on it. Callers get the id from
// the server session only (requireUser() in lib/session.ts). tests/unit/isolation-guard.test.ts
// fails if a query here, or anywhere else, lacks the filter. Nothing reads these tables across
// users: admins never see applications (not in lists, counts or the audit log).
//
// Every write is one statement (Neon's HTTP driver has no interactive transactions): adding (with
// its first history row) and changing the stage (with its history row) also run under the person's
// own advisory lock (runLocked, lib/places.ts), so the 300 limit is exact and each history row's
// "from" is the stage it really left.
import "server-only";
import { type SQL, sql } from "drizzle-orm";
import type { Db } from "@/db/client";
import { type JobApplication, type JobDraft, type JobExport, type JobListItem, type JobSource, type JobStage, type JobStageEvent, JOBS_MAX, fillsAppliedOn, isJobId } from "./jobs";
import { runLocked } from "./places";

/** A user id from the session: a non-empty string. Anything else is a bug, so it throws. */
function checkUserId(userId: string): void {
  if (typeof userId !== "string" || userId.length === 0) throw new Error("A user id is required for job application queries.");
}

type Rows<T> = { rows: T[] };
const run = async <T,>(db: Db, query: SQL) => ((await db.execute(query)) as unknown as Rows<T>).rows;

/**
 * The per-user lock for adding an application and changing a stage: two int4 keys (a space apart
 * from the app's one-key locks and from suggestions' 724310), the second a hash of the user's id.
 * The same person's writes queue; different people don't wait for each other (a hash collision
 * only makes them wait).
 */
const jobsLock = (userId: string) => sql`select pg_advisory_xact_lock(724320, hashtext(${userId}))`;

/**
 * The columns every read returns. Times are whole milliseconds (floor, so they match the stale-tab
 * guard's date_trunc), dates are "YYYY-MM-DD".
 */
const JOB_COLUMNS = sql.raw(
  [
    `"id"`,
    `"company"`,
    `"role"`,
    `"url"`,
    `"source"`,
    `"contact"`,
    `"status"`,
    `to_char("applied_on", 'YYYY-MM-DD') as applied_on`,
    `"next_step"`,
    `to_char("next_step_due", 'YYYY-MM-DD') as next_step_due`,
    `"notes"`,
    `floor(extract(epoch from "created_at") * 1000)::float8 as created_ms`,
    `floor(extract(epoch from "updated_at") * 1000)::float8 as updated_ms`,
  ].join(", "),
);

/**
 * The new `updated_at` of a changed row: now, to the millisecond, and always at least a
 * millisecond after the old value, so two saves in the same millisecond still differ for the
 * stale-tab guard.
 */
const NEXT_UPDATED_AT = sql.raw(`greatest(date_trunc('milliseconds', now()), date_trunc('milliseconds', "updated_at") + interval '1 millisecond')`);

interface JobRow {
  id: string;
  company: string;
  role: string;
  url: string;
  source: JobSource | null;
  contact: string;
  status: JobStage;
  applied_on: string | null;
  next_step: string;
  next_step_due: string | null;
  notes: string;
  created_ms: number | string;
  updated_ms: number | string;
}

interface EventRow {
  application_id: string;
  from_status: JobStage | null;
  to_status: JobStage;
  at_ms: number | string;
}

const iso = (ms: number | string) => new Date(Number(ms)).toISOString();

function toListItem(r: JobRow): JobListItem {
  return {
    id: r.id,
    company: r.company,
    role: r.role,
    url: r.url,
    source: r.source,
    status: r.status,
    appliedOn: r.applied_on,
    nextStep: r.next_step,
    nextStepDue: r.next_step_due,
    createdAt: iso(r.created_ms),
    updatedAt: iso(r.updated_ms),
  };
}

const toEvent = (e: EventRow): JobStageEvent => ({ from: e.from_status, to: e.to_status, at: iso(e.at_ms) });

const toApplication = (r: JobRow, history: JobStageEvent[]): JobApplication => ({ ...toListItem(r), contact: r.contact, notes: r.notes, history });

/** Every application of the user (at most JOBS_MAX), without contact or notes, in no particular order (lib/jobs.ts jobsOverview sorts). */
export async function readJobList(userId: string, db: Db): Promise<JobListItem[]> {
  checkUserId(userId);
  const rows = await run<JobRow>(db, sql`select ${JOB_COLUMNS} from "job_application" where "user_id" = ${userId} order by "created_at", "id"`);
  return rows.map(toListItem);
}

/** One of the user's applications as stored, or null (not theirs, or not there). */
async function readJobRow(userId: string, db: Db, id: string): Promise<JobRow | null> {
  checkUserId(userId);
  if (!isJobId(id)) return null;
  const [row] = await run<JobRow>(db, sql`select ${JOB_COLUMNS} from "job_application" where "user_id" = ${userId} and "id" = ${id}::uuid`);
  return row ?? null;
}

/** An application's stage history, oldest first. */
async function readHistory(userId: string, db: Db, id: string): Promise<JobStageEvent[]> {
  checkUserId(userId);
  const rows = await run<EventRow>(
    db,
    sql`select "application_id", "from_status", "to_status", floor(extract(epoch from "at") * 1000)::float8 as at_ms
    from "job_application_event" where "user_id" = ${userId} and "application_id" = ${id}::uuid order by "at", "id"`,
  );
  return rows.map(toEvent);
}

/** One of the user's applications with its stage history, or null when it isn't theirs or isn't there (the two look the same). */
export async function readJob(userId: string, db: Db, id: string): Promise<JobApplication | null> {
  const row = await readJobRow(userId, db, id);
  if (!row) return null;
  return toApplication(row, await readHistory(userId, db, row.id));
}

export type InsertJobResult = { ok: true; job: JobApplication } | { ok: false; reason: "limit" };

/**
 * Adds a checked application with its first history row (from nothing to its stage), unless the
 * user already has JOBS_MAX (300): then "limit" and nothing is written. "Applied on" is filled in
 * with `today` (the person's date, "YYYY-MM-DD") when it is empty and the stage is Applied or
 * later. The count and both inserts are one statement under the user's own lock, so two quick adds
 * can't both see 299 and make a 301st.
 */
export async function insertJob(userId: string, db: Db, job: JobDraft, today: string): Promise<InsertJobResult> {
  checkUserId(userId);
  const appliedOn = job.appliedOn ?? (fillsAppliedOn(job.status) ? today : null);
  const [row] = await runLocked<JobRow & { inserted: boolean }>(
    db,
    sql`
    with mine as (
      select count(*)::int as n from "job_application" where "user_id" = ${userId}
    ), ins as (
      insert into "job_application" ("user_id", "company", "role", "url", "source", "contact", "status", "applied_on", "next_step", "next_step_due", "notes", "created_at", "updated_at")
      select ${userId}, ${job.company}::text, ${job.role}::text, ${job.url}::text, ${job.source}::text, ${job.contact}::text, ${job.status}::text, ${appliedOn}::date,
        ${job.nextStep}::text, ${job.nextStepDue}::date, ${job.notes}::text, date_trunc('milliseconds', now()), date_trunc('milliseconds', now())
      from mine where mine.n < ${JOBS_MAX}::int
      returning ${JOB_COLUMNS}
    ), ev as (
      insert into "job_application_event" ("application_id", "user_id", "from_status", "to_status", "at")
      select ins."id", ${userId}, null, ins."status", date_trunc('milliseconds', now()) from ins
    )
    select ins.*, ins."id" is not null as inserted from mine left join ins on true`,
    jobsLock(userId),
  );
  if (!row?.inserted) return { ok: false, reason: "limit" };
  const at = iso(row.created_ms);
  return { ok: true, job: toApplication(row, [{ from: null, to: row.status, at }]) };
}

export type UpdateJobResult = { ok: true; job: JobApplication; changed: boolean } | { ok: false; reason: "not-found" | "conflict" };

/** The fields an edit saves (the stage changes only through setJobStage). */
const sameFields = (r: JobRow, j: JobDraft) =>
  r.company === j.company &&
  r.role === j.role &&
  r.url === j.url &&
  r.source === j.source &&
  r.contact === j.contact &&
  r.applied_on === j.appliedOn &&
  r.next_step === j.nextStep &&
  r.next_step_due === j.nextStepDue &&
  r.notes === j.notes;

/**
 * Saves the edit form: every field but the stage (`job.status` is ignored). Stale-tab guard:
 * `loadedMs` is the application's `updatedAt` (epoch ms) as the form loaded it, or as the last save
 * or stage change returned it; any difference from the stored value, at millisecond grain, answers
 * "conflict" and writes nothing, also when another save lands between the read and the write.
 * Saving with nothing changed writes nothing (`changed: false`). Not the user's, or not there:
 * "not-found".
 */
export async function updateJob(userId: string, db: Db, id: string, job: JobDraft, loadedMs: number): Promise<UpdateJobResult> {
  const current = await readJobRow(userId, db, id);
  if (!current) return { ok: false, reason: "not-found" };
  if (Number(current.updated_ms) !== loadedMs) return { ok: false, reason: "conflict" };
  if (sameFields(current, job)) return { ok: true, job: toApplication(current, await readHistory(userId, db, current.id)), changed: false };
  const loaded = new Date(loadedMs).toISOString();
  const [row] = await run<JobRow>(
    db,
    sql`
    update "job_application" set "company" = ${job.company}, "role" = ${job.role}, "url" = ${job.url}, "source" = ${job.source}, "contact" = ${job.contact},
      "applied_on" = ${job.appliedOn}::date, "next_step" = ${job.nextStep}, "next_step_due" = ${job.nextStepDue}::date, "notes" = ${job.notes},
      "updated_at" = ${NEXT_UPDATED_AT}
    where "user_id" = ${userId} and "id" = ${current.id}::uuid and date_trunc('milliseconds', "updated_at") = ${loaded}::timestamptz
    returning ${JOB_COLUMNS}`,
  );
  if (!row) return (await readJobRow(userId, db, current.id)) ? { ok: false, reason: "conflict" } : { ok: false, reason: "not-found" };
  return { ok: true, job: toApplication(row, await readHistory(userId, db, row.id)), changed: true };
}

/** `previousUpdatedMs`: the row's `updatedAt` (epoch ms) just before this call, for the action's `stale` answer. */
export type SetStageResult = { ok: true; job: JobApplication; changed: boolean; previousUpdatedMs: number } | { ok: false; reason: "not-found" };

/**
 * Moves one of the user's applications to `stage` (any stage to any other), with a history row
 * (from, to, now) in the same statement, under the user's lock. "Applied on" is filled in with
 * `today` (the person's date) when it is empty and the new stage is Applied or later (not
 * Withdrawn). The same stage again writes nothing (`changed: false`). Not the user's, or not
 * there: "not-found". Returns the row's `updatedAt` from just before, as read under the lock.
 */
export async function setJobStage(userId: string, db: Db, id: string, stage: JobStage, today: string): Promise<SetStageResult> {
  checkUserId(userId);
  if (!isJobId(id)) return { ok: false, reason: "not-found" };
  const fills = fillsAppliedOn(stage);
  const [row] = await runLocked<JobRow & { changed: boolean; previous_ms: number | string }>(
    db,
    sql`
    with cur as (
      select "id", "status", floor(extract(epoch from "updated_at") * 1000)::float8 as previous_ms
      from "job_application" where "user_id" = ${userId} and "id" = ${id}::uuid
      for update
    ), upd as (
      update "job_application" set "status" = ${stage}::text,
        "applied_on" = case when "applied_on" is null and ${fills}::boolean then ${today}::date else "applied_on" end,
        "updated_at" = ${NEXT_UPDATED_AT}
      where "user_id" = ${userId} and "id" = ${id}::uuid and "status" <> ${stage}::text
      returning ${JOB_COLUMNS}
    ), ev as (
      insert into "job_application_event" ("application_id", "user_id", "from_status", "to_status")
      select upd."id", ${userId}, cur."status", upd."status" from upd, cur
    )
    select upd.*, upd."id" is not null as changed, cur.previous_ms from cur left join upd on true`,
    jobsLock(userId),
  );
  if (!row) return { ok: false, reason: "not-found" };
  const previousUpdatedMs = Number(row.previous_ms);
  if (!row.changed) {
    const job = await readJob(userId, db, id);
    return job ? { ok: true, job, changed: false, previousUpdatedMs } : { ok: false, reason: "not-found" };
  }
  return { ok: true, job: toApplication(row, await readHistory(userId, db, row.id)), changed: true, previousUpdatedMs };
}

/** How many of the user's applications are open (Interested to Offer), for the menu count. One count on the (user_id, status) index. */
export async function countOpenJobs(userId: string, db: Db): Promise<number> {
  checkUserId(userId);
  const [row] = await run<{ n: number | string }>(
    db,
    sql`select count(*)::int as n from "job_application" where "user_id" = ${userId} and "status" in ('interested', 'applied', 'screening', 'interviewing', 'offer')`,
  );
  return Number(row?.n ?? 0);
}

/** Deletes one of the user's applications for good; its history goes with it (cascade). False when it isn't theirs or isn't there. */
export async function deleteJob(userId: string, db: Db, id: string): Promise<boolean> {
  checkUserId(userId);
  if (!isJobId(id)) return false;
  const rows = await run<{ id: string }>(db, sql`delete from "job_application" where "user_id" = ${userId} and "id" = ${id}::uuid returning "id"`);
  return rows.length > 0;
}

/** Every application of the user with its stage history, oldest first, for the exports. No ids. */
export async function readJobsForExport(userId: string, db: Db): Promise<JobExport[]> {
  checkUserId(userId);
  const [jobs, events] = await Promise.all([
    run<JobRow>(db, sql`select ${JOB_COLUMNS} from "job_application" where "user_id" = ${userId} order by "created_at", "id"`),
    run<EventRow>(
      db,
      sql`select "application_id", "from_status", "to_status", floor(extract(epoch from "at") * 1000)::float8 as at_ms
      from "job_application_event" where "user_id" = ${userId} order by "at", "id"`,
    ),
  ]);
  const history = new Map<string, JobStageEvent[]>();
  for (const e of events) history.set(e.application_id, [...(history.get(e.application_id) ?? []), toEvent(e)]);
  return jobs.map((r) => ({
    company: r.company,
    role: r.role,
    url: r.url,
    source: r.source,
    status: r.status,
    appliedOn: r.applied_on,
    contact: r.contact,
    nextStep: r.next_step,
    nextStepDue: r.next_step_due,
    notes: r.notes,
    createdAt: iso(r.created_ms),
    updatedAt: iso(r.updated_ms),
    history: history.get(r.id) ?? [],
  }));
}
