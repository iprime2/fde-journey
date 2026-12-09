// Migration 0009 (M8a: job_application, job_application_event, user_settings.show_jobs) on a
// database that already holds data, as production does: migrate a fresh in-memory PGlite to 0008,
// add made-up rows, apply the rest, and check nothing that was there changed (apart from the new
// column, and Jobs switched on for the owner's row when there is exactly one user, the way 0003
// found the owner). Then the new tables' columns, indexes, keys and check constraints, the
// cascades, that writes made the way code from before 0009 makes them still work, that
// `npm run db:migrate`'s owner check has nothing to ask, and that the record the migrator writes is
// the one the release notes give.
import { createHash } from "node:crypto";
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { checkBeforeMigrate } from "../../scripts/lib/migrate-check.mjs";

const MIGRATIONS = path.join(process.cwd(), "db", "migrations");
const journal = JSON.parse(readFileSync(path.join(MIGRATIONS, "meta", "_journal.json"), "utf8")) as {
  entries: { idx: number; tag: string; when: number }[];
};
const TAG = "0009_m8a_job_applications";
/** Made-up GitHub ids. */
const OWNER_GITHUB_ID = "900000000001";
const OTHER_GITHUB_ID = "900000000002";

let root: string;
let before0009: string;
beforeAll(() => {
  root = mkdtempSync(path.join(tmpdir(), "fde-migration-0009-"));
  const index = journal.entries.findIndex((e) => e.tag === TAG);
  expect(index).toBe(9);
  before0009 = path.join(root, "before-0009");
  mkdirSync(path.join(before0009, "meta"), { recursive: true });
  const entries = journal.entries.slice(0, index);
  for (const e of entries) copyFileSync(path.join(MIGRATIONS, `${e.tag}.sql`), path.join(before0009, `${e.tag}.sql`));
  writeFileSync(path.join(before0009, "meta", "_journal.json"), JSON.stringify({ ...journal, entries }));
});
afterAll(() => rmSync(root, { recursive: true, force: true }));

let client: PGlite;
beforeEach(async () => {
  client = new PGlite();
  await migrate(drizzle({ client }), { migrationsFolder: before0009 });
});
afterEach(async () => {
  await client.close();
});

const migrateAll = () => migrate(drizzle({ client }), { migrationsFolder: MIGRATIONS });
const rows = async <T = Record<string, unknown>,>(text: string, params?: unknown[]) => (await client.query<T>(text, params)).rows;

async function addUser(id: string, githubId: string) {
  await client.query(`insert into "user" (id, name, email, email_verified, created_at, updated_at) values ($1, 'Test User', $2, true, '2026-11-25T08:00:00Z', '2026-11-25T08:00:00Z')`, [id, `${id}@example.com`]);
  await client.query(`insert into account (id, account_id, provider_id, user_id, created_at, updated_at) values ($1, $2, 'github', $3, now(), now())`, [`${id}-gh`, githubId, id]);
}

/** Fails if the statement succeeds; returns the constraint Postgres named. */
async function violation(text: string, params?: unknown[]): Promise<string> {
  try {
    await client.query(text, params);
  } catch (error) {
    return (error as { constraint?: string }).constraint ?? (error as Error).message;
  }
  throw new Error("expected the statement to fail");
}

async function fingerprint() {
  return {
    users: await rows(`select * from "user" order by id`),
    accounts: await rows(`select * from account order by id`),
    // Named columns: 0010 (M9) adds starred_at and started_at, which aren't there before.
    progress: await rows(`select user_id, item_id, done, note, link, done_at, updated_at from progress order by user_id, item_id`),
    events: await rows(`select * from progress_event order by id`),
    // Without the new column, which every row gains.
    settings: await rows(`select user_id, show_reading, show_scaler, show_certs, show_projects, show_career, scaler_unlocked_at, scaler_attempts, scaler_attempts_since, weekly_goal, time_zone, updated_at from user_settings order by user_id`),
    permissions: await rows(`select * from user_permission order by user_id, permission`),
    audit: await rows(`select * from admin_audit order by id`),
    appSettings: await rows(`select * from app_setting where key <> 'tour_cutoff' order by key`),
    content: await rows(`select * from content_item order by id`),
    suggestions: await rows(`select * from content_suggestion order by id`),
    notifications: await rows(`select * from notification order by id`),
    seen: await rows(`select * from user_notification_state order by user_id`),
    pushes: await rows(`select * from push_subscription order by id`),
    tokens: await rows(`select * from export_token order by id`),
  };
}

/** A made-up application's columns, overridable. */
const JOB = { user_id: "u", company: "Example Corp", role: "Made-up Engineer" };
async function insertJob(values: Record<string, unknown> = {}) {
  const row = { ...JOB, ...values };
  const cols = Object.keys(row);
  const result = await client.query<{ id: string }>(`insert into job_application (${cols.join(", ")}) values (${cols.map((_, i) => `$${i + 1}`).join(", ")}) returning id`, Object.values(row));
  return result.rows[0].id;
}
const tryJob = (values: Record<string, unknown>) => {
  const row = { ...JOB, ...values };
  const cols = Object.keys(row);
  return violation(`insert into job_application (${cols.join(", ")}) values (${cols.map((_, i) => `$${i + 1}`).join(", ")})`, Object.values(row));
};

async function seedExisting() {
  await addUser("the-owner", OWNER_GITHUB_ID);
  await client.query(`insert into progress (user_id, item_id, done, note, link, done_at) values ('the-owner', 'l1-1', true, 'Made-up note.', 'https://example.com/x', '2026-11-26T08:00:00Z')`);
  await client.query(`insert into progress_event (user_id, item_id, kind, at) values ('the-owner', 'l1-1', 'done', '2026-11-26T08:00:00Z')`);
  await client.query(`insert into user_settings (user_id, show_reading, show_scaler, show_certs, show_projects, show_career, scaler_unlocked_at, weekly_goal, time_zone) values ('the-owner', true, true, true, true, true, '2026-11-26T08:00:00Z', 8, 'Europe/London')`);
  await client.query(`insert into admin_audit (actor_user_id, action, details) values ('the-owner', 'cap_changed', '{"from":100,"to":120}')`);
  await client.query(`insert into content_item (id, kind, title, url) values ('xb1', 'book', 'A made-up book', 'https://example.com/book')`);
}

describe("migration 0009", () => {
  it("applies on top of 0008 with existing data and changes none of it; the new tables start empty", async () => {
    await seedExisting();
    await addUser("u", OTHER_GITHUB_ID);
    await client.query(`insert into user_settings (user_id, show_projects) values ('u', true)`);
    await client.query(`insert into content_suggestion (user_id, kind, title, url, why) values ('u', 'book', 'A made-up book', 'https://example.com/b2', 'Because.')`);
    const before = await fingerprint();
    await migrateAll();
    expect(await fingerprint()).toEqual(before);
    expect(await rows(`select count(*)::int as n from job_application`)).toEqual([{ n: 0 }]);
    expect(await rows(`select count(*)::int as n from job_application_event`)).toEqual([{ n: 0 }]);
    // Two users: SQL can't tell which is the owner, so Jobs stays off for both (the owner turns it on in Settings).
    expect(await rows(`select user_id, show_jobs from user_settings order by user_id`)).toEqual([
      { user_id: "the-owner", show_jobs: false },
      { user_id: "u", show_jobs: false },
    ]);
  });

  it("switches Jobs on for the owner's row when there is exactly one user, as 0003 did for the owner's settings", async () => {
    await seedExisting();
    const before = await fingerprint();
    await migrateAll();
    expect(await fingerprint()).toEqual(before);
    expect(await rows(`select user_id, show_jobs from user_settings`)).toEqual([{ user_id: "the-owner", show_jobs: true }]);
  });

  it("creates no settings row for an only user who has none (the owner's defaults then include Jobs)", async () => {
    await addUser("the-owner", OWNER_GITHUB_ID);
    await migrateAll();
    expect(await rows(`select count(*)::int as n from user_settings`)).toEqual([{ n: 0 }]);
  });

  it("adds show_jobs, off by default", async () => {
    await migrateAll();
    await addUser("u", OTHER_GITHUB_ID);
    await client.query(`insert into user_settings (user_id) values ('u')`);
    expect(await rows(`select show_jobs from user_settings`)).toEqual([{ show_jobs: false }]);
    expect(await violation(`update user_settings set show_jobs = null`)).toMatch(/null value in column "show_jobs"/);
  });

  it("creates the tables with their columns, defaults, keys and indexes", async () => {
    await migrateAll();
    const columns = async (table: string) =>
      rows<{ column_name: string; data_type: string; is_nullable: string; column_default: string | null }>(
        `select column_name, data_type, is_nullable, column_default from information_schema.columns where table_name = $1 order by ordinal_position`,
        [table],
      );
    const jobs = await columns("job_application");
    expect(jobs.map((c) => [c.column_name, c.data_type, c.is_nullable])).toEqual([
      ["id", "uuid", "NO"],
      ["user_id", "text", "NO"],
      ["company", "text", "NO"],
      ["role", "text", "NO"],
      ["url", "text", "NO"],
      ["source", "text", "YES"],
      ["contact", "text", "NO"],
      ["status", "text", "NO"],
      ["applied_on", "date", "YES"],
      ["next_step", "text", "NO"],
      ["next_step_due", "date", "YES"],
      ["notes", "text", "NO"],
      ["created_at", "timestamp with time zone", "NO"],
      ["updated_at", "timestamp with time zone", "NO"],
    ]);
    expect(Object.fromEntries(jobs.filter((c) => c.column_default !== null).map((c) => [c.column_name, c.column_default]))).toEqual({
      id: "gen_random_uuid()",
      url: "''::text",
      contact: "''::text",
      status: "'interested'::text",
      next_step: "''::text",
      notes: "''::text",
      created_at: "now()",
      updated_at: "now()",
    });
    const events = await columns("job_application_event");
    expect(events.map((c) => [c.column_name, c.data_type, c.is_nullable])).toEqual([
      ["id", "bigint", "NO"],
      ["application_id", "uuid", "NO"],
      ["user_id", "text", "NO"],
      ["from_status", "text", "YES"],
      ["to_status", "text", "NO"],
      ["at", "timestamp with time zone", "NO"],
    ]);
    const keys = await rows(
      `select conrelid::regclass::text as tbl, conname, pg_get_constraintdef(oid) as def from pg_constraint where conrelid in ('job_application'::regclass, 'job_application_event'::regclass) and contype in ('f', 'u') order by conname`,
    );
    expect(keys).toEqual([
      { tbl: "job_application_event", conname: "job_application_event_application_fk", def: "FOREIGN KEY (application_id, user_id) REFERENCES job_application(id, user_id) ON DELETE CASCADE" },
      { tbl: "job_application_event", conname: "job_application_event_user_id_user_id_fk", def: 'FOREIGN KEY (user_id) REFERENCES "user"(id) ON DELETE CASCADE' },
      { tbl: "job_application", conname: "job_application_id_user_key", def: "UNIQUE (id, user_id)" },
      { tbl: "job_application", conname: "job_application_user_id_user_id_fk", def: 'FOREIGN KEY (user_id) REFERENCES "user"(id) ON DELETE CASCADE' },
    ]);
    expect(await rows(`select indexname, indexdef from pg_indexes where tablename in ('job_application', 'job_application_event') and indexname not like '%_pkey' and indexname <> 'job_application_id_user_key' order by indexname`)).toEqual([
      { indexname: "job_application_event_application_idx", indexdef: expect.stringContaining("USING btree (application_id)") },
      { indexname: "job_application_user_status_idx", indexdef: expect.stringContaining("USING btree (user_id, status)") },
    ]);
  });

  it("refuses rows that break the field rules, and accepts the limits", async () => {
    await migrateAll();
    await addUser("u", OTHER_GITHUB_ID);
    const cases: [Record<string, unknown>, string][] = [
      [{ company: "" }, "job_application_company_length"],
      [{ company: "c".repeat(121) }, "job_application_company_length"],
      [{ role: "" }, "job_application_role_length"],
      [{ role: "r".repeat(121) }, "job_application_role_length"],
      [{ url: "http://example.com/job" }, "job_application_url_https"],
      [{ url: "https://example.com/has space" }, "job_application_url_https"],
      [{ url: "javascript:alert(1)" }, "job_application_url_https"],
      [{ url: `https://example.com/${"a".repeat(2000)}` }, "job_application_url_length"],
      [{ source: "newspaper" }, "job_application_source"],
      [{ source: "" }, "job_application_source"],
      [{ status: "ghosted" }, "job_application_status"],
      [{ contact: "p".repeat(201) }, "job_application_contact_length"],
      [{ next_step: "s".repeat(201) }, "job_application_next_step_length"],
      [{ notes: "n".repeat(4001) }, "job_application_notes_length"],
      [{ next_step_due: "2026-12-11" }, "job_application_next_step_due"],
      [{ applied_on: "1999-12-31" }, "job_application_applied_on"],
      [{ applied_on: "2101-01-01" }, "job_application_applied_on"],
      [{ next_step: "Call", next_step_due: "1999-01-01" }, "job_application_next_step_due_range"],
      [{ user_id: "nobody" }, "job_application_user_id_user_id_fk"],
    ];
    for (const [values, constraint] of cases) expect(await tryJob(values), JSON.stringify(values).slice(0, 80)).toBe(constraint);
    expect(await violation(`insert into job_application (user_id, company) values ('u', 'Example Corp')`)).toMatch(/null value in column "role"/);
    await insertJob({
      company: "c".repeat(120),
      role: "r".repeat(120),
      url: `https://example.com/${"a".repeat(1980)}`,
      source: "linkedin",
      status: "no_reply",
      contact: "p".repeat(200),
      next_step: "s".repeat(200),
      next_step_due: "2100-12-31",
      applied_on: "2000-01-01",
      notes: "n".repeat(4000),
    });
    await insertJob();
    expect(await rows(`select status, url, source, contact, next_step, notes, applied_on, next_step_due from job_application where company = 'Example Corp'`)).toEqual([
      { status: "interested", url: "", source: null, contact: "", next_step: "", notes: "", applied_on: null, next_step_due: null },
    ]);
  });

  it("keeps each history row with its own person's application, and checks the stages", async () => {
    await migrateAll();
    await addUser("u", OTHER_GITHUB_ID);
    await addUser("v", "900000000003");
    const job = await insertJob();
    const ev = (values: Record<string, unknown>) =>
      violation(`insert into job_application_event (application_id, user_id, from_status, to_status) values ($1, $2, $3, $4)`, [values.application_id ?? job, values.user_id ?? "u", values.from_status ?? null, values.to_status ?? "applied"]);
    // An event of u's application filed under v: the (application_id, user_id) key refuses it.
    expect(await ev({ user_id: "v" })).toBe("job_application_event_application_fk");
    expect(await ev({ application_id: "00000000-0000-4000-8000-000000000000" })).toBe("job_application_event_application_fk");
    expect(await ev({ to_status: "ghosted" })).toBe("job_application_event_to_status");
    expect(await ev({ from_status: "ghosted" })).toBe("job_application_event_from_status");
    expect(await ev({ from_status: "applied", to_status: "applied" })).toBe("job_application_event_from_status");
    await client.query(`insert into job_application_event (application_id, user_id, from_status, to_status) values ($1, 'u', null, 'interested'), ($1, 'u', 'interested', 'applied')`, [job]);
    expect(await rows(`select from_status, to_status from job_application_event order by id`)).toEqual([
      { from_status: null, to_status: "interested" },
      { from_status: "interested", to_status: "applied" },
    ]);
  });

  it("deletes an application's history with it, and everything with the account; other people's stay", async () => {
    await migrateAll();
    await addUser("u", OTHER_GITHUB_ID);
    await addUser("v", "900000000003");
    const a = await insertJob();
    const b = await insertJob({ company: "Second Co" });
    const c = await insertJob({ user_id: "v", company: "V's Co" });
    for (const [id, user] of [[a, "u"], [b, "u"], [c, "v"]]) {
      await client.query(`insert into job_application_event (application_id, user_id, to_status) values ($1, $2, 'interested')`, [id, user]);
    }
    await client.query(`delete from job_application where id = $1`, [a]);
    expect(await rows(`select application_id from job_application_event where user_id = 'u'`)).toEqual([{ application_id: b }]);
    await client.query(`delete from "user" where id = 'u'`);
    expect(await rows(`select user_id, company from job_application`)).toEqual([{ user_id: "v", company: "V's Co" }]);
    expect(await rows(`select user_id from job_application_event`)).toEqual([{ user_id: "v" }]);
  });

  it("keeps working for code from before 0009: its writes never name the tables or the new column", async () => {
    await migrateAll();
    await addUser("u", OTHER_GITHUB_ID);
    await addUser("the-owner", OWNER_GITHUB_ID);
    // What lib/settings-db.ts did before M8a: a section switch, the weekly goal, the owner's row, reading the choices.
    await client.query(`insert into "user_settings" ("user_id", "show_career", "updated_at") values ('u', true, now()) on conflict ("user_id") do update set "show_career" = true, "updated_at" = now()`);
    await client.query(`insert into "user_settings" ("user_id", "weekly_goal", "updated_at") values ('u', 5, now()) on conflict ("user_id") do update set "weekly_goal" = 5`);
    await client.query(
      `insert into "user_settings" ("user_id", "show_reading", "show_scaler", "show_certs", "show_projects", "show_career", "scaler_unlocked_at", "updated_at") values ('the-owner', true, true, true, true, true, now(), now()) on conflict ("user_id") do nothing`,
    );
    expect(await rows(`select "show_reading", "show_scaler", "show_certs", "show_projects", "show_career", "weekly_goal" from "user_settings" where "user_id" = 'u'`)).toEqual([
      { show_reading: true, show_scaler: false, show_certs: true, show_projects: false, show_career: true, weekly_goal: 5 },
    ]);
    // Deleting an account, as lib/settings.ts does, with an application in place.
    await insertJob();
    await client.query(`with gone as (delete from "user" where id = 'u' returning status) insert into admin_audit (action, details) select 'account_deleted', jsonb_build_object('status', gone.status) from gone`);
    expect(await rows(`select action from admin_audit`)).toEqual([{ action: "account_deleted" }]);
    expect(await rows(`select count(*)::int as n from job_application`)).toEqual([{ n: 0 }]);
  });

  it("needs no owner check", async () => {
    await addUser("u", OTHER_GITHUB_ID);
    const query = async (text: string, params?: unknown[]) => rows(text, params);
    expect(await checkBeforeMigrate(query, {}, journal)).toEqual({ ok: true, checked: false });
  });

  it("has only the tables, the column, their keys and indexes, and the owner's switch (one guarded update)", () => {
    const text = readFileSync(path.join(MIGRATIONS, `${TAG}.sql`), "utf8");
    const statements = text
      .split("--> statement-breakpoint")
      .map((s) => s.replace(/^\s*--.*$/gm, "").trim())
      .filter(Boolean);
    expect(statements.map((s) => s.split(/\s+/).slice(0, 3).join(" "))).toEqual([
      'CREATE TABLE "job_application"',
      'CREATE TABLE "job_application_event"',
      'ALTER TABLE "user_settings"',
      'ALTER TABLE "job_application"',
      'ALTER TABLE "job_application_event"',
      'ALTER TABLE "job_application_event"',
      'CREATE INDEX "job_application_user_status_idx"',
      'CREATE INDEX "job_application_event_application_idx"',
      'UPDATE "user_settings" SET',
    ]);
    expect(statements[2]).toBe(`ALTER TABLE "user_settings" ADD COLUMN "show_jobs" boolean DEFAULT false NOT NULL;`);
    expect(statements.slice(0, 8).some((s) => /^\s*(insert|update|delete)\b/im.test(s))).toBe(false);
    // The one data statement: only show_jobs, only with exactly one user.
    // A single statement, so the count and the row it updates come from the same snapshot.
    expect(statements[8]).toBe(
      `UPDATE "user_settings" SET "show_jobs" = true\nWHERE (SELECT count(*) FROM "user") = 1 AND "user_id" IN (SELECT "id" FROM "user");`,
    );
    expect(statements[8].match(/\b(INSERT|UPDATE|DELETE)\b/g)).toEqual(["UPDATE"]);
  });

  it("records itself as the migrator does: the file's SHA-256 and its journal time, after 0008", async () => {
    const entry = journal.entries.find((e) => e.tag === TAG)!;
    const previous = journal.entries.find((e) => e.tag === "0008_m6c_suggestions")!;
    expect(entry.when).toBeGreaterThan(previous.when);
    await migrateAll();
    const hash = createHash("sha256").update(readFileSync(path.join(MIGRATIONS, `${TAG}.sql`)).toString()).digest("hex");
    const recorded = await rows<{ hash: string; created_at: string }>(`select hash, created_at::text from drizzle.__drizzle_migrations where created_at = $1`, [entry.when]);
    expect(recorded).toEqual([{ hash, created_at: String(entry.when) }]);
    await migrateAll();
    expect(await rows(`select count(*)::int as n from drizzle.__drizzle_migrations`)).toEqual([{ n: journal.entries.length }]);
  });
});
