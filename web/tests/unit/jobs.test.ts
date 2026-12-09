// Job applications (M8a): lib/jobs.ts (pure rules), lib/jobs-db.ts (a person's own rows),
// lib/my-jobs.ts (the page reads), app/actions/jobs.ts, the Jobs section switch, Download my data,
// the Claude export and account deletion.
// First the refusals: signed out, waitlisted, suspended, another person's application. Then adding
// (the 300 limit, also with adds at the same moment under the per-user lock), editing (the
// stale-tab guard), the stage and its history ("Applied on" in the person's own time zone),
// deleting, and the list's order and counts (this week in a non-IST zone).
// Made-up people, companies and example.com links only.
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
  redirect: (url: string, type?: string) => {
    throw new Error(`REDIRECT ${url}${type ? ` (${type})` : ""}`);
  },
}));

import { sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import * as actions from "@/app/actions/jobs";
import { setSectionVisible } from "@/app/actions/settings";
import type { Db } from "@/db/client";
import { DEFAULT_SECTIONS, OWNER_SECTIONS, type UserStatus } from "@/lib/access-types";
import { dateIn } from "@/lib/dates";
import {
  APPLIED_ON_STAGES,
  JOB_CLOSED_STAGES,
  JOB_LIMITS,
  JOB_MESSAGES,
  JOB_OPEN_STAGES,
  JOB_SOURCE_LABELS,
  JOB_SOURCES,
  JOB_STAGE_LABELS,
  JOB_STAGES,
  JOBS_MAX,
  type JobApplication,
  type JobInput,
  type JobListItem,
  cleanNotes,
  dueState,
  isJobDate,
  isJobId,
  jobsOverview,
  validateJob,
} from "@/lib/jobs";
import { readJob, readJobList } from "@/lib/jobs-db";
import { buildJobsOverview, getMyJob, getMyJobs, getMyOpenJobCount } from "@/lib/my-jobs";
import { buildClaudeExport, buildMyData, deleteUserAccount, getMySettings } from "@/lib/settings";
import { checkSqlText } from "./support/query-guard";
import { OWNER_ID, emptyDb, recordStatements, seedUser, setTestEnv } from "./support/db";

setTestEnv();

let db: Db;
const cookies = new Map<string, string>();
const as = (userId: string | null) => {
  request.headers = new Headers(userId ? { cookie: cookies.get(userId)! } : {});
};
let gh = 0;
async function add(userId: string, status: UserStatus = "active") {
  gh += 1;
  const githubId = userId === "owner" ? OWNER_ID : `95000000${String(gh).padStart(4, "0")}`;
  cookies.set(userId, (await seedUser(db, { userId, githubId, email: `${userId}@example.com`, githubLogin: `${userId}-gh`, status })).cookie);
}

const BASIC: JobInput = { company: "Example Corp", role: "Made-up Engineer", url: "https://example.com/jobs/1?utm_source=feed&team=ai" };
const FULL: JobInput = {
  company: "Example Corp",
  role: "Made-up Engineer",
  url: "https://example.com/jobs/1",
  source: "referral",
  status: "screening",
  appliedOn: "2026-12-01",
  contact: "A. Example",
  nextStep: "Send the take-home",
  nextStepDue: "2026-12-11",
  notes: "Made-up notes.\nSecond line.",
};
const n = (i: number): JobInput => ({ company: `Made-up Co ${i}`, role: "Engineer" });

const UNKNOWN_ID = "00000000-0000-4000-8000-000000000000";
const count = async (table: "job_application" | "job_application_event", userId?: string) => {
  const rows = (await db.execute(
    userId ? sql`select count(*)::int as n from ${sql.raw(`"${table}"`)} where "user_id" = ${userId}` : sql`select count(*)::int as n from ${sql.raw(`"${table}"`)}`,
  )) as unknown as { rows: { n: number }[] };
  return rows.rows[0].n;
};
const everything = async () => ({
  jobs: ((await db.execute(sql`select * from "job_application" order by "id"`)) as unknown as { rows: unknown[] }).rows,
  events: ((await db.execute(sql`select * from "job_application_event" order by "id"`)) as unknown as { rows: unknown[] }).rows,
});

async function create(userId: string, input: JobInput = BASIC): Promise<JobApplication> {
  as(userId);
  const result = await actions.createJob(input);
  if (!result.ok) throw new Error(`create failed: ${result.error.code} ${result.error.message}`);
  return result.value.job;
}

/** Sets a person's time zone directly (the settings action is tested in settings.test.ts). */
const setZone = (userId: string, zone: string) =>
  db.execute(sql`insert into "user_settings" ("user_id", "time_zone") values (${userId}, ${zone}) on conflict ("user_id") do update set "time_zone" = excluded."time_zone"`);

beforeEach(async () => {
  process.env.SIGNUP_MODE = "capped";
  db = await emptyDb();
  cookies.clear();
  await add("owner");
  await add("alex");
  await add("sam");
  await add("w1", "waitlisted");
  await add("s1", "suspended");
  as(null);
  vi.mocked(revalidatePath).mockClear();
});
afterEach(() => vi.restoreAllMocks());

// =====================================================================================

describe("the pure rules (lib/jobs.ts)", () => {
  it("has the nine stages in order, open then closed, the six sources, and a label for each", () => {
    expect(JOB_STAGES).toEqual(["interested", "applied", "screening", "interviewing", "offer", "accepted", "rejected", "withdrawn", "no_reply"]);
    expect([...JOB_OPEN_STAGES, ...JOB_CLOSED_STAGES]).toEqual([...JOB_STAGES]);
    expect(Object.keys(JOB_STAGE_LABELS)).toEqual([...JOB_STAGES]);
    expect(JOB_STAGE_LABELS.no_reply).toBe("No reply");
    expect(JOB_SOURCES).toEqual(["company_site", "job_board", "linkedin", "referral", "recruiter", "other"]);
    expect(Object.values(JOB_SOURCE_LABELS)).toEqual(["Company site", "Job board", "LinkedIn", "Referral", "Recruiter", "Other"]);
    expect(JOB_LIMITS).toEqual({ company: 120, role: 120, url: 2000, contact: 200, nextStep: 200, notes: 4000 });
    expect(JOBS_MAX).toBe(300);
    expect([...APPLIED_ON_STAGES].sort()).toEqual(["accepted", "applied", "interviewing", "no_reply", "offer", "rejected", "screening"]);
  });

  it("accepts and tidies the short form: one-line text, the link cleaned, the rest empty, Interested", () => {
    expect(validateJob({ ...BASIC, company: "  Example \n Corp‮ ", role: "Made-up\tEngineer" })).toEqual({
      ok: true,
      job: {
        company: "Example Corp",
        role: "Made-up Engineer",
        url: "https://example.com/jobs/1?team=ai",
        source: null,
        status: "interested",
        appliedOn: null,
        contact: "",
        nextStep: "",
        nextStepDue: null,
        notes: "",
      },
      removedParams: ["utm_source"],
    });
    expect(validateJob({ company: "A", role: "B", url: "", source: "", appliedOn: "", nextStepDue: "", contact: null, nextStep: null, notes: null })).toMatchObject({
      ok: true,
      job: { url: "", source: null, appliedOn: null, nextStepDue: null, contact: "", nextStep: "", notes: "" },
    });
  });

  it("accepts every field, keeping the notes' line breaks", () => {
    expect(validateJob({ ...FULL, notes: "\r\n Line one\r\nLine\u0007 two⁦ \n" })).toEqual({
      ok: true,
      job: { ...FULL, notes: "Line one\nLine two" },
      removedParams: [],
    });
  });

  it("accepts the limits exactly", () => {
    const max = {
      company: "c".repeat(120),
      role: "r".repeat(120),
      url: `https://example.com/${"a".repeat(1980)}`,
      contact: "p".repeat(200),
      nextStep: "s".repeat(200),
      nextStepDue: "2100-12-31",
      appliedOn: "2000-01-01",
      notes: "n".repeat(4000),
    };
    expect(validateJob(max)).toMatchObject({ ok: true, job: max });
  });

  it.each([
    [null, "company", JOB_MESSAGES.company],
    [[], "company", JOB_MESSAGES.company],
    [{ ...BASIC, company: "  " }, "company", "Add the company."],
    [{ ...BASIC, company: undefined }, "company", "Add the company."],
    [{ ...BASIC, company: 7 }, "company", "That can't be saved."],
    [{ ...BASIC, company: "c".repeat(121) }, "company", "Company names can be up to 120 characters. This has 121."],
    [{ ...BASIC, role: "\n" }, "role", "Add the role."],
    [{ ...BASIC, role: "r".repeat(1300) }, "role", "Roles can be up to 120 characters. This has 1,300."],
    [{ ...BASIC, url: "http://example.com/x" }, "url", "Use a link that starts with https://"],
    [{ ...BASIC, url: "javascript:alert(1)" }, "url", "Use a link that starts with https://"],
    [{ ...BASIC, url: "https://user:pw@example.com/x" }, "url", "Links can't include a user name or password."],
    [{ ...BASIC, url: `https://example.com/${"a".repeat(2000)}` }, "url", "Links can be up to 2,000 characters."],
    [{ ...BASIC, url: 5 }, "url", "That can't be saved."],
    [{ ...BASIC, source: "newspaper" }, "source", "Choose where you found it, or leave it empty."],
    [{ ...BASIC, status: "ghosted" }, "status", "Choose a stage."],
    [{ ...BASIC, status: null }, "status", "Choose a stage."],
    [{ ...BASIC, appliedOn: "2026-02-30" }, "appliedOn", "Use a real date between 2000 and 2100."],
    [{ ...BASIC, appliedOn: "9 Dec 2026" }, "appliedOn", "Use a real date between 2000 and 2100."],
    [{ ...BASIC, appliedOn: "1999-12-31" }, "appliedOn", "Use a real date between 2000 and 2100."],
    [{ ...BASIC, contact: "p".repeat(201) }, "contact", "The contact can be up to 200 characters. This has 201."],
    [{ ...BASIC, contact: ["x"] }, "contact", "That can't be saved."],
    [{ ...BASIC, nextStep: "s".repeat(201) }, "nextStep", "The next step can be up to 200 characters. This has 201."],
    [{ ...BASIC, nextStep: "Call", nextStepDue: "2101-01-01" }, "nextStepDue", "Use a real date between 2000 and 2100."],
    [{ ...BASIC, nextStepDue: "2026-12-11" }, "nextStepDue", "Add the next step, or clear its due date."],
    [{ ...BASIC, nextStep: "  ", nextStepDue: "2026-12-11" }, "nextStepDue", "Add the next step, or clear its due date."],
    [{ ...BASIC, notes: "n".repeat(4001) }, "notes", "Notes can be up to 4,000 characters. This has 4,001."],
    [{ ...BASIC, notes: { text: "x" } }, "notes", "That can't be saved."],
  ])("refuses %j on %s", (input, field, message) => {
    expect(validateJob(input)).toEqual({ ok: false, field, message });
  });

  it("knows real dates, ids and notes", () => {
    expect(isJobDate("2028-02-29")).toBe(true);
    expect(isJobDate("2027-02-29")).toBe(false);
    expect(isJobDate("2026-12-9")).toBe(false);
    expect(isJobDate(20261209)).toBe(false);
    expect(isJobId(UNKNOWN_ID)).toBe(true);
    expect(isJobId("l1-1")).toBe(false);
    expect(isJobId(undefined)).toBe(false);
    expect(cleanNotes("a\rb\u0000c\td")).toBe("a\nbc\td");
  });

  const item = (id: string, status: JobListItem["status"], nextStepDue: string | null, updatedAt: string, nextStep = nextStepDue ? "Do it" : ""): JobListItem => ({
    id,
    company: `Co ${id}`,
    role: "Engineer",
    url: "",
    source: null,
    status,
    appliedOn: null,
    nextStep,
    nextStepDue,
    createdAt: "2026-12-01T00:00:00.000Z",
    updatedAt,
  });

  it("orders open applications by next step due (no date last), then closed ones newest first, and counts them", () => {
    const items = [
      item("a", "interested", null, "2026-12-08T10:00:00.000Z"),
      item("b", "applied", "2026-12-15", "2026-12-01T10:00:00.000Z"),
      item("c", "rejected", "2026-12-09", "2026-12-02T10:00:00.000Z"),
      item("d", "offer", "2026-12-07", "2026-12-03T10:00:00.000Z"),
      item("e", "screening", null, "2026-12-09T10:00:00.000Z"),
      item("f", "withdrawn", null, "2026-12-05T10:00:00.000Z"),
      item("g", "applied", "2026-12-10", "2026-12-04T10:00:00.000Z"),
      item("h", "interviewing", "2026-12-13", "2026-12-04T10:00:00.000Z"),
    ];
    // Wednesday 9 December 2026: the week is Monday 7 to Sunday 13.
    const o = jobsOverview(items, "2026-12-09");
    expect(o.week).toEqual({ start: "2026-12-07", end: "2026-12-13" });
    expect(o.open.map((j) => j.id)).toEqual(["d", "g", "h", "b", "e", "a"]);
    expect(o.closed.map((j) => j.id)).toEqual(["f", "c"]);
    expect(o.counts).toEqual({ interested: 1, applied: 2, screening: 1, interviewing: 1, offer: 1 });
    // d (7th, overdue), g (10th) and h (13th) this week; the closed c doesn't count.
    expect(o.dueThisWeek).toBe(3);
    expect(o.overdue).toBe(1);
    expect(o).toMatchObject({ today: "2026-12-09", total: 8, max: 300 });
    expect(jobsOverview([], "2026-12-13")).toMatchObject({ open: [], closed: [], dueThisWeek: 0, overdue: 0, total: 0, week: { start: "2026-12-07", end: "2026-12-13" } });
  });

  it("says where a due date stands", () => {
    expect(dueState("2026-12-09", "2026-12-07")).toEqual({ state: "overdue", days: -2 });
    expect(dueState("2026-12-09", "2026-12-09")).toEqual({ state: "today", days: 0 });
    expect(dueState("2026-12-31", "2027-01-01")).toEqual({ state: "upcoming", days: 1 });
  });
});

// =====================================================================================

describe("who may do what", () => {
  const calls = (id: string, updatedAt: string) => ({
    createJob: () => actions.createJob(n(9)),
    updateJob: () => actions.updateJob(id, { ...BASIC, company: "Changed" }, updatedAt),
    setJobStage: () => actions.setJobStage(id, "offer"),
    deleteJob: () => actions.deleteJob(id),
  });

  it.each(["createJob", "updateJob", "setJobStage", "deleteJob"] as const)(
    "%s refuses signed-out visitors and waitlisted and suspended users (read-only), writing nothing",
    async (name) => {
      const mine = await create("alex");
      const before = await everything();
      vi.mocked(revalidatePath).mockClear();
      for (const who of [null, "w1", "s1"]) {
        as(who);
        expect(await calls(mine.id, mine.updatedAt)[name](), String(who)).toEqual({ ok: false, error: { code: "signed-out", message: "You were signed out, so that wasn't saved." } });
      }
      expect(await everything()).toEqual(before);
      expect(revalidatePath).not.toHaveBeenCalled();
    },
  );

  it("refuses the page reads when signed out (to /login), waitlisted (to /waitlist) or suspended", async () => {
    const mine = await create("alex");
    as(null);
    await expect(getMyJobs()).rejects.toThrow(/REDIRECT \/login/);
    await expect(getMyJob(mine.id)).rejects.toThrow(/REDIRECT \/login/);
    as("w1");
    await expect(getMyJobs()).rejects.toThrow("REDIRECT /waitlist");
    await expect(getMyJob(mine.id)).rejects.toThrow("REDIRECT /waitlist");
    as("s1");
    await expect(getMyJobs()).rejects.toThrow(/REDIRECT \/login/);
  });

  it.each(["updateJob", "setJobStage", "deleteJob"] as const)("%s on another person's application answers not-found, exactly like a missing one, and changes nothing", async (name) => {
    const alexs = await create("alex", FULL);
    const before = await everything();
    as("sam");
    const missing = { ok: false, error: { code: "not-found", message: JOB_MESSAGES.notFound } };
    expect(await calls(alexs.id, alexs.updatedAt)[name]()).toEqual(missing);
    expect(await calls(UNKNOWN_ID, alexs.updatedAt)[name]()).toEqual(missing);
    expect(await calls("not-an-id", alexs.updatedAt)[name]()).toEqual(missing);
    expect(await everything()).toEqual(before);
  });

  it("never shows one person another's applications", async () => {
    const alexs = await create("alex", FULL);
    const sams = await create("sam", n(1));
    as("sam");
    expect(await getMyJob(alexs.id)).toBeNull();
    expect(await getMyJob("not-an-id")).toBeNull();
    expect((await getMyJob(sams.id))?.company).toBe("Made-up Co 1");
    const list = await getMyJobs();
    expect(list.total).toBe(1);
    expect(JSON.stringify(list)).not.toContain("Example Corp");
    expect(await readJob("sam", db, alexs.id)).toBeNull();
    expect((await readJobList("alex", db)).map((j) => j.id)).toEqual([alexs.id]);
  });

  it("runs only statements scoped to the person on the job tables", async () => {
    const statements = recordStatements(db);
    statements.length = 0;
    const job = await create("alex", FULL);
    as("alex");
    const edited = await actions.updateJob(job.id, { ...FULL, nextStep: "Prep the system design round" }, job.updatedAt);
    expect(edited.ok).toBe(true);
    await actions.setJobStage(job.id, "offer");
    await getMyJobs();
    await getMyJob(job.id);
    await buildMyData(db, "alex", false);
    await buildClaudeExport(db, "alex", false);
    await expect(actions.deleteJob(job.id)).rejects.toThrow("REDIRECT /jobs (replace)");
    const onJobs = statements.filter((s) => /job_application/.test(s));
    expect(onJobs.length).toBeGreaterThan(8);
    for (const s of onJobs) expect(checkSqlText(s), s).toEqual([]);
  });

  it("never passes on a database error's text", async () => {
    as("alex");
    const errors: string[] = [];
    vi.spyOn(console, "error").mockImplementation((...args: unknown[]) => void errors.push(args.join(" ")));
    vi.spyOn(db, "transaction").mockRejectedValueOnce(Object.assign(new Error(`insert failed for "Example Corp"`), { code: "23514" }));
    expect(await actions.createJob(BASIC)).toEqual({ ok: false, error: { code: "failed", message: "That didn't work, and nothing was changed. Try again." } });
    expect(errors.join("\n")).toContain("Adding a job application failed");
    expect(errors.join("\n")).not.toContain("Example Corp");
    expect(await count("job_application")).toBe(0);
  });
});

// =====================================================================================

describe("adding", () => {
  it("saves the short form with the cleaned link, a first history row, activity, and refreshes the pages", async () => {
    as("alex");
    const result = await actions.createJob(BASIC);
    expect(result).toEqual({
      ok: true,
      value: {
        job: {
          id: expect.any(String),
          company: "Example Corp",
          role: "Made-up Engineer",
          url: "https://example.com/jobs/1?team=ai",
          source: null,
          status: "interested",
          appliedOn: null,
          contact: "",
          nextStep: "",
          nextStepDue: null,
          notes: "",
          createdAt: expect.stringMatching(/^\d{4}-\d{2}-\d{2}T/),
          updatedAt: expect.any(String),
          history: [{ from: null, to: "interested", at: expect.any(String) }],
        },
        removedParams: ["utm_source"],
      },
    });
    const job = result.ok ? result.value.job : (null as never);
    expect(isJobId(job.id)).toBe(true);
    expect(job.updatedAt).toBe(job.createdAt);
    expect(job.history[0].at).toBe(job.createdAt);
    expect(await readJob("alex", db, job.id)).toEqual(job);
    expect(revalidatePath).toHaveBeenCalledWith("/", "layout");
    const [active] = ((await db.execute(sql`select "last_active_at" is not null as yes from "user" where "id" = 'alex'`)) as unknown as { rows: { yes: boolean }[] }).rows;
    expect(active.yes).toBe(true);
    // Never an audit row: it's the person's own record.
    expect(((await db.execute(sql`select count(*)::int as n from "admin_audit"`)) as unknown as { rows: { n: number }[] }).rows[0].n).toBe(0);
  });

  it("fills in Applied on with today in the person's time zone when added at Applied or later and left empty", async () => {
    await setZone("alex", "Pacific/Kiritimati");
    const before = Date.now();
    const applied = await create("alex", { ...BASIC, status: "applied" });
    const after = Date.now();
    expect([dateIn(before, "Pacific/Kiritimati"), dateIn(after, "Pacific/Kiritimati")]).toContain(applied.appliedOn);
    expect((await create("alex", { ...BASIC, status: "screening", appliedOn: "2026-11-30" })).appliedOn).toBe("2026-11-30");
    expect((await create("alex", { ...BASIC, status: "interested" })).appliedOn).toBeNull();
    expect((await create("alex", { ...BASIC, status: "withdrawn" })).appliedOn).toBeNull();
    expect((await create("alex", FULL)).history).toEqual([{ from: null, to: "screening", at: expect.any(String) }]);
  });

  it("answers invalid with the field named, writing nothing", async () => {
    as("alex");
    expect(await actions.createJob({ ...BASIC, company: "" })).toEqual({ ok: false, error: { code: "invalid", field: "company", message: "Add the company." } });
    expect(await actions.createJob({ ...BASIC, url: "http://example.com" })).toEqual({ ok: false, error: { code: "invalid", field: "url", message: "Use a link that starts with https://" } });
    expect(await actions.createJob({ ...BASIC, nextStepDue: "2026-12-11" })).toMatchObject({ ok: false, error: { code: "invalid", field: "nextStepDue" } });
    expect(await actions.createJob("nonsense" as never)).toMatchObject({ ok: false, error: { code: "invalid", field: "company" } });
    expect(await count("job_application")).toBe(0);
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("allows 300 per person: the 301st answers limit; deleting one makes room; others aren't affected", async () => {
    await db.execute(sql`insert into "job_application" ("user_id", "company", "role") select 'alex', 'Made-up Co ' || g, 'Engineer' from generate_series(1, 299) g`);
    const last = await create("alex", n(300));
    as("alex");
    expect(await actions.createJob(n(301))).toEqual({ ok: false, error: { code: "limit", message: JOB_MESSAGES.limit } });
    expect(JOB_MESSAGES.limit).toBe("You have 300 applications, the most you can keep. Delete one you no longer need, then add this one.");
    expect(await count("job_application", "alex")).toBe(300);
    expect((await create("sam", n(1))).company).toBe("Made-up Co 1");
    as("alex");
    await expect(actions.deleteJob(last.id)).rejects.toThrow("REDIRECT /jobs (replace)");
    expect((await actions.createJob(n(302))).ok).toBe(true);
  });

  it("two quick adds can't make a 301st: each count-and-insert runs under the person's own lock", async () => {
    await db.execute(sql`insert into "job_application" ("user_id", "company", "role") select 'alex', 'Made-up Co ' || g, 'Engineer' from generate_series(1, 297) g`);
    const statements = recordStatements(db);
    statements.length = 0;
    as("alex");
    const results = await Promise.all([1, 2, 3, 4, 5, 6].map((i) => actions.createJob(n(1000 + i))));
    expect(results.filter((r) => r.ok)).toHaveLength(3);
    expect(results.filter((r) => !r.ok).map((r) => !r.ok && r.error.code)).toEqual(["limit", "limit", "limit"]);
    expect(await count("job_application", "alex")).toBe(300);
    const locked = statements.flatMap((s, i) => (/^select pg_advisory_xact_lock\(724320, hashtext\(\$1\)\)$/.test(s) ? [statements[i + 1] ?? ""] : []));
    expect(locked).toHaveLength(6);
    expect(locked.every((s) => s.includes(`insert into "job_application"`) && s.includes(`insert into "job_application_event"`))).toBe(true);
  });
});

// =====================================================================================

describe("editing (the stale-tab guard)", () => {
  it("saves every field but the stage, returns the new updatedAt, and keeps the history", async () => {
    const job = await create("alex", BASIC);
    as("alex");
    const result = await actions.updateJob(job.id, { ...FULL, status: "offer", url: "https://example.com/jobs/2?fbclid=x" }, job.updatedAt);
    expect(result).toEqual({
      ok: true,
      value: {
        job: {
          ...job,
          ...FULL,
          url: "https://example.com/jobs/2",
          notes: "Made-up notes.\nSecond line.",
          status: "interested",
          updatedAt: expect.any(String),
          history: job.history,
        },
        removedParams: ["fbclid"],
      },
    });
    const saved = result.ok ? result.value.job : (null as never);
    expect(saved.updatedAt > job.updatedAt).toBe(true);
    expect(await readJob("alex", db, job.id)).toEqual(saved);
    expect(revalidatePath).toHaveBeenCalledWith("/", "layout");
    // Optional fields left out are cleared: the form sends every field.
    const cleared = await actions.updateJob(job.id, { company: "Example Corp", role: "Made-up Engineer" }, saved.updatedAt);
    expect(cleared).toMatchObject({ ok: true, value: { job: { url: "", source: null, appliedOn: null, contact: "", nextStep: "", nextStepDue: null, notes: "" } } });
  });

  it("writes nothing when nothing changed", async () => {
    const job = await create("alex", FULL);
    vi.mocked(revalidatePath).mockClear();
    as("alex");
    const same = await actions.updateJob(job.id, { ...FULL, company: " Example  Corp " }, job.updatedAt);
    expect(same).toEqual({ ok: true, value: { job, removedParams: [] } });
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("answers conflict, writing nothing, after an edit or a stage change in another tab", async () => {
    const job = await create("alex", FULL);
    as("alex");
    const tabA = await actions.updateJob(job.id, { ...FULL, nextStep: "Tab A's step" }, job.updatedAt);
    expect(tabA.ok).toBe(true);
    const afterA = await everything();
    const tabB = await actions.updateJob(job.id, { ...FULL, nextStep: "Tab B's step" }, job.updatedAt);
    expect(tabB).toEqual({ ok: false, error: { code: "conflict", message: JOB_MESSAGES.conflict } });
    expect(await everything()).toEqual(afterA);
    // A stage change moves updatedAt too (it may fill in Applied on): the form must use the new one.
    const a = tabA.ok ? tabA.value.job : (null as never);
    const staged = await actions.setJobStage(job.id, "interviewing");
    const s = staged.ok ? staged.value.job : (null as never);
    expect(s.updatedAt > a.updatedAt).toBe(true);
    expect(await actions.updateJob(job.id, { ...FULL, nextStep: "Late" }, a.updatedAt)).toMatchObject({ ok: false, error: { code: "conflict" } });
    expect(await actions.updateJob(job.id, { ...FULL, nextStep: "On time" }, s.updatedAt)).toMatchObject({ ok: true, value: { job: { nextStep: "On time", status: "interviewing" } } });
  });

  it("lets exactly one of two saves from the same copy win, even at the same moment", async () => {
    const job = await create("alex", FULL);
    as("alex");
    const both = await Promise.all([
      actions.updateJob(job.id, { ...FULL, notes: "One" }, job.updatedAt),
      actions.updateJob(job.id, { ...FULL, notes: "Two" }, job.updatedAt),
    ]);
    expect(both.map((r) => (r.ok ? "ok" : r.error.code)).sort()).toEqual(["conflict", "ok"]);
    const winner = both.find((r) => r.ok);
    // Saves in a row, faster than a millisecond apart, still get different updatedAt values.
    let current = winner?.ok ? winner.value.job.updatedAt : "";
    for (const notes of ["a", "b", "c"]) {
      const r = await actions.updateJob(job.id, { ...FULL, notes }, current);
      expect(r.ok, notes).toBe(true);
      const next = r.ok ? r.value.job.updatedAt : "";
      expect(next > current).toBe(true);
      current = next;
    }
  });

  it.each([undefined, "", "yesterday", "2026-02-30T10:00:00Z", "2026-12-09", 1765000000000])("answers invalid for a loadedUpdatedAt of %j", async (loaded) => {
    const job = await create("alex", FULL);
    as("alex");
    expect(await actions.updateJob(job.id, { ...FULL, notes: "x" }, loaded as never)).toEqual({ ok: false, error: { code: "invalid", message: JOB_MESSAGES.badLoadedAt } });
    expect((await readJob("alex", db, job.id))?.notes).toBe(FULL.notes);
  });

  it("checks the fields like adding does", async () => {
    const job = await create("alex", FULL);
    as("alex");
    expect(await actions.updateJob(job.id, { ...FULL, nextStep: "" }, job.updatedAt)).toEqual({
      ok: false,
      error: { code: "invalid", field: "nextStepDue", message: "Add the next step, or clear its due date." },
    });
    expect(await actions.updateJob(job.id, { ...FULL, status: "ghosted" as never }, job.updatedAt)).toMatchObject({ ok: true });
  });
});

// =====================================================================================

describe("the stage and its history", () => {
  it("saves at once, any stage to any other, with a history row each time; the same stage again changes nothing", async () => {
    const job = await create("alex", BASIC);
    as("alex");
    for (const stage of ["applied", "offer", "screening", "no_reply", "interested"] as const) {
      const r = await actions.setJobStage(job.id, stage);
      expect(r, stage).toMatchObject({ ok: true, value: { job: { status: stage } } });
    }
    const latest = await readJob("alex", db, job.id);
    expect(latest?.history.map((e) => [e.from, e.to])).toEqual([
      [null, "interested"],
      ["interested", "applied"],
      ["applied", "offer"],
      ["offer", "screening"],
      ["screening", "no_reply"],
      ["no_reply", "interested"],
    ]);
    vi.mocked(revalidatePath).mockClear();
    expect(await actions.setJobStage(job.id, "interested")).toEqual({ ok: true, value: { job: latest, stale: false } });
    expect(await count("job_application_event", "alex")).toBe(6);
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("fills in Applied on the first time it reaches Applied or later, in the person's zone, and never overwrites it", async () => {
    // Kiritimati (UTC+14) and Pago Pago (UTC-11) are always on different dates.
    await setZone("alex", "Pacific/Kiritimati");
    await setZone("sam", "Pacific/Pago_Pago");
    const alexs = await create("alex", BASIC);
    const sams = await create("sam", BASIC);
    const before = Date.now();
    as("alex");
    const a = await actions.setJobStage(alexs.id, "applied");
    as("sam");
    const s = await actions.setJobStage(sams.id, "rejected");
    const after = Date.now();
    const aDate = a.ok ? a.value.job.appliedOn : null;
    const sDate = s.ok ? s.value.job.appliedOn : null;
    expect([dateIn(before, "Pacific/Kiritimati"), dateIn(after, "Pacific/Kiritimati")]).toContain(aDate);
    expect([dateIn(before, "Pacific/Pago_Pago"), dateIn(after, "Pacific/Pago_Pago")]).toContain(sDate);
    expect(aDate).not.toBe(sDate);
    // Edited, then moved on: kept.
    as("alex");
    const current = (await readJob("alex", db, alexs.id))!;
    const edited = await actions.updateJob(alexs.id, { ...BASIC, appliedOn: "2026-11-02" }, current.updatedAt);
    expect(edited).toMatchObject({ ok: true, value: { job: { appliedOn: "2026-11-02" } } });
    expect(await actions.setJobStage(alexs.id, "interviewing")).toMatchObject({ ok: true, value: { job: { appliedOn: "2026-11-02" } } });
    // Withdrawn (which can mean giving up before applying) and Interested don't fill it in.
    const other = await create("alex", n(1));
    expect(await actions.setJobStage(other.id, "withdrawn")).toMatchObject({ ok: true, value: { job: { appliedOn: null } } });
    expect(await actions.setJobStage(other.id, "interested")).toMatchObject({ ok: true, value: { job: { appliedOn: null } } });
  });

  it("reports stale when the page's copy is out of date, and saves the stage anyway", async () => {
    const job = await create("alex", FULL);
    as("alex");
    // Current copy: not stale; the page takes the new updatedAt.
    const first = await actions.setJobStage(job.id, "interviewing", job.updatedAt);
    expect(first).toMatchObject({ ok: true, value: { stale: false, job: { status: "interviewing" } } });
    const fresh = first.ok ? first.value.job.updatedAt : "";
    expect(fresh > job.updatedAt).toBe(true);
    // Another tab edits; this page, still on `fresh`, changes the stage: saved, and stale.
    const other = await actions.updateJob(job.id, { ...FULL, notes: "From another tab" }, fresh);
    expect(other.ok).toBe(true);
    const second = await actions.setJobStage(job.id, "offer", fresh);
    expect(second).toMatchObject({ ok: true, value: { stale: true, job: { status: "offer", notes: "From another tab" } } });
    // The same stage again with an old copy: nothing written, still stale; with the current one, not.
    const now = second.ok ? second.value.job : (null as never);
    expect(await actions.setJobStage(job.id, "offer", fresh)).toEqual({ ok: true, value: { job: now, stale: true } });
    expect(await actions.setJobStage(job.id, "offer", now.updatedAt)).toEqual({ ok: true, value: { job: now, stale: false } });
    // Without it (the list's row select), never stale.
    expect(await actions.setJobStage(job.id, "applied")).toMatchObject({ ok: true, value: { stale: false } });
    // A malformed copy is refused before anything is saved.
    for (const bad of ["yesterday", "2026-02-30T10:00:00Z", 5]) {
      expect(await actions.setJobStage(job.id, "rejected", bad as never)).toEqual({ ok: false, error: { code: "invalid", message: JOB_MESSAGES.badLoadedAt } });
    }
    expect((await readJob("alex", db, job.id))?.status).toBe("applied");
  });

  it("refuses an unknown stage, writing nothing", async () => {
    const job = await create("alex", BASIC);
    as("alex");
    for (const stage of ["ghosted", "", null, 3, "Applied"]) {
      expect(await actions.setJobStage(job.id, stage as never)).toEqual({ ok: false, error: { code: "invalid", field: "status", message: "Choose a stage." } });
    }
    expect(await count("job_application_event")).toBe(1);
  });

  it("two changes at the same moment each record the stage they really left", async () => {
    const job = await create("alex", BASIC);
    as("alex");
    await Promise.all([actions.setJobStage(job.id, "applied"), actions.setJobStage(job.id, "screening")]);
    const history = (await readJob("alex", db, job.id))!.history;
    expect(history).toHaveLength(3);
    for (let i = 1; i < history.length; i++) expect(history[i].from).toBe(history[i - 1].to);
  });
});

// =====================================================================================

describe("deleting", () => {
  it("removes the application and its history for good, then goes to the list; again answers not-found", async () => {
    const job = await create("alex", FULL);
    const keep = await create("alex", n(1));
    await create("sam", n(2));
    as("alex");
    await actions.setJobStage(job.id, "offer");
    // Deleted: the list, in place of the deleted page in the history (Back doesn't return to it).
    await expect(actions.deleteJob(job.id)).rejects.toThrow("REDIRECT /jobs (replace)");
    expect(revalidatePath).toHaveBeenCalledWith("/", "layout");
    expect(await readJob("alex", db, job.id)).toBeNull();
    expect(((await db.execute(sql`select count(*)::int as n from "job_application_event" where "user_id" = 'alex' and "application_id" = ${job.id}::uuid`)) as unknown as { rows: { n: number }[] }).rows[0].n).toBe(0);
    expect(await actions.deleteJob(job.id)).toEqual({ ok: false, error: { code: "not-found", message: JOB_MESSAGES.notFound } });
    expect((await readJobList("alex", db)).map((j) => j.id)).toEqual([keep.id]);
    expect(await count("job_application", "sam")).toBe(1);
  });
});

// =====================================================================================

describe("the list", () => {
  it("counts next steps due this week, Monday to Sunday in the person's zone, not India's", async () => {
    const add = (input: JobInput) => create("alex", input);
    await add({ ...BASIC, company: "Due Sunday", nextStep: "Call", nextStepDue: "2026-12-13" });
    await add({ ...BASIC, company: "Due Monday", nextStep: "Call", nextStepDue: "2026-12-14" });
    await add({ ...BASIC, company: "Due last week", nextStep: "Call", nextStepDue: "2026-12-04" });
    await add({ ...BASIC, company: "Closed", status: "rejected", nextStep: "Call", nextStepDue: "2026-12-13" });
    await add({ ...BASIC, company: "No date", status: "applied" });
    // 03:00 UTC on Monday 14 December: still Sunday the 13th in Los Angeles, already Monday in India.
    const nowMs = Date.parse("2026-12-14T03:00:00Z");
    const la = await buildJobsOverview(db, "alex", "America/Los_Angeles", nowMs);
    expect(la).toMatchObject({ today: "2026-12-13", week: { start: "2026-12-07", end: "2026-12-13" }, dueThisWeek: 1, overdue: 1, total: 5 });
    expect(la.open.map((j) => j.company)).toEqual(["Due last week", "Due Sunday", "Due Monday", "No date"]);
    expect(la.closed.map((j) => j.company)).toEqual(["Closed"]);
    expect(la.counts).toEqual({ interested: 3, applied: 1, screening: 0, interviewing: 0, offer: 0 });
    const ist = await buildJobsOverview(db, "alex", "Asia/Kolkata", nowMs);
    expect(ist).toMatchObject({ today: "2026-12-14", week: { start: "2026-12-14", end: "2026-12-20" }, dueThisWeek: 1, overdue: 2 });
    // The list never carries contact or notes; the page read uses the person's saved zone.
    expect(Object.keys(la.open[0]).sort()).toEqual(["appliedOn", "company", "createdAt", "id", "nextStep", "nextStepDue", "role", "source", "status", "updatedAt", "url"]);
    await setZone("alex", "America/Los_Angeles");
    as("alex");
    const page = await getMyJobs();
    expect(page.today).toBe(dateIn(Date.now(), "America/Los_Angeles"));
    expect(page.total).toBe(5);
  });
});

// =====================================================================================

describe("the menu count", () => {
  it("counts the person's own open applications only, and is null (never a redirect) for anyone not active", async () => {
    as("alex");
    expect(await getMyOpenJobCount()).toBe(0);
    const a = await create("alex", n(1));
    await create("alex", { ...n(2), status: "offer" });
    await create("alex", { ...n(3), status: "rejected" });
    await create("sam", n(4));
    as("alex");
    await actions.setJobStage(a.id, "withdrawn");
    expect(await getMyOpenJobCount()).toBe(1);
    as("sam");
    expect(await getMyOpenJobCount()).toBe(1);
    for (const who of [null, "w1", "s1"]) {
      as(who);
      expect(await getMyOpenJobCount(), String(who)).toBeNull();
    }
  });

  it("fails quietly: no count, a log line with names and codes only", async () => {
    await create("alex", n(1));
    as("alex");
    const errors: string[] = [];
    vi.spyOn(console, "error").mockImplementation((...args: unknown[]) => void errors.push(args.join(" ")));
    vi.spyOn(db, "execute").mockRejectedValueOnce(Object.assign(new Error(`count failed near "Made-up Co 1"`), { code: "57014" }));
    expect(await getMyOpenJobCount()).toBeNull();
    expect(errors.join("\n")).toContain("Counting open job applications failed");
    expect(errors.join("\n")).not.toContain("Made-up Co");
  });
});

describe("the Jobs section", () => {
  it("is off for new users and on for the owner, and switches like the other sections", async () => {
    as("alex");
    expect((await getMySettings()).sections).toEqual(DEFAULT_SECTIONS);
    expect(DEFAULT_SECTIONS.jobs).toBe(false);
    expect(await setSectionVisible("jobs", true)).toEqual({ ok: true, value: { ...DEFAULT_SECTIONS, jobs: true } });
    expect(await setSectionVisible("jobs", false)).toEqual({ ok: true, value: DEFAULT_SECTIONS });
    as("owner");
    expect(OWNER_SECTIONS.jobs).toBe(true);
    expect(await setSectionVisible("jobs", false)).toEqual({ ok: true, value: { ...OWNER_SECTIONS, jobs: false } });
    expect(await setSectionVisible("jobs", true)).toEqual({ ok: true, value: OWNER_SECTIONS });
    as(null);
    expect(await setSectionVisible("jobs", true)).toMatchObject({ ok: false, error: { code: "signed-out" } });
  });

  it("hidden, the applications stay saved and can still be read", async () => {
    await create("alex", FULL);
    as("alex");
    await setSectionVisible("jobs", false);
    expect((await getMyJobs()).total).toBe(1);
  });
});

// =====================================================================================

describe("exports and deletion", () => {
  it("Download my data lists the person's own applications with their history and every field, no ids", async () => {
    const job = await create("alex", FULL);
    await create("alex", BASIC);
    await create("sam", { ...n(1), contact: "Sam's made-up contact" });
    as("alex");
    await actions.setJobStage(job.id, "offer");
    const mine = await buildMyData(db, "alex", false);
    expect(mine.jobs).toEqual([
      {
        ...FULL,
        status: "offer",
        createdAt: job.createdAt,
        updatedAt: expect.any(String),
        history: [
          { from: null, to: "screening", at: job.createdAt },
          { from: "screening", to: "offer", at: expect.any(String) },
        ],
      },
      expect.objectContaining({ company: "Example Corp", url: "https://example.com/jobs/1?team=ai", status: "interested", contact: "" }),
    ]);
    for (const j of mine.jobs) {
      expect(Object.keys(j).sort()).toEqual(["appliedOn", "company", "contact", "createdAt", "history", "nextStep", "nextStepDue", "notes", "role", "source", "status", "updatedAt", "url"]);
    }
    expect(JSON.stringify(mine.jobs)).not.toMatch(/Sam's|Made-up Co 1|[0-9a-f]{8}-[0-9a-f]{4}-/);
    expect(mine.settings.sections.jobs).toBe(false);
  });

  it("the Claude export includes them too, without the Contact line or ids", async () => {
    const job = await create("alex", FULL);
    await create("sam", { ...n(1), notes: "Sam's made-up notes" });
    as("alex");
    await actions.setJobStage(job.id, "interviewing");
    const claude = await buildClaudeExport(db, "alex", false);
    expect(claude.jobs).toEqual([
      {
        company: FULL.company,
        role: FULL.role,
        url: FULL.url,
        source: FULL.source,
        status: "interviewing",
        appliedOn: FULL.appliedOn,
        nextStep: FULL.nextStep,
        nextStepDue: FULL.nextStepDue,
        notes: FULL.notes,
        createdAt: job.createdAt,
        updatedAt: expect.any(String),
        history: [
          { from: null, to: "screening", at: job.createdAt },
          { from: "screening", to: "interviewing", at: expect.any(String) },
        ],
      },
    ]);
    const text = JSON.stringify(claude);
    expect(text).not.toContain("A. Example");
    expect(text).not.toContain("contact");
    expect(text).not.toMatch(/Sam's|[0-9a-f]{8}-[0-9a-f]{4}-/);
    expect((await buildClaudeExport(db, "sam", false)).jobs.map((j) => j.notes)).toEqual(["Sam's made-up notes"]);
  });

  it("deleting the account deletes the person's applications and their history; others' stay", async () => {
    const job = await create("alex", FULL);
    await create("alex", BASIC);
    as("alex");
    await actions.setJobStage(job.id, "offer");
    const sams = await create("sam", n(1));
    expect(await count("job_application", "alex")).toBe(2);
    expect(await count("job_application_event", "alex")).toBe(3);
    expect(await deleteUserAccount(db, "alex", null)).toBe(true);
    expect(await count("job_application", "alex")).toBe(0);
    expect(await count("job_application_event", "alex")).toBe(0);
    expect((await readJobList("sam", db)).map((j) => j.id)).toEqual([sams.id]);
    expect(await count("job_application_event", "sam")).toBe(1);
    // The audit row of the deletion names no application.
    const audit = (await db.execute(sql`select "action", "details" from "admin_audit"`)) as unknown as { rows: unknown[] };
    expect(JSON.stringify(audit.rows)).not.toMatch(/Example Corp|job/i);
  });
});
