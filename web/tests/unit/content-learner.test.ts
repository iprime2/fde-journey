// What learners get from admin-added content (M6a): published items on Roadmap and Reading (drafts
// and hidden ones nowhere), saving progress on them, the navigation counts, Insights, both exports,
// and the in-app notifications, per user. Two made-up users, A and B, never see or change each
// other's state; every statement on user_notification_state carries a user filter.
import { beforeEach, describe, expect, it, vi } from "vitest";
import { LABS } from "@/content/labs";

const request = vi.hoisted(() => ({ headers: new Headers() }));
const nextHeaders = vi.hoisted(() => () => ({
  headers: async () => request.headers,
  cookies: async () => ({ get: () => undefined, set: () => {} }),
}));
vi.mock("next/headers", nextHeaders);
vi.mock("next/headers.js", nextHeaders);
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/navigation", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/navigation")>()),
  redirect: (url: string) => {
    throw new Error(`REDIRECT ${url}`);
  },
}));

import { and, eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { markNotificationsSeen } from "@/app/actions/notifications";
import { saveLink, saveNote, toggleDone, toggleStar, toggleStarted } from "@/app/actions/progress";
import { trackerContent } from "@/content/tracker-data";
import type { TrackerContent } from "@/content/types";
import type { Db } from "@/db/client";
import { notification, progress, userNotificationState } from "@/db/schema";
import * as adminDb from "@/lib/admin-db";
import { getPublishedContent, isPublishedItem } from "@/lib/content";
import * as contentDb from "@/lib/content-db";
import type { ContentDraftInput } from "@/lib/content-items";
import { taskTitle } from "@/lib/content-items";
import { getInsights, getProgress } from "@/lib/data";
import { getNotifications, parseUpTo } from "@/lib/notifications";
import { readNotifications, setNotificationsSeen } from "@/lib/notification-db";
import { buildClaudeExport, buildMyData } from "@/lib/settings";
import { navCounts } from "@/lib/summary";
import { readingView, roadmapView } from "@/lib/views";
import { checkSqlText } from "./support/query-guard";
import { OWNER_ID, emptyDb, recordStatements, seedUser, setTestEnv } from "./support/db";

setTestEnv();

let db: Db;
const cookies = new Map<string, string>();
const as = (userId: string | null) => {
  request.headers = new Headers(userId ? { cookie: cookies.get(userId)! } : {});
};
/** Accounts made well before any item is published, so every notice is news to them. */
const LONG_AGO = new Date("2026-01-01T00:00:00Z");
let gh = 0;
async function add(userId: string, createdAt = LONG_AGO) {
  gh += 1;
  const githubId = userId === "owner" ? OWNER_ID : `94000000${String(gh).padStart(4, "0")}`;
  cookies.set(userId, (await seedUser(db, { userId, githubId, email: `${userId}@example.com`, githubLogin: userId, createdAt })).cookie);
}

const PAPER: ContentDraftInput = { kind: "paper", week: "2026-12-07", title: "A made-up paper", url: "https://example.com/p1", by: "Example Author", why: "Made-up reason.", core: true };
const BOOK: ContentDraftInput = { kind: "book", title: "A made-up book", url: "https://example.com/b1", by: "Example Press", why: "Made-up reason." };
const RESOURCE: ContentDraftInput = {
  kind: "resource",
  taskId: "l1-1",
  title: "A made-up video",
  url: "https://example.com/r1",
  by: "Example Channel",
  resourceType: "video",
  length: "20 min",
  level: "beginner",
  core: true,
  why: "Made-up reason.",
};

/** As the owner: add and publish items. */
async function publish(input: ContentDraftInput): Promise<string> {
  as("owner");
  const created = await contentDb.createItem(input);
  if (!created.ok) throw new Error(created.error.message);
  const published = await contentDb.publishItem(created.value.item.id);
  if (!published.ok) throw new Error(published.error.message);
  return created.value.item.id;
}
async function draft(input: ContentDraftInput): Promise<string> {
  as("owner");
  const created = await contentDb.createItem(input);
  if (!created.ok) throw new Error(created.error.message);
  return created.value.item.id;
}
async function hide(id: string) {
  as("owner");
  expect((await contentDb.hideItem(id)).ok).toBe(true);
}

/** Published: xp1, xb1, xr1-1-1. Draft: xp2. Hidden (was published): xb2. */
async function seedContent() {
  await publish(PAPER);
  await publish(BOOK);
  await publish(RESOURCE);
  await draft({ ...PAPER, title: "A made-up draft", url: "https://example.com/p2" });
  await publish({ ...BOOK, title: "A made-up hidden book", url: "https://example.com/b2" });
  await hide("xb2");
}

beforeEach(async () => {
  process.env.SIGNUP_MODE = "capped";
  db = await emptyDb();
  cookies.clear();
  await add("owner");
  await add("a");
  await add("b");
});

const today = "2026-12-05";
const rowsOf = (cards: ReturnType<typeof readingView>) => cards.flatMap((c) => c.rows.flatMap((r) => [r, ...(r.resources?.rows ?? [])]));

describe("Roadmap and Reading", () => {
  it("show published items after the code items; drafts and hidden ones nowhere", async () => {
    await seedContent();
    as("a");
    const added = await getPublishedContent();
    expect(added.ids.sort()).toEqual(["xb1", "xp1", "xr1-1-1"]);

    const reading = readingView(trackerContent, await getProgress(), today, added);
    const papers = reading.find((c) => c.key === "papers")!.rows;
    const books = reading.find((c) => c.key === "books")!.rows;
    expect(papers).toHaveLength(trackerContent.papers.length + 1);
    // In its week (design spec 11.5): after the week's code papers, before the next week's.
    const at = papers.findIndex((r) => r.id === "xp1");
    expect(papers[at]).toMatchObject({ id: "xp1", title: "A made-up paper", url: "https://example.com/p1", index: "Week of 7 Dec", meta: "Example Author · Core", publishedAt: expect.any(String) });
    expect(papers[at - 1].index).toBe("Week of 7 Dec");
    expect(papers[at + 1].index).not.toBe("Week of 7 Dec");
    expect(books.map((r) => r.id)).toEqual([...trackerContent.books.map((_, i) => `bk${i + 1}`), "xb1"]);

    const roadmap = roadmapView(trackerContent, await getProgress(), today, LABS, added);
    const task = roadmap[0].rows.find((r) => r.id === "l1-1")!;
    const codeCount = trackerContent.resources["l1-1"]?.items.length ?? 0;
    expect(task.resources!.rows).toHaveLength(codeCount + 1);
    expect(task.resources!.rows.at(-1)).toMatchObject({ id: "xr1-1-1", index: `${codeCount + 1}.`, core: true, meta: "Example Channel · Video · 20 min · Beginner" });
    expect(task.searchExtra).toContain("A made-up video");

    const all = [...rowsOf(reading), ...rowsOf(roadmap)].map((r) => r.id);
    for (const hidden of ["xp2", "xb2"]) expect(all).not.toContain(hidden);
    expect(JSON.stringify([reading, roadmap])).not.toContain("made-up draft");
    expect(JSON.stringify([reading, roadmap])).not.toContain("hidden book");
  });

  it("a task with only admin resources gets a resource list", async () => {
    const bare = trackerContent.phases.flatMap((p) => p.tasks.map((_, j) => `l${p.n}-${j + 1}`)).find((id) => !(trackerContent as TrackerContent).resources[id]);
    if (!bare) return; // every task has code resources today; nothing to check
    await publish({ ...RESOURCE, taskId: bare });
    as("a");
    const row = roadmapView(trackerContent, await getProgress(), today, LABS, await getPublishedContent())
      .flatMap((c) => c.rows)
      .find((r) => r.id === bare)!;
    expect(row.resources).toMatchObject({ taskId: bare, start: "", done: 0, rows: [{ index: "1." }] });
  });

  it("are refused to visitors without a session", async () => {
    as(null);
    await expect(getPublishedContent()).rejects.toThrow(/REDIRECT \/login/);
  });
});

describe("saving progress on admin items", () => {
  beforeEach(seedContent);

  it("works on published ids, through the same actions and table as code items", async () => {
    as("a");
    expect(await toggleDone("xr1-1-1", true)).toMatchObject({ ok: true, record: { itemId: "xr1-1-1", done: true } });
    expect(await saveNote("xp1", "A's made-up note.")).toMatchObject({ ok: true, record: { note: "A's made-up note." } });
    expect(await saveLink("xb1", "https://example.com/a-notes")).toMatchObject({ ok: true });
    // M9: stars and In progress too.
    expect(await toggleStar("xp1", true)).toMatchObject({ ok: true, record: { itemId: "xp1", starredAt: expect.any(String) } });
    expect(await toggleStarted("xb1", true)).toMatchObject({ ok: true, record: { itemId: "xb1", startedAt: expect.any(String) } });
    expect([...(await getProgress()).keys()].sort()).toEqual(["xb1", "xp1", "xr1-1-1"]);
    // The task's resource bar and core count include it (the soft lock reads these).
    const task = roadmapView(trackerContent, await getProgress(), today, LABS, await getPublishedContent())[0].rows.find((r) => r.id === "l1-1")!;
    expect(task.resources!.done).toBe(1);
  });

  it("is refused on a draft, a hidden item and an unknown id, writing nothing", async () => {
    as("a");
    for (const id of ["xp2", "xb2", "xp99", "xr9-9-9"]) {
      expect(await toggleDone(id, true)).toEqual({ ok: false, error: { code: "invalid", field: "itemId", message: "This item can't be saved." } });
      expect(await saveNote(id, "x")).toMatchObject({ ok: false, error: { code: "invalid", field: "itemId" } });
      expect(await saveLink(id, "https://example.com")).toMatchObject({ ok: false, error: { code: "invalid", field: "itemId" } });
      expect(await toggleStar(id, true)).toEqual({ ok: false, error: { code: "invalid", field: "itemId", message: "This item can't be saved." } });
      expect(await toggleStarted(id, true)).toEqual({ ok: false, error: { code: "invalid", field: "itemId", message: "This item can't be saved." } });
    }
    expect(await toggleDone("xq1", true)).toMatchObject({ ok: false, error: { code: "invalid", field: "itemId" } });
    expect((await getProgress()).size).toBe(0);
  });

  it("looks admin ids up in the database (one query) and code ids never", async () => {
    as("a");
    const statements = recordStatements(db);
    statements.length = 0;
    await toggleDone("l1-1", true);
    expect(statements.some((s) => s.includes("content_item"))).toBe(false);
    statements.length = 0;
    await toggleDone("xp1", true);
    expect(statements.filter((s) => s.includes(`from "content_item"`)).map((s) => s.trim())).toEqual([`select 1 as ok from "content_item" where "id" = $1 and "status" = 'published' limit 1`]);
    expect(await isPublishedItem(db, "l1-1")).toBe(false);
  });

  it("keeps saved progress when an item is hidden, but it no longer shows or counts", async () => {
    as("a");
    await toggleDone("xp1", true);
    await saveNote("xp1", "Kept made-up note.");
    expect(navCounts(trackerContent, await getProgress(), await getPublishedContent()).reading).toEqual({ done: 1, total: trackerContent.papers.length + trackerContent.books.length + 2 });
    await hide("xp1");
    as("a");
    const row = (await db.select().from(progress).where(and(eq(progress.userId, "a"), eq(progress.itemId, "xp1"))))[0];
    expect(row).toMatchObject({ done: true, note: "Kept made-up note." });
    const added = await getPublishedContent();
    expect(navCounts(trackerContent, await getProgress(), added).reading).toEqual({ done: 0, total: trackerContent.papers.length + trackerContent.books.length + 1 });
    expect(rowsOf(readingView(trackerContent, await getProgress(), today, added)).map((r) => r.id)).not.toContain("xp1");
    expect(await toggleDone("xp1", false)).toMatchObject({ ok: false, error: { code: "invalid" } });
  });
});

describe("two users on one admin item", () => {
  beforeEach(seedContent);

  it("A's saves change only A's row; B's tick and note on the same item stay exactly as they were", async () => {
    as("b");
    await toggleDone("xp1", true);
    await saveNote("xp1", "B's made-up note, private to B.");
    const bRow = async () => (await db.select().from(progress).where(eq(progress.userId, "b")))[0];
    const before = await bRow();
    as("a");
    const saved = await saveNote("xp1", "A's made-up note.");
    expect(saved).toMatchObject({ ok: true, record: { itemId: "xp1", done: false, note: "A's made-up note." } });
    expect(await bRow()).toEqual(before);
    expect(JSON.stringify([...(await getProgress()).values()])).not.toContain("B's made-up");
  });
});

describe("Insights and the admin done counts", () => {
  beforeEach(seedContent);

  it("count published admin items like code items, and hidden ones not at all", async () => {
    as("a");
    await toggleDone("xr1-1-1", true);
    await toggleDone("xp1", true);
    const before = await getInsights();
    expect(before.thisWeek.done).toBe(2);
    expect(before.weekly.at(-1)!.byKind).toMatchObject({ resources: 1, reading: 1 });
    expect(before.thisMonth.resourcesDone).toBe(1);
    await hide("xp1");
    as("a");
    const after = await getInsights();
    expect(after.thisWeek.done).toBe(1);
    expect(after.weekly.at(-1)!.byKind).toMatchObject({ resources: 1, reading: 0 });

    as("owner");
    // The overview's "done this week" (all users) ignores the tick on the hidden item too: A's
    // resource only. Ticks on a draft (written straight to the table) count nowhere either.
    await db.execute(sql`insert into "progress" ("user_id", "item_id", "done", "done_at") values ('b', 'xp2', true, now())`);
    expect((await adminDb.getAdminOverview()).doneThisWeek).toBe(1);
    const users = await adminDb.listAdminUsers({ q: "a" });
    expect(users.rows.find((r) => r.id === "a")?.done).toMatchObject({ resources: 1, reading: 0, total: 1 });
  });
});

describe("exports", () => {
  beforeEach(seedContent);

  it("include progress on published items in the same shape; the Claude export leaves out hidden and draft ones", async () => {
    as("a");
    await toggleDone("xp1", true);
    await toggleDone("xb2", true); // refused: hidden
    await saveNote("xb1", "Made-up book note.");
    // A row on an item that was hidden after it was saved.
    await saveNote("xr1-1-1", "Made-up resource note.");
    await hide("xr1-1-1");
    const claude = await buildClaudeExport(db, "a", false);
    expect(Object.keys(claude).sort()).toEqual(["addedItems", "exportedAt", "format", "inProgress", "jobs", "learningLog", "progress", "sections", "timeZone", "version", "weeklyGoal", "weeklyPlan"]);
    expect(claude).toMatchObject({ format: "fde-journey-export", version: 1 });
    expect(claude.progress.map((p) => p.itemId)).toEqual(["xb1", "xp1"]);
    expect(claude.progress[1]).toEqual({ itemId: "xp1", done: true, note: "", link: "", doneAt: expect.any(String), updatedAt: expect.any(String), starredAt: null, startedAt: null });
    const mine = await buildMyData(db, "a", false);
    expect(Object.keys(mine).sort()).toEqual(["events", "exportedAt", "format", "jobs", "learningLog", "notifications", "profile", "progress", "settings", "suggestions", "version", "weeklyPlan"]);
    expect(mine.suggestions).toEqual([]);
    expect(mine.jobs).toEqual([]);
    expect(mine.notifications).toEqual({ seenAt: null, devices: [] });
    // Download my data is everything the user saved, including the note on the item hidden since.
    expect(mine.progress.map((p) => p.itemId)).toEqual(["xb1", "xp1", "xr1-1-1"]);
    // B's exports have none of A's rows.
    expect((await buildClaudeExport(db, "b", false)).progress).toEqual([]);
  });

  it("add a roadmap task's description (M15) to the Claude export only, never to Download my data", async () => {
    as("a");
    await toggleDone("l2-6", true);
    const claudeRow = (await buildClaudeExport(db, "a", false)).progress.find((p) => p.itemId === "l2-6");
    expect(claudeRow?.description).toMatch(/^Write the NexusRAG one-page design doc/);
    const mineRow = (await buildMyData(db, "a", false)).progress.find((p) => p.itemId === "l2-6");
    expect(mineRow).toBeDefined();
    expect("description" in mineRow!).toBe(false);
  });

  it("list every published item's public fields in the Claude export, never drafts or hidden ones", async () => {
    as("b");
    const { addedItems } = await buildClaudeExport(db, "b", false);
    // Published: xp1, xb1 and xr1-1-1. Draft xp2 and hidden xb2 never appear.
    expect(addedItems).toEqual([
      { id: "xp1", kind: "paper", title: "A made-up paper", url: "https://example.com/p1", by: "Example Author", core: true, week: "2026-12-07" },
      { id: "xb1", kind: "book", title: "A made-up book", url: "https://example.com/b1", by: "Example Press", core: false },
      { id: "xr1-1-1", kind: "resource", title: "A made-up video", url: "https://example.com/r1", by: "Example Channel", core: true, taskId: "l1-1" },
    ]);
    const text = JSON.stringify(addedItems);
    for (const hidden of ["xp2", "xb2", "made-up draft", "hidden book", "owner", "status", "published", "created"]) expect(text).not.toContain(hidden);
    await hide("xp1");
    expect((await buildClaudeExport(db, "b", false)).addedItems.map((i) => i.id)).toEqual(["xb1", "xr1-1-1"]);
  });

  it("put the user's own seen time in Download my data", async () => {
    as("a");
    const marked = await markNotificationsSeen();
    const seenAt = marked.ok ? marked.value.seenAt : "";
    expect((await buildMyData(db, "a", false)).notifications).toEqual({ seenAt, devices: [] });
    expect((await buildMyData(db, "b", false)).notifications).toEqual({ seenAt: null, devices: [] });
  });
});

describe("notifications", () => {
  it("count unread per user, mark seen, and drop items hidden since", async () => {
    await publish(PAPER);
    await publish(RESOURCE);
    as("a");
    const first = await getNotifications();
    expect(first.unread).toBe(2);
    expect(first.items.map((n) => [n.itemId, n.text, n.href, n.unread])).toEqual([
      ["xr1-1-1", `New resource for ${taskTitle(trackerContent, "l1-1")}: A made-up video`, "/roadmap#item-xr1-1-1", true],
      ["xp1", "New reading: A made-up paper", "/reading#item-xp1", true],
    ]);
    expect(first.items[0]).toMatchObject({ path: "/roadmap", anchor: "item-xr1-1-1", kind: "resource", taskId: "l1-1", itemTitle: "A made-up video" });

    // Marking seen up to the newest shown covers it (times are compared to the millisecond).
    expect(await markNotificationsSeen(first.items[0].createdAt)).toEqual({ ok: true, value: { seenAt: first.items[0].createdAt, moved: true } });
    expect((await getNotifications()).unread).toBe(0);
    // B is untouched.
    as("b");
    expect((await getNotifications()).unread).toBe(2);

    // A new item is unread again for A; hiding it drops it from the list and the count.
    await publish(BOOK);
    as("a");
    expect((await getNotifications()).unread).toBe(1);
    await hide("xb1");
    as("a");
    const afterHide = await getNotifications();
    expect(afterHide.unread).toBe(0);
    expect(afterHide.items.map((n) => n.itemId)).toEqual(["xr1-1-1", "xp1"]);
    // Unhidden (a draft) it stays out; published again it is back, with its original notice, not unread.
    as("owner");
    await contentDb.unhideItem("xb1");
    as("a");
    expect((await getNotifications()).items.map((n) => n.itemId)).not.toContain("xb1");
    as("owner");
    await contentDb.publishItem("xb1");
    as("a");
    const back = await getNotifications();
    expect(back.items.map((n) => n.itemId)).toEqual(["xb1", "xr1-1-1", "xp1"]);
    expect(back.unread).toBe(1);
    expect(await db.select().from(notification)).toHaveLength(3);
  });

  it("show the item's current title, not the one stored at publish time", async () => {
    await publish(PAPER);
    as("owner");
    await contentDb.updateItem("xp1", { ...PAPER, title: "A renamed made-up paper" });
    as("a");
    expect((await getNotifications()).items[0]).toMatchObject({ text: "New reading: A renamed made-up paper", itemTitle: "A renamed made-up paper" });
    expect((await db.select().from(notification))[0].title).toBe("New reading: A made-up paper");
  });

  it("only ever move the seen time forward, refreshing the pages only when it moved", async () => {
    await publish(PAPER);
    as("a");
    const refresh = vi.mocked(revalidatePath);
    refresh.mockClear();
    const first = await markNotificationsSeen("2026-06-01T00:00:00.000Z");
    expect(first).toEqual({ ok: true, value: { seenAt: "2026-06-01T00:00:00.000Z", moved: true } });
    expect(refresh).toHaveBeenCalledTimes(1);
    // Earlier, or the same: nothing changes and nothing is refreshed.
    expect(await markNotificationsSeen("2026-01-02T00:00:00.000Z")).toEqual({ ok: true, value: { seenAt: "2026-06-01T00:00:00.000Z", moved: false } });
    expect(await markNotificationsSeen("2026-06-01T00:00:00.000Z")).toEqual({ ok: true, value: { seenAt: "2026-06-01T00:00:00.000Z", moved: false } });
    expect(refresh).toHaveBeenCalledTimes(1);
    // Left out: now.
    const now = await markNotificationsSeen();
    expect(now).toMatchObject({ ok: true, value: { moved: true } });
    expect(refresh).toHaveBeenCalledTimes(2);
    expect(await markNotificationsSeen("not a time")).toMatchObject({ ok: false, error: { code: "invalid", field: "upTo" } });
    expect(refresh).toHaveBeenCalledTimes(2);
    expect((await db.select().from(userNotificationState)).map((r) => r.userId)).toEqual(["a"]);
  });

  it("cap a time from the future at the database's clock", async () => {
    as("a");
    const result = await markNotificationsSeen("2999-01-01T00:00:00.000Z");
    expect(result).toMatchObject({ ok: true, value: { moved: true } });
    const { rows } = (await db.execute(sql`select (extract(epoch from now()) * 1000)::float8 as now`)) as unknown as { rows: { now: number }[] };
    const now = rows[0].now;
    const stored = Date.parse(result.ok ? result.value.seenAt : "");
    expect(stored).toBeLessThanOrEqual(Number(now));
    expect(Number(now) - stored).toBeLessThan(60_000);
    // A later notice is still news.
    await publish(BOOK);
    as("a");
    expect((await getNotifications()).unread).toBe(1);
  });

  it("read upTo: a time, or now when left out", () => {
    expect(parseUpTo(undefined)).toEqual({ ok: true, at: null });
    expect(parseUpTo(null)).toEqual({ ok: true, at: null });
    expect(parseUpTo("2026-12-05T00:00:00Z")).toEqual({ ok: true, at: new Date("2026-12-05T00:00:00Z") });
    for (const bad of [42, "soon", "", "2026-12-05T00:00:00Z".padEnd(41, " ")]) expect(parseUpTo(bad)).toEqual({ ok: false });
  });

  it("count nothing as new for an account created after the notices", async () => {
    await publish(PAPER);
    await add("newcomer", new Date(Date.now() + 1000));
    as("newcomer");
    const view = await getNotifications();
    expect(view.items).toHaveLength(1);
    expect(view.unread).toBe(0);
  });

  it("list the latest 20, and count the unread among them", async () => {
    for (let i = 1; i <= 22; i++) await publish({ ...PAPER, title: `Made-up paper ${i}`, url: `https://example.com/p${i}` });
    as("a");
    const view = await getNotifications();
    expect(view.items).toHaveLength(20);
    expect(view.items[0].itemTitle).toBe("Made-up paper 22");
    expect(view.unread).toBe(20);
  });

  it("refuse visitors without a session", async () => {
    as(null);
    expect(await markNotificationsSeen()).toMatchObject({ ok: false, error: { code: "signed-out" } });
    await expect(getNotifications()).rejects.toThrow(/REDIRECT \/login/);
    expect(await db.select().from(userNotificationState)).toEqual([]);
    as("a");
    expect(await getNotifications()).toEqual({ items: [], unread: 0 });
  });

  it("refuse to run without a user id", async () => {
    for (const bad of ["", undefined, null]) {
      await expect(readNotifications(bad as unknown as string, db)).rejects.toThrow("A user id is required");
      await expect(setNotificationsSeen(bad as unknown as string, db, new Date())).rejects.toThrow("A user id is required");
    }
  });

  it("send every statement on user_notification_state with a user filter", async () => {
    const statements = recordStatements(db);
    statements.length = 0;
    await publish(PAPER);
    for (const who of ["a", "b"]) {
      as(who);
      await getNotifications();
      await markNotificationsSeen();
      await markNotificationsSeen("2026-01-01T00:00:00.000Z");
    }
    const touching = statements.filter((s) => /\b(from|into|update|join)\s+"?user_notification_state"?(?![\w."])/i.test(s));
    expect(touching.length).toBeGreaterThanOrEqual(6);
    expect(touching.filter((s) => checkSqlText(s).length > 0)).toEqual([]);
  });
});
