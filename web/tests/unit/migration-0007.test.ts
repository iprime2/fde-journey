// Migration 0007 (M5c: user_settings.time_zone) on a database that already holds data, as
// production does: migrate a fresh in-memory PGlite to 0006, add made-up rows, apply the rest, and
// check nothing that was there changed. Then the new column's check constraint, that writes made the
// way code from before 0007 makes them still work, that `npm run db:migrate`'s owner check has
// nothing to ask, and that the record the migrator writes is the one the release notes give.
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
const TAG = "0007_m5c_time_zone";
/** Made-up GitHub ids. */
const OWNER_GITHUB_ID = "900000000001";
const OTHER_GITHUB_ID = "900000000002";
/** Every user_settings column before 0007, in table order. */
const OLD_COLUMNS = ["user_id", "show_reading", "show_scaler", "show_certs", "show_projects", "show_career", "scaler_unlocked_at", "scaler_attempts", "scaler_attempts_since", "updated_at", "weekly_goal"];

let root: string;
let before0007: string;
beforeAll(() => {
  root = mkdtempSync(path.join(tmpdir(), "fde-migration-0007-"));
  const index = journal.entries.findIndex((e) => e.tag === TAG);
  expect(index).toBe(7);
  before0007 = path.join(root, "before-0007");
  mkdirSync(path.join(before0007, "meta"), { recursive: true });
  const entries = journal.entries.slice(0, index);
  for (const e of entries) copyFileSync(path.join(MIGRATIONS, `${e.tag}.sql`), path.join(before0007, `${e.tag}.sql`));
  writeFileSync(path.join(before0007, "meta", "_journal.json"), JSON.stringify({ ...journal, entries }));
});
afterAll(() => rmSync(root, { recursive: true, force: true }));

let client: PGlite;
beforeEach(async () => {
  client = new PGlite();
  await migrate(drizzle({ client }), { migrationsFolder: before0007 });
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
    // Named columns: 0010 (M9) adds starred_at and started_at, which aren't there before.
    progress: await rows(`select user_id, item_id, done, note, link, done_at, updated_at from progress order by user_id, item_id`),
    events: await rows(`select * from progress_event order by id`),
    // Named columns: 0007 adds time_zone, which isn't there before.
    settings: await rows(`select ${OLD_COLUMNS.join(", ")} from user_settings order by user_id`),
    permissions: await rows(`select * from user_permission order by user_id, permission`),
    audit: await rows(`select * from admin_audit order by id`),
    appSettings: await rows(`select * from app_setting where key <> 'tour_cutoff' order by key`),
    content: await rows(`select * from content_item order by id`),
    notifications: await rows(`select * from notification order by id`),
    seen: await rows(`select * from user_notification_state order by user_id`),
    pushes: await rows(`select * from push_subscription order by id`),
    tokens: await rows(`select * from export_token order by id`),
  };
}

describe("migration 0007", () => {
  it("applies on top of 0006 with existing data and changes none of it; every existing row has no zone (India)", async () => {
    await addUser("the-owner", OWNER_GITHUB_ID);
    await addUser("u", OTHER_GITHUB_ID);
    await client.query(`insert into progress (user_id, item_id, done, note, link, done_at) values
      ('the-owner', 'l1-1', true, 'Made-up note.', 'https://example.com/x', '2026-11-26T08:00:00Z'),
      ('u', 'l1-2', true, '', '', '2026-12-02T08:00:00Z')`);
    await client.query(`insert into progress_event (user_id, item_id, kind, at) values ('u', 'l1-2', 'done', '2026-12-02T08:00:00Z')`);
    await client.query(`insert into user_settings (user_id, show_reading, show_scaler, show_certs, show_projects, show_career, scaler_unlocked_at, weekly_goal) values ('the-owner', true, true, true, true, true, '2026-11-26T08:00:00Z', 8)`);
    await client.query(`insert into user_settings (user_id, show_projects, scaler_attempts, scaler_attempts_since) values ('u', true, 2, '2026-12-01T08:00:00Z')`);
    await client.query(`insert into user_notification_state (user_id, seen_at) values ('u', '2026-12-03T08:00:00Z')`);
    await client.query(`insert into admin_audit (actor_user_id, action, details) values ('the-owner', 'cap_changed', '{"from":100,"to":120}')`);
    const before = await fingerprint();
    await migrateAll();
    expect(await fingerprint()).toEqual(before);
    expect(await rows(`select user_id, time_zone from user_settings order by user_id`)).toEqual([
      { user_id: "the-owner", time_zone: null },
      { user_id: "u", time_zone: null },
    ]);
  });

  it("adds a nullable text column with no default, last in the table (later migrations add theirs after it)", async () => {
    await migrateAll();
    expect(await rows(`select column_name, data_type, is_nullable, column_default from information_schema.columns where table_name = 'user_settings' and column_name = 'time_zone'`)).toEqual([
      { column_name: "time_zone", data_type: "text", is_nullable: "YES", column_default: null },
    ]);
    const columns = await rows<{ column_name: string }>(`select column_name from information_schema.columns where table_name = 'user_settings' order by ordinal_position`);
    expect(columns.map((c) => c.column_name).slice(0, OLD_COLUMNS.length + 1)).toEqual([...OLD_COLUMNS, "time_zone"]);
    // Migration 0009 (M8a) adds show_jobs after it, then 0011 (M10) show_log and current_focus, then 0012 (M11) the tour's two dates.
    expect(columns.map((c) => c.column_name).slice(OLD_COLUMNS.length + 1)).toEqual(["show_jobs", "show_log", "current_focus", "tour_seen_at", "tour_banner_dismissed_at"]);
  });

  it("refuses an empty name or one over 64 characters (check user_settings_time_zone), and accepts zone names and null", async () => {
    await migrateAll();
    await addUser("u", OTHER_GITHUB_ID);
    for (const bad of ["", "x".repeat(65)]) {
      expect(await violation(`insert into user_settings (user_id, time_zone) values ('u', $1)`, [bad])).toBe("user_settings_time_zone");
    }
    await client.query(`insert into user_settings (user_id, time_zone) values ('u', 'Europe/London')`);
    expect(await violation(`update user_settings set time_zone = '' where user_id = 'u'`)).toBe("user_settings_time_zone");
    for (const good of ["America/Argentina/Buenos_Aires", null, "x".repeat(64), "Asia/Kolkata"]) {
      await client.query(`update user_settings set time_zone = $1 where user_id = 'u'`, [good]);
      expect(await rows(`select time_zone from user_settings`)).toEqual([{ time_zone: good }]);
    }
    expect(await rows(`select pg_get_constraintdef(oid) as def from pg_constraint where conname = 'user_settings_time_zone'`)).toEqual([
      { def: expect.stringMatching(/time_zone IS NULL\) OR \(\(char_length\(time_zone\) >= 1\) AND \(char_length\(time_zone\) <= 64\)\)/) },
    ]);
  });

  it("keeps working for code from before 0007: its writes and reads never name the column", async () => {
    await migrateAll();
    await addUser("u", OTHER_GITHUB_ID);
    // What lib/settings-db.ts did before M5c: section upserts, the weekly goal, the access-code tries.
    await client.query(`insert into user_settings (user_id, show_projects, updated_at) values ('u', true, now()) on conflict (user_id) do update set show_projects = true, updated_at = now()`);
    await client.query(`insert into user_settings (user_id, weekly_goal, updated_at) values ('u', 8, now()) on conflict (user_id) do update set weekly_goal = 8, updated_at = now()`);
    await client.query(`update user_settings set scaler_attempts = scaler_attempts + 1, scaler_attempts_since = now() where user_id = 'u'`);
    expect(await rows(`select show_projects, weekly_goal, time_zone from user_settings where user_id = 'u'`)).toEqual([{ show_projects: true, weekly_goal: 8, time_zone: null }]);
  });

  it("goes with the user when the account is deleted", async () => {
    await migrateAll();
    await addUser("u", OTHER_GITHUB_ID);
    await addUser("v", "900000000003");
    await client.query(`insert into user_settings (user_id, time_zone) values ('u', 'Europe/London'), ('v', 'Asia/Tokyo')`);
    await client.query(`delete from "user" where id = 'u'`);
    expect(await rows(`select user_id, time_zone from user_settings`)).toEqual([{ user_id: "v", time_zone: "Asia/Tokyo" }]);
  });

  it("needs no owner check", async () => {
    await addUser("u", OTHER_GITHUB_ID);
    const query = async (text: string, params?: unknown[]) => rows(text, params);
    expect(await checkBeforeMigrate(query, {}, journal)).toEqual({ ok: true, checked: false });
  });

  it("only adds the column and its check: no data statements", () => {
    const text = readFileSync(path.join(MIGRATIONS, `${TAG}.sql`), "utf8");
    const statements = text
      .split("--> statement-breakpoint")
      .map((s) => s.replace(/^\s*--.*$/gm, "").trim())
      .filter(Boolean);
    expect(statements).toEqual([
      `ALTER TABLE "user_settings" ADD COLUMN "time_zone" text;`,
      `ALTER TABLE "user_settings" ADD CONSTRAINT "user_settings_time_zone" CHECK ("user_settings"."time_zone" IS NULL OR char_length("user_settings"."time_zone") BETWEEN 1 AND 64);`,
    ]);
  });

  it("records itself as the migrator does: the file's SHA-256 and its journal time, after 0006", async () => {
    const entry = journal.entries.find((e) => e.tag === TAG)!;
    const previous = journal.entries.find((e) => e.tag === "0006_m5b_weekly_goal")!;
    expect(entry.when).toBeGreaterThan(previous.when);
    await migrateAll();
    const hash = createHash("sha256").update(readFileSync(path.join(MIGRATIONS, `${TAG}.sql`)).toString()).digest("hex");
    // Its own row (later migrations are recorded after it).
    const recorded = await rows<{ hash: string; created_at: string }>(`select hash, created_at::text from drizzle.__drizzle_migrations where created_at = $1`, [entry.when]);
    expect(recorded).toEqual([{ hash, created_at: String(entry.when) }]);
    // A second run applies nothing.
    await migrateAll();
    expect(await rows(`select count(*)::int as n from drizzle.__drizzle_migrations`)).toEqual([{ n: journal.entries.length }]);
  });
});
