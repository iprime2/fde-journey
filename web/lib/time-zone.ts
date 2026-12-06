// A person's time zone (M5c, docs/M5-DESIGN.md "M5c: personal time zone"). Pure, safe to import
// anywhere (client components too). Zones are IANA names ("Europe/London"). The list on offer is the
// runtime's own (Intl.supportedValuesOf), with old aliases saved under today's name, so a zone has one
// name whichever list the server or the browser uses ("Asia/Calcutta" is saved as "Asia/Kolkata").

/** An IANA time zone name, as stored in `user_settings.time_zone`. */
export type TimeZone = string;

/** Everyone's zone until they choose one: India, where the course runs. */
export const DEFAULT_TIME_ZONE: TimeZone = "Asia/Kolkata";

/**
 * The server's answer to a zone it refuses (design spec 10.11.7). The card only offers the list, so a
 * refusal means the list changed (a server update) or the page and the server disagree.
 */
export const TIME_ZONE_INVALID = "That time zone can't be saved. Reload the page to get the current list, then choose again.";

/** The longest name stored (the database checks the same). */
export const TIME_ZONE_MAX_LENGTH = 64;

/**
 * Old names (still used by some runtimes' lists, ICU's among them) and the name the zone has today.
 * Node 22's ICU knows both names of each pair (tests/unit/time-zone.test.ts); a runtime with older
 * time-zone data that doesn't know a new name would leave that zone off its list.
 */
const ALIASES: Readonly<Record<string, string>> = {
  "Africa/Asmera": "Africa/Asmara",
  "America/Buenos_Aires": "America/Argentina/Buenos_Aires",
  "America/Catamarca": "America/Argentina/Catamarca",
  "America/Cordoba": "America/Argentina/Cordoba",
  "America/Godthab": "America/Nuuk",
  "America/Indianapolis": "America/Indiana/Indianapolis",
  "America/Jujuy": "America/Argentina/Jujuy",
  "America/Louisville": "America/Kentucky/Louisville",
  "America/Mendoza": "America/Argentina/Mendoza",
  "Asia/Calcutta": "Asia/Kolkata",
  "Asia/Katmandu": "Asia/Kathmandu",
  "Asia/Rangoon": "Asia/Yangon",
  "Asia/Saigon": "Asia/Ho_Chi_Minh",
  "Atlantic/Faeroe": "Atlantic/Faroe",
  "Europe/Kiev": "Europe/Kyiv",
  "Pacific/Enderbury": "Pacific/Kanton",
  "Pacific/Ponape": "Pacific/Pohnpei",
  "Pacific/Truk": "Pacific/Chuuk",
};

/** Area/City, Area/Region/City, or "UTC". Letters, digits, "_", "-" and "+" only. */
const NAME = /^(?:UTC|[A-Z][A-Za-z_]*(?:\/[A-Za-z0-9_+-]+){1,2})$/;

/** True when this runtime's time-zone data knows the name. */
function runtimeKnows(name: string): boolean {
  try {
    new Intl.DateTimeFormat("en-GB", { timeZone: name });
    return true;
  } catch {
    return false;
  }
}

/** Today's name for a zone name, or null when it isn't a zone name this runtime knows. */
export function canonicalZone(name: unknown): TimeZone | null {
  if (typeof name !== "string" || name.length === 0 || name.length > TIME_ZONE_MAX_LENGTH || !NAME.test(name)) return null;
  const current = ALIASES[name] ?? name;
  return runtimeKnows(current) ? current : null;
}

let offered: readonly TimeZone[] | null = null;

/** Every zone on offer, by today's name, sorted, "UTC" first. */
export function offeredZones(): readonly TimeZone[] {
  if (offered) return offered;
  const names = new Set<TimeZone>();
  const list = typeof Intl.supportedValuesOf === "function" ? Intl.supportedValuesOf("timeZone") : [];
  for (const name of list) {
    const zone = canonicalZone(name);
    if (zone) names.add(zone);
  }
  names.add(DEFAULT_TIME_ZONE);
  names.delete("UTC");
  offered = ["UTC", ...[...names].sort()];
  return offered;
}

/** The zone to save for a choice: on the offered list (after aliases), or null. */
export function offeredZoneOrNull(name: unknown): TimeZone | null {
  const zone = canonicalZone(name);
  return zone !== null && offeredZones().includes(zone) ? zone : null;
}

/** The zone a stored value means: a known zone by today's name, else the default (null = never set). */
export const zoneOrDefault = (stored: string | null | undefined): TimeZone => canonicalZone(stored) ?? DEFAULT_TIME_ZONE;

/** "Europe/London" → "London"; "America/Argentina/Buenos_Aires" → "Buenos Aires"; "UTC" → "UTC". */
export const zoneCity = (zone: TimeZone) => (zone.split("/").pop() ?? zone).replace(/_/g, " ");

/** The region an option is grouped under: "Europe" for "Europe/London"; "UTC" for UTC. */
export const zoneRegion = (zone: TimeZone) => (zone.includes("/") ? zone.slice(0, zone.indexOf("/")) : zone);

/** Places whose id doesn't read well: India is the default and has one zone (design spec 10.11.1). */
const PLACE_OVERRIDES: Readonly<Record<string, string>> = {
  "Asia/Kolkata": "India",
  "Antarctica/DumontDUrville": "Dumont d'Urville",
};

/**
 * The place a zone is named after, for people (design spec 10.11.1): the last part of the id, with
 * "City, Middle" for three-part ids ("America/Indiana/Knox" → "Knox, Indiana"). "UTC" for UTC.
 */
export function zonePlace(zone: TimeZone): string {
  const override = PLACE_OVERRIDES[zone];
  if (override) return override;
  const parts = zone.split("/").map((p) => p.replace(/_/g, " "));
  if (parts.length === 3) return `${parts[2]}, ${parts[1]}`;
  return parts[parts.length - 1];
}

/** The zone in a sentence: "India (Asia/Kolkata)", "London (Europe/London)"; "UTC" for UTC. */
export const zoneName = (zone: TimeZone) => (zone === "UTC" ? "UTC" : `${zonePlace(zone)} (${zone})`);

/** The groups of the Settings list, in order, with the label people see (design spec 10.11.1). */
const GROUP_LABELS: readonly (readonly [string, string])[] = [
  ["Africa", "Africa"],
  ["America", "Americas"],
  ["Antarctica", "Antarctica"],
  ["Arctic", "Arctic"],
  ["Asia", "Asia"],
  ["Atlantic", "Atlantic Ocean"],
  ["Australia", "Australia"],
  ["Europe", "Europe"],
  ["Indian", "Indian Ocean"],
  ["Pacific", "Pacific Ocean"],
];

export type ZoneOption = { id: TimeZone; label: string };
export type ZoneOptions = { utc: ZoneOption; groups: { label: string; options: ZoneOption[] }[] };

/**
 * The Settings list (design spec 10.11.2): "UTC" first, then one group per region, each option
 * "{place} ({offset at nowMs})", sorted by place. Built on the server, so the labels match after
 * hydration. A region not in GROUP_LABELS (a future runtime's) gets a group of its own, at the end.
 * `saved`, the person's zone, is always in the list, even if this runtime doesn't offer it (after a
 * runtime update, say), so the select shows it; saving it again would then be refused as not offered.
 */
export function timeZoneOptions(nowMs: number, saved?: TimeZone): ZoneOptions {
  const byRegion = new Map<string, ZoneOption[]>();
  const zones = new Set(offeredZones());
  if (saved && canonicalZone(saved) === saved) zones.add(saved);
  for (const zone of zones) {
    if (zone === "UTC") continue;
    const region = zoneRegion(zone);
    const list = byRegion.get(region) ?? [];
    list.push({ id: zone, label: `${zonePlace(zone)} (${zoneOffsetLabel(zone, nowMs)})` });
    byRegion.set(region, list);
  }
  const known = new Set(GROUP_LABELS.map(([region]) => region));
  const order = [...GROUP_LABELS, ...[...byRegion.keys()].filter((r) => !known.has(r)).sort().map((r) => [r, r] as const)];
  const groups = order.flatMap(([region, label]) => {
    const options = byRegion.get(region);
    return options ? [{ label, options: options.sort((a, b) => a.label.localeCompare(b.label, "en")) }] : [];
  });
  return { utc: { id: "UTC", label: "UTC" }, groups };
}

/** The zone's offset from UTC at the given instant: "UTC+05:30", "UTC−03:00" (a real minus), "UTC+00:00". */
export function zoneOffsetLabel(zone: TimeZone, atMs: number): string {
  const minutes = Math.round(zoneOffsetMs(atMs, zone) / 60_000);
  const sign = minutes < 0 ? "−" : "+";
  const abs = Math.abs(minutes);
  return `UTC${sign}${String(Math.floor(abs / 60)).padStart(2, "0")}:${String(abs % 60).padStart(2, "0")}`;
}

// ---- Wall-clock reading (used by lib/dates.ts)

const formatters = new Map<TimeZone, Intl.DateTimeFormat>();

function formatterFor(zone: TimeZone): Intl.DateTimeFormat {
  let f = formatters.get(zone);
  if (!f) {
    f = new Intl.DateTimeFormat("en-US", {
      timeZone: zone,
      hourCycle: "h23",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
    formatters.set(zone, f);
  }
  return f;
}

/** What a wall clock in `zone` shows at the instant, as the epoch ms of that same wall time in UTC. */
export function wallTimeAsUtcMs(ms: number, zone: TimeZone): number {
  const parts: Record<string, number> = {};
  for (const p of formatterFor(zone).formatToParts(new Date(ms))) if (p.type !== "literal") parts[p.type] = Number(p.value);
  // Some runtimes print midnight as 24 even with h23; normalise.
  const hour = parts.hour === 24 ? 0 : parts.hour;
  return Date.UTC(parts.year, parts.month - 1, parts.day, hour, parts.minute, parts.second);
}

/** The zone's offset from UTC at the instant, in ms (whole seconds; India: +19 800 000). */
export function zoneOffsetMs(ms: number, zone: TimeZone): number {
  const whole = Math.floor(ms / 1000) * 1000;
  return wallTimeAsUtcMs(whole, zone) - whole;
}
