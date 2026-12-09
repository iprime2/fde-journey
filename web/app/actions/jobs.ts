"use server";
// Job applications (M8a, docs/M8-DESIGN.md). Every action takes the user from the server session
// first (requireUser: signed-out, waitlisted and suspended users are refused as signed out, which
// is the read-only mode's refusal too), validates its input, and touches only that user's own rows
// (lib/jobs-db.ts). Another person's application answers exactly like a missing one (not-found).
// Messages are lib/jobs.ts JOB_MESSAGES; results are typed (lib/action-result.ts). No audit rows:
// these are the person's own records, and admins never see them.
//
//   const result = await createJob({ company, role, url, status: "applied" });
//   if (!result.ok && result.error.code === "invalid") showFieldError(result.error.field, result.error.message);
//
//   const saved = await updateJob(job.id, form, job.updatedAt);
//   if (!saved.ok && saved.error.code === "conflict") showConflict(saved.error.message);
import { revalidatePath } from "next/cache";
import { RedirectType, redirect } from "next/navigation";
import { type Db, getDb } from "@/db/client";
import { type ActionResult, fail, invalid, ok } from "@/lib/action-result";
import { touchActivity } from "@/lib/activity";
import { dateIn } from "@/lib/dates";
import { type JobApplication, type JobInput, type JobStage, JOB_MESSAGES, isJobId, isJobStage, validateJob } from "@/lib/jobs";
import { deleteJob as removeJob, insertJob, setJobStage as saveStage, updateJob as saveJob } from "@/lib/jobs-db";
import { requireUser } from "@/lib/session";
import { userSettingsFor } from "@/lib/settings";
import { guarded } from "./guard";

/** Every page: the list, each application's own page, and the menu's count of open applications (in the layout). */
function refresh() {
  revalidatePath("/", "layout");
}

/** Today's date in the person's time zone (M5c), for "Applied on". */
async function todayFor(db: Db, userId: string, isSuperAdmin: boolean): Promise<string> {
  const { timeZone } = await userSettingsFor(db, userId, isSuperAdmin);
  return dateIn(Date.now(), timeZone);
}

const NOT_FOUND = () => fail({ code: "not-found", message: JOB_MESSAGES.notFound });

/** ISO 8601 date and time with seconds and a zone ("2026-12-09T10:15:30.123Z", "…+05:30"), as `updatedAt` is sent. */
const ISO_DATE_TIME = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.\d{1,6})?(?:Z|[+-](\d{2}):(\d{2}))$/;

/** The milliseconds of a form's `loadedUpdatedAt`, or null when it isn't a real ISO date and time (as lib/content-db.ts reads it). */
function parseLoadedAt(value: unknown): number | null {
  if (typeof value !== "string" || value.length > 40) return null;
  const m = ISO_DATE_TIME.exec(value);
  if (!m) return null;
  const [year, month, day, hour, minute, second] = m.slice(1, 7).map(Number) as [number, number, number, number, number, number];
  const days = new Date(Date.UTC(year, month, 0)).getUTCDate();
  if (month < 1 || month > 12 || day < 1 || day > days || hour > 23 || minute > 59 || second > 59) return null;
  if (m[7] !== undefined && (Number(m[7]) > 23 || Number(m[8]) > 59)) return null;
  const ms = Date.parse(value);
  return Number.isFinite(ms) ? ms : null;
}

/**
 * Adds an application (the short form: company, role, link and stage; any other field may be sent
 * too). Answers:
 * - `ok({ job, removedParams })`: saved, with its first history row; `removedParams` names tracking
 *   parameters taken out of the link. "Applied on" is today (the person's date) when it was left
 *   empty and the stage is Applied or later (not Withdrawn).
 * - `invalid` with `field` (lib/jobs.ts JobField): a field broke a rule.
 * - `limit`: the person already has 300 applications.
 */
export async function createJob(input: JobInput): Promise<ActionResult<{ job: JobApplication; removedParams: string[] }>> {
  return guarded("Adding a job application", async () => {
    const me = await requireUser({ onSignedOut: "throw" });
    const check = validateJob(input);
    if (!check.ok) return invalid(check.message, check.field);
    const db = await getDb();
    const saved = await insertJob(me.userId, db, check.job, await todayFor(db, me.userId, me.isSuperAdmin));
    if (!saved.ok) return fail({ code: "limit", message: JOB_MESSAGES.limit });
    await touchActivity(db, me.userId);
    refresh();
    return ok({ job: saved.job, removedParams: check.removedParams });
  });
}

/**
 * Saves the edit form (/jobs/{id}): every field but the stage (`status` in `input` is ignored; use
 * setJobStage). The form sends every field: one left out is saved empty. `loadedUpdatedAt` is the
 * application's `updatedAt` as the page loaded it, or as the last save or stage change returned it
 * (stale-tab guard). Answers:
 * - `ok({ job, removedParams })`: saved (or nothing had changed, and nothing was written).
 * - `conflict`: it changed since (an edit or a stage change in another tab); nothing was written.
 * - `invalid` with `field`, or without one when `loadedUpdatedAt` isn't an ISO date and time.
 * - `not-found`: not one of the person's applications (deleted, or someone else's).
 */
export async function updateJob(id: string, input: JobInput, loadedUpdatedAt: string): Promise<ActionResult<{ job: JobApplication; removedParams: string[] }>> {
  return guarded("Saving a job application", async () => {
    const me = await requireUser({ onSignedOut: "throw" });
    if (!isJobId(id)) return NOT_FOUND();
    const loadedMs = parseLoadedAt(loadedUpdatedAt);
    if (loadedMs === null) return invalid(JOB_MESSAGES.badLoadedAt);
    const check = validateJob(input && typeof input === "object" && !Array.isArray(input) ? { ...input, status: undefined } : input);
    if (!check.ok) return invalid(check.message, check.field);
    const db = await getDb();
    const saved = await saveJob(me.userId, db, id, check.job, loadedMs);
    if (!saved.ok) return saved.reason === "conflict" ? fail({ code: "conflict", message: JOB_MESSAGES.conflict }) : NOT_FOUND();
    if (saved.changed) {
      await touchActivity(db, me.userId);
      refresh();
    }
    return ok({ job: saved.job, removedParams: check.removedParams });
  });
}

/**
 * Changes the stage (the select on the row and on the edit page): it saves at once, like a tick,
 * with no stale-tab refusal (the last change wins). Any stage can move to any other; each change
 * adds a history row. "Applied on" is filled in with today (the person's date) the first time the
 * stage reaches Applied or later (not Withdrawn), when it is empty. The same stage again changes
 * nothing. Returns the application as now saved, with its new `updatedAt`.
 *
 * `updatedAt` (optional; the edit page sends its copy's): `stale` is true when the saved row had
 * changed since that time (an edit or stage change elsewhere), so the page should take
 * `job.updatedAt` only when `stale` is false and otherwise offer to load the saved version. The
 * stage is saved either way. Without it, `stale` is false. Answers `invalid` (field "status") for
 * an unknown stage, `invalid` (no field) when `updatedAt` isn't an ISO date and time, and
 * `not-found` when it isn't one of the person's applications.
 *
 *   const r = await setJobStage(job.id, "interviewing", job.updatedAt);
 *   if (r.ok && !r.value.stale) setLoadedUpdatedAt(r.value.job.updatedAt);
 */
export async function setJobStage(id: string, stage: JobStage, updatedAt?: string): Promise<ActionResult<{ job: JobApplication; stale: boolean }>> {
  return guarded("Changing a job application's stage", async () => {
    const me = await requireUser({ onSignedOut: "throw" });
    if (!isJobId(id)) return NOT_FOUND();
    if (!isJobStage(stage)) return invalid(JOB_MESSAGES.status, "status");
    const pageMs = updatedAt === undefined || updatedAt === null ? null : parseLoadedAt(updatedAt);
    if (updatedAt !== undefined && updatedAt !== null && pageMs === null) return invalid(JOB_MESSAGES.badLoadedAt);
    const db = await getDb();
    const saved = await saveStage(me.userId, db, id, stage, await todayFor(db, me.userId, me.isSuperAdmin));
    if (!saved.ok) return NOT_FOUND();
    if (saved.changed) {
      await touchActivity(db, me.userId);
      refresh();
    }
    return ok({ job: saved.job, stale: pageMs !== null && pageMs !== saved.previousUpdatedMs });
  });
}

/**
 * Deletes an application and its stage history for good (the page asks first; there is no undo),
 * then redirects to /jobs, replacing the deleted page in the history so Back doesn't return to it.
 * The list comes with the answer, so the page never shows the deleted application as not found.
 * `not-found` when it isn't one of the person's applications (already deleted, or someone else's).
 *
 *   try { await deleteJob(job.id) } catch (e) { unstable_rethrow(e) } // the redirect reaches the client as an error
 */
export async function deleteJob(id: string): Promise<ActionResult<never>> {
  const result = await guarded("Deleting a job application", async (): Promise<ActionResult<true>> => {
    const me = await requireUser({ onSignedOut: "throw" });
    if (!isJobId(id)) return NOT_FOUND();
    const db = await getDb();
    if (!(await removeJob(me.userId, db, id))) return NOT_FOUND();
    await touchActivity(db, me.userId);
    refresh();
    return ok(true);
  });
  if (!result.ok) return result;
  redirect("/jobs", RedirectType.replace);
}
