// Settings, the waitlist place and "your data", for pages and Server Actions. Server-only.
//
// Each read takes the user from the session (requireUser) and reads only that user's rows through
// the scoped data layer (lib/settings-db.ts, lib/progress-db.ts). Request-time data: call these
// inside a <Suspense> boundary.
import "server-only";
import { eq, sql } from "drizzle-orm";
import { cache } from "react";
import { LABS } from "@/content/labs";
import { STAGES } from "@/content/stages";
import { trackerContent } from "@/content/tracker-data";
import { type Db, getDb } from "@/db/client";
import { adminAudit, user } from "@/db/schema";
import { DEFAULT_SECTIONS, OWNER_SECTIONS, type SectionChoices } from "./access-types";
import { readPublishedItems } from "./content";
import { type AddedItemExport, exportedItem, groupPublished } from "./content-items";
import { isContentItemId } from "./content-types";
import { dateIn } from "./dates";
import { labId, phaseTaskDescriptions } from "./ids";
import type { ClaudeJobExport, JobExport } from "./jobs";
import { readJobsForExport } from "./jobs-db";
import type { LearningLogExport } from "./log";
import { readLogForExport } from "./log-db";
import { waitlistPosition } from "./places";
import { type PlanEntryExport, type WeeklyPlanExport, byPlanOrder, claudeEntry, exportWeeks, exportedEntry, planWeekOf } from "./plan";
import { readAllPlanEntries, readCarryOverDismissed, readPlanRange } from "./plan-db";
import type { ProgressMap } from "./progress";
import { readEvents, readProgress } from "./progress-db";
import { describeError, rethrowNextControl, withSafeErrors } from "./safe-log";
import { type SectionSettings, effectiveSections, isScalerItemId } from "./sections";
import { requireUser } from "./session";
import { readSeenAt } from "./notification-db";
import { listDevices } from "./push-db";
import { isReadOnly } from "./mode";
import { listExportKeys, readSettingsRow, readTourFacts } from "./settings-db";
import { startedItems } from "./started";
import type { SuggestionExport } from "./suggestions";
import { readSuggestionsForExport } from "./suggestions-db";
import { type TimeZone, zoneOrDefault } from "./time-zone";
import { type TourView, tourFallback, tourView } from "./tour";
import { type WeeklyGoal, validGoalOrNull } from "./weekly-goal";

/** A user's sections, as stored or by default (the owner's are all on). */
export async function sectionSettingsFor(db: Db, userId: string, isSuperAdmin: boolean): Promise<SectionSettings> {
  return effectiveSections(await readSettingsRow(userId, db), isSuperAdmin);
}

/**
 * A user's sections, weekly goal (M5b; null without a goal or without a settings row) and time zone
 * (M5c; Asia/Kolkata until chosen), in one read.
 */
export async function userSettingsFor(db: Db, userId: string, isSuperAdmin: boolean): Promise<SectionSettings & { weeklyGoal: WeeklyGoal; timeZone: TimeZone }> {
  const row = await readSettingsRow(userId, db);
  return { ...effectiveSections(row, isSuperAdmin), weeklyGoal: validGoalOrNull(row?.weeklyGoal ?? null), timeZone: zoneOrDefault(row?.timeZone) };
}

export interface MySettings extends SectionSettings {
  /** Items per week to aim for (M5b), or null for no goal. */
  weeklyGoal: WeeklyGoal;
  /** The person's time zone (M5c): every date about their own journey is worked out in it. */
  timeZone: TimeZone;
  /** The GitHub username to type when deleting the account (null until the next sign-in). */
  githubLogin: string | null;
  /** The owner's account can't be deleted from the app. */
  canDeleteAccount: boolean;
}

/**
 * The signed-in user's settings. Redirects as requireUser() does. Read once per request (React
 * cache): the navigation, the page and getInsights() share one read, so a page's hidden-section
 * line and its numbers can't disagree.
 */
export const getMySettings = cache(async (): Promise<MySettings> => {
  const me = await requireUser();
  return withSafeErrors("Reading settings", async () => {
    const settings = await userSettingsFor(await getDb(), me.userId, me.isSuperAdmin);
    return { ...settings, githubLogin: me.githubLogin, canDeleteAccount: !me.isSuperAdmin };
  });
});

/** The signed-in user's time zone (M5c), from the per-request settings read. */
export async function getMyTimeZone(): Promise<TimeZone> {
  return (await getMySettings()).timeZone;
}

/** Just the sections, for the navigation and Home. */
export async function getMySections(): Promise<SectionChoices> {
  return (await getMySettings()).sections;
}

/**
 * The welcome tour's state for the signed-in user (M11, design spec 14.13): whether it opens by
 * itself on Home (`showTour`), whether the one-time "New" banner shows (`showTourBanner`), and what
 * steps 4 and 6 need (sections, `logOn`, `canExport`). Redirects as requireUser() does. Read once per
 * request (React cache); shares the settings read with the navigation and the page.
 *
 * Never takes a page down: if the read fails, it is logged (names and codes only) and the tour
 * neither opens by itself nor shows its banner (lib/tour.ts tourFallback).
 */
export const getMyTour = cache(async (): Promise<TourView> => {
  const me = await requireUser();
  try {
    const [readOnly, settings, facts] = await Promise.all([isReadOnly(), getMySettings(), getDb().then((db) => readTourFacts(me.userId, db))]);
    return tourView({
      readOnly,
      tourSeenAt: facts.tourSeenAt?.toISOString() ?? null,
      tourBannerDismissedAt: facts.tourBannerDismissedAt?.toISOString() ?? null,
      sections: settings.sections,
      isOwner: me.isSuperAdmin,
      hasExportKey: facts.hasExportKey,
    });
  } catch (error) {
    rethrowNextControl(error);
    console.error(`Reading the tour state failed (${describeError(error)})`);
    // The signed-in check has passed, so this can't redirect; the sections only shape the steps.
    const sections = await getMySettings().then((s) => s.sections, () => (me.isSuperAdmin ? OWNER_SECTIONS : DEFAULT_SECTIONS));
    return tourFallback(sections, me.isSuperAdmin);
  }
});

export interface ExportKeyView {
  id: string;
  createdAt: string;
  lastUsedAt: string | null;
  /** M10: "Can add to your learning log" (POST /api/log), set when the key was made. */
  canWriteLog: boolean;
}

/** The signed-in user's Claude export keys (never the key or its hash). */
export async function getMyExportKeys(): Promise<ExportKeyView[]> {
  const me = await requireUser();
  return withSafeErrors("Reading export keys", async () => {
    const rows = await listExportKeys(me.userId, await getDb());
    return rows.map((r) => ({ id: r.id, createdAt: r.createdAt.toISOString(), lastUsedAt: r.lastUsedAt?.toISOString() ?? null, canWriteLog: r.canWriteLog }));
  });
}

export interface WaitlistView {
  name: string;
  image: string | null;
  /** 1 is next in line. */
  place: number;
  joinedAt: string;
}

/**
 * The /waitlist page: the signed-in waitlisted user's place, or null for an active user (the page
 * then goes to Home). Signed-out and suspended visitors are redirected as by requireUser().
 */
export async function getMyWaitlistPlace(): Promise<WaitlistView | null> {
  const me = await requireUser({ allowWaitlisted: true });
  if (me.status !== "waitlisted") return null;
  return withSafeErrors("Reading the waitlist place", async () => {
    const position = await waitlistPosition(await getDb(), me.userId);
    return position ? { name: me.name, image: me.image, place: position.place, joinedAt: position.joinedAt.toISOString() } : null;
  });
}

// ---- Your data

export interface ProgressItemExport {
  itemId: string;
  done: boolean;
  note: string;
  link: string;
  doneAt: string | null;
  updatedAt: string | null;
  /** M9 (owner's decision 2026-12-09: in both exports): when starred, or null. */
  starredAt: string | null;
  /** M9: when marked In progress, or null (always null on a done item). */
  startedAt: string | null;
}

/**
 * A progress entry in the Claude export: as in "Download my data", plus a roadmap task's
 * description (M15) when the task has one, so a session sees what the short title stands for, and
 * a lab (`lb…`, M18, one per lab since M19) the roadmap task it belongs to. Absent on every other item.
 */
export interface ClaudeProgressItemExport extends ProgressItemExport {
  description?: string;
  /** A lab's task ("l2-5" for "lb2-5-1"): ticking one never ticks the other. */
  labFor?: string;
  /**
   * A retired item (M23, design spec 23.11): kept so its saved record isn't lost, but no longer
   * shown or counted in the app. A session must not read an old tick on it as current.
   */
  retired?: true;
}

/** Roadmap task descriptions by id (public content, M15). */
const TASK_DESCRIPTIONS = phaseTaskDescriptions(trackerContent);

/** Labs by id, with their task (public content, M18; several per task since M19). */
const LAB_TASK_OF = new Map(trackerContent.labTasks.flatMap((taskId) => (LABS[taskId] ?? []).map((_, k) => [labId(taskId, k), taskId] as const)));

/** Retired ids (public content, M23). */
const RETIRED = new Set(trackerContent.retired);

export const withDescription = (p: ProgressItemExport): ClaudeProgressItemExport => {
  const description = TASK_DESCRIPTIONS.get(p.itemId);
  const labFor = LAB_TASK_OF.get(p.itemId);
  return {
    ...p,
    ...(description ? { description } : labFor ? { labFor } : {}),
    // A lab of a retired task (l3-9's, M24) is hidden with it, so it is flagged too.
    ...(RETIRED.has(p.itemId) || (labFor !== undefined && RETIRED.has(labFor)) ? { retired: true as const } : {}),
  };
};

/** Everything a user has saved, as "Download my data" gives it. Only that user's rows. */
export interface MyData {
  format: "fde-journey-data";
  /** Fields added later (M5b to M9) keep version 1; it changes only if a field changes meaning or goes away. */
  version: 1;
  exportedAt: string;
  profile: { name: string; githubLogin: string | null };
  /**
   * `weeklyGoal` (M5b): items per week to aim for, or null for no goal. `timeZone` (M5c): an IANA name.
   * `tourSeenAt` and `tourBannerDismissedAt` (M11, the user_tour table): when the welcome tour was
   * first closed (accounts from before M11 were marked seen when it shipped) and when its "New"
   * banner was dismissed, or null. Never in the Claude export. `planCarryoverDismissed` (M12): the
   * Monday of the week whose carry-over banner was answered ("Not now", or a move), or null.
   */
  settings: SectionSettings & {
    scalerUnlockedAt: string | null;
    weeklyGoal: WeeklyGoal;
    timeZone: TimeZone;
    tourSeenAt: string | null;
    tourBannerDismissedAt: string | null;
    planCarryoverDismissed: string | null;
  };
  progress: ProgressItemExport[];
  events: { itemId: string; kind: string; at: string }[];
  notifications: {
    /** When the user last opened the notifications list (M6a), or null if they never have. */
    seenAt: string | null;
    /** Browsers with push notifications on (M6b), oldest first: the name and when, never the id, address or keys. */
    devices: { label: string; createdAt: string }[];
  };
  /**
   * The person's suggestions (M6c), oldest first: kind, task (learning resources), title, link,
   * "by", "why", status and dates. Never which admin decided.
   */
  suggestions: SuggestionExport[];
  /**
   * The person's job applications (M8a), oldest first: every field they saved and each one's stage
   * history (from, to, when). No ids.
   */
  jobs: JobExport[];
  /**
   * The person's learning log (M10), whether or not the Log section is shown: the current focus,
   * topics (oldest first) with their revisions, and weak areas. No ids.
   */
  learningLog: LearningLogExport;
  /**
   * The person's weekly plan (M12), whether or not the Plan section is shown: every entry of every
   * week, oldest week first (by day, Any day last, then when added). No ids. Scaler items only once
   * Scaler is unlocked, as in `progress`. Entries of admin-added items stay after the item is
   * hidden, as their progress does: it is still the person's own record.
   */
  weeklyPlan: PlanEntryExport[];
}

/** Plan entries of Scaler items are left out while Scaler is locked, as their progress is. */
const planEntryShown = (scalerUnlocked: boolean) => (r: { itemId: string | null }) => scalerUnlocked || r.itemId === null || !isScalerItemId(r.itemId);

/**
 * The user's saved items, by id. Scaler items only once Scaler is unlocked for them. With
 * `publishedIds`, admin-added items (M6a, `x…` ids) only while published, as on every page; without
 * it, all of them.
 */
function progressList(progress: ProgressMap, scalerUnlocked: boolean, publishedIds?: ReadonlySet<string>): ProgressItemExport[] {
  return [...progress.entries()]
    .filter(([itemId]) => scalerUnlocked || !isScalerItemId(itemId))
    .filter(([itemId]) => !publishedIds || !isContentItemId(itemId) || publishedIds.has(itemId))
    .sort(([a], [b]) => a.localeCompare(b))
    // Field by field, so nothing added to the progress record later reaches an export without a decision here.
    .map(([itemId, r]) => ({ itemId, done: r.done, note: r.note, link: r.link, doneAt: r.doneAt, updatedAt: r.updatedAt, starredAt: r.starredAt, startedAt: r.startedAt }));
}

/**
 * "Download my data" for one user. The caller takes `userId` from the session. Scaler items (and
 * their history) are left out while Scaler is locked for the user, as everywhere else. Progress on
 * admin-added items is included like any other, also on items hidden since: it is still the
 * user's own saved data (the note they wrote), and this is the copy of everything they saved.
 */
export async function buildMyData(db: Db, userId: string, isSuperAdmin: boolean, now = new Date()): Promise<MyData> {
  const [profileRows, settingsRow, seenAt, devices, suggestions, jobs, learningLog, tour, planEntries, planDismissed] = await Promise.all([
    db.select({ name: user.name, githubLogin: user.githubLogin }).from(user).where(eq(user.id, userId)).limit(1),
    readSettingsRow(userId, db),
    readSeenAt(userId, db),
    listDevices(userId, db, "oldest"),
    readSuggestionsForExport(userId, db),
    readJobsForExport(userId, db),
    readLogForExport(userId, db),
    readTourFacts(userId, db),
    readAllPlanEntries(userId, db),
    readCarryOverDismissed(userId, db),
  ]);
  const settings = effectiveSections(settingsRow, isSuperAdmin);
  const [progressMap, events] = await Promise.all([readProgress(userId, db), readEvents(userId, db)]);
  const profile = profileRows[0] ?? { name: "", githubLogin: null };
  return {
    format: "fde-journey-data",
    version: 1,
    exportedAt: now.toISOString(),
    profile: { name: profile.name, githubLogin: profile.githubLogin },
    settings: {
      ...settings,
      scalerUnlockedAt: settingsRow?.scalerUnlockedAt?.toISOString() ?? null,
      weeklyGoal: validGoalOrNull(settingsRow?.weeklyGoal ?? null),
      timeZone: zoneOrDefault(settingsRow?.timeZone),
      tourSeenAt: tour.tourSeenAt?.toISOString() ?? null,
      tourBannerDismissedAt: tour.tourBannerDismissedAt?.toISOString() ?? null,
      planCarryoverDismissed: planDismissed,
    },
    progress: progressList(progressMap, settings.scalerUnlocked),
    events: events.filter((e) => settings.scalerUnlocked || !isScalerItemId(e.itemId)),
    notifications: { seenAt: seenAt?.toISOString() ?? null, devices: devices.map((d) => ({ label: d.label, createdAt: d.createdAt.toISOString() })) },
    suggestions,
    jobs,
    learningLog,
    weeklyPlan: planEntries.filter(planEntryShown(settings.scalerUnlocked)).map(exportedEntry),
  };
}

/** The download's file name: `fde-journey-data-{YYYY-MM-DD}.json`, today's date in the person's zone (design spec 5; M5c). */
export const myDataFileName = (zone: TimeZone, now = new Date()) => `fde-journey-data-${dateIn(now.getTime(), zone)}.json`;

/**
 * What `/api/export` returns to a Claude session: the user's sections, weekly goal and progress (Scaler items
 * only once Scaler is unlocked for the user; admin-added items only while published),
 * `addedItems`, every published admin-added item's public fields, so a session can tell what an
 * `x…` id in `progress` is, the user's job applications (M8a, owner's choice 2026-12-09) with
 * their stage history, without the Contact line or any ids, the learning log (M10) while the
 * Log section is on, and the weekly plan (M12) around the current week while the Plan section is
 * on. Nothing else.
 */
export interface ClaudeExport {
  format: "fde-journey-export";
  /** Fields added later (M5b to M9) keep version 1; it changes only if a field changes meaning or goes away. */
  version: 1;
  exportedAt: string;
  sections: SectionChoices;
  /** Items per week the user aims for (M5b), or null for no goal. */
  weeklyGoal: WeeklyGoal;
  /** The user's time zone (M5c), an IANA name: their days and weeks are counted in it. */
  timeZone: TimeZone;
  /** Saved progress by item id; a roadmap task with a description carries it (M15). */
  progress: ClaudeProgressItemExport[];
  /**
   * What is In progress as the app shows it (M40, design spec 32), by item id. A roadmap task is here
   * once one of its resources or labs is started or done, even with no `startedAt` of its own in
   * `progress` (which stays the raw mark). `since`: the first known start, or null. Like `progress`,
   * it ignores the section switches: an item in a section turned off is still listed.
   */
  inProgress: { itemId: string; since: string | null }[];
  /** Published admin-added items, in publish order. Public content only. */
  addedItems: AddedItemExport[];
  /**
   * The user's job applications (M8a), oldest first, with their stage history, so a session can
   * help with what's next. Whether or not the Jobs section is shown. No Contact line (it may name
   * someone else), no ids.
   */
  jobs: ClaudeJobExport[];
  /**
   * The learning log (M10): the current focus, topics with their revisions, and weak areas, so a
   * mentor session can see what is due and what keeps going wrong. Only while the Log section is
   * on; null while it is off. No ids.
   */
  learningLog: LearningLogExport | null;
  /**
   * The weekly plan (M12): the current week (in the person's zone) and the 4 weeks before and after
   * it, entry by entry (week, day, item id or task text, note, done, moved, source), so a session
   * can help plan the week and see what slipped. Only while the Plan section is on; null while it
   * is off. No ids. Scaler items only once Scaler is unlocked, admin-added items only while
   * published (as in `progress`).
   */
  weeklyPlan: WeeklyPlanExport | null;
}

/** The Claude export for the key's user (the caller looked the key up; lib/export-auth.ts). */
export async function buildClaudeExport(db: Db, userId: string, isSuperAdmin: boolean, now = new Date()): Promise<ClaudeExport> {
  // One read of the published items gives both the filter for progress and addedItems.
  const [settings, published, jobs] = await Promise.all([userSettingsFor(db, userId, isSuperAdmin), readPublishedItems(db), readJobsForExport(userId, db)]);
  const currentWeek = planWeekOf(dateIn(now.getTime(), settings.timeZone));
  const weeks = exportWeeks(currentWeek);
  const publishedIds = new Set(published.map((i) => i.id));
  const [progressMap, log, plan] = await Promise.all([
    readProgress(userId, db),
    settings.sections.log ? readLogForExport(userId, db) : Promise.resolve(null),
    settings.sections.plan ? readPlanRange(userId, db, weeks.fromWeek, weeks.toWeek) : Promise.resolve(null),
  ]);
  return {
    format: "fde-journey-export",
    version: 1,
    exportedAt: now.toISOString(),
    sections: settings.sections,
    weeklyGoal: settings.weeklyGoal,
    timeZone: settings.timeZone,
    progress: progressList(progressMap, settings.scalerUnlocked, publishedIds).map(withDescription),
    inProgress: [...startedItems(trackerContent, LABS, STAGES, groupPublished(published), progressMap)]
      .filter(([itemId]) => settings.scalerUnlocked || !isScalerItemId(itemId))
      .map(([itemId, { since }]) => ({ itemId, since }))
      .sort((a, b) => a.itemId.localeCompare(b.itemId)),
    addedItems: published.filter((i) => i.status === "published").map(exportedItem),
    // Field by field, so nothing added to JobExport later reaches Claude without a decision here.
    jobs: jobs.map((j) => ({
      company: j.company,
      role: j.role,
      url: j.url,
      source: j.source,
      status: j.status,
      appliedOn: j.appliedOn,
      nextStep: j.nextStep,
      nextStepDue: j.nextStepDue,
      notes: j.notes,
      createdAt: j.createdAt,
      updatedAt: j.updatedAt,
      history: j.history,
    })),
    // Field by field too, so nothing added to the log's rows later reaches Claude without a decision here.
    learningLog: log && {
      currentFocus: log.currentFocus,
      topics: log.topics.map((t) => ({
        name: t.name,
        itemId: t.itemId,
        firstLearned: t.firstLearned,
        confidence: t.confidence,
        stage: t.stage,
        nextRevision: t.nextRevision,
        learned: t.learned,
        notes: t.notes,
        source: t.source,
        createdAt: t.createdAt,
        updatedAt: t.updatedAt,
        revisions: t.revisions.map((r) => ({ revisedOn: r.revisedOn, result: r.result, score: r.score, outOf: r.outOf, note: r.note, source: r.source, createdAt: r.createdAt })),
      })),
      weakAreas: log.weakAreas.map((w) => ({ text: w.text, topic: w.topic, openedOn: w.openedOn, resolvedOn: w.resolvedOn, source: w.source, createdAt: w.createdAt })),
    },
    // Field by field (lib/plan.ts claudeEntry); an item's `done` is its own progress. Entries of
    // admin-added items only while published, as in `progress`: a hidden item's state isn't sent.
    weeklyPlan:
      plan
        ? {
            currentWeek,
            ...weeks,
            entries: plan
              .filter(planEntryShown(settings.scalerUnlocked))
              .filter((r) => r.itemId === null || !isContentItemId(r.itemId) || publishedIds.has(r.itemId))
              .sort((a, b) => (a.week < b.week ? -1 : a.week > b.week ? 1 : byPlanOrder(a, b)))
              .map((r) => claudeEntry(r, progressMap)),
          }
        : null,
  };
}

// ---- Deleting an account

/**
 * Deletes the user and, through the foreign keys, everything that is theirs: sessions, GitHub
 * account link, progress, events, settings, export keys, permissions, push devices, job
 * applications and their stage history (M8a), the learning log (M10: topics, revisions, weak areas,
 * the endpoint's remembered answers), the weekly plan (M12: every plan entry), and suggestions (M6c; an item an admin made from one stays: it is public content and doesn't record who
 * suggested it; a suggestion an admin decided keeps its row with the admin set to null). The audit
 * log keeps its rows with the person shown as "a deleted account" (user ids set to null), and gets one more:
 * `account_deleted`, with no user on it at all. One statement, so both happen or neither does.
 * `onlyStatus` limits it to a user with that status (leaving the waitlist). Returns whether a user
 * was deleted. Never call it for the owner; the callers check.
 */
export async function deleteUserAccount(db: Db, userId: string, onlyStatus: "waitlisted" | null): Promise<boolean> {
  const result = (await db.execute(sql`
    with gone as (
      delete from ${user} where ${user.id} = ${userId} ${onlyStatus ? sql`and ${user.status} = ${onlyStatus}` : sql``}
      returning ${user.status} as status
    ), aud as (
      insert into ${adminAudit} ("actor_user_id", "action", "target_user_id", "details")
      select null, 'account_deleted', null, jsonb_build_object('status', gone.status) from gone
    )
    select count(*)::int as n from gone`)) as unknown as { rows: { n: number | string }[] };
  return Number(result.rows[0]?.n ?? 0) > 0;
}

// ---- The Scaler access code (M4-DESIGN 10.2)

/** The stored hash of the Scaler access code, or null when none is set. Never logged. */
export async function readScalerCodeHash(db: Db): Promise<string | null> {
  const result = (await db.execute(sql`select "value" from "app_setting" where "key" = 'scaler_code_hash'`)) as unknown as { rows: { value: string }[] };
  return result.rows[0]?.value ?? null;
}

/** A wrong code, in the audit log: who and which try this hour. Never the code. */
export async function auditScalerCodeFailure(db: Db, userId: string, tryInHour: number): Promise<void> {
  await db.execute(sql`
    insert into ${adminAudit} ("actor_user_id", "action", "target_user_id", "details")
    values (${userId}, 'scaler_code_failed', null, jsonb_build_object('tryInHour', ${tryInHour}::int))`);
}
