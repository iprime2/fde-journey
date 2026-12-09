// Migration 0010 (M9: progress.starred_at, progress.started_at and the check
// progress_started_not_done) on a database that already holds data, as production does: migrate a
// fresh in-memory PGlite to 0009, add made-up rows, apply the rest, and check nothing that was there
// changed and every row has neither time. Then the new columns and check, that writes made the way
// code from before 0010 makes them still work, that `npm run db:migrate`'s owner check has nothing
// to ask, and that the record the migrator writes is the one docs/M9-ROLLOUT.md gives.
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
const TAG = "0010_m9_stars_in_progress";
/** Made-up GitHub ids. */
const OWNER_GITHUB_ID = "900000000001";
const OTHER_GITHUB_ID = "900000000002";
/** Every progress column before 0010, in table order (0002 added user_id last). */
const OLD_COLUMNS = ["item_id", "done", "note", "link", "done_at", "updated_at", "user_id"];

let root: string;
let before0010: string;
beforeAll(() => {
  root = mkdtempSync(path.join(tmpdir(), "fde-migration-0010-"));
  const index = journal.entries.findIndex((e) => e.tag === TAG);
  expect(index).toBe(10);
  before0010 = path.join(root, "before-0010");
  mkdirSync(path.join(before0010, "meta"), { recursive: true });
  const entries = journal.entries.slice(0, index);
  for (const e of entries) copyFileSync(path.join(MIGRATIONS, `${e.tag}.sql`), path.join(before0010, `${e.tag}.sql`));
  writeFileSync(path.join(before0010, "meta", "_journal.json"), JSON.stringify({ ...journal, entries }));
});
afterAll(() => rmSync(root, { recursive: true, force: true }));

let client: PGlite;
beforeEach(async () => {
  client = new PGlite();
  await migrate(drizzle({ client }), { migrationsFolder: before0010 });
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
    // Named columns: 0010 adds two, which aren't there before.
    progress: await rows(`select ${OLD_COLUMNS.join(", ")} from progress order by user_id, item_id`),
    events: await rows(`select * from progress_event order by id`),
    // Without show_log and current_focus, which migration 0011 (M10, applied after this one here) adds.
    settings: (await rows(`select * from user_settings order by user_id`)).map((row) => Object.fromEntries(Object.entries(row).filter(([column]) => !["show_log", "current_focus", "tour_seen_at", "tour_banner_dismissed_at"].includes(column)))),
    permissions: await rows(`select * from user_permission order by user_id, permission`),
    audit: await rows(`select * from admin_audit order by id`),
    appSettings: await rows(`select * from app_setting where key <> 'tour_cutoff' order by key`),
    content: await rows(`select * from content_item order by id`),
    suggestions: await rows(`select * from content_suggestion order by id`),
    notifications: await rows(`select * from notification order by id`),
    seen: await rows(`select * from user_notification_state order by user_id`),
    pushes: await rows(`select * from push_subscription order by id`),
    tokens: await rows(`select * from export_token order by id`),
    jobs: await rows(`select * from job_application order by id`),
    jobEvents: await rows(`select * from job_application_event order by id`),
  };
}

describe("migration 0010", () => {
  it("applies on top of 0009 with existing data and changes none of it; no row is starred or in progress", async () => {
    await addUser("the-owner", OWNER_GITHUB_ID);
    await addUser("u", OTHER_GITHUB_ID);
    await client.query(`insert into progress (user_id, item_id, done, note, link, done_at, updated_at) values
      ('the-owner', 'l1-1', true, 'Made-up note.', 'https://example.com/x', '2026-11-26T08:00:00Z', '2026-11-26T08:00:00Z'),
      ('the-owner', 'l1-2', false, '', '', null, '2026-11-27T08:00:00Z'),
      ('u', 'l1-2', true, '', '', '2026-12-02T08:00:00Z', '2026-12-02T08:00:00Z')`);
    await client.query(`insert into progress_event (user_id, item_id, kind, at) values ('u', 'l1-2', 'done', '2026-12-02T08:00:00Z')`);
    await client.query(`insert into user_settings (user_id, show_reading, weekly_goal, time_zone, show_jobs) values ('the-owner', true, 8, 'Europe/London', true)`);
    await client.query(`insert into job_application (user_id, company, role) values ('u', 'Example Corp', 'Made-up Engineer')`);
    const before = await fingerprint();
    await migrateAll();
    expect(await fingerprint()).toEqual(before);
    expect(await rows(`select count(*)::int as n from progress where starred_at is not null or started_at is not null`)).toEqual([{ n: 0 }]);
    expect(await rows(`select count(*)::int as n from progress`)).toEqual([{ n: 3 }]);
  });

  it("adds two nullable timestamptz columns with no default, after the old ones", async () => {
    await migrateAll();
    expect(await rows(`select column_name, data_type, is_nullable, column_default from information_schema.columns where table_name = 'progress' and column_name in ('starred_at', 'started_at') order by ordinal_position`)).toEqual([
      { column_name: "starred_at", data_type: "timestamp with time zone", is_nullable: "YES", column_default: null },
      { column_name: "started_at", data_type: "timestamp with time zone", is_nullable: "YES", column_default: null },
    ]);
    const columns = await rows<{ column_name: string }>(`select column_name from information_schema.columns where table_name = 'progress' order by ordinal_position`);
    expect(columns.map((c) => c.column_name)).toEqual([...OLD_COLUMNS, "starred_at", "started_at"]);
  });

  it("refuses a done row with a start time (check progress_started_not_done), and accepts every other mix", async () => {
    await migrateAll();
    await addUser("u", OTHER_GITHUB_ID);
    expect(await violation(`insert into progress (user_id, item_id, done, done_at, started_at) values ('u', 'l1-1', true, now(), now())`)).toBe("progress_started_not_done");
    await client.query(`insert into progress (user_id, item_id, started_at, starred_at) values ('u', 'l1-1', now(), now())`);
    // Ticking without clearing the start time is refused; clearing it in the same update is fine.
    expect(await violation(`update progress set done = true, done_at = now() where user_id = 'u' and item_id = 'l1-1'`)).toBe("progress_started_not_done");
    await client.query(`update progress set done = true, done_at = now(), started_at = null where user_id = 'u' and item_id = 'l1-1'`);
    // A done item keeps its star.
    expect(await rows(`select done, started_at, starred_at is not null as starred from progress`)).toEqual([{ done: true, started_at: null, starred: true }]);
    expect(await violation(`update progress set started_at = now() where user_id = 'u'`)).toBe("progress_started_not_done");
    expect(await rows(`select pg_get_constraintdef(oid) as def from pg_constraint where conname = 'progress_started_not_done'`)).toEqual([
      { def: expect.stringMatching(/NOT done\) OR \(started_at IS NULL\)/) },
    ]);
  });

  it("keeps working for code from before 0010: its writes and reads never name the columns", async () => {
    await migrateAll();
    await addUser("u", OTHER_GITHUB_ID);
    // What lib/progress-db.ts did before M9: the upsert with its event, in one statement.
    const save = (done: boolean) =>
      client.query(
        `with up as (
          insert into "progress" ("user_id", "item_id", "done", "done_at", "updated_at") values ('u', 'l1-1', $1, case when $1 then now() end, now())
          on conflict ("user_id", "item_id") do update set "done" = excluded."done", "done_at" = excluded."done_at", "updated_at" = excluded."updated_at"
          where "progress"."user_id" = 'u' and "progress"."done" is distinct from excluded."done"
          returning "progress".*, (xmax = 0) as inserted
        ) insert into "progress_event" ("user_id", "item_id", "kind", "at") select up.user_id, up.item_id, case when up.done then 'done' else 'undone' end, now() from up`,
        [done],
      );
    await save(true);
    await save(false);
    await client.query(`insert into progress (user_id, item_id, note) values ('u', 'l1-2', 'Made-up note.') on conflict (user_id, item_id) do update set note = excluded.note`);
    expect(await rows(`select item_id, done, note, starred_at, started_at from progress order by item_id`)).toEqual([
      { item_id: "l1-1", done: false, note: "", starred_at: null, started_at: null },
      { item_id: "l1-2", done: false, note: "Made-up note.", starred_at: null, started_at: null },
    ]);
    expect(await rows(`select kind from progress_event order by id`)).toEqual([{ kind: "done" }, { kind: "undone" }]);
  });

  it("goes with the user when the account is deleted", async () => {
    await migrateAll();
    await addUser("u", OTHER_GITHUB_ID);
    await addUser("v", "900000000003");
    await client.query(`insert into progress (user_id, item_id, starred_at, started_at) values ('u', 'l1-1', now(), now()), ('v', 'l1-1', now(), null)`);
    await client.query(`delete from "user" where id = 'u'`);
    expect(await rows(`select user_id, started_at from progress`)).toEqual([{ user_id: "v", started_at: null }]);
  });

  it("needs no owner check", async () => {
    await addUser("u", OTHER_GITHUB_ID);
    const query = async (text: string, params?: unknown[]) => rows(text, params);
    expect(await checkBeforeMigrate(query, {}, journal)).toEqual({ ok: true, checked: false });
  });

  it("only adds the columns and the check: no data statements", () => {
    const text = readFileSync(path.join(MIGRATIONS, `${TAG}.sql`), "utf8");
    const statements = text
      .split("--> statement-breakpoint")
      .map((s) => s.replace(/^\s*--.*$/gm, "").trim())
      .filter(Boolean);
    expect(statements).toEqual([
      `ALTER TABLE "progress" ADD COLUMN "starred_at" timestamp with time zone;`,
      `ALTER TABLE "progress" ADD COLUMN "started_at" timestamp with time zone;`,
      `ALTER TABLE "progress" ADD CONSTRAINT "progress_started_not_done" CHECK (NOT "progress"."done" OR "progress"."started_at" IS NULL);`,
    ]);
  });

  it("records itself as the migrator does: the file's SHA-256 and its journal time, after 0009, as docs/M9-ROLLOUT.md gives them", async () => {
    const entry = journal.entries.find((e) => e.tag === TAG)!;
    const previous = journal.entries.find((e) => e.tag === "0009_m8a_job_applications")!;
    expect(entry.when).toBeGreaterThan(previous.when);
    await migrateAll();
    const hash = createHash("sha256").update(readFileSync(path.join(MIGRATIONS, `${TAG}.sql`)).toString()).digest("hex");
    const recorded = await rows<{ hash: string; created_at: string }>(`select hash, created_at::text from drizzle.__drizzle_migrations where created_at = $1`, [entry.when]);
    expect(recorded).toEqual([{ hash, created_at: String(entry.when) }]);
    // The rollout notes give the same values, so the statements there record exactly this.
    const rollout = readFileSync(path.join(process.cwd(), "docs", "M9-ROLLOUT.md"), "utf8");
    expect(rollout).toContain(hash);
    expect(rollout).toContain(String(entry.when));
    // A second run applies nothing.
    await migrateAll();
    expect(await rows(`select count(*)::int as n from drizzle.__drizzle_migrations`)).toEqual([{ n: journal.entries.length }]);
  });
});
