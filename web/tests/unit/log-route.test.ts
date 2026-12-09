// POST /api/log (M10, docs/M10-DESIGN.md "The mentor endpoint"): a Claude session adds to ONE
// person's learning log with that person's write-enabled export key. Refusals (401 for no, unknown
// or revoked keys and for people without a place; 403 for a read-only key and a hidden section),
// the 60-an-hour limit shared with /api/export, the body and operation limits, all-or-nothing,
// ref replays, no reaching another person's topic by name, and nothing personal in the logs.
// Made-up users, keys and topics only.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { eq, sql } from "drizzle-orm";
import { GET as exportGET } from "@/app/api/export/route";
import { POST } from "@/app/api/log/route";
import type { Db } from "@/db/client";
import { exportToken, user } from "@/db/schema";
import { EXPORT_REQUESTS_PER_HOUR } from "@/lib/export-auth";
import { hashExportKey, newExportKey } from "@/lib/export-token";
import { LOG_MESSAGES } from "@/lib/log";
import { readLogState } from "@/lib/log-db";
import { LOG_API_MAX_BYTES, LOG_API_MAX_OPERATIONS } from "@/lib/log-types";
import { addExportKey, ensureOwnerSettings, revokeExportKey, setSection } from "@/lib/settings-db";
import { OWNER_ID, emptyDb, seedUser, setTestEnv } from "./support/db";

setTestEnv();

const NOW = Date.parse("2026-12-09T12:00:00.000Z");
const TODAY = "2026-12-09";

let db: Db;
/** Each person's write-enabled key, and a read-only one. */
const keys = new Map<string, { key: string; id: string }>();
const readOnly = new Map<string, string>();

async function addWithKeys(userId: string, githubId: string, status: "active" | "waitlisted" | "suspended" = "active") {
  await seedUser(db, { userId, githubId, email: `${userId}@example.com`, status });
  const key = newExportKey();
  const row = await addExportKey(userId, db, hashExportKey(key), true);
  keys.set(userId, { key, id: row!.id });
  const ro = newExportKey();
  await addExportKey(userId, db, hashExportKey(ro));
  readOnly.set(userId, ro);
  // The owner's row starts with every section on, as the app makes it.
  if (userId === "owner") await ensureOwnerSettings(userId, db);
  await db.execute(sql`insert into "user_settings" ("user_id", "time_zone") values (${userId}, 'Europe/London') on conflict ("user_id") do update set "time_zone" = 'Europe/London'`);
}

const post = (body: unknown, authorization?: string, raw = false) =>
  POST(
    new Request("http://localhost:3000/api/log", {
      method: "POST",
      headers: { "content-type": "application/json", ...(authorization ? { authorization } : {}) },
      body: raw ? (body as string) : JSON.stringify(body),
    }),
  );
const as = (userId: string, body: unknown) => post(body, `Bearer ${keys.get(userId)!.key}`);
const ops = (...operations: Record<string, unknown>[]) => ({ operations });
const json = async (res: Response) => (await res.json()) as Record<string, unknown>;

const rowsOf = async <T = Record<string, unknown>,>(query: ReturnType<typeof sql>) => ((await db.execute(query)) as unknown as { rows: T[] }).rows;
const everything = async () => ({
  topics: await rowsOf(sql`select * from "learning_topic" order by "id"`),
  revisions: await rowsOf(sql`select * from "learning_revision" order by "id"`),
  weak: await rowsOf(sql`select * from "weak_area" order by "id"`),
  refs: await rowsOf(sql`select * from "log_request" order by "user_id", "ref"`),
  focus: await rowsOf(sql`select "user_id", "current_focus" from "user_settings" order by "user_id"`),
});

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ["Date"], now: NOW });
  process.env.SIGNUP_MODE = "capped";
  db = await emptyDb();
  keys.clear();
  readOnly.clear();
  await addWithKeys("owner", OWNER_ID);
  await addWithKeys("a", "900000000051");
  await addWithKeys("b", "900000000052");
  await addWithKeys("w", "900000000053", "waitlisted");
  await addWithKeys("s", "900000000054", "suspended");
  await setSection("a", db, "log", true);
  await setSection("b", db, "log", true);
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("POST /api/log: who", () => {
  it("answers 401 without a key, with an unknown or revoked key, and for waitlisted, suspended and deleted people", async () => {
    const body = ops({ op: "setFocus", focus: "Made-up focus" });
    const before = await everything();
    const none = await post(body);
    expect(none.status).toBe(401);
    expect(none.headers.get("www-authenticate")).toMatch(/^Bearer /);
    expect((await post(body, "Bearer fdej_not-a-real-key-at-all-0000000000000000000")).status).toBe(401);
    expect((await post(body, "Basic abc")).status).toBe(401);
    expect((await as("w", body)).status).toBe(401);
    expect((await as("s", body)).status).toBe(401);
    await revokeExportKey("a", db, keys.get("a")!.id);
    expect((await as("a", body)).status).toBe(401);
    const bKey = keys.get("b")!.key;
    await db.delete(user).where(eq(user.id, "b"));
    expect((await post(body, `Bearer ${bKey}`)).status).toBe(401);
    expect((await everything()).focus.filter((f) => (f as { current_focus: unknown }).current_focus !== null)).toEqual(before.focus.filter((f) => (f as { current_focus: unknown }).current_focus !== null));
  });

  it("in owner-only mode, only the owner's key works", async () => {
    process.env.SIGNUP_MODE = "";
    const body = ops({ op: "setFocus", focus: "Made-up focus" });
    expect((await as("a", body)).status).toBe(401);
    expect((await as("owner", body)).status).toBe(200);
  });

  it("answers 403 to a read-only key, which still reads /api/export", async () => {
    const res = await post(ops({ op: "setFocus", focus: "Made-up focus" }), `Bearer ${readOnly.get("a")}`);
    expect(res.status).toBe(403);
    expect(await json(res)).toMatchObject({ code: "read-only-key" });
    expect((await exportGET(new Request("http://localhost:3000/api/export", { headers: { authorization: `Bearer ${readOnly.get("a")}` } }))).status).toBe(200);
    expect((await readLogState("a", db)).focus).toBeNull();
  });

  it("answers 403 while the Log section is off (new users' default), writing nothing; the owner has it on", async () => {
    await setSection("a", db, "log", false);
    const res = await as("a", ops({ op: "upsertTopic", name: "Made-up topic" }));
    expect(res.status).toBe(403);
    expect(await json(res)).toEqual({ error: LOG_MESSAGES.sectionOff, code: "section-off" });
    expect((await readLogState("a", db)).topics).toEqual([]);
    expect((await as("owner", ops({ op: "upsertTopic", name: "Made-up topic" }))).status).toBe(200);
  });

  it("only answers POST", async () => {
    const route = await import("@/app/api/log/route");
    expect(Object.keys(route)).toEqual(["POST"]);
  });
});

describe("POST /api/log: what", () => {
  it("runs every kind of operation in order, marks everything Claude's, and answers what changed", async () => {
    const res = await as(
      "a",
      ops(
        { op: "upsertTopic", ref: "t1", name: "Chunking strategies", firstLearned: "2026-12-01", confidence: 3, notes: "Made-up notes.", itemId: "l1-1" },
        { op: "recordRevision", ref: "r1", topic: "chunking STRATEGIES", result: "good", date: "2026-12-04", score: 2, outOf: 3, note: "Made-up note." },
        { op: "addWeakArea", text: "Overlap sizes", topic: "Chunking strategies", openedOn: "2026-12-04" },
        { op: "resolveWeakArea", text: "Overlap sizes", resolvedOn: "2026-12-08" },
        { op: "setFocus", focus: "RAG evaluation this week" },
        { op: "upsertTopic", name: "Chunking strategies", confidence: 4 },
      ),
    );
    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(await json(res)).toEqual({
      ok: true,
      results: [
        { index: 1, ref: "t1", replayed: false, op: "upsertTopic", change: "created", topic: { name: "Chunking strategies", stage: 0, stageLabel: "3-day", nextRevision: "2026-12-04", learned: false } },
        { index: 2, ref: "r1", replayed: false, op: "recordRevision", change: "recorded", scheduleMoved: true, topic: { name: "Chunking strategies", stage: 1, stageLabel: "7-day", nextRevision: "2026-12-11", learned: false } },
        { index: 3, replayed: false, op: "addWeakArea", change: "created", weakArea: { text: "Overlap sizes", topic: "Chunking strategies", openedOn: "2026-12-04", resolvedOn: null } },
        { index: 4, replayed: false, op: "resolveWeakArea", change: "resolved", weakArea: { text: "Overlap sizes", topic: "Chunking strategies", openedOn: "2026-12-04", resolvedOn: "2026-12-08" } },
        { index: 5, replayed: false, op: "setFocus", change: "set", focus: "RAG evaluation this week" },
        { index: 6, replayed: false, op: "upsertTopic", change: "updated", topic: { name: "Chunking strategies", stage: 1, stageLabel: "7-day", nextRevision: "2026-12-11", learned: false } },
      ],
    });
    const all = await everything();
    expect(all.topics).toEqual([expect.objectContaining({ user_id: "a", name: "Chunking strategies", source: "claude", confidence: 4, item_id: "l1-1", notes: "Made-up notes." })]);
    expect(all.revisions).toEqual([expect.objectContaining({ user_id: "a", source: "claude", result: "good", score: 2, out_of: 3 })]);
    expect(all.weak).toEqual([expect.objectContaining({ user_id: "a", source: "claude" })]);
    expect((await rowsOf<{ last_active_at: unknown }>(sql`select "last_active_at" from "user" where "id" = 'a'`))[0].last_active_at).not.toBeNull();
  });

  it("is all or nothing: a bad operation answers 422 naming it, and nothing is written, earlier operations included", async () => {
    await as("a", ops({ op: "upsertTopic", name: "Existing topic", firstLearned: "2026-12-01" }));
    const before = await everything();
    const res = await as(
      "a",
      ops(
        { op: "upsertTopic", ref: "new-1", name: "New topic" },
        { op: "setFocus", focus: "Made-up focus" },
        { op: "recordRevision", ref: "rev-1", topic: "Existing topic", result: "good", score: 4, outOf: 3 },
      ),
    );
    expect(res.status).toBe(422);
    expect(await json(res)).toEqual({ error: "Operation 3: the score can be from 0 to 3.", operation: 3 });
    expect(await everything()).toEqual(before);
  });

  it("checks every field with the app's rules", async () => {
    const refusal = async (op: Record<string, unknown>) => {
      const res = await as("a", ops(op));
      expect(res.status, JSON.stringify(op)).toBe(422);
      return (await json(res)).error as string;
    };
    await as("a", ops({ op: "upsertTopic", name: "Existing topic", firstLearned: "2026-12-01" }));
    expect(await refusal({ op: "upsertTopic", name: "" })).toBe(`Operation 1: ${LOG_MESSAGES.name.charAt(0).toLowerCase()}${LOG_MESSAGES.name.slice(1)}`);
    expect(await refusal({ op: "upsertTopic", name: "n".repeat(121) })).toMatch(/^Operation 1: topic names can be up to 120 characters/);
    expect(await refusal({ op: "upsertTopic", name: "Future", firstLearned: "2026-12-10" })).toBe(`Operation 1: "firstLearned" can't be in the future.`);
    expect(await refusal({ op: "upsertTopic", name: "A", itemId: "s1-1" })).toBe("Operation 1: no item with the id s1-1 that you can see.");
    expect(await refusal({ op: "upsertTopic", name: "A", confidence: 9 })).toMatch(/^Operation 1: choose a confidence/);
    expect(await refusal({ op: "upsertTopic", name: "Existing topic", firstLearned: "2026-12-02" })).toMatch(/^Operation 1: existing topic was first learned on/i);
    expect(await refusal({ op: "recordRevision", topic: "Existing topic", result: "great" })).toBe("Operation 1: choose how it went.");
    expect(await refusal({ op: "recordRevision", topic: "Existing topic", result: "good", date: "2026-12-10" })).toBe("Operation 1: the date can't be in the future.");
    expect(await refusal({ op: "recordRevision", topic: "Existing topic", result: "good", date: "2026-11-30" })).toMatch(/^Operation 1: the date can't be before you first learned/);
    expect(await refusal({ op: "recordRevision", topic: "Nope", result: "good" })).toBe("Operation 1: no topic called “Nope”.");
    expect(await refusal({ op: "addWeakArea", text: "w".repeat(201) })).toMatch(/^Operation 1: weak areas can be up to 200/);
    expect(await refusal({ op: "addWeakArea", text: "Gap", openedOn: "2026-12-10" })).toBe(`Operation 1: "openedOn" can't be in the future.`);
    expect(await refusal({ op: "resolveWeakArea", text: "Not open" })).toBe("Operation 1: no open weak area with that text.");
    expect(await refusal({ op: "setFocus", focus: "f".repeat(201) })).toMatch(/^Operation 1: the focus can be up to 200/);
    expect(await refusal({ op: "setFocus" })).toBe(`Operation 1: "focus" is required (null clears it).`);
    expect(await refusal({ op: "deleteTopic", name: "Existing topic" })).toMatch(/^Operation 1: "op" must be one of upsertTopic, recordRevision, addWeakArea, resolveWeakArea, setFocus\./);
    expect(await refusal({ op: "upsertTopic", name: "A", userId: "b" })).toBe(`Operation 1: upsertTopic has no field "userId".`);
    expect(await refusal({ op: "setFocus", focus: "x", ref: "has space" })).toMatch(/^Operation 1: "ref" must be 1 to 64 printable characters/);
    expect((await readLogState("a", db)).topics.map((t) => t.name)).toEqual(["Existing topic"]);
  });

  it("refuses a revision of a learned topic and leaves an open weak area with the same text as it is", async () => {
    await as("a", ops({ op: "upsertTopic", name: "Done topic", firstLearned: "2026-11-01" }));
    for (const date of ["2026-11-04", "2026-11-11", "2026-12-02"]) await as("a", ops({ op: "recordRevision", topic: "Done topic", result: "good", date }));
    const res = await as("a", ops({ op: "recordRevision", topic: "Done topic", result: "good" }));
    expect(res.status).toBe(422);
    expect((await json(res)).error).toMatch(/^Operation 1: done topic is learned/);
    await as("a", ops({ op: "addWeakArea", text: "Same gap" }));
    const again = await json(await as("a", ops({ op: "addWeakArea", text: "Same gap" })));
    expect(again).toMatchObject({ results: [{ change: "unchanged" }] });
    expect((await readLogState("a", db)).weak).toHaveLength(1);
  });

  it("resolves on today when resolvedOn is left out, but never before the day it was opened", async () => {
    await as("a", ops({ op: "addWeakArea", text: "Opened tomorrow" }, { op: "addWeakArea", text: "Opened earlier", openedOn: "2026-12-01" }));
    // Opened on a date that is "tomorrow" here (made in a zone ahead of the person's current one).
    await db.execute(sql`update "weak_area" set "opened_on" = '2026-12-10' where "user_id" = 'a' and "text" = 'Opened tomorrow'`);
    const res = await json(await as("a", ops({ op: "resolveWeakArea", text: "Opened tomorrow" }, { op: "resolveWeakArea", text: "Opened earlier" })));
    expect(res).toMatchObject({
      results: [{ weakArea: { openedOn: "2026-12-10", resolvedOn: "2026-12-10" } }, { weakArea: { openedOn: "2026-12-01", resolvedOn: TODAY } }],
    });
    // A date given before it was opened is still refused.
    await as("a", ops({ op: "addWeakArea", text: "Third gap", openedOn: "2026-12-05" }));
    const early = await as("a", ops({ op: "resolveWeakArea", text: "Third gap", resolvedOn: "2026-12-04" }));
    expect(early.status).toBe(422);
    expect((await json(early)).error).toBe("Operation 1: a weak area can't be resolved before it was opened.");
  });

  it("refuses a topic name the database folds onto an existing one (“ΟΔΟΣ” and “οδοσ”) as a duplicate, writing nothing", async () => {
    await as("a", ops({ op: "upsertTopic", name: "ΟΔΟΣ", firstLearned: "2026-12-01" }));
    const before = await everything();
    const res = await as("a", ops({ op: "setFocus", focus: "Made-up focus" }, { op: "upsertTopic", name: "οδοσ" }));
    expect(res.status).toBe(422);
    expect(await json(res)).toEqual({ error: "Operation 2: you already have a topic called “ΟΔΟΣ”.", operation: 2 });
    expect(await everything()).toEqual(before);
  });

  it("never reaches another person's topic by name: it adds the caller's own instead, and never changes the other's", async () => {
    await as("b", ops({ op: "upsertTopic", name: "Shared name", firstLearned: "2026-12-01", notes: "B's made-up notes" }));
    await as("b", ops({ op: "addWeakArea", text: "B's made-up gap" }));
    const bBefore = await readLogState("b", db);
    const rev = await as("a", ops({ op: "recordRevision", topic: "Shared name", result: "missed" }));
    expect(rev.status).toBe(422);
    expect((await json(rev)).error).toBe("Operation 1: no topic called “Shared name”.");
    expect((await as("a", ops({ op: "resolveWeakArea", text: "B's made-up gap" }))).status).toBe(422);
    const res = await json(await as("a", ops({ op: "upsertTopic", name: "Shared name", notes: "A's notes" })));
    expect(res).toMatchObject({ results: [{ change: "created", topic: { name: "Shared name" } }] });
    expect(JSON.stringify(res)).not.toContain("B's");
    expect(await readLogState("b", db)).toEqual(bBefore);
  });
});

describe("POST /api/log: refs", () => {
  it("answers a retried ref from the first answer, marked replayed, and writes nothing again", async () => {
    await as("a", ops({ op: "upsertTopic", name: "Reranking", firstLearned: "2026-12-01" }));
    const body = ops({ op: "recordRevision", ref: "session-7/rev-1", topic: "Reranking", result: "good" }, { op: "setFocus", ref: "session-7/focus", focus: "Made-up focus" });
    const first = await json(await as("a", body));
    expect(first).toMatchObject({ ok: true, results: [{ replayed: false, change: "recorded" }, { replayed: false, change: "set" }] });
    const before = await everything();
    const again = await json(await as("a", body));
    expect(again).toEqual({ ok: true, results: (first.results as Record<string, unknown>[]).map((r) => ({ ...r, replayed: true })) });
    expect(await everything()).toEqual(before);
    // A replayed op and a new one together: only the new one writes.
    const mixed = await json(await as("a", ops(body.operations[0], { op: "recordRevision", ref: "session-7/rev-2", topic: "Reranking", result: "shaky" })));
    expect(mixed).toMatchObject({ results: [{ replayed: true, topic: { stage: 1 } }, { replayed: false, topic: { stage: 1 } }] });
    expect((await everything()).revisions).toHaveLength(2);
  });

  it("refuses a ref already used for a different operation (422, nothing written); the same operation with its fields in another order replays", async () => {
    await as("a", ops({ op: "upsertTopic", name: "Reranking", firstLearned: "2026-12-01" }));
    const first = await json(await as("a", ops({ op: "recordRevision", ref: "2026-12-09-r-7f3a", topic: "Reranking", result: "good", score: 2, outOf: 3 })));
    expect(first).toMatchObject({ results: [{ replayed: false }] });
    const before = await everything();
    const other = await as("a", ops({ op: "setFocus", ref: "x-1", focus: "Made-up focus" }, { op: "recordRevision", ref: "2026-12-09-r-7f3a", topic: "Reranking", result: "missed" }));
    expect(other.status).toBe(422);
    expect(await json(other)).toEqual({ error: "Operation 2: this ref was already used for a different operation. Use a new ref.", operation: 2 });
    expect(await everything()).toEqual(before);
    // Another kind of operation under the same ref is refused too.
    expect((await as("a", ops({ op: "setFocus", ref: "2026-12-09-r-7f3a", focus: "x" }))).status).toBe(422);
    // The same operation, its fields sent in another order: the first answer again.
    const again = await json(await as("a", ops({ outOf: 3, score: 2, result: "good", topic: "Reranking", ref: "2026-12-09-r-7f3a", op: "recordRevision" })));
    expect(again).toEqual({ ok: true, results: [{ ...(first.results as Record<string, unknown>[])[0], replayed: true }] });
    expect(await everything()).toEqual(before);
  });

  it("keeps refs per person, refuses the same ref twice in one request, and forgets refs after 30 days", async () => {
    await as("a", ops({ op: "setFocus", ref: "r1", focus: "A's focus" }));
    // B's ref "r1" is B's own.
    expect(await json(await as("b", ops({ op: "setFocus", ref: "r1", focus: "B's focus" })))).toMatchObject({ results: [{ replayed: false, focus: "B's focus" }] });
    const dup = await as("a", ops({ op: "setFocus", ref: "x", focus: "1" }, { op: "setFocus", ref: "x", focus: "2" }));
    expect(dup.status).toBe(422);
    expect((await json(dup)).error).toBe("Operation 2: the ref is used by operation 1 too.");
    await db.execute(sql`update "log_request" set "created_at" = now() - interval '31 days' where "user_id" = 'a'`);
    // The next write prunes it, and the ref works afresh.
    expect(await json(await as("a", ops({ op: "setFocus", ref: "r1", focus: "A's new focus" })))).toMatchObject({ results: [{ replayed: false, change: "set" }] });
    expect(await rowsOf(sql`select "user_id", "ref" from "log_request" order by "user_id"`)).toEqual([
      { user_id: "a", ref: "r1" },
      { user_id: "b", ref: "r1" },
    ]);
  });

  it("two requests with the same ref at the same moment write once", async () => {
    await as("a", ops({ op: "upsertTopic", name: "Reranking", firstLearned: "2026-12-01" }));
    const body = ops({ op: "recordRevision", ref: "same", topic: "Reranking", result: "good" });
    const [x, y] = await Promise.all([as("a", body), as("a", body)]);
    expect([x.status, y.status]).toEqual([200, 200]);
    const replayed = [(await json(x)).results, (await json(y)).results].map((r) => (r as { replayed: boolean }[])[0].replayed).sort();
    expect(replayed).toEqual([false, true]);
    expect((await everything()).revisions).toHaveLength(1);
  });
});

describe("POST /api/log: limits", () => {
  it(`shares the key's ${EXPORT_REQUESTS_PER_HOUR} requests an hour with /api/export`, async () => {
    await db.update(exportToken).set({ windowStart: new Date(), windowCount: EXPORT_REQUESTS_PER_HOUR - 1 }).where(eq(exportToken.id, keys.get("a")!.id));
    expect((await exportGET(new Request("http://localhost:3000/api/export", { headers: { authorization: `Bearer ${keys.get("a")!.key}` } }))).status).toBe(200);
    const limited = await as("a", ops({ op: "setFocus", focus: "Made-up focus" }));
    expect(limited.status).toBe(429);
    expect(limited.headers.get("retry-after")).toBe("3600");
    expect((await readLogState("a", db)).focus).toBeNull();
    // Another person's key has its own allowance.
    expect((await as("b", ops({ op: "setFocus", focus: "Made-up focus" }))).status).toBe(200);
  });

  it(`refuses a body over ${LOG_API_MAX_BYTES} bytes (413) and more than ${LOG_API_MAX_OPERATIONS} operations (400)`, async () => {
    const big = ops({ op: "setFocus", focus: "x" }, { op: "upsertTopic", name: "A", notes: "n".repeat(LOG_API_MAX_BYTES) });
    expect((await as("a", big)).status).toBe(413);
    const many = ops(...Array.from({ length: LOG_API_MAX_OPERATIONS + 1 }, (_, i) => ({ op: "upsertTopic", name: `Topic ${i}` })));
    const res = await as("a", many);
    expect(res.status).toBe(400);
    expect((await json(res)).error).toMatch(/1 to 20 operations/);
    const twenty = ops(...Array.from({ length: LOG_API_MAX_OPERATIONS }, (_, i) => ({ op: "upsertTopic", name: `Topic ${i}` })));
    expect((await as("a", twenty)).status).toBe(200);
    expect((await readLogState("a", db)).topics).toHaveLength(LOG_API_MAX_OPERATIONS);
  });

  it("refuses bodies that aren't the right JSON (400)", async () => {
    const auth = `Bearer ${keys.get("a")!.key}`;
    expect((await post("{not json", auth, true)).status).toBe(400);
    expect((await post("", auth, true)).status).toBe(400);
    expect((await post([], auth)).status).toBe(400);
    expect((await post({ operations: [] }, auth)).status).toBe(400);
    expect((await post({ operations: [{ op: "setFocus", focus: "x" }], extra: 1 }, auth)).status).toBe(400);
    const res = await POST(new Request("http://localhost:3000/api/log", { method: "POST", headers: { authorization: auth }, body: new Uint8Array([0x7b, 0xff, 0x7d]) }));
    expect(res.status).toBe(400);
  });
});

describe("POST /api/log: logs", () => {
  it("logs nothing on success, and on a failure only names and codes: never the key, the person or the text", async () => {
    const logged: string[] = [];
    for (const level of ["log", "info", "warn", "error"] as const) vi.spyOn(console, level).mockImplementation((...args: unknown[]) => void logged.push(args.join(" ")));
    const body = ops({ op: "upsertTopic", name: "Made-up private topic", notes: "Made-up private notes" });
    expect((await as("a", body)).status).toBe(200);
    expect((await as("a", ops({ op: "upsertTopic", name: "" }))).status).toBe(422);
    expect(logged).toEqual([]);
    await db.execute(sql`alter table learning_topic rename to learning_topic_unavailable`);
    try {
      const res = await as("a", body);
      expect(res.status).toBe(500);
      expect(await json(res)).toEqual({ error: "That didn't work, and nothing was changed. Try again." });
    } finally {
      await db.execute(sql`alter table learning_topic_unavailable rename to learning_topic`);
    }
    const text = logged.join("\n");
    expect(text).toMatch(/^Learning log write failed \(/);
    for (const secret of [keys.get("a")!.key, hashExportKey(keys.get("a")!.key), "Made-up private", "a@example.com"]) expect(text).not.toContain(secret);
  });

  it("uses the person's own date for 'today'", async () => {
    await db.execute(sql`update "user_settings" set "time_zone" = 'Pacific/Kiritimati' where "user_id" = 'a'`);
    // 9 Dec 12:00 UTC is already 10 Dec on Kiritimati (UTC+14).
    const res = await json(await as("a", ops({ op: "upsertTopic", name: "A", firstLearned: "2026-12-10" })));
    expect(res).toMatchObject({ results: [{ topic: { nextRevision: "2026-12-13" } }] });
    expect(TODAY).toBe("2026-12-09");
  });
});
