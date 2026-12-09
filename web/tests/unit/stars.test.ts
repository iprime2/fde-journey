// Stars and In progress (M9, design spec 12.13): saving through toggleStar and toggleStarted and the
// data layer underneath. They set and clear their own times, never write a progress_event row (so
// Insights never counts them), leave every other field and `updated_at` alone, refuse In progress on
// a done item, and ticking done clears In progress in the same write. Made-up data only.
// The signed-out, other-account, ended-session and database-failure cases of both actions are in
// actions.test.ts; two users side by side in isolation.test.ts; the Scaler lock in settings.test.ts;
// admin-added items in content-learner.test.ts.
import { beforeEach, describe, expect, it, vi } from "vitest";

const request = vi.hoisted(() => ({ headers: new Headers() }));
const nextHeaders = vi.hoisted(() => () => ({
  headers: async () => request.headers,
  cookies: async () => ({ get: () => undefined, set: () => {} }),
}));
vi.mock("next/headers", nextHeaders);
vi.mock("next/headers.js", nextHeaders);
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { saveLink, saveNote, toggleDone, toggleStar, toggleStarted } from "@/app/actions/progress";
import type { Db } from "@/db/client";
import { progress } from "@/db/schema";
import { readEvents, readInsightRows, readProgress, setDone, setLink, setNote, setStarred, setStarted } from "@/lib/progress-db";
import { emptyDb, seedOwner, setTestEnv } from "./support/db";

setTestEnv();

const OWNER = "owner";
const NOTE = "Made-up note for the star tests.";
const LINK = "https://example.com/made-up-star-link";
const T1 = new Date("2026-12-01T08:00:00.000Z");
const T2 = new Date("2026-12-02T08:00:00.000Z");
const T3 = new Date("2026-12-03T08:00:00.000Z");
const T4 = new Date("2026-12-04T08:00:00.000Z");

let db: Db;
beforeEach(async () => {
  db = await emptyDb();
  request.headers = new Headers({ cookie: (await seedOwner(db)).cookie });
  vi.mocked(revalidatePath).mockClear();
});

const rowOf = async (itemId: string) => (await db.select().from(progress).where(and(eq(progress.userId, OWNER), eq(progress.itemId, itemId))))[0];
const kinds = async () => (await readEvents(OWNER, db)).map((e) => `${e.itemId}:${e.kind}`);

describe("setStarred", () => {
  it("stars with the time, keeps the first time on a repeat, clears on unstar; no events, updated_at unchanged", async () => {
    await setDone(OWNER, db, "l1-1", true, T1);
    await setNote(OWNER, db, "l1-1", NOTE, T1);
    await setLink(OWNER, db, "l1-1", LINK, T1);
    const before = await kinds();

    expect(await setStarred(OWNER, db, "l1-1", true, T2)).toEqual({
      itemId: "l1-1",
      done: true,
      note: NOTE,
      link: LINK,
      doneAt: T1.toISOString(),
      updatedAt: T1.toISOString(),
      starredAt: T2.toISOString(),
      startedAt: null,
    });
    expect((await setStarred(OWNER, db, "l1-1", true, T3)).starredAt).toBe(T2.toISOString());
    expect(await setStarred(OWNER, db, "l1-1", false, T3)).toMatchObject({ done: true, note: NOTE, link: LINK, doneAt: T1.toISOString(), updatedAt: T1.toISOString(), starredAt: null });
    expect((await setStarred(OWNER, db, "l1-1", false, T4)).starredAt).toBeNull();
    // Starring again later starts from that time.
    expect((await setStarred(OWNER, db, "l1-1", true, T4)).starredAt).toBe(T4.toISOString());
    expect(await kinds()).toEqual(before);
  });

  it("on an item never saved, adds a row with every other field at its default and no event", async () => {
    const entry = await setStarred(OWNER, db, "pp2", true, T2);
    expect(entry).toEqual({ itemId: "pp2", done: false, note: "", link: "", doneAt: null, updatedAt: T2.toISOString(), starredAt: T2.toISOString(), startedAt: null });
    expect(await rowOf("pp2")).toMatchObject({ done: false, note: "", link: "", doneAt: null, startedAt: null });
    expect(await kinds()).toEqual([]);
  });

  it("unstarring an item never saved writes nothing and returns the defaults", async () => {
    expect(await setStarred(OWNER, db, "pp2", false, T2)).toEqual({ itemId: "pp2", done: false, note: "", link: "", doneAt: null, updatedAt: null, starredAt: null, startedAt: null });
    expect(await rowOf("pp2")).toBeUndefined();
  });

  it("a star doesn't touch In progress, and In progress doesn't touch the star", async () => {
    await setStarted(OWNER, db, "k1", true, T1);
    await setStarred(OWNER, db, "k1", true, T2);
    expect((await readProgress(OWNER, db)).get("k1")).toMatchObject({ startedAt: T1.toISOString(), starredAt: T2.toISOString() });
    await setStarted(OWNER, db, "k1", false, T3);
    expect((await readProgress(OWNER, db)).get("k1")).toMatchObject({ startedAt: null, starredAt: T2.toISOString() });
    await setStarted(OWNER, db, "k1", true, T3);
    await setStarred(OWNER, db, "k1", false, T4);
    expect((await readProgress(OWNER, db)).get("k1")).toMatchObject({ startedAt: T3.toISOString(), starredAt: null });
  });
});

describe("setStarted", () => {
  it("marks with the time, keeps the first time on a repeat, clears, and starts again from a new time; no events", async () => {
    await setNote(OWNER, db, "c1-1", NOTE, T1);
    expect(await setStarted(OWNER, db, "c1-1", true, T2)).toEqual({
      ok: true,
      entry: { itemId: "c1-1", done: false, note: NOTE, link: "", doneAt: null, updatedAt: T1.toISOString(), starredAt: null, startedAt: T2.toISOString() },
    });
    expect(await setStarted(OWNER, db, "c1-1", true, T3)).toMatchObject({ ok: true, entry: { startedAt: T2.toISOString() } });
    expect(await setStarted(OWNER, db, "c1-1", false, T3)).toMatchObject({ ok: true, entry: { startedAt: null, note: NOTE, updatedAt: T1.toISOString() } });
    expect(await setStarted(OWNER, db, "c1-1", true, T4)).toMatchObject({ ok: true, entry: { startedAt: T4.toISOString() } });
    expect(await kinds()).toEqual(["c1-1:note"]);
  });

  it("on an item never saved, adds a row with no event; clearing one never saved writes nothing", async () => {
    expect(await setStarted(OWNER, db, "p1-1", true, T2)).toMatchObject({ ok: true, entry: { done: false, note: "", link: "", doneAt: null, startedAt: T2.toISOString() } });
    expect(await setStarted(OWNER, db, "p1-2", false, T2)).toEqual({
      ok: true,
      entry: { itemId: "p1-2", done: false, note: "", link: "", doneAt: null, updatedAt: null, starredAt: null, startedAt: null },
    });
    expect(await rowOf("p1-2")).toBeUndefined();
    expect(await kinds()).toEqual([]);
  });

  it("refuses a done item and changes nothing; clearing on a done item is a no-op", async () => {
    await setDone(OWNER, db, "l1-2", true, T1);
    const before = await rowOf("l1-2");
    expect(await setStarted(OWNER, db, "l1-2", true, T2)).toEqual({ ok: false, refused: "done" });
    expect(await setStarted(OWNER, db, "l1-2", false, T2)).toMatchObject({ ok: true, entry: { done: true, startedAt: null } });
    expect(await rowOf("l1-2")).toEqual(before);
  });
});

describe("ticking done clears In progress", () => {
  it("in the same write, keeps the star, logs the tick as before; unticking doesn't bring it back", async () => {
    await setStarted(OWNER, db, "l2-1", true, T1);
    await setStarred(OWNER, db, "l2-1", true, T1);
    expect(await setDone(OWNER, db, "l2-1", true, T2)).toMatchObject({ done: true, doneAt: T2.toISOString(), startedAt: null, starredAt: T1.toISOString() });
    expect(await setDone(OWNER, db, "l2-1", false, T3)).toMatchObject({ done: false, doneAt: null, startedAt: null, starredAt: T1.toISOString() });
    expect(await kinds()).toEqual(["l2-1:done", "l2-1:undone"]);
  });

  it("a note or link save leaves In progress alone", async () => {
    await setStarted(OWNER, db, "l2-2", true, T1);
    await setNote(OWNER, db, "l2-2", NOTE, T2);
    await setLink(OWNER, db, "l2-2", LINK, T2);
    expect(await setDone(OWNER, db, "l2-2", false, T3)).toMatchObject({ startedAt: T1.toISOString() });
  });

  it("the database refuses a done row with a start time from any other path (check progress_started_not_done)", async () => {
    await setStarted(OWNER, db, "l2-3", true, T1);
    await expect(db.update(progress).set({ done: true, doneAt: T2 }).where(and(eq(progress.userId, OWNER), eq(progress.itemId, "l2-3")))).rejects.toThrow();
    expect(await rowOf("l2-3")).toMatchObject({ done: false, startedAt: T1 });
  });
});

describe("Insights", () => {
  it("sees nothing of stars or In progress: no done rows, no saves, no notes", async () => {
    await setStarred(OWNER, db, "l1-1", true, T2);
    await setStarted(OWNER, db, "l1-1", true, T2);
    await setStarted(OWNER, db, "cr2", true, T2);
    await setStarted(OWNER, db, "cr2", false, T3);
    expect(await readInsightRows(OWNER, db, { since: T1, notesSince: T1 })).toEqual({ done: [], events: [], notedItems: [] });
  });
});

describe("toggleStar and toggleStarted (signed in as the owner)", () => {
  it("star on and off: the record comes back, every page refreshes, no event", async () => {
    const on = await toggleStar("l1-1", true);
    expect(on).toMatchObject({ ok: true, record: { itemId: "l1-1", done: false, starredAt: expect.any(String), startedAt: null } });
    expect(revalidatePath).toHaveBeenCalledWith("/", "layout");
    expect(await toggleStar("l1-1", false)).toMatchObject({ ok: true, record: { itemId: "l1-1", starredAt: null } });
    expect(await kinds()).toEqual([]);
  });

  it("In progress on and off: the record comes back, no event", async () => {
    expect(await toggleStarted("cr1", true)).toMatchObject({ ok: true, record: { itemId: "cr1", startedAt: expect.any(String) } });
    expect(await toggleStarted("cr1", false)).toMatchObject({ ok: true, record: { itemId: "cr1", startedAt: null } });
    expect(await kinds()).toEqual([]);
  });

  it("In progress on a done item is refused as invalid, without writing, and refreshes the pages (a stale tab sees it done)", async () => {
    await toggleDone("l1-3", true);
    const before = await rowOf("l1-3");
    vi.mocked(revalidatePath).mockClear();
    expect(await toggleStarted("l1-3", true)).toEqual({
      ok: false,
      error: { code: "invalid", field: "started", message: "This item is done, so it can't be marked In progress. Untick it first." },
    });
    expect(await rowOf("l1-3")).toEqual(before);
    expect(revalidatePath).toHaveBeenCalledWith("/", "layout");
    // A done item can still be starred (stars and ticks are independent).
    expect(await toggleStar("l1-3", true)).toMatchObject({ ok: true, record: { done: true, starredAt: expect.any(String) } });
  });

  it("toggleDone(true) clears In progress (also the soft lock's 'Mark done anyway', which calls the same action)", async () => {
    await toggleStarted("l1-4", true);
    expect(await toggleDone("l1-4", true)).toMatchObject({ ok: true, record: { done: true, startedAt: null } });
    expect(await toggleDone("l1-4", false)).toMatchObject({ ok: true, record: { done: false, startedAt: null } });
    expect(await kinds()).toEqual(["l1-4:done", "l1-4:undone"]);
  });

  it("note and link saves keep the star and In progress", async () => {
    await toggleStar("l1-5", true);
    await toggleStarted("l1-5", true);
    expect(await saveNote("l1-5", NOTE)).toMatchObject({ ok: true, record: { starredAt: expect.any(String), startedAt: expect.any(String) } });
    expect(await saveLink("l1-5", LINK)).toMatchObject({ ok: true, record: { starredAt: expect.any(String), startedAt: expect.any(String) } });
  });

  it("rejects unknown ids, the weekly notes and values that aren't true or false, writing nothing", async () => {
    for (const run of [
      () => toggleStar("l99-1", true),
      () => toggleStar("journal", true),
      () => toggleStarted("journal", true),
      () => toggleStarted("x".repeat(65), true),
      () => toggleStar(42 as unknown as string, true),
    ]) {
      expect(await run()).toEqual({ ok: false, error: { code: "invalid", field: "itemId", message: "This item can't be saved." } });
    }
    expect(await toggleStar("l1-1", "yes" as unknown as boolean)).toEqual({ ok: false, error: { code: "invalid", field: "starred", message: "This item can't be saved." } });
    expect(await toggleStarted("l1-1", 1 as unknown as boolean)).toEqual({ ok: false, error: { code: "invalid", field: "started", message: "This item can't be saved." } });
    expect(await db.select().from(progress)).toEqual([]);
    expect(revalidatePath).not.toHaveBeenCalled();
  });
});
