// GET /api/export: the Claude export, authenticated only by a user's export key. A's key returns
// A's sections and progress and never B's; revoked keys and keys of users without a place are
// refused; it is rate-limited, never cached, and never logs a key. Made-up users and keys only.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { eq, sql } from "drizzle-orm";
import { GET } from "@/app/api/export/route";
import type { Db } from "@/db/client";
import { exportToken, user, userSettings } from "@/db/schema";
import { EXPORT_REQUESTS_PER_HOUR } from "@/lib/export-auth";
import { hashExportKey, newExportKey } from "@/lib/export-token";
import { setDone, setLink, setNote, setStarred, setStarted } from "@/lib/progress-db";
import { addExportKey, revokeExportKey, setSection, setWeeklyGoal } from "@/lib/settings-db";
import { OWNER_ID, emptyDb, seedUser, setTestEnv } from "./support/db";

setTestEnv();

let db: Db;
const keys = new Map<string, { key: string; id: string }>();
const A_NOTE = "A's made-up note for Claude.";
const B_NOTE = "B's made-up note, private to B.";

async function addWithKey(userId: string, githubId: string, status: "active" | "waitlisted" | "suspended" = "active") {
  await seedUser(db, { userId, githubId, email: `${userId}@example.com`, status });
  const key = newExportKey();
  const row = await addExportKey(userId, db, hashExportKey(key));
  keys.set(userId, { key, id: row!.id });
}

const call = (authorization?: string) => GET(new Request("http://localhost:3000/api/export", { headers: authorization ? { authorization } : {} }));
const withKey = (userId: string) => call(`Bearer ${keys.get(userId)!.key}`);

beforeEach(async () => {
  process.env.SIGNUP_MODE = "capped";
  db = await emptyDb();
  keys.clear();
  await addWithKey("owner", OWNER_ID);
  await addWithKey("a", "900000000041");
  await addWithKey("b", "900000000042");
  await addWithKey("w", "900000000043", "waitlisted");
  await addWithKey("s", "900000000044", "suspended");
  await setDone("a", db, "l1-1", true);
  await setNote("a", db, "l1-1", A_NOTE);
  await setSection("a", db, "projects", true);
  await setDone("b", db, "l1-2", true);
  await setNote("b", db, "journal", B_NOTE);
  await setLink("b", db, "l1-2", "https://example.com/b-only");
});
afterEach(() => vi.restoreAllMocks());

describe("GET /api/export", () => {
  it("returns only the key's user's sections and progress, never cached", async () => {
    const res = await withKey("a");
    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toBe("no-store");
    const body = (await res.json()) as { format: string; sections: Record<string, boolean>; progress: { itemId: string; note: string }[] };
    expect(body).toMatchObject({ format: "fde-journey-export", version: 1, sections: { roadmap: true, projects: true, scaler: false } });
    expect(body.progress).toEqual([{ itemId: "l1-1", done: true, note: A_NOTE, link: "", doneAt: expect.any(String), updatedAt: expect.any(String), starredAt: null, startedAt: null }]);
    const text = JSON.stringify(body);
    expect(text).not.toContain(B_NOTE);
    expect(text).not.toContain("b-only");
    expect(text).not.toContain("@example.com");
  });

  it("includes each item's starredAt and startedAt (M9, owner's decision 2026-12-09), and never B's", async () => {
    await setStarred("a", db, "l1-1", true, new Date("2026-12-03T08:00:00.000Z"));
    await setStarted("a", db, "k1", true, new Date("2026-12-04T08:00:00.000Z"));
    await setStarred("b", db, "k1", true, new Date("2026-12-05T08:00:00.000Z"));
    const body = (await (await withKey("a")).json()) as { progress: Record<string, unknown>[] };
    expect(body.progress.map((p) => [p.itemId, p.starredAt, p.startedAt])).toEqual([
      ["k1", null, "2026-12-04T08:00:00.000Z"],
      ["l1-1", "2026-12-03T08:00:00.000Z", null],
    ]);
    // Field by field: nothing else on the row reaches Claude.
    expect(Object.keys(body.progress[0]).sort()).toEqual(["done", "doneAt", "itemId", "link", "note", "starredAt", "startedAt", "updatedAt"]);
  });

  it("lists what is In progress as the app shows it, apart from the raw startedAt (M40)", async () => {
    await setStarted("a", db, "k1", true, new Date("2026-12-04T08:00:00.000Z"));
    await setDone("a", db, "r2-1-1", true, new Date("2026-12-05T08:00:00.000Z"));
    // Done itself, a locked Scaler class, a hidden admin resource: none of them.
    await setDone("a", db, "r1-1-1", true);
    await setStarted("a", db, "s1-1", true);
    await setStarted("a", db, "xr2-2-9", true);
    await setStarted("b", db, "k2", true);
    const body = (await (await withKey("a")).json()) as { inProgress: unknown[]; progress: { itemId: string; startedAt: string | null }[] };
    expect(body.inProgress).toEqual([
      { itemId: "k1", since: "2026-12-04T08:00:00.000Z" },
      { itemId: "l2-1", since: "2026-12-05T08:00:00.000Z" },
    ]);
    // The raw marks stay as they were: the task has none, and no entry of its own.
    expect(body.progress.find((p) => p.itemId === "k1")?.startedAt).toBe("2026-12-04T08:00:00.000Z");
    expect(body.progress.some((p) => p.itemId === "l2-1")).toBe(false);
  });

  it("carries a roadmap task's description (M15) on its progress entry, and only where the task has one", async () => {
    await setDone("a", db, "l2-6", true);
    await setNote("a", db, "l4-12", "A's made-up note on running a model locally.");
    const body = (await (await withKey("a")).json()) as { progress: Record<string, unknown>[] };
    const byId = new Map(body.progress.map((p) => [p.itemId, p]));
    expect(byId.get("l2-6")).toMatchObject({ itemId: "l2-6", done: true, description: expect.stringMatching(/^Write the NexusRAG one-page design doc: start with a use-case qualification check/) });
    expect(byId.get("l4-12")?.description).toBe(
      "Run an open-weight model locally (Ollama or vLLM), swap it into NexusRAG behind the same interface, then compare answer quality, speed and cost with the hosted model",
    );
    // Every other field is as before; tasks without a description get no field at all.
    expect(Object.keys(byId.get("l2-6")!).sort()).toEqual(["description", "done", "doneAt", "itemId", "link", "note", "starredAt", "startedAt", "updatedAt"]);
    expect("description" in byId.get("l1-1")!).toBe(false);
  });

  it("carries a lab's task (M18, one entry per lab since M19) on its progress entry, and nothing else changes", async () => {
    await setDone("a", db, "lb2-5-1", true);
    await setNote("a", db, "lb2-8-2", "A's made-up lab note.");
    const body = (await (await withKey("a")).json()) as { progress: Record<string, unknown>[] };
    const byId = new Map(body.progress.map((p) => [p.itemId, p]));
    expect(byId.get("lb2-5-1")).toMatchObject({ itemId: "lb2-5-1", done: true, labFor: "l2-5" });
    expect(byId.get("lb2-8-2")).toMatchObject({ itemId: "lb2-8-2", done: false, note: "A's made-up lab note.", labFor: "l2-8" });
    expect(Object.keys(byId.get("lb2-5-1")!).sort()).toEqual(["done", "doneAt", "itemId", "labFor", "link", "note", "starredAt", "startedAt", "updatedAt"]);
    expect("labFor" in byId.get("l1-1")!).toBe(false);
  });

  it("leaves Scaler items out while Scaler is locked for the key's user; the owner always has them", async () => {
    await setDone("a", db, "s1-1", true);
    await setDone("owner", db, "s1-2", true);
    const a = (await (await withKey("a")).json()) as { progress: { itemId: string }[] };
    expect(a.progress.map((p) => p.itemId)).toEqual(["l1-1"]);
    const owner = (await (await withKey("owner")).json()) as { progress: { itemId: string }[] };
    expect(owner.progress.map((p) => p.itemId)).toEqual(["s1-2"]);
    await db.insert(userSettings).values({ userId: "a", scalerUnlockedAt: new Date() }).onConflictDoUpdate({ target: userSettings.userId, set: { scalerUnlockedAt: new Date() } });
    const unlocked = (await (await withKey("a")).json()) as { progress: { itemId: string }[] };
    expect(unlocked.progress.map((p) => p.itemId)).toEqual(["l1-1", "s1-1"]);
  });

  it("includes the key's user's weekly goal (M5b) and nobody else's: null without one", async () => {
    await setWeeklyGoal("a", db, 6);
    await setWeeklyGoal("b", db, 20);
    const a = (await (await withKey("a")).json()) as { weeklyGoal: number | null };
    expect(a.weeklyGoal).toBe(6);
    const b = (await (await withKey("b")).json()) as { weeklyGoal: number | null };
    expect(b.weeklyGoal).toBe(20);
    await setWeeklyGoal("a", db, null);
    expect(((await (await withKey("a")).json()) as { weeklyGoal: number | null }).weeklyGoal).toBeNull();
    // The owner has no settings row at all.
    expect(((await (await withKey("owner")).json()) as { weeklyGoal: number | null }).weeklyGoal).toBeNull();
  });

  it("B's key returns B's data, and the owner's key the owner's (with every section)", async () => {
    const b = (await (await withKey("b")).json()) as { progress: { itemId: string }[] };
    expect(b.progress.map((p) => p.itemId)).toEqual(["journal", "l1-2"]);
    const owner = (await (await withKey("owner")).json()) as { sections: Record<string, boolean>; progress: unknown[] };
    expect(owner.sections).toMatchObject({ scaler: true, projects: true, career: true });
    expect(owner.progress).toEqual([]);
  });

  it.each([
    ["no header", undefined],
    ["a cookie-style value", "better-auth.session_token=x"],
    ["Basic auth", "Basic dXNlcjpwYXNz"],
    ["a malformed key", "Bearer fdej_short"],
    ["an unknown key", `Bearer ${"fdej_" + "A".repeat(43)}`],
  ])("refuses %s with 401", async (_label, header) => {
    const res = await call(header);
    expect(res.status).toBe(401);
    expect(res.headers.get("www-authenticate")).toMatch(/^Bearer/);
    expect(res.headers.get("cache-control")).toBe("no-store");
  });

  it("refuses a revoked key, and keys of waitlisted, suspended and deleted users", async () => {
    await revokeExportKey("a", db, keys.get("a")!.id);
    expect((await withKey("a")).status).toBe(401);
    expect((await withKey("w")).status).toBe(401);
    expect((await withKey("s")).status).toBe(401);
    const bKey = keys.get("b")!.key;
    await db.delete(user).where(eq(user.id, "b"));
    expect((await call(`Bearer ${bKey}`)).status).toBe(401);
  });

  it("in owner-only mode, only the owner's key works", async () => {
    process.env.SIGNUP_MODE = "";
    expect((await withKey("a")).status).toBe(401);
    expect((await withKey("owner")).status).toBe(200);
  });

  it("records when a key was last used, and limits requests per key per hour", async () => {
    await db.update(exportToken).set({ windowStart: new Date(), windowCount: EXPORT_REQUESTS_PER_HOUR - 1 }).where(eq(exportToken.userId, "a"));
    expect((await withKey("a")).status).toBe(200);
    const limited = await withKey("a");
    expect(limited.status).toBe(429);
    expect(limited.headers.get("retry-after")).toBe("3600");
    // Other keys have their own allowance; the window resets after an hour.
    expect((await withKey("b")).status).toBe(200);
    await db.update(exportToken).set({ windowStart: new Date(Date.now() - 61 * 60 * 1000) }).where(eq(exportToken.userId, "a"));
    expect((await withKey("a")).status).toBe(200);
    const [row] = await db.select().from(exportToken).where(eq(exportToken.userId, "a"));
    expect(row).toMatchObject({ lastUsedAt: expect.any(Date), windowCount: 1 });
  });

  it("is read-only for the user's data, and answers 405 to anything but GET", async () => {
    const route = await import("@/app/api/export/route");
    expect(Object.keys(route).filter((k) => k !== "GET")).toEqual([]);
  });

  it("a failure answers 500 and logs names and codes only, never the key", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    await db.execute(sql`alter table export_token rename to export_token_unavailable`);
    try {
      const res = await withKey("a");
      expect(res.status).toBe(500);
      const logged = log.mock.calls.flat().join(" ");
      expect(logged).toMatch(/^Export failed \(/);
      expect(logged).not.toContain(keys.get("a")!.key);
      expect(logged).not.toContain(hashExportKey(keys.get("a")!.key));
    } finally {
      await db.execute(sql`alter table export_token_unavailable rename to export_token`);
    }
  });
});
