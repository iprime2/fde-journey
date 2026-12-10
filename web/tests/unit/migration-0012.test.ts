// Migration 0012 (M11 welcome tour: the user_tour table) on a database that already holds data, as
// production does: migrate a fresh in-memory PGlite to 0011, add made-up rows, apply the rest, and
// check nothing that was there changed. Then that every account that existed gets a user_tour row
// marked seen (banner date null), with or without a settings row, and no settings rows are made;
// that an account made afterwards has no row (not seen); the table's shape, key and cascade; that
// writes made the way code from before 0012 makes them still work; that `npm run db:migrate`'s
// owner check has nothing to ask; and that the record the migrator writes is the one the release
// notes give.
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
const TAG = "0012_m11_tour";
/** Made-up GitHub ids. */
const OWNER_GITHUB_ID = "900000000001";
const OTHER_GITHUB_ID = "900000000002";

let root: string;
let before0012: string;
beforeAll(() => {
  root = mkdtempSync(path.join(tmpdir(), "fde-migration-0012-"));
  const index = journal.entries.findIndex((e) => e.tag === TAG);
  expect(index).toBe(12);
  before0012 = path.join(root, "before-0012");
  mkdirSync(path.join(before0012, "meta"), { recursive: true });
  const entries = journal.entries.slice(0, index);
  for (const e of entries) copyFileSync(path.join(MIGRATIONS, `${e.tag}.sql`), path.join(before0012, `${e.tag}.sql`));
  writeFileSync(path.join(before0012, "meta", "_journal.json"), JSON.stringify({ ...journal, entries }));
});
afterAll(() => rmSync(root, { recursive: true, force: true }));

let client: PGlite;
beforeEach(async () => {
  client = new PGlite();
  await migrate(drizzle({ client }), { migrationsFolder: before0012 });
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
    progress: await rows(`select * from progress order by user_id, item_id`),
    events: await rows(`select * from progress_event order by id`),
    // Without show_plan and plan_carryover_dismissed (0013), which a later migration adds to every row.
    settings: (await rows(`select * from user_settings order by user_id`)).map((row) => Object.fromEntries(Object.entries(row).filter(([column]) => !["show_plan", "plan_carryover_dismissed"].includes(column)))),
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
  };
}

async function seedExisting() {
  await addUser("the-owner", OWNER_GITHUB_ID);
  await addUser("with-row", OTHER_GITHUB_ID);
  await addUser("no-row", "900000000003");
  await addUser("waiting", "900000000004");
  await client.query(`update "user" set status = 'waitlisted', waitlisted_at = now() where id = 'waiting'`);
  await client.query(`insert into progress (user_id, item_id, done, note, link, done_at) values ('the-owner', 'l1-1', true, 'Made-up note.', 'https://example.com/x', '2026-11-26T08:00:00Z')`);
  await client.query(`insert into progress_event (user_id, item_id, kind, at) values ('the-owner', 'l1-1', 'done', '2026-11-26T08:00:00Z')`);
  await client.query(
    `insert into user_settings (user_id, show_reading, show_scaler, show_certs, show_projects, show_career, show_jobs, show_log, scaler_unlocked_at, weekly_goal, time_zone, current_focus, updated_at) values ('the-owner', true, true, true, true, true, true, true, '2026-11-26T08:00:00Z', 8, 'Europe/London', 'A made-up focus', '2026-11-27T08:00:00Z')`,
  );
  await client.query(`insert into user_settings (user_id, show_projects, updated_at) values ('with-row', true, '2026-11-28T08:00:00Z')`);
  await client.query(`insert into app_setting (key, value) values ('scaler_code_hash', 'made-up-hash')`);
  await client.query(`insert into export_token (user_id, token_hash) values ('the-owner', $1)`, ["0".repeat(64)]);
  await client.query(`insert into learning_topic (user_id, name, first_learned, next_revision) values ('the-owner', 'Made-up topic', '2026-12-01', '2026-12-04')`);
}

const tourRows = () => rows<{ user_id: string; seen_at: Date | null; banner_dismissed_at: Date | null }>(`select user_id, seen_at, banner_dismissed_at from user_tour order by user_id`);

describe("migration 0012", () => {
  it("applies on top of 0011 with existing data and changes none of it; no settings rows are made", async () => {
    await seedExisting();
    const before = await fingerprint();
    await migrateAll();
    expect(await fingerprint()).toEqual(before);
    expect(await rows(`select user_id from user_settings order by user_id`)).toEqual([{ user_id: "the-owner" }, { user_id: "with-row" }]);
  });

  it("marks every existing account seen at the migration's time, with or without a settings row, and leaves every banner date null", async () => {
    await seedExisting();
    const [{ before }] = await rows<{ before: Date }>(`select now() as before`);
    await migrateAll();
    const [{ after }] = await rows<{ after: Date }>(`select now() as after`);
    const tour = await tourRows();
    expect(tour.map((r) => [r.user_id, r.banner_dismissed_at])).toEqual([
      ["no-row", null],
      ["the-owner", null],
      ["waiting", null],
      ["with-row", null],
    ]);
    for (const r of tour) {
      expect(r.seen_at!.getTime()).toBeGreaterThanOrEqual(before.getTime());
      expect(r.seen_at!.getTime()).toBeLessThanOrEqual(after.getTime());
    }
    // One statement: one time for everyone.
    expect(new Set(tour.map((r) => r.seen_at!.getTime())).size).toBe(1);
  });

  it("on an empty database (a fresh install) makes no rows", async () => {
    await migrateAll();
    expect(await tourRows()).toEqual([]);
  });

  it("gives an account made afterwards no row (not seen), and its first row has both dates null by default", async () => {
    await seedExisting();
    await migrateAll();
    await addUser("new-person", "900000000005");
    expect(await rows(`select count(*)::int as n from user_tour where user_id = 'new-person'`)).toEqual([{ n: 0 }]);
    await client.query(`insert into user_tour (user_id) values ('new-person')`);
    expect(await rows(`select seen_at, banner_dismissed_at from user_tour where user_id = 'new-person'`)).toEqual([{ seen_at: null, banner_dismissed_at: null }]);
  });

  it("creates the table: a text user id that is the key and refers to the user, two nullable timestamptz with no default", async () => {
    await migrateAll();
    expect(
      await rows(`select column_name, data_type, is_nullable, column_default from information_schema.columns where table_name = 'user_tour' order by ordinal_position`),
    ).toEqual([
      { column_name: "user_id", data_type: "text", is_nullable: "NO", column_default: null },
      { column_name: "seen_at", data_type: "timestamp with time zone", is_nullable: "YES", column_default: null },
      { column_name: "banner_dismissed_at", data_type: "timestamp with time zone", is_nullable: "YES", column_default: null },
    ]);
    expect(await rows(`select conname, pg_get_constraintdef(oid) as def from pg_constraint where conrelid = 'user_tour'::regclass and contype in ('p', 'f') order by conname`)).toEqual([
      { conname: "user_tour_pkey", def: "PRIMARY KEY (user_id)" },
      { conname: "user_tour_user_id_user_id_fk", def: 'FOREIGN KEY (user_id) REFERENCES "user"(id) ON DELETE CASCADE' },
    ]);
    expect(await violation(`insert into user_tour (user_id) values ('nobody')`)).toBe("user_tour_user_id_user_id_fk");
  });

  it("keeps one row per person, goes with the account, and leaves other people's rows alone", async () => {
    await seedExisting();
    await migrateAll();
    expect(await violation(`insert into user_tour (user_id) values ('with-row')`)).toBe("user_tour_pkey");
    await client.query(`delete from "user" where id = 'with-row'`);
    expect((await tourRows()).map((r) => r.user_id)).toEqual(["no-row", "the-owner", "waiting"]);
  });

  it("keeps working for code from before 0012: its writes never name the new table", async () => {
    await migrateAll();
    await addUser("u", OTHER_GITHUB_ID);
    await addUser("the-owner", OWNER_GITHUB_ID);
    // What lib/settings-db.ts did before M11: a section switch, the owner's row, reading the choices.
    await client.query(`insert into "user_settings" ("user_id", "show_log", "updated_at") values ('u', true, now()) on conflict ("user_id") do update set "show_log" = true, "updated_at" = now()`);
    await client.query(
      `insert into "user_settings" ("user_id", "show_reading", "show_scaler", "show_certs", "show_projects", "show_career", "show_jobs", "show_log", "scaler_unlocked_at", "updated_at") values ('the-owner', true, true, true, true, true, true, true, now(), now()) on conflict ("user_id") do nothing`,
    );
    expect(await rows(`select "show_log", "show_career" from "user_settings" where "user_id" = 'u'`)).toEqual([{ show_log: true, show_career: false }]);
    // Deleting an account, as lib/settings.ts does, with a tour row in place.
    await client.query(`insert into user_tour (user_id, seen_at) values ('u', now())`);
    await client.query(`with gone as (delete from "user" where id = 'u' returning status) insert into admin_audit (action, details) select 'account_deleted', jsonb_build_object('status', gone.status) from gone`);
    expect(await rows(`select action from admin_audit`)).toEqual([{ action: "account_deleted" }]);
    expect(await tourRows()).toEqual([]);
  });

  it("needs no owner check", async () => {
    await addUser("u", OTHER_GITHUB_ID);
    const query = async (text: string, params?: unknown[]) => rows(text, params);
    expect(await checkBeforeMigrate(query, {}, journal)).toEqual({ ok: true, checked: false });
  });

  it("is purely additive: one new table, its key, and one insert into it", () => {
    const text = readFileSync(path.join(MIGRATIONS, `${TAG}.sql`), "utf8");
    const statements = text
      .split("--> statement-breakpoint")
      .map((s) => s.replace(/^\s*--.*$/gm, "").trim())
      .filter(Boolean);
    expect(statements).toEqual([
      `CREATE TABLE "user_tour" (\n\t"user_id" text PRIMARY KEY NOT NULL,\n\t"seen_at" timestamp with time zone,\n\t"banner_dismissed_at" timestamp with time zone\n);`,
      `ALTER TABLE "user_tour" ADD CONSTRAINT "user_tour_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;`,
      `INSERT INTO "user_tour" ("user_id", "seen_at") SELECT "id", now() FROM "user";`,
    ]);
    expect(text).not.toMatch(/\bDROP\b|\bRENAME\b|ALTER COLUMN|DELETE\s+FROM|\bUPDATE\s+"|TRUNCATE|user_settings"|app_setting/i);
  });

  it("records itself as the migrator does: the file's SHA-256 and its journal time, after 0011", async () => {
    const entry = journal.entries.find((e) => e.tag === TAG)!;
    const previous = journal.entries[journal.entries.indexOf(entry) - 1];
    expect(previous.tag).toMatch(/^0011_/);
    expect(entry.when).toBeGreaterThan(previous.when);
    await migrateAll();
    const hash = createHash("sha256").update(readFileSync(path.join(MIGRATIONS, `${TAG}.sql`)).toString()).digest("hex");
    const recorded = await rows<{ hash: string; created_at: string }>(`select hash, created_at::text from drizzle.__drizzle_migrations where created_at = $1`, [entry.when]);
    expect(recorded).toEqual([{ hash, created_at: String(entry.when) }]);
    await migrateAll();
    expect(await rows(`select count(*)::int as n from drizzle.__drizzle_migrations`)).toEqual([{ n: journal.entries.length }]);
  });
});
