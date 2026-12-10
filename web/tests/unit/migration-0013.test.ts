// Migration 0013 (M12 weekly plan: the plan_entry table, user_settings.show_plan and
// plan_carryover_dismissed) on a database that already holds data, as production does: migrate a
// fresh in-memory PGlite to 0012, add made-up rows, apply the rest, and check nothing that was there
// changed (apart from the new columns, and Plan switched on for the owner's row when there is
// exactly one user, the way 0009 and 0011 found the owner). Then the table's columns, keys, indexes
// and check constraints, the cascade, that writes made the way code from before 0013 makes them
// still work, that `npm run db:migrate`'s owner check has nothing to ask, and that the record the
// migrator writes is the one the release notes give.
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
const TAG = "0013_m12_weekly_plan";
/** Made-up GitHub ids. */
const OWNER_GITHUB_ID = "900000000001";
const OTHER_GITHUB_ID = "900000000002";

let root: string;
let before0013: string;
beforeAll(() => {
  root = mkdtempSync(path.join(tmpdir(), "fde-migration-0013-"));
  const index = journal.entries.findIndex((e) => e.tag === TAG);
  expect(index).toBe(13);
  before0013 = path.join(root, "before-0013");
  mkdirSync(path.join(before0013, "meta"), { recursive: true });
  const entries = journal.entries.slice(0, index);
  for (const e of entries) copyFileSync(path.join(MIGRATIONS, `${e.tag}.sql`), path.join(before0013, `${e.tag}.sql`));
  writeFileSync(path.join(before0013, "meta", "_journal.json"), JSON.stringify({ ...journal, entries }));
});
afterAll(() => rmSync(root, { recursive: true, force: true }));

let client: PGlite;
beforeEach(async () => {
  client = new PGlite();
  await migrate(drizzle({ client }), { migrationsFolder: before0013 });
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

/** user_settings' columns before 0013, read from the database before migrating. */
let settingsBefore = "";
async function fingerprint() {
  if (!settingsBefore) {
    const cols = await rows<{ column_name: string }>(`select column_name from information_schema.columns where table_name = 'user_settings' order by ordinal_position`);
    settingsBefore = cols.map((c) => `"${c.column_name}"`).join(", ");
  }
  return {
    users: await rows(`select * from "user" order by id`),
    accounts: await rows(`select * from account order by id`),
    progress: await rows(`select * from progress order by user_id, item_id`),
    events: await rows(`select * from progress_event order by id`),
    // Without the new columns, which every row gains.
    settings: await rows(`select ${settingsBefore} from user_settings order by user_id`),
    permissions: await rows(`select * from user_permission order by user_id, permission`),
    audit: await rows(`select * from admin_audit order by id`),
    appSettings: await rows(`select * from app_setting order by key`),
    content: await rows(`select * from content_item order by id`),
    suggestions: await rows(`select * from content_suggestion order by id`),
    notifications: await rows(`select * from notification order by id`),
    seen: await rows(`select * from user_notification_state order by user_id`),
    pushes: await rows(`select * from push_subscription order by id`),
    tokens: await rows(`select * from export_token order by id`),
    jobs: await rows(`select * from job_application order by id`),
    jobEvents: await rows(`select * from job_application_event order by id`),
    topics: await rows(`select * from learning_topic order by id`),
    revisions: await rows(`select * from learning_revision order by id`),
    weak: await rows(`select * from weak_area order by id`),
    tours: await rows(`select * from user_tour order by user_id`),
  };
}

async function seedExisting() {
  settingsBefore = "";
  await addUser("the-owner", OWNER_GITHUB_ID);
  await client.query(`insert into progress (user_id, item_id, done, note, link, done_at, starred_at) values ('the-owner', 'l1-1', true, 'Made-up note.', 'https://example.com/x', '2026-11-26T08:00:00Z', '2026-11-27T08:00:00Z')`);
  await client.query(`insert into progress_event (user_id, item_id, kind, at) values ('the-owner', 'l1-1', 'done', '2026-11-26T08:00:00Z')`);
  await client.query(
    `insert into user_settings (user_id, show_reading, show_scaler, show_certs, show_projects, show_career, show_jobs, show_log, scaler_unlocked_at, weekly_goal, time_zone, current_focus, updated_at) values ('the-owner', true, true, true, true, true, true, true, '2026-11-26T08:00:00Z', 8, 'Europe/London', 'A made-up focus', '2026-11-27T08:00:00Z')`,
  );
  await client.query(`insert into export_token (user_id, token_hash) values ('the-owner', $1)`, ["0".repeat(64)]);
  await client.query(`insert into job_application (user_id, company, role) values ('the-owner', 'Example Corp', 'Made-up Engineer')`);
  await client.query(`insert into learning_topic (user_id, name, first_learned, next_revision) values ('the-owner', 'Made-up topic', '2026-12-01', '2026-12-04')`);
  await client.query(`insert into user_tour (user_id, seen_at) values ('the-owner', '2026-12-01T08:00:00Z')`);
}

/** A made-up entry's columns, overridable. 2026-12-14 is a Monday. */
const ENTRY = { user_id: "u", week_start: "2026-12-14", title: "A made-up task" };
const insertInto = (table: string, values: Record<string, unknown>) => {
  const cols = Object.keys(values);
  return violation(`insert into ${table} (${cols.join(", ")}) values (${cols.map((_, i) => `$${i + 1}`).join(", ")})`, Object.values(values));
};
async function insertEntry(values: Record<string, unknown> = {}) {
  const row = { ...ENTRY, ...values };
  const cols = Object.keys(row);
  const result = await client.query<{ id: string }>(`insert into plan_entry (${cols.join(", ")}) values (${cols.map((_, i) => `$${i + 1}`).join(", ")}) returning id`, Object.values(row));
  return result.rows[0].id;
}

describe("migration 0013", () => {
  it("applies on top of 0012 with existing data and changes none of it; the table starts empty", async () => {
    await seedExisting();
    await addUser("u", OTHER_GITHUB_ID);
    await client.query(`insert into user_settings (user_id, show_projects) values ('u', true)`);
    const before = await fingerprint();
    await migrateAll();
    expect(await fingerprint()).toEqual(before);
    expect(await rows(`select count(*)::int as n from plan_entry`)).toEqual([{ n: 0 }]);
    // Two users: SQL can't tell which is the owner, so Plan stays off for both.
    expect(await rows(`select user_id, show_plan, plan_carryover_dismissed from user_settings order by user_id`)).toEqual([
      { user_id: "the-owner", show_plan: false, plan_carryover_dismissed: null },
      { user_id: "u", show_plan: false, plan_carryover_dismissed: null },
    ]);
  });

  it("switches Plan on for the owner's row when there is exactly one user", async () => {
    await seedExisting();
    const before = await fingerprint();
    await migrateAll();
    expect(await fingerprint()).toEqual(before);
    expect(await rows(`select user_id, show_plan from user_settings`)).toEqual([{ user_id: "the-owner", show_plan: true }]);
  });

  it("creates no settings row for an only user who has none (the owner's defaults then include Plan)", async () => {
    await addUser("the-owner", OWNER_GITHUB_ID);
    await migrateAll();
    expect(await rows(`select count(*)::int as n from user_settings`)).toEqual([{ n: 0 }]);
  });

  it("adds show_plan (off) and plan_carryover_dismissed (null, a Monday)", async () => {
    await migrateAll();
    await addUser("u", OTHER_GITHUB_ID);
    await client.query(`insert into user_settings (user_id) values ('u')`);
    expect(await rows(`select show_plan, plan_carryover_dismissed from user_settings`)).toEqual([{ show_plan: false, plan_carryover_dismissed: null }]);
    expect(await violation(`update user_settings set show_plan = null`)).toMatch(/null value in column "show_plan"/);
    expect(await violation(`update user_settings set plan_carryover_dismissed = '2026-12-15'`)).toBe("user_settings_plan_carryover_dismissed");
    await client.query(`update user_settings set plan_carryover_dismissed = '2026-12-14'`);
    expect(await rows(`select to_char(plan_carryover_dismissed, 'YYYY-MM-DD') as d from user_settings`)).toEqual([{ d: "2026-12-14" }]);
  });

  it("creates the table with its columns, defaults, keys and indexes", async () => {
    await migrateAll();
    const columns = await rows<{ column_name: string; data_type: string; is_nullable: string; column_default: string | null }>(
      `select column_name, data_type, is_nullable, column_default from information_schema.columns where table_name = 'plan_entry' order by ordinal_position`,
    );
    expect(columns.map((c) => [c.column_name, c.data_type, c.is_nullable])).toEqual([
      ["id", "uuid", "NO"],
      ["user_id", "text", "NO"],
      ["week_start", "date", "NO"],
      ["item_id", "text", "YES"],
      ["title", "text", "YES"],
      ["day", "smallint", "YES"],
      ["note", "text", "YES"],
      ["done_at", "timestamp with time zone", "YES"],
      ["moved_to_week", "date", "YES"],
      ["source", "text", "NO"],
      ["created_at", "timestamp with time zone", "NO"],
      ["updated_at", "timestamp with time zone", "NO"],
    ]);
    expect(Object.fromEntries(columns.filter((c) => c.column_default !== null).map((c) => [c.column_name, c.column_default]))).toEqual({
      id: "gen_random_uuid()",
      source: "'app'::text",
      created_at: "now()",
      updated_at: "now()",
    });
    expect(await rows(`select conname, pg_get_constraintdef(oid) as def from pg_constraint where conrelid = 'plan_entry'::regclass and contype in ('f', 'u', 'p') order by conname`)).toEqual([
      { conname: "plan_entry_pkey", def: "PRIMARY KEY (id)" },
      { conname: "plan_entry_user_id_user_id_fk", def: 'FOREIGN KEY (user_id) REFERENCES "user"(id) ON DELETE CASCADE' },
    ]);
    expect(await rows(`select indexname, indexdef from pg_indexes where tablename = 'plan_entry' and indexname <> 'plan_entry_pkey' order by indexname`)).toEqual([
      { indexname: "plan_entry_user_week_idx", indexdef: expect.stringContaining("USING btree (user_id, week_start)") },
      { indexname: "plan_entry_user_week_item_idx", indexdef: expect.stringMatching(/^CREATE UNIQUE INDEX .* USING btree \(user_id, week_start, item_id\) WHERE \(item_id IS NOT NULL\)$/) },
    ]);
  });

  it("refuses entries that break the field rules, and accepts the limits", async () => {
    await migrateAll();
    await addUser("u", OTHER_GITHUB_ID);
    const cases: [Record<string, unknown>, string][] = [
      // Weeks are Mondays from 3 Jan 2000 to 27 Dec 2100.
      [{ week_start: "2026-12-15" }, "plan_entry_week_start"],
      [{ week_start: "1999-12-27" }, "plan_entry_week_start"],
      [{ week_start: "2101-01-03" }, "plan_entry_week_start"],
      // An item or a task, never both or neither.
      [{ item_id: "l1-1" }, "plan_entry_kind"],
      [{ title: null }, "plan_entry_kind"],
      [{ title: null, item_id: "L1-1" }, "plan_entry_item_id"],
      [{ title: null, item_id: `l${"1".repeat(64)}` }, "plan_entry_item_id"],
      [{ title: "" }, "plan_entry_title_length"],
      [{ title: "t".repeat(121) }, "plan_entry_title_length"],
      [{ day: 0 }, "plan_entry_day"],
      [{ day: 8 }, "plan_entry_day"],
      [{ note: "" }, "plan_entry_note_length"],
      [{ note: "n".repeat(301) }, "plan_entry_note_length"],
      // An item's tick is its progress, never the entry's.
      [{ title: null, item_id: "l1-1", done_at: "2026-12-14T08:00:00Z" }, "plan_entry_done_task"],
      [{ moved_to_week: "2026-12-14" }, "plan_entry_moved_to_week"],
      [{ moved_to_week: "2026-12-07" }, "plan_entry_moved_to_week"],
      [{ moved_to_week: "2026-12-22" }, "plan_entry_moved_to_week"],
      [{ source: "admin" }, "plan_entry_source"],
      [{ user_id: "nobody" }, "plan_entry_user_id_user_id_fk"],
    ];
    for (const [values, constraint] of cases) expect(await insertInto("plan_entry", { ...ENTRY, ...values }), JSON.stringify(values).slice(0, 80)).toBe(constraint);
    await insertEntry({ title: "t".repeat(120), day: 7, note: "n".repeat(300), done_at: "2026-12-20T08:00:00Z", moved_to_week: "2026-12-21", source: "claude", week_start: "2000-01-03" });
    await insertEntry({ title: null, item_id: `l${"1".repeat(63)}`, day: 1, week_start: "2100-12-27" });
    await insertEntry();
    expect(await rows(`select source, day, note, done_at, moved_to_week from plan_entry where title = 'A made-up task'`)).toEqual([{ source: "app", day: null, note: null, done_at: null, moved_to_week: null }]);
  });

  it("plans an item once per week and person; tasks may repeat; another week or person may plan the same item", async () => {
    await migrateAll();
    await addUser("u", OTHER_GITHUB_ID);
    await addUser("v", "900000000003");
    await insertEntry({ title: null, item_id: "l1-1" });
    expect(await insertInto("plan_entry", { ...ENTRY, title: null, item_id: "l1-1" })).toBe("plan_entry_user_week_item_idx");
    await insertEntry({ title: null, item_id: "l1-1", week_start: "2026-12-21" });
    await insertEntry({ title: null, item_id: "l1-1", user_id: "v" });
    await insertEntry();
    await insertEntry();
    expect(await rows(`select count(*)::int as n from plan_entry`)).toEqual([{ n: 5 }]);
  });

  it("deletes a person's entries with their account; other people's stay", async () => {
    await migrateAll();
    await addUser("u", OTHER_GITHUB_ID);
    await addUser("v", "900000000003");
    await insertEntry();
    await insertEntry({ title: null, item_id: "l1-1" });
    await insertEntry({ user_id: "v", title: "V's task" });
    await client.query(`delete from "user" where id = 'u'`);
    expect(await rows(`select user_id, title from plan_entry`)).toEqual([{ user_id: "v", title: "V's task" }]);
  });

  it("keeps working for code from before 0013: its writes never name the table or the new columns", async () => {
    await migrateAll();
    await addUser("u", OTHER_GITHUB_ID);
    await addUser("the-owner", OWNER_GITHUB_ID);
    // What lib/settings-db.ts did before M12: a section switch, the owner's row, reading the choices.
    await client.query(`insert into "user_settings" ("user_id", "show_log", "updated_at") values ('u', true, now()) on conflict ("user_id") do update set "show_log" = true, "updated_at" = now()`);
    await client.query(
      `insert into "user_settings" ("user_id", "show_reading", "show_scaler", "show_certs", "show_projects", "show_career", "show_jobs", "show_log", "scaler_unlocked_at", "updated_at") values ('the-owner', true, true, true, true, true, true, true, now(), now()) on conflict ("user_id") do nothing`,
    );
    expect(await rows(`select "show_log", "show_career" from "user_settings" where "user_id" = 'u'`)).toEqual([{ show_log: true, show_career: false }]);
    // Deleting an account, as lib/settings.ts does, with plan entries in place.
    await insertEntry();
    await client.query(`with gone as (delete from "user" where id = 'u' returning status) insert into admin_audit (action, details) select 'account_deleted', jsonb_build_object('status', gone.status) from gone`);
    expect(await rows(`select action from admin_audit`)).toEqual([{ action: "account_deleted" }]);
    expect(await rows(`select count(*)::int as n from plan_entry`)).toEqual([{ n: 0 }]);
  });

  it("needs no owner check", async () => {
    await addUser("u", OTHER_GITHUB_ID);
    const query = async (text: string, params?: unknown[]) => rows(text, params);
    expect(await checkBeforeMigrate(query, {}, journal)).toEqual({ ok: true, checked: false });
  });

  it("has only the table, the columns, the key, the indexes, one check, and the owner's switch (one guarded update)", () => {
    const text = readFileSync(path.join(MIGRATIONS, `${TAG}.sql`), "utf8");
    const statements = text
      .split("--> statement-breakpoint")
      .map((s) => s.replace(/^\s*--.*$/gm, "").trim())
      .filter(Boolean);
    expect(statements.map((s) => s.split(/\s+/).slice(0, 3).join(" "))).toEqual([
      'CREATE TABLE "plan_entry"',
      'ALTER TABLE "user_settings"',
      'ALTER TABLE "user_settings"',
      'ALTER TABLE "plan_entry"',
      'CREATE INDEX "plan_entry_user_week_idx"',
      'CREATE UNIQUE INDEX',
      'ALTER TABLE "user_settings"',
      'UPDATE "user_settings" SET',
    ]);
    expect(statements[1]).toBe(`ALTER TABLE "user_settings" ADD COLUMN "show_plan" boolean DEFAULT false NOT NULL;`);
    expect(statements[2]).toBe(`ALTER TABLE "user_settings" ADD COLUMN "plan_carryover_dismissed" date;`);
    expect(statements[3]).toBe(`ALTER TABLE "plan_entry" ADD CONSTRAINT "plan_entry_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;`);
    expect(statements.slice(0, 7).some((s) => /^\s*(insert|update|delete|drop)\b/im.test(s))).toBe(false);
    expect(text).not.toMatch(/\bDROP\b|\bRENAME\b|ALTER COLUMN/i);
    // The one data statement: only show_plan, only with exactly one user, in one snapshot.
    expect(statements[7]).toBe(`UPDATE "user_settings" SET "show_plan" = true\nWHERE (SELECT count(*) FROM "user") = 1 AND "user_id" IN (SELECT "id" FROM "user");`);
    expect(statements[7].match(/\b(INSERT|UPDATE|DELETE)\b/g)).toEqual(["UPDATE"]);
  });

  it("records itself as the migrator does: the file's SHA-256 and its journal time, after 0012", async () => {
    const entry = journal.entries.find((e) => e.tag === TAG)!;
    const previous = journal.entries[journal.entries.indexOf(entry) - 1];
    expect(previous.tag).toMatch(/^0012_/);
    expect(entry.when).toBeGreaterThan(previous.when);
    await migrateAll();
    const hash = createHash("sha256").update(readFileSync(path.join(MIGRATIONS, `${TAG}.sql`)).toString()).digest("hex");
    const recorded = await rows<{ hash: string; created_at: string }>(`select hash, created_at::text from drizzle.__drizzle_migrations where created_at = $1`, [entry.when]);
    expect(recorded).toEqual([{ hash, created_at: String(entry.when) }]);
    await migrateAll();
    expect(await rows(`select count(*)::int as n from drizzle.__drizzle_migrations`)).toEqual([{ n: journal.entries.length }]);
  });
});
