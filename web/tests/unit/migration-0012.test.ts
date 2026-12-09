// Migration 0012 (M11 welcome tour: user_settings.tour_seen_at and tour_banner_dismissed_at, and the
// app_setting `tour_cutoff`) on a database that already holds data, as production does: migrate a
// fresh in-memory PGlite to 0011, add made-up rows, apply the rest, and check nothing that was there
// changed (apart from the new columns and the one new app_setting row). Then that everyone who had
// an account counts as having seen the tour, with or without a settings row, and that the "New"
// banner date stays null for them; that an account made afterwards starts with both dates null and
// counts as not seen; that writes made the way code from before 0012 makes them still work; that
// `npm run db:migrate`'s owner check has nothing to ask; and that the record the migrator writes is
// the one the release notes give.
import { createHash } from "node:crypto";
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { effectiveTourSeenAt } from "@/lib/tour";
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

async function addUser(id: string, githubId: string, createdAt: string | null = "2026-11-25T08:00:00Z") {
  await client.query(`insert into "user" (id, name, email, email_verified, created_at, updated_at) values ($1, 'Test User', $2, true, coalesce($3::timestamptz, now()), now())`, [id, `${id}@example.com`, createdAt]);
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

const SETTINGS_BEFORE =
  "user_id, show_reading, show_scaler, show_certs, show_projects, show_career, show_jobs, show_log, current_focus, scaler_unlocked_at, scaler_attempts, scaler_attempts_since, weekly_goal, time_zone, updated_at";

async function fingerprint() {
  return {
    users: await rows(`select * from "user" order by id`),
    accounts: await rows(`select * from account order by id`),
    progress: await rows(`select * from progress order by user_id, item_id`),
    events: await rows(`select * from progress_event order by id`),
    // Without the new columns, which every row gains.
    settings: await rows(`select ${SETTINGS_BEFORE} from user_settings order by user_id`),
    permissions: await rows(`select * from user_permission order by user_id, permission`),
    audit: await rows(`select * from admin_audit order by id`),
    // Without the one new key.
    appSettings: await rows(`select * from app_setting where key <> 'tour_cutoff' order by key`),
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

/** The cut-off the migration wrote, and the database's clock just after the migration. */
async function cutoffRow() {
  return rows<{ value: string; updated_by: string | null }>(`select value, updated_by from app_setting where key = 'tour_cutoff'`);
}

/** Whether a user counts as having seen the tour, as the app works it out (lib/settings-db.ts readTourFacts + lib/tour.ts). */
async function seenAt(userId: string): Promise<Date | null> {
  const [u] = await rows<{ created_at: Date; seen: Date | null; cutoff: string | null }>(
    `select u.created_at, s.tour_seen_at as seen, (select value from app_setting where key = 'tour_cutoff') as cutoff from "user" u left join user_settings s on s.user_id = u.id where u.id = $1`,
    [userId],
  );
  return effectiveTourSeenAt(u.seen, u.created_at, u.cutoff);
}

describe("migration 0012", () => {
  it("applies on top of 0011 with existing data and changes none of it", async () => {
    await seedExisting();
    const before = await fingerprint();
    await migrateAll();
    expect(await fingerprint()).toEqual(before);
  });

  it("marks every existing settings row seen at the migration's time, and leaves every banner date null", async () => {
    await seedExisting();
    const [{ before }] = await rows<{ before: Date }>(`select now() as before`);
    await migrateAll();
    const [{ after }] = await rows<{ after: Date }>(`select now() as after`);
    const settings = await rows<{ user_id: string; tour_seen_at: Date | null; tour_banner_dismissed_at: Date | null }>(`select user_id, tour_seen_at, tour_banner_dismissed_at from user_settings order by user_id`);
    expect(settings.map((r) => [r.user_id, r.tour_banner_dismissed_at])).toEqual([
      ["the-owner", null],
      ["with-row", null],
    ]);
    for (const r of settings) {
      expect(r.tour_seen_at!.getTime()).toBeGreaterThanOrEqual(before.getTime());
      expect(r.tour_seen_at!.getTime()).toBeLessThanOrEqual(after.getTime());
    }
    // The same transaction: one time for every row.
    expect(settings[0].tour_seen_at!.getTime()).toBe(settings[1].tour_seen_at!.getTime());
  });

  it("writes the cut-off once, as an ISO time in UTC (to the millisecond) of the migration, by nobody", async () => {
    await seedExisting();
    await migrateAll();
    const [{ seen }] = await rows<{ seen: Date }>(`select tour_seen_at as seen from user_settings where user_id = 'with-row'`);
    const cut = await cutoffRow();
    expect(cut).toEqual([{ value: expect.stringMatching(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/), updated_by: null }]);
    // The rows' now(), cut to the millisecond.
    expect(Date.parse(cut[0].value)).toBe(Math.floor(seen.getTime()));
    // Applying again changes nothing (drizzle skips it; the insert would keep the first value anyway).
    await migrateAll();
    expect(await cutoffRow()).toEqual(cut);
  });

  it("counts every account from before it as seen: with a settings row, without one, and once a later save makes the row", async () => {
    await seedExisting();
    await migrateAll();
    const [{ value }] = await cutoffRow();
    for (const id of ["the-owner", "with-row", "no-row"]) expect(await seenAt(id), id).not.toBeNull();
    expect((await seenAt("no-row"))!.toISOString()).toBe(value);
    // The person without a row saves something for the first time after the release: the new row
    // has no tour_seen_at, but the account is still from before the cut-off.
    await client.query(`insert into "user_settings" ("user_id", "show_jobs", "updated_at") values ('no-row', true, now()) on conflict ("user_id") do update set "show_jobs" = true, "updated_at" = now()`);
    expect(await rows(`select tour_seen_at, tour_banner_dismissed_at from user_settings where user_id = 'no-row'`)).toEqual([{ tour_seen_at: null, tour_banner_dismissed_at: null }]);
    expect((await seenAt("no-row"))!.toISOString()).toBe(value);
  });

  it("creates no settings rows", async () => {
    await seedExisting();
    await migrateAll();
    expect(await rows(`select user_id from user_settings order by user_id`)).toEqual([{ user_id: "the-owner" }, { user_id: "with-row" }]);
  });

  it("starts an account made afterwards with both dates null, so it counts as not seen", async () => {
    await seedExisting();
    await migrateAll();
    await addUser("new-person", "900000000004", null);
    expect(await seenAt("new-person")).toBeNull();
    await client.query(`insert into user_settings (user_id) values ('new-person')`);
    expect(await rows(`select tour_seen_at, tour_banner_dismissed_at from user_settings where user_id = 'new-person'`)).toEqual([{ tour_seen_at: null, tour_banner_dismissed_at: null }]);
    expect(await seenAt("new-person")).toBeNull();
  });

  it("on an empty database (a fresh install) still writes the cut-off, so the first account is new", async () => {
    await migrateAll();
    expect(await cutoffRow()).toHaveLength(1);
    await addUser("first", OWNER_GITHUB_ID, null);
    expect(await seenAt("first")).toBeNull();
  });

  it("adds two nullable timestamptz columns with no default, last in the table", async () => {
    await migrateAll();
    const columns = await rows<{ column_name: string; data_type: string; is_nullable: string; column_default: string | null }>(
      `select column_name, data_type, is_nullable, column_default from information_schema.columns where table_name = 'user_settings' order by ordinal_position`,
    );
    expect(columns.slice(-2)).toEqual([
      { column_name: "tour_seen_at", data_type: "timestamp with time zone", is_nullable: "YES", column_default: null },
      { column_name: "tour_banner_dismissed_at", data_type: "timestamp with time zone", is_nullable: "YES", column_default: null },
    ]);
  });

  it("allows the one new app_setting key and still refuses any other; the cap's rule is unchanged", async () => {
    await migrateAll();
    expect(await violation(`insert into app_setting (key, value) values ('anything', 'x')`)).toBe("app_setting_key");
    expect(await violation(`update app_setting set value = '1001' where key = 'user_cap'`)).toBe("app_setting_user_cap");
    expect(await violation(`update app_setting set value = $1 where key = 'tour_cutoff'`, ["x".repeat(513)])).toBe("app_setting_value_length");
    expect(
      await rows(`select pg_get_constraintdef(oid) as def from pg_constraint where conname = 'app_setting_key'`),
    ).toEqual([{ def: "CHECK ((key = ANY (ARRAY['user_cap'::text, 'scaler_code_hash'::text, 'tour_cutoff'::text])))" }]);
  });

  it("keeps working for code from before 0012: its writes never name the new columns or key", async () => {
    await migrateAll();
    await addUser("u", OTHER_GITHUB_ID, null);
    await addUser("the-owner", OWNER_GITHUB_ID);
    // What lib/settings-db.ts did before M11: a section switch, the owner's row, reading the choices.
    await client.query(`insert into "user_settings" ("user_id", "show_log", "updated_at") values ('u', true, now()) on conflict ("user_id") do update set "show_log" = true, "updated_at" = now()`);
    await client.query(
      `insert into "user_settings" ("user_id", "show_reading", "show_scaler", "show_certs", "show_projects", "show_career", "show_jobs", "show_log", "scaler_unlocked_at", "updated_at") values ('the-owner', true, true, true, true, true, true, true, now(), now()) on conflict ("user_id") do nothing`,
    );
    expect(await rows(`select "show_log", "show_career" from "user_settings" where "user_id" = 'u'`)).toEqual([{ show_log: true, show_career: false }]);
    // The admin pages' cap and access code, as before.
    await client.query(`insert into "app_setting" ("key", "value", "updated_by", "updated_at") values ('user_cap', '120', 'the-owner', now()) on conflict ("key") do update set "value" = excluded."value"`);
    await client.query(`insert into "app_setting" ("key", "value", "updated_by", "updated_at") values ('scaler_code_hash', 'made-up-hash', 'the-owner', now()) on conflict ("key") do update set "value" = excluded."value"`);
    expect(await rows(`select key from app_setting order by key`)).toEqual([{ key: "scaler_code_hash" }, { key: "tour_cutoff" }, { key: "user_cap" }]);
    // Deleting an account takes its row with it.
    await client.query(`delete from "user" where id = 'u'`);
    expect(await rows(`select user_id from user_settings`)).toEqual([{ user_id: "the-owner" }]);
  });

  it("needs no owner check", async () => {
    await addUser("u", OTHER_GITHUB_ID);
    const query = async (text: string, params?: unknown[]) => rows(text, params);
    expect(await checkBeforeMigrate(query, {}, journal)).toEqual({ ok: true, checked: false });
  });

  it("has the two columns, the wider key check, and two data statements: the settings update and the cut-off insert", () => {
    const text = readFileSync(path.join(MIGRATIONS, `${TAG}.sql`), "utf8");
    const statements = text
      .split("--> statement-breakpoint")
      .map((s) => s.replace(/^\s*--.*$/gm, "").trim())
      .filter(Boolean);
    expect(statements).toEqual([
      `ALTER TABLE "app_setting" DROP CONSTRAINT "app_setting_key";`,
      `ALTER TABLE "user_settings" ADD COLUMN "tour_seen_at" timestamp with time zone;`,
      `ALTER TABLE "user_settings" ADD COLUMN "tour_banner_dismissed_at" timestamp with time zone;`,
      `ALTER TABLE "app_setting" ADD CONSTRAINT "app_setting_key" CHECK ("app_setting"."key" IN ('user_cap', 'scaler_code_hash', 'tour_cutoff'));`,
      `UPDATE "user_settings" SET "tour_seen_at" = now() WHERE "tour_seen_at" IS NULL;`,
      `INSERT INTO "app_setting" ("key", "value") VALUES ('tour_cutoff', to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')) ON CONFLICT ("key") DO NOTHING;`,
    ]);
    // The only DROP is the key check, put back wider in the same file. Nothing renamed, no column changed or removed.
    expect(text.match(/\bDROP\b/g)).toHaveLength(1);
    expect(text).not.toMatch(/\bRENAME\b|ALTER COLUMN|DROP COLUMN|DROP TABLE|\bDELETE\b|TRUNCATE/i);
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
