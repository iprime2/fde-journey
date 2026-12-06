// M5c: the Settings "Time zone" card's list, names and device rule (lib/time-zone.ts,
// lib/time-zone-card.ts; design spec 10.11).
import { describe, expect, it } from "vitest";
import { deviceSelectedLine, deviceLine, deviceSuggestion, optionIds, zoneSaveFailedLine, zoneSavedLine } from "@/lib/time-zone-card";
import { offeredZones, timeZoneOptions, zoneName, zonePlace } from "@/lib/time-zone";

const DECEMBER = Date.parse("2026-12-06T12:00:00Z");

describe("zone names for people", () => {
  it("names the place from the id, with the two overrides", () => {
    expect(zonePlace("Europe/London")).toBe("London");
    expect(zonePlace("America/New_York")).toBe("New York");
    expect(zonePlace("America/Argentina/Buenos_Aires")).toBe("Buenos Aires, Argentina");
    expect(zonePlace("America/Indiana/Knox")).toBe("Knox, Indiana");
    expect(zonePlace("America/North_Dakota/Center")).toBe("Center, North Dakota");
    expect(zonePlace("Asia/Kolkata")).toBe("India");
    expect(zonePlace("Antarctica/DumontDUrville")).toBe("Dumont d'Urville");
    expect(zonePlace("UTC")).toBe("UTC");
  });

  it("puts the id in brackets in sentences", () => {
    expect(zoneName("Asia/Kolkata")).toBe("India (Asia/Kolkata)");
    expect(zoneName("Europe/London")).toBe("London (Europe/London)");
    expect(zoneName("UTC")).toBe("UTC");
  });
});

describe("the list", () => {
  const options = timeZoneOptions(DECEMBER);
  const labelOf = (id: string) => options.groups.flatMap((g) => g.options).find((o) => o.id === id)?.label;

  it("has UTC first, then the region groups in order, every offered zone once", () => {
    expect(options.utc).toEqual({ id: "UTC", label: "UTC" });
    const labels = options.groups.map((g) => g.label);
    const order = ["Africa", "Americas", "Antarctica", "Arctic", "Asia", "Atlantic Ocean", "Australia", "Europe", "Indian Ocean", "Pacific Ocean"];
    expect(labels.filter((l) => order.includes(l))).toEqual(order.filter((l) => labels.includes(l)));
    expect(labels.slice(0, 5)).toEqual(["Africa", "Americas", "Antarctica", "Arctic", "Asia"].filter((l) => labels.includes(l)));
    const ids = optionIds(options);
    expect([...ids].sort()).toEqual([...offeredZones()].sort());
    expect(ids.size).toBe(offeredZones().length);
  });

  it("labels each zone with its place and today's offset, sorted by place in its group", () => {
    expect(labelOf("Asia/Kolkata")).toBe("India (UTC+05:30)");
    expect(labelOf("Europe/London")).toBe("London (UTC+00:00)");
    expect(labelOf("America/New_York")).toBe("New York (UTC−05:00)");
    expect(labelOf("America/Argentina/Buenos_Aires")).toBe("Buenos Aires, Argentina (UTC−03:00)");
    expect(labelOf("Asia/Kathmandu")).toBe("Kathmandu (UTC+05:45)");
    expect(labelOf("Pacific/Chatham")).toBe("Chatham (UTC+13:45)");
    expect(labelOf("Asia/Calcutta")).toBeUndefined();
    for (const group of options.groups) {
      const labels = group.options.map((o) => o.label);
      expect(labels).toEqual([...labels].sort((a, b) => a.localeCompare(b, "en")));
    }
    // Summer in London.
    expect(timeZoneOptions(Date.parse("2026-07-01T12:00:00Z")).groups.flatMap((g) => g.options).find((o) => o.id === "Europe/London")?.label).toBe("London (UTC+01:00)");
  });

  it("always holds the saved zone", () => {
    const before = offeredZones().length;
    expect(optionIds(timeZoneOptions(DECEMBER, "Europe/London")).size).toBe(before);
    // A known zone this runtime's list leaves out (a link name, kept by today's name).
    expect(optionIds(timeZoneOptions(DECEMBER, "Europe/Belfast")).has("Europe/Belfast")).toBe(true);
    // Never something that isn't a zone name.
    expect(optionIds(timeZoneOptions(DECEMBER, "Not/AZone")).has("Not/AZone")).toBe(false);
  });
});

describe("the device line", () => {
  const ids = optionIds(timeZoneOptions(DECEMBER));

  it("offers the device's zone only when it is on the list and neither saved nor selected", () => {
    expect(deviceSuggestion("Europe/London", ids, "Asia/Kolkata", "Asia/Kolkata")).toBe("Europe/London");
    expect(deviceSuggestion("Europe/London", ids, "Europe/London", "Asia/Kolkata")).toBeNull();
    expect(deviceSuggestion("Europe/London", ids, "Asia/Kolkata", "Europe/London")).toBeNull();
    // Chrome reports India as Asia/Calcutta: that is the saved zone, not a new one.
    expect(deviceSuggestion("Asia/Calcutta", ids, "Asia/Kolkata", "Asia/Kolkata")).toBeNull();
    expect(deviceSuggestion("Asia/Calcutta", ids, "Europe/London", "Europe/London")).toBe("Asia/Kolkata");
    // Not on the list, or no zone at all.
    expect(deviceSuggestion("Etc/GMT+5", ids, "Asia/Kolkata", "Asia/Kolkata")).toBeNull();
    expect(deviceSuggestion(null, ids, "Asia/Kolkata", "Asia/Kolkata")).toBeNull();
    expect(deviceSuggestion(undefined, ids, "Asia/Kolkata", "Asia/Kolkata")).toBeNull();
  });

  it("says what happened in the card's words", () => {
    expect(deviceLine("Europe/London")).toBe("This device is set to London (Europe/London).");
    expect(deviceSelectedLine("Europe/London")).toBe("London (Europe/London) is selected but not saved yet.");
    expect(zoneSavedLine("UTC")).toBe("Saved. Your time zone is UTC.");
    expect(zoneSaveFailedLine("Asia/Kolkata")).toBe("Couldn't save your time zone. It's still India (Asia/Kolkata). Check your connection and try again.");
  });
});
