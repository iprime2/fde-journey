// The weekly plan's pages (M12, docs/M12-DESIGN.md): the signed-in person's own plan. Server-only.
//
// Each read takes the user from the session (requireUser) and reads only that user's rows through
// the scoped data layers (lib/plan-db.ts, lib/progress-db.ts, lib/log-db.ts, lib/jobs-db.ts).
// Dates ("today", the week) are the person's own, in their time zone (M5c). Request-time data:
// call these inside a <Suspense> boundary.
import "server-only";
import { cache } from "react";
import { COURSES } from "@/content/courses";
import { LABS } from "@/content/labs";
import { STAGES } from "@/content/stages";
import { trackerContent } from "@/content/tracker-data";
import { type Db, getDb } from "@/db/client";
import type { SectionChoices } from "./access-types";
import { readPublishedItems } from "./content";
import { type PublishedContent, groupPublished } from "./content-items";
import { getInsights, getStarted } from "./data";
import { addDays, dateIn } from "./dates";
import { readJobList } from "./jobs-db";
import { readLogState } from "./log-db";
import { listMarkableItems, type MarkableItem } from "./marks";
import {
  type ItemContext,
  type PlanEntryRow,
  type PlanGoalLine,
  type PlanPickItem,
  type PlanTodayCard,
  type PlanWeekView,
  automaticRows,
  goalLineFor,
  planPicker,
  planTodayCard,
  planWeekOf,
  planWeekView,
  resolveWeekParam,
} from "./plan";
import { readCarryOverDismissed, readPlanRange } from "./plan-db";
import { readProgress } from "./progress-db";
import { withSafeErrors } from "./safe-log";
import { requireUser } from "./session";
import { getMySettings } from "./settings";
import { type StartedItems, startedItems } from "./started";
import type { TimeZone } from "./time-zone";
import { getNowMs } from "./today";

/** The person's sections and whether Scaler is unlocked (lib/sections.ts SectionSettings). */
export interface PlanSettings {
  sections: SectionChoices;
  scalerUnlocked: boolean;
  timeZone: TimeZone;
}

/** itemContext's answer: the items, in order too, and the published admin items they came from. */
type PageItems = ItemContext & { visibleList: MarkableItem[]; added: PublishedContent };

/**
 * What an entry needs to know about items: those the person can see now (their shown sections,
 * Scaler only while unlocked, published admin items), those that exist with every section on (so
 * an item in a section turned off reads "Not shown: section off" rather than "No longer
 * available"), and the person's progress. Memoised per request (per user and section choices), so
 * one /plan render (the week and the picker) reads the published items and the progress once.
 */
export function itemContext(db: Db, userId: string, settings: Pick<PlanSettings, "sections" | "scalerUnlocked">): Promise<PageItems> {
  return itemContextFor(db, userId, sectionsKey(settings.sections), settings.scalerUnlocked);
}

/** The section choices as a string, keys in order: React's cache compares arguments by identity, so objects would never match. */
const sectionsKey = (sections: SectionChoices) =>
  JSON.stringify(Object.fromEntries(Object.entries(sections).sort(([a], [b]) => a.localeCompare(b))));

const itemContextFor = cache(async (db: Db, userId: string, sectionsJson: string, scalerUnlocked: boolean): Promise<PageItems> => {
  const sections = JSON.parse(sectionsJson) as SectionChoices;
  const [published, progress] = await Promise.all([readPublishedItems(db), readProgress(userId, db)]);
  const added = groupPublished(published);
  const visibleList = listMarkableItems(trackerContent, COURSES, sections, LABS, added);
  const everySection: SectionChoices = { ...sections, reading: true, certs: true, projects: true, career: true, scaler: scalerUnlocked };
  const existing = listMarkableItems(trackerContent, COURSES, everySection, LABS, added);
  return { visible: new Map(visibleList.map((i) => [i.id, i])), existing: new Map(existing.map((i) => [i.id, i])), progress, visibleList, added };
});

/** "YYYY-MM-DD" in the person's zone for a done time, for "Already done on 4 Dec". */
const doneOnIn = (zone: TimeZone) => (doneAt: string | null) => {
  const ms = doneAt === null ? NaN : Date.parse(doneAt);
  return Number.isNaN(ms) ? null : dateIn(ms, zone);
};

/**
 * The picker for a week from the items the person can see, their progress and the week's planned item
 * ids. `started` (M40) is the request's own (getStarted); left out, it is worked out here.
 */
function pickerFor({ visibleList, progress, added }: PageItems, rows: readonly PlanEntryRow[], week: string, today: string, zone: TimeZone, started: StartedItems = startedItems(trackerContent, LABS, STAGES, added, progress)) {
  const planned = new Set(rows.filter((r) => r.week === week && r.itemId !== null).map((r) => r.itemId!));
  return planPicker(visibleList, progress, started, planned, today, doneOnIn(zone));
}

/**
 * The /plan page for one user and `week` (a Monday), at `nowMs`. The caller takes `userId` from the
 * session and passes the weekly goal line (Insights' own count; goalLineFor).
 */
export async function buildPlanWeek(db: Db, userId: string, settings: PlanSettings, nowMs: number, week: string, weeklyGoal: PlanGoalLine | null, started?: StartedItems): Promise<PlanWeekView> {
  const today = dateIn(nowMs, settings.timeZone);
  const lastWeek = addDays(week, -7);
  const [rows, ctx, dismissed, log, jobs] = await Promise.all([
    // Last week too: the carry-over banner (only shown on the current week).
    readPlanRange(userId, db, lastWeek, week),
    itemContext(db, userId, settings),
    readCarryOverDismissed(userId, db),
    settings.sections.log ? readLogState(userId, db) : Promise.resolve(null),
    settings.sections.jobs ? readJobList(userId, db) : Promise.resolve([]),
  ]);
  const auto = automaticRows({
    week,
    today,
    timeZone: settings.timeZone,
    sections: settings.sections,
    topics: log ? log.topics.map((t) => ({ id: t.id, name: t.name, nextRevision: t.nextRevision })) : [],
    jobs: jobs.map((j) => ({ id: j.id, company: j.company, role: j.role, status: j.status, nextStep: j.nextStep, nextStepDue: j.nextStepDue })),
  });
  return planWeekView({
    today,
    timeZone: settings.timeZone,
    week,
    rows,
    ctx,
    auto,
    weeklyGoal,
    carryOverAnswered: dismissed,
    suggestions: pickerFor(ctx, rows, week, today, settings.timeZone, started).suggested,
  });
}

/** What /plan gets: the week's view, and whether the URL should be replaced with `weekHref(view.week, view.currentWeek)` (lib/plan.ts resolveWeekParam). */
export interface MyPlanWeek {
  view: PlanWeekView;
  /** False when `?week=` wasn't the week shown (not a Monday, out of range, not a date): replace the URL. */
  canonical: boolean;
}

/**
 * The signed-in person's plan for the week `?week=` names (lib/plan.ts resolveWeekParam: missing is
 * this week, any date moves to its Monday, at most 4 weeks ahead). Shown whether or not the
 * section is on (hidden, the page shows the banner and still works). The weekly goal line is
 * Insights' own count (getInsights, shared with the rest of the request). Redirects as
 * requireUser() does. Memoised per request.
 */
export const getMyPlan = cache(async (weekParam: string | string[] | undefined): Promise<MyPlanWeek> => {
  const me = await requireUser();
  const [nowMs, settings] = await Promise.all([getNowMs(), getMySettings()]);
  const currentWeek = planWeekOf(dateIn(nowMs, settings.timeZone));
  const { week, canonical } = resolveWeekParam(weekParam, currentWeek);
  // The goal line is the current week's only (lead's decision, 2026-12-10).
  const goal = settings.weeklyGoal === null || week !== currentWeek ? null : goalLineFor(week, await getInsights());
  const started = await getStarted();
  const view = await withSafeErrors("Reading the weekly plan", async () => buildPlanWeek(await getDb(), me.userId, settings, nowMs, week, goal, started));
  return { view, canonical };
});

/** The "Pick an item" list for a week: every item the person can see, with why it can't be picked, and the suggestions first. */
export async function buildPlanPicker(db: Db, userId: string, settings: PlanSettings, nowMs: number, week: string, started?: StartedItems): Promise<{ items: PlanPickItem[]; suggested: PlanPickItem[] }> {
  const [rows, ctx] = await Promise.all([readPlanRange(userId, db, week, week), itemContext(db, userId, settings)]);
  return pickerFor(ctx, rows, week, dateIn(nowMs, settings.timeZone), settings.timeZone, started);
}

/**
 * The signed-in person's "Pick an item" list for `week` (a Monday, or any date of it). Redirects as
 * requireUser() does. Memoised per request.
 */
export const getMyPlanPicker = cache(async (weekParam: string | string[] | undefined): Promise<{ week: string; items: PlanPickItem[]; suggested: PlanPickItem[] }> => {
  const me = await requireUser();
  const [nowMs, settings] = await Promise.all([getNowMs(), getMySettings()]);
  const { week } = resolveWeekParam(weekParam, planWeekOf(dateIn(nowMs, settings.timeZone)));
  const started = await getStarted();
  const picker = await withSafeErrors("Reading the plan's items", async () => buildPlanPicker(await getDb(), me.userId, settings, nowMs, week, started));
  return { week, ...picker };
});

/** Home's Planned group for one user at `nowMs`. */
export async function buildPlanToday(db: Db, userId: string, settings: PlanSettings, nowMs: number): Promise<PlanTodayCard> {
  const today = dateIn(nowMs, settings.timeZone);
  const week = planWeekOf(today);
  const [rows, ctx] = await Promise.all([readPlanRange(userId, db, week, week), itemContext(db, userId, settings)]);
  return planTodayCard(today, rows, ctx);
}

/**
 * What Home's Today card shows of the weekly plan (design spec 30.3), or null while the Plan section
 * is off. Whether to hold "Plan your week" back on the person's first visit is the page's call (the
 * first-visit banner and the tour come first). Redirects as requireUser() does. Memoised per request.
 */
export const getMyPlanToday = cache(async (): Promise<PlanTodayCard | null> => {
  const me = await requireUser();
  const [nowMs, settings] = await Promise.all([getNowMs(), getMySettings()]);
  if (!settings.sections.plan) return null;
  return withSafeErrors("Reading this week's plan", async () => buildPlanToday(await getDb(), me.userId, settings, nowMs));
});
