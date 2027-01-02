// The welcome tour (M11; app/actions/tour.ts, lib/tour.ts, getMyTour in lib/settings.ts, the
// user_tour table): signed-out, waitlisted and suspended users (the read-only modes) are refused and
// nothing is written; each person marks only their own row; both writes fill a date only while it
// is null and never change one already set; closing the tour never makes a settings row (which
// would freeze the person's sections) and isn't activity; the tour opens by itself only for people
// who haven't seen it, and the "New" banner shows once for people from before M11; a failed read
// never takes the page down; Download my data has both dates and the Claude export has neither.
// Made-up users only.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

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
import { progressEvent, user, userSettings, userTour } from "@/db/schema";
import { DEFAULT_SECTIONS, OWNER_SECTIONS } from "@/lib/access-types";
import { hashExportKey, newExportKey } from "@/lib/export-token";
import { buildClaudeExport, buildMyData, getMySettings, getMyTour } from "@/lib/settings";
import { addExportKey, revokeExportKey, setSection } from "@/lib/settings-db";
import { tourFallback, tourView } from "@/lib/tour";
import { OWNER_ID, emptyDb, seedUser, setTestEnv } from "./support/db";

setTestEnv();

let db: Db;
const cookies = new Map<string, string>();
const as = (userId: string | null) => {
  request.headers = new Headers(userId ? { cookie: cookies.get(userId)! } : {});
};
/** When migration 0012 marked the accounts that existed then as seen (made up). */
const MIGRATED = new Date("2026-12-01T00:00:00.000Z");

async function add(userId: string, githubId: string, status: "active" | "waitlisted" | "suspended" = "active") {
  cookies.set(userId, (await seedUser(db, { userId, githubId, email: `${userId}@example.com`, status })).cookie);
}
const tourOf = async (userId: string) => (await db.select().from(userTour).where(eq(userTour.userId, userId)))[0];
const settingsOf = async (userId: string) => (await db.select().from(userSettings).where(eq(userSettings.userId, userId)))[0];
const lastActive = async (userId: string) => (await db.select({ at: user.lastActiveAt }).from(user).where(eq(user.id, userId)))[0].at;

beforeEach(async () => {
  process.env.SIGNUP_MODE = "capped";
  db = await emptyDb();
  cookies.clear();
  cache.revalidatePath.mockClear();
  await add("owner", OWNER_ID);
  await add("a", "900000000061");
  await add("b", "900000000062");
  await add("old", "900000000063");
  await add("w", "900000000064", "waitlisted");
  await add("s", "900000000065", "suspended");
  // "old" had an account before M11: migration 0012 gave it a row, seen, banner not dismissed.
  await db.insert(userTour).values({ userId: "old", seenAt: MIGRATED });
  as(null);
});
afterEach(() => vi.restoreAllMocks());

describe("who may mark the tour", () => {
  it.each([
    ["markTourSeen", markTourSeen],
    ["dismissTourBanner", dismissTourBanner],
  ] as const)("%s refuses signed-out, waitlisted and suspended users (the read-only modes), writing nothing", async (_name, call) => {
    for (const who of [null, "w", "s"]) {
      as(who);
      expect(await call()).toMatchObject({ ok: false, error: { code: "signed-out" } });
    }
    expect((await db.select().from(userTour)).map((r) => r.userId)).toEqual(["old"]);
    expect(await db.select().from(userSettings)).toEqual([]);
    expect(cache.revalidatePath).not.toHaveBeenCalled();
  });

  it("getMyTour redirects instead", async () => {
    await expect(getMyTour()).rejects.toThrow(/^REDIRECT \/login/);
    as("w");
    await expect(getMyTour()).rejects.toThrow("REDIRECT /waitlist");
  });

  it("each person marks only their own row; another person's stays exactly as it was", async () => {
    as("old");
    await dismissTourBanner();
    const oldBefore = await tourOf("old");
    as("a");
    expect((await markTourSeen()).ok).toBe(true);
    expect((await dismissTourBanner()).ok).toBe(true);
    expect(await tourOf("old")).toEqual(oldBefore);
    expect(await tourOf("b")).toBeUndefined();
    expect(await tourOf("owner")).toBeUndefined();
  });
});

describe("markTourSeen", () => {
  it("creates the person's tour row with both dates, and no settings row: the sections stay the defaults", async () => {
    as("a");
    const r = await markTourSeen();
    expect(r).toEqual({ ok: true, value: { tourSeenAt: expect.any(String), tourBannerDismissedAt: expect.any(String) } });
    if (!r.ok) throw new Error("expected ok");
    expect(r.value.tourSeenAt).toBe(r.value.tourBannerDismissedAt);
    expect((await tourOf("a")).seenAt?.toISOString()).toBe(r.value.tourSeenAt);
    expect(await settingsOf("a")).toBeUndefined();
    expect((await getMySettings()).sections).toEqual(DEFAULT_SECTIONS);
    expect(cache.revalidatePath).toHaveBeenCalledWith("/");
  });

  it("is idempotent and never changes a date already set", async () => {
    as("a");
    const first = await markTourSeen();
    await new Promise((resolve) => setTimeout(resolve, 5));
    expect(await markTourSeen()).toEqual(first);
    // A banner dismissed earlier keeps its date; only the missing seen date is filled.
    await db.update(userTour).set({ seenAt: null, bannerDismissedAt: new Date("2026-12-02T08:00:00.000Z") }).where(eq(userTour.userId, "a"));
    const third = await markTourSeen();
    expect(third).toMatchObject({ ok: true, value: { tourBannerDismissedAt: "2026-12-02T08:00:00.000Z" } });
    if (!third.ok) throw new Error("expected ok");
    expect(third.value.tourSeenAt).not.toBeNull();
    expect(third.value.tourSeenAt).not.toBe("2026-12-02T08:00:00.000Z");
    // And a seen date set earlier (the migration's, say) keeps its date while the banner date is filled.
    as("old");
    expect(await markTourSeen()).toMatchObject({ ok: true, value: { tourSeenAt: MIGRATED.toISOString(), tourBannerDismissedAt: expect.any(String) } });
    expect((await tourOf("old")).seenAt?.toISOString()).toBe(MIGRATED.toISOString());
  });

  it("leaves an existing settings row exactly as it was", async () => {
    await setSection("a", db, "projects", true, new Date("2026-12-04T08:00:00.000Z"));
    const before = await settingsOf("a");
    as("a");
    await markTourSeen();
    await dismissTourBanner();
    expect(await settingsOf("a")).toEqual(before);
  });

  it("the owner: no settings row either, so every section stays on", async () => {
    as("owner");
    expect((await markTourSeen()).ok).toBe(true);
    expect(await settingsOf("owner")).toBeUndefined();
    expect((await getMySettings()).sections).toEqual(OWNER_SECTIONS);
    expect((await tourOf("owner")).seenAt).not.toBeNull();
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
    as("a");
    const first = await dismissTourBanner();
    expect(first).toEqual({ ok: true, value: { tourSeenAt: null, tourBannerDismissedAt: expect.any(String) } });
    await new Promise((resolve) => setTimeout(resolve, 5));
    expect(await dismissTourBanner()).toEqual(first);
    expect((await tourOf("a")).seenAt).toBeNull();
    expect(await settingsOf("a")).toBeUndefined();
    expect(cache.revalidatePath).toHaveBeenCalledWith("/");
  });

  it("keeps the migration's seen date", async () => {
    as("old");
    expect(await dismissTourBanner()).toMatchObject({ ok: true, value: { tourSeenAt: MIGRATED.toISOString() } });
  });
});

describe("getMyTour", () => {
  it("a new person (no row): the tour opens by itself, no banner; closed, it never opens again", async () => {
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

  it("someone from before M11: no tour by itself, the banner until dismissed", async () => {
    as("old");
    expect(await getMyTour()).toMatchObject({ showTour: false, showTourBanner: true, tourSeenAt: MIGRATED.toISOString(), tourBannerDismissedAt: null });
    // A save of their own (a settings row) changes nothing about the tour.
    await setSection("old", db, "jobs", true);
    expect(await getMyTour()).toMatchObject({ showTour: false, showTourBanner: true });
    await dismissTourBanner();
    expect(await getMyTour()).toMatchObject({ showTour: false, showTourBanner: false, tourSeenAt: MIGRATED.toISOString(), tourBannerDismissedAt: expect.any(String) });
  });

  it("a failed read never takes the page down: nothing opens, no banner, logged without personal data", async () => {
    const logged = vi.spyOn(console, "error").mockImplementation(() => {});
    await db.execute(sql`alter table "user_tour" rename to "user_tour_away"`);
    try {
      as("a");
      expect(await getMyTour()).toEqual(tourFallback(DEFAULT_SECTIONS, false));
      expect(await getMyTour()).toMatchObject({ showTour: false, showTourBanner: false });
      as("owner");
      expect(await getMyTour()).toEqual({ showTour: false, showTourBanner: false, tourSeenAt: null, tourBannerDismissedAt: null, sections: OWNER_SECTIONS, logOn: true, canExport: true });
    } finally {
      await db.execute(sql`alter table "user_tour_away" rename to "user_tour"`);
    }
    expect(logged).toHaveBeenCalled();
    const text = logged.mock.calls.flat().join(" ");
    expect(text).toMatch(/^Reading the tour state failed \(/);
    expect(text).not.toMatch(/example\.com|900000000061/);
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
  const SEEN = MIGRATED.toISOString();
  const base = { readOnly: false, tourSeenAt: null, tourBannerDismissedAt: null, sections: DEFAULT_SECTIONS, isOwner: false, hasExportKey: false };

  it("read-only pages never open the tour or show the banner", () => {
    expect(tourView({ ...base, readOnly: true })).toMatchObject({ showTour: false, showTourBanner: false });
    expect(tourView({ ...base, readOnly: true, tourSeenAt: SEEN })).toMatchObject({ showTour: false, showTourBanner: false });
  });

  it("opens when not seen; the banner only when seen and not dismissed", () => {
    expect(tourView(base)).toMatchObject({ showTour: true, showTourBanner: false });
    expect(tourView({ ...base, tourSeenAt: SEEN })).toMatchObject({ showTour: false, showTourBanner: true });
    expect(tourView({ ...base, tourSeenAt: SEEN, tourBannerDismissedAt: SEEN })).toMatchObject({ showTour: false, showTourBanner: false });
    // Dismissed but never seen (only a crafted call does that): the tour still opens, no banner.
    expect(tourView({ ...base, tourBannerDismissedAt: SEEN })).toMatchObject({ showTour: true, showTourBanner: false });
  });

  it("canExport and logOn", () => {
    expect(tourView({ ...base, isOwner: true }).canExport).toBe(true);
    expect(tourView({ ...base, hasExportKey: true }).canExport).toBe(true);
    expect(tourView({ ...base, sections: { ...DEFAULT_SECTIONS, log: true } }).logOn).toBe(true);
  });

  it("tourFallback opens nothing and shows no banner", () => {
    expect(tourFallback({ ...DEFAULT_SECTIONS, log: true }, false)).toEqual({ showTour: false, showTourBanner: false, tourSeenAt: null, tourBannerDismissedAt: null, sections: { ...DEFAULT_SECTIONS, log: true }, logOn: true, canExport: false });
  });
});

describe("exports", () => {
  it("Download my data has both dates, the person's own", async () => {
    expect((await buildMyData(db, "old", false)).settings).toMatchObject({ tourSeenAt: MIGRATED.toISOString(), tourBannerDismissedAt: null });
    as("a");
    await markTourSeen();
    const download = await downloadMyData();
    if (!download.ok) throw new Error("expected ok");
    const data = JSON.parse(download.value.json) as { settings: Record<string, unknown> };
    const row = await tourOf("a");
    expect(data.settings.tourSeenAt).toBe(row.seenAt?.toISOString());
    expect(data.settings.tourBannerDismissedAt).toBe(row.bannerDismissedAt?.toISOString());
    // A new person who hasn't seen it: both null, and the keys are there.
    expect((await buildMyData(db, "b", false)).settings).toMatchObject({ tourSeenAt: null, tourBannerDismissedAt: null });
  });

  it("the Claude export (lib and GET /api/export) has neither", async () => {
    as("a");
    await markTourSeen();
    const claude = await buildClaudeExport(db, "a", false);
    expect(JSON.stringify(claude)).not.toMatch(/tourSeenAt|tourBannerDismissedAt|tour_/);
    const key = newExportKey();
    await addExportKey("a", db, hashExportKey(key));
    const res = await GET(new Request("http://localhost:3000/api/export", { headers: { authorization: `Bearer ${key}` } }));
    expect(res.status).toBe(200);
    const text = await res.text();
    expect(text).not.toMatch(/tourSeenAt|tourBannerDismissedAt|tour_/);
    expect(Object.keys(JSON.parse(text)).sort()).toEqual(["addedItems", "exportedAt", "format", "inProgress", "jobs", "learningLog", "progress", "sections", "timeZone", "version", "weeklyGoal", "weeklyPlan"]);
  });
});
