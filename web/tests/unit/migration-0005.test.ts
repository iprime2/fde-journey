// Migration 0005 (M6b: push_subscription) on a database that already holds data, as production
// does: migrate a fresh in-memory PGlite to 0004, add made-up rows (M6a content and notifications
// included), apply the rest, and check nothing that was there changed. Then the new table's
// constraints and cascade, and that `npm run db:migrate`'s owner check has nothing to ask for 0005.
import { randomBytes } from "node:crypto";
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
const TAG = "0005_m6b_push_subscription";
/** Made-up GitHub ids. */
const OWNER_GITHUB_ID = "900000000001";
const OTHER_GITHUB_ID = "900000000002";

let root: string;
let before0005: string;
beforeAll(() => {
  root = mkdtempSync(path.join(tmpdir(), "fde-migration-0005-"));
  const index = journal.entries.findIndex((e) => e.tag === TAG);
  expect(index).toBe(5);
  before0005 = path.join(root, "before-0005");
  mkdirSync(path.join(before0005, "meta"), { recursive: true });
  const entries = journal.entries.slice(0, index);
  for (const e of entries) copyFileSync(path.join(MIGRATIONS, `${e.tag}.sql`), path.join(before0005, `${e.tag}.sql`));
  writeFileSync(path.join(before0005, "meta", "_journal.json"), JSON.stringify({ ...journal, entries }));
});
afterAll(() => rmSync(root, { recursive: true, force: true }));

let client: PGlite;
beforeEach(async () => {
  client = new PGlite();
  await migrate(drizzle({ client }), { migrationsFolder: before0005 });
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
    // Named columns: 0006 adds weekly_goal, which isn't there before.
    settings: await rows(`select user_id, show_reading, show_scaler, show_certs, show_projects, show_career, scaler_unlocked_at, scaler_attempts, scaler_attempts_since, updated_at from user_settings order by user_id`),
    permissions: await rows(`select * from user_permission order by user_id, permission`),
    audit: await rows(`select * from admin_audit order by id`),
    appSettings: await rows(`select * from app_setting where key <> 'tour_cutoff' order by key`),
    content: await rows(`select * from content_item order by id`),
    notifications: await rows(`select * from notification order by id`),
    // Named columns: 0005 adds push_test_at, which isn't there before.
    seen: await rows(`select user_id, seen_at from user_notification_state order by user_id`),
  };
}

/** Made-up, well-formed key material: 65 bytes starting 0x04, and 16 bytes. */
const P256DH = Buffer.concat([Buffer.from([0x04]), randomBytes(64)]).toString("base64url");
const AUTH = randomBytes(16).toString("base64url");
const insertSub = (cols: Record<string, unknown>) => {
  const row = { user_id: "u", endpoint: `https://fcm.googleapis.com/fcm/send/made-up-${randomBytes(4).toString("hex")}`, p256dh: P256DH, auth: AUTH, label: "Chrome on Mac", ...cols };
  const keys = Object.keys(row);
  return client.query(`insert into push_subscription (${keys.map((k) => `"${k}"`).join(", ")}) values (${keys.map((_, i) => `$${i + 1}`).join(", ")})`, Object.values(row));
};

describe("migration 0005", () => {
  it("applies on top of 0004 with existing data and changes none of it", async () => {
    await addUser("the-owner", OWNER_GITHUB_ID);
    await addUser("u", OTHER_GITHUB_ID);
    await client.query(`insert into progress (user_id, item_id, done, note, link, done_at) values
      ('the-owner', 'l1-1', true, 'Made-up note.', 'https://example.com/x', '2026-11-26T08:00:00Z'),
      ('u', 'xp1', true, '', '', '2026-12-02T08:00:00Z')`);
    await client.query(`insert into progress_event (user_id, item_id, kind, at) values ('u', 'xp1', 'done', '2026-12-02T08:00:00Z')`);
    await client.query(`insert into user_settings (user_id, show_projects) values ('u', true)`);
    await client.query(`insert into user_permission (user_id, permission, granted_by) values ('u', 'content.manage', 'the-owner')`);
    await client.query(`insert into content_item (id, kind, week, title, url, by_line, why, status, created_by, published_at) values ('xp1', 'paper', '2026-12-07', 'Made-up paper', 'https://example.com/p', 'Example', 'Made-up reason.', 'published', 'u', '2026-12-01T08:00:00Z')`);
    await client.query(`insert into notification (content_item_id, title) values ('xp1', 'New reading: Made-up paper')`);
    await client.query(`insert into user_notification_state (user_id, seen_at) values ('u', '2026-12-03T08:00:00Z')`);
    await client.query(`insert into admin_audit (actor_user_id, action, details) values ('u', 'content_published', '{"itemId":"xp1"}')`);
    const before = await fingerprint();
    await migrateAll();
    expect(await fingerprint()).toEqual(before);
    expect(await rows(`select count(*)::int as n from push_subscription`)).toEqual([{ n: 0 }]);
    // The existing notification state keeps its seen time and has no test notice yet.
    expect(await rows(`select user_id, push_test_at from user_notification_state`)).toEqual([{ user_id: "u", push_test_at: null }]);
  });

  it("lets user_notification_state hold a test notice's time without a seen time", async () => {
    await migrateAll();
    await addUser("u", OTHER_GITHUB_ID);
    await client.query(`insert into user_notification_state (user_id, push_test_at) values ('u', now())`);
    expect(await rows(`select seen_at from user_notification_state`)).toEqual([{ seen_at: null }]);
    expect(await rows(`select column_name from information_schema.columns where table_name = 'push_subscription' order by ordinal_position`)).toEqual(
      ["id", "user_id", "endpoint", "p256dh", "auth", "label", "created_at", "last_success_at"].map((column_name) => ({ column_name })),
    );
    await client.query(`delete from "user" where id = 'u'`);
    expect(await rows(`select count(*)::int as n from user_notification_state`)).toEqual([{ n: 0 }]);
  });

  it("guards push subscriptions with constraints", async () => {
    await migrateAll();
    await addUser("u", OTHER_GITHUB_ID);
    await insertSub({});
    const id = (await rows<{ id: string }>(`select id from push_subscription`))[0].id;
    expect(id).toMatch(/^[0-9a-f-]{36}$/);
    const endpoint = (await rows<{ endpoint: string }>(`select endpoint from push_subscription`))[0].endpoint;
    expect(await violation(`insert into push_subscription (user_id, endpoint, p256dh, auth, label) values ('u', $1, $2, $3, 'x')`, [endpoint, P256DH, AUTH])).toBe("push_subscription_endpoint_idx");
    const fail = async (cols: Record<string, unknown>) => {
      try {
        await insertSub(cols);
      } catch (error) {
        return (error as { constraint?: string }).constraint;
      }
      return "accepted";
    };
    expect(await fail({ endpoint: "http://fcm.googleapis.com/fcm/send/x" })).toBe("push_subscription_endpoint_https");
    expect(await fail({ endpoint: "https://fcm.googleapis.com/a b" })).toBe("push_subscription_endpoint_https");
    expect(await fail({ endpoint: `https://fcm.googleapis.com/${"a".repeat(2048)}` })).toBe("push_subscription_endpoint_length");
    expect(await fail({ endpoint: `https://fcm.googleapis.com/${"a".repeat(2048 - 27)}` })).toBe("accepted");
    expect(await fail({ p256dh: `${P256DH}=` })).toBe("push_subscription_p256dh_format");
    expect(await fail({ p256dh: P256DH.slice(1) })).toBe("push_subscription_p256dh_format");
    expect(await fail({ auth: `${AUTH}A` })).toBe("push_subscription_auth_format");
    expect(await fail({ auth: AUTH.replace(/.$/, "+") })).toBe("push_subscription_auth_format");
    expect(await fail({ label: "" })).toBe("push_subscription_label_length");
    expect(await fail({ label: "x".repeat(61) })).toBe("push_subscription_label_length");
    expect(await fail({ user_id: "nobody" })).toBe("push_subscription_user_id_user_id_fk");
    expect(await rows(`select indexname from pg_indexes where tablename = 'push_subscription' order by indexname`)).toEqual([
      { indexname: "push_subscription_endpoint_idx" },
      { indexname: "push_subscription_pkey" },
      { indexname: "push_subscription_user_idx" },
    ]);
  });

  it("deletes a user's subscriptions with the user", async () => {
    await migrateAll();
    await addUser("u", OTHER_GITHUB_ID);
    await addUser("v", "900000000003");
    await insertSub({});
    await insertSub({ user_id: "v" });
    await client.query(`delete from "user" where id = 'u'`);
    expect(await rows(`select user_id from push_subscription`)).toEqual([{ user_id: "v" }]);
  });

  it("needs no owner check", async () => {
    await addUser("u", OTHER_GITHUB_ID);
    const query = async (text: string, params?: unknown[]) => rows(text, params);
    expect(await checkBeforeMigrate(query, {}, journal)).toEqual({ ok: true, checked: false });
  });

  it("only creates the table, its foreign key and indexes, and widens user_notification_state: no data statements", () => {
    const text = readFileSync(path.join(MIGRATIONS, `${TAG}.sql`), "utf8");
    const statements = text
      .split("--> statement-breakpoint")
      .map((s) => s.replace(/^\s*--.*$/gm, "").trim())
      .filter(Boolean);
    expect(statements).toEqual([
      expect.stringMatching(/^CREATE TABLE "push_subscription" \(/),
      `ALTER TABLE "user_notification_state" ALTER COLUMN "seen_at" DROP NOT NULL;`,
      `ALTER TABLE "user_notification_state" ADD COLUMN "push_test_at" timestamp with time zone;`,
      expect.stringMatching(/^ALTER TABLE "push_subscription" ADD CONSTRAINT "push_subscription_user_id_user_id_fk" FOREIGN KEY/),
      expect.stringMatching(/^CREATE UNIQUE INDEX "push_subscription_endpoint_idx"/),
      expect.stringMatching(/^CREATE INDEX "push_subscription_user_idx"/),
    ]);
  });
});
