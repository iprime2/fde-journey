// Dates for the journey, worked out in a given time zone whatever zone the server or browser runs
// in: the person's own (M5c, lib/time-zone.ts; India until they choose), or India Standard Time
// (Asia/Kolkata) for what is India's by nature (Scaler class times, Admin pages). IST is UTC+05:30
// all year with no daylight saving, so its fixed offset is exact and a fast path; any other zone
// uses the runtime's time-zone rules. Every function here is pure: pass the current time in as
// epoch ms.
import { type TimeZone, wallTimeAsUtcMs, zoneOffsetMs } from "./time-zone";

export const TIME_ZONE = "Asia/Kolkata";

const IST_OFFSET_MS = (5 * 60 + 30) * 60_000;
const DAY_MS = 86_400_000;
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"] as const;

export interface IstClock {
  /** Calendar date in IST, "YYYY-MM-DD". */
  date: string;
  /** 0 = Sunday ... 6 = Saturday. */
  weekday: number;
  /** Minutes since midnight IST. */
  minutes: number;
}

/** What a wall clock in `zone` shows at the given instant (the same shape as IstClock). */
export function zonedClock(nowMs: number, zone: TimeZone): IstClock {
  const shifted = new Date(zone === TIME_ZONE ? nowMs + IST_OFFSET_MS : wallTimeAsUtcMs(nowMs, zone));
  return {
    date: shifted.toISOString().slice(0, 10),
    weekday: shifted.getUTCDay(),
    minutes: shifted.getUTCHours() * 60 + shifted.getUTCMinutes(),
  };
}

/** What a wall clock in India shows at the given instant. */
export const istClock = (nowMs: number): IstClock => zonedClock(nowMs, TIME_ZONE);

/** The date in `zone` at the instant, "YYYY-MM-DD". */
export const dateIn = (ms: number, zone: TimeZone) => zonedClock(ms, zone).date;

/** Today's date in IST, "YYYY-MM-DD". */
export const istDate = (nowMs: number) => istClock(nowMs).date;

function parseIso(iso: string): Date {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

const toIso = (d: Date) => d.toISOString().slice(0, 10);

export const addDays = (iso: string, days: number) => toIso(new Date(parseIso(iso).getTime() + days * DAY_MS));

// ---- Weeks and months (insights, M5-DESIGN "Rules"). Weeks start on Monday at 00:00 in the
// person's zone (in IST: Sunday 18:30 UTC).

/** The Monday that starts the week holding the date `dayIso` ("YYYY-MM-DD"), in whatever zone it was read. */
export function weekStartOf(dayIso: string): string {
  const weekday = parseIso(dayIso).getUTCDay();
  return addDays(dayIso, -((weekday + 6) % 7));
}

/** The IST week of an instant: its Monday, "YYYY-MM-DD". */
export const istWeekStart = (ms: number) => weekStartOf(istDate(ms));

/** The IST month of an instant, "YYYY-MM". */
export const istMonth = (ms: number) => istDate(ms).slice(0, 7);

/** The instant (epoch ms) when the IST date `dayIso` begins: 00:00 IST, 18:30 UTC the day before. */
export const istDayStartMs = (dayIso: string) => parseIso(dayIso).getTime() - IST_OFFSET_MS;

/**
 * The instant (epoch ms) when the date `dayIso` begins in `zone`: its first instant. That is 00:00,
 * or, on the rare day a zone's clocks skip midnight (daylight saving starting at 00:00), the moment
 * they jump (01:00). When clocks fall back across midnight, the first of the two midnights.
 */
export function dayStartMsIn(dayIso: string, zone: TimeZone): number {
  if (zone === TIME_ZONE) return istDayStartMs(dayIso);
  const wall = parseIso(dayIso).getTime();
  // Midnight under each offset the zone has around that day; the earliest that falls on the day wins.
  const offsets = new Set([-DAY_MS, 0, DAY_MS].map((d) => zoneOffsetMs(wall + d, zone)));
  for (const o of [...offsets]) offsets.add(zoneOffsetMs(wall - o, zone));
  const onTheDay = [...offsets].map((o) => wall - o).filter((ms) => dateIn(ms, zone) === dayIso && dateIn(ms - 1000, zone) < dayIso);
  if (onTheDay.length > 0) return Math.min(...onTheDay);
  // Not expected (every offset is within a day); fall back to midnight under today's offset.
  return wall - zoneOffsetMs(wall, zone);
}

/** Whole days from `fromIso` to `toIso` (negative when `toIso` is earlier). */
export const daysBetween = (fromIso: string, toIsoDate: string) =>
  Math.round((parseIso(toIsoDate).getTime() - parseIso(fromIso).getTime()) / DAY_MS);

/** "30 Nov" */
export function formatDayMonth(iso: string): string {
  const d = parseIso(iso);
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`;
}

/** "15 Feb 2027" */
export const formatDate = (iso: string) => `${formatDayMonth(iso)} ${parseIso(iso).getUTCFullYear()}`;

/** "Mon 30 Nov" */
export const formatWeekdayDate = (iso: string) => `${WEEKDAYS[parseIso(iso).getUTCDay()]} ${formatDayMonth(iso)}`;

/** "24 Nov – 1 Dec 2026", or "23 Dec 2026 – 5 Jan 2027" when the range crosses a year. */
export function formatRange(startIso: string, endIso: string): string {
  const sameYear = parseIso(startIso).getUTCFullYear() === parseIso(endIso).getUTCFullYear();
  return `${sameYear ? formatDayMonth(startIso) : formatDate(startIso)} – ${formatDate(endIso)}`;
}

/** "10–16 Feb" within one month, else "27 Jan – 9 Feb": a short range for a chip (M23, design spec 23.9). */
export function formatShortRange(startIso: string, endIso: string): string {
  const a = parseIso(startIso);
  const b = parseIso(endIso);
  return a.getUTCMonth() === b.getUTCMonth() && a.getUTCFullYear() === b.getUTCFullYear()
    ? `${a.getUTCDate()}–${formatDayMonth(endIso)}`
    : `${formatDayMonth(startIso)} – ${formatDayMonth(endIso)}`;
}

const hhmm = (minutes: number) =>
  `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;

export interface ClassSchedule {
  weekdays: readonly number[];
  startMinutes: number;
  endMinutes: number;
}

/**
 * "In class now (until 11:30 IST)", "Today, 09:00 IST" or "Mon 30 Nov, 09:00 IST".
 * A class has ended at its end minute exactly, so 11:30 already points at the next class.
 * `dated`: always the last form. "Today" is India's day, which can be the person's tomorrow.
 */
export function nextClassLabel(nowMs: number, schedule: ClassSchedule, { dated = false }: { dated?: boolean } = {}): string {
  const now = istClock(nowMs);
  for (let ahead = 0; ahead < 8; ahead++) {
    if (!schedule.weekdays.includes((now.weekday + ahead) % 7)) continue;
    if (ahead === 0) {
      if (now.minutes >= schedule.endMinutes) continue;
      if (!dated) return now.minutes >= schedule.startMinutes ? `In class now (until ${hhmm(schedule.endMinutes)} IST)` : `Today, ${hhmm(schedule.startMinutes)} IST`;
    }
    return `${formatWeekdayDate(addDays(now.date, ahead))}, ${hhmm(schedule.startMinutes)} IST`;
  }
  return "–";
}

/** " · on now", " · ended" or "" before it starts. On from the start minute; ended at the end minute exactly. */
export function classStateText(nowMs: number, c: { startMs: number; endMs: number }): string {
  if (nowMs < c.startMs) return "";
  return nowMs < c.endMs ? " · on now" : " · ended";
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

/** "15 Feb 2027 · 82 days left", "Today" or "15 Feb 2027 (passed)". */
export function countdownLabel(todayIso: string, targetIso: string): string {
  const days = daysBetween(todayIso, targetIso);
  if (days > 0) return `${formatDate(targetIso)} · ${plural(days, "day")} left`;
  if (days === 0) return "Today";
  return `${formatDate(targetIso)} (passed)`;
}

/** Short form for the sidebar: "82 days left", "today" or "passed". */
export function daysLeftLabel(todayIso: string, targetIso: string): string {
  const days = daysBetween(todayIso, targetIso);
  if (days > 0) return `${plural(days, "day")} left`;
  return days === 0 ? "today" : "passed";
}

/** True when `todayIso` falls in the seven days that start on `weekStartIso`. */
export function isInWeek(todayIso: string, weekStartIso: string): boolean {
  const d = daysBetween(weekStartIso, todayIso);
  return d >= 0 && d < 7;
}

/**
 * Milliseconds from `nowMs` until the next midnight in India (00:00 IST), when "today" changes.
 * Exactly at midnight it returns a full day.
 */
export function msUntilNextIstMidnight(nowMs: number): number {
  const sinceMidnight = (nowMs + IST_OFFSET_MS) % DAY_MS;
  return DAY_MS - sinceMidnight;
}

/**
 * Milliseconds from `nowMs` until the date changes in `zone` (the start of tomorrow there). Exactly
 * at the start of a day it returns that whole day's length (23 to 25 hours where daylight saving changes).
 */
export function msUntilNextMidnightIn(nowMs: number, zone: TimeZone): number {
  if (zone === TIME_ZONE) return msUntilNextIstMidnight(nowMs);
  return dayStartMsIn(addDays(dateIn(nowMs, zone), 1), zone) - nowMs;
}
