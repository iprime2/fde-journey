// The welcome tour (M11; app/actions/tour.ts, lib/tour.ts, getMyTour in lib/settings.ts):
// signed-out, waitlisted and suspended users (the read-only modes) are refused and nothing is
// written; each person marks only their own row; both writes fill a date only while it is null and
// never change one already set; closing the tour isn't activity; the tour opens by itself only for
// people who haven't seen it, and the "New" banner shows once for people from before M11; Download
// my data has both dates and the Claude export has neither. Made-up users only.
import { beforeEach, describe, expect, it, vi } from "vitest";

const request = vi.hoisted(() => ({ headers: new Headers() }));
const nextHeaders = vi.hoisted(() => () => ({
  headers: async () => request.headers,
  cookies: async () => ({ get: () => undefined, set: () => {} }),
}));
vi.mock("next/headers", nextHeaders);
vi.mock("next/headers.js", nextHeaders);
const cache = vi.hoisted(() => ({ revalidatePath: vi.fn() }));
vi.mock("next/cache", () => cache);
vi.mock("next/navigation", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/navigation")>()),
  redirect: (url: string) => {
    throw new Error(`REDIRECT ${url}`);
  },
}));

import { eq, sql } from "drizzle-orm";
import { downloadMyData } from "@/app/actions/settings";
import { dismissTourBanner, markTourSeen } from "@/app/actions/tour";
import { GET } from "@/app/api/export/route";
import type { Db } from "@/db/client";
import { progressEvent, user, userSettings } from "@/db/schema";
import { DEFAULT_SECTIONS, OWNER_SECTIONS } from "@/lib/access-types";
import { hashExportKey, newExportKey } from "@/lib/export-token";
import { buildClaudeExport, buildMyData, getMySettings, getMyTour } from "@/lib/settings";
import { addExportKey, revokeExportKey, setSection } from "@/lib/settings-db";
import { TOUR_CUTOFF_KEY, effectiveTourSeenAt, tourView } from "@/lib/tour";
import { OWNER_ID, emptyDb, seedUser, setTestEnv } from "./support/db";

setTestEnv();

let db: Db;
const cookies = new Map<string, string>();
const as = (userId: string | null) => {
  request.headers = new Headers(userId ? { cookie: cookies.get(userId)! } : {});
};
const LONG_AGO = new Date("2026-11-20T08:00:00.000Z");
const CUTOFF = "2026-12-01T00:00:00.000Z";

async function add(userId: string, githubId: string, status: "active" | "waitlisted" | "suspended" = "active", createdAt?: Date) {
  cookies.set(userId, (await seedUser(db, { userId, githubId, email: `${userId}@example.com`, status, createdAt })).cookie);
}
const rowOf = async (userId: string) => (await db.select().from(userSettings).where(eq(userSettings.userId, userId)))[0];
const lastActive = async (userId: string) => (await db.select({ at: user.lastActiveAt }).from(user).where(eq(user.id, userId)))[0].at;

beforeEach(async () => {
  process.env.SIGNUP_MODE = "capped";
  db = await emptyDb();
  cookies.clear();
  cache.revalidatePath.mockClear();
  // As migration 0012 leaves it (emptyDb clears app_setting): accounts made before CUTOFF are from before M11.
  await db.execute(sql`insert into "app_setting" ("key", "value") values (${TOUR_CUTOFF_KEY}, ${CUTOFF})`);
  await add("owner", OWNER_ID, "active", LONG_AGO);
  await add("a", "900000000061");
  await add("b", "900000000062");
  await add("old", "900000000063", "active", LONG_AGO);
  await add("w", "900000000064", "waitlisted");
  await add("s", "900000000065", "suspended");
  as(null);
});

describe("who may mark the tour", () => {
  it.each([
    ["markTourSeen", markTourSeen],
    ["dismissTourBanner", dismissTourBanner],
  ] as const)("%s refuses signed-out, waitlisted and suspended users (the read-only modes), writing nothing", async (_name, call) => {
    for (const who of [null, "w", "s"]) {
      as(who);
      expect(await call()).toMatchObject({ ok: false, error: { code: "signed-out" } });
    }
    expect(await db.select().from(userSettings)).toEqual([]);
    expect(cache.revalidatePath).not.toHaveBeenCalled();
  });

  it("getMyTour redirects instead", async () => {
    await expect(getMyTour()).rejects.toThrow(/^REDIRECT \/login/);
    as("w");
    await expect(getMyTour()).rejects.toThrow("REDIRECT /waitlist");
  });

  it("each person marks only their own row; another person's stays exactly as it was", async () => {
    as("b");
    await setSection("b", db, "career", true);
    const bBefore = await rowOf("b");
    as("a");
    expect((await markTourSeen()).ok).toBe(true);
    expect((await dismissTourBanner()).ok).toBe(true);
    expect(await rowOf("b")).toEqual(bBefore);
    expect(bBefore.tourSeenAt).toBeNull();
    expect(await rowOf("old")).toBeUndefined();
    expect(await rowOf("owner")).toBeUndefined();
  });
});

describe("markTourSeen", () => {
  it("creates the row with both dates for someone without one, and keeps the new-user defaults", async () => {
    as("a");
    const r = await markTourSeen();
    expect(r).toEqual({ ok: true, value: { tourSeenAt: expect.any(String), tourBannerDismissedAt: expect.any(String) } });
    if (!r.ok) throw new Error("expected ok");
    expect(r.value.tourSeenAt).toBe(r.value.tourBannerDismissedAt);
    const row = await rowOf("a");
    expect(row.tourSeenAt?.toISOString()).toBe(r.value.tourSeenAt);
    expect((await getMySettings()).sections).toEqual(DEFAULT_SECTIONS);
    expect(cache.revalidatePath).toHaveBeenCalledWith("/");
  });

  it("is idempotent and never changes a date already set", async () => {
    as("a");
    const first = await markTourSeen();
    await new Promise((resolve) => setTimeout(resolve, 5));
    const second = await markTourSeen();
    expect(second).toEqual(first);
    // A banner dismissed earlier keeps its date; only the missing seen date is filled.
    await db.update(userSettings).set({ tourSeenAt: null, tourBannerDismissedAt: new Date("2026-12-02T08:00:00.000Z") }).where(eq(userSettings.userId, "a"));
    const third = await markTourSeen();
    expect(third).toMatchObject({ ok: true, value: { tourBannerDismissedAt: "2026-12-02T08:00:00.000Z" } });
    if (!third.ok) throw new Error("expected ok");
    expect(third.value.tourSeenAt).not.toBeNull();
    expect(third.value.tourSeenAt).not.toBe("2026-12-02T08:00:00.000Z");
    // And a seen date set earlier keeps its date while the banner date is filled.
    await db.update(userSettings).set({ tourSeenAt: new Date("2026-12-03T08:00:00.000Z"), tourBannerDismissedAt: null }).where(eq(userSettings.userId, "a"));
    expect(await markTourSeen()).toMatchObject({ ok: true, value: { tourSeenAt: "2026-12-03T08:00:00.000Z", tourBannerDismissedAt: expect.any(String) } });
    expect((await rowOf("a")).tourSeenAt?.toISOString()).toBe("2026-12-03T08:00:00.000Z");
  });

  it("leaves the person's other settings alone, and updated_at too", async () => {
    await setSection("a", db, "projects", true, new Date("2026-12-04T08:00:00.000Z"));
    as("a");
    await markTourSeen();
    const row = await rowOf("a");
    expect(row.showProjects).toBe(true);
    expect(row.updatedAt.toISOString()).toBe("2026-12-04T08:00:00.000Z");
  });

  it("makes the owner's row with every section on, not the new-user defaults", async () => {
    as("owner");
    expect((await markTourSeen()).ok).toBe(true);
    expect((await getMySettings()).sections).toEqual(OWNER_SECTIONS);
    expect((await rowOf("owner")).tourSeenAt).not.toBeNull();
  });

  it("isn't activity: no last-active time, no progress events", async () => {
    as("a");
    await markTourSeen();
    await dismissTourBanner();
    expect(await lastActive("a")).toBeNull();
    expect(await db.select().from(progressEvent)).toEqual([]);
  });
});

describe("dismissTourBanner", () => {
  it("sets only the banner date, once, and never marks the tour seen", async () => {
    as("old");
    const first = await dismissTourBanner();
    expect(first).toEqual({ ok: true, value: { tourSeenAt: null, tourBannerDismissedAt: expect.any(String) } });
    await new Promise((resolve) => setTimeout(resolve, 5));
    expect(await dismissTourBanner()).toEqual(first);
    expect((await rowOf("old")).tourSeenAt).toBeNull();
    expect(cache.revalidatePath).toHaveBeenCalledWith("/");
  });

  it("makes the owner's row with every section on", async () => {
    as("owner");
    await dismissTourBanner();
    expect((await getMySettings()).sections).toEqual(OWNER_SECTIONS);
  });
});

describe("getMyTour", () => {
  it("a new person: the tour opens by itself, no banner; closed, it never opens again", async () => {
    as("a");
    expect(await getMyTour()).toEqual({
      showTour: true,
      showTourBanner: false,
      tourSeenAt: null,
      tourBannerDismissedAt: null,
      sections: DEFAULT_SECTIONS,
      logOn: false,
      canExport: false,
    });
    await markTourSeen();
    expect(await getMyTour()).toMatchObject({ showTour: false, showTourBanner: false, tourSeenAt: expect.any(String), tourBannerDismissedAt: expect.any(String) });
  });

  it("someone from before M11 without a settings row: seen at the cut-off, the banner once", async () => {
    as("old");
    expect(await getMyTour()).toMatchObject({ showTour: false, showTourBanner: true, tourSeenAt: CUTOFF, tourBannerDismissedAt: null });
    // A first save after the release makes the row (without a seen date): still from before M11.
    await setSection("old", db, "jobs", true);
    expect(await getMyTour()).toMatchObject({ showTour: false, showTourBanner: true, tourSeenAt: CUTOFF });
    await dismissTourBanner();
    expect(await getMyTour()).toMatchObject({ showTour: false, showTourBanner: false, tourSeenAt: CUTOFF, tourBannerDismissedAt: expect.any(String) });
    // Taking the tour later keeps the banner date and stores a seen date of its own.
    await markTourSeen();
    expect((await getMyTour()).tourSeenAt).not.toBe(CUTOFF);
  });

  it("without the cut-off (it can't be read), nobody is wrongly marked seen", async () => {
    await db.execute(sql`delete from "app_setting" where "key" = ${TOUR_CUTOFF_KEY}`);
    as("old");
    expect(await getMyTour()).toMatchObject({ showTour: true, showTourBanner: false, tourSeenAt: null });
  });

  it("canExport: the owner always; others with an unrevoked key only", async () => {
    as("owner");
    expect(await getMyTour()).toMatchObject({ canExport: true, sections: OWNER_SECTIONS, logOn: true });
    as("a");
    expect((await getMyTour()).canExport).toBe(false);
    const key = await addExportKey("a", db, hashExportKey(newExportKey()));
    expect((await getMyTour()).canExport).toBe(true);
    await revokeExportKey("a", db, key!.id);
    expect((await getMyTour()).canExport).toBe(false);
    // B's key says nothing about A.
    await addExportKey("b", db, hashExportKey(newExportKey()));
    expect((await getMyTour()).canExport).toBe(false);
  });

  it("follows the person's sections and the learning log", async () => {
    await setSection("a", db, "log", true);
    await setSection("a", db, "reading", false);
    as("a");
    expect(await getMyTour()).toMatchObject({ sections: { ...DEFAULT_SECTIONS, log: true, reading: false }, logOn: true });
  });
});

describe("lib/tour.ts", () => {
  const base = { readOnly: false, tourSeenAt: null, tourBannerDismissedAt: null, sections: DEFAULT_SECTIONS, isOwner: false, hasExportKey: false };

  it("read-only pages never open the tour or show the banner", () => {
    expect(tourView({ ...base, readOnly: true })).toMatchObject({ showTour: false, showTourBanner: false });
    expect(tourView({ ...base, readOnly: true, tourSeenAt: CUTOFF })).toMatchObject({ showTour: false, showTourBanner: false });
  });

  it("opens when not seen; the banner only when seen and not dismissed", () => {
    expect(tourView(base)).toMatchObject({ showTour: true, showTourBanner: false });
    expect(tourView({ ...base, tourSeenAt: CUTOFF })).toMatchObject({ showTour: false, showTourBanner: true });
    expect(tourView({ ...base, tourSeenAt: CUTOFF, tourBannerDismissedAt: CUTOFF })).toMatchObject({ showTour: false, showTourBanner: false });
    // Dismissed but never seen (only a crafted call does that): the tour still opens, no banner.
    expect(tourView({ ...base, tourBannerDismissedAt: CUTOFF })).toMatchObject({ showTour: true, showTourBanner: false });
  });

  it("canExport and logOn", () => {
    expect(tourView({ ...base, isOwner: true }).canExport).toBe(true);
    expect(tourView({ ...base, hasExportKey: true }).canExport).toBe(true);
    expect(tourView({ ...base, sections: { ...DEFAULT_SECTIONS, log: true } }).logOn).toBe(true);
  });

  it("effectiveTourSeenAt: a stored date wins; otherwise seen at the cut-off only for accounts made before it", () => {
    const stored = new Date("2026-12-05T08:00:00.000Z");
    expect(effectiveTourSeenAt(stored, LONG_AGO, CUTOFF)).toBe(stored);
    expect(effectiveTourSeenAt(stored, null, null)).toBe(stored);
    expect(effectiveTourSeenAt(null, LONG_AGO, CUTOFF)?.toISOString()).toBe(CUTOFF);
    expect(effectiveTourSeenAt(null, new Date(CUTOFF), CUTOFF)).toBeNull();
    expect(effectiveTourSeenAt(null, new Date("2026-12-02T00:00:00.000Z"), CUTOFF)).toBeNull();
    expect(effectiveTourSeenAt(null, LONG_AGO, null)).toBeNull();
    expect(effectiveTourSeenAt(null, LONG_AGO, "not a time")).toBeNull();
    expect(effectiveTourSeenAt(null, null, CUTOFF)).toBeNull();
  });
});

describe("exports", () => {
  it("Download my data has both dates, the person's own", async () => {
    as("a");
    await markTourSeen();
    as("old");
    const mine = await buildMyData(db, "old", false);
    expect(mine.settings).toMatchObject({ tourSeenAt: CUTOFF, tourBannerDismissedAt: null });
    const a = await downloadMyData();
    if (!a.ok) throw new Error("expected ok");
    as("a");
    const download = await downloadMyData();
    if (!download.ok) throw new Error("expected ok");
    const data = JSON.parse(download.value.json) as { settings: Record<string, unknown> };
    const row = await rowOf("a");
    expect(data.settings.tourSeenAt).toBe(row.tourSeenAt?.toISOString());
    expect(data.settings.tourBannerDismissedAt).toBe(row.tourBannerDismissedAt?.toISOString());
    // A new person who hasn't seen it: both null, and the keys are there.
    const b = await buildMyData(db, "b", false);
    expect(b.settings).toMatchObject({ tourSeenAt: null, tourBannerDismissedAt: null });
  });

  it("the Claude export (lib and GET /api/export) has neither", async () => {
    as("a");
    await markTourSeen();
    const claude = await buildClaudeExport(db, "a", false);
    expect(JSON.stringify(claude)).not.toMatch(/tour/i);
    const key = newExportKey();
    await addExportKey("a", db, hashExportKey(key));
    const res = await GET(new Request("http://localhost:3000/api/export", { headers: { authorization: `Bearer ${key}` } }));
    expect(res.status).toBe(200);
    const text = await res.text();
    expect(text).not.toMatch(/tour/i);
    expect(Object.keys(JSON.parse(text)).sort()).toEqual(["addedItems", "exportedAt", "format", "jobs", "learningLog", "progress", "sections", "timeZone", "version", "weeklyGoal"]);
  });
});
