// M5c: time-zone names (lib/time-zone.ts) and the zone-aware date functions (lib/dates.ts).
import { describe, expect, it } from "vitest";
import { addDays, dateIn, dayStartMsIn, istDayStartMs, msUntilNextIstMidnight, msUntilNextMidnightIn, zonedClock } from "@/lib/dates";
import {
  DEFAULT_TIME_ZONE,
  canonicalZone,
  offeredZoneOrNull,
  offeredZones,
  zoneCity,
  zoneOffsetLabel,
  zoneOrDefault,
  zoneOffsetMs,
  zoneRegion,
} from "@/lib/time-zone";

const at = (isoUtc: string) => Date.parse(isoUtc);
const HOUR = 3_600_000;

describe("time-zone names", () => {
  it("defaults to India", () => {
    expect(DEFAULT_TIME_ZONE).toBe("Asia/Kolkata");
    expect(zoneOrDefault(null)).toBe("Asia/Kolkata");
    expect(zoneOrDefault(undefined)).toBe("Asia/Kolkata");
    expect(zoneOrDefault("Not/AZone")).toBe("Asia/Kolkata");
    expect(zoneOrDefault("Europe/London")).toBe("Europe/London");
  });

  it("saves old aliases under today's name", () => {
    expect(canonicalZone("Asia/Calcutta")).toBe("Asia/Kolkata");
    expect(canonicalZone("Asia/Katmandu")).toBe("Asia/Kathmandu");
    expect(canonicalZone("Europe/Kiev")).toBe("Europe/Kyiv");
    expect(zoneOrDefault("Asia/Calcutta")).toBe("Asia/Kolkata");
  });

  it("refuses anything that isn't a zone name", () => {
    for (const bad of ["", "Asia", "asia/kolkata", "Mars/Olympus_Mons", "Europe/London; drop table", "../etc/passwd", "+05:30", "Europe/" + "x".repeat(80), 42, null, undefined, {}]) {
      expect(canonicalZone(bad), String(bad)).toBeNull();
      expect(offeredZoneOrNull(bad), String(bad)).toBeNull();
    }
  });

  it("offers UTC first, then every zone once, by today's name, sorted", () => {
    const zones = offeredZones();
    expect(zones[0]).toBe("UTC");
    expect(new Set(zones).size).toBe(zones.length);
    expect(zones).toContain("Asia/Kolkata");
    expect(zones).toContain("Europe/London");
    expect(zones).not.toContain("Asia/Calcutta");
    const rest = zones.slice(1);
    expect(rest).toEqual([...rest].sort());
    for (const z of zones) expect(canonicalZone(z)).toBe(z);
    expect(offeredZoneOrNull("Asia/Calcutta")).toBe("Asia/Kolkata");
    expect(offeredZoneOrNull("UTC")).toBe("UTC");
  });

  it("names cities and regions for people", () => {
    expect(zoneCity("Europe/London")).toBe("London");
    expect(zoneCity("America/Argentina/Buenos_Aires")).toBe("Buenos Aires");
    expect(zoneCity("UTC")).toBe("UTC");
    expect(zoneRegion("America/Argentina/Buenos_Aires")).toBe("America");
    expect(zoneRegion("UTC")).toBe("UTC");
  });

  it("labels the offset now, with a real minus sign", () => {
    expect(zoneOffsetLabel("Asia/Kolkata", at("2026-07-01T00:00:00Z"))).toBe("UTC+05:30");
    expect(zoneOffsetLabel("Asia/Kathmandu", at("2026-07-01T00:00:00Z"))).toBe("UTC+05:45");
    expect(zoneOffsetLabel("America/New_York", at("2026-07-01T00:00:00Z"))).toBe("UTC−04:00");
    expect(zoneOffsetLabel("America/New_York", at("2026-12-01T00:00:00Z"))).toBe("UTC−05:00");
    expect(zoneOffsetLabel("UTC", at("2026-07-01T00:00:00Z"))).toBe("UTC+00:00");
  });
});

describe("zone-aware dates", () => {
  it("reads the wall clock in the zone", () => {
    // 2026-11-30 03:30 UTC: Monday 09:00 in India, Sunday 22:30 in New York.
    expect(zonedClock(at("2026-11-30T03:30:00Z"), "Asia/Kolkata")).toEqual({ date: "2026-11-30", weekday: 1, minutes: 9 * 60 });
    expect(zonedClock(at("2026-11-30T03:30:00Z"), "America/New_York")).toEqual({ date: "2026-11-29", weekday: 0, minutes: 22 * 60 + 30 });
    expect(zonedClock(at("2026-11-30T03:30:00Z"), "Asia/Kathmandu")).toEqual({ date: "2026-11-30", weekday: 1, minutes: 9 * 60 + 15 });
    expect(dateIn(at("2026-11-30T23:59:59Z"), "UTC")).toBe("2026-11-30");
  });

  it("agrees with the fixed IST offset, which stays the fast path", () => {
    for (const day of ["2026-01-01", "2026-03-29", "2026-11-26", "2027-02-15"]) {
      expect(dayStartMsIn(day, "Asia/Kolkata")).toBe(istDayStartMs(day));
      expect(dayStartMsIn(day, "Asia/Calcutta")).toBe(istDayStartMs(day));
    }
    const now = at("2026-11-30T12:34:56Z");
    expect(msUntilNextMidnightIn(now, "Asia/Kolkata")).toBe(msUntilNextIstMidnight(now));
  });

  it("starts days by the zone's rules, daylight saving included", () => {
    expect(dayStartMsIn("2026-07-01", "Europe/London")).toBe(at("2026-06-30T23:00:00Z"));
    expect(dayStartMsIn("2026-12-01", "Europe/London")).toBe(at("2026-12-01T00:00:00Z"));
    // New York springs forward at 02:00 on Sunday 8 March 2026: that day has 23 hours.
    expect(dayStartMsIn("2026-03-08", "America/New_York")).toBe(at("2026-03-08T05:00:00Z"));
    expect(dayStartMsIn("2026-03-09", "America/New_York")).toBe(at("2026-03-09T04:00:00Z"));
    expect(msUntilNextMidnightIn(at("2026-03-08T05:00:00Z"), "America/New_York")).toBe(23 * HOUR);
  });

  // Every day of 2026 and 2027 in zones with half-hour and 45-minute offsets, daylight saving,
  // and clocks that change at midnight (Santiago skips 00:00 in spring; Beirut repeats it in autumn).
  it.each(["Asia/Kolkata", "Asia/Kathmandu", "Europe/London", "America/New_York", "America/Santiago", "Asia/Beirut", "Australia/Lord_Howe", "Pacific/Chatham", "UTC"])(
    "gives the first instant of every day in %s",
    (zone) => {
      for (let day = "2026-01-01"; day <= "2027-12-31"; day = addDays(day, 1)) {
        const start = dayStartMsIn(day, zone);
        expect(dateIn(start, zone), `${zone} ${day}`).toBe(day);
        expect(dateIn(start - 1000, zone), `${zone} ${day}`).toBe(addDays(day, -1));
        // The day runs to the next day's start: 23 to 25 hours (24.5 at most in Lord Howe).
        const length = dayStartMsIn(addDays(day, 1), zone) - start;
        expect(length, `${zone} ${day}`).toBeGreaterThanOrEqual(23 * HOUR);
        expect(length, `${zone} ${day}`).toBeLessThanOrEqual(25 * HOUR);
        // Midnight, unless the clocks skipped it that day.
        const minutes = zonedClock(start, zone).minutes;
        if (minutes !== 0) expect(minutes, `${zone} ${day}`).toBeLessThanOrEqual(60);
      }
    },
  );

  it("counts down to the zone's next midnight", () => {
    // 22:30 in New York on 29 Nov: 90 minutes to go.
    expect(msUntilNextMidnightIn(at("2026-11-30T03:30:00Z"), "America/New_York")).toBe(90 * 60_000);
    // Exactly at the start of a day: that whole day.
    expect(msUntilNextMidnightIn(at("2026-12-01T00:00:00Z"), "UTC")).toBe(24 * HOUR);
  });
});

// The Insights query groups days in SQL with `at time zone` (lib/progress-db.ts), so the database
// must know every zone the app offers, with the same offsets. Checked here on PGlite; the release
// steps check Neon the same way (docs/M5-DESIGN.md, "Release").
describe("the database's time-zone data", () => {
  it("knows every offered zone, at the same offset as the app", async () => {
    const { PGlite } = await import("@electric-sql/pglite");
    const pg = new PGlite();
    try {
      const zones = [...offeredZones()];
      const known = new Set((await pg.query<{ name: string }>("select name from pg_timezone_names")).rows.map((r) => r.name));
      expect(zones.filter((z) => !known.has(z))).toEqual([]);
      const instant = "2026-07-01T00:00:00Z";
      const { rows } = await pg.query<{ zone: string; wall: string }>(
        "select z as zone, to_char($1::timestamptz at time zone z, 'YYYY-MM-DD\"T\"HH24:MI:SS') as wall from unnest($2::text[]) as z",
        [instant, zones],
      );
      const differ = rows.filter((r) => Date.parse(`${r.wall}Z`) - Date.parse(instant) !== zoneOffsetMs(Date.parse(instant), r.zone)).map((r) => r.zone);
      expect(differ).toEqual([]);
    } finally {
      await pg.close();
    }
  });
});
