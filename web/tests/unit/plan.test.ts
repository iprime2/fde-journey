// The weekly plan (M12, docs/M12-DESIGN.md; design spec 15): lib/plan.ts (pure rules), lib/plan-db.ts
// (a person's own rows), lib/my-plan.ts (the page reads), app/actions/plan.ts, the Plan section
// switch, Insights' active days, Download my data, the Claude export and account deletion. First
// the pure rules (weeks, labels, checks, carry-over, the rows the app fills in, the picker, Home's
// card), then the refusals: signed out, waitlisted, suspended, another person's entry. Then adding
// (the 15 limit, an item once a week, done and unavailable items, past and far weeks), editing (the
// stale-tab guard), removing, ticking, carry-over, time zones and the exports.
// Made-up people, tasks and notes only.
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
import * as actions from "@/app/actions/plan";
import { createJob } from "@/app/actions/jobs";
import { createTopic } from "@/app/actions/log";
import { toggleDone, toggleStar, toggleStarted } from "@/app/actions/progress";
import { setSectionVisible } from "@/app/actions/settings";
import { COURSES } from "@/content/courses";
import { trackerContent } from "@/content/tracker-data";
import type { Db } from "@/db/client";
import { DEFAULT_SECTIONS, OWNER_SECTIONS, type SectionChoices, type UserStatus } from "@/lib/access-types";
import { dateIn } from "@/lib/dates";
import { paperId, projectTaskId, scalerClassId } from "@/lib/ids";
import { computeInsights } from "@/lib/insights";
import type { MarkableItem } from "@/lib/marks";
import { getMyPlan, getMyPlanPicker, getMyPlanToday } from "@/lib/my-plan";
import {
  type DueJob,
  type ItemContext,
  PLAN_FIRST_WEEK,
  PLAN_MESSAGES,
  type PlanEntryRow,
  automaticRows,
  carryOverCandidates,
  carryOverPlanned,
  checkCarryChoice,
  checkPlanDay,
  checkPlanNote,
  checkPlanWeek,
  checkTaskText,
  classRows,
  dayOptions,
  entryView,
  goalLineFor,
  isMonday,
  isoDayOf,
  jobRows,
  planPicker,
  planTextLength,
  planTodayCard,
  planWeekOf,
  resolveWeekParam,
  revisionRows,
  selectCarryOver,
  validateEntryEdit,
  validateNewEntry,
  weekHref,
  weekKicker,
  weekLabel,
  weekProblem,
} from "@/lib/plan";
import { readPlanTickDays } from "@/lib/plan-db";
import type { ProgressMap, ProgressRecord } from "@/lib/progress";
import { buildClaudeExport, buildMyData, deleteUserAccount, getMySettings } from "@/lib/settings";
import { checkSqlText } from "./support/query-guard";
import { OWNER_ID, type RecordedQuery, emptyDb, recordQueries, recordStatements, seedUser, setTestEnv } from "./support/db";
import { startedOf } from "./support/started";

setTestEnv();

/** "Now" for every test: midday in London on Wednesday 9 December 2026. This week starts on Monday 7 December. */
const NOW = Date.parse("2026-12-09T12:00:00.000Z");
const TODAY = "2026-12-09";
const THIS_WEEK = "2026-12-07";
const LAST_WEEK = "2026-11-30";
const NEXT_WEEK = "2026-12-14";

let db: Db;
const cookies = new Map<string, string>();
const as = (userId: string | null) => {
  request.headers = new Headers(userId ? { cookie: cookies.get(userId)! } : {});
};
let gh = 0;
async function add(userId: string, status: UserStatus = "active") {
  gh += 1;
  const githubId = userId === "owner" ? OWNER_ID : `97000000${String(gh).padStart(4, "0")}`;
  cookies.set(userId, (await seedUser(db, { userId, githubId, email: `${userId}@example.com`, githubLogin: `${userId}-gh`, status })).cookie);
}

const UNKNOWN_ID = "00000000-0000-4000-8000-000000000000";
const rowsOf = async <T = Record<string, unknown>,>(query: ReturnType<typeof sql>) => ((await db.execute(query)) as unknown as { rows: T[] }).rows;
const count = async (userId?: string) =>
  (await rowsOf<{ n: number }>(userId ? sql`select count(*)::int as n from "plan_entry" where "user_id" = ${userId}` : sql`select count(*)::int as n from "plan_entry"`))[0].n;
const everything = async () => ({
  entries: await rowsOf(sql`select * from "plan_entry" order by "id"`),
  answered: await rowsOf(sql`select "user_id", "plan_carryover_dismissed" from "user_settings" order by "user_id"`),
  progress: await rowsOf(sql`select * from "progress" order by "user_id", "item_id"`),
});

/** Sets a person's time zone directly (the settings action is tested in settings.test.ts). */
const setZone = (userId: string, zone: string) =>
  db.execute(sql`insert into "user_settings" ("user_id", "time_zone") values (${userId}, ${zone}) on conflict ("user_id") do update set "time_zone" = excluded."time_zone"`);

/** Test sessions last a day; tests that move the clock forward keep them valid. */
const extendSessions = () => db.execute(sql`update "session" set "expires_at" = '2027-01-31T00:00:00Z'`);

/** Saves an entry straight into the table (for past weeks, which the actions can't plan). */
async function seedEntry(userId: string, values: { week: string; itemId?: string; title?: string; day?: number; note?: string; doneAt?: string; movedTo?: string; createdAt?: string }) {
  const [row] = await rowsOf<{ id: string }>(sql`
    insert into "plan_entry" ("user_id", "week_start", "item_id", "title", "day", "note", "done_at", "moved_to_week", "created_at", "updated_at")
    values (${userId}, ${values.week}::date, ${values.itemId ?? null}, ${values.itemId ? null : (values.title ?? "A made-up task")}, ${values.day ?? null}::smallint, ${values.note ?? null},
      ${values.doneAt ?? null}::timestamptz, ${values.movedTo ?? null}::date, coalesce(${values.createdAt ?? null}::timestamptz, now()), now())
    returning "id"`);
  return row.id;
}

/**
 * `write` ran inside a transaction that first took the person's own plan lock
 * (`pg_advisory_xact_lock(724340, hashtext(userId))`), for the same person the write names.
 */
function expectUnderPlanLock(queries: readonly RecordedQuery[], write: RecordedQuery, userId: string) {
  expect(write.tx, write.text).not.toBeNull();
  expect(write.params, write.text).toContain(userId);
  const sameTx = queries.filter((q) => q.tx === write.tx);
  const lockAt = sameTx.findIndex((q) => /^select pg_advisory_xact_lock\(724340, hashtext\(\$1\)\)$/.test(q.text.trim()) && q.params[0] === userId);
  expect(lockAt, `no plan lock for ${userId} before: ${write.text}`).toBeGreaterThanOrEqual(0);
  expect(lockAt).toBeLessThan(sameTx.indexOf(write));
}

/** Makes every write of a carry-over answer (plan_carryover_dismissed) fail, until `allowAnswers`. */
async function failAnswers() {
  await db.execute(sql.raw(`create or replace function test_fail_carry_answer() returns trigger language plpgsql as $$
    begin
      if new."plan_carryover_dismissed" is not null then raise exception 'made-up failure'; end if;
      return new;
    end $$`));
  await db.execute(sql.raw(`create trigger test_fail_carry_answer before insert or update on "user_settings" for each row execute function test_fail_carry_answer()`));
}
async function allowAnswers() {
  await db.execute(sql.raw(`drop trigger if exists test_fail_carry_answer on "user_settings"`));
  await db.execute(sql.raw(`drop function if exists test_fail_carry_answer()`));
}

async function plan(userId: string, input: Parameters<typeof actions.addPlanEntry>[0]) {
  as(userId);
  const result = await actions.addPlanEntry(input);
  if (!result.ok) throw new Error(`add failed: ${result.error.code} ${result.error.message}`);
  return result.value.entry;
}

const task = (text: string, extra: Partial<Parameters<typeof actions.addPlanEntry>[0]> = {}) => ({ week: THIS_WEEK, text, ...extra });
const item = (itemId: string, extra: Partial<Parameters<typeof actions.addPlanEntry>[0]> = {}) => ({ week: THIS_WEEK, itemId, ...extra });

const titleOf = (id: string) => {
  const t = trackerContent.phases.flatMap((p, pi) => p.tasks.map((tk, ti) => [`l${pi + 1}-${ti + 1}`, tk[0]] as const)).find(([i]) => i === id);
  if (!t) throw new Error(`no task ${id}`);
  return t[1];
};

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

describe("weeks (lib/plan.ts)", () => {
  it("runs Monday to Sunday", () => {
    expect(planWeekOf("2026-12-07")).toBe(THIS_WEEK);
    expect(planWeekOf("2026-12-13")).toBe(THIS_WEEK);
    expect(planWeekOf("2026-12-14")).toBe(NEXT_WEEK);
    expect(isoDayOf("2026-12-07")).toBe(1);
    expect(isoDayOf("2026-12-13")).toBe(7);
    expect(isMonday("2026-12-07")).toBe(true);
    expect(isMonday("2026-12-08")).toBe(false);
    expect(isMonday("2026-02-30")).toBe(false);
  });

  it("turns the person's midnight into the new week, in their own zone", () => {
    const sundayLate = Date.parse("2026-12-13T23:59:00Z");
    expect(planWeekOf(dateIn(sundayLate, "Europe/London"))).toBe(THIS_WEEK);
    expect(planWeekOf(dateIn(sundayLate + 60_000, "Europe/London"))).toBe(NEXT_WEEK);
    // 19:00 on Sunday in London is already 00:30 on Monday in India.
    expect(planWeekOf(dateIn(Date.parse("2026-12-13T19:00:00Z"), "Asia/Kolkata"))).toBe(NEXT_WEEK);
    expect(planWeekOf(dateIn(Date.parse("2026-12-14T05:00:00Z"), "America/Los_Angeles"))).toBe(THIS_WEEK);
  });

  it("reads ?week=: missing is this week, a date moves to its Monday, at most 4 weeks ahead, no limit looking back", () => {
    expect(resolveWeekParam(undefined, THIS_WEEK)).toEqual({ week: THIS_WEEK, canonical: true });
    expect(resolveWeekParam("", THIS_WEEK)).toEqual({ week: THIS_WEEK, canonical: true });
    expect(resolveWeekParam(THIS_WEEK, THIS_WEEK)).toEqual({ week: THIS_WEEK, canonical: true });
    expect(resolveWeekParam("2026-12-16", THIS_WEEK)).toEqual({ week: NEXT_WEEK, canonical: false });
    expect(resolveWeekParam("2027-01-04", THIS_WEEK)).toEqual({ week: "2027-01-04", canonical: true });
    expect(resolveWeekParam("2027-06-07", THIS_WEEK)).toEqual({ week: "2027-01-04", canonical: false });
    expect(resolveWeekParam("2025-01-06", THIS_WEEK)).toEqual({ week: "2025-01-06", canonical: true });
    expect(resolveWeekParam("1990-01-01", THIS_WEEK)).toEqual({ week: PLAN_FIRST_WEEK, canonical: false });
    for (const bad of ["next", "2026-13-01", "2026-02-30", ["2026-12-14", "2026-12-21"], 20261214]) {
      expect(resolveWeekParam(bad, THIS_WEEK), JSON.stringify(bad)).toEqual({ week: THIS_WEEK, canonical: false });
    }
    expect(weekHref(THIS_WEEK, THIS_WEEK)).toBe("/plan");
    expect(weekHref(NEXT_WEEK, THIS_WEEK)).toBe("/plan?week=2026-12-14");
  });

  it("plans this week and up to 4 ahead; earlier weeks have passed", () => {
    expect(weekProblem(THIS_WEEK, THIS_WEEK)).toBeNull();
    expect(weekProblem("2027-01-04", THIS_WEEK)).toBeNull();
    expect(weekProblem("2027-01-11", THIS_WEEK)).toBe("too-far");
    expect(weekProblem(LAST_WEEK, THIS_WEEK)).toBe("past");
  });

  it("labels the week, its kicker and its days", () => {
    expect(weekLabel(NEXT_WEEK, TODAY)).toBe("14 to 20 Dec");
    expect(weekLabel(LAST_WEEK, TODAY)).toBe("30 Nov to 6 Dec");
    expect(weekLabel("2026-12-28", TODAY)).toBe("28 Dec 2026 to 3 Jan 2027");
    expect(weekLabel("2027-01-04", TODAY)).toBe("4 to 10 Jan 2027");
    expect(weekLabel("2027-01-04", "2027-01-05")).toBe("4 to 10 Jan");
    expect([0, 1, 3, -1, -5].map((n) => weekKicker(new Date(Date.parse(`${THIS_WEEK}T00:00:00Z`) + n * 7 * 86_400_000).toISOString().slice(0, 10), THIS_WEEK))).toEqual([
      "This week",
      "Next week",
      "In 3 weeks",
      "Last week",
      "5 weeks ago",
    ]);
    const days = dayOptions(NEXT_WEEK, TODAY);
    expect(days[0]).toEqual({ value: null, label: "Any day" });
    expect(days[1]).toEqual({ value: 1, label: "Monday 14 Dec" });
    expect(days[7]).toEqual({ value: 7, label: "Sunday 20 Dec" });
    expect(dayOptions("2027-01-04", TODAY)[1].label).toBe("Monday 4 Jan 2027");
  });
});

describe("the field checks (lib/plan.ts)", () => {
  it("cleans a task to one line of 1 to 120 characters", () => {
    expect(checkTaskText("  Rewatch\n  CMU\tlecture 3  ")).toEqual({ ok: true, value: "Rewatch CMU lecture 3" });
    expect(checkTaskText("   ")).toEqual({ ok: false, field: "text", message: "Write the task first." });
    expect(checkTaskText("t".repeat(120))).toMatchObject({ ok: true });
    expect(checkTaskText("t".repeat(121))).toEqual({ ok: false, field: "text", message: "Tasks can be up to 120 characters. This has 121." });
    expect(checkTaskText(42)).toMatchObject({ ok: false, field: "text" });
  });

  it("keeps notes to one line of up to 300 characters; empty is none", () => {
    expect(checkPlanNote("")).toEqual({ ok: true, value: null });
    expect(checkPlanNote("   ")).toEqual({ ok: true, value: null });
    expect(checkPlanNote(null)).toEqual({ ok: true, value: null });
    expect(checkPlanNote(" After\nthe class ")).toEqual({ ok: true, value: "After the class" });
    expect(checkPlanNote("n".repeat(300))).toMatchObject({ ok: true });
    expect(checkPlanNote("n".repeat(301))).toEqual({ ok: false, field: "note", message: "Notes can be up to 300 characters. This has 301." });
    expect(checkPlanNote(["x"])).toMatchObject({ ok: false, field: "note" });
  });

  it("measures a note or task as saving cleans it (planTextLength), so the Edit Dialog never refuses what the server accepts", () => {
    expect(planTextLength(" After\n\n  the class ")).toBe("After the class".length);
    // Direction controls are dropped on save, so they don't count.
    expect(planTextLength(`${"n".repeat(300)}\u202e`)).toBe(300);
    expect(planTextLength(`  ${"n".repeat(150)}\n\n${"n".repeat(149)}  `)).toBe(300);
    for (const note of [`${"n".repeat(300)}\u202e\u2066`, ` ${"n".repeat(299)}\t\t`, `${"n".repeat(150)}   ${"n".repeat(149)}`, "n".repeat(301), `\u0007${"n".repeat(300)}`]) {
      expect(checkPlanNote(note).ok, JSON.stringify(note)).toBe(planTextLength(note) <= 300);
    }
    expect(planTextLength(` ${"t".repeat(120)}\u202a `)).toBe(120);
    expect(checkTaskText(` ${"t".repeat(120)}\u202a `).ok).toBe(true);
  });

  it("takes a day from 1 (Monday) to 7 (Sunday), or none", () => {
    expect(checkPlanDay(null)).toEqual({ ok: true, value: null });
    expect(checkPlanDay("")).toEqual({ ok: true, value: null });
    expect(checkPlanDay(3)).toEqual({ ok: true, value: 3 });
    expect(checkPlanDay("7")).toEqual({ ok: true, value: 7 });
    for (const bad of [0, 8, 1.5, "8", "mon", true]) expect(checkPlanDay(bad), String(bad)).toMatchObject({ ok: false, field: "day" });
  });

  it("takes a week as any real date between 2000 and 2100, moved to its Monday", () => {
    expect(checkPlanWeek("2026-12-10")).toEqual({ ok: true, value: THIS_WEEK });
    for (const bad of ["1999-12-31", "2101-01-03", "2026-12-32", "", null]) expect(checkPlanWeek(bad), String(bad)).toMatchObject({ ok: false, field: "week" });
  });

  it("takes exactly one of an item or a task", () => {
    expect(validateNewEntry({ week: THIS_WEEK, itemId: "l1-1", day: "2", note: " Soon " })).toEqual({ ok: true, value: { week: THIS_WEEK, itemId: "l1-1", title: null, day: 2, note: "Soon" } });
    expect(validateNewEntry({ week: TODAY, text: "A made-up task" })).toEqual({ ok: true, value: { week: THIS_WEEK, itemId: null, title: "A made-up task", day: null, note: null } });
    expect(validateNewEntry({ week: THIS_WEEK })).toEqual({ ok: false, field: "itemId", message: PLAN_MESSAGES.kind });
    expect(validateNewEntry({ week: THIS_WEEK, itemId: "l1-1", text: "Both" })).toEqual({ ok: false, field: "text", message: PLAN_MESSAGES.kind });
    expect(validateNewEntry({ week: THIS_WEEK, itemId: "L1-1" })).toMatchObject({ ok: false, field: "itemId" });
    expect(validateNewEntry({ week: THIS_WEEK, text: "" })).toMatchObject({ ok: false, field: "text", message: "Write the task first." });
    expect(validateNewEntry("nope")).toMatchObject({ ok: false });
  });

  it("edits only the fields sent, and a task's text only on a task", () => {
    expect(validateEntryEdit({ day: null }, "item")).toEqual({ ok: true, value: { day: null } });
    expect(validateEntryEdit({ note: "", text: " New text " }, "task")).toEqual({ ok: true, value: { note: null, title: "New text" } });
    expect(validateEntryEdit({ text: "New text" }, "item")).toEqual({ ok: false, field: "text", message: PLAN_MESSAGES.notATask });
    expect(validateEntryEdit({ day: 9 }, "task")).toMatchObject({ ok: false, field: "day" });
  });

  it("takes carry-over as all, or 1 to 15 entry ids", () => {
    expect(checkCarryChoice("all")).toEqual({ ok: true, value: "all" });
    expect(checkCarryChoice([UNKNOWN_ID, UNKNOWN_ID.toUpperCase()])).toEqual({ ok: true, value: [UNKNOWN_ID] });
    for (const bad of [[], ["x"], "some", Array.from({ length: 16 }, () => UNKNOWN_ID), { ids: [UNKNOWN_ID] }]) expect(checkCarryChoice(bad)).toMatchObject({ ok: false, field: "ids" });
  });
});

// =====================================================================================

const fakeItem = (id: string, title = `Item ${id}`): MarkableItem => ({ id, title, page: "roadmap", group: "tasks", homePlace: "Roadmap · Phase 1", insightsPlace: "Phase 1", href: `/roadmap#item-${id}` });
const record = (values: Partial<ProgressRecord>): ProgressRecord => ({ done: false, note: "", link: "", doneAt: null, updatedAt: null, starredAt: null, startedAt: null, ...values });
const row = (values: Partial<PlanEntryRow>): PlanEntryRow => ({
  id: values.id ?? "a0000000-0000-4000-8000-000000000001",
  week: THIS_WEEK,
  itemId: null,
  title: "A made-up task",
  day: null,
  note: null,
  doneAt: null,
  movedToWeek: null,
  source: "app",
  createdAt: "2026-12-07T08:00:00.000Z",
  updatedAt: "2026-12-07T08:00:00.000Z",
  ...values,
});
const ctxOf = (visible: string[], existing: string[] = [], progress: [string, Partial<ProgressRecord>][] = []): ItemContext => ({
  visible: new Map(visible.map((id) => [id, fakeItem(id)])),
  existing: new Map([...visible, ...existing].map((id) => [id, fakeItem(id)])),
  progress: new Map(progress.map(([id, r]) => [id, record(r)])) as ProgressMap,
});

describe("entries, counts and carry-over (lib/plan.ts)", () => {
  it("shows an item's own done state and whether it is available; leaves moved and unavailable entries out of N of M", () => {
    const ctx = ctxOf(["l1-1", "l1-2"], ["p1-1"], [["l1-2", { done: true, doneAt: "2026-12-08T10:00:00.000Z" }]]);
    const views = [
      row({ id: "a0000000-0000-4000-8000-000000000001", itemId: "l1-1", title: null, day: 3 }),
      row({ id: "a0000000-0000-4000-8000-000000000002", itemId: "l1-2", title: null }),
      row({ id: "a0000000-0000-4000-8000-000000000003", itemId: "p1-1", title: null }),
      row({ id: "a0000000-0000-4000-8000-000000000004", itemId: "l9-9", title: null }),
      row({ id: "a0000000-0000-4000-8000-000000000005", doneAt: "2026-12-08T09:00:00.000Z" }),
      row({ id: "a0000000-0000-4000-8000-000000000006", movedToWeek: NEXT_WEEK }),
    ].map((r) => entryView(r, ctx));
    expect(views.map((v) => [v.kind, v.available, v.done, v.counted, v.canTick])).toEqual([
      ["item", "yes", false, true, true],
      ["item", "yes", true, true, true],
      ["item", "section-off", false, false, false],
      ["item", "gone", false, false, false],
      ["task", "yes", true, true, true],
      ["task", "yes", false, false, false],
    ]);
    expect(views[0]).toMatchObject({ title: "Item l1-1", date: TODAY, item: { href: "/roadmap#item-l1-1", place: "Roadmap · Phase 1", sectionLabel: "Roadmap tasks" } });
    expect(views[1].doneAt).toBe("2026-12-08T10:00:00.000Z");
    expect(views[2].item).not.toBeNull();
    expect(views[3]).toMatchObject({ title: null, item: null });
  });

  it("offers last week's unfinished entries, skipping done, moved, unavailable and already-planned ones", () => {
    const ctx = ctxOf(["l1-1", "l1-2", "l1-3"], ["p1-1"], [["l1-2", { done: true }]]);
    const last = [
      row({ id: "b0000000-0000-4000-8000-000000000001", week: LAST_WEEK, title: "Open task", day: 2 }),
      row({ id: "b0000000-0000-4000-8000-000000000002", week: LAST_WEEK, title: "Ticked task", doneAt: "2026-12-01T08:00:00.000Z" }),
      row({ id: "b0000000-0000-4000-8000-000000000003", week: LAST_WEEK, title: "Moved task", movedToWeek: THIS_WEEK }),
      row({ id: "b0000000-0000-4000-8000-000000000004", week: LAST_WEEK, itemId: "l1-1", title: null }),
      row({ id: "b0000000-0000-4000-8000-000000000005", week: LAST_WEEK, itemId: "l1-2", title: null }),
      row({ id: "b0000000-0000-4000-8000-000000000006", week: LAST_WEEK, itemId: "p1-1", title: null }),
      row({ id: "b0000000-0000-4000-8000-000000000007", week: LAST_WEEK, itemId: "l1-3", title: null, day: 1 }),
    ];
    const thisWeek = [row({ itemId: "l1-3", title: null })];
    const candidates = carryOverCandidates(last, thisWeek, ctx);
    expect(candidates.map((c) => c.title ?? c.itemId)).toEqual(["Open task", "l1-1"]);
    // Planned this week meanwhile: listed for the Choose Dialog (disabled), never a candidate.
    expect(carryOverPlanned(last, thisWeek, ctx).map((c) => c.id)).toEqual(["b0000000-0000-4000-8000-000000000007"]);
    expect(carryOverPlanned(last, [], ctx)).toEqual([]);
    expect(selectCarryOver(candidates, "all", 14)).toEqual({ move: [candidates[0]], skipped: 0, overLimit: 1 });
    expect(selectCarryOver(candidates, [candidates[1].id, "b0000000-0000-4000-8000-000000000002"], 0)).toEqual({ move: [candidates[1]], skipped: 1, overLimit: 0 });
    expect(selectCarryOver(candidates, "all", 15)).toEqual({ move: [], skipped: 0, overLimit: 2 });
  });
});

describe("the rows the app fills in (lib/plan.ts)", () => {
  it("shows Scaler classes on the person's own day and time, with India's time alongside", () => {
    const india = classRows(THIS_WEEK, "Asia/Kolkata");
    expect(india.map((r) => [r.date, r.text, r.detail])).toEqual([
      ["2026-12-07", "09:00 to 11:30 IST", null],
      ["2026-12-09", "09:00 to 11:30 IST", null],
      ["2026-12-11", "09:00 to 11:30 IST", null],
    ]);
    expect(india[0]).toMatchObject({ kicker: "Scaler class", href: null, sameAsIst: true });
    // 09:00 and 11:30 IST are 03:30 and 06:00 UTC, whatever the person's zone.
    for (const zone of ["Asia/Kolkata", "America/New_York"]) {
      expect(classRows(THIS_WEEK, zone).find((r) => r.key === "class-2026-12-09")).toMatchObject({ startMs: Date.parse("2026-12-09T03:30:00Z"), endMs: Date.parse("2026-12-09T06:00:00Z") });
    }
    expect(classRows(THIS_WEEK, "Europe/London").map((r) => [r.date, r.text, r.detail, r.tone])).toEqual([
      ["2026-12-07", "03:30 to 06:00", "09:00 to 11:30 IST", "muted"],
      ["2026-12-09", "03:30 to 06:00", "09:00 to 11:30 IST", "muted"],
      ["2026-12-11", "03:30 to 06:00", "09:00 to 11:30 IST", "muted"],
    ]);
    // Los Angeles: each class starts the evening before; Monday 14 Dec's class is on this week's Sunday,
    // and Monday 7 Dec's on last week's.
    expect(classRows(THIS_WEEK, "America/Los_Angeles").map((r) => [r.date, r.day, r.text])).toEqual([
      ["2026-12-08", 2, "19:30 to 22:00"],
      ["2026-12-10", 4, "19:30 to 22:00"],
      ["2026-12-13", 7, "19:30 to 22:00"],
    ]);
    expect(classRows(THIS_WEEK, "America/Halifax")[0]).toMatchObject({ date: "2026-12-08", text: "23:30 to 02:00 next day", endsNextDay: true });
  });

  it("shows revisions due on their day, overdue ones on today, none in past weeks", () => {
    const topics = [
      { id: "t-overdue", name: "Reranking", nextRevision: "2026-12-07" },
      { id: "t-today", name: "Chunking", nextRevision: TODAY },
      { id: "t-later", name: "Embeddings", nextRevision: "2026-12-11" },
      { id: "t-next", name: "Agents", nextRevision: "2026-12-15" },
      { id: "t-learned", name: "Done topic", nextRevision: null },
    ];
    expect(revisionRows(THIS_WEEK, TODAY, topics).map((r) => [r.name, r.date, r.overdueDays, r.detail, r.tone, r.href])).toEqual([
      ["Reranking", TODAY, 2, "Overdue by 2 days", "danger", "/log/t-overdue"],
      ["Chunking", TODAY, 0, "Due today", "strong", "/log/t-today"],
      ["Embeddings", "2026-12-11", 0, null, null, "/log/t-later"],
    ]);
    expect(revisionRows(NEXT_WEEK, TODAY, topics).map((r) => [r.name, r.date])).toEqual([["Agents", "2026-12-15"]]);
    expect(revisionRows(LAST_WEEK, TODAY, topics)).toEqual([]);
    expect(revisionRows(THIS_WEEK, TODAY, [{ id: "t1", name: "One day", nextRevision: "2026-12-08" }])[0].detail).toBe("Overdue by 1 day");
  });

  it("shows open applications' next steps: overdue ones on today this week, others on their day, past weeks on their day", () => {
    const job = (id: string, values: Partial<DueJob>): DueJob => ({ id, company: "Example Co", role: "Backend engineer", status: "applied", nextStep: "Send the take-home task", nextStepDue: null, ...values });
    const jobs = [
      job("j-old", { nextStepDue: "2026-12-01" }),
      job("j-monday", { nextStepDue: "2026-12-07" }),
      job("j-friday", { nextStepDue: "2026-12-11" }),
      job("j-closed", { nextStepDue: "2026-12-10", status: "rejected" }),
      job("j-nostep", { nextStepDue: "2026-12-10", nextStep: "" }),
      job("j-nodate", {}),
      job("j-next", { nextStepDue: "2026-12-16", status: "interviewing" }),
    ];
    expect(jobRows(THIS_WEEK, TODAY, jobs).map((r) => [r.jobId, r.date, r.overdueDays, r.detail, r.tone, r.extra])).toEqual([
      ["j-old", TODAY, 8, "Overdue by 8 days", "danger", "Example Co · Backend engineer"],
      ["j-monday", TODAY, 2, "Overdue by 2 days", "danger", "Example Co · Backend engineer"],
      ["j-friday", "2026-12-11", 0, "Example Co · Backend engineer", "muted", null],
    ]);
    expect(jobRows(THIS_WEEK, TODAY, jobs)[0]).toMatchObject({ kicker: "Job next step", text: "Send the take-home task", href: "/jobs/j-old" });
    expect(jobRows(NEXT_WEEK, TODAY, jobs).map((r) => [r.jobId, r.date])).toEqual([["j-next", "2026-12-16"]]);
    expect(jobRows(LAST_WEEK, TODAY, jobs).map((r) => [r.jobId, r.date, r.detail])).toEqual([["j-old", "2026-12-01", "Example Co · Backend engineer"]]);
  });

  it("shows each kind only while its section is on, by day, classes first", () => {
    const input = (sections: Partial<SectionChoices>) => ({
      week: THIS_WEEK,
      today: TODAY,
      timeZone: "Asia/Kolkata",
      sections: { ...DEFAULT_SECTIONS, ...sections },
      topics: [{ id: "t1", name: "Chunking", nextRevision: TODAY }],
      jobs: [{ id: "j1", company: "Example Co", role: "Engineer", status: "applied" as const, nextStep: "Call back", nextStepDue: TODAY }],
    });
    expect(automaticRows(input({}))).toEqual([]);
    expect(automaticRows(input({ scaler: true, log: true, jobs: true })).map((r) => `${r.date} ${r.kind}`)).toEqual([
      "2026-12-07 class",
      "2026-12-09 class",
      "2026-12-09 revision",
      "2026-12-09 job",
      "2026-12-11 class",
    ]);
    expect(automaticRows(input({ log: true })).map((r) => r.kind)).toEqual(["revision"]);
    expect(automaticRows(input({ jobs: true })).map((r) => r.kind)).toEqual(["job"]);
  });
});

describe("the picker, the goal line and Home's card (lib/plan.ts)", () => {
  it("suggests In progress items (oldest first), then starred ones (newest first), never done or planned ones", () => {
    const items = ["l1-1", "l1-2", "l1-3", "l1-4", "l1-5", "l1-6"].map((id) => fakeItem(id));
    const progress = new Map([
      ["l1-1", record({ starredAt: "2026-12-01T00:00:00.000Z" })],
      ["l1-2", record({ startedAt: "2026-12-05T00:00:00.000Z" })],
      ["l1-3", record({ startedAt: "2026-12-02T00:00:00.000Z", starredAt: "2026-12-08T00:00:00.000Z" })],
      ["l1-4", record({ starredAt: "2026-12-06T00:00:00.000Z" })],
      ["l1-5", record({ done: true, doneAt: "2026-12-04T10:00:00.000Z", starredAt: "2026-12-07T00:00:00.000Z" })],
      ["l1-6", record({ starredAt: "2026-12-07T00:00:00.000Z" })],
    ]) as ProgressMap;
    const picker = planPicker(items, progress, startedOf(progress), new Set(["l1-6"]), TODAY, (doneAt) => (doneAt ? doneAt.slice(0, 10) : null));
    expect(picker.suggested.map((i) => i.id)).toEqual(["l1-3", "l1-2", "l1-4", "l1-1"]);
    expect(picker.items.map((i) => i.reason)).toEqual([null, null, null, null, "Already done on 4 Dec", "Already planned this week"]);
    expect(picker.items[2]).toMatchObject({ inProgress: true, starred: true, startedAt: "2026-12-02T00:00:00.000Z", place: "Roadmap · Phase 1" });
  });

  it("suggests a task started only through its resources, one with no known start last (M40)", () => {
    const items = ["l1-1", "l1-2", "l1-3"].map((id) => fakeItem(id));
    const progress = new Map([
      ["r1-1-1", record({ done: true })],
      ["r1-2-1", record({ done: true, doneAt: "2026-12-05T00:00:00.000Z" })],
      ["l1-3", record({ startedAt: "2026-12-02T00:00:00.000Z" })],
    ]) as ProgressMap;
    const picker = planPicker(items, progress, startedOf(progress), new Set(), TODAY, () => null);
    expect(picker.suggested.map((i) => [i.id, i.inProgress, i.startedAt])).toEqual([
      ["l1-3", true, "2026-12-02T00:00:00.000Z"],
      ["l1-2", true, "2026-12-05T00:00:00.000Z"],
      ["l1-1", true, null],
    ]);
  });

  it("gives the weekly goal line for the current week only, with Insights' own count", () => {
    const insights = { thisWeek: { weekStart: THIS_WEEK, done: 3, goal: 5 } };
    expect(goalLineFor(THIS_WEEK, insights)).toEqual({ goal: 5, done: 3, met: false, toGo: 2 });
    expect(goalLineFor(NEXT_WEEK, insights)).toBeNull();
    expect(goalLineFor(THIS_WEEK, { thisWeek: { weekStart: THIS_WEEK, done: 3, goal: null } })).toBeNull();
  });

  it("puts all of today's entries on Home in the plan's own order, done or not, with the week's N of M", () => {
    const ctx = ctxOf(["l1-1"], [], [["l1-1", { done: true }]]);
    const at = (n: number) => `2026-12-07T0${n}:00:00.000Z`;
    const rows = [
      row({ id: "c0000000-0000-4000-8000-000000000001", itemId: "l1-1", title: null, day: 3, createdAt: at(1) }),
      row({ id: "c0000000-0000-4000-8000-000000000002", title: "Second", day: 3, createdAt: at(2) }),
      row({ id: "c0000000-0000-4000-8000-000000000003", title: "Third", day: 3, createdAt: at(3), doneAt: at(4) }),
      row({ id: "c0000000-0000-4000-8000-000000000004", title: "Fourth", day: 3, createdAt: at(4) }),
      row({ id: "c0000000-0000-4000-8000-000000000005", title: "Friday", day: 5, createdAt: at(5) }),
      row({ id: "c0000000-0000-4000-8000-000000000006", title: "Moved", day: 3, createdAt: at(6), movedToWeek: NEXT_WEEK }),
      row({ id: "c0000000-0000-4000-8000-000000000007", week: NEXT_WEEK, title: "Next week" }),
    ];
    const card = planTodayCard(TODAY, rows, ctx);
    expect(card.today.map((e) => e.title)).toEqual(["Item l1-1", "Second", "Third", "Fourth"]);
    // A tick never moves or removes a row (design spec 30.9).
    const ticked = planTodayCard(TODAY, [{ ...rows[1], doneAt: at(9) }, ...rows.filter((_, i) => i !== 1)], ctx);
    expect(ticked.today.map((e) => e.id)).toEqual(card.today.map((e) => e.id));
    expect(card).toMatchObject({ week: THIS_WEEK, done: 2, planned: 5, empty: false });
    expect(planTodayCard(TODAY, [rows[5]], ctx)).toMatchObject({ empty: true, planned: 0, today: [] });
  });
});

// =====================================================================================

describe("who may do what", () => {
  async function alexsPlan() {
    const entry = await plan("alex", task("A made-up task", { day: 3 }));
    const old = await seedEntry("alex", { week: LAST_WEEK, title: "Last week's task" });
    return { entry, old };
  }
  const calls = (id: string, updatedAt: string) => ({
    addPlanEntry: () => actions.addPlanEntry(task("Another task")),
    updatePlanEntry: () => actions.updatePlanEntry(id, { note: "Changed" }, updatedAt),
    removePlanEntry: () => actions.removePlanEntry(id),
    togglePlanTask: () => actions.togglePlanTask(id, true),
    moveCarryOver: () => actions.moveCarryOver(THIS_WEEK, "all"),
    answerCarryOver: () => actions.answerCarryOver(THIS_WEEK),
  });
  const NAMES = ["addPlanEntry", "updatePlanEntry", "removePlanEntry", "togglePlanTask", "moveCarryOver", "answerCarryOver"] as const;

  it.each(NAMES)("%s refuses signed-out visitors and waitlisted and suspended users (read-only), writing nothing", async (name) => {
    const { entry } = await alexsPlan();
    const before = await everything();
    vi.mocked(revalidatePath).mockClear();
    for (const who of [null, "w1", "s1"]) {
      as(who);
      expect(await calls(entry.id, entry.updatedAt)[name](), String(who)).toEqual({ ok: false, error: { code: "signed-out", message: "You were signed out, so that wasn't saved." } });
    }
    expect(await everything()).toEqual(before);
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it.each(["updatePlanEntry", "removePlanEntry", "togglePlanTask"] as const)("%s on another person's entry answers not-found, exactly like a missing one, and changes nothing", async (name) => {
    const { entry } = await alexsPlan();
    const before = await everything();
    as("sam");
    const missing = { ok: false, error: { code: "not-found", message: PLAN_MESSAGES.notFound } };
    expect(await calls(entry.id, entry.updatedAt)[name]()).toEqual(missing);
    expect(await calls(UNKNOWN_ID, entry.updatedAt)[name]()).toEqual(missing);
    expect(await calls("not-an-id", entry.updatedAt)[name]()).toEqual(missing);
    expect(await everything()).toEqual(before);
  });

  it("moveCarryOver never moves another person's entries, even by id; answerCarryOver is each person's own", async () => {
    const { old } = await alexsPlan();
    as("sam");
    expect(await actions.moveCarryOver(THIS_WEEK, [old])).toEqual({ ok: true, value: { week: THIS_WEEK, moved: [], skipped: 1, overLimit: 0 } });
    expect(await count("sam")).toBe(0);
    expect((await rowsOf(sql`select "moved_to_week" from "plan_entry" where "id" = ${old}::uuid`))[0]).toEqual({ moved_to_week: null });
    as("alex");
    expect((await getMyPlan(undefined)).view.carryOver).toMatchObject({ count: 1 });
  });

  it("never shows one person another's plan", async () => {
    await alexsPlan();
    as("sam");
    const { view } = await getMyPlan(undefined);
    expect(view.counts).toMatchObject({ planned: 0, entries: 0 });
    expect(view.carryOver).toBeNull();
    expect(JSON.stringify(view)).not.toMatch(/A made-up task|Last week's task/);
    expect(await getMyPlanToday()).toBeNull();
  });

  it("refuses the page reads when signed out (to /login), waitlisted (to /waitlist) or suspended", async () => {
    as(null);
    await expect(getMyPlan(undefined)).rejects.toThrow(/REDIRECT \/login/);
    await expect(getMyPlanToday()).rejects.toThrow(/REDIRECT \/login/);
    await expect(getMyPlanPicker(undefined)).rejects.toThrow(/REDIRECT \/login/);
    as("w1");
    await expect(getMyPlan(undefined)).rejects.toThrow("REDIRECT /waitlist");
    as("s1");
    await expect(getMyPlan(undefined)).rejects.toThrow(/REDIRECT \/login/);
  });

  it("runs only statements scoped to the person on the plan", async () => {
    const statements = recordStatements(db);
    statements.length = 0;
    const { entry } = await alexsPlan();
    as("alex");
    await setSectionVisible("plan", true);
    await actions.addPlanEntry(item("l1-1"));
    expect((await actions.updatePlanEntry(entry.id, { note: "After the class" }, entry.updatedAt)).ok).toBe(true);
    expect((await actions.togglePlanTask(entry.id, true)).ok).toBe(true);
    expect((await actions.moveCarryOver(THIS_WEEK, "all")).ok).toBe(true);
    expect((await actions.answerCarryOver(THIS_WEEK)).ok).toBe(true);
    expect((await actions.removePlanEntry(entry.id)).ok).toBe(true);
    await getMyPlan(undefined);
    await getMyPlanToday();
    await getMyPlanPicker(undefined);
    await buildMyData(db, "alex", false);
    await buildClaudeExport(db, "alex", false);
    await readPlanTickDays("alex", db, new Date(NOW - 86_400_000), "Europe/London");
    const onPlan = statements.filter((s) => /plan_entry|plan_carryover_dismissed/.test(s));
    expect(onPlan.length).toBeGreaterThan(10);
    for (const s of onPlan) expect(checkSqlText(s), s).toEqual([]);
  });

  it("never passes on a database error's text", async () => {
    as("alex");
    const errors: string[] = [];
    vi.spyOn(console, "error").mockImplementation((...args: unknown[]) => void errors.push(args.join(" ")));
    vi.spyOn(db, "transaction").mockRejectedValueOnce(Object.assign(new Error(`insert failed near "A secret-ish task"`), { code: "57014" }));
    expect(await actions.addPlanEntry(task("A secret-ish task"))).toEqual({ ok: false, error: { code: "failed", message: "That didn't work, and nothing was changed. Try again." } });
    expect(errors.join("\n")).toContain("Planning something failed");
    expect(errors.join("\n")).not.toContain("secret-ish");
    expect(await count()).toBe(0);
  });
});

// =====================================================================================

describe("adding", () => {
  it("plans a task and an item, with a day and a note, and refreshes the pages", async () => {
    const t = await plan("alex", task("  Rewatch CMU lecture 3 ", { day: "5", note: "Before Friday" }));
    expect(t).toMatchObject({ kind: "task", title: "Rewatch CMU lecture 3", day: 5, date: "2026-12-11", note: "Before Friday", done: false, available: "yes", source: "app", week: THIS_WEEK });
    const i = await plan("alex", { week: "2026-12-16", itemId: "l1-1" });
    expect(i).toMatchObject({ kind: "item", itemId: "l1-1", title: titleOf("l1-1"), week: NEXT_WEEK, day: null, date: null, available: "yes", item: { href: "/roadmap#item-l1-1" } });
    expect(revalidatePath).toHaveBeenCalledWith("/plan");
    expect(revalidatePath).toHaveBeenCalledWith("/", "layout");
    expect(await count("alex")).toBe(2);
  });

  it("refuses an item the person can't see now: a locked or switched-off section, or an unknown id", async () => {
    as("alex");
    for (const id of [scalerClassId(1, 0), projectTaskId(0, 0), "l99-1", "zz1"]) {
      expect(await actions.addPlanEntry(item(id)), id).toEqual({ ok: false, error: { code: "unavailable", message: "That item isn't available now." } });
    }
    expect((await actions.addPlanEntry(item(paperId(0)))).ok).toBe(true);
    expect(await count("alex")).toBe(1);
  });

  it("refuses an item already done, with when, and one already planned that week", async () => {
    as("alex");
    await toggleDone("l1-1", true);
    const done = await actions.addPlanEntry(item("l1-1"));
    expect(done).toEqual({ ok: false, error: { code: "done", message: `${titleOf("l1-1")} was already done on 9 Dec.`, doneAt: expect.any(String) } });
    expect((await actions.addPlanEntry(item("l1-2"))).ok).toBe(true);
    expect(await actions.addPlanEntry(item("l1-2", { day: 4 }))).toEqual({ ok: false, error: { code: "duplicate", field: "itemId", message: `${titleOf("l1-2")} is already planned this week.` } });
    // Another week may hold it; tasks with the same text are fine.
    expect((await actions.addPlanEntry(item("l1-2", { week: NEXT_WEEK }))).ok).toBe(true);
    expect((await actions.addPlanEntry(task("Same"))).ok).toBe(true);
    expect((await actions.addPlanEntry(task("Same"))).ok).toBe(true);
  });

  it("holds 15 entries a week, moved ones included; another week or person isn't affected", async () => {
    for (let i = 0; i < 14; i++) await plan("alex", task(`Task ${i + 1}`));
    await seedEntry("alex", { week: THIS_WEEK, title: "Moved on", movedTo: NEXT_WEEK });
    as("alex");
    expect(await actions.addPlanEntry(task("One too many"))).toEqual({
      ok: false,
      error: { code: "limit", limit: "planWeek", message: "This week has 15 entries, the most a week can hold. Remove one to plan something else." },
    });
    expect((await getMyPlan(undefined)).view).toMatchObject({ atLimit: true, counts: { planned: 14, moved: 1, entries: 15, max: 15, room: 0 } });
    expect((await actions.addPlanEntry(task("Next week", { week: NEXT_WEEK }))).ok).toBe(true);
    as("sam");
    expect((await actions.addPlanEntry(task("Sam's"))).ok).toBe(true);
  });

  it("checks the limit in the insert's own transaction, under the person's lock: quick adds can't both see 14", async () => {
    for (let i = 0; i < 13; i++) await plan("alex", task(`Task ${i + 1}`));
    as("alex");
    const queries = recordQueries(db);
    queries.length = 0;
    const results = await Promise.all([1, 2, 3, 4].map((n) => actions.addPlanEntry(task(`Quick ${n}`))));
    expect(results.filter((r) => r.ok)).toHaveLength(2);
    expect(results.filter((r) => !r.ok && r.error.code === "limit")).toHaveLength(2);
    expect(await count("alex")).toBe(15);
    // PGlite runs one transaction at a time, so the counts above would hold without the lock: check
    // that each insert ran after the person's own lock, in the same transaction (as on Neon, where
    // transactions do run side by side).
    const inserts = queries.filter((q) => q.text.includes('insert into "plan_entry"'));
    expect(inserts).toHaveLength(4);
    expect(new Set(inserts.map((q) => q.tx)).size).toBe(4);
    for (const insert of inserts) expectUnderPlanLock(queries, insert, "alex");
  });

  it("plans this week and up to 4 ahead; a past week or a later one is refused", async () => {
    as("alex");
    expect(await actions.addPlanEntry(task("Too late", { week: LAST_WEEK }))).toEqual({ ok: false, error: { code: "past", message: "This week has passed, so it can't be planned any more." } });
    expect(await actions.addPlanEntry(task("Too early", { week: "2027-01-11" }))).toEqual({ ok: false, error: { code: "too-far", message: "You can plan up to 4 weeks ahead." } });
    expect((await actions.addPlanEntry(task("Just in", { week: "2027-01-10" }))).ok).toBe(true);
    expect((await rowsOf(sql`select to_char("week_start", 'YYYY-MM-DD') as w from "plan_entry"`))[0]).toEqual({ w: "2027-01-04" });
  });

  it("refuses bad input with the field to fix", async () => {
    as("alex");
    expect(await actions.addPlanEntry(task(""))).toEqual({ ok: false, error: { code: "invalid", field: "text", message: "Write the task first." } });
    expect(await actions.addPlanEntry(task("t".repeat(121)))).toMatchObject({ ok: false, error: { code: "invalid", field: "text" } });
    expect(await actions.addPlanEntry(task("Fine", { day: 8 }))).toMatchObject({ ok: false, error: { code: "invalid", field: "day" } });
    expect(await actions.addPlanEntry(task("Fine", { note: "n".repeat(301) }))).toMatchObject({ ok: false, error: { code: "invalid", field: "note" } });
    expect(await actions.addPlanEntry({ week: "soon", text: "Fine" })).toMatchObject({ ok: false, error: { code: "invalid", field: "week" } });
    expect(await actions.addPlanEntry(null as never)).toMatchObject({ ok: false, error: { code: "invalid" } });
    expect(await count()).toBe(0);
  });
});

describe("editing and removing", () => {
  it("changes the day, the note and a task's text, guarded against stale tabs", async () => {
    const t = await plan("alex", task("First text", { day: 1 }));
    as("alex");
    const saved = await actions.updatePlanEntry(t.id, { day: null, note: "Later", text: "Second text" }, t.updatedAt);
    expect(saved).toMatchObject({ ok: true, value: { changed: true, entry: { day: null, note: "Later", title: "Second text" } } });
    if (!saved.ok) throw new Error("expected a save");
    expect(saved.value.entry.updatedAt).not.toBe(t.updatedAt);
    expect(await actions.updatePlanEntry(t.id, { note: "Stale" }, t.updatedAt)).toEqual({ ok: false, error: { code: "conflict", message: PLAN_MESSAGES.conflict } });
    expect(await actions.updatePlanEntry(t.id, { note: "Later" }, saved.value.entry.updatedAt)).toMatchObject({ ok: true, value: { changed: false } });
    expect(await actions.updatePlanEntry(t.id, { note: "x" }, "yesterday")).toEqual({ ok: false, error: { code: "invalid", message: PLAN_MESSAGES.badLoadedAt } });
  });

  it("a tick isn't an edit: an edit after a tick (same tab or another device) saves; a real edit in between still conflicts", async () => {
    const t = await plan("alex", task("A made-up task", { note: "First note" }));
    as("alex");
    await db.execute(sql`update "user" set "last_active_at" = null where "id" = 'alex'`);
    const ticked = await actions.togglePlanTask(t.id, true);
    expect(ticked).toMatchObject({ ok: true, value: { changed: true, entry: { done: true, updatedAt: t.updatedAt } } });
    // The tick still records activity ("last active").
    expect(await rowsOf(sql`select "last_active_at" is not null as active from "user" where "id" = 'alex'`)).toEqual([{ active: true }]);
    // Edited with the updatedAt from before the tick: saved, and the tick kept.
    const edited = await actions.updatePlanEntry(t.id, { note: "After the tick" }, t.updatedAt);
    expect(edited).toMatchObject({ ok: true, value: { changed: true, entry: { note: "After the tick", done: true } } });
    if (!edited.ok) throw new Error("expected a save");
    // Unticking isn't an edit either.
    expect(await actions.togglePlanTask(t.id, false)).toMatchObject({ ok: true, value: { entry: { done: false, updatedAt: edited.value.entry.updatedAt } } });
    expect(await actions.updatePlanEntry(t.id, { day: 4 }, edited.value.entry.updatedAt)).toMatchObject({ ok: true, value: { changed: true, entry: { day: 4 } } });
    // A real edit since the page loaded still conflicts, tick or not.
    await actions.togglePlanTask(t.id, true);
    expect(await actions.updatePlanEntry(t.id, { note: "Stale tab" }, t.updatedAt)).toEqual({ ok: false, error: { code: "conflict", message: PLAN_MESSAGES.conflict } });
    expect(await rowsOf(sql`select "note", "day", "done_at" is not null as done from "plan_entry" where "id" = ${t.id}::uuid`)).toEqual([{ note: "After the tick", day: 4, done: true }]);
  });

  it("never changes an item's text, and refuses edits and removals in a past week", async () => {
    const i = await plan("alex", item("l1-1"));
    as("alex");
    expect(await actions.updatePlanEntry(i.id, { text: "Renamed" }, i.updatedAt)).toEqual({ ok: false, error: { code: "invalid", field: "text", message: PLAN_MESSAGES.notATask } });
    const old = await seedEntry("alex", { week: LAST_WEEK });
    const [{ updated }] = await rowsOf<{ updated: string }>(sql`select "updated_at"::text as updated from "plan_entry" where "id" = ${old}::uuid`);
    const past = { ok: false, error: { code: "past", message: "This week has passed, so its entries can't be changed any more. You can still tick them." } };
    expect(await actions.updatePlanEntry(old, { note: "x" }, new Date(updated).toISOString())).toEqual(past);
    expect(await actions.removePlanEntry(old)).toEqual(past);
    expect(await count("alex")).toBe(2);
  });

  it("removes an entry for good; removing an item entry never unticks the item", async () => {
    const i = await plan("alex", item("l1-1"));
    as("alex");
    await toggleDone("l1-1", true);
    expect(await actions.removePlanEntry(i.id)).toEqual({ ok: true, value: { removed: true } });
    expect(await count("alex")).toBe(0);
    expect(await rowsOf(sql`select "done" from "progress" where "user_id" = 'alex' and "item_id" = 'l1-1'`)).toEqual([{ done: true }]);
    expect(await actions.removePlanEntry(i.id)).toEqual({ ok: false, error: { code: "not-found", message: PLAN_MESSAGES.notFound } });
  });
});

describe("ticking", () => {
  it("ticks and unticks a task in any week; an item is ticked with its own tick and shows in every week", async () => {
    const t = await plan("alex", task("A made-up task"));
    as("alex");
    expect(await actions.togglePlanTask(t.id, true)).toMatchObject({ ok: true, value: { changed: true, entry: { done: true, doneAt: expect.any(String) } } });
    expect(await actions.togglePlanTask(t.id, true)).toMatchObject({ ok: true, value: { changed: false } });
    expect(await actions.togglePlanTask(t.id, false)).toMatchObject({ ok: true, value: { changed: true, entry: { done: false, doneAt: null } } });
    const old = await seedEntry("alex", { week: LAST_WEEK, title: "Forgotten tick" });
    expect(await actions.togglePlanTask(old, true)).toMatchObject({ ok: true, value: { entry: { done: true } } });
    expect(await actions.togglePlanTask(t.id, "yes" as never)).toMatchObject({ ok: false, error: { code: "invalid", field: "done" } });

    const i = await plan("alex", item("l1-1", { week: NEXT_WEEK }));
    expect(await actions.togglePlanTask(i.id, true)).toEqual({ ok: false, error: { code: "invalid", field: "itemId", message: PLAN_MESSAGES.itemTick } });
    await toggleDone("l1-1", true);
    const next = (await getMyPlan(NEXT_WEEK)).view;
    expect(next.anyDay[0]).toMatchObject({ itemId: "l1-1", done: true, doneAt: expect.any(String) });
    expect(next.counts).toMatchObject({ done: 1, planned: 1 });
  });

  it("refuses a tick on an entry moved to a later week", async () => {
    const moved = await seedEntry("alex", { week: LAST_WEEK, title: "Moved", movedTo: THIS_WEEK });
    as("alex");
    expect(await actions.togglePlanTask(moved, true)).toEqual({ ok: false, error: { code: "invalid", message: "This moved to the week of 7 Dec. Tick it there." } });
  });

  it("counts a ticked task as an active day on Insights while Plan is on, never as a completion", async () => {
    const t = await plan("alex", task("A made-up task"));
    as("alex");
    await actions.togglePlanTask(t.id, true);
    const sams = await plan("sam", task("Sam's task"));
    await actions.togglePlanTask(sams.id, true);
    vi.useRealTimers();
    const days = await readPlanTickDays("alex", db, new Date(NOW - 7 * 86_400_000), "Europe/London");
    expect(days.reduce((sum, d) => sum + d.count, 0)).toBe(1);
    const nowMs = Date.parse(`${days[0].day}T20:00:00Z`);
    const base = { nowMs, progress: [], events: [], content: trackerContent, courses: COURSES, labs: LABS, timeZone: "Europe/London" as const };
    const on = computeInsights({ ...base, settings: { sections: { ...DEFAULT_SECTIONS, plan: true }, scalerUnlocked: false }, planTicks: days });
    const off = computeInsights({ ...base, settings: { sections: DEFAULT_SECTIONS, scalerUnlocked: false }, planTicks: days });
    expect(on.activity.activeDays30).toBe(1);
    expect(off.activity.activeDays30).toBe(0);
    expect(on.thisWeek.done).toBe(0);
    // Unticked, it no longer counts.
    as("alex");
    vi.useFakeTimers({ toFake: ["Date"], now: NOW });
    await actions.togglePlanTask(t.id, false);
    expect(await readPlanTickDays("alex", db, new Date(0), "Europe/London")).toEqual([]);
  });
});

describe("carry-over", () => {
  async function lastWeek() {
    as("alex");
    await toggleDone("l1-2", true);
    const ids = {
      open: await seedEntry("alex", { week: LAST_WEEK, title: "Open task", day: 2, note: "Keep this note", createdAt: "2026-12-01T08:00:00Z" }),
      ticked: await seedEntry("alex", { week: LAST_WEEK, title: "Ticked task", doneAt: "2026-12-01T09:00:00Z" }),
      item: await seedEntry("alex", { week: LAST_WEEK, itemId: "l1-1", day: 5, createdAt: "2026-12-01T09:00:00Z" }),
      doneItem: await seedEntry("alex", { week: LAST_WEEK, itemId: "l1-2" }),
      offItem: await seedEntry("alex", { week: LAST_WEEK, itemId: projectTaskId(0, 0) }),
    };
    return ids;
  }

  it("offers last week's unfinished entries on the current week only", async () => {
    await lastWeek();
    as("alex");
    const { view } = await getMyPlan(undefined);
    expect(view.carryOver).toMatchObject({ fromWeek: LAST_WEEK, count: 2 });
    expect(view.carryOver!.entries.map((e) => e.title)).toEqual(["Open task", titleOf("l1-1")]);
    expect(view.carryOver!.planned).toEqual([]);
    expect((await getMyPlan(NEXT_WEEK)).view.carryOver).toBeNull();
    expect((await getMyPlan(LAST_WEEK)).view.carryOver).toBeNull();
  });

  it("lists an item planned this week meanwhile for the Choose Dialog, disabled: not counted, never moved", async () => {
    const ids = await lastWeek();
    await plan("alex", item("l1-1"));
    as("alex");
    const { view } = await getMyPlan(undefined);
    expect(view.carryOver).toMatchObject({ fromWeek: LAST_WEEK, count: 1 });
    expect(view.carryOver!.entries.map((e) => e.id)).toEqual([ids.open]);
    expect(view.carryOver!.planned.map((e) => [e.id, e.title])).toEqual([[ids.item, titleOf("l1-1")]]);
    expect(await actions.moveCarryOver(THIS_WEEK, [ids.open, ids.item])).toMatchObject({ ok: true, value: { moved: [{ title: "Open task" }], skipped: 1, overLimit: 0 } });
  });

  it("moves them all (day cleared, note kept), marks the old ones moved, and answers the week", async () => {
    const ids = await lastWeek();
    as("alex");
    const moved = await actions.moveCarryOver(THIS_WEEK, "all");
    expect(moved).toMatchObject({ ok: true, value: { week: THIS_WEEK, skipped: 0, overLimit: 0 } });
    if (!moved.ok) throw new Error("expected a move");
    expect(moved.value.moved.map((e) => [e.title, e.day, e.note, e.week])).toEqual([
      ["Open task", null, "Keep this note", THIS_WEEK],
      [titleOf("l1-1"), null, null, THIS_WEEK],
    ]);
    const old = await rowsOf(sql`select "id", to_char("moved_to_week", 'YYYY-MM-DD') as moved from "plan_entry" where "week_start" = ${LAST_WEEK}::date and "moved_to_week" is not null order by "created_at"`);
    expect(old).toEqual([
      { id: ids.open, moved: THIS_WEEK },
      { id: ids.item, moved: THIS_WEEK },
    ]);
    const { view } = await getMyPlan(undefined);
    expect(view.carryOver).toBeNull();
    expect(view.anyDay.map((e) => e.title)).toEqual(["Open task", titleOf("l1-1")]);
    const before = (await getMyPlan(LAST_WEEK)).view;
    expect(before.counts).toMatchObject({ moved: 2, planned: 2, done: 2 });
    expect(await rowsOf(sql`select to_char("plan_carryover_dismissed", 'YYYY-MM-DD') as d from "user_settings" where "user_id" = 'alex'`)).toEqual([{ d: THIS_WEEK }]);
  });

  it("moves only the chosen ones, skips those done since, and answers the week for the rest", async () => {
    const ids = await lastWeek();
    as("alex");
    expect(await actions.moveCarryOver(THIS_WEEK, [ids.item, ids.ticked])).toMatchObject({ ok: true, value: { moved: [{ itemId: "l1-1" }], skipped: 1, overLimit: 0 } });
    expect((await getMyPlan(undefined)).view.carryOver).toBeNull();
  });

  it("fills only this week's room, and moves nothing when the week is full", async () => {
    await lastWeek();
    for (let i = 0; i < 14; i++) await plan("alex", task(`Task ${i + 1}`));
    as("alex");
    expect(await actions.moveCarryOver(THIS_WEEK, "all")).toMatchObject({ ok: true, value: { moved: [{ title: "Open task" }], overLimit: 1 } });
    expect(await count("alex")).toBe(5 + 15);
    await rowsOf(sql`update "user_settings" set "plan_carryover_dismissed" = null where "user_id" = 'alex'`);
    expect(await actions.moveCarryOver(THIS_WEEK, "all")).toEqual({ ok: false, error: { code: "limit", limit: "planWeek", message: PLAN_MESSAGES.limit } });
    expect(await rowsOf(sql`select "plan_carryover_dismissed" from "user_settings" where "user_id" = 'alex'`)).toEqual([{ plan_carryover_dismissed: null }]);
  });

  it("moves for the week the banner showed: past the person's Monday midnight, a press from the old page moves nothing and leaves the new week's banner", async () => {
    await setZone("alex", "Asia/Kolkata");
    await extendSessions();
    // Loaded at 23:30 on Sunday 13 Dec in India: this week (7 Dec) offers last week's entries.
    vi.setSystemTime(Date.parse("2026-12-13T18:00:00Z"));
    await lastWeek();
    const thisWeeks = await seedEntry("alex", { week: THIS_WEEK, title: "Unfinished this week" });
    as("alex");
    const loaded = (await getMyPlan(undefined)).view;
    expect(loaded).toMatchObject({ week: THIS_WEEK, carryOver: { fromWeek: LAST_WEEK, count: 2 } });
    const ids = loaded.carryOver!.entries.map((e) => e.id);
    // 00:01 on Monday 14 Dec in India (still Sunday in London): the page's week has ended.
    vi.setSystemTime(Date.parse("2026-12-13T18:31:00Z"));
    const before = await everything();
    const stale = { ok: false, error: { code: "invalid", field: "week", message: PLAN_MESSAGES.carryWeek } };
    expect(await actions.moveCarryOver(loaded.week, "all")).toEqual(stale);
    expect(await actions.moveCarryOver(loaded.week, ids)).toEqual(stale);
    expect(await actions.moveCarryOver("soon", "all")).toMatchObject({ ok: false, error: { code: "invalid", field: "week" } });
    expect(await everything()).toEqual(before);
    // The new week's own banner is still there, offering the week that just ended.
    const fresh = (await getMyPlan(undefined)).view;
    expect(fresh).toMatchObject({ week: NEXT_WEEK, carryOver: { fromWeek: THIS_WEEK, count: 1 } });
    expect(await actions.moveCarryOver(fresh.week, "all")).toMatchObject({ ok: true, value: { week: NEXT_WEEK, moved: [{ title: "Unfinished this week" }] } });
    expect((await rowsOf(sql`select to_char("moved_to_week", 'YYYY-MM-DD') as m from "plan_entry" where "id" = ${thisWeeks}::uuid`))[0]).toEqual({ m: NEXT_WEEK });
    // In London it is still Sunday: Sam's banner of 7 Dec still moves.
    await seedEntry("sam", { week: LAST_WEEK, title: "Sam's leftover" });
    as("sam");
    expect(await actions.moveCarryOver(THIS_WEEK, "all")).toMatchObject({ ok: true, value: { week: THIS_WEEK, moved: [{ title: "Sam's leftover" }] } });
  });

  it("a move and its answer are one transaction under the person's lock: if the answer fails, nothing moves", async () => {
    await lastWeek();
    as("alex");
    const errors: string[] = [];
    vi.spyOn(console, "error").mockImplementation((...args: unknown[]) => void errors.push(args.join(" ")));
    const before = await everything();
    await failAnswers();
    try {
      const failed = { ok: false, error: { code: "failed", message: "That didn't work, and nothing was changed. Try again." } };
      expect(await actions.moveCarryOver(THIS_WEEK, "all")).toEqual(failed);
      expect(await everything()).toEqual(before);
      // The owner: their settings row (every section on) is part of the same transaction too.
      await seedEntry("owner", { week: LAST_WEEK, title: "The owner's leftover" });
      const owners = await everything();
      as("owner");
      expect(await actions.moveCarryOver(THIS_WEEK, "all")).toEqual(failed);
      expect(await actions.answerCarryOver(THIS_WEEK)).toEqual(failed);
      expect(await everything()).toEqual(owners);
      expect(await rowsOf(sql`select 1 from "user_settings" where "user_id" = 'owner'`)).toEqual([]);
    } finally {
      await allowAnswers();
    }
    expect(errors.join("\n")).toContain("Moving last week's entries failed");
    expect(errors.join("\n")).not.toContain("made-up failure");
    // With the answer working again, the same press moves them and answers the week, in one locked transaction.
    as("alex");
    const queries = recordQueries(db);
    queries.length = 0;
    expect(await actions.moveCarryOver(THIS_WEEK, "all")).toMatchObject({ ok: true, value: { moved: [{ title: "Open task" }, { itemId: "l1-1" }] } });
    const move = queries.filter((q) => q.text.includes('update "plan_entry" set "moved_to_week"'));
    const answer = queries.filter((q) => q.text.includes('do update set "plan_carryover_dismissed" = excluded'));
    expect(move).toHaveLength(1);
    expect(answer).toHaveLength(1);
    expect(answer[0].tx).toBe(move[0].tx);
    expectUnderPlanLock(queries, move[0], "alex");
    expectUnderPlanLock(queries, answer[0], "alex");
    // The owner's settings row is made in the answer's transaction, before it.
    as("owner");
    queries.length = 0;
    expect((await actions.moveCarryOver(THIS_WEEK, "all")).ok).toBe(true);
    const ownerTx = queries.find((q) => q.text.includes('update "plan_entry" set "moved_to_week"'))!.tx;
    const inTx = queries.filter((q) => q.tx === ownerTx).map((q) => q.text);
    const ownerRow = inTx.findIndex((t) => t.includes('insert into "user_settings"') && t.includes('"show_plan"'));
    const ownerAnswer = inTx.findIndex((t) => t.includes('do update set "plan_carryover_dismissed" = excluded'));
    expect(ownerRow).toBeGreaterThan(0);
    expect(ownerAnswer).toBeGreaterThan(ownerRow);
    expect((await getMySettings()).sections).toEqual(OWNER_SECTIONS);
  });

  it("Not now hides the banner for this week only; a stale tab's week is refused", async () => {
    await lastWeek();
    as("alex");
    expect(await actions.answerCarryOver(LAST_WEEK)).toEqual({ ok: false, error: { code: "invalid", field: "week", message: PLAN_MESSAGES.carryWeek } });
    expect(await actions.answerCarryOver(THIS_WEEK)).toEqual({ ok: true, value: { week: THIS_WEEK } });
    expect((await getMyPlan(undefined)).view.carryOver).toBeNull();
    expect(await count("alex")).toBe(5);
    // Next Monday, last week's leftovers are offered again.
    await extendSessions();
    vi.setSystemTime(Date.parse("2026-12-14T09:00:00Z"));
    await seedEntry("alex", { week: THIS_WEEK, title: "Unfinished this week" });
    expect((await getMyPlan(undefined)).view.carryOver).toMatchObject({ fromWeek: THIS_WEEK, count: 1 });
  });

  it("answering creates the owner's settings with every section on", async () => {
    as("owner");
    expect(await actions.answerCarryOver(THIS_WEEK)).toMatchObject({ ok: true });
    expect((await getMySettings()).sections).toEqual(OWNER_SECTIONS);
  });
});

describe("time zones", () => {
  it("passes a week at the person's own midnight", async () => {
    await setZone("alex", "Asia/Kolkata");
    await extendSessions();
    vi.setSystemTime(Date.parse("2026-12-13T18:00:00Z")); // 23:30 on Sunday in India
    as("alex");
    expect((await actions.addPlanEntry(task("Sunday night"))).ok).toBe(true);
    vi.setSystemTime(Date.parse("2026-12-13T18:31:00Z")); // 00:01 on Monday in India, still Sunday in London
    expect(await actions.addPlanEntry(task("Too late"))).toMatchObject({ ok: false, error: { code: "past" } });
    as("sam");
    expect((await actions.addPlanEntry(task("Still Sunday in London"))).ok).toBe(true);
  });

  it("shows the week of the person's own today", async () => {
    await setZone("alex", "Pacific/Kiritimati"); // UTC+14
    await extendSessions();
    as("alex");
    vi.setSystemTime(Date.parse("2026-12-13T11:00:00Z")); // Monday 14 Dec 01:00 there
    expect((await getMyPlan(undefined)).view).toMatchObject({ week: NEXT_WEEK, today: "2026-12-14", kicker: "This week", tense: "current" });
  });
});

describe("the page reads", () => {
  it("builds the week: days, Any day, the rows the app fills in by section, and the goal line on the current week only", async () => {
    as("alex");
    await plan("alex", task("Wednesday task", { day: 3 }));
    await plan("alex", task("Whenever"));
    const topic = await createTopic({ name: "Made-up topic", firstLearned: "2026-12-01" });
    if (!topic.ok) throw new Error("expected a topic");
    const job = await createJob({ company: "Example Co", role: "Engineer", nextStep: "Send the take-home", nextStepDue: "2026-12-08" });
    if (!job.ok) throw new Error("expected a job");
    const first = await getMyPlan(undefined);
    expect(first.canonical).toBe(true);
    let view = first.view;
    expect(view).toMatchObject({ week: THIS_WEEK, label: "7 to 13 Dec", kicker: "This week", tense: "current", canPlan: true, prevWeek: LAST_WEEK, nextWeek: NEXT_WEEK, weeklyGoal: null });
    expect(view.days).toHaveLength(7);
    expect(view.days[2]).toMatchObject({ date: TODAY, heading: "Wednesday 9 Dec", isToday: true, counts: { done: 0, planned: 1 } });
    expect(view.days[2].entries.map((e) => e.title)).toEqual(["Wednesday task"]);
    expect(view.anyDay.map((e) => e.title)).toEqual(["Whenever"]);
    // Log, Jobs and Scaler are off for a new user: nothing filled in.
    expect(view.days.flatMap((d) => d.auto)).toEqual([]);
    await setSectionVisible("log", true);
    await setSectionVisible("jobs", true);
    ({ view } = await getMyPlan(undefined));
    expect(view.days[2].auto.map((a) => [a.kind, a.text, a.detail])).toEqual([
      ["revision", "Made-up topic", "Overdue by 5 days"],
      ["job", "Send the take-home", "Overdue by 1 day"],
    ]);
    expect(view.days[2].auto[0].href).toBe(`/log/${topic.value.topic.id}`);
    // The owner's Scaler is unlocked: the classes show.
    as("owner");
    expect((await getMyPlan(undefined)).view.days.flatMap((d) => d.auto).filter((a) => a.kind === "class")).toHaveLength(3);
    // The goal line, from Insights, on the current week only.
    as("alex");
    await db.execute(sql`update "user_settings" set "weekly_goal" = 4 where "user_id" = 'alex'`);
    await toggleDone("l1-1", true);
    expect((await getMyPlan(undefined)).view.weeklyGoal).toEqual({ goal: 4, done: 1, met: false, toGo: 3 });
    expect((await getMyPlan(NEXT_WEEK)).view.weeklyGoal).toBeNull();
    expect((await getMyPlan(LAST_WEEK)).view).toMatchObject({ weeklyGoal: null, tense: "past", canPlan: false, kicker: "Last week" });
    expect((await getMyPlan("2027-01-04")).view).toMatchObject({ nextWeek: null, canPlan: true });
    expect((await getMyPlan("2026-12-10")).canonical).toBe(false);
  });

  it("suggests items for the week: In progress, then starred, at most five, never done or planned", async () => {
    as("alex");
    await toggleStarted("l1-1", true);
    await toggleStar("l1-2", true);
    await toggleStar("l1-3", true);
    await toggleDone("l1-3", true);
    await plan("alex", item("l1-1", { week: NEXT_WEEK }));
    expect((await getMyPlan(undefined)).view.suggestions.map((s) => s.id)).toEqual(["l1-1", "l1-2"]);
    expect((await getMyPlan(NEXT_WEEK)).view.suggestions.map((s) => s.id)).toEqual(["l1-2"]);
    const picker = await getMyPlanPicker(NEXT_WEEK);
    expect(picker.week).toBe(NEXT_WEEK);
    expect(picker.items.find((i) => i.id === "l1-1")).toMatchObject({ planned: true, reason: "Already planned this week" });
    expect(picker.items.find((i) => i.id === "l1-3")).toMatchObject({ done: true, reason: "Already done on 9 Dec" });
    expect(picker.items.some((i) => i.id.startsWith("s"))).toBe(false);
  });

  it("gives Home's card only while the section is on", async () => {
    as("alex");
    await plan("alex", task("Today's task", { day: 3 }));
    expect(await getMyPlanToday()).toBeNull();
    await setSectionVisible("plan", true);
    expect(await getMyPlanToday()).toMatchObject({ planned: 1, done: 0, empty: false, today: [{ title: "Today's task" }] });
  });
});

describe("the Plan section", () => {
  it("is off for new users and on for the owner, and switches like the other sections", async () => {
    as("alex");
    expect(DEFAULT_SECTIONS.plan).toBe(false);
    expect(OWNER_SECTIONS.plan).toBe(true);
    expect((await getMySettings()).sections).toEqual(DEFAULT_SECTIONS);
    expect(await setSectionVisible("plan", true)).toEqual({ ok: true, value: { ...DEFAULT_SECTIONS, plan: true } });
    expect(await setSectionVisible("plan", false)).toEqual({ ok: true, value: DEFAULT_SECTIONS });
    as("owner");
    expect(await setSectionVisible("plan", false)).toEqual({ ok: true, value: { ...OWNER_SECTIONS, plan: false } });
    as(null);
    expect(await setSectionVisible("plan", true)).toMatchObject({ ok: false, error: { code: "signed-out" } });
  });

  it("hidden, the plan stays saved and the actions and page still work", async () => {
    const t = await plan("alex", task("A made-up task"));
    as("alex");
    expect((await getMySettings()).sections.plan).toBe(false);
    expect((await getMyPlan(undefined)).view.counts.planned).toBe(1);
    expect((await actions.togglePlanTask(t.id, true)).ok).toBe(true);
  });
});

// =====================================================================================

describe("exports and deletion", () => {
  async function alexsPlans() {
    as("alex");
    await toggleDone("l1-2", true);
    await plan("alex", task("This week's task", { day: 2, note: "A made-up note" }));
    await plan("alex", item("l1-1", { week: NEXT_WEEK }));
    await seedEntry("alex", { week: "2026-11-09", itemId: "l1-2", movedTo: "2026-11-16" });
    await seedEntry("alex", { week: "2026-11-02", title: "Five weeks ago" });
    await seedEntry("alex", { week: LAST_WEEK, itemId: scalerClassId(1, 0) });
    await plan("sam", task("Sam's task"));
  }

  it("Download my data includes every entry of the person's own, every field, no ids, whether or not the section is on", async () => {
    await alexsPlans();
    const mine = await buildMyData(db, "alex", false);
    expect(mine.settings).toMatchObject({ sections: { plan: false }, planCarryoverDismissed: null });
    expect(mine.weeklyPlan.map((e) => [e.week, e.kind, e.itemId, e.task, e.day, e.movedToWeek])).toEqual([
      ["2026-11-02", "task", null, "Five weeks ago", null, null],
      ["2026-11-09", "item", "l1-2", null, null, "2026-11-16"],
      // Scaler is locked for Alex, so its item is left out, as its progress is.
      [THIS_WEEK, "task", null, "This week's task", 2, null],
      [NEXT_WEEK, "item", "l1-1", null, null, null],
    ]);
    expect(Object.keys(mine.weeklyPlan[0]).sort()).toEqual(["createdAt", "day", "doneAt", "itemId", "kind", "movedToWeek", "note", "source", "task", "updatedAt", "week"]);
    expect(mine.weeklyPlan[2].note).toBe("A made-up note");
    expect(JSON.stringify(mine.weeklyPlan)).not.toMatch(/Sam's|[0-9a-f]{8}-[0-9a-f]{4}-/);
  });

  it("the Claude export includes the current week and 4 either side only while the section is on, field by field", async () => {
    await alexsPlans();
    expect((await buildClaudeExport(db, "alex", false, new Date(NOW))).weeklyPlan).toBeNull();
    as("alex");
    await setSectionVisible("plan", true);
    const claude = await buildClaudeExport(db, "alex", false, new Date(NOW));
    expect(claude.weeklyPlan).toEqual({
      currentWeek: THIS_WEEK,
      fromWeek: "2026-11-09",
      toWeek: "2027-01-04",
      entries: [
        { week: "2026-11-09", day: null, kind: "item", itemId: "l1-2", task: null, note: null, done: true, movedToWeek: "2026-11-16", source: "app" },
        { week: THIS_WEEK, day: 2, kind: "task", itemId: null, task: "This week's task", note: "A made-up note", done: false, movedToWeek: null, source: "app" },
        { week: NEXT_WEEK, day: null, kind: "item", itemId: "l1-1", task: null, note: null, done: false, movedToWeek: null, source: "app" },
      ],
    });
    expect(JSON.stringify(claude)).not.toMatch(/Sam's|Five weeks ago/);
    // The owner's export has the section on by default.
    expect((await buildClaudeExport(db, "owner", true, new Date(NOW))).weeklyPlan).toEqual({ currentWeek: THIS_WEEK, fromWeek: "2026-11-09", toWeek: "2027-01-04", entries: [] });
  });

  it("leaves entries of admin-added items out of the Claude export once they are hidden or unpublished, as progress is; Download my data keeps them", async () => {
    await rowsOf(sql`
      insert into "content_item" ("id", "kind", "title", "url", "status", "published_at") values
        ('xb1', 'book', 'A made-up book', 'https://example.com/book', 'published', '2026-12-01T00:00:00Z'),
        ('xb2', 'book', 'Another made-up book', 'https://example.com/book-2', 'published', '2026-12-01T00:00:00Z'),
        ('xb3', 'book', 'A draft book', 'https://example.com/book-3', 'draft', null)`);
    for (const [n, id] of ["xb1", "xb2", "xb3"].entries()) {
      await rowsOf(sql`insert into "progress" ("user_id", "item_id", "done", "done_at", "updated_at") values ('alex', ${id}, true, now(), now())`);
      await seedEntry("alex", { week: LAST_WEEK, itemId: id, createdAt: `2026-12-0${n + 1}T09:00:00Z` });
    }
    as("alex");
    await setSectionVisible("plan", true);
    const exported = async () => (await buildClaudeExport(db, "alex", false, new Date(NOW))).weeklyPlan!.entries.map((e) => [e.itemId, e.done]);
    expect(await exported()).toEqual([
      ["xb1", true],
      ["xb2", true],
    ]);
    await rowsOf(sql`update "content_item" set "status" = 'hidden' where "id" = 'xb2'`);
    expect(await exported()).toEqual([["xb1", true]]);
    const claude = await buildClaudeExport(db, "alex", false, new Date(NOW));
    expect(claude.progress.map((p) => p.itemId)).toEqual(["xb1"]);
    expect(JSON.stringify(claude)).not.toMatch(/xb2|xb3/);
    // Download my data is the person's own copy: it keeps them, as it keeps their progress on them.
    const mine = await buildMyData(db, "alex", false);
    expect(mine.weeklyPlan.map((e) => e.itemId)).toEqual(["xb1", "xb2", "xb3"]);
    expect(mine.progress.map((p) => p.itemId)).toEqual(["xb1", "xb2", "xb3"]);
  });

  it("deleting the account deletes the person's entries; others' stay", async () => {
    await alexsPlans();
    expect(await count("alex")).toBe(5);
    expect(await deleteUserAccount(db, "alex", null)).toBe(true);
    expect(await count("alex")).toBe(0);
    expect(await count("sam")).toBe(1);
  });
});
