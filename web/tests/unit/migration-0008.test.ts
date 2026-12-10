// Migration 0008 (M6c: content_suggestion, two new audit actions) on a database that already holds
// data, as production does: migrate a fresh in-memory PGlite to 0007, add made-up rows, apply the
// rest, and check nothing that was there changed. Then the new table's columns, indexes, keys and
// check constraints, that writes made the way code from before 0008 makes them still work, that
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
const TAG = "0008_m6c_suggestions";
/** Made-up GitHub ids. */
const OWNER_GITHUB_ID = "900000000001";
const OTHER_GITHUB_ID = "900000000002";

let root: string;
let before0008: string;
beforeAll(() => {
  root = mkdtempSync(path.join(tmpdir(), "fde-migration-0008-"));
  const index = journal.entries.findIndex((e) => e.tag === TAG);
  expect(index).toBe(8);
  before0008 = path.join(root, "before-0008");
  mkdirSync(path.join(before0008, "meta"), { recursive: true });
  const entries = journal.entries.slice(0, index);
  for (const e of entries) copyFileSync(path.join(MIGRATIONS, `${e.tag}.sql`), path.join(before0008, `${e.tag}.sql`));
  writeFileSync(path.join(before0008, "meta", "_journal.json"), JSON.stringify({ ...journal, entries }));
});
afterAll(() => rmSync(root, { recursive: true, force: true }));

let client: PGlite;
beforeEach(async () => {
  client = new PGlite();
  await migrate(drizzle({ client }), { migrationsFolder: before0008 });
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

const LATER_SETTINGS = ["show_jobs", "show_log", "current_focus", "show_plan", "plan_carryover_dismissed"];

async function fingerprint() {
  return {
    users: await rows(`select * from "user" order by id`),
    // Named columns: 0010 (M9) adds starred_at and started_at, which aren't there before.
    progress: await rows(`select user_id, item_id, done, note, link, done_at, updated_at from progress order by user_id, item_id`),
    events: await rows(`select * from progress_event order by id`),
    // Without show_jobs (0009), show_log and current_focus (0011), and show_plan and
    // plan_carryover_dismissed (0013), which later migrations
    // (applied after this one here) add to every row.
    settings: (await rows(`select * from user_settings order by user_id`)).map((row) => Object.fromEntries(Object.entries(row).filter(([column]) => !LATER_SETTINGS.includes(column)))),
    permissions: await rows(`select * from user_permission order by user_id, permission`),
    audit: await rows(`select * from admin_audit order by id`),
    appSettings: await rows(`select * from app_setting order by key`),
    content: await rows(`select * from content_item order by id`),
    notifications: await rows(`select * from notification order by id`),
    seen: await rows(`select * from user_notification_state order by user_id`),
    pushes: await rows(`select * from push_subscription order by id`),
    tokens: await rows(`select * from export_token order by id`),
  };
}

/** A made-up waiting suggestion's columns, overridable. */
const SUGGESTION = { user_id: "u", kind: "book", task_id: null as string | null, title: "A made-up book", url: "https://example.com/book", by_line: "", why: "A made-up reason." };
async function insertSuggestion(values: Record<string, unknown> = {}) {
  const row = { ...SUGGESTION, ...values };
  const cols = Object.keys(row);
  const result = await client.query<{ id: string }>(
    `insert into content_suggestion (${cols.join(", ")}) values (${cols.map((_, i) => `$${i + 1}`).join(", ")}) returning id`,
    Object.values(row),
  );
  return result.rows[0].id;
}
const trySuggestion = (values: Record<string, unknown>) => {
  const row = { ...SUGGESTION, ...values };
  const cols = Object.keys(row);
  return violation(`insert into content_suggestion (${cols.join(", ")}) values (${cols.map((_, i) => `$${i + 1}`).join(", ")})`, Object.values(row));
};

describe("migration 0008", () => {
  it("applies on top of 0007 with existing data and changes none of it; the new table starts empty", async () => {
    await addUser("the-owner", OWNER_GITHUB_ID);
    await addUser("u", OTHER_GITHUB_ID);
    await client.query(`insert into progress (user_id, item_id, done, note, link, done_at) values
      ('the-owner', 'l1-1', true, 'Made-up note.', 'https://example.com/x', '2026-11-26T08:00:00Z'),
      ('u', 'xp1', true, '', '', '2026-12-02T08:00:00Z')`);
    await client.query(`insert into progress_event (user_id, item_id, kind, at) values ('u', 'xp1', 'done', '2026-12-02T08:00:00Z')`);
    await client.query(`insert into user_settings (user_id, show_projects, weekly_goal, time_zone) values ('u', true, 8, 'Europe/London')`);
    await client.query(`insert into user_permission (user_id, permission) values ('u', 'content.manage')`);
    await client.query(`insert into content_item (id, kind, week, title, url, by_line, why, status, created_by, published_at) values
      ('xp1', 'paper', '2026-12-07', 'A made-up paper', 'https://example.com/paper', 'Someone, 2026', 'Because.', 'published', 'u', '2026-12-01T08:00:00Z')`);
    await client.query(`insert into notification (content_item_id, title) values ('xp1', 'New reading: A made-up paper')`);
    await client.query(`insert into admin_audit (actor_user_id, action, details) values ('u', 'content_published', '{"itemId":"xp1","kind":"paper","title":"A made-up paper"}'), ('the-owner', 'cap_changed', '{"from":100,"to":120}')`);
    const before = await fingerprint();
    await migrateAll();
    expect(await fingerprint()).toEqual(before);
    expect(await rows(`select count(*)::int as n from content_suggestion`)).toEqual([{ n: 0 }]);
  });

  it("creates the table with its columns, defaults, keys and indexes", async () => {
    await migrateAll();
    const columns = await rows<{ column_name: string; data_type: string; is_nullable: string; column_default: string | null }>(
      `select column_name, data_type, is_nullable, column_default from information_schema.columns where table_name = 'content_suggestion' order by ordinal_position`,
    );
    expect(columns.map((c) => [c.column_name, c.data_type, c.is_nullable])).toEqual([
      ["id", "uuid", "NO"],
      ["user_id", "text", "NO"],
      ["kind", "text", "NO"],
      ["task_id", "text", "YES"],
      ["title", "text", "NO"],
      ["url", "text", "NO"],
      ["by_line", "text", "NO"],
      ["why", "text", "NO"],
      ["status", "text", "NO"],
      ["content_item_id", "text", "YES"],
      ["created_at", "timestamp with time zone", "NO"],
      ["decided_at", "timestamp with time zone", "YES"],
      ["decided_by", "text", "YES"],
    ]);
    const defaults = Object.fromEntries(columns.filter((c) => c.column_default !== null).map((c) => [c.column_name, c.column_default]));
    expect(defaults).toEqual({ id: "gen_random_uuid()", by_line: "''::text", status: "'waiting'::text", created_at: "now()" });
    const keys = await rows(
      `select conname, pg_get_constraintdef(oid) as def from pg_constraint where conrelid = 'content_suggestion'::regclass and contype = 'f' order by conname`,
    );
    expect(keys).toEqual([
      { conname: "content_suggestion_content_item_id_content_item_id_fk", def: "FOREIGN KEY (content_item_id) REFERENCES content_item(id) ON DELETE SET NULL" },
      { conname: "content_suggestion_decided_by_user_id_fk", def: 'FOREIGN KEY (decided_by) REFERENCES "user"(id) ON DELETE SET NULL' },
      { conname: "content_suggestion_user_id_user_id_fk", def: 'FOREIGN KEY (user_id) REFERENCES "user"(id) ON DELETE CASCADE' },
    ]);
    expect(await rows(`select indexname, indexdef from pg_indexes where tablename = 'content_suggestion' and indexname <> 'content_suggestion_pkey' order by indexname`)).toEqual([
      { indexname: "content_suggestion_status_created_idx", indexdef: expect.stringContaining("USING btree (status, created_at)") },
      { indexname: "content_suggestion_user_status_idx", indexdef: expect.stringContaining("USING btree (user_id, status)") },
    ]);
  });

  it("refuses rows that break the shared field rules, as content_item does (\"why\" is required here)", async () => {
    await migrateAll();
    await addUser("u", OTHER_GITHUB_ID);
    const cases: [Record<string, unknown>, string][] = [
      [{ kind: "video" }, "content_suggestion_kind"],
      [{ status: "maybe" }, "content_suggestion_status"],
      [{ kind: "resource", task_id: null }, "content_suggestion_task"],
      [{ kind: "book", task_id: "l1-1" }, "content_suggestion_task"],
      [{ kind: "resource", task_id: "l0-1" }, "content_suggestion_task_format"],
      [{ kind: "resource", task_id: "c1-1" }, "content_suggestion_task_format"],
      [{ url: "http://example.com/book" }, "content_suggestion_url_https"],
      [{ url: "https://example.com/has space" }, "content_suggestion_url_https"],
      [{ url: `https://example.com/${"a".repeat(2000)}` }, "content_suggestion_url_length"],
      [{ title: "" }, "content_suggestion_title_length"],
      [{ title: "t".repeat(201) }, "content_suggestion_title_length"],
      [{ by_line: "b".repeat(121) }, "content_suggestion_by_length"],
      [{ why: "" }, "content_suggestion_why_length"],
      [{ why: "w".repeat(601) }, "content_suggestion_why_length"],
    ];
    for (const [values, constraint] of cases) expect(await trySuggestion(values), JSON.stringify(values).slice(0, 80)).toBe(constraint);
    // The limits themselves are accepted.
    await insertSuggestion({ kind: "resource", task_id: "l12-34", title: "t".repeat(200), by_line: "b".repeat(120), why: "w".repeat(600), url: `https://example.com/${"a".repeat(1980)}` });
    expect(await rows(`select status, content_item_id, decided_at, decided_by from content_suggestion`)).toEqual([{ status: "waiting", content_item_id: null, decided_at: null, decided_by: null }]);
  });

  it("links an item exactly when accepted, and a decision time exactly when accepted or declined", async () => {
    await migrateAll();
    await addUser("u", OTHER_GITHUB_ID);
    await addUser("admin", "900000000003");
    await client.query(`insert into content_item (id, kind, title, url) values ('xb1', 'book', 'A made-up book', 'https://example.com/book')`);
    const decided = { decided_at: "2026-12-06T08:00:00Z", decided_by: "admin" };
    expect(await trySuggestion({ status: "accepted", ...decided })).toBe("content_suggestion_item");
    expect(await trySuggestion({ status: "waiting", content_item_id: "xb1" })).toBe("content_suggestion_item");
    expect(await trySuggestion({ status: "declined", content_item_id: "xb1", ...decided })).toBe("content_suggestion_item");
    expect(await trySuggestion({ status: "accepted", content_item_id: "xb1" })).toBe("content_suggestion_decided_at");
    expect(await trySuggestion({ status: "declined" })).toBe("content_suggestion_decided_at");
    expect(await trySuggestion({ status: "waiting", decided_at: decided.decided_at })).toBe("content_suggestion_decided_at");
    expect(await trySuggestion({ status: "withdrawn", decided_at: decided.decided_at })).toBe("content_suggestion_decided_at");
    expect(await trySuggestion({ status: "withdrawn", decided_by: "admin" })).toBe("content_suggestion_decided_by");
    expect(await trySuggestion({ content_item_id: "xb9", status: "accepted", ...decided })).toBe("content_suggestion_content_item_id_content_item_id_fk");
    // The good shapes, and a decided row whose admin was deleted (decided_by set null).
    await insertSuggestion({ status: "accepted", content_item_id: "xb1", ...decided });
    await insertSuggestion({ status: "declined", ...decided });
    await insertSuggestion({ status: "withdrawn" });
    await insertSuggestion({ status: "waiting" });
    await client.query(`delete from "user" where id = 'admin'`);
    expect(await rows(`select status, decided_by, decided_at is not null as decided from content_suggestion order by status`)).toEqual([
      { status: "accepted", decided_by: null, decided: true },
      { status: "declined", decided_by: null, decided: true },
      { status: "waiting", decided_by: null, decided: false },
      { status: "withdrawn", decided_by: null, decided: false },
    ]);
    // Items are never deleted; if one were, the item check refuses it while an accepted suggestion points at it.
    expect(await violation(`delete from content_item where id = 'xb1'`)).toBe("content_suggestion_item");
  });

  it("goes with the learner when the account is deleted; an item made from a suggestion stays", async () => {
    await migrateAll();
    await addUser("u", OTHER_GITHUB_ID);
    await addUser("v", "900000000003");
    await client.query(`insert into content_item (id, kind, title, url) values ('xb1', 'book', 'A made-up book', 'https://example.com/book')`);
    await insertSuggestion({ status: "accepted", content_item_id: "xb1", decided_at: "2026-12-06T08:00:00Z", decided_by: "v" });
    await insertSuggestion();
    await insertSuggestion({ user_id: "v", title: "V's made-up book" });
    await client.query(`delete from "user" where id = 'u'`);
    expect(await rows(`select user_id, title from content_suggestion`)).toEqual([{ user_id: "v", title: "V's made-up book" }]);
    expect(await rows(`select id from content_item`)).toEqual([{ id: "xb1" }]);
  });

  it("widens the audit check: every earlier action still works, the two new ones are accepted, others refused", async () => {
    await migrateAll();
    for (const action of ["let_in", "account_deleted", "content_added", "content_unhidden", "suggestion_accepted", "suggestion_declined"]) {
      await client.query(`insert into admin_audit (action, details) values ($1, '{}')`, [action]);
    }
    expect(await violation(`insert into admin_audit (action) values ('suggestion_deleted')`)).toBe("admin_audit_action");
    expect(await rows(`select count(*)::int as n from admin_audit`)).toEqual([{ n: 6 }]);
  });

  it("keeps working for code from before 0008: its writes never name the table or the new actions", async () => {
    await migrateAll();
    await addUser("u", OTHER_GITHUB_ID);
    // What lib/content-db.ts did before M6c: add a draft with its audit row in one statement, publish it.
    await client.query(`
      with ins as (
        insert into content_item (id, kind, week, title, url, status, created_by) values ('xp1', 'paper', '2026-12-07', 'A made-up paper', 'https://example.com/p', 'draft', 'u') returning id, kind, title
      ), aud as (
        insert into admin_audit (actor_user_id, action, target_user_id, details) select 'u', 'content_added', null, jsonb_build_object('itemId', ins.id, 'kind', ins.kind, 'title', ins.title) from ins
      )
      select * from ins`);
    await client.query(`update content_item set status = 'published', published_at = now(), by_line = 'Someone', why = 'Because.' where id = 'xp1'`);
    // Deleting an account, as lib/settings.ts does.
    await client.query(`with gone as (delete from "user" where id = 'u' returning status) insert into admin_audit (action, details) select 'account_deleted', jsonb_build_object('status', gone.status) from gone`);
    expect(await rows(`select action from admin_audit order by id`)).toEqual([{ action: "content_added" }, { action: "account_deleted" }]);
    expect(await rows(`select id, status, created_by from content_item`)).toEqual([{ id: "xp1", status: "published", created_by: null }]);
  });

  it("needs no owner check", async () => {
    await addUser("u", OTHER_GITHUB_ID);
    const query = async (text: string, params?: unknown[]) => rows(text, params);
    expect(await checkBeforeMigrate(query, {}, journal)).toEqual({ ok: true, checked: false });
  });

  it("has no data statements: only the table, its keys and indexes, and the audit check replaced", () => {
    const text = readFileSync(path.join(MIGRATIONS, `${TAG}.sql`), "utf8");
    const statements = text
      .split("--> statement-breakpoint")
      .map((s) => s.replace(/^\s*--.*$/gm, "").trim())
      .filter(Boolean);
    expect(statements.map((s) => s.split(/\s+/).slice(0, 3).join(" "))).toEqual([
      'CREATE TABLE "content_suggestion"',
      'ALTER TABLE "admin_audit"',
      'ALTER TABLE "content_suggestion"',
      'ALTER TABLE "content_suggestion"',
      'ALTER TABLE "content_suggestion"',
      'CREATE INDEX "content_suggestion_user_status_idx"',
      'CREATE INDEX "content_suggestion_status_created_idx"',
      'ALTER TABLE "admin_audit"',
    ]);
    expect(statements.some((s) => /^\s*(insert|update|delete)\b/im.test(s))).toBe(false);
    expect(statements[1]).toBe(`ALTER TABLE "admin_audit" DROP CONSTRAINT "admin_audit_action";`);
    expect(statements[7]).toContain(`'content_unhidden', 'suggestion_accepted', 'suggestion_declined'));`);
  });

  it("records itself as the migrator does: the file's SHA-256 and its journal time, after 0007", async () => {
    const entry = journal.entries.find((e) => e.tag === TAG)!;
    const previous = journal.entries.find((e) => e.tag === "0007_m5c_time_zone")!;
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
