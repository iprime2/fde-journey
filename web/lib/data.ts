// Data for pages (the data access layer). Server-only. Every read takes the signed-in user from
// the server session (requireUser) and reads only that user's rows.
import "server-only";
import { cache } from "react";
import { COURSES } from "@/content/courses";
import { LABS } from "@/content/labs";
import { STAGES } from "@/content/stages";
import { trackerContent } from "@/content/tracker-data";
import { getDb } from "@/db/client";
import { getPublishedContent } from "./content";
import { type Insights, activityWindowStart, computeInsights, monthStart } from "./insights";
import type { ProgressMap } from "./progress";
import { readRevisionDays } from "./log-db";
import { readPlanTickDays } from "./plan-db";
import { readInsightRows, readProgress } from "./progress-db";
import { withSafeErrors } from "./safe-log";
import { requireUser } from "./session";
import { getMySettings } from "./settings";
import { type StartedItems, startedItems } from "./started";
import { getNowMs } from "./today";

/**
 * One user's progress, memoised per request and per user id. A failed read throws a SafeError:
 * the database error would quote the query's parameters in the server log.
 */
const progressFor = cache(
  async (userId: string): Promise<ProgressMap> => withSafeErrors("Reading progress", async () => readProgress(userId, await getDb())),
);

/**
 * The signed-in user's saved progress, keyed by item id. Redirects to /login when nobody is signed
 * in. Request-time data: call it inside a <Suspense> boundary. Memoised per request, so the seven
 * or so callers on one page share a single database read.
 */
export const getProgress = cache(async (): Promise<ProgressMap> => progressFor((await requireUser()).userId));

/**
 * What the signed-in user has In progress (M40, design spec 32; lib/started.ts has the rule), from
 * their progress and the published admin items. Redirects as getProgress() does. Request-time data:
 * call it inside a <Suspense> boundary. Memoised per request.
 */
export const getStarted = cache(async (): Promise<StartedItems> => {
  const [progress, added] = await Promise.all([getProgress(), getPublishedContent()]);
  return startedItems(trackerContent, LABS, STAGES, added, progress);
});

/**
 * The signed-in user's Insights (M5a; lib/insights.ts has the rules). Redirects as requireUser()
 * does: signed out to /login, waitlisted to /waitlist. One round of queries, all scoped to the
 * session user: their done items, their saves in the 26-week window counted per item and day in their time zone (M5c),
 * the items they noted this month (ids, times and counts only, never note or link text), and their
 * section settings and weekly goal through getMySettings(), the per-request read the navigation shares; plus the
 * published admin items (getPublishedContent, shared with the page), which count like code items. The time is
 * the request's one clock reading (getNowMs). `settings` in the result is what the numbers used.
 * Request-time data: call it inside a <Suspense> boundary. Memoised per request.
 */
export const getInsights = cache(async (): Promise<Insights> => {
  const me = await requireUser();
  const [nowMs, settings] = await Promise.all([getNowMs(), getMySettings()]);
  const timeZone = settings.timeZone;
  const window = { since: activityWindowStart(nowMs, timeZone), notesSince: monthStart(nowMs, timeZone), timeZone };
  const [rows, added, revisions, planTicks] = await Promise.all([
    withSafeErrors("Reading insights", async () => readInsightRows(me.userId, await getDb(), window)),
    getPublishedContent(),
    // M10: revisions count as active days, only while the Log section shows.
    settings.sections.log ? withSafeErrors("Reading revision days", async () => readRevisionDays(me.userId, await getDb(), window.since, timeZone)) : Promise.resolve([]),
    // M12: ticked plan tasks count as active days, only while the Plan section shows.
    settings.sections.plan ? withSafeErrors("Reading plan tick days", async () => readPlanTickDays(me.userId, await getDb(), window.since, timeZone)) : Promise.resolve([]),
  ]);
  return computeInsights({
    nowMs,
    progress: rows.done,
    events: rows.events,
    notedItems: rows.notedItems,
    settings,
    content: trackerContent,
    courses: COURSES,
    labs: LABS,
    addedItemIds: added.ids,
    weeklyGoal: settings.weeklyGoal,
    timeZone,
    revisions,
    planTicks,
  });
});
