// The Jobs pages (M8a, docs/M8-DESIGN.md): the signed-in person's own applications. Server-only.
//
// Each read takes the user from the session (requireUser) and reads only that user's rows through
// the scoped data layer (lib/jobs-db.ts). Dates ("today", "this week", due and overdue) are the
// person's own, in their time zone (M5c). Request-time data: call these inside a <Suspense>
// boundary.
import "server-only";
import { cache } from "react";
import { type Db, getDb } from "@/db/client";
import { dateIn } from "./dates";
import { type JobApplication, type JobsOverview, isJobId, jobsOverview } from "./jobs";
import { countOpenJobs, readJob, readJobList } from "./jobs-db";
import { describeError, rethrowNextControl, withSafeErrors } from "./safe-log";
import { getIdentity, requireUser } from "./session";
import { getMyTimeZone } from "./settings";
import { getNowMs } from "./today";
import type { TimeZone } from "./time-zone";

/**
 * The /jobs page for one user at `nowMs`: the list in its order and the numbers at the top, with
 * "today" and "this week" (Monday to Sunday) in `timeZone`. The caller takes `userId` from the
 * session.
 */
export async function buildJobsOverview(db: Db, userId: string, timeZone: TimeZone, nowMs: number): Promise<JobsOverview> {
  return jobsOverview(await readJobList(userId, db), dateIn(nowMs, timeZone));
}

/**
 * The signed-in person's applications for /jobs (lib/jobs.ts JobsOverview). Redirects as
 * requireUser() does: signed out to /login, waitlisted to /waitlist. Memoised per request.
 */
export const getMyJobs = cache(async (): Promise<JobsOverview> => {
  const me = await requireUser();
  // The request's one clock reading and the per-request settings read, shared with the rest of the page.
  const [nowMs, timeZone] = await Promise.all([getNowMs(), getMyTimeZone()]);
  return withSafeErrors("Reading job applications", async () => buildJobsOverview(await getDb(), me.userId, timeZone, nowMs));
});

/**
 * One of the signed-in person's applications with its stage history, for /jobs/{id}; null when the
 * id isn't one of theirs (another person's looks exactly like a missing one: show the not-found
 * page). Redirects as requireUser() does. Memoised per request.
 */
export const getMyJob = cache(async (id: string): Promise<JobApplication | null> => {
  const me = await requireUser();
  if (!isJobId(id)) return null;
  return withSafeErrors("Reading a job application", async () => readJob(me.userId, await getDb(), id));
});

/**
 * How many open applications (Interested to Offer) the signed-in person has, for the menu count
 * (hidden at 0; design spec 11.15.2). One indexed count, memoised per request so the sidebar and
 * the phone menu share it. A nicety: null, never a redirect or an error, when nobody active is
 * signed in or the count fails (the menu then shows no count and still works).
 */
export const getMyOpenJobCount = cache(async (): Promise<number | null> => {
  try {
    const me = await getIdentity();
    if (!me || me.status !== "active") return null;
    return await countOpenJobs(me.userId, await getDb());
  } catch (error) {
    rethrowNextControl(error);
    console.error(`Counting open job applications failed (${describeError(error)})`);
    return null;
  }
});
