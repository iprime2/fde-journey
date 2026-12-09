// Migration 0004 (M6a: admin-added content and notifications) on a database that already holds
// data, as production does: migrate a fresh in-memory PGlite to 0003, add made-up rows, apply the
// rest, and check nothing that was there changed. Then the new tables' constraints, and that
// `npm run db:migrate`'s owner check has nothing to ask for 0004.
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
const TAG = "0004_m6a_content_notifications";
/** Made-up GitHub ids. */
const OWNER_GITHUB_ID = "900000000001";
const OTHER_GITHUB_ID = "900000000002";

let root: string;
let before0004: string;
beforeAll(() => {
  root = mkdtempSync(path.join(tmpdir(), "fde-migration-0004-"));
  const index = journal.entries.findIndex((e) => e.tag === TAG);
  expect(index).toBe(4);
  before0004 = path.join(root, "before-0004");
  mkdirSync(path.join(before0004, "meta"), { recursive: true });
  const entries = journal.entries.slice(0, index);
  for (const e of entries) copyFileSync(path.join(MIGRATIONS, `${e.tag}.sql`), path.join(before0004, `${e.tag}.sql`));
  writeFileSync(path.join(before0004, "meta", "_journal.json"), JSON.stringify({ ...journal, entries }));
});
afterAll(() => rmSync(root, { recursive: true, force: true }));

let client: PGlite;
beforeEach(async () => {
  client = new PGlite();
  await migrate(drizzle({ client }), { migrationsFolder: before0004 });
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

/** Everything existing users have, as plain rows. */
async function fingerprint() {
  return {
    users: await rows(`select * from "user" order by id`),
    // Named columns: 0010 (M9) adds starred_at and started_at, which aren't there before.
    progress: await rows(`select user_id, item_id, done, note, link, done_at, updated_at from progress order by user_id, item_id`),
    events: await rows(`select * from progress_event order by id`),
    // Named columns: 0006 adds weekly_goal, which isn't there before.
    settings: await rows(`select user_id, show_reading, show_scaler, show_certs, show_projects, show_career, scaler_unlocked_at, scaler_attempts, scaler_attempts_since, updated_at from user_settings order by user_id`),
    permissions: await rows(`select * from user_permission order by user_id, permission`),
    audit: await rows(`select * from admin_audit order by id`),
    appSettings: await rows(`select * from app_setting where key <> 'tour_cutoff' order by key`),
  };
}

describe("migration 0004", () => {
  it("applies on top of 0003 with existing data and changes none of it", async () => {
    await addUser("the-owner", OWNER_GITHUB_ID);
    await addUser("u", OTHER_GITHUB_ID);
    await client.query(`insert into progress (user_id, item_id, done, note, link, done_at) values
      ('the-owner', 'l1-1', true, 'Made-up note.', 'https://example.com/x', '2026-11-26T08:00:00Z'),
      ('the-owner', 'pp1', false, '', '', null),
      ('u', 'r1-1-1', true, '', '', '2026-11-27T08:00:00Z')`);
    await client.query(`insert into progress_event (user_id, item_id, kind, at) values ('the-owner', 'l1-1', 'done', '2026-11-26T08:00:00Z'), ('u', 'r1-1-1', 'done', '2026-11-27T08:00:00Z')`);
    await client.query(`insert into user_settings (user_id, show_projects) values ('u', true)`);
    await client.query(`insert into user_permission (user_id, permission, granted_by) values ('u', 'audit.view', 'the-owner')`);
    await client.query(`insert into admin_audit (actor_user_id, action, target_user_id, details) values ('the-owner', 'admin_added', 'u', '{"gave":["audit.view"]}')`);
    const before = await fingerprint();
    await migrateAll();
    expect(await fingerprint()).toEqual(before);
    for (const table of ["content_item", "notification", "user_notification_state"]) expect(await rows(`select count(*)::int as n from ${table}`)).toEqual([{ n: 0 }]);
    // The widened checks accept the new names.
    await client.query(`insert into user_permission (user_id, permission) values ('u', 'content.manage')`);
    for (const action of ["content_added", "content_updated", "content_published", "content_hidden", "content_unhidden"]) {
      await client.query(`insert into admin_audit (actor_user_id, action, details) values ('u', $1, '{"itemId":"xp1"}')`, [action]);
    }
    expect(await violation(`insert into user_permission (user_id, permission) values ('u', 'content.delete')`)).toBe("user_permission_permission");
    expect(await violation(`insert into admin_audit (action) values ('content_deleted')`)).toBe("admin_audit_action");
  });

  it("guards content items with constraints", async () => {
    await migrateAll();
    const insert = (cols: Record<string, unknown>) => {
      const row = { title: "Made-up title", url: "https://example.com/x", ...cols };
      const keys = Object.keys(row);
      return violation(`insert into content_item (${keys.map((k) => `"${k}"`).join(", ")}) values (${keys.map((_, i) => `$${i + 1}`).join(", ")})`, Object.values(row));
    };
    const paper = { id: "xp1", kind: "paper", week: "2026-12-07" };
    const resource = { id: "xr1-2-1", kind: "resource", task_id: "l1-2", resource_type: "video", level: "beginner" };
    expect(await insert({ ...paper, id: "pp1" })).toBe("content_item_id_format");
    expect(await insert({ ...paper, id: "xp0" })).toBe("content_item_id_format");
    // An unknown kind breaks two checks; Postgres names whichever it tests first.
    expect(await insert({ ...paper, kind: "video" })).toMatch(/^content_item_(id_)?kind$/);
    expect(await insert({ ...paper, status: "deleted" })).toBe("content_item_status");
    expect(await insert({ ...paper, id: "xb1" })).toBe("content_item_id_kind");
    expect(await insert({ ...resource, task_id: null })).toBe("content_item_task");
    expect(await insert({ ...paper, task_id: "l1-2" })).toBe("content_item_task");
    expect(await insert({ ...resource, task_id: "l1-3" })).toBe("content_item_task_format");
    expect(await insert({ ...resource, id: "xr1-22-1" })).toBe("content_item_task_format");
    expect(await insert({ ...paper, week: null })).toBe("content_item_week");
    expect(await insert({ id: "xb1", kind: "book", week: "2026-12-07" })).toBe("content_item_week");
    expect(await insert({ ...paper, week: "2026-12-08" })).toBe("content_item_week_monday");
    expect(await insert({ ...paper, url: "http://example.com" })).toBe("content_item_url_https");
    expect(await insert({ ...paper, url: "https://exa mple.com" })).toBe("content_item_url_https");
    expect(await insert({ ...paper, url: `https://example.com/${"a".repeat(2000)}` })).toBe("content_item_url_length");
    expect(await insert({ ...paper, title: "" })).toBe("content_item_title_length");
    expect(await insert({ ...paper, title: "t".repeat(201) })).toBe("content_item_title_length");
    expect(await insert({ ...paper, by_line: "b".repeat(121) })).toBe("content_item_by_length");
    expect(await insert({ ...paper, why: "w".repeat(601) })).toBe("content_item_why_length");
    expect(await insert({ ...resource, length: "l".repeat(41) })).toBe("content_item_length_length");
    expect(await insert({ ...resource, resource_type: "podcast" })).toBe("content_item_resource_type");
    expect(await insert({ ...resource, level: "expert" })).toBe("content_item_level");
    expect(await insert({ ...resource, level: null })).toBe("content_item_resource_fields");
    expect(await insert({ ...paper, resource_type: "video" })).toBe("content_item_resource_fields");
    expect(await insert({ ...paper, status: "published" })).toBe("content_item_published_at");
    // Good rows go in.
    await client.query(`insert into content_item (id, kind, week, title, url) values ('xp1', 'paper', '2026-12-07', 'Made-up', 'https://example.com/p')`);
    await client.query(`insert into content_item (id, kind, task_id, title, url, resource_type, level, length, status, published_at) values ('xr1-2-1', 'resource', 'l1-2', 'Made-up', 'https://example.com/r', 'video', 'beginner', '5 min', 'published', now())`);
    await client.query(`insert into content_item (id, kind, title, url, status) values ('xb1', 'book', 'Made-up', 'https://example.com/b', 'hidden')`);
    // One notification per item.
    await client.query(`insert into notification (content_item_id, title) values ('xr1-2-1', 'New resource: Made-up')`);
    expect(await violation(`insert into notification (content_item_id, title) values ('xr1-2-1', 'Again')`)).toBe("notification_content_item_idx");
    expect(await violation(`insert into notification (content_item_id, title) values ('xp9', 'Nothing')`)).toBe("notification_content_item_id_content_item_id_fk");
    expect(await violation(`insert into notification (content_item_id, title) values ('xp1', '')`)).toBe("notification_title_length");
  });

  it("deleting a user keeps the items they added and removes their notification state", async () => {
    await addUser("admin", OWNER_GITHUB_ID);
    await migrateAll();
    await client.query(`insert into content_item (id, kind, week, title, url, created_by) values ('xp1', 'paper', '2026-12-07', 'Made-up', 'https://example.com/p', 'admin')`);
    await client.query(`insert into user_notification_state (user_id, seen_at) values ('admin', now())`);
    await client.query(`delete from "user" where id = 'admin'`);
    expect(await rows(`select id, created_by from content_item`)).toEqual([{ id: "xp1", created_by: null }]);
    expect(await rows(`select count(*)::int as n from user_notification_state`)).toEqual([{ n: 0 }]);
  });
});

describe("npm run db:migrate's check before 0004", () => {
  it("has nothing to ask: no OWNER_GITHUB_ID needed, whoever the only user is", async () => {
    await addUser("someone", OTHER_GITHUB_ID);
    await client.query(`insert into progress (user_id, item_id, done) values ('someone', 'l1-1', true)`);
    const query = async (text: string, params?: unknown[]) => rows(text, params);
    expect(await checkBeforeMigrate(query, {}, journal)).toEqual({ ok: true, checked: false });
    await migrateAll();
    expect(await checkBeforeMigrate(query, {}, journal)).toEqual({ ok: true, checked: false });
  });
});
