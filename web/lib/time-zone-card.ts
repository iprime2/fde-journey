// The Settings card "Time zone" (M5c, design spec 10.11.2): its copy and the rule for when it offers
// this device's zone. Pure, no browser or server code, so the card
// (components/settings/TimeZoneCard.tsx) and the unit tests share them. The server checks the zone
// again (setTimeZone) and has the last word.
import { TIME_ZONE_INVALID, type TimeZone, type ZoneOptions, canonicalZone, zoneName } from "./time-zone";

/** The card's `id`. Nothing links to it yet (design spec 10.11.2). */
export const TIME_ZONE_ANCHOR = "time-zone";

export const ZONE_COPY = {
  title: "Time zone",
  intro:
    "Your days and weeks start at midnight in this time zone. Today on Home, the weeks on Insights, your weekly goal and the days left in countdowns all follow it. Scaler class times stay in India Standard Time (IST).",
  history: "Past activity is counted in the zone you choose now, so a change can move something you did earlier into the next or previous day or week.",
  label: "Time zone",
  hint: "In brackets: the difference from UTC (the world's reference time) today. In some zones it changes when the clocks go forward or back.",
  save: "Save time zone",
  saving: "Saving…",
  useDevice: "Use this device's time zone",
  /** The same words as the server's. */
  invalid: TIME_ZONE_INVALID,
} as const;

/** "Saved. Your time zone is London (Europe/London)." */
export const zoneSavedLine = (zone: TimeZone) => `Saved. Your time zone is ${zoneName(zone)}.`;

/** "Couldn't save your time zone. It's still India (Asia/Kolkata). Check your connection and try again." */
export const zoneSaveFailedLine = (saved: TimeZone) =>
  `Couldn't save your time zone. It's still ${zoneName(saved)}. Check your connection and try again.`;

/** "This device is set to London (Europe/London)." */
export const deviceLine = (zone: TimeZone) => `This device is set to ${zoneName(zone)}.`;

/** "London (Europe/London) is selected but not saved yet." */
export const deviceSelectedLine = (zone: TimeZone) => `${zoneName(zone)} is selected but not saved yet.`;

/** Every zone id in the list the server sent. */
export const optionIds = (options: ZoneOptions): Set<TimeZone> =>
  new Set([options.utc.id, ...options.groups.flatMap((g) => g.options.map((o) => o.id))]);

/**
 * The device's zone to offer, or null (design spec 10.11.2, "The device line"): the browser's zone
 * by today's name ("Asia/Calcutta" is India), when it is on the server's list and is neither the
 * saved zone nor the one selected now.
 */
export function deviceSuggestion(device: string | null | undefined, ids: ReadonlySet<TimeZone>, saved: TimeZone, selected: TimeZone): TimeZone | null {
  const zone = canonicalZone(device);
  if (zone === null || !ids.has(zone) || zone === saved || zone === selected) return null;
  return zone;
}
