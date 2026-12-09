// Migration 0011 (M10: learning_topic, learning_revision, weak_area, log_request,
// user_settings.show_log and current_focus, export_token.can_write_log) on a database that already
// holds data, as production does: migrate a fresh in-memory PGlite to 0010, add made-up rows, apply
// the rest, and check nothing that was there changed (apart from the new columns, and the learning
// log switched on for the owner's row when there is exactly one user, the way 0003 and 0009 found
// the owner). Then the new tables' columns, keys, indexes and check constraints, the cascades, that
// writes made the way code from before 0011 makes them still work, that `npm run db:migrate`'s
// owner check has nothing to ask, and that the record the migrator writes is the one the release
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
const TAG = "0011_m10_learning_log";
/** Made-up GitHub ids. */
const OWNER_GITHUB_ID = "900000000001";
const OTHER_GITHUB_ID = "900000000002";

let root: string;
let before0011: string;
beforeAll(() => {
  root = mkdtempSync(path.join(tmpdir(), "fde-migration-0011-"));
  const index = journal.entries.findIndex((e) => e.tag === TAG);
  expect(index).toBe(11);
  before0011 = path.join(root, "before-0011");
  mkdirSync(path.join(before0011, "meta"), { recursive: true });
  const entries = journal.entries.slice(0, index);
  for (const e of entries) copyFileSync(path.join(MIGRATIONS, `${e.tag}.sql`), path.join(before0011, `${e.tag}.sql`));
  writeFileSync(path.join(before0011, "meta", "_journal.json"), JSON.stringify({ ...journal, entries }));
});
afterAll(() => rmSync(root, { recursive: true, force: true }));

let client: PGlite;
beforeEach(async () => {
  client = new PGlite();
  await migrate(drizzle({ client }), { migrationsFolder: before0011 });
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

const SETTINGS_BEFORE = "user_id, show_reading, show_scaler, show_certs, show_projects, show_career, show_jobs, scaler_unlocked_at, scaler_attempts, scaler_attempts_since, weekly_goal, time_zone, updated_at";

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
    appSettings: await rows(`select * from app_setting where key <> 'tour_cutoff' order by key`),
    content: await rows(`select * from content_item order by id`),
    suggestions: await rows(`select * from content_suggestion order by id`),
    notifications: await rows(`select * from notification order by id`),
    seen: await rows(`select * from user_notification_state order by user_id`),
    pushes: await rows(`select * from push_subscription order by id`),
    tokens: await rows(`select id, user_id, token_hash, created_at, last_used_at, revoked_at, window_start, window_count from export_token order by id`),
    jobs: await rows(`select * from job_application order by id`),
    jobEvents: await rows(`select * from job_application_event order by id`),
  };
}

/** A made-up topic's columns, overridable. */
const TOPIC = { user_id: "u", name: "Made-up topic", first_learned: "2026-12-01", next_revision: "2026-12-04" };
async function insertTopic(values: Record<string, unknown> = {}) {
  const row = { ...TOPIC, ...values };
  const cols = Object.keys(row);
  const result = await client.query<{ id: string }>(`insert into learning_topic (${cols.join(", ")}) values (${cols.map((_, i) => `$${i + 1}`).join(", ")}) returning id`, Object.values(row));
  return result.rows[0].id;
}
const insertInto = (table: string, values: Record<string, unknown>) => {
  const cols = Object.keys(values);
  return violation(`insert into ${table} (${cols.join(", ")}) values (${cols.map((_, i) => `$${i + 1}`).join(", ")})`, Object.values(values));
};

async function seedExisting() {
  await addUser("the-owner", OWNER_GITHUB_ID);
  await client.query(`insert into progress (user_id, item_id, done, note, link, done_at, starred_at) values ('the-owner', 'l1-1', true, 'Made-up note.', 'https://example.com/x', '2026-11-26T08:00:00Z', '2026-11-27T08:00:00Z')`);
  await client.query(`insert into progress_event (user_id, item_id, kind, at) values ('the-owner', 'l1-1', 'done', '2026-11-26T08:00:00Z')`);
  await client.query(`insert into user_settings (user_id, show_reading, show_scaler, show_certs, show_projects, show_career, show_jobs, scaler_unlocked_at, weekly_goal, time_zone) values ('the-owner', true, true, true, true, true, true, '2026-11-26T08:00:00Z', 8, 'Europe/London')`);
  await client.query(`insert into admin_audit (actor_user_id, action, details) values ('the-owner', 'cap_changed', '{"from":100,"to":120}')`);
  await client.query(`insert into content_item (id, kind, title, url) values ('xb1', 'book', 'A made-up book', 'https://example.com/book')`);
  await client.query(`insert into export_token (user_id, token_hash) values ('the-owner', $1)`, ["0".repeat(64)]);
  await client.query(`insert into job_application (user_id, company, role) values ('the-owner', 'Example Corp', 'Made-up Engineer')`);
}

describe("migration 0011", () => {
  it("applies on top of 0010 with existing data and changes none of it; the new tables start empty and keys stay read-only", async () => {
    await seedExisting();
    await addUser("u", OTHER_GITHUB_ID);
    await client.query(`insert into user_settings (user_id, show_projects) values ('u', true)`);
    const before = await fingerprint();
    await migrateAll();
    expect(await fingerprint()).toEqual(before);
    for (const table of ["learning_topic", "learning_revision", "weak_area", "log_request"]) {
      expect(await rows(`select count(*)::int as n from ${table}`), table).toEqual([{ n: 0 }]);
    }
    // Two users: SQL can't tell which is the owner, so the log stays off for both.
    expect(await rows(`select user_id, show_log, current_focus from user_settings order by user_id`)).toEqual([
      { user_id: "the-owner", show_log: false, current_focus: null },
      { user_id: "u", show_log: false, current_focus: null },
    ]);
    expect(await rows(`select can_write_log from export_token`)).toEqual([{ can_write_log: false }]);
  });

  it("switches the learning log on for the owner's row when there is exactly one user", async () => {
    await seedExisting();
    const before = await fingerprint();
    await migrateAll();
    expect(await fingerprint()).toEqual(before);
    expect(await rows(`select user_id, show_log from user_settings`)).toEqual([{ user_id: "the-owner", show_log: true }]);
  });

  it("creates no settings row for an only user who has none (the owner's defaults then include the log)", async () => {
    await addUser("the-owner", OWNER_GITHUB_ID);
    await migrateAll();
    expect(await rows(`select count(*)::int as n from user_settings`)).toEqual([{ n: 0 }]);
  });

  it("adds show_log (off), current_focus (null, 1 to 200 characters) and can_write_log (off)", async () => {
    await migrateAll();
    await addUser("u", OTHER_GITHUB_ID);
    await client.query(`insert into user_settings (user_id) values ('u')`);
    expect(await rows(`select show_log, current_focus from user_settings`)).toEqual([{ show_log: false, current_focus: null }]);
    expect(await violation(`update user_settings set show_log = null`)).toMatch(/null value in column "show_log"/);
    expect(await violation(`update user_settings set current_focus = ''`)).toBe("user_settings_current_focus");
    expect(await violation(`update user_settings set current_focus = $1`, ["f".repeat(201)])).toBe("user_settings_current_focus");
    await client.query(`update user_settings set current_focus = $1`, ["f".repeat(200)]);
    await client.query(`insert into export_token (user_id, token_hash) values ('u', $1)`, ["1".repeat(64)]);
    expect(await rows(`select can_write_log from export_token`)).toEqual([{ can_write_log: false }]);
    expect(await violation(`update export_token set can_write_log = null`)).toMatch(/null value in column "can_write_log"/);
  });

  it("creates the tables with their columns, defaults, keys and indexes", async () => {
    await migrateAll();
    const columns = async (table: string) =>
      rows<{ column_name: string; data_type: string; is_nullable: string; column_default: string | null }>(
        `select column_name, data_type, is_nullable, column_default from information_schema.columns where table_name = $1 order by ordinal_position`,
        [table],
      );
    const shape = async (table: string) => (await columns(table)).map((c) => [c.column_name, c.data_type, c.is_nullable]);
    const defaults = async (table: string) => Object.fromEntries((await columns(table)).filter((c) => c.column_default !== null).map((c) => [c.column_name, c.column_default]));
    expect(await shape("learning_topic")).toEqual([
      ["id", "uuid", "NO"],
      ["user_id", "text", "NO"],
      ["name", "text", "NO"],
      ["item_id", "text", "YES"],
      ["first_learned", "date", "NO"],
      ["confidence", "smallint", "YES"],
      ["stage", "smallint", "NO"],
      ["next_revision", "date", "YES"],
      ["notes", "text", "NO"],
      ["source", "text", "NO"],
      ["created_at", "timestamp with time zone", "NO"],
      ["updated_at", "timestamp with time zone", "NO"],
    ]);
    expect(await defaults("learning_topic")).toEqual({ id: "gen_random_uuid()", stage: "0", notes: "''::text", source: "'app'::text", created_at: "now()", updated_at: "now()" });
    expect(await shape("learning_revision")).toEqual([
      ["id", "bigint", "NO"],
      ["topic_id", "uuid", "NO"],
      ["user_id", "text", "NO"],
      ["revised_on", "date", "NO"],
      ["result", "text", "NO"],
      ["score", "smallint", "YES"],
      ["out_of", "smallint", "YES"],
      ["note", "text", "NO"],
      ["source", "text", "NO"],
      ["created_at", "timestamp with time zone", "NO"],
    ]);
    expect(await defaults("learning_revision")).toEqual({ note: "''::text", source: "'app'::text", created_at: "now()" });
    expect(await shape("weak_area")).toEqual([
      ["id", "uuid", "NO"],
      ["user_id", "text", "NO"],
      ["text", "text", "NO"],
      ["topic_id", "uuid", "YES"],
      ["opened_on", "date", "NO"],
      ["resolved_on", "date", "YES"],
      ["source", "text", "NO"],
      ["created_at", "timestamp with time zone", "NO"],
      ["updated_at", "timestamp with time zone", "NO"],
    ]);
    expect(await defaults("weak_area")).toEqual({ id: "gen_random_uuid()", source: "'app'::text", created_at: "now()", updated_at: "now()" });
    expect(await shape("log_request")).toEqual([
      ["user_id", "text", "NO"],
      ["ref", "text", "NO"],
      ["op_hash", "text", "NO"],
      ["result", "jsonb", "NO"],
      ["created_at", "timestamp with time zone", "NO"],
    ]);
    const keys = await rows(
      `select conrelid::regclass::text as tbl, conname, pg_get_constraintdef(oid) as def from pg_constraint where conrelid in ('learning_topic'::regclass, 'learning_revision'::regclass, 'weak_area'::regclass, 'log_request'::regclass) and contype in ('f', 'u', 'p') order by conname`,
    );
    expect(keys).toEqual([
      { tbl: "learning_revision", conname: "learning_revision_pkey", def: "PRIMARY KEY (id)" },
      { tbl: "learning_revision", conname: "learning_revision_topic_fk", def: "FOREIGN KEY (topic_id, user_id) REFERENCES learning_topic(id, user_id) ON DELETE CASCADE" },
      { tbl: "learning_revision", conname: "learning_revision_user_id_user_id_fk", def: 'FOREIGN KEY (user_id) REFERENCES "user"(id) ON DELETE CASCADE' },
      { tbl: "learning_topic", conname: "learning_topic_id_user_key", def: "UNIQUE (id, user_id)" },
      { tbl: "learning_topic", conname: "learning_topic_pkey", def: "PRIMARY KEY (id)" },
      { tbl: "learning_topic", conname: "learning_topic_user_id_user_id_fk", def: 'FOREIGN KEY (user_id) REFERENCES "user"(id) ON DELETE CASCADE' },
      { tbl: "log_request", conname: "log_request_user_id_user_id_fk", def: 'FOREIGN KEY (user_id) REFERENCES "user"(id) ON DELETE CASCADE' },
      { tbl: "log_request", conname: "log_request_user_ref_pk", def: "PRIMARY KEY (user_id, ref)" },
      { tbl: "weak_area", conname: "weak_area_pkey", def: "PRIMARY KEY (id)" },
      // Hand-written: the person's own topic only, and deleting it clears topic_id alone.
      { tbl: "weak_area", conname: "weak_area_topic_fk", def: "FOREIGN KEY (topic_id, user_id) REFERENCES learning_topic(id, user_id) ON DELETE SET NULL (topic_id)" },
      { tbl: "weak_area", conname: "weak_area_user_id_user_id_fk", def: 'FOREIGN KEY (user_id) REFERENCES "user"(id) ON DELETE CASCADE' },
    ]);
    expect(
      await rows(
        `select indexname, indexdef from pg_indexes where tablename in ('learning_topic', 'learning_revision', 'weak_area', 'log_request') and indexname not like '%_pkey' and indexname not in ('learning_topic_id_user_key', 'log_request_user_ref_pk') order by indexname`,
      ),
    ).toEqual([
      { indexname: "learning_revision_user_topic_idx", indexdef: expect.stringContaining("USING btree (user_id, topic_id)") },
      { indexname: "learning_topic_user_name_idx", indexdef: expect.stringMatching(/^CREATE UNIQUE INDEX .* USING btree \(user_id, lower\(name\)\)$/) },
      { indexname: "learning_topic_user_next_idx", indexdef: expect.stringContaining("USING btree (user_id, next_revision)") },
      { indexname: "weak_area_topic_idx", indexdef: expect.stringContaining("USING btree (topic_id)") },
      { indexname: "weak_area_user_resolved_idx", indexdef: expect.stringContaining("USING btree (user_id, resolved_on)") },
    ]);
  });

  it("refuses topics that break the field rules, and accepts the limits", async () => {
    await migrateAll();
    await addUser("u", OTHER_GITHUB_ID);
    const cases: [Record<string, unknown>, string][] = [
      [{ name: "" }, "learning_topic_name_length"],
      [{ name: "n".repeat(121) }, "learning_topic_name_length"],
      [{ item_id: "L1-1" }, "learning_topic_item_id"],
      [{ item_id: "1-1" }, "learning_topic_item_id"],
      [{ item_id: `l${"1".repeat(64)}` }, "learning_topic_item_id"],
      [{ first_learned: "1999-12-31" }, "learning_topic_first_learned"],
      [{ first_learned: "2101-01-01" }, "learning_topic_first_learned"],
      [{ confidence: 0 }, "learning_topic_confidence"],
      [{ confidence: 6 }, "learning_topic_confidence"],
      [{ stage: 3 }, "learning_topic_stage"],
      [{ stage: -1 }, "learning_topic_stage"],
      [{ next_revision: "2101-01-01" }, "learning_topic_next_revision"],
      // Learned (no next revision) only at the last stage.
      [{ next_revision: null, stage: 1 }, "learning_topic_learned_stage"],
      [{ notes: "n".repeat(2001) }, "learning_topic_notes_length"],
      [{ source: "admin" }, "learning_topic_source"],
      [{ user_id: "nobody" }, "learning_topic_user_id_user_id_fk"],
    ];
    for (const [values, constraint] of cases) expect(await insertInto("learning_topic", { ...TOPIC, ...values }), JSON.stringify(values).slice(0, 80)).toBe(constraint);
    await insertTopic({ name: "n".repeat(120), item_id: `l${"1".repeat(63)}`, confidence: 5, stage: 2, next_revision: null, notes: "n".repeat(2000), source: "claude", first_learned: "2000-01-01" });
    await insertTopic();
    expect(await rows(`select stage, notes, source, confidence, item_id from learning_topic where name = 'Made-up topic'`)).toEqual([{ stage: 0, notes: "", source: "app", confidence: null, item_id: null }]);
  });

  it("keeps topic names unique per person ignoring case; another person may use the same name", async () => {
    await migrateAll();
    await addUser("u", OTHER_GITHUB_ID);
    await addUser("v", "900000000003");
    await insertTopic({ name: "Made-up Topic" });
    expect(await insertInto("learning_topic", { ...TOPIC, name: "MADE-UP TOPIC" })).toBe("learning_topic_user_name_idx");
    await insertTopic({ user_id: "v", name: "made-up topic" });
    expect(await rows(`select count(*)::int as n from learning_topic`)).toEqual([{ n: 2 }]);
  });

  it("keeps each revision with its own person's topic, and checks results, scores and dates", async () => {
    await migrateAll();
    await addUser("u", OTHER_GITHUB_ID);
    await addUser("v", "900000000003");
    const topic = await insertTopic();
    const REV = { topic_id: topic, user_id: "u", revised_on: "2026-12-04", result: "good" };
    const rev = (values: Record<string, unknown>) => insertInto("learning_revision", { ...REV, ...values });
    // A revision of u's topic filed under v: the (topic_id, user_id) key refuses it.
    expect(await rev({ user_id: "v" })).toBe("learning_revision_topic_fk");
    expect(await rev({ topic_id: "00000000-0000-4000-8000-000000000000" })).toBe("learning_revision_topic_fk");
    expect(await rev({ result: "great" })).toBe("learning_revision_result");
    expect(await rev({ score: 3 })).toBe("learning_revision_score");
    expect(await rev({ out_of: 10 })).toBe("learning_revision_score");
    expect(await rev({ score: 11, out_of: 10 })).toBe("learning_revision_score");
    expect(await rev({ score: 0, out_of: 21 })).toBe("learning_revision_score");
    expect(await rev({ score: -1, out_of: 5 })).toBe("learning_revision_score");
    expect(await rev({ note: "n".repeat(1001) })).toBe("learning_revision_note_length");
    expect(await rev({ revised_on: "1999-12-31" })).toBe("learning_revision_revised_on");
    expect(await rev({ source: "admin" })).toBe("learning_revision_source");
    await client.query(`insert into learning_revision (topic_id, user_id, revised_on, result, score, out_of, note) values ($1, 'u', '2026-12-04', 'shaky', 20, 20, $2), ($1, 'u', '2026-12-05', 'missed', null, null, '')`, [topic, "n".repeat(1000)]);
    expect(await rows(`select result, score, out_of, source from learning_revision order by id`)).toEqual([
      { result: "shaky", score: 20, out_of: 20, source: "app" },
      { result: "missed", score: null, out_of: null, source: "app" },
    ]);
  });

  it("checks weak areas and the endpoint's remembered answers", async () => {
    await migrateAll();
    await addUser("u", OTHER_GITHUB_ID);
    const WEAK = { user_id: "u", text: "A made-up gap", opened_on: "2026-12-04" };
    const weak = (values: Record<string, unknown>) => insertInto("weak_area", { ...WEAK, ...values });
    expect(await weak({ text: "" })).toBe("weak_area_text_length");
    expect(await weak({ text: "w".repeat(201) })).toBe("weak_area_text_length");
    expect(await weak({ opened_on: "1999-12-31" })).toBe("weak_area_opened_on");
    expect(await weak({ resolved_on: "2026-12-03" })).toBe("weak_area_resolved_on");
    expect(await weak({ source: "admin" })).toBe("weak_area_source");
    expect(await weak({ topic_id: "00000000-0000-4000-8000-000000000000" })).toBe("weak_area_topic_fk");
    await client.query(`insert into weak_area (user_id, text, opened_on, resolved_on) values ('u', $1, '2026-12-04', '2026-12-04')`, ["w".repeat(200)]);
    const HASH = "a".repeat(64);
    const REQ = { user_id: "u", ref: "r-1", op_hash: HASH, result: "{}" };
    const req = (values: Record<string, unknown>) => insertInto("log_request", { ...REQ, ...values });
    expect(await req({ ref: "" })).toBe("log_request_ref_length");
    expect(await req({ ref: "r".repeat(65) })).toBe("log_request_ref_length");
    expect(await req({ result: "[]" })).toBe("log_request_result_object");
    expect(await req({ op_hash: "A".repeat(64) })).toBe("log_request_op_hash");
    expect(await req({ op_hash: "a".repeat(63) })).toBe("log_request_op_hash");
    expect(await violation(`insert into log_request (user_id, ref, result) values ('u', 'r-2', '{}')`)).toMatch(/null value in column "op_hash"/);
    await client.query(`insert into log_request (user_id, ref, op_hash, result) values ('u', 'r-1', $1, '{"status":"created"}')`, [HASH]);
    expect(await req({})).toBe("log_request_user_ref_pk");
  });

  it("refuses a weak area tied to another person's topic, and lets the person's own through", async () => {
    await migrateAll();
    await addUser("u", OTHER_GITHUB_ID);
    await addUser("v", "900000000003");
    const vs = await insertTopic({ user_id: "v", name: "V's topic" });
    const us = await insertTopic();
    expect(await insertInto("weak_area", { user_id: "u", text: "A made-up gap", opened_on: "2026-12-04", topic_id: vs })).toBe("weak_area_topic_fk");
    await client.query(`insert into weak_area (user_id, text, opened_on, topic_id) values ('u', 'A made-up gap', '2026-12-04', $1)`, [us]);
    const [{ id }] = await rows<{ id: string }>(`select id from weak_area`);
    expect(await violation(`update weak_area set topic_id = $1 where id = $2`, [vs, id])).toBe("weak_area_topic_fk");
  });

  it("deletes a topic's revisions with it and unlinks its weak areas; everything goes with the account; other people's stay", async () => {
    await migrateAll();
    await addUser("u", OTHER_GITHUB_ID);
    await addUser("v", "900000000003");
    const a = await insertTopic();
    const b = await insertTopic({ name: "Second topic" });
    const c = await insertTopic({ user_id: "v", name: "V's topic" });
    for (const [id, user] of [[a, "u"], [b, "u"], [c, "v"]]) {
      await client.query(`insert into learning_revision (topic_id, user_id, revised_on, result) values ($1, $2, '2026-12-04', 'good')`, [id, user]);
      await client.query(`insert into weak_area (user_id, text, topic_id, opened_on) values ($1, 'A made-up gap', $2, '2026-12-04')`, [user, id]);
    }
    await client.query(`insert into log_request (user_id, ref, op_hash, result) values ('u', 'r-1', repeat('0', 64), '{}'), ('v', 'r-1', repeat('0', 64), '{}')`);
    await client.query(`delete from learning_topic where id = $1`, [a]);
    expect(await rows(`select topic_id from learning_revision where user_id = 'u'`)).toEqual([{ topic_id: b }]);
    expect(await rows(`select topic_id from weak_area where user_id = 'u' order by topic_id nulls first`)).toEqual([{ topic_id: null }, { topic_id: b }]);
    await client.query(`delete from "user" where id = 'u'`);
    expect(await rows(`select user_id, name from learning_topic`)).toEqual([{ user_id: "v", name: "V's topic" }]);
    expect(await rows(`select user_id from learning_revision`)).toEqual([{ user_id: "v" }]);
    expect(await rows(`select user_id, topic_id from weak_area`)).toEqual([{ user_id: "v", topic_id: c }]);
    expect(await rows(`select user_id from log_request`)).toEqual([{ user_id: "v" }]);
  });

  it("keeps working for code from before 0011: its writes never name the tables or the new columns", async () => {
    await migrateAll();
    await addUser("u", OTHER_GITHUB_ID);
    await addUser("the-owner", OWNER_GITHUB_ID);
    // What lib/settings-db.ts did before M10: a section switch, the owner's row, reading the choices.
    await client.query(`insert into "user_settings" ("user_id", "show_jobs", "updated_at") values ('u', true, now()) on conflict ("user_id") do update set "show_jobs" = true, "updated_at" = now()`);
    await client.query(
      `insert into "user_settings" ("user_id", "show_reading", "show_scaler", "show_certs", "show_projects", "show_career", "show_jobs", "scaler_unlocked_at", "updated_at") values ('the-owner', true, true, true, true, true, true, now(), now()) on conflict ("user_id") do nothing`,
    );
    expect(await rows(`select "show_jobs", "show_career" from "user_settings" where "user_id" = 'u'`)).toEqual([{ show_jobs: true, show_career: false }]);
    // A key made and claimed the way lib/export-auth.ts did before M10.
    await client.query(`insert into "export_token" ("user_id", "token_hash") values ('u', $1)`, ["2".repeat(64)]);
    expect(
      await rows(
        `update "export_token" t set "last_used_at" = now(), "window_count" = t."window_count" + 1 from "user" u where t."token_hash" = $1 and t."revoked_at" is null and u."id" = t."user_id" returning t."user_id", t."window_count"`,
        ["2".repeat(64)],
      ),
    ).toEqual([{ user_id: "u", window_count: 1 }]);
    // Deleting an account, as lib/settings.ts does, with a topic in place.
    await insertTopic();
    await client.query(`with gone as (delete from "user" where id = 'u' returning status) insert into admin_audit (action, details) select 'account_deleted', jsonb_build_object('status', gone.status) from gone`);
    expect(await rows(`select action from admin_audit`)).toEqual([{ action: "account_deleted" }]);
    expect(await rows(`select count(*)::int as n from learning_topic`)).toEqual([{ n: 0 }]);
  });

  it("needs no owner check", async () => {
    await addUser("u", OTHER_GITHUB_ID);
    const query = async (text: string, params?: unknown[]) => rows(text, params);
    expect(await checkBeforeMigrate(query, {}, journal)).toEqual({ ok: true, checked: false });
  });

  it("has only the tables, the columns, their keys and indexes, one check, and the owner's switch (one guarded update)", () => {
    const text = readFileSync(path.join(MIGRATIONS, `${TAG}.sql`), "utf8");
    const statements = text
      .split("--> statement-breakpoint")
      .map((s) => s.replace(/^\s*--.*$/gm, "").trim())
      .filter(Boolean);
    expect(statements.map((s) => s.split(/\s+/).slice(0, 3).join(" "))).toEqual([
      'CREATE TABLE "learning_revision"',
      'CREATE TABLE "learning_topic"',
      'CREATE TABLE "log_request"',
      'CREATE TABLE "weak_area"',
      'ALTER TABLE "export_token"',
      'ALTER TABLE "user_settings"',
      'ALTER TABLE "user_settings"',
      'ALTER TABLE "learning_revision"',
      'ALTER TABLE "learning_revision"',
      'ALTER TABLE "learning_topic"',
      'ALTER TABLE "log_request"',
      'ALTER TABLE "weak_area"',
      'CREATE INDEX "learning_revision_user_topic_idx"',
      'CREATE UNIQUE INDEX',
      'CREATE INDEX "learning_topic_user_next_idx"',
      'CREATE INDEX "weak_area_user_resolved_idx"',
      'CREATE INDEX "weak_area_topic_idx"',
      'ALTER TABLE "user_settings"',
      'ALTER TABLE "weak_area"',
      'UPDATE "user_settings" SET',
    ]);
    // The hand-written key: (topic_id, user_id), clearing only topic_id.
    expect(statements[18]).toBe(
      `ALTER TABLE "weak_area" ADD CONSTRAINT "weak_area_topic_fk" FOREIGN KEY ("topic_id","user_id") REFERENCES "public"."learning_topic"("id","user_id") ON DELETE SET NULL ("topic_id") ON UPDATE no action;`,
    );
    expect(statements[4]).toBe(`ALTER TABLE "export_token" ADD COLUMN "can_write_log" boolean DEFAULT false NOT NULL;`);
    expect(statements[5]).toBe(`ALTER TABLE "user_settings" ADD COLUMN "show_log" boolean DEFAULT false NOT NULL;`);
    expect(statements[6]).toBe(`ALTER TABLE "user_settings" ADD COLUMN "current_focus" text;`);
    expect(statements.slice(0, 19).some((s) => /^\s*(insert|update|delete|drop)\b/im.test(s))).toBe(false);
    expect(text).not.toMatch(/\bDROP\b|\bRENAME\b|ALTER COLUMN/i);
    // The one data statement: only show_log, only with exactly one user, in one snapshot.
    expect(statements[19]).toBe(`UPDATE "user_settings" SET "show_log" = true\nWHERE (SELECT count(*) FROM "user") = 1 AND "user_id" IN (SELECT "id" FROM "user");`);
    expect(statements[19].match(/\b(INSERT|UPDATE|DELETE)\b/g)).toEqual(["UPDATE"]);
  });

  it("records itself as the migrator does: the file's SHA-256 and its journal time, after 0010", async () => {
    const entry = journal.entries.find((e) => e.tag === TAG)!;
    const previous = journal.entries[journal.entries.indexOf(entry) - 1];
    expect(previous.tag).toMatch(/^0010_/);
    expect(entry.when).toBeGreaterThan(previous.when);
    await migrateAll();
    const hash = createHash("sha256").update(readFileSync(path.join(MIGRATIONS, `${TAG}.sql`)).toString()).digest("hex");
    const recorded = await rows<{ hash: string; created_at: string }>(`select hash, created_at::text from drizzle.__drizzle_migrations where created_at = $1`, [entry.when]);
    expect(recorded).toEqual([{ hash, created_at: String(entry.when) }]);
    await migrateAll();
    expect(await rows(`select count(*)::int as n from drizzle.__drizzle_migrations`)).toEqual([{ n: journal.entries.length }]);
  });
});
