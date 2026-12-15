// The learning log (M10, docs/M10-DESIGN.md): lib/log.ts (pure rules and the schedule),
// lib/log-db.ts (a person's own rows), lib/my-log.ts (the page reads), app/actions/log.ts, the Log
// section switch, Insights' active days, Download my data, the Claude export and account deletion.
// First the pure rules, then the refusals: signed out, waitlisted, suspended, another person's
// topic or weak area. Then adding (the 500 limit, names unique ignoring case, the linked item),
// editing (the stale-tab guard), revisions (the schedule, back-dated ones, Learned, Revise again,
// the 50 limit, Missed's weak area), weak areas (the 50 open limit), the focus, due across time
// zones, the menu count and Home's card.
// Made-up people, topics and notes only.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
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
  redirect: (url: string, type?: string) => {
    throw new Error(`REDIRECT ${url}${type ? ` (${type})` : ""}`);
  },
}));

import { sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import * as actions from "@/app/actions/log";
import { setSectionVisible } from "@/app/actions/settings";
import type { Db } from "@/db/client";
import { DEFAULT_SECTIONS, OWNER_SECTIONS, type UserStatus } from "@/lib/access-types";
import { COURSES } from "@/content/courses";
import { trackerContent } from "@/content/tracker-data";
import { computeInsights } from "@/lib/insights";
import {
  LOG_LIMITS,
  LOG_MESSAGES,
  LOG_OPEN_WEAK_MAX,
  LOG_REVISIONS_MAX,
  LOG_TOPICS_MAX,
  type LogTopicRow,
  STAGE_INTERVALS,
  applyRevision,
  checkFocus,
  daysOverdue,
  firstSchedule,
  isDue,
  isItemIdShape,
  isLogDate,
  isLogId,
  logOverview,
  nextRevision,
  parseLoadedAt,
  reviseAgainSchedule,
  validateNewTopic,
  validateRevision,
  validateTopicEdit,
} from "@/lib/log";
import { readLogState, readRevisionDays } from "@/lib/log-db";
import { buildLogOverview, getMyDueTopicCount, getMyLog, getMyRevisionDue, getMyTopic } from "@/lib/my-log";
import { buildClaudeExport, buildMyData, deleteUserAccount, getMySettings } from "@/lib/settings";
import { checkSqlText } from "./support/query-guard";
import { OWNER_ID, emptyDb, recordStatements, seedUser, setTestEnv } from "./support/db";

setTestEnv();

/** "Now" for every test: midday in London on 9 December 2026. */
const NOW = Date.parse("2026-12-09T12:00:00.000Z");
const TODAY = "2026-12-09";

let db: Db;
const cookies = new Map<string, string>();
const as = (userId: string | null) => {
  request.headers = new Headers(userId ? { cookie: cookies.get(userId)! } : {});
};
let gh = 0;
async function add(userId: string, status: UserStatus = "active") {
  gh += 1;
  const githubId = userId === "owner" ? OWNER_ID : `96000000${String(gh).padStart(4, "0")}`;
  cookies.set(userId, (await seedUser(db, { userId, githubId, email: `${userId}@example.com`, githubLogin: `${userId}-gh`, status })).cookie);
}

const UNKNOWN_ID = "00000000-0000-4000-8000-000000000000";
const rowsOf = async <T = Record<string, unknown>,>(query: ReturnType<typeof sql>) => ((await db.execute(query)) as unknown as { rows: T[] }).rows;
const TABLES = ["learning_topic", "learning_revision", "weak_area", "log_request"] as const;
const count = async (table: (typeof TABLES)[number], userId?: string) =>
  (await rowsOf<{ n: number }>(userId ? sql`select count(*)::int as n from ${sql.raw(`"${table}"`)} where "user_id" = ${userId}` : sql`select count(*)::int as n from ${sql.raw(`"${table}"`)}`))[0].n;
const everything = async () => ({
  topics: await rowsOf(sql`select * from "learning_topic" order by "id"`),
  revisions: await rowsOf(sql`select * from "learning_revision" order by "id"`),
  weak: await rowsOf(sql`select * from "weak_area" order by "id"`),
  focus: await rowsOf(sql`select "user_id", "current_focus" from "user_settings" order by "user_id"`),
});

/** Sets a person's time zone directly (the settings action is tested in settings.test.ts). */
const setZone = (userId: string, zone: string) =>
  db.execute(sql`insert into "user_settings" ("user_id", "time_zone") values (${userId}, ${zone}) on conflict ("user_id") do update set "time_zone" = excluded."time_zone"`);

async function create(userId: string, input: Parameters<typeof actions.createTopic>[0] = { name: "Chunking strategies" }): Promise<LogTopicRow> {
  as(userId);
  const result = await actions.createTopic(input);
  if (!result.ok) throw new Error(`create failed: ${result.error.code} ${result.error.message}`);
  return result.value.topic;
}

async function revise(userId: string, topic: { id: string }, input: Parameters<typeof actions.recordRevision>[1]) {
  as(userId);
  const result = await actions.recordRevision(topic.id, input);
  if (!result.ok) throw new Error(`revision failed: ${result.error.code} ${result.error.message}`);
  return result.value;
}

/** The fields the topic page's form sends, from a saved topic. */
const formOf = (t: LogTopicRow) => ({ name: t.name, firstLearned: t.firstLearned, itemId: t.itemId, nextRevision: t.nextRevision, confidence: t.confidence, notes: t.notes });

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ["Date"], now: NOW });
  process.env.SIGNUP_MODE = "capped";
  db = await emptyDb();
  cookies.clear();
  await add("owner");
  await add("alex");
  await add("sam");
  await add("w1", "waitlisted");
  await add("s1", "suspended");
  await setZone("alex", "Europe/London");
  await setZone("sam", "Europe/London");
  as(null);
  vi.mocked(revalidatePath).mockClear();
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

// =====================================================================================

describe("the schedule (lib/log.ts)", () => {
  it("uses 3, 7 and 21 days; a new topic is due 3 days after it was first learned", () => {
    expect(STAGE_INTERVALS).toEqual([3, 7, 21]);
    expect(firstSchedule("2026-12-01")).toEqual({ stage: 0, nextRevision: "2026-12-04" });
    expect(firstSchedule("2026-12-30")).toEqual({ stage: 0, nextRevision: "2027-01-02" });
  });

  it("Good moves up a stage from the revision's date; Good at the last stage is Learned", () => {
    expect(nextRevision(0, "good", "2026-12-04")).toEqual({ stage: 1, nextRevision: "2026-12-11" });
    expect(nextRevision(1, "good", "2026-12-11")).toEqual({ stage: 2, nextRevision: "2027-01-01" });
    expect(nextRevision(2, "good", "2027-01-01")).toEqual({ stage: 2, nextRevision: null });
  });

  it("Shaky keeps the stage; Missed goes back to stage 0; both count from the revision's date, not the old due date", () => {
    expect(nextRevision(0, "shaky", "2026-12-04")).toEqual({ stage: 0, nextRevision: "2026-12-07" });
    expect(nextRevision(1, "shaky", "2026-12-04")).toEqual({ stage: 1, nextRevision: "2026-12-11" });
    expect(nextRevision(2, "shaky", "2026-12-04")).toEqual({ stage: 2, nextRevision: "2026-12-25" });
    for (const stage of [0, 1, 2] as const) expect(nextRevision(stage, "missed", "2026-12-04")).toEqual({ stage: 0, nextRevision: "2026-12-07" });
    // Late by a week: due from the day it was done.
    expect(applyRevision({ stage: 1, nextRevision: "2026-12-01", latestRevision: "2026-11-24" }, "good", "2026-12-08")).toEqual({ stage: 2, nextRevision: "2026-12-29", moved: true });
  });

  it("a back-dated revision doesn't move the schedule; the same day as the latest does", () => {
    const topic = { stage: 1 as const, nextRevision: "2026-12-15", latestRevision: "2026-12-08" };
    expect(applyRevision(topic, "missed", "2026-12-07")).toEqual({ stage: 1, nextRevision: "2026-12-15", moved: false });
    expect(applyRevision(topic, "missed", "2026-12-08")).toEqual({ stage: 0, nextRevision: "2026-12-11", moved: true });
    expect(applyRevision({ ...topic, latestRevision: null }, "good", "2026-12-01")).toEqual({ stage: 2, nextRevision: "2026-12-22", moved: true });
  });

  it("Revise again is stage 0, due today + 3; due means today or earlier, never Learned", () => {
    expect(reviseAgainSchedule(TODAY)).toEqual({ stage: 0, nextRevision: "2026-12-12" });
    expect(isDue("2026-12-09", TODAY)).toBe(true);
    expect(isDue("2026-12-01", TODAY)).toBe(true);
    expect(isDue("2026-12-10", TODAY)).toBe(false);
    expect(isDue(null, TODAY)).toBe(false);
    expect(daysOverdue("2026-12-01", TODAY)).toBe(8);
    expect(daysOverdue("2026-12-09", TODAY)).toBe(0);
    expect(daysOverdue("2026-12-12", TODAY)).toBe(0);
    expect(daysOverdue(null, TODAY)).toBe(0);
  });
});

describe("the field checks (lib/log.ts)", () => {
  it("knows real dates, ids, item ids and loaded-at times", () => {
    expect(isLogDate("2026-02-28")).toBe(true);
    expect(isLogDate("2026-02-29")).toBe(false);
    expect(isLogDate("1999-12-31")).toBe(false);
    expect(isLogDate("2101-01-01")).toBe(false);
    expect(isLogDate("2026-1-01")).toBe(false);
    expect(isLogId(UNKNOWN_ID)).toBe(true);
    expect(isLogId("not-an-id")).toBe(false);
    for (const id of ["l1-3", "r1-1-3", "s2-4", "pp7", "cr14", "k1"]) expect(isItemIdShape(id), id).toBe(true);
    for (const id of ["L1", "1-1", "l1_1", "", `l${"1".repeat(64)}`]) expect(isItemIdShape(id), id).toBe(false);
    expect(parseLoadedAt("2026-12-09T10:15:30.123Z")).toBe(Date.parse("2026-12-09T10:15:30.123Z"));
    expect(parseLoadedAt("2026-02-30T10:15:30Z")).toBeNull();
    expect(parseLoadedAt("yesterday")).toBeNull();
  });

  it("a new topic: the name cleaned to one line, 1 to 120 characters; first learned today by default and never in the future", () => {
    expect(validateNewTopic({ name: "  Chunking‮ strategies " }, TODAY)).toEqual({
      ok: true,
      value: { name: "Chunking strategies", firstLearned: TODAY, itemId: null, confidence: null, notes: "" },
    });
    expect(validateNewTopic({ name: "" }, TODAY)).toEqual({ ok: false, field: "name", message: LOG_MESSAGES.name });
    expect(validateNewTopic({ name: "n".repeat(121) }, TODAY)).toEqual({ ok: false, field: "name", message: LOG_MESSAGES.nameLength(121) });
    expect(validateNewTopic({ name: "n".repeat(120) }, TODAY).ok).toBe(true);
    expect(validateNewTopic({ name: 7 }, TODAY)).toMatchObject({ ok: false, field: "name" });
    expect(validateNewTopic({ name: "A", firstLearned: "2026-12-10" }, TODAY)).toEqual({ ok: false, field: "firstLearned", message: LOG_MESSAGES.firstLearnedFuture });
    expect(validateNewTopic({ name: "A", firstLearned: "2026-13-01" }, TODAY)).toEqual({ ok: false, field: "firstLearned", message: LOG_MESSAGES.date });
    expect(validateNewTopic({ name: "A", itemId: "Not an id" }, TODAY)).toMatchObject({ ok: false, field: "itemId" });
    for (const confidence of [0, 6, 2.5, "x"]) expect(validateNewTopic({ name: "A", confidence }, TODAY), String(confidence)).toMatchObject({ ok: false, field: "confidence" });
    expect(validateNewTopic({ name: "A", confidence: "4" }, TODAY)).toMatchObject({ ok: true, value: { confidence: 4 } });
    expect(validateNewTopic({ name: "A", notes: "n".repeat(LOG_LIMITS.notes + 1) }, TODAY)).toMatchObject({ ok: false, field: "notes" });
    expect(validateNewTopic({ name: "A", notes: "Line one.\nLine two." }, TODAY)).toMatchObject({ ok: true, value: { notes: "Line one.\nLine two." } });
  });

  it("a revision: a result; a date never in the future nor before first learned; both score numbers or neither", () => {
    const ok = (input: Record<string, unknown>) => validateRevision({ result: "good", ...input }, TODAY, "2026-12-01");
    expect(ok({})).toEqual({ ok: true, value: { result: "good", date: TODAY, score: null, outOf: null, note: "", weakArea: null } });
    expect(validateRevision({ result: "great" }, TODAY, "2026-12-01")).toEqual({ ok: false, field: "result", message: LOG_MESSAGES.result });
    expect(ok({ date: "2026-12-10" })).toEqual({ ok: false, field: "date", message: LOG_MESSAGES.revisionFuture });
    expect(ok({ date: "2026-11-30" })).toEqual({ ok: false, field: "date", message: LOG_MESSAGES.revisionBeforeFirst("2026-12-01") });
    expect(ok({ date: "2026-12-01" }).ok).toBe(true);
    expect(ok({ score: 2 })).toEqual({ ok: false, field: "outOf", message: LOG_MESSAGES.scoreBoth });
    expect(ok({ outOf: 3 })).toEqual({ ok: false, field: "score", message: LOG_MESSAGES.scoreBoth });
    expect(ok({ score: 0, outOf: 0 })).toEqual({ ok: false, field: "outOf", message: LOG_MESSAGES.outOf });
    expect(ok({ score: 0, outOf: 21 })).toEqual({ ok: false, field: "outOf", message: LOG_MESSAGES.outOf });
    expect(ok({ score: 4, outOf: 3 })).toEqual({ ok: false, field: "score", message: LOG_MESSAGES.score(3) });
    expect(ok({ score: -1, outOf: 3 })).toMatchObject({ ok: false, field: "score" });
    expect(ok({ score: 1.5, outOf: 3 })).toMatchObject({ ok: false, field: "score" });
    expect(ok({ score: "2", outOf: "3" })).toMatchObject({ ok: true, value: { score: 2, outOf: 3 } });
    expect(ok({ score: 20, outOf: 20 })).toMatchObject({ ok: true, value: { score: 20, outOf: 20 } });
    expect(ok({ note: "n".repeat(LOG_LIMITS.revisionNote + 1) })).toMatchObject({ ok: false, field: "note" });
    expect(ok({ note: "Mixed up\nrecall and precision" })).toMatchObject({ ok: true, value: { note: "Mixed up recall and precision" } });
    // The weak area goes with Missed only.
    expect(ok({ weakArea: "Recall vs precision" })).toMatchObject({ ok: true, value: { weakArea: null } });
    expect(validateRevision({ result: "missed", weakArea: "Recall vs precision" }, TODAY, "2026-12-01")).toMatchObject({ ok: true, value: { weakArea: "Recall vs precision" } });
    expect(validateRevision({ result: "missed", weakArea: "w".repeat(201) }, TODAY, "2026-12-01")).toMatchObject({ ok: false, field: "weakArea" });
  });

  it("an edit: first learned not after the first revision; a changed next revision today or later; an unchanged overdue one kept", () => {
    const saved = { nextRevision: "2026-12-04", earliestRevision: "2026-12-03" };
    const form = { name: "A", firstLearned: "2026-12-01", nextRevision: "2026-12-04" };
    expect(validateTopicEdit(form, TODAY, saved)).toMatchObject({ ok: true, value: { nextRevision: "2026-12-04" } });
    expect(validateTopicEdit({ ...form, nextRevision: "2026-12-08" }, TODAY, saved)).toEqual({ ok: false, field: "nextRevision", message: LOG_MESSAGES.nextRevisionPast });
    expect(validateTopicEdit({ ...form, nextRevision: TODAY }, TODAY, saved).ok).toBe(true);
    expect(validateTopicEdit({ ...form, firstLearned: "2026-12-04" }, TODAY, saved)).toEqual({ ok: false, field: "firstLearned", message: LOG_MESSAGES.firstLearnedAfterRevision("2026-12-03") });
    expect(validateTopicEdit({ ...form, firstLearned: "2026-12-10" }, TODAY, saved)).toMatchObject({ ok: false, field: "firstLearned" });
    expect(validateTopicEdit({ ...form, firstLearned: "" }, TODAY, saved)).toMatchObject({ ok: false, field: "firstLearned" });
    // Learned: the next revision stays none, whatever is sent.
    expect(validateTopicEdit({ ...form, nextRevision: "garbage" }, TODAY, { nextRevision: null, earliestRevision: null })).toMatchObject({ ok: true, value: { nextRevision: null } });
  });

  it("the focus: one line up to 200 characters; empty clears it", () => {
    expect(checkFocus("  RAG evaluation\nthis week ")).toEqual({ ok: true, value: "RAG evaluation this week" });
    expect(checkFocus("")).toEqual({ ok: true, value: null });
    expect(checkFocus("   ")).toEqual({ ok: true, value: null });
    expect(checkFocus(null)).toEqual({ ok: true, value: null });
    expect(checkFocus("f".repeat(201))).toMatchObject({ ok: false, field: "focus" });
    expect(checkFocus(5)).toMatchObject({ ok: false, field: "focus" });
  });
});

// =====================================================================================

describe("who may do what", () => {
  const calls = (topicId: string, updatedAt: string, weakId: string) => ({
    createTopic: () => actions.createTopic({ name: "Another topic" }),
    updateTopic: () => actions.updateTopic(topicId, { name: "Changed", firstLearned: "2026-12-01", nextRevision: "2026-12-12" }, updatedAt),
    recordRevision: () => actions.recordRevision(topicId, { result: "good" }),
    reviseAgain: () => actions.reviseAgain(topicId),
    deleteTopic: () => actions.deleteTopic(topicId),
    addWeakArea: () => actions.addWeakArea({ text: "A made-up gap" }),
    resolveWeakArea: () => actions.resolveWeakArea(weakId),
    reopenWeakArea: () => actions.reopenWeakArea(weakId),
    setCurrentFocus: () => actions.setCurrentFocus("Something else"),
  });
  const NAMES = ["createTopic", "updateTopic", "recordRevision", "reviseAgain", "deleteTopic", "addWeakArea", "resolveWeakArea", "reopenWeakArea", "setCurrentFocus"] as const;

  async function alexsLog() {
    const topic = await create("alex", { name: "Chunking strategies", firstLearned: "2026-12-01" });
    as("alex");
    const weak = await actions.addWeakArea({ text: "Recall vs precision", topicId: topic.id });
    if (!weak.ok) throw new Error("expected a weak area");
    await actions.setCurrentFocus("RAG evaluation this week");
    return { topic, weak: weak.value.weakArea };
  }

  it.each(NAMES)("%s refuses signed-out visitors and waitlisted and suspended users (read-only), writing nothing", async (name) => {
    const { topic, weak } = await alexsLog();
    const before = await everything();
    vi.mocked(revalidatePath).mockClear();
    for (const who of [null, "w1", "s1"]) {
      as(who);
      expect(await calls(topic.id, topic.updatedAt, weak.id)[name](), String(who)).toEqual({ ok: false, error: { code: "signed-out", message: "You were signed out, so that wasn't saved." } });
    }
    expect(await everything()).toEqual(before);
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it.each(["updateTopic", "recordRevision", "reviseAgain", "deleteTopic"] as const)(
    "%s on another person's topic answers not-found, exactly like a missing one, and changes nothing",
    async (name) => {
      const { topic, weak } = await alexsLog();
      const before = await everything();
      as("sam");
      const missing = { ok: false, error: { code: "not-found", message: LOG_MESSAGES.notFound } };
      expect(await calls(topic.id, topic.updatedAt, weak.id)[name]()).toEqual(missing);
      expect(await calls(UNKNOWN_ID, topic.updatedAt, weak.id)[name]()).toEqual(missing);
      expect(await calls("not-an-id", topic.updatedAt, weak.id)[name]()).toEqual(missing);
      expect(await everything()).toEqual(before);
    },
  );

  it.each(["resolveWeakArea", "reopenWeakArea"] as const)("%s on another person's weak area answers not-found and changes nothing", async (name) => {
    const { topic, weak } = await alexsLog();
    const before = await everything();
    as("sam");
    const missing = { ok: false, error: { code: "not-found", message: LOG_MESSAGES.weakNotFound } };
    expect(await calls(topic.id, topic.updatedAt, weak.id)[name]()).toEqual(missing);
    expect(await calls(topic.id, topic.updatedAt, UNKNOWN_ID)[name]()).toEqual(missing);
    expect(await calls(topic.id, topic.updatedAt, "not-an-id")[name]()).toEqual(missing);
    expect(await everything()).toEqual(before);
  });

  it("can't tie a weak area to another person's topic; the focus is each person's own", async () => {
    const { topic } = await alexsLog();
    as("sam");
    expect(await actions.addWeakArea({ text: "Sam's made-up gap", topicId: topic.id })).toEqual({ ok: false, error: { code: "invalid", message: LOG_MESSAGES.notFound, field: "topicId" } });
    expect(await count("weak_area", "sam")).toBe(0);
    expect(await actions.setCurrentFocus("Sam's focus")).toEqual({ ok: true, value: { currentFocus: "Sam's focus" } });
    expect((await readLogState("alex", db)).focus).toBe("RAG evaluation this week");
  });

  it("never shows one person another's log", async () => {
    const { topic } = await alexsLog();
    await create("sam", { name: "Sam's topic" });
    as("sam");
    expect(await getMyTopic(topic.id)).toBeNull();
    expect(await getMyTopic("not-an-id")).toBeNull();
    const log = await getMyLog();
    expect(log.counts.topics).toBe(1);
    expect(log.weakAreas.open).toEqual([]);
    expect(log.currentFocus).toBeNull();
    expect(JSON.stringify(log)).not.toMatch(/Chunking|Recall vs|RAG evaluation/);
  });

  it("refuses the page reads when signed out (to /login), waitlisted (to /waitlist) or suspended", async () => {
    const { topic } = await alexsLog();
    as(null);
    await expect(getMyLog()).rejects.toThrow(/REDIRECT \/login/);
    await expect(getMyTopic(topic.id)).rejects.toThrow(/REDIRECT \/login/);
    await expect(getMyRevisionDue()).rejects.toThrow(/REDIRECT \/login/);
    as("w1");
    await expect(getMyLog()).rejects.toThrow("REDIRECT /waitlist");
    as("s1");
    await expect(getMyLog()).rejects.toThrow(/REDIRECT \/login/);
  });

  it("runs only statements scoped to the person on the log tables", async () => {
    const statements = recordStatements(db);
    statements.length = 0;
    const { topic, weak } = await alexsLog();
    as("alex");
    expect((await actions.updateTopic(topic.id, { ...formOf(topic), notes: "Made-up notes." }, topic.updatedAt)).ok).toBe(true);
    expect((await actions.recordRevision(topic.id, { result: "missed", weakArea: "Overlap sizes" })).ok).toBe(true);
    await actions.resolveWeakArea(weak.id);
    await actions.reopenWeakArea(weak.id);
    await getMyLog();
    await getMyTopic(topic.id);
    await getMyDueTopicCount();
    await buildMyData(db, "alex", false);
    await buildClaudeExport(db, "alex", false);
    await readRevisionDays("alex", db, new Date(NOW - 86_400_000), "Europe/London");
    await expect(actions.deleteTopic(topic.id)).rejects.toThrow("REDIRECT /log (replace)");
    const onLog = statements.filter((s) => /learning_topic|learning_revision|weak_area|log_request|current_focus/.test(s));
    expect(onLog.length).toBeGreaterThan(10);
    for (const s of onLog) expect(checkSqlText(s), s).toEqual([]);
  });

  it("never passes on a database error's text", async () => {
    as("alex");
    const errors: string[] = [];
    vi.spyOn(console, "error").mockImplementation((...args: unknown[]) => void errors.push(args.join(" ")));
    vi.spyOn(db, "execute").mockRejectedValueOnce(Object.assign(new Error(`read failed near "Chunking strategies"`), { code: "57014" }));
    expect(await actions.createTopic({ name: "Chunking strategies" })).toEqual({ ok: false, error: { code: "failed", message: "That didn't work, and nothing was changed. Try again." } });
    expect(errors.join("\n")).toContain("Adding a learning topic failed");
    expect(errors.join("\n")).not.toContain("Chunking");
    expect(await count("learning_topic")).toBe(0);
  });
});

// =====================================================================================

describe("adding a topic", () => {
  it("saves at stage 0, due 3 days after first learned (today by default), from the app; records activity and refreshes the pages", async () => {
    await db.execute(sql`update "user" set "last_active_at" = null where "id" = 'alex'`);
    as("alex");
    const result = await actions.createTopic({ name: "  Chunking strategies " });
    expect(result).toEqual({
      ok: true,
      value: {
        topic: expect.objectContaining({ name: "Chunking strategies", firstLearned: TODAY, stage: 0, nextRevision: "2026-12-12", source: "app", itemId: null, confidence: null, notes: "", revisionCount: 0, learnedOn: null }),
      },
    });
    expect(revalidatePath).toHaveBeenCalledWith("/", "layout");
    expect((await rowsOf<{ last_active_at: unknown }>(sql`select "last_active_at" from "user" where "id" = 'alex'`))[0].last_active_at).not.toBeNull();
    const withAll = await create("alex", { name: "Reranking", firstLearned: "2026-12-01", confidence: 3, notes: "Made-up notes.\nSecond line.", itemId: "l1-1" });
    expect(withAll).toMatchObject({ firstLearned: "2026-12-01", nextRevision: "2026-12-04", confidence: 3, notes: "Made-up notes.\nSecond line.", itemId: "l1-1" });
  });

  it("answers invalid with the field named, writing nothing; never a date in the future", async () => {
    as("alex");
    expect(await actions.createTopic({ name: "" })).toEqual({ ok: false, error: { code: "invalid", message: LOG_MESSAGES.name, field: "name" } });
    expect(await actions.createTopic({ name: "A", firstLearned: "2026-12-10" })).toEqual({ ok: false, error: { code: "invalid", message: LOG_MESSAGES.firstLearnedFuture, field: "firstLearned" } });
    expect(await actions.createTopic(null as never)).toMatchObject({ ok: false, error: { code: "invalid", field: "name" } });
    expect(await count("learning_topic")).toBe(0);
  });

  it("keeps names unique per person ignoring letter case (learned ones too); another person may use the same name", async () => {
    const first = await create("alex", { name: "Chunking Strategies" });
    as("alex");
    expect(await actions.createTopic({ name: "chunking strategies" })).toEqual({
      ok: false,
      error: { code: "duplicate", field: "name", message: LOG_MESSAGES.duplicate("Chunking Strategies"), topic: { id: first.id, name: "Chunking Strategies" } },
    });
    expect((await create("sam", { name: "CHUNKING STRATEGIES" })).name).toBe("CHUNKING STRATEGIES");
    // Renaming onto another topic's name is refused too.
    const other = await create("alex", { name: "Reranking" });
    as("alex");
    expect(await actions.updateTopic(other.id, { ...formOf(other), name: "CHUNKING strategies" }, other.updatedAt)).toMatchObject({ ok: false, error: { code: "duplicate", topic: { id: first.id } } });
  });

  it("answers duplicate, never an error, for names the database folds together though JavaScript doesn't (“ΟΔΟΣ” and “οδοσ”)", async () => {
    // toLowerCase() makes "ΟΔΟΣ" "οδος" (final sigma); Postgres's lower() makes it "οδοσ".
    expect("ΟΔΟΣ".toLowerCase()).not.toBe("οδοσ".toLowerCase());
    const first = await create("alex", { name: "ΟΔΟΣ" });
    as("alex");
    const duplicate = { ok: false, error: { code: "duplicate", field: "name", message: LOG_MESSAGES.duplicate("ΟΔΟΣ"), topic: { id: first.id, name: "ΟΔΟΣ" } } };
    expect(await actions.createTopic({ name: "οδοσ" })).toEqual(duplicate);
    const other = await create("alex", { name: "Reranking" });
    as("alex");
    expect(await actions.updateTopic(other.id, { ...formOf(other), name: "οδοσ" }, other.updatedAt)).toEqual(duplicate);
    expect(await count("learning_topic", "alex")).toBe(2);
    // Another person may use it.
    expect((await create("sam", { name: "οδοσ" })).name).toBe("οδοσ");
  });

  it("forgets the endpoint's kept answers older than 30 days on any log write, the app's included", async () => {
    await db.execute(
      sql`insert into "log_request" ("user_id", "ref", "op_hash", "result", "created_at") values ('alex', 'old', repeat('0', 64), '{}', now() - interval '31 days'), ('alex', 'new', repeat('0', 64), '{}', now()), ('sam', 'old', repeat('0', 64), '{}', now() - interval '31 days')`,
    );
    await create("alex", { name: "A" });
    expect(await rowsOf(sql`select "user_id", "ref" from "log_request" order by "user_id", "ref"`)).toEqual([
      { user_id: "alex", ref: "new" },
      { user_id: "sam", ref: "old" },
    ]);
  });

  it("links only an item the person can see (Scaler is locked for a new user; unknown ids refused)", async () => {
    as("alex");
    expect(await actions.createTopic({ name: "A", itemId: "s1-1" })).toEqual({ ok: false, error: { code: "invalid", message: LOG_MESSAGES.item, field: "itemId" } });
    expect(await actions.createTopic({ name: "A", itemId: "l99-99" })).toMatchObject({ ok: false, error: { field: "itemId" } });
    expect(await count("learning_topic")).toBe(0);
    as("owner");
    expect(await actions.createTopic({ name: "A", itemId: "s1-1" })).toMatchObject({ ok: true, value: { topic: { itemId: "s1-1" } } });
  });

  it(`allows ${LOG_TOPICS_MAX} per person: the next answers limit; deleting one makes room; others aren't affected`, async () => {
    await db.execute(sql`insert into "learning_topic" ("user_id", "name", "first_learned", "next_revision") select 'alex', 'Made-up topic ' || g, '2026-12-01', '2026-12-04' from generate_series(1, ${LOG_TOPICS_MAX}) g`);
    as("alex");
    expect(await actions.createTopic({ name: "One more" })).toEqual({ ok: false, error: { code: "limit", limit: "topics", message: LOG_MESSAGES.topicsLimit } });
    expect(await count("learning_topic", "alex")).toBe(LOG_TOPICS_MAX);
    expect((await create("sam", { name: "One more" })).name).toBe("One more");
    const [one] = await rowsOf<{ id: string }>(sql`select "id" from "learning_topic" where "user_id" = 'alex' limit 1`);
    as("alex");
    await expect(actions.deleteTopic(one.id)).rejects.toThrow("REDIRECT /log (replace)");
    expect((await create("alex", { name: "One more" })).name).toBe("One more");
  });

  it("two adds of the same name at the same moment save one; the other answers duplicate", async () => {
    as("alex");
    const [a, b] = await Promise.all([actions.createTopic({ name: "Same name" }), actions.createTopic({ name: "SAME NAME" })]);
    expect([a.ok, b.ok].sort()).toEqual([false, true]);
    expect((a.ok ? b : a) as unknown).toMatchObject({ ok: false, error: { code: "duplicate" } });
    expect(await count("learning_topic", "alex")).toBe(1);
  });
});

// =====================================================================================

describe("editing a topic (the stale-tab guard)", () => {
  it("saves every field, returns the new updatedAt; nothing changed writes nothing", async () => {
    const topic = await create("alex", { name: "Chunking strategies", firstLearned: "2026-12-01" });
    as("alex");
    const saved = await actions.updateTopic(topic.id, { ...formOf(topic), name: "Chunking", firstLearned: "2026-11-30", nextRevision: "2026-12-20", confidence: "4", notes: "Made-up.", itemId: "l1-1" }, topic.updatedAt);
    expect(saved).toMatchObject({ ok: true, value: { changed: true, topic: { name: "Chunking", firstLearned: "2026-11-30", nextRevision: "2026-12-20", confidence: 4, notes: "Made-up.", itemId: "l1-1", stage: 0 } } });
    if (!saved.ok) throw new Error("expected saved");
    expect(saved.value.topic.updatedAt).not.toBe(topic.updatedAt);
    vi.mocked(revalidatePath).mockClear();
    const again = await actions.updateTopic(topic.id, formOf(saved.value.topic), saved.value.topic.updatedAt);
    expect(again).toMatchObject({ ok: true, value: { changed: false, topic: { updatedAt: saved.value.topic.updatedAt } } });
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("answers conflict, writing nothing, after a save or a revision elsewhere; refuses a broken loadedUpdatedAt", async () => {
    const topic = await create("alex");
    await revise("alex", topic, { result: "good" });
    const before = await everything();
    as("alex");
    expect(await actions.updateTopic(topic.id, { ...formOf(topic), notes: "Stale edit." }, topic.updatedAt)).toEqual({ ok: false, error: { code: "conflict", message: LOG_MESSAGES.conflict } });
    expect(await actions.updateTopic(topic.id, formOf(topic), "yesterday")).toEqual({ ok: false, error: { code: "invalid", message: LOG_MESSAGES.badLoadedAt } });
    expect(await everything()).toEqual(before);
  });

  it("lets exactly one of two saves from the same copy win, even at the same moment", async () => {
    const topic = await create("alex");
    as("alex");
    const [a, b] = await Promise.all([
      actions.updateTopic(topic.id, { ...formOf(topic), notes: "From tab A." }, topic.updatedAt),
      actions.updateTopic(topic.id, { ...formOf(topic), notes: "From tab B." }, topic.updatedAt),
    ]);
    expect([a.ok, b.ok].sort()).toEqual([false, true]);
    expect((a.ok ? b : a) as unknown).toMatchObject({ ok: false, error: { code: "conflict" } });
  });

  it("checks the linked item only when it changes, so a topic whose item was hidden since can still be edited", async () => {
    // A topic tied to a Scaler item the person can't see (made directly, as if Scaler was hidden since).
    const [{ id }] = await rowsOf<{ id: string }>(
      sql`insert into "learning_topic" ("user_id", "name", "item_id", "first_learned", "next_revision") values ('alex', 'Made-up topic', 's1-1', '2026-12-01', '2026-12-04') returning "id"`,
    );
    as("alex");
    const topic = await getMyTopic(id);
    expect(topic?.linkedItem).toEqual({ id: "s1-1", available: false, title: null, href: null, sectionLabel: null });
    const kept = await actions.updateTopic(id, { ...formOf(topic!), notes: "Still editable." }, topic!.updatedAt);
    expect(kept).toMatchObject({ ok: true, value: { changed: true, topic: { itemId: "s1-1", notes: "Still editable." } } });
    if (!kept.ok) throw new Error("expected kept");
    expect(await actions.updateTopic(id, { ...formOf(kept.value.topic), itemId: "s1-2" }, kept.value.topic.updatedAt)).toEqual({
      ok: false,
      error: { code: "invalid", message: LOG_MESSAGES.item, field: "itemId" },
    });
    expect(await actions.updateTopic(id, { ...formOf(kept.value.topic), itemId: "l1-1" }, kept.value.topic.updatedAt)).toMatchObject({ ok: true, value: { topic: { itemId: "l1-1" } } });
  });

  it("keeps an overdue date when it isn't changed; a changed one must be today or later; never first learned after the first revision", async () => {
    const topic = await create("alex", { name: "A", firstLearned: "2026-12-01" });
    await revise("alex", topic, { result: "shaky", date: "2026-12-02" });
    // Due 2026-12-05: overdue now.
    as("alex");
    const current = (await getMyTopic(topic.id))!;
    expect(current.nextRevision).toBe("2026-12-05");
    expect(await actions.updateTopic(topic.id, { ...formOf(current), notes: "x" }, current.updatedAt)).toMatchObject({ ok: true, value: { topic: { nextRevision: "2026-12-05" } } });
    const fresh = (await getMyTopic(topic.id))!;
    expect(await actions.updateTopic(topic.id, { ...formOf(fresh), nextRevision: "2026-12-06" }, fresh.updatedAt)).toMatchObject({ ok: false, error: { field: "nextRevision" } });
    expect(await actions.updateTopic(topic.id, { ...formOf(fresh), firstLearned: "2026-12-03" }, fresh.updatedAt)).toEqual({
      ok: false,
      error: { code: "invalid", message: LOG_MESSAGES.firstLearnedAfterRevision("2026-12-02"), field: "firstLearned" },
    });
  });
});

// =====================================================================================

describe("revisions", () => {
  it("Good, Good, Good: 7-day, 21-day, then Learned; the history keeps each one; Revise again brings it back", async () => {
    const topic = await create("alex", { name: "A", firstLearned: "2026-11-01" });
    const one = await revise("alex", topic, { result: "good", date: "2026-11-04", score: 2, outOf: 3, note: "Made-up note." });
    expect(one).toMatchObject({ moved: true, stale: false, weakArea: null, topic: { stage: 1, nextRevision: "2026-11-11", revisionCount: 1, latestRevision: "2026-11-04" } });
    expect((await revise("alex", topic, { result: "good", date: "2026-11-11" })).topic).toMatchObject({ stage: 2, nextRevision: "2026-12-02" });
    const learned = await revise("alex", topic, { result: "good", date: "2026-12-02" });
    expect(learned.topic).toMatchObject({ stage: 2, nextRevision: null, learnedOn: "2026-12-02", revisionCount: 3 });
    // Learned takes no revisions (finished in another tab).
    as("alex");
    expect(await actions.recordRevision(topic.id, { result: "good" })).toEqual({ ok: false, error: { code: "learned", message: LOG_MESSAGES.learned("A") } });
    const history = (await getMyTopic(topic.id))!.revisions;
    expect(history.map((r) => [r.revisedOn, r.result, r.score, r.outOf, r.source])).toEqual([
      ["2026-11-04", "good", 2, 3, "app"],
      ["2026-11-11", "good", null, null, "app"],
      ["2026-12-02", "good", null, null, "app"],
    ]);
    const back = await actions.reviseAgain(topic.id, learned.topic.updatedAt);
    expect(back).toMatchObject({ ok: true, value: { changed: true, stale: false, topic: { stage: 0, nextRevision: "2026-12-12", learnedOn: null } } });
    // Not learned any more: Revise again changes nothing.
    expect(await actions.reviseAgain(topic.id)).toMatchObject({ ok: true, value: { changed: false } });
    expect(await count("learning_revision", "alex")).toBe(3);
  });

  it("Shaky keeps the stage, Missed goes back to stage 0; both from the revision's date", async () => {
    const topic = await create("alex", { name: "A", firstLearned: "2026-11-20" });
    await revise("alex", topic, { result: "good", date: "2026-11-23" });
    expect((await revise("alex", topic, { result: "shaky", date: "2026-12-01" })).topic).toMatchObject({ stage: 1, nextRevision: "2026-12-08" });
    expect((await revise("alex", topic, { result: "missed", date: TODAY })).topic).toMatchObject({ stage: 0, nextRevision: "2026-12-12" });
  });

  it("a back-dated revision joins the history without moving the schedule", async () => {
    const topic = await create("alex", { name: "A", firstLearned: "2026-11-20" });
    const first = await revise("alex", topic, { result: "good", date: "2026-12-05" });
    const late = await revise("alex", topic, { result: "missed", date: "2026-12-01" });
    expect(late).toMatchObject({ moved: false, topic: { stage: 1, nextRevision: first.topic.nextRevision, revisionCount: 2, latestRevision: "2026-12-05", earliestRevision: "2026-12-01" } });
    expect((await getMyTopic(topic.id))!.revisions.map((r) => r.revisedOn)).toEqual(["2026-12-01", "2026-12-05"]);
  });

  it("refuses a date in the future or before first learned, writing nothing", async () => {
    const topic = await create("alex", { name: "A", firstLearned: "2026-12-01" });
    as("alex");
    expect(await actions.recordRevision(topic.id, { result: "good", date: "2026-12-10" })).toEqual({ ok: false, error: { code: "invalid", message: LOG_MESSAGES.revisionFuture, field: "date" } });
    expect(await actions.recordRevision(topic.id, { result: "good", date: "2026-11-30" })).toMatchObject({ ok: false, error: { field: "date" } });
    expect(await actions.recordRevision(topic.id, { result: "good", score: 4, outOf: 3 })).toMatchObject({ ok: false, error: { field: "score" } });
    expect(await count("learning_revision")).toBe(0);
  });

  it("Missed can open a weak area tied to the topic, dated like the revision, in the same save", async () => {
    const topic = await create("alex", { name: "Eval metrics", firstLearned: "2026-12-01" });
    const missed = await revise("alex", topic, { result: "missed", date: "2026-12-08", weakArea: "Recall vs precision" });
    expect(missed.weakArea).toMatchObject({ text: "Recall vs precision", topicId: topic.id, topicName: "Eval metrics", openedOn: "2026-12-08", resolvedOn: null, source: "app" });
    expect(missed.topic.hasOpenWeakArea).toBe(true);
  });

  it(`keeps ${LOG_REVISIONS_MAX} revisions per topic: the next answers limit and writes nothing`, async () => {
    const topic = await create("alex", { name: "A", firstLearned: "2026-11-01" });
    await db.execute(
      sql`insert into "learning_revision" ("topic_id", "user_id", "revised_on", "result") select ${topic.id}::uuid, 'alex', '2026-11-02', 'shaky' from generate_series(1, ${LOG_REVISIONS_MAX})`,
    );
    as("alex");
    expect(await actions.recordRevision(topic.id, { result: "good" })).toEqual({ ok: false, error: { code: "limit", limit: "revisions", message: LOG_MESSAGES.revisionsLimit } });
    expect(await count("learning_revision")).toBe(LOG_REVISIONS_MAX);
    // Another topic isn't affected.
    const other = await create("alex", { name: "B" });
    expect((await revise("alex", other, { result: "good" })).topic.stage).toBe(1);
  });

  it("reports stale when the page's copy is older, and saves anyway", async () => {
    const topic = await create("alex");
    await revise("alex", topic, { result: "shaky" });
    as("alex");
    expect(await actions.recordRevision(topic.id, { result: "shaky" }, topic.updatedAt)).toMatchObject({ ok: true, value: { stale: true } });
    expect(await actions.recordRevision(topic.id, { result: "shaky" }, "garbage")).toEqual({ ok: false, error: { code: "invalid", message: LOG_MESSAGES.badLoadedAt } });
    expect(await count("learning_revision")).toBe(2);
  });

  it("deleting a topic removes its revisions for good and keeps its weak areas without the link", async () => {
    const topic = await create("alex", { name: "A", firstLearned: "2026-12-01" });
    await revise("alex", topic, { result: "missed", weakArea: "A made-up gap" });
    as("alex");
    await expect(actions.deleteTopic(topic.id)).rejects.toThrow("REDIRECT /log (replace)");
    expect(await count("learning_topic")).toBe(0);
    expect(await count("learning_revision")).toBe(0);
    expect((await getMyLog()).weakAreas.open).toEqual([expect.objectContaining({ text: "A made-up gap", topicId: null, topicName: null })]);
    expect(await actions.deleteTopic(topic.id)).toEqual({ ok: false, error: { code: "not-found", message: LOG_MESSAGES.notFound } });
  });
});

// =====================================================================================

describe("weak areas and the focus", () => {
  it("opens, resolves (today) and reopens; again changes nothing", async () => {
    as("alex");
    const added = await actions.addWeakArea({ text: "  A made-up\ngap " });
    expect(added).toMatchObject({ ok: true, value: { weakArea: { text: "A made-up gap", openedOn: TODAY, resolvedOn: null, topicId: null, source: "app" } } });
    if (!added.ok) throw new Error("expected added");
    const id = added.value.weakArea.id;
    expect(await actions.resolveWeakArea(id)).toMatchObject({ ok: true, value: { changed: true, weakArea: { resolvedOn: TODAY } } });
    expect(await actions.resolveWeakArea(id)).toMatchObject({ ok: true, value: { changed: false } });
    expect((await getMyLog()).weakAreas).toMatchObject({ open: [], resolved: [{ id }] });
    expect(await actions.reopenWeakArea(id)).toMatchObject({ ok: true, value: { changed: true, weakArea: { resolvedOn: null } } });
    expect(await actions.reopenWeakArea(id)).toMatchObject({ ok: true, value: { changed: false } });
    expect(await actions.addWeakArea({ text: "" })).toEqual({ ok: false, error: { code: "invalid", message: LOG_MESSAGES.weakArea, field: "weakArea" } });
    expect(await actions.addWeakArea({ text: "w".repeat(201) })).toMatchObject({ ok: false, error: { field: "weakArea" } });
  });

  it(`keeps ${LOG_OPEN_WEAK_MAX} open: adding, reopening and Missed's weak area answer limit; resolved ones don't count`, async () => {
    const topic = await create("alex", { name: "A", firstLearned: "2026-12-01" });
    await db.execute(sql`insert into "weak_area" ("user_id", "text", "opened_on") select 'alex', 'Made-up gap ' || g, '2026-12-01' from generate_series(1, ${LOG_OPEN_WEAK_MAX}) g`);
    const [resolved] = await rowsOf<{ id: string }>(sql`insert into "weak_area" ("user_id", "text", "opened_on", "resolved_on") values ('alex', 'Old gap', '2026-12-01', '2026-12-02') returning "id"`);
    as("alex");
    expect(await actions.addWeakArea({ text: "One more" })).toEqual({ ok: false, error: { code: "limit", limit: "weakAreas", message: LOG_MESSAGES.weakLimit } });
    expect(await actions.reopenWeakArea(resolved.id)).toEqual({ ok: false, error: { code: "limit", limit: "weakAreas", message: LOG_MESSAGES.weakLimitReopen } });
    // All or nothing: the revision isn't saved either.
    expect(await actions.recordRevision(topic.id, { result: "missed", weakArea: "One more" })).toEqual({ ok: false, error: { code: "limit", limit: "weakAreas", message: LOG_MESSAGES.weakLimitMissed } });
    expect(await count("learning_revision")).toBe(0);
    expect(await count("weak_area", "alex")).toBe(LOG_OPEN_WEAK_MAX + 1);
    as("sam");
    expect((await actions.addWeakArea({ text: "One more" })).ok).toBe(true);
  });

  it("sets and clears the current focus; the owner's first focus keeps every section on", async () => {
    as("alex");
    expect(await actions.setCurrentFocus("  RAG evaluation this week ")).toEqual({ ok: true, value: { currentFocus: "RAG evaluation this week" } });
    expect((await getMyLog()).currentFocus).toBe("RAG evaluation this week");
    expect(await actions.setCurrentFocus("f".repeat(201))).toMatchObject({ ok: false, error: { code: "invalid", field: "focus" } });
    expect(await actions.setCurrentFocus("")).toEqual({ ok: true, value: { currentFocus: null } });
    expect((await getMyLog()).currentFocus).toBeNull();
    as("owner");
    expect((await actions.setCurrentFocus("Owner's made-up focus")).ok).toBe(true);
    expect((await getMySettings()).sections).toEqual(OWNER_SECTIONS);
  });
});

// =====================================================================================

describe("due, the menu count and Home's card", () => {
  it("orders due (most overdue first), upcoming (soonest first) and learned, and counts them", async () => {
    const a = await create("alex", { name: "Overdue", firstLearned: "2026-12-01" }); // due 12-04
    await create("alex", { name: "Due today", firstLearned: "2026-12-06" }); // due 12-09
    await create("alex", { name: "Later", firstLearned: "2026-12-08" }); // due 12-11
    await create("alex", { name: "Soon", firstLearned: "2026-12-07" }); // due 12-10
    const l = await create("alex", { name: "Done", firstLearned: "2026-11-01" });
    for (const date of ["2026-11-04", "2026-11-11", "2026-12-02"]) await revise("alex", l, { result: "good", date });
    as("alex");
    const log = await getMyLog();
    expect(log.today).toBe(TODAY);
    expect(log.due.map((t) => t.name)).toEqual(["Overdue", "Due today"]);
    expect(log.upcoming.map((t) => t.name)).toEqual(["Soon", "Later"]);
    expect(log.learned.map((t) => t.name)).toEqual(["Done"]);
    expect(log.counts).toEqual({ due: 2, overdue: 1, learned: 1, openWeak: 0, topics: 5 });
    expect(log.max).toEqual({ topics: 500, openWeak: 50, revisions: 50 });
    expect(a.nextRevision).toBe("2026-12-04");
  });

  it("'today' is the person's own date: across midnight in a zone ahead of UTC and one behind", async () => {
    // A topic due on 10 December.
    await create("alex", { name: "A", firstLearned: "2026-12-07" });
    // 9 Dec 20:00 UTC is already 10 Dec in Tokyo and still 9 Dec in Los Angeles.
    const at = Date.parse("2026-12-09T20:00:00.000Z");
    const tokyo = await buildLogOverview(db, "alex", "Asia/Tokyo", at);
    expect(tokyo).toMatchObject({ today: "2026-12-10", counts: { due: 1 } });
    const la = await buildLogOverview(db, "alex", "America/Los_Angeles", at);
    expect(la).toMatchObject({ today: "2026-12-09", counts: { due: 0 } });
    // A minute before and after London's midnight.
    expect((await buildLogOverview(db, "alex", "Europe/London", Date.parse("2026-12-09T23:59:00.000Z"))).counts.due).toBe(0);
    expect((await buildLogOverview(db, "alex", "Europe/London", Date.parse("2026-12-10T00:01:00.000Z"))).counts.due).toBe(1);
  });

  it("the pure overview orders the same date by first learned, then name, and resolved weak areas newest first", () => {
    const row = (name: string, nextRevision: string | null, firstLearned = "2026-12-01", learnedOn: string | null = null): LogTopicRow => ({
      id: name,
      name,
      itemId: null,
      firstLearned,
      confidence: null,
      stage: nextRevision === null ? 2 : 0,
      nextRevision,
      learnedOn,
      source: "app",
      notes: "",
      hasOpenWeakArea: false,
      revisionCount: 0,
      latestRevision: null,
      earliestRevision: null,
      createdAt: "2026-12-01T00:00:00.000Z",
      updatedAt: "2026-12-01T00:00:00.000Z",
    });
    const o = logOverview([row("b", "2026-12-05", "2026-12-02"), row("a", "2026-12-05", "2026-12-02"), row("c", "2026-12-05", "2026-12-01"), row("z", null, "2026-11-01", "2026-12-01"), row("y", null, "2026-11-01", "2026-12-03")], [], null, TODAY);
    expect(o.due.map((t) => t.name)).toEqual(["c", "a", "b"]);
    expect(o.learned.map((t) => t.name)).toEqual(["y", "z"]);
  });

  it("the menu count: the person's own due topics, null when the section is off or nobody active is signed in", async () => {
    await create("alex", { name: "A", firstLearned: "2026-12-01" });
    await create("alex", { name: "B", firstLearned: "2026-12-09" });
    await create("sam", { name: "C", firstLearned: "2026-12-01" });
    as("alex");
    // New users have the section off.
    expect(await getMyDueTopicCount()).toBeNull();
    expect(await getMyRevisionDue()).toBeNull();
    await setSectionVisible("log", true);
    expect(await getMyDueTopicCount()).toBe(1);
    for (const who of [null, "w1", "s1"]) {
      as(who);
      expect(await getMyDueTopicCount(), String(who)).toBeNull();
    }
  });

  it("Home's card: up to three due topics and the total, nothing when nothing is due", async () => {
    as("alex");
    await setSectionVisible("log", true);
    expect(await getMyRevisionDue()).toBeNull();
    for (const [i, name] of ["One", "Two", "Three", "Four"].entries()) await create("alex", { name, firstLearned: `2026-12-0${i + 1}` });
    as("alex");
    const card = await getMyRevisionDue();
    expect(card).toMatchObject({ today: TODAY, total: 4 });
    expect(card!.topics.map((t) => t.name)).toEqual(["One", "Two", "Three"]);
  });
});

// =====================================================================================

describe("the Log section", () => {
  it("is off for new users and on for the owner, and switches like the other sections", async () => {
    as("alex");
    expect(DEFAULT_SECTIONS.log).toBe(false);
    expect(OWNER_SECTIONS.log).toBe(true);
    expect((await getMySettings()).sections).toEqual(DEFAULT_SECTIONS);
    expect(await setSectionVisible("log", true)).toEqual({ ok: true, value: { ...DEFAULT_SECTIONS, log: true } });
    expect(await setSectionVisible("log", false)).toEqual({ ok: true, value: DEFAULT_SECTIONS });
    as("owner");
    expect(await setSectionVisible("log", false)).toEqual({ ok: true, value: { ...OWNER_SECTIONS, log: false } });
    as(null);
    expect(await setSectionVisible("log", true)).toMatchObject({ ok: false, error: { code: "signed-out" } });
  });

  it("hidden, the log stays saved and the actions and pages still work", async () => {
    const topic = await create("alex");
    as("alex");
    expect((await getMySettings()).sections.log).toBe(false);
    expect((await getMyLog()).counts.topics).toBe(1);
    expect((await revise("alex", topic, { result: "good" })).topic.stage).toBe(1);
  });
});

describe("Insights", () => {
  it("counts a revision as an active day (by the day it was recorded, in the person's zone), never as a completion", async () => {
    const topic = await create("alex");
    await revise("alex", topic, { result: "good" });
    await revise("sam", await create("sam"), { result: "good" });
    const days = await readRevisionDays("alex", db, new Date(NOW - 7 * 86_400_000), "Europe/London");
    expect(days.reduce((sum, d) => sum + d.count, 0)).toBe(1);
    const base = { nowMs: Date.now(), progress: [], events: [], content: trackerContent, courses: COURSES, labs: LABS, timeZone: "Europe/London" as const };
    const withLog = computeInsights({ ...base, settings: { sections: { ...DEFAULT_SECTIONS, log: true }, scalerUnlocked: false }, revisions: days });
    const without = computeInsights({ ...base, settings: { sections: DEFAULT_SECTIONS, scalerUnlocked: false }, revisions: days });
    expect(withLog.activity.activeDays30).toBe(1);
    expect(without.activity.activeDays30).toBe(0);
    expect(withLog.thisWeek.done).toBe(0);
  });
});

// =====================================================================================

describe("exports and deletion", () => {
  async function alexsFullLog() {
    const topic = await create("alex", { name: "Eval metrics", firstLearned: "2026-12-01", confidence: 3, notes: "Made-up notes.", itemId: "l1-1" });
    await revise("alex", topic, { result: "missed", date: "2026-12-04", score: 1, outOf: 3, note: "Made-up note.", weakArea: "Recall vs precision" });
    as("alex");
    await actions.setCurrentFocus("RAG evaluation this week");
    await create("sam", { name: "Sam's topic", notes: "Sam's made-up notes" });
    return topic;
  }

  const EXPECTED = {
    currentFocus: "RAG evaluation this week",
    topics: [
      {
        name: "Eval metrics",
        itemId: "l1-1",
        firstLearned: "2026-12-01",
        confidence: 3,
        stage: 0,
        nextRevision: "2026-12-07",
        learned: false,
        notes: "Made-up notes.",
        source: "app",
        createdAt: expect.any(String),
        updatedAt: expect.any(String),
        revisions: [{ revisedOn: "2026-12-04", result: "missed", score: 1, outOf: 3, note: "Made-up note.", source: "app", createdAt: expect.any(String) }],
      },
    ],
    weakAreas: [{ text: "Recall vs precision", topic: "Eval metrics", openedOn: "2026-12-04", resolvedOn: null, source: "app", createdAt: expect.any(String) }],
  };

  it("Download my data includes the person's own log, every field, no ids, whether or not the section is on", async () => {
    await alexsFullLog();
    const mine = await buildMyData(db, "alex", false);
    expect(mine.learningLog).toEqual(EXPECTED);
    expect(JSON.stringify(mine.learningLog)).not.toMatch(/Sam's|[0-9a-f]{8}-[0-9a-f]{4}-/);
    expect(mine.settings.sections.log).toBe(false);
  });

  it("the Claude export includes it only while the section is on, field by field, never another person's", async () => {
    await alexsFullLog();
    expect((await buildClaudeExport(db, "alex", false)).learningLog).toBeNull();
    as("alex");
    await setSectionVisible("log", true);
    const claude = await buildClaudeExport(db, "alex", false);
    expect(claude.learningLog).toEqual(EXPECTED);
    expect(JSON.stringify(claude)).not.toMatch(/Sam's|[0-9a-f]{8}-[0-9a-f]{4}-/);
    // The owner's export has the section on by default.
    expect((await buildClaudeExport(db, "owner", true)).learningLog).toEqual({ currentFocus: null, topics: [], weakAreas: [] });
  });

  it("deleting the account deletes the person's topics, revisions, weak areas and remembered answers; others' stay", async () => {
    await alexsFullLog();
    await db.execute(sql`insert into "log_request" ("user_id", "ref", "op_hash", "result") values ('alex', 'r1', repeat('0', 64), '{}'), ('sam', 'r1', repeat('0', 64), '{}')`);
    expect(await count("learning_topic", "alex")).toBe(1);
    expect(await deleteUserAccount(db, "alex", null)).toBe(true);
    for (const table of TABLES) expect(await count(table, "alex"), table).toBe(0);
    expect(await count("learning_topic", "sam")).toBe(1);
    expect(await count("log_request", "sam")).toBe(1);
  });
});
