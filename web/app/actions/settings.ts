"use server";
// Settings actions (design spec 5, /settings): section switches, the weekly goal (M5b), the time zone (M5c), the Scaler
// access code, Claude export keys and "Download my data". Every action takes the user from the server session first
// (requireUser; waitlisted users are refused), validates its input, and touches only that user's
// rows (lib/settings-db.ts). Results are typed (lib/action-result.ts).
//
//   const result = await setSectionVisible("projects", true);
//   if (result.ok) applySections(result.value);
import { revalidatePath } from "next/cache";
import { getDb } from "@/db/client";
import { SWITCHABLE_SECTIONS, type SectionChoices, type SwitchableSection } from "@/lib/access-types";
import { normaliseAccessCode, verifyAccessCode } from "@/lib/access-code";
import { type ActionResult, fail, invalid, ok } from "@/lib/action-result";
import { touchActivity } from "@/lib/activity";
import { hashExportKey, newExportKey } from "@/lib/export-token";
import { requireUser } from "@/lib/session";
import { TIME_ZONE_INVALID, type TimeZone, offeredZoneOrNull } from "@/lib/time-zone";
import { type WeeklyGoal, parseWeeklyGoal } from "@/lib/weekly-goal";
import { auditScalerCodeFailure, buildMyData, myDataFileName, readScalerCodeHash, sectionSettingsFor } from "@/lib/settings";
import {
  EXPORT_KEYS_MAX,
  SCALER_TRIES_PER_HOUR,
  addExportKey,
  ensureOwnerSettings,
  revokeExportKey as revokeKey,
  setScaler,
  setSection,
  setTimeZone as saveTimeZone,
  setWeeklyGoal as saveWeeklyGoal,
  takeScalerTry,
  unlockScaler,
} from "@/lib/settings-db";
import { guarded } from "./guard";

const isSwitchable = (value: unknown): value is SwitchableSection => typeof value === "string" && (SWITCHABLE_SECTIONS as readonly string[]).includes(value);

/**
 * Shows or hides a section (Roadmap can't be hidden). Scaler can be switched on only once it is
 * unlocked: otherwise "invalid". Returns the sections as now saved.
 */
export async function setSectionVisible(section: SwitchableSection, on: boolean): Promise<ActionResult<SectionChoices>> {
  return guarded("Saving a section choice", async () => {
    const me = await requireUser({ onSignedOut: "throw" });
    if (!isSwitchable(section)) return invalid("Roadmap is always on.", "section");
    if (typeof on !== "boolean") return invalid("Couldn't save this change.", "on");
    const db = await getDb();
    // The owner's row starts with every section on (and Scaler unlocked), not the new-user
    // defaults, so make it before the first change.
    if (me.isSuperAdmin) await ensureOwnerSettings(me.userId, db);
    if (section === "scaler") {
      if (!(await setScaler(me.userId, db, on))) return invalid("Enter the Scaler access code first.", "section");
    } else {
      await setSection(me.userId, db, section, on);
    }
    await touchActivity(db, me.userId);
    revalidatePath("/", "layout");
    return ok((await sectionSettingsFor(db, me.userId, me.isSuperAdmin)).sections);
  });
}

/**
 * Sets the weekly goal (M5b): a whole number from 1 to 50 items a week, or null to turn it off.
 * Anything else (a string, a fraction, NaN, out of range) is "invalid" with a plain-English message
 * and changes nothing. A first goal creates the user's settings row, like a section switch. No audit
 * row: it is the person's own setting. Returns the goal as now saved.
 *
 *   const result = await setWeeklyGoal(8);      // { ok: true, value: { weeklyGoal: 8 } }
 *   const off = await setWeeklyGoal(null);      // { ok: true, value: { weeklyGoal: null } }
 */
export async function setWeeklyGoal(goal: unknown): Promise<ActionResult<{ weeklyGoal: WeeklyGoal }>> {
  return guarded("Saving the weekly goal", async () => {
    const me = await requireUser({ onSignedOut: "throw" });
    const parsed = parseWeeklyGoal(goal);
    if (!parsed.ok) return invalid(parsed.message, "goal");
    const db = await getDb();
    // As for the section switches: the owner's row starts with every section on (and Scaler
    // unlocked), not the new-user defaults, so make it before a first goal creates the row.
    if (me.isSuperAdmin && parsed.goal !== null) await ensureOwnerSettings(me.userId, db);
    const weeklyGoal = await saveWeeklyGoal(me.userId, db, parsed.goal);
    await touchActivity(db, me.userId);
    revalidatePath("/", "layout");
    return ok({ weeklyGoal });
  });
}

/**
 * Sets the person's time zone (M5c): an IANA name from the offered list (lib/time-zone.ts), old
 * aliases saved under today's name ("Asia/Calcutta" as "Asia/Kolkata"). Anything else is "invalid"
 * and changes nothing. A first choice creates the user's settings row, like a section switch. No
 * audit row: it is the person's own setting. Every page's dates follow it, so the whole app is
 * revalidated. Returns the zone as now saved.
 *
 *   const result = await setTimeZone("Europe/London"); // { ok: true, value: { timeZone: "Europe/London" } }
 */
export async function setTimeZone(zone: unknown): Promise<ActionResult<{ timeZone: TimeZone }>> {
  return guarded("Saving the time zone", async () => {
    const me = await requireUser({ onSignedOut: "throw" });
    const checked = offeredZoneOrNull(zone);
    if (checked === null) return invalid(TIME_ZONE_INVALID, "timeZone");
    const db = await getDb();
    // As for the section switches: the owner's row starts with every section on (and Scaler
    // unlocked), not the new-user defaults, so make it before a first choice creates the row.
    if (me.isSuperAdmin) await ensureOwnerSettings(me.userId, db);
    const saved = await saveTimeZone(me.userId, db, checked);
    await touchActivity(db, me.userId);
    revalidatePath("/", "layout");
    return ok({ timeZone: saved ?? checked });
  });
}

/**
 * Unlocks the Scaler section with the access code, and switches it on. Five tries an hour; each
 * wrong one is counted in the audit log (never the code).
 */
export async function unlockScalerSection(code: string): Promise<ActionResult<{ sections: SectionChoices }>> {
  return guarded("Checking the Scaler access code", async () => {
    const me = await requireUser({ onSignedOut: "throw" });
    const db = await getDb();
    if (me.isSuperAdmin) {
      await ensureOwnerSettings(me.userId, db);
    } else {
      const clean = normaliseAccessCode(code);
      if (!clean) return invalid("That code isn't right.", "code");
      const stored = await readScalerCodeHash(db);
      if (!stored) return fail({ code: "not-found", message: "There's no Scaler access code yet. Ask the owner for one." });
      const tryNumber = await takeScalerTry(me.userId, db);
      if (tryNumber === null) return fail({ code: "rate-limited", message: "Too many tries. Try again in an hour." });
      if (!(await verifyAccessCode(clean, stored))) {
        await auditScalerCodeFailure(db, me.userId, tryNumber);
        const left = SCALER_TRIES_PER_HOUR - tryNumber;
        return invalid(left > 0 ? `That code isn't right. ${left} ${left === 1 ? "try" : "tries"} left this hour.` : "That code isn't right. Try again in an hour.", "code");
      }
      await unlockScaler(me.userId, db);
    }
    await touchActivity(db, me.userId);
    revalidatePath("/", "layout");
    return ok({ sections: (await sectionSettingsFor(db, me.userId, me.isSuperAdmin)).sections });
  });
}

/**
 * A new Claude export key. `key` is shown once and never again (only its hash is kept).
 * `canWriteLog` (M10, design spec 13.2: the "Can add to my learning log" checkbox, off unless
 * ticked) lets the key also add to the learning log through POST /api/log; it is set now and can
 * never be changed (make a new key instead). It can be set while the Log section is off: the
 * endpoint refuses writes until the section is on.
 *
 *   const r = await createExportKey({ canWriteLog: true });
 */
export async function createExportKey(options?: { canWriteLog?: boolean }): Promise<ActionResult<{ id: string; key: string; createdAt: string; canWriteLog: boolean }>> {
  return guarded("Creating an export key", async () => {
    const me = await requireUser({ onSignedOut: "throw" });
    const canWriteLog = options === undefined || options === null ? false : (options as { canWriteLog?: unknown }).canWriteLog;
    if (canWriteLog !== undefined && typeof canWriteLog !== "boolean") return invalid("Couldn't create the key. Reload the page and try again.", "canWriteLog");
    const key = newExportKey();
    const row = await addExportKey(me.userId, await getDb(), hashExportKey(key), canWriteLog === true);
    if (!row) return invalid(`You already have ${EXPORT_KEYS_MAX} keys. Revoke one first.`);
    revalidatePath("/settings");
    return ok({ id: row.id, key, createdAt: row.createdAt.toISOString(), canWriteLog: row.canWriteLog });
  });
}

const KEY_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Revokes one of the user's own export keys. Another user's key id is "not-found". */
export async function revokeExportKey(keyId: string): Promise<ActionResult<{ revoked: true }>> {
  return guarded("Revoking an export key", async () => {
    const me = await requireUser({ onSignedOut: "throw" });
    if (typeof keyId !== "string" || !KEY_ID.test(keyId)) return fail({ code: "not-found", message: "That key isn't there any more." });
    if (!(await revokeKey(me.userId, await getDb(), keyId))) return fail({ code: "not-found", message: "That key isn't there any more." });
    revalidatePath("/settings");
    return ok({ revoked: true });
  });
}

/**
 * "Download my data": the user's profile (name and GitHub username), section choices and weekly goal, progress
 * (ticks, notes, links, Weekly notes), activity history, suggestions (M6c), job applications with their stage
 * history (M8a) and the learning log (M10), as pretty-printed JSON. Save `json`
 * as `fileName`.
 */
export async function downloadMyData(): Promise<ActionResult<{ fileName: string; json: string }>> {
  return guarded("Preparing a data download", async () => {
    const me = await requireUser({ onSignedOut: "throw" });
    const now = new Date();
    const data = await buildMyData(await getDb(), me.userId, me.isSuperAdmin, now);
    return ok({ fileName: myDataFileName(data.settings.timeZone, now), json: JSON.stringify(data, null, 2) });
  });
}
