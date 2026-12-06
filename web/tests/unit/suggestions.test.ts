// Learner suggestions (M6c): lib/suggestions.ts (pure rules), lib/suggestions-db.ts (a learner's own
// rows), lib/suggestions-admin.ts (the admin queue), app/actions/suggestions.ts, accepting through
// createContentItem (lib/content-db.ts), Download my data and account deletion.
// First the refusals: signed out, waitlisted, another user, no content.manage. Then the limit (also
// with sends at the same moment, under the per-user lock), duplicates (a draft never named), the
// audit rows (ids only), accepting in the same statement as the insert (and the stale case).
// Made-up users, titles and example.com links only.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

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

import { asc, eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { createContentItem, publishContentItem } from "@/app/actions/content";
import * as actions from "@/app/actions/suggestions";
import { trackerContent } from "@/content/tracker-data";
import type { Db } from "@/db/client";
import { adminAudit, contentItem, contentSuggestion } from "@/db/schema";
import { PERMISSIONS, type Permission, type UserStatus } from "@/lib/access-types";
import { auditSentence, sentenceText } from "@/lib/admin-format";
import { listAuditLog } from "@/lib/admin-db";
import { type DuplicateMatch, roadmapTasks, taskTitle } from "@/lib/content-items";
import { getMySuggestions } from "@/lib/my-suggestions";
import { PermissionError, SignedOutError } from "@/lib/session";
import { buildClaudeExport, buildMyData, deleteUserAccount } from "@/lib/settings";
import {
  SUGGESTION_ALREADY_WAITING_MESSAGE,
  SUGGESTION_DAILY_LIMIT_MESSAGE,
  SUGGESTION_DECLINE_NOT_WAITING_MESSAGE,
  SUGGESTION_DRAFT_DUPLICATE_MESSAGE,
  SUGGESTION_LIMIT_MESSAGE,
  SUGGESTION_NOT_FOUND_MESSAGE,
  SUGGESTION_STALE_MESSAGE,
  SUGGESTION_STATUS_LABELS,
  SUGGESTION_WITHDRAW_NOT_WAITING_MESSAGE,
  type SuggestionInput,
  duplicateMessage,
  isSuggestionId,
  validateSuggestion,
} from "@/lib/suggestions";
import * as admin from "@/lib/suggestions-admin";
import { readMySuggestions } from "@/lib/suggestions-db";
import { OWNER_ID, emptyDb, recordStatements, seedUser, setTestEnv } from "./support/db";

setTestEnv();

let db: Db;
const cookies = new Map<string, string>();
const as = (userId: string | null) => {
  request.headers = new Headers(userId ? { cookie: cookies.get(userId)! } : {});
};
let gh = 0;
async function add(userId: string, status: UserStatus = "active", permissions: Permission[] = [], name = "Test User") {
  gh += 1;
  const githubId = userId === "owner" ? OWNER_ID : `94000000${String(gh).padStart(4, "0")}`;
  cookies.set(userId, (await seedUser(db, { userId, githubId, email: `${userId}@example.com`, githubLogin: `${userId}-gh`, name, status, permissions })).cookie);
}

const TASK_IDS = new Set(roadmapTasks(trackerContent).map((t) => t.id));
const BOOK: SuggestionInput = { kind: "book", title: "A made-up book", url: "https://example.com/book?utm_source=feed&page=2", by: "Example Press", why: "A made-up reason it helped." };
const RESOURCE: SuggestionInput = { kind: "resource", taskId: "l1-1", title: "A made-up video", url: "https://example.com/video", why: "Clear and short." };
const PAPER: SuggestionInput = { kind: "paper", title: "A made-up paper", url: "https://example.com/paper", why: "Explains it well." };
const n = (i: number): SuggestionInput => ({ ...BOOK, title: `Made-up book ${i}`, url: `https://example.com/books/${i}` });

const UNKNOWN_ID = "00000000-0000-4000-8000-000000000000";
const suggestions = () => db.select().from(contentSuggestion).orderBy(asc(contentSuggestion.createdAt));
const audit = () => db.select({ actor: adminAudit.actorUserId, action: adminAudit.action, target: adminAudit.targetUserId, details: adminAudit.details }).from(adminAudit).orderBy(asc(adminAudit.id));

async function send(userId: string, input: SuggestionInput = BOOK) {
  as(userId);
  const result = await actions.suggestContent(input);
  if (!result.ok) throw new Error(`send failed: ${result.error.code}`);
  return result.value.suggestion;
}

beforeEach(async () => {
  process.env.SIGNUP_MODE = "capped";
  db = await emptyDb();
  cookies.clear();
  await add("owner");
  await add("editor", "active", ["content.manage"], "Eddie Example");
  await add("alex", "active", [], "Alex Example");
  await add("sam", "active", [], "Sam Example");
  await add("w1", "waitlisted");
  await add("everything-else", "active", PERMISSIONS.filter((p) => p !== "content.manage"));
  await add("waiting-editor", "waitlisted", ["content.manage"]);
  as(null);
  vi.mocked(revalidatePath).mockClear();
});
afterEach(() => vi.restoreAllMocks());

// =====================================================================================

describe("the pure checks (lib/suggestions.ts)", () => {
  it("accepts and tidies a valid suggestion, cleaning the link and clearing the task of a book", () => {
    expect(validateSuggestion({ ...BOOK, taskId: "l1-1", title: "  A   made-up\nbook ", by: undefined }, TASK_IDS)).toEqual({
      ok: true,
      suggestion: { kind: "book", taskId: null, title: "A made-up book", url: "https://example.com/book?page=2", by: "", why: "A made-up reason it helped." },
      removedParams: ["utm_source"],
    });
    expect(validateSuggestion(RESOURCE, TASK_IDS)).toMatchObject({ ok: true, suggestion: { kind: "resource", taskId: "l1-1", by: "" } });
  });

  it.each([
    [null, "kind", "Choose paper, book or learning resource."],
    [[], "kind", "Choose paper, book or learning resource."],
    [{ ...BOOK, kind: "video" }, "kind", "Choose paper, book or learning resource."],
    [{ ...RESOURCE, taskId: undefined }, "taskId", "Choose the roadmap task it helps with."],
    [{ ...RESOURCE, taskId: "l99-1" }, "taskId", "Choose the roadmap task it helps with."],
    [{ ...RESOURCE, taskId: "c1-1" }, "taskId", "Choose the roadmap task it helps with."],
    [{ ...BOOK, title: "   " }, "title", "Add a title."],
    [{ ...BOOK, title: 7 }, "title", "Add a title."],
    [{ ...BOOK, title: "t".repeat(214) }, "title", "Titles can be up to 200 characters. This has 214."],
    [{ ...BOOK, url: "" }, "url", "Add the link."],
    [{ ...BOOK, url: "http://example.com/x" }, "url", "Use a link that starts with https://"],
    [{ ...BOOK, url: "javascript:alert(1)" }, "url", "Use a link that starts with https://"],
    [{ ...BOOK, url: "https://user:pw@example.com/x" }, "url", "Links can't include a user name or password."],
    [{ ...BOOK, url: `https://example.com/${"a".repeat(2000)}` }, "url", "Links can be up to 2,000 characters."],
    [{ ...BOOK, by: "b".repeat(131) }, "by", "“By” can be up to 120 characters. This has 131."],
    [{ ...BOOK, by: 5 }, "by", "That can't be sent."],
    [{ ...BOOK, why: "" }, "why", "Add a sentence on why it's worth it."],
    [{ ...BOOK, why: undefined }, "why", "Add a sentence on why it's worth it."],
    [{ ...BOOK, why: " \n\t " }, "why", "Add a sentence on why it's worth it."],
    [{ ...BOOK, why: "w".repeat(640) }, "why", "“Why it's worth it” can be up to 600 characters. This has 640."],
    [{ ...BOOK, why: { text: "x" } }, "why", "That can't be sent."],
  ])("refuses %j on %s", (input, field, message) => {
    expect(validateSuggestion(input, TASK_IDS)).toEqual({ ok: false, field, message });
  });

  it("accepts the limits exactly: title 200, by 120, why 600", () => {
    expect(validateSuggestion({ ...BOOK, title: "t".repeat(200), by: "b".repeat(120), why: "w".repeat(600) }, TASK_IDS).ok).toBe(true);
  });

  it("names where a public duplicate is, and never a draft's title or place", () => {
    const code: DuplicateMatch = { source: "code", id: "pp1", title: "Made-up code paper", location: { label: "Week of 30 Nov", week: "2026-11-30" } };
    expect(duplicateMessage(code)).toBe("This is already in the app: “Made-up code paper”, on Reading, week of 30 Nov.");
    expect(duplicateMessage({ ...code, location: { label: "Books" } })).toBe("This is already in the app: “Made-up code paper”, on Reading, in Books.");
    expect(duplicateMessage({ ...code, location: { label: "Phase 1 · A task", taskId: "l1-1", taskTitle: "A task" } })).toBe("This is already in the app: “Made-up code paper”, under “A task” on the Roadmap.");
    expect(duplicateMessage({ ...code, location: { label: "Courses & badges" } })).toBe("This is already in the app: “Made-up code paper”, on Courses & badges.");
    expect(duplicateMessage({ source: "item", id: "xb1", title: "Published made-up", status: "published", location: { label: "Books" } })).toBe("This is already in the app: “Published made-up”, on Reading, in Books.");
    const draft = duplicateMessage({ source: "item", id: "xp4", title: "Secret draft title", status: "draft", location: { label: "Draft" } });
    expect(draft).toBe("An admin is already adding this link.");
    expect(draft).toBe(SUGGESTION_DRAFT_DUPLICATE_MESSAGE);
  });

  it("knows a suggestion id and the status labels", () => {
    expect(isSuggestionId(UNKNOWN_ID)).toBe(true);
    expect(isSuggestionId("xp1")).toBe(false);
    expect(isSuggestionId(`${UNKNOWN_ID}'`)).toBe(false);
    expect(isSuggestionId(7)).toBe(false);
    expect(SUGGESTION_STATUS_LABELS).toEqual({ waiting: "Waiting", accepted: "Accepted", declined: "Not added", withdrawn: "Withdrawn" });
  });
});

// =====================================================================================

describe("who may do what", () => {
  it("refuses signed-out visitors and waitlisted users on the learner actions, writing nothing", async () => {
    const mine = await send("alex");
    const before = await suggestions();
    for (const who of [null, "w1"]) {
      as(who);
      expect(await actions.suggestContent(n(9))).toMatchObject({ ok: false, error: { code: "signed-out" } });
      expect(await actions.withdrawSuggestion(mine.id)).toMatchObject({ ok: false, error: { code: "signed-out" } });
    }
    expect(await suggestions()).toEqual(before);
  });

  it("refuses the learner page read when signed out (to /login) and waitlisted (to /waitlist)", async () => {
    as(null);
    await expect(getMySuggestions()).rejects.toThrow(/REDIRECT \/login/);
    as("w1");
    await expect(getMySuggestions()).rejects.toThrow("REDIRECT /waitlist");
  });

  /** Every exported function of lib/suggestions-admin.ts. */
  const ADMIN_FUNCTIONS: [keyof typeof admin, (id: string) => Promise<unknown>][] = [
    ["getSuggestionsForAdmin", () => admin.getSuggestionsForAdmin()],
    ["getSuggestionForDraft", (id) => admin.getSuggestionForDraft(id)],
    ["getWaitingSuggestionCount", () => admin.getWaitingSuggestionCount()],
    ["declineWaitingSuggestion", (id) => admin.declineWaitingSuggestion(id)],
  ];

  it("the list covers every exported admin function", () => {
    const exported = Object.entries(admin)
      .filter(([, v]) => typeof v === "function")
      .map(([k]) => k)
      .sort();
    expect(ADMIN_FUNCTIONS.map(([name]) => name).sort()).toEqual(exported);
  });

  it.each(ADMIN_FUNCTIONS)("%s refuses everyone without content.manage, changing nothing, and lets in an editor and the super admin", async (_name, call) => {
    const mine = await send("alex");
    const before = { rows: await suggestions(), audit: await audit() };
    for (const who of [null, "w1", "waiting-editor"]) {
      as(who);
      await expect(call(mine.id)).rejects.toBeInstanceOf(SignedOutError);
    }
    for (const who of ["alex", "sam", "everything-else"]) {
      as(who);
      await expect(call(mine.id)).rejects.toBeInstanceOf(PermissionError);
    }
    expect({ rows: await suggestions(), audit: await audit() }).toEqual(before);
    as("editor");
    await expect(call(mine.id)).resolves.toBeDefined();
    const other = await send("sam", n(2));
    as("owner");
    await expect(call(other.id)).resolves.toBeDefined();
  });

  it("the admin Server Actions answer signed-out and forbidden in the ActionResult shape", async () => {
    const mine = await send("alex");
    for (const call of [() => actions.declineSuggestion(mine.id), () => actions.loadSuggestionsForAdmin(0), () => createContentItem({ kind: "book", title: "x", url: "https://example.com/x" }, mine.id)]) {
      as(null);
      expect(await call()).toMatchObject({ ok: false, error: { code: "signed-out" } });
      as("alex");
      expect(await call()).toMatchObject({ ok: false, error: { code: "forbidden", message: "You no longer have permission to do this." } });
    }
    expect((await suggestions()).map((s) => s.status)).toEqual(["waiting"]);
    expect(await audit()).toEqual([]);
  });

  it("a learner can't read or withdraw someone else's suggestion: it looks like a missing one", async () => {
    const alexs = await send("alex");
    await send("sam", n(2));
    as("sam");
    expect(await actions.withdrawSuggestion(alexs.id)).toEqual({ ok: false, error: { code: "not-found", message: SUGGESTION_NOT_FOUND_MESSAGE } });
    expect((await getMySuggestions()).map((s) => s.title)).toEqual(["Made-up book 2"]);
    expect((await readMySuggestions("alex", db)).map((s) => s.status)).toEqual(["waiting"]);
    expect(JSON.stringify(await readMySuggestions("sam", db))).not.toContain("A made-up book");
  });

  it("never passes on a database error's text", async () => {
    as("alex");
    const errors: string[] = [];
    vi.spyOn(console, "error").mockImplementation((...args: unknown[]) => void errors.push(args.join(" ")));
    vi.spyOn(db, "transaction").mockRejectedValueOnce(Object.assign(new Error(`insert failed for "A made-up book"`), { code: "23514" }));
    const result = await actions.suggestContent(BOOK);
    expect(result).toEqual({ ok: false, error: { code: "failed", message: "That didn't work, and nothing was changed. Try again." } });
    expect(errors.join("\n")).not.toContain("made-up book");
  });
});

// =====================================================================================

describe("sending", () => {
  it("saves a waiting suggestion with the cleaned link, returns it in the list's shape, writes no audit row and refreshes the pages", async () => {
    as("alex");
    const result = await actions.suggestContent(BOOK);
    expect(result).toMatchObject({
      ok: true,
      value: {
        suggestion: { kind: "book", taskId: null, taskTitle: null, title: "A made-up book", url: "https://example.com/book?page=2", by: "Example Press", status: "waiting", decidedAt: null, item: null },
        removedParams: ["utm_source"],
      },
    });
    if (!result.ok) throw new Error("unreachable");
    expect(isSuggestionId(result.value.suggestion.id)).toBe(true);
    expect(Date.parse(result.value.suggestion.createdAt)).toBeGreaterThan(Date.now() - 60_000);
    expect(await getMySuggestions()).toEqual([result.value.suggestion]);
    expect(await audit()).toEqual([]);
    expect(vi.mocked(revalidatePath).mock.calls).toEqual([["/suggest"], ["/admin", "layout"]]);
    const resource = await send("alex", RESOURCE);
    expect(resource).toMatchObject({ kind: "resource", taskId: "l1-1", taskTitle: taskTitle(trackerContent, "l1-1") });
  });

  it("answers invalid with the field named, writing nothing", async () => {
    as("alex");
    expect(await actions.suggestContent({ ...RESOURCE, taskId: "l99-9" })).toEqual({ ok: false, error: { code: "invalid", field: "taskId", message: "Choose the roadmap task it helps with." } });
    expect(await actions.suggestContent({ ...BOOK, url: "http://example.com" })).toMatchObject({ ok: false, error: { code: "invalid", field: "url" } });
    expect(await actions.suggestContent({ ...BOOK, why: "" })).toMatchObject({ ok: false, error: { code: "invalid", field: "why" } });
    expect(await suggestions()).toEqual([]);
  });

  it("allows 5 waiting at a time: a sixth answers limit; withdrawn and decided ones don't count", async () => {
    for (let i = 1; i <= 5; i++) await send("alex", n(i));
    as("alex");
    expect(await actions.suggestContent(n(6))).toEqual({ ok: false, error: { code: "limit", message: SUGGESTION_LIMIT_MESSAGE } });
    expect(SUGGESTION_LIMIT_MESSAGE).toBe("You have 5 suggestions waiting, the most at one time. Withdraw one below, or wait until an admin looks at them.");
    // Another person has their own five.
    await send("sam", n(6));
    const [first, second] = await readMySuggestions("alex", db, 100).then((list) => list.reverse());
    as("alex");
    expect((await actions.withdrawSuggestion(first.id)).ok).toBe(true);
    expect((await actions.suggestContent(n(7))).ok).toBe(true);
    as("editor");
    expect((await actions.declineSuggestion(second.id)).ok).toBe(true);
    await send("alex", n(8));
    as("alex");
    expect(await actions.suggestContent(n(9))).toMatchObject({ ok: false, error: { code: "limit" } });
    expect((await suggestions()).filter((s) => s.userId === "alex" && s.status === "waiting")).toHaveLength(5);
  });

  it("allows 20 sends in any 24 hours, whatever became of them: sending and withdrawing can't loop for ever", async () => {
    // 19 sent and withdrawn today, one sent yesterday (it doesn't count).
    const old = (i: number) => ({ userId: "alex", kind: "book" as const, title: `Old ${i}`, url: `https://example.com/old/${i}`, why: "Made up.", status: "withdrawn" as const });
    await db.insert(contentSuggestion).values(Array.from({ length: 19 }, (_, i) => old(i)));
    await db.insert(contentSuggestion).values({ ...old(99), createdAt: new Date(Date.now() - 25 * 3_600_000) });
    as("alex");
    expect((await actions.suggestContent(n(1))).ok).toBe(true);
    expect(await actions.suggestContent(n(2))).toEqual({ ok: false, error: { code: "limit", message: SUGGESTION_DAILY_LIMIT_MESSAGE } });
    expect(SUGGESTION_DAILY_LIMIT_MESSAGE).toBe("You've sent 20 suggestions in the last day, the most for now. Try again tomorrow.");
    // Withdrawing doesn't free a place: the cap counts what was sent.
    const [mine] = (await readMySuggestions("alex", db)).filter((x) => x.status === "waiting");
    expect((await actions.withdrawSuggestion(mine.id)).ok).toBe(true);
    expect(await actions.suggestContent(n(3))).toMatchObject({ ok: false, error: { code: "limit", message: SUGGESTION_DAILY_LIMIT_MESSAGE } });
    // Someone else isn't affected.
    await send("sam", n(4));
  });

  it("the person's own list always includes every waiting one, however many others are newer", async () => {
    await send("alex", n(1));
    const withdrawn = (i: number) => ({ userId: "alex", kind: "book" as const, title: `Gone ${i}`, url: `https://example.com/gone/${i}`, why: "Made up.", status: "withdrawn" as const, createdAt: new Date(Date.now() + (i + 1) * 1000) });
    await db.insert(contentSuggestion).values([withdrawn(1), withdrawn(2), withdrawn(3)]);
    const list = await readMySuggestions("alex", db, 2);
    expect(list.map((x) => x.title)).toEqual(["Gone 3", "Made-up book 1"]);
  });

  it("two quick sends can't make a sixth: each count-and-insert runs under the person's own lock", async () => {
    for (let i = 1; i <= 3; i++) await send("alex", n(i));
    const statements = recordStatements(db);
    statements.length = 0;
    as("alex");
    const results = await Promise.all([4, 5, 6, 7, 8, 9].map((i) => actions.suggestContent(n(i))));
    expect(results.filter((r) => r.ok)).toHaveLength(2);
    expect(results.filter((r) => !r.ok).map((r) => !r.ok && r.error.code)).toEqual(["limit", "limit", "limit", "limit"]);
    expect((await suggestions()).filter((s) => s.status === "waiting")).toHaveLength(5);
    const locked = statements.flatMap((s, i) => (/^select pg_advisory_xact_lock\(724310, hashtext\(\$1\)\)$/.test(s) ? [statements[i + 1] ?? ""] : []));
    expect(locked).toHaveLength(6);
    expect(locked.every((s) => s.includes(`insert into "content_suggestion"`))).toBe(true);
    expect(statements.filter((s) => s.includes(`insert into "content_suggestion"`))).toHaveLength(6);
  });

  it("refuses a link already in the code content, naming where it is", async () => {
    const paper = trackerContent.papers[0];
    as("alex");
    const result = await actions.suggestContent({ ...PAPER, url: paper.url });
    expect(result).toEqual({ ok: false, error: { code: "duplicate", field: "url", message: expect.stringMatching(/^This is already in the app: “.+”, on Reading, week of \d{1,2} [A-Z][a-z]{2}\.$/) } });
    if (!result.ok) expect(result.error.message).toContain(paper.title);
    const [taskId, group] = Object.entries(trackerContent.resources)[0];
    expect(await actions.suggestContent({ ...RESOURCE, url: group.items[0].url })).toMatchObject({
      ok: false,
      error: { code: "duplicate", message: `This is already in the app: “${group.items[0].title}”, under “${taskTitle(trackerContent, taskId)}” on the Roadmap.` },
    });
    expect(await suggestions()).toEqual([]);
  });

  it("refuses a link an admin has published (named) or drafted (never the draft's title or place); a hidden item doesn't count", async () => {
    await db.insert(contentItem).values([
      { id: "xb1", kind: "book", title: "Published made-up book", url: "https://example.com/published", status: "published", publishedAt: new Date(), by: "x", why: "y" },
      { id: "xp1", kind: "paper", week: "2026-12-07", title: "Secret draft title", url: "https://example.com/drafted", status: "draft" },
      { id: "xb2", kind: "book", title: "Hidden made-up book", url: "https://example.com/hidden", status: "hidden" },
    ]);
    as("alex");
    expect(await actions.suggestContent({ ...BOOK, url: "https://www.example.com/published/" })).toEqual({
      ok: false,
      error: { code: "duplicate", field: "url", message: "This is already in the app: “Published made-up book”, on Reading, in Books." },
    });
    const drafted = await actions.suggestContent({ ...BOOK, url: "https://example.com/drafted?utm_medium=x" });
    expect(drafted).toEqual({ ok: false, error: { code: "duplicate", field: "url", message: "An admin is already adding this link." } });
    expect(JSON.stringify(drafted)).not.toMatch(/Secret draft title|Week of|7 Dec|xp1/);
    expect((await actions.suggestContent({ ...BOOK, url: "https://example.com/hidden" })).ok).toBe(true);
  });

  it("refuses the same person's second waiting suggestion of a link (also spelled another way, or sent at the same moment); another learner may send it", async () => {
    await send("alex", BOOK);
    as("alex");
    for (const url of ["https://example.com/book?page=2", "https://www.EXAMPLE.com/book/?page=2&utm_campaign=x"]) {
      expect(await actions.suggestContent({ ...BOOK, url })).toEqual({ ok: false, error: { code: "duplicate", field: "url", message: SUGGESTION_ALREADY_WAITING_MESSAGE } });
    }
    expect((await send("sam", BOOK)).status).toBe("waiting");
    as("alex");
    const both = await Promise.all([actions.suggestContent(n(1)), actions.suggestContent(n(1))]);
    expect(both.map((r) => (r.ok ? "ok" : r.error.code)).sort()).toEqual(["duplicate", "ok"]);
    // Once withdrawn, it can be suggested again.
    const [mine] = (await readMySuggestions("alex", db)).filter((s) => s.title === "A made-up book");
    await actions.withdrawSuggestion(mine.id);
    expect((await actions.suggestContent(BOOK)).ok).toBe(true);
  });
});

// =====================================================================================

describe("withdrawing", () => {
  it("withdraws the person's own waiting suggestion and returns it; again, or once decided, answers not-waiting", async () => {
    const mine = await send("alex");
    const other = await send("alex", n(2));
    vi.mocked(revalidatePath).mockClear();
    const result = await actions.withdrawSuggestion(mine.id);
    expect(result).toEqual({ ok: true, value: { suggestion: { ...mine, status: "withdrawn" } } });
    expect(vi.mocked(revalidatePath).mock.calls).toEqual([["/suggest"], ["/admin", "layout"]]);
    expect(await actions.withdrawSuggestion(mine.id)).toEqual({ ok: false, error: { code: "not-waiting", message: SUGGESTION_WITHDRAW_NOT_WAITING_MESSAGE } });
    as("editor");
    await actions.declineSuggestion(other.id);
    as("alex");
    expect(await actions.withdrawSuggestion(other.id)).toMatchObject({ ok: false, error: { code: "not-waiting" } });
    expect(await actions.withdrawSuggestion(UNKNOWN_ID)).toMatchObject({ ok: false, error: { code: "not-found" } });
    expect(await actions.withdrawSuggestion("not-an-id")).toMatchObject({ ok: false, error: { code: "not-found" } });
    const rows = await suggestions();
    expect(rows.map((r) => [r.status, r.decidedAt === null])).toEqual([
      ["withdrawn", true],
      ["declined", false],
    ]);
    // Withdrawing writes no audit row (declining wrote one).
    expect((await audit()).map((a) => a.action)).toEqual(["suggestion_declined"]);
  });
});

// =====================================================================================

describe("the admin queue", () => {
  it("lists waiting oldest first, then decided newest first, without withdrawn ones; names the suggester, never an email", async () => {
    const a = await send("alex", n(1));
    const b = await send("sam", { ...RESOURCE, url: "https://example.com/r1" });
    const c = await send("alex", n(3));
    const d = await send("sam", n(4));
    as("sam");
    await actions.withdrawSuggestion(d.id);
    as("editor");
    await actions.declineSuggestion(a.id);
    await actions.declineSuggestion(c.id);
    const list = await admin.getSuggestionsForAdmin();
    expect(list.waiting.map((s) => s.id)).toEqual([b.id]);
    expect(list.waitingTotal).toBe(1);
    expect(list.decided.map((s) => s.id)).toEqual([c.id, a.id]);
    expect(list.nextOffset).toBeNull();
    expect(list.waiting[0]).toMatchObject({
      kind: "resource",
      taskId: "l1-1",
      taskLabel: `Phase 1 · ${taskTitle(trackerContent, "l1-1")}`,
      status: "waiting",
      suggestedBy: { id: "sam", name: "Sam Example", githubLogin: "sam-gh" },
      decidedBy: null,
      decidedAt: null,
      item: null,
    });
    expect(list.decided[0]).toMatchObject({ status: "declined", suggestedBy: { name: "Alex Example" }, decidedBy: { id: "editor", name: "Eddie Example" } });
    expect(JSON.stringify(list)).not.toMatch(/@example\.com/);
    expect(await admin.getWaitingSuggestionCount()).toBe(1);
  });

  it("pages decided suggestions 50 at a time", async () => {
    const values = Array.from({ length: 53 }, (_, i) => ({
      userId: "alex",
      kind: "book" as const,
      title: `Decided made-up ${i}`,
      url: `https://example.com/d/${i}`,
      why: "x",
      status: "declined" as const,
      decidedAt: new Date(Date.UTC(2026, 11, 1, 0, i)),
      decidedBy: "editor",
    }));
    await db.insert(contentSuggestion).values(values);
    as("editor");
    const first = await admin.getSuggestionsForAdmin();
    expect(first.decided).toHaveLength(50);
    expect(first.decided[0].title).toBe("Decided made-up 52");
    expect(first.nextOffset).toBe(50);
    const more = await actions.loadSuggestionsForAdmin(50);
    expect(more.ok && more.value.decided.map((s) => s.title)).toEqual(["Decided made-up 2", "Decided made-up 1", "Decided made-up 0"]);
    expect(more.ok && more.value.nextOffset).toBeNull();
    expect((await admin.getSuggestionsForAdmin({ offset: -3 })).decided[0].title).toBe("Decided made-up 52");
  });

  it("gives the add form a waiting suggestion's values; null once it isn't waiting, or for an unknown id", async () => {
    const mine = await send("alex", RESOURCE);
    as("editor");
    expect(await admin.getSuggestionForDraft(mine.id)).toEqual({
      id: mine.id,
      kind: "resource",
      taskId: "l1-1",
      title: "A made-up video",
      url: "https://example.com/video",
      by: "",
      why: "Clear and short.",
      suggestedBy: { id: "alex", name: "Alex Example", githubLogin: "alex-gh", initials: expect.any(String), avatar: null },
      createdAt: mine.createdAt,
    });
    expect(await admin.getSuggestionForDraft(UNKNOWN_ID)).toBeNull();
    expect(await admin.getSuggestionForDraft("xp1")).toBeNull();
    await actions.declineSuggestion(mine.id);
    expect(await admin.getSuggestionForDraft(mine.id)).toBeNull();
  });

  it("declines a waiting suggestion with an audit row holding its id only; again answers not-waiting, an unknown id not-found", async () => {
    const mine = await send("alex");
    const withdrawn = await send("alex", n(2));
    await actions.withdrawSuggestion(withdrawn.id);
    as("editor");
    vi.mocked(revalidatePath).mockClear();
    const result = await actions.declineSuggestion(mine.id);
    expect(result).toMatchObject({ ok: true, value: { suggestion: { id: mine.id, status: "declined", decidedBy: { id: "editor" } } } });
    expect(vi.mocked(revalidatePath).mock.calls).toEqual([["/suggest"], ["/admin", "layout"]]);
    const rows = await audit();
    expect(rows).toEqual([{ actor: "editor", action: "suggestion_declined", target: null, details: { suggestionId: mine.id } }]);
    expect(JSON.stringify(rows)).not.toMatch(/made-up|example\.com|Alex|alex/);
    expect(await actions.declineSuggestion(mine.id)).toEqual({ ok: false, error: { code: "not-waiting", message: SUGGESTION_DECLINE_NOT_WAITING_MESSAGE } });
    expect(await actions.declineSuggestion(withdrawn.id)).toMatchObject({ ok: false, error: { code: "not-waiting" } });
    expect(await actions.declineSuggestion(UNKNOWN_ID)).toEqual({ ok: false, error: { code: "not-found", message: SUGGESTION_NOT_FOUND_MESSAGE } });
    expect(await actions.declineSuggestion("'; drop table x; --")).toMatchObject({ ok: false, error: { code: "not-found" } });
    expect(await audit()).toHaveLength(1);
    // The learner sees it as declined ("Not added"), with the date and nothing about who decided.
    as("alex");
    const [declined] = (await getMySuggestions()).filter((s) => s.id === mine.id);
    expect(declined).toMatchObject({ status: "declined", item: null });
    expect(declined.decidedAt).not.toBeNull();
    expect(JSON.stringify(await getMySuggestions())).not.toMatch(/editor|Eddie/);
  });
});

// =====================================================================================

describe("accepting: saving a draft from a suggestion", () => {
  const DRAFT = { kind: "resource" as const, taskId: "l1-1", title: "A made-up video, edited", url: "https://example.com/video", by: "Example Channel", resourceType: "video" as const, level: "beginner" as const, length: "12 min", why: "Short and clear." };

  it("inserts the item and marks the suggestion accepted in the same statement, with an audit row of ids only", async () => {
    const mine = await send("alex", RESOURCE);
    as("editor");
    const statements = recordStatements(db);
    statements.length = 0;
    const result = await createContentItem(DRAFT, mine.id);
    expect(result).toMatchObject({ ok: true, value: { item: { id: "xr1-1-1", status: "draft", title: "A made-up video, edited" } } });
    // One statement, under the content lock, did both.
    const insert = statements.filter((s) => s.includes(`insert into "content_item"`));
    expect(insert).toHaveLength(1);
    expect(insert[0]).toContain(`update "content_suggestion"`);
    const [row] = await suggestions();
    expect(row).toMatchObject({ status: "accepted", contentItemId: "xr1-1-1", decidedBy: "editor" });
    expect(row.decidedAt).toBeInstanceOf(Date);
    // Both audit rows come from the one statement (their order inside it isn't fixed).
    const rows = await audit();
    expect(rows.map((r) => r.action).sort()).toEqual(["content_added", "suggestion_accepted"]);
    expect(rows.find((r) => r.action === "suggestion_accepted")).toEqual({ actor: "editor", action: "suggestion_accepted", target: null, details: { suggestionId: mine.id, itemId: "xr1-1-1" } });
    // The learner sees it accepted, with no link until it is published.
    as("alex");
    // A draft's id, kind and task never reach the learner (the id would give away its task).
    const seen = (await getMySuggestions())[0];
    expect(seen).toMatchObject({ status: "accepted", item: { status: "draft", href: null, place: null } });
    expect(Object.keys(seen.item!).sort()).toEqual(["href", "place", "status"]);
    expect(JSON.stringify(seen.item)).not.toContain("xr1-1-1");
    as("editor");
    expect((await publishContentItem("xr1-1-1")).ok).toBe(true);
    expect((await readMySuggestions("alex", db))[0].item).toEqual({ status: "published", href: "/roadmap#item-xr1-1-1", place: "the Roadmap" });
    // The admin list shows the item; the audit log names it by its current title.
    expect((await admin.getSuggestionsForAdmin()).decided[0]).toMatchObject({ status: "accepted", item: { id: "xr1-1-1", status: "published" }, decidedBy: { id: "editor" } });
    as("owner");
    const log = await listAuditLog({ filter: "content" });
    const accepted = log.rows.find((r) => r.action === "suggestion_accepted")!;
    expect(sentenceText(auditSentence(accepted))).toBe("Accepted a learner's suggestion as the learning resource “A made-up video, edited”.");
  });

  it("lets the admin change the kind; the suggestion is only a starting point", async () => {
    const mine = await send("alex", RESOURCE);
    as("editor");
    expect(await createContentItem({ kind: "book", title: "Became a book", url: "https://example.com/video" }, mine.id)).toMatchObject({ ok: true, value: { item: { id: "xb1" } } });
    expect((await suggestions())[0]).toMatchObject({ status: "accepted", contentItemId: "xb1" });
  });

  it("saves nothing when the suggestion stopped waiting (not-waiting) or isn't there (not-found)", async () => {
    const withdrawn = await send("alex", RESOURCE);
    await actions.withdrawSuggestion(withdrawn.id);
    const declined = await send("alex", n(2));
    const accepted = await send("alex", n(3));
    as("editor");
    await actions.declineSuggestion(declined.id);
    expect((await createContentItem(DRAFT, accepted.id)).ok).toBe(true);
    const before = { items: await db.select().from(contentItem), audit: await audit(), rows: await suggestions() };
    for (const id of [withdrawn.id, declined.id, accepted.id]) {
      expect(await createContentItem({ ...DRAFT, url: "https://example.com/other" }, id)).toEqual({ ok: false, error: { code: "not-waiting", message: SUGGESTION_STALE_MESSAGE } });
    }
    for (const id of [UNKNOWN_ID, "xp1", 42 as unknown as string]) {
      expect(await createContentItem({ ...DRAFT, url: "https://example.com/other" }, id)).toEqual({ ok: false, error: { code: "not-found", message: SUGGESTION_NOT_FOUND_MESSAGE } });
    }
    expect({ items: await db.select().from(contentItem), audit: await audit(), rows: await suggestions() }).toEqual(before);
    // Without a suggestion id, saving works as before and touches no suggestion.
    expect(await createContentItem({ ...DRAFT, url: "https://example.com/other" }, null)).toMatchObject({ ok: true, value: { item: { id: "xr1-1-2" } } });
    expect(await suggestions()).toEqual(before.rows);
  });

  it("a decline and an accept at the same moment: exactly one wins", async () => {
    const mine = await send("alex", RESOURCE);
    as("editor");
    const [accept, decline] = await Promise.all([createContentItem(DRAFT, mine.id), actions.declineSuggestion(mine.id)]);
    const outcomes = [accept.ok ? "accepted" : accept.error.code, decline.ok ? "declined" : decline.error.code].sort();
    expect([["accepted", "not-waiting"], ["declined", "not-waiting"]]).toContainEqual(outcomes);
    const items = await db.select().from(contentItem);
    const [row] = await suggestions();
    expect(items).toHaveLength(row.status === "accepted" ? 1 : 0);
    expect((await audit()).filter((a) => a.action.startsWith("suggestion_"))).toHaveLength(1);
  });
});

// =====================================================================================

describe("exports, deletion and audit wording", () => {
  it("Download my data lists the person's own suggestions, oldest first, with no ids or admin identity; the Claude export has none", async () => {
    const first = await send("alex", RESOURCE);
    await send("alex", n(2));
    await send("sam", n(3));
    as("editor");
    await actions.declineSuggestion(first.id);
    const mine = await buildMyData(db, "alex", false);
    expect(mine.suggestions).toEqual([
      { kind: "resource", taskId: "l1-1", title: "A made-up video", url: "https://example.com/video", by: "", why: "Clear and short.", status: "declined", createdAt: first.createdAt, decidedAt: expect.any(String) },
      { kind: "book", taskId: null, title: "Made-up book 2", url: "https://example.com/books/2", by: "Example Press", why: "A made-up reason it helped.", status: "waiting", createdAt: expect.any(String), decidedAt: null },
    ]);
    for (const s of mine.suggestions) expect(Object.keys(s).sort()).toEqual(["by", "createdAt", "decidedAt", "kind", "status", "taskId", "title", "url", "why"]);
    expect(JSON.stringify(mine.suggestions)).not.toMatch(/editor|Eddie|Made-up book 3|[0-9a-f]{8}-[0-9a-f]{4}-/);
    const claude = await buildClaudeExport(db, "alex", false);
    expect(claude).not.toHaveProperty("suggestions");
    expect(JSON.stringify(claude)).not.toContain("A made-up video");
  });

  it("deleting a learner's account deletes their suggestions; an item made from one stays; a deciding admin's deletion keeps the row", async () => {
    const accepted = await send("alex", RESOURCE);
    await send("alex", n(2));
    const samWaiting = await send("sam", n(3));
    const samDeclined = await send("sam", n(4));
    as("editor");
    expect((await createContentItem({ kind: "book", title: "From a suggestion", url: "https://example.com/video" }, accepted.id)).ok).toBe(true);
    await actions.declineSuggestion(samDeclined.id);
    expect(await deleteUserAccount(db, "alex", null)).toBe(true);
    expect((await suggestions()).map((s) => s.id).sort()).toEqual([samWaiting.id, samDeclined.id].sort());
    expect((await db.select().from(contentItem)).map((i) => [i.id, i.title])).toEqual([["xb1", "From a suggestion"]]);
    expect(await deleteUserAccount(db, "editor", null)).toBe(true);
    const [declined] = await db.select().from(contentSuggestion).where(eq(contentSuggestion.id, samDeclined.id));
    expect(declined).toMatchObject({ status: "declined", decidedBy: null });
    expect(declined.decidedAt).toBeInstanceOf(Date);
    // The audit rows keep ids only; the actor is now a deleted account.
    const rows = await db.execute(sql`select "actor_user_id", "details" from "admin_audit" where "action" like 'suggestion_%'`);
    expect(JSON.stringify(rows)).not.toMatch(/alex|sam|made-up/i);
  });

  it("audit sentences name no learner, text or link", () => {
    const say = (action: "suggestion_accepted" | "suggestion_declined", details: Record<string, unknown>) => sentenceText(auditSentence({ action, target: null, targetDeleted: false, details }));
    expect(say("suggestion_declined", { suggestionId: UNKNOWN_ID })).toBe("Declined a learner's suggestion.");
    expect(say("suggestion_accepted", { suggestionId: UNKNOWN_ID, itemId: "xp3" })).toBe("Accepted a learner's suggestion.");
    expect(say("suggestion_accepted", { suggestionId: UNKNOWN_ID, itemId: "xp3", kind: "paper", title: "A made-up paper" })).toBe("Accepted a learner's suggestion as the paper “A made-up paper”.");
  });
});
