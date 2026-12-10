// Reads and writes of the user_settings, export_token and user_tour (M11) tables. Server-only.
//
// Isolation rule (M4), as in lib/progress-db.ts: every function takes the user's id as its required
// first argument, and every query filters on it. Callers get the id from the server session only
// (requireUser() in lib/session.ts). tests/unit/isolation-guard.test.ts fails if a query here, or
// anywhere else, lacks the filter. The one lookup that can't have it (finding a key's user from the
// key's hash, for /api/export) is the reviewed statement in lib/export-auth.ts.
import "server-only";
import { type SQL, and, asc, eq, isNull, sql } from "drizzle-orm";
import type { Db } from "@/db/client";
import { exportToken, userSettings, userTour } from "@/db/schema";
import { SCALER_TRIES_PER_HOUR, type SwitchableSection } from "./access-types";
import { runLocked } from "./places";

/** A user id from the session: a non-empty string. Anything else is a bug, so it throws. */
function checkUserId(userId: string): void {
  if (typeof userId !== "string" || userId.length === 0) throw new Error("A user id is required for settings queries.");
}

export interface SettingsRow {
  reading: boolean;
  scaler: boolean;
  certs: boolean;
  projects: boolean;
  career: boolean;
  /** The Jobs section (M8a). */
  jobs: boolean;
  /** The Log section (M10). */
  log: boolean;
  /** The Plan section (M12). */
  plan: boolean;
  scalerUnlockedAt: Date | null;
  /** Items per week to aim for (M5b), or null for no goal. */
  weeklyGoal: number | null;
  /** The person's time zone as stored (M5c), or null when never chosen (Asia/Kolkata). */
  timeZone: string | null;
  /** The learning log's current focus (M10), or null. */
  currentFocus: string | null;
}

/** The user's stored choices, or null when they have never changed one (the defaults apply). */
export async function readSettingsRow(userId: string, db: Db): Promise<SettingsRow | null> {
  checkUserId(userId);
  const rows = await db
    .select({
      reading: userSettings.showReading,
      scaler: userSettings.showScaler,
      certs: userSettings.showCerts,
      projects: userSettings.showProjects,
      career: userSettings.showCareer,
      jobs: userSettings.showJobs,
      log: userSettings.showLog,
      plan: userSettings.showPlan,
      scalerUnlockedAt: userSettings.scalerUnlockedAt,
      weeklyGoal: userSettings.weeklyGoal,
      timeZone: userSettings.timeZone,
      currentFocus: userSettings.currentFocus,
    })
    .from(userSettings)
    .where(eq(userSettings.userId, userId))
    .limit(1);
  return rows[0] ?? null;
}

/**
 * Turns a section on or off (not Scaler on: see showScaler). A first change creates the row with
 * the defaults for everything else.
 */
export async function setSection(userId: string, db: Db, section: Exclude<SwitchableSection, "scaler">, on: boolean, now = new Date()): Promise<void> {
  checkUserId(userId);
  switch (section) {
    case "reading":
      await db.insert(userSettings).values({ userId, showReading: on, updatedAt: now }).onConflictDoUpdate({ target: userSettings.userId, set: { showReading: on, updatedAt: now } });
      return;
    case "certs":
      await db.insert(userSettings).values({ userId, showCerts: on, updatedAt: now }).onConflictDoUpdate({ target: userSettings.userId, set: { showCerts: on, updatedAt: now } });
      return;
    case "projects":
      await db.insert(userSettings).values({ userId, showProjects: on, updatedAt: now }).onConflictDoUpdate({ target: userSettings.userId, set: { showProjects: on, updatedAt: now } });
      return;
    case "career":
      await db.insert(userSettings).values({ userId, showCareer: on, updatedAt: now }).onConflictDoUpdate({ target: userSettings.userId, set: { showCareer: on, updatedAt: now } });
      return;
    case "jobs":
      await db.insert(userSettings).values({ userId, showJobs: on, updatedAt: now }).onConflictDoUpdate({ target: userSettings.userId, set: { showJobs: on, updatedAt: now } });
      return;
    case "log":
      await db.insert(userSettings).values({ userId, showLog: on, updatedAt: now }).onConflictDoUpdate({ target: userSettings.userId, set: { showLog: on, updatedAt: now } });
      return;
    case "plan":
      await db.insert(userSettings).values({ userId, showPlan: on, updatedAt: now }).onConflictDoUpdate({ target: userSettings.userId, set: { showPlan: on, updatedAt: now } });
      return;
  }
}

/**
 * Scaler on or off. On only works once the section is unlocked (the access code, or the owner's
 * row); returns false and changes nothing otherwise. The database refuses it too
 * (user_settings_scaler_unlocked).
 */
export async function setScaler(userId: string, db: Db, on: boolean, now = new Date()): Promise<boolean> {
  checkUserId(userId);
  if (!on) {
    await db.insert(userSettings).values({ userId, showScaler: false, updatedAt: now }).onConflictDoUpdate({ target: userSettings.userId, set: { showScaler: false, updatedAt: now } });
    return true;
  }
  const rows = await db
    .update(userSettings)
    .set({ showScaler: true, updatedAt: now })
    .where(and(eq(userSettings.userId, userId), sql`${userSettings.scalerUnlockedAt} is not null`))
    .returning({ on: userSettings.showScaler });
  return rows.length > 0;
}

/**
 * Saves the weekly goal (M5b): a number creates the row on first save (the defaults for everything
 * else, like the section switches); null turns it off and never creates a row, so turning off a goal
 * that was never set leaves the user on the default sections. The caller has validated `goal`
 * (lib/weekly-goal.ts); the database refuses anything else (user_settings_weekly_goal). Returns the
 * goal as now stored.
 */
export async function setWeeklyGoal(userId: string, db: Db, goal: number | null, now = new Date()): Promise<number | null> {
  checkUserId(userId);
  if (goal === null) {
    await db.update(userSettings).set({ weeklyGoal: null, updatedAt: now }).where(eq(userSettings.userId, userId));
    return null;
  }
  const rows = await db
    .insert(userSettings)
    .values({ userId, weeklyGoal: goal, updatedAt: now })
    .onConflictDoUpdate({ target: userSettings.userId, set: { weeklyGoal: goal, updatedAt: now } })
    .returning({ weeklyGoal: userSettings.weeklyGoal });
  return rows[0]?.weeklyGoal ?? null;
}

/**
 * Saves the user's time zone (M5c), an IANA name the caller has checked (lib/time-zone.ts
 * offeredZoneOrNull). A first save creates the row with the defaults for everything else. Returns
 * the zone as now stored.
 */
export async function setTimeZone(userId: string, db: Db, zone: string, now = new Date()): Promise<string | null> {
  checkUserId(userId);
  const rows = await db
    .insert(userSettings)
    .values({ userId, timeZone: zone, updatedAt: now })
    .onConflictDoUpdate({ target: userSettings.userId, set: { timeZone: zone, updatedAt: now } })
    .returning({ timeZone: userSettings.timeZone });
  return rows[0]?.timeZone ?? null;
}

/**
 * The statement that makes the owner's row (every section on and Scaler unlocked), keeping any
 * choices already made. Not run here: ensureOwnerSettings runs it alone, and lib/plan-db.ts runs it
 * in the same transaction as a carry-over answer, so the answer can't create the row with the
 * new-user defaults.
 */
export function ownerSettingsStatement(userId: string, db: Db, now = new Date()): SQL {
  checkUserId(userId);
  return db
    .insert(userSettings)
    .values({ userId, showReading: true, showScaler: true, showCerts: true, showProjects: true, showCareer: true, showJobs: true, showLog: true, showPlan: true, scalerUnlockedAt: now, updatedAt: now })
    .onConflictDoUpdate({ target: userSettings.userId, set: { scalerUnlockedAt: sql`coalesce(${userSettings.scalerUnlockedAt}, excluded."scaler_unlocked_at")` } })
    .getSQL();
}

/** The owner's row: every section on and Scaler unlocked. Keeps any choices already made. */
export async function ensureOwnerSettings(userId: string, db: Db, now = new Date()): Promise<void> {
  checkUserId(userId);
  await db.execute(ownerSettingsStatement(userId, db, now));
}

/** Wrong access-code tries allowed per user per hour (M4-DESIGN 10.2). */
/** Kept in lib/access-types.ts, so the audit log can say "try 2 of 5". */
export { SCALER_TRIES_PER_HOUR };

/**
 * Takes one access-code try from the user's allowance, atomically: returns the try's number in the
 * current hour, or null when the user has used all of them (nothing is counted then). A correct code
 * resets the count (unlockScaler).
 */
export async function takeScalerTry(userId: string, db: Db): Promise<number | null> {
  checkUserId(userId);
  await db.execute(sql`insert into "user_settings" ("user_id") values (${userId}) on conflict ("user_id") do nothing`);
  const result = (await db.execute(sql`
    update "user_settings" set
      "scaler_attempts" = case when "scaler_attempts_since" is null or "scaler_attempts_since" < now() - interval '1 hour' then 1 else "scaler_attempts" + 1 end,
      "scaler_attempts_since" = case when "scaler_attempts_since" is null or "scaler_attempts_since" < now() - interval '1 hour' then now() else "scaler_attempts_since" end
    where "user_id" = ${userId}
      and ("scaler_attempts_since" is null or "scaler_attempts_since" < now() - interval '1 hour' or "scaler_attempts" < ${SCALER_TRIES_PER_HOUR})
    returning "scaler_attempts"`)) as unknown as { rows: { scaler_attempts: number | string }[] };
  const row = result.rows[0];
  return row ? Number(row.scaler_attempts) : null;
}

/** A correct code: unlock Scaler, switch it on and clear the tries. Keeps the first unlock time. */
export async function unlockScaler(userId: string, db: Db, now = new Date()): Promise<void> {
  checkUserId(userId);
  await db
    .update(userSettings)
    .set({ scalerUnlockedAt: sql`coalesce(${userSettings.scalerUnlockedAt}, ${now.toISOString()}::timestamptz)`, showScaler: true, scalerAttempts: 0, scalerAttemptsSince: null, updatedAt: now })
    .where(eq(userSettings.userId, userId));
}

// ---- The welcome tour (M11): its own table, user_tour, never user_settings (a settings row
// freezes a person's sections, so closing the tour must not make one).

export interface TourFacts {
  /** user_tour.seen_at (null without a row: not seen). */
  tourSeenAt: Date | null;
  /** user_tour.banner_dismissed_at (null without a row). */
  tourBannerDismissedAt: Date | null;
  /** At least one unrevoked export key. */
  hasExportKey: boolean;
}

/** What the tour needs from the database (lib/tour.ts turns it into the tour's state). Reads only. */
export async function readTourFacts(userId: string, db: Db): Promise<TourFacts> {
  checkUserId(userId);
  const [tour, keys] = await Promise.all([
    db
      .select({ tourSeenAt: userTour.seenAt, tourBannerDismissedAt: userTour.bannerDismissedAt })
      .from(userTour)
      .where(eq(userTour.userId, userId))
      .limit(1),
    db
      .select({ id: exportToken.id })
      .from(exportToken)
      .where(and(eq(exportToken.userId, userId), isNull(exportToken.revokedAt)))
      .limit(1),
  ]);
  return { tourSeenAt: tour[0]?.tourSeenAt ?? null, tourBannerDismissedAt: tour[0]?.tourBannerDismissedAt ?? null, hasExportKey: keys.length > 0 };
}

export interface TourMarks {
  tourSeenAt: Date | null;
  tourBannerDismissedAt: Date | null;
}

/**
 * The tour was closed (any way): sets seen_at and banner_dismissed_at to `now`, each only where it
 * is still null, in one statement (an upsert into user_tour). Never changes a date already set.
 * Returns the dates as now stored.
 */
export async function markTourSeen(userId: string, db: Db, now = new Date()): Promise<TourMarks> {
  checkUserId(userId);
  const rows = await db
    .insert(userTour)
    .values({ userId, seenAt: now, bannerDismissedAt: now })
    .onConflictDoUpdate({
      target: userTour.userId,
      set: {
        seenAt: sql`coalesce(${userTour.seenAt}, excluded."seen_at")`,
        bannerDismissedAt: sql`coalesce(${userTour.bannerDismissedAt}, excluded."banner_dismissed_at")`,
      },
    })
    .returning({ tourSeenAt: userTour.seenAt, tourBannerDismissedAt: userTour.bannerDismissedAt });
  return rows[0] ?? { tourSeenAt: null, tourBannerDismissedAt: null };
}

/**
 * The one-time "New" banner was dismissed ("No thanks", or "Take the tour" from it): sets
 * banner_dismissed_at to `now` only if it is null, in one statement. Never touches seen_at.
 * Returns the dates as now stored.
 */
export async function dismissTourBanner(userId: string, db: Db, now = new Date()): Promise<TourMarks> {
  checkUserId(userId);
  const rows = await db
    .insert(userTour)
    .values({ userId, bannerDismissedAt: now })
    .onConflictDoUpdate({
      target: userTour.userId,
      set: { bannerDismissedAt: sql`coalesce(${userTour.bannerDismissedAt}, excluded."banner_dismissed_at")` },
    })
    .returning({ tourSeenAt: userTour.seenAt, tourBannerDismissedAt: userTour.bannerDismissedAt });
  return rows[0] ?? { tourSeenAt: null, tourBannerDismissedAt: null };
}

// ---- Claude export keys

export interface ExportKeyRow {
  id: string;
  createdAt: Date;
  lastUsedAt: Date | null;
  /** M10: the key may also add to the learning log (POST /api/log). Set when made, never changed. */
  canWriteLog: boolean;
}

/** Keys a user may hold at once. */
export const EXPORT_KEYS_MAX = 5;

/** The user's keys that still work, oldest first. Never the hash. */
export async function listExportKeys(userId: string, db: Db): Promise<ExportKeyRow[]> {
  checkUserId(userId);
  return db
    .select({ id: exportToken.id, createdAt: exportToken.createdAt, lastUsedAt: exportToken.lastUsedAt, canWriteLog: exportToken.canWriteLog })
    .from(exportToken)
    .where(and(eq(exportToken.userId, userId), isNull(exportToken.revokedAt)))
    .orderBy(asc(exportToken.createdAt));
}

/**
 * Stores a new key's hash, unless the user already has EXPORT_KEYS_MAX working keys (then null).
 * Exact even when two keys are made at once: the count and the insert run under a lock for this
 * user (a transaction-scoped advisory lock; lib/places.ts runLocked explains why a single statement
 * isn't enough). `canWriteLog` (M10, off unless asked for) lets the key also add to the learning
 * log; it is set here once and never changed.
 */
export async function addExportKey(userId: string, db: Db, tokenHash: string, canWriteLog = false): Promise<ExportKeyRow | null> {
  checkUserId(userId);
  const rows = await runLocked<{ id: string; created_ms: number | string; can_write_log: boolean }>(
    db,
    sql`
    insert into "export_token" ("user_id", "token_hash", "can_write_log")
    select ${userId}, ${tokenHash}, ${canWriteLog === true}::boolean
    where (select count(*) from "export_token" where "user_id" = ${userId} and "revoked_at" is null) < ${EXPORT_KEYS_MAX}
    returning "id", (extract(epoch from "created_at") * 1000)::float8 as created_ms, "can_write_log"`,
    sql`select pg_advisory_xact_lock(7243, hashtext(${userId}))`,
  );
  const row = rows[0];
  return row ? { id: row.id, createdAt: new Date(Number(row.created_ms)), lastUsedAt: null, canWriteLog: row.can_write_log } : null;
}

/** Revokes one of the user's keys. False when it isn't theirs or was already revoked. */
export async function revokeExportKey(userId: string, db: Db, keyId: string, now = new Date()): Promise<boolean> {
  checkUserId(userId);
  const rows = await db
    .update(exportToken)
    .set({ revokedAt: now })
    .where(and(eq(exportToken.userId, userId), eq(exportToken.id, keyId), isNull(exportToken.revokedAt)))
    .returning({ id: exportToken.id });
  return rows.length > 0;
}
