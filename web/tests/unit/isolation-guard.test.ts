// Guard: no query on progress or progress_event runs without a user filter.
//
// Static: reads every source file under web/ (except the skip list) with the TypeScript parser and
// applies the rules in support/query-guard.ts. The second half feeds the checker bad examples,
// including every probe from the M4a review, so a checker that stopped finding things fails too.
// The runtime half (every statement actually sent to the database) is in isolation.test.ts.
import { readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { getDb } from "@/db/client";
import { checkSource, checkSqlText } from "./support/query-guard";

const WEB = process.cwd();
/** Not the app's code: dependencies, build output, local data, tests, generated migrations. */
const SKIP = new Set(["node_modules", ".next", ".data", ".git", "test-results", "playwright-report", "tests", "migrations", "public"]);
/** The only files that may touch the per-user tables. */
const ALLOWED = new Set([
  "lib/progress-db.ts", // the app's data layer
  "lib/settings-db.ts", // user_settings, export_token and user_tour (M11)
  "lib/notification-db.ts", // user_notification_state (M6a)
  "lib/push-db.ts", // push_subscription (M6b)
  "lib/suggestions-db.ts", // content_suggestion, a learner's own rows (M6c)
  "lib/jobs-db.ts", // job_application and job_application_event, a person's own rows (M8a)
  "lib/log-db.ts", // learning_topic, learning_revision, weak_area, log_request and the current focus, a person's own rows (M10)
  "lib/plan-db.ts", // plan_entry and the carry-over answer in user_settings, a person's own rows (M12)
  "scripts/lib/import-core.mjs", // npm run db:import, for the owner
  "scripts/e2e-seed.mjs", // end-to-end test data
]);
/** Allowed files whose SQL needn't come from a function with a userId parameter. */
const SEED_FILES = new Set(["scripts/e2e-seed.mjs"]);
/** Statements that read across users on purpose, matched exactly. Each returns a count only. */
const REVIEWED = new Map([
  // npm run db:migrate: before migration 0002, how many rows it will give to the owner.
  ["scripts/lib/migrate-check.mjs", ["select count(*)::int as n from progress"]],
  // /api/export and POST /api/log (M10): a request carries a key, not a user, so the key's hash
  // finds the user. Returns that user's id, the rate-limit count and whether the key may add to the
  // learning log only, for an unrevoked key of an active user.
  [
    "lib/export-auth.ts",
    [
      `update "export_token" t set "last_used_at" = now(), "window_start" = case when t."window_start" is null or t."window_start" < now() - interval '1 hour' then now() else t."window_start" end, "window_count" = case when t."window_start" is null or t."window_start" < now() - interval '1 hour' then 1 else t."window_count" + 1 end from "user" u where t."token_hash" = \${tokenHash} and t."revoked_at" is null and u."id" = t."user_id" and u."status" = 'active' returning t."user_id", t."window_count", t."can_write_log"`,
    ],
  ],
  // M6b: a first publish goes to every subscribed browser, so sending reads push_subscription across
  // users. Endpoints and keys only (needed to send), of active users, and only the owner's in
  // owner-only mode; never logged or returned (lib/push.ts).
  ["lib/push.ts", [`select s."id", s."user_id", s."endpoint", s."p256dh", s."auth" from "push_subscription" s join "user" u on u."id" = s."user_id" where u."status" = 'active' and (\${everyone}::boolean or exists (select 1 from "account" a where a."user_id" = u."id" and a."provider_id" = 'github' and a."account_id" = \${ownerId})) order by s."created_at", s."id" limit \${SEND_ALL_LIMIT}`]],
  // M6b: one browser, one row. When a second account turns notifications on in a browser the first
  // one used, the row (found by its endpoint, an unguessable address only that browser knows) moves
  // to the account now using it, if that account is under its device limit. The values bind user_id
  // to the session's userId only, and the limit counts only that user's rows.
  ["lib/push-db.ts", [`insert into "push_subscription" ("user_id", "endpoint", "p256dh", "auth", "label") select \${userId}, \${sub.endpoint}, \${sub.p256dh}, \${sub.auth}, \${label} where exists (select 1 from "push_subscription" where "user_id" = \${userId} and "endpoint" = \${sub.endpoint}) or (select count(*) from "push_subscription" where "user_id" = \${userId}) < \${PUSH_DEVICES_MAX} on conflict ("endpoint") do update set "user_id" = excluded."user_id", "p256dh" = excluded."p256dh", "auth" = excluded."auth", "label" = excluded."label", "created_at" = case when "push_subscription"."user_id" = excluded."user_id" then "push_subscription"."created_at" else now() end, "last_success_at" = case when "push_subscription"."user_id" = excluded."user_id" then "push_subscription"."last_success_at" else null end returning "id", "label", (extract(epoch from "created_at") * 1000)::float8 as created_ms`]],
]);
/**
 * Admin modules (M4b): cross-user by design. Every exported function checks its permission first;
 * only these functions may read the per-user tables, and only counts (never note or link columns).
 * tests/unit/admin.test.ts proves each refuses without its permission.
 */
const ADMIN_FILES = new Map([
  [
    "lib/admin-db.ts",
    [
      "getAdminOverview", // items marked done this week, all users: one count
      "listAdminUsers", // done counts per section for the people on the page
    ],
  ],
  // M6a: admin-added content. Every exported function must check content.manage first;
  // tests/unit/content-db.test.ts proves each refuses. One reviewed function (M6c): saving a draft
  // from a learner's suggestion marks that suggestion accepted in the same statement.
  ["lib/content-db.ts", ["createItem"]],
  // M6c: the admin queue of learner suggestions, behind content.manage. Admins read each
  // suggestion's text with the suggester's name and GitHub username (never an email), count the
  // waiting ones, and decline. tests/unit/suggestions.test.ts proves each refuses without it.
  ["lib/suggestions-admin.ts", ["getSuggestionsForAdmin", "getSuggestionForDraft", "getWaitingSuggestionCount", "declineWaitingSuggestion"]],
]);

function sourceFiles(rel: string): string[] {
  const full = path.join(WEB, rel);
  if (statSync(full).isFile()) return /\.(ts|tsx|mts|cts|mjs|cjs|js|jsx)$/.test(rel) && !rel.endsWith(".d.ts") ? [rel] : [];
  return readdirSync(full).flatMap((name) => (SKIP.has(name) ? [] : sourceFiles(rel ? path.join(rel, name) : name)));
}

const files = sourceFiles("").filter((f) => f !== "db/schema.ts");
const check = (rel: string, source: string) => checkSource(rel, source, { allowed: ALLOWED, seedFiles: SEED_FILES, reviewed: REVIEWED, adminFiles: ADMIN_FILES });
const problems = (rel: string, source: string) => check(rel, source).map((f) => f.problem);

describe("every query on progress and progress_event is scoped to a user", () => {
  it("scans all of the app's code, not a fixed list of folders", () => {
    expect(files.length).toBeGreaterThan(50);
    for (const f of ["lib/progress-db.ts", "app/actions/progress.ts", "scripts/lib/import-core.mjs", "proxy.ts", "next.config.ts", "drizzle.config.ts"]) {
      expect(files).toContain(f);
    }
    expect(files.some((f) => f.startsWith("tests/") || f.startsWith("node_modules/"))).toBe(false);
  });

  it("finds no unscoped query", () => {
    const findings = files.flatMap((rel) => check(rel, readFileSync(path.join(WEB, rel), "utf8")));
    expect(findings).toEqual([]);
  });

  it("would object if a filter were removed from the data layer (so it isn't passing vacuously)", () => {
    const dataLayer = readFileSync(path.join(WEB, "lib/progress-db.ts"), "utf8");
    expect(dataLayer.match(/\.from\((progress|progressEvent)\)/g)?.length).toBeGreaterThanOrEqual(5);
    const broken = dataLayer.replace(".where(eq(progress.userId, userId));", ";");
    expect(broken).not.toBe(dataLayer);
    expect(problems("lib/progress-db.ts", broken)).toEqual(["from(progress) needs one where() with eq(progress.userId, userId) at its top level"]);
    const importCore = readFileSync(path.join(WEB, "scripts/lib/import-core.mjs"), "utf8");
    const brokenImport = importCore.replace("where user_id = $1 and item_id = any($2::text[])", "where item_id = any($2::text[])");
    expect(brokenImport).not.toBe(importCore);
    expect(problems("scripts/lib/import-core.mjs", brokenImport)).toContain("from progress without a top-level user_id = $n condition");
  });

  it("covers the Insights queries (M5a): removing or weakening their user filter is caught", () => {
    const dataLayer = readFileSync(path.join(WEB, "lib/progress-db.ts"), "utf8");
    const doneFilter = ".where(and(eq(progress.userId, userId), eq(progress.done, true)))";
    // Saves per item and day in the person's zone (grouped in SQL), and the items noted this month.
    const eventFilter = ".where(and(eq(progressEvent.userId, userId), inArray(progressEvent.kind, ACTIVITY_KINDS), gte(progressEvent.at, since)))\n      .groupBy(";
    const noteFilter = '.where(and(eq(progressEvent.userId, userId), eq(progressEvent.kind, "note"), gte(progressEvent.at, notesSince)))';
    expect(dataLayer).toContain(doneFilter);
    expect(dataLayer).toContain(eventFilter);
    expect(dataLayer).toContain(noteFilter);
    const NOT_SCOPED = "from(progressEvent) needs one where() with eq(progressEvent.userId, userId) at its top level";
    const probes: [string, string, string][] = [
      [doneFilter, ".where(eq(progress.done, true))", "from(progress) needs one where() with eq(progress.userId, userId) at its top level"],
      [eventFilter, ".where(gte(progressEvent.at, since))\n      .groupBy(", NOT_SCOPED],
      [eventFilter, ".where(or(eq(progressEvent.userId, userId), gte(progressEvent.at, since)))\n      .groupBy(", NOT_SCOPED],
      [eventFilter, ".groupBy(", NOT_SCOPED],
      [noteFilter, '.where(and(eq(progressEvent.kind, "note"), gte(progressEvent.at, notesSince)))', NOT_SCOPED],
      [noteFilter, '.where(or(eq(progressEvent.userId, userId), eq(progressEvent.kind, "note")))', NOT_SCOPED],
      [noteFilter, '.where(and(eq(progressEvent.userId, otherUserId), eq(progressEvent.kind, "note")))', NOT_SCOPED],
      [noteFilter, "", NOT_SCOPED],
    ];
    for (const [from, to, problem] of probes) {
      const broken = dataLayer.replace(from, to);
      expect(broken).not.toBe(dataLayer);
      expect(problems("lib/progress-db.ts", broken)).toEqual([problem]);
    }
    // The same counts written as raw SQL without the user filter are caught too.
    const rawCounts = dataLayer.replace(
      "checkUserId(userId);\n  const { since, notesSince, timeZone",
      "checkUserId(userId);\n  await db.execute(sql`select item_id, count(*) from progress_event where at >= ${since} group by item_id`);\n  const { since, notesSince, timeZone",
    );
    expect(rawCounts).not.toBe(dataLayer);
    expect(problems("lib/progress-db.ts", rawCounts)).toContain("from progress_event without a top-level user_id = $n condition");
    // The page read must go through the data layer: the same query anywhere else is refused.
    const elsewhere = `import { progressEvent } from "@/db/schema";\nexport async function getInsights(userId: string, db: Db) { return db.select().from(progressEvent).where(eq(progressEvent.userId, userId)); }`;
    expect(problems("lib/data.ts", elsewhere).some((p) => p.startsWith("imports the progressEvent table"))).toBe(true);
  });

  it("the database's relational API can't reach the per-user tables at all", async () => {
    const tables = Object.keys((await getDb()).query);
    expect(tables).toEqual(expect.arrayContaining(["user", "session", "account", "verification"]));
    expect(tables).not.toContain("progress");
    expect(tables).not.toContain("progressEvent");
    expect(tables).not.toContain("userSettings");
    expect(tables).not.toContain("exportToken");
    expect(tables).not.toContain("userNotificationState");
    expect(tables).not.toContain("pushSubscription");
    expect(tables).not.toContain("contentSuggestion");
    expect(tables).not.toContain("jobApplication");
    expect(tables).not.toContain("jobApplicationEvent");
    expect(tables).not.toContain("learningTopic");
    expect(tables).not.toContain("learningRevision");
    expect(tables).not.toContain("weakArea");
    expect(tables).not.toContain("logRequest");
    expect(tables).not.toContain("userTour");
    expect(tables).not.toContain("planEntry");
  });

  it("would object if a filter were removed from the settings layer, or a permission check from an admin function", () => {
    const settings = readFileSync(path.join(WEB, "lib/settings-db.ts"), "utf8");
    const broken = settings.replace(".where(eq(userSettings.userId, userId))\n    .limit(1);", ".limit(1);");
    expect(broken).not.toBe(settings);
    expect(problems("lib/settings-db.ts", broken)).toEqual(["from(userSettings) needs one where() with eq(userSettings.userId, userId) at its top level"]);
    const admin = readFileSync(path.join(WEB, "lib/admin-db.ts"), "utf8");
    const unchecked = admin.replace('export async function getAdminOverview(): Promise<AdminOverview> {\n  await requirePermission("metrics.view");', "export async function getAdminOverview(): Promise<AdminOverview> {");
    expect(unchecked).not.toBe(admin);
    expect(problems("lib/admin-db.ts", unchecked)).toEqual(["getAdminOverview must start with await requirePermission(…)"]);
    const noted = admin.replace('from "progress" where "done" and "done_at"', 'from "progress" where "done" and "note" <> \'\' and "done_at"');
    expect(noted).not.toBe(admin);
    expect(problems("lib/admin-db.ts", noted)).toEqual(["admin SQL that names note, link, token_hash or email"]);
  });

  it("covers push_subscription (M6b): a removed filter, an unreviewed cross-user statement or a changed reviewed one is caught", () => {
    const pushDb = readFileSync(path.join(WEB, "lib/push-db.ts"), "utf8");
    const listFilter = ".where(eq(pushSubscription.userId, userId))\n    .orderBy(...by);";
    expect(pushDb).toContain(listFilter);
    const unscoped = pushDb.replace(listFilter, ".orderBy(...by);");
    expect(problems("lib/push-db.ts", unscoped)).toEqual(["from(pushSubscription) needs one where() with eq(pushSubscription.userId, userId) at its top level"]);
    const deleteFilter = ".where(and(eq(pushSubscription.userId, userId), eq(pushSubscription.id, id)))\n    .returning";
    expect(pushDb).toContain(deleteFilter);
    expect(problems("lib/push-db.ts", pushDb.replace(deleteFilter, ".where(eq(pushSubscription.id, id))\n    .returning"))).toEqual([
      "delete(pushSubscription) needs one where() with eq(pushSubscription.userId, userId) at its top level",
    ]);
    // The reviewed upsert, changed in any way (here: its device limit no longer per user), is checked like any other SQL.
    const widened = pushDb.replace(`(select count(*) from "push_subscription" where "user_id" = \${userId})`, `(select count(*) from "push_subscription")`);
    expect(widened).not.toBe(pushDb);
    expect(problems("lib/push-db.ts", widened)).toEqual(expect.arrayContaining(["from push_subscription without a where clause", "on conflict without user_id in its target", "on conflict do update sets user_id"]));
    // The send list, changed or copied elsewhere, is refused.
    const push = readFileSync(path.join(WEB, "lib/push.ts"), "utf8");
    const changed = push.replace(`where u."status" = 'active' and`, "where");
    expect(changed).not.toBe(push);
    expect(problems("lib/push.ts", changed)).toEqual(expect.arrayContaining(["SQL that names a per-user table outside the allowed files"]));
    expect(problems("lib/notifications.ts", 'const q = `select endpoint from "push_subscription" where "user_id" = ${userId}`;')).toEqual(["SQL that names a per-user table outside the allowed files"]);
    expect(problems("app/actions/push.ts", `import { pushSubscription } from "@/db/schema";`)[0]).toMatch(/^imports the pushSubscription table: only /);
  });

  it("covers content_suggestion (M6c): a removed or weakened filter, cross-user SQL outside the reviewed functions, or a missing permission check is caught", () => {
    const data = readFileSync(path.join(WEB, "lib/suggestions-db.ts"), "utf8");
    const NO_FILTER = "from content_suggestion without a top-level user_id = $n condition";
    const probes: [string, string, string][] = [
      // The person's list, the waiting links, the limit count, the export, and withdrawing.
      ['where s."user_id" = ${userId}\n    order by (s."status"', 'where true\n    order by (s."status"', NO_FILTER],
      ['where "user_id" = ${userId} and "status" = \'waiting\'`', 'where "status" = \'waiting\'`', NO_FILTER],
      ['from "content_suggestion" where "user_id" = ${userId}\n    ), ins as', 'from "content_suggestion"\n    ), ins as', "from content_suggestion without a where clause"],
      ['from "content_suggestion" where "user_id" = ${userId}\n    order by "created_at", "id"', 'from "content_suggestion" where "user_id" = ${userId} or true\n    order by "created_at", "id"', "from content_suggestion has a top-level or in its where clause"],
      ['where "user_id" = ${userId} and "id" = ${id}::uuid', 'where "id" = ${id}::uuid', "update content_suggestion without a top-level user_id = $n condition"],
      // The insert, for someone else.
      ['select ${userId}, ${s.kind}::text', 'select ${otherId}, ${s.kind}::text', "user_id is bound to ${otherId}, not the user's id"],
    ];
    for (const [from, to, problem] of probes) {
      const broken = data.replace(from, to);
      expect(broken, from).not.toBe(data);
      expect(problems("lib/suggestions-db.ts", broken)).toContain(problem);
    }
    // The admin queue: every export checks content.manage first, and only reviewed functions name the table.
    const admin = readFileSync(path.join(WEB, "lib/suggestions-admin.ts"), "utf8");
    const unchecked = admin.replace('export async function getWaitingSuggestionCount(): Promise<number> {\n  await requirePermission("content.manage");', "export async function getWaitingSuggestionCount(): Promise<number> {");
    expect(unchecked).not.toBe(admin);
    expect(problems("lib/suggestions-admin.ts", unchecked)).toEqual(["getWaitingSuggestionCount must start with await requirePermission(…)"]);
    const helper = `${admin}\nasync function peek() { return sql\`select * from "content_suggestion"\`; }`;
    expect(problems("lib/suggestions-admin.ts", helper)).toEqual(["cross-user SQL outside the reviewed admin functions"]);
    // Anywhere else, the table can't be read or imported.
    expect(problems("lib/my-suggestions.ts", 'const q = sql`select * from "content_suggestion" where "status" = \'waiting\'`;')).toContain("SQL that names a per-user table outside the allowed files");
    expect(problems("app/actions/suggestions.ts", `import { contentSuggestion } from "@/db/schema";`)[0]).toMatch(/^imports the contentSuggestion table: only /);
    // content-db reads it only inside createItem.
    const contentDb = readFileSync(path.join(WEB, "lib/content-db.ts"), "utf8");
    const moved = `${contentDb}\nexport async function peek() { await requirePermission("content.manage"); return sql\`select count(*) from "content_suggestion"\`; }`;
    expect(problems("lib/content-db.ts", moved)).toEqual(["cross-user SQL outside the reviewed admin functions"]);
  });

  it("covers job_application and job_application_event (M8a): a removed or weakened filter, another user's id, any other file, or an admin module is caught", () => {
    const data = readFileSync(path.join(WEB, "lib/jobs-db.ts"), "utf8");
    const NO_FILTER = (keyword: string, table: string) => `${keyword} ${table} without a top-level user_id = $n condition`;
    const probes: [string, string, string][] = [
      // The list (and, being the same text, the export's first read).
      ['from "job_application" where "user_id" = ${userId} order by "created_at", "id"`', 'from "job_application" order by "created_at", "id"`', "from job_application without a where clause"],
      // One application, and its history.
      ['where "user_id" = ${userId} and "id" = ${id}::uuid`);', 'where "id" = ${id}::uuid`);', NO_FILTER("from", "job_application")],
      ['from "job_application_event" where "user_id" = ${userId} and "application_id"', 'from "job_application_event" where "application_id"', NO_FILTER("from", "job_application_event")],
      // The 300 count, and the inserts for someone else.
      ['select count(*)::int as n from "job_application" where "user_id" = ${userId}\n', 'select count(*)::int as n from "job_application"\n', "from job_application without a where clause"],
      ['select ${userId}, ${job.company}::text', 'select ${otherId}, ${job.company}::text', "user_id is bound to ${otherId}, not the user's id"],
      ['select ins."id", ${userId}, null', 'select ins."id", ${otherId}, null', "user_id is bound to ${otherId}, not the user's id"],
      ['select upd."id", ${userId}, cur."status"', 'select upd."id", ${otherId}, cur."status"', "user_id is bound to ${otherId}, not the user's id"],
      // The edit, the stage change and the delete.
      ['where "user_id" = ${userId} and "id" = ${current.id}::uuid', 'where "user_id" = ${userId} or "id" = ${current.id}::uuid', "update job_application has a top-level or in its where clause"],
      ['where "user_id" = ${userId} and "id" = ${id}::uuid and "status" <>', 'where "id" = ${id}::uuid and "status" <>', NO_FILTER("update", "job_application")],
      ['delete from "job_application" where "user_id" = ${userId} and "id" = ${id}::uuid', 'delete from "job_application" where "id" = ${id}::uuid', NO_FILTER("from", "job_application")],
      // The export's history read.
      ['from "job_application_event" where "user_id" = ${userId} order by "at", "id"', 'from "job_application_event" order by "at", "id"', "from job_application_event without a where clause"],
      // A data function that doesn't take the user's id first.
      ["export async function deleteJob(userId: string, db: Db, id: string)", "export async function deleteJob(db: Db, userId: string, id: string)", "deleteJob must take userId: string as its required first argument"],
    ];
    for (const [from, to, problem] of probes) {
      const broken = data.replace(from, to);
      expect(broken, from).not.toBe(data);
      expect(problems("lib/jobs-db.ts", broken), from).toContain(problem);
    }
    // Drizzle's builder on the tables is held to the same rules.
    const builder = `import { eq } from "drizzle-orm";\nimport { jobApplication, jobApplicationEvent } from "@/db/schema";\nimport type { Db } from "@/db/client";\n`;
    expect(problems("lib/jobs-db.ts", `${builder}export async function f(userId: string, db: Db) { return db.select().from(jobApplication); }`)).toContain(
      "from(jobApplication) needs one where() with eq(jobApplication.userId, userId) at its top level",
    );
    expect(problems("lib/jobs-db.ts", `${builder}export async function f(userId: string, db: Db) { return db.delete(jobApplicationEvent).where(eq(jobApplicationEvent.applicationId, userId)); }`)).toContain(
      "delete(jobApplicationEvent) needs one where() with eq(jobApplicationEvent.userId, userId) at its top level",
    );
    // Anywhere else, the tables can't be read, imported or reached through the relational API.
    expect(problems("lib/my-jobs.ts", "const q = sql`select * from \"job_application\" where \"status\" = 'offer'`;")).toContain("SQL that names a per-user table outside the allowed files");
    expect(problems("lib/settings.ts", "const q = sql`select count(*) from job_application_event where user_id = ${userId}`;")).toContain("SQL that names a per-user table outside the allowed files");
    expect(problems("app/actions/jobs.ts", `import { jobApplication } from "@/db/schema";`)[0]).toMatch(/^imports the jobApplication table: only /);
    expect(problems("app/actions/jobs.ts", `import { jobApplicationEvent } from "@/db/schema";`)[0]).toMatch(/^imports the jobApplicationEvent table: only /);
    expect(problems("lib/my-jobs.ts", "const rows = await db.query.jobApplication.findMany();")).toEqual(["reaches jobApplication through the relational API (db.query), which has no user filter"]);
    expect(problems("lib/my-jobs.ts", 'const rows = await db.query["job_application_event"].findMany();')).toEqual([
      "reaches job_application_event through the relational API (db.query), which has no user filter",
    ]);
    // Admins never see applications: not even a count, not even in a reviewed admin function.
    const admin = readFileSync(path.join(WEB, "lib/admin-db.ts"), "utf8");
    const counted = admin.replace('from "progress" where "done" and "done_at"', 'from "job_application" where "status" = \'offer\' and "done_at"');
    expect(counted).not.toBe(admin);
    expect(problems("lib/admin-db.ts", counted)).toContain("admin SQL that names job_application or job_application_event");
    const helper = `${admin}\nexport async function listAdminUsersJobs() { await requirePermission("users.view"); return sql\`select count(*) from "job_application_event"\`; }`;
    expect(problems("lib/admin-db.ts", helper)).toEqual(["cross-user SQL outside the reviewed admin functions", "admin SQL that names job_application or job_application_event"]);
    // And no admin module, page or action reads them today.
    const adminCode = files.filter((f) => /^(lib\/(admin|suggestions-admin|content-db)|app\/\(app\)\/admin\/|app\/actions\/(admin|content)\.ts$)/.test(f));
    expect(adminCode.length).toBeGreaterThan(10);
    for (const rel of adminCode) {
      expect(readFileSync(path.join(WEB, rel), "utf8"), rel).not.toMatch(/job_application|jobApplication|jobs-db|my-jobs/);
    }
  });

  it("covers the learning log (M10): a removed or weakened filter, another user's id, any other file, or an admin module is caught", () => {
    const data = readFileSync(path.join(WEB, "lib/log-db.ts"), "utf8");
    const NO_FILTER = (keyword: string, table: string) => `${keyword} ${table} without a top-level user_id = $n condition`;
    const probes: [string, string, string][] = [
      // The whole-log read (one statement): topics, revision aggregates, weak areas, the focus.
      ['from "learning_topic" where "user_id" = ${userId}) as topics', 'from "learning_topic") as topics', "from learning_topic without a where clause"],
      ['from "learning_revision" where "user_id" = ${userId} group by "topic_id"', 'from "learning_revision" group by "topic_id"', "from learning_revision without a where clause"],
      ['from "weak_area" where "user_id" = ${userId}) as weak', 'from "weak_area") as weak', "from weak_area without a where clause"],
      ['from "user_settings" where "user_id" = ${userId}) as focus', 'from "user_settings" where "user_id" = ${otherId}) as focus', NO_FILTER("from", "user_settings")],
      // The write's fingerprint guard.
      ['from "learning_topic" where "user_id" = ${userId}), \'\') || \'|\'', 'from "learning_topic"), \'\') || \'|\'', "from learning_topic without a where clause"],
      ['from "weak_area" where "user_id" = ${userId}), \'\'))', 'from "weak_area" where "user_id" = ${userId} or true), \'\'))', "from weak_area has a top-level or in its where clause"],
      // One topic's revisions, the menu count, Insights' days and the export.
      ['where "user_id" = ${userId} and "topic_id" = ${topicId}::uuid', 'where "topic_id" = ${topicId}::uuid', NO_FILTER("from", "learning_revision")],
      ['where "user_id" = ${userId} and "next_revision" <=', 'where "user_id" = ${userId} or "next_revision" <=', "from learning_topic has a top-level or in its where clause"],
      ['where "user_id" = ${userId} and "created_at" >= ${since', 'where "created_at" >= ${since', NO_FILTER("from", "learning_revision")],
      ['from "learning_revision" where "user_id" = ${userId} order by "revised_on", "id"`,\n    ),', 'from "learning_revision" order by "revised_on", "id"`,\n    ),', "from learning_revision without a where clause"],
      // The endpoint's remembered answers: the read and the 30-day prune.
      ['from "log_request" where "user_id" = ${userId} and "ref" in', 'from "log_request" where "ref" in', NO_FILTER("from", "log_request")],
      ['delete from "log_request" where "user_id" = ${userId} and "created_at" <', 'delete from "log_request" where "created_at" <', NO_FILTER("from", "log_request")],
      ['values (${userId}, ${ref}, ${opHash}, ${JSON.stringify(result)}::jsonb)', 'values (${otherId}, ${ref}, ${opHash}, ${JSON.stringify(result)}::jsonb)', "user_id is bound to ${otherId}, not the user's id"],
      // Writes: inserts for someone else, updates and deletes without the filter.
      ['values (${t.id}::uuid, ${userId}, ${t.name}', 'values (${t.id}::uuid, ${otherId}, ${t.name}', "user_id is bound to ${otherId}, not the user's id"],
      ['values (${m.topicId}::uuid, ${userId}, ${r.revisedOn}', 'values (${m.topicId}::uuid, ${otherId}, ${r.revisedOn}', "user_id is bound to ${otherId}, not the user's id"],
      ['values (${w.id}::uuid, ${userId}, ${w.text}', 'values (${w.id}::uuid, ${otherId}, ${w.text}', "user_id is bound to ${otherId}, not the user's id"],
      ['where "user_id" = ${userId} and "id" = ${t.id}::uuid', 'where "id" = ${t.id}::uuid', NO_FILTER("update", "learning_topic")],
      ['where "user_id" = ${userId} and "id" = ${m.id}::uuid', 'where "id" = ${m.id}::uuid', NO_FILTER("update", "weak_area")],
      ['delete from "learning_topic" where "user_id" = ${userId} and "id" = ${id}::uuid', 'delete from "learning_topic" where "id" = ${id}::uuid', NO_FILTER("from", "learning_topic")],
      ['on conflict ("user_id") do update set "current_focus"', 'on conflict ("current_focus") do update set "current_focus"', "on conflict without user_id in its target"],
      // A data function that doesn't take the user's id first.
      ["export async function deleteTopic(userId: string, db: Db, id: string)", "export async function deleteTopic(db: Db, userId: string, id: string)", "deleteTopic must take userId: string as its required first argument"],
    ];
    for (const [from, to, problem] of probes) {
      const broken = data.replace(from, to);
      expect(broken, from).not.toBe(data);
      expect(problems("lib/log-db.ts", broken), from).toContain(problem);
    }
    // Drizzle's builder on the tables is held to the same rules.
    const builder = `import { eq } from "drizzle-orm";\nimport { learningTopic, learningRevision, weakArea, logRequest } from "@/db/schema";\nimport type { Db } from "@/db/client";\n`;
    expect(problems("lib/log-db.ts", `${builder}export async function f(userId: string, db: Db) { return db.select().from(learningTopic); }`)).toContain(
      "from(learningTopic) needs one where() with eq(learningTopic.userId, userId) at its top level",
    );
    expect(problems("lib/log-db.ts", `${builder}export async function f(userId: string, db: Db) { return db.delete(learningRevision).where(eq(learningRevision.topicId, userId)); }`)).toContain(
      "delete(learningRevision) needs one where() with eq(learningRevision.userId, userId) at its top level",
    );
    expect(problems("lib/log-db.ts", `${builder}export async function f(userId: string, db: Db) { return db.update(weakArea).set({ text: "x" }); }`)).toContain(
      "update(weakArea) needs one where() with eq(weakArea.userId, userId) at its top level",
    );
    expect(problems("lib/log-db.ts", `${builder}export async function f(userId: string, db: Db) { return db.select().from(logRequest); }`)).toContain(
      "from(logRequest) needs one where() with eq(logRequest.userId, userId) at its top level",
    );
    // Anywhere else, the tables can't be read, imported or reached through the relational API: the
    // endpoint and the actions go through lib/log-db.ts.
    for (const rel of ["lib/my-log.ts", "lib/log-api.ts", "app/api/log/route.ts", "app/actions/log.ts"]) {
      expect(files, rel).toContain(rel);
      expect(problems(rel, "const q = sql`select * from \"learning_topic\" where \"name\" = 'x'`;"), rel).toContain("SQL that names a per-user table outside the allowed files");
      expect(problems(rel, "const q = sql`select count(*) from weak_area where user_id = ${userId}`;"), rel).toContain("SQL that names a per-user table outside the allowed files");
      expect(problems(rel, `import { learningRevision } from "@/db/schema";`)[0], rel).toMatch(/^imports the learningRevision table: only /);
    }
    expect(problems("lib/my-log.ts", "const rows = await db.query.learningTopic.findMany();")).toEqual(["reaches learningTopic through the relational API (db.query), which has no user filter"]);
    expect(problems("lib/my-log.ts", 'const rows = await db.query["log_request"].findMany();')).toEqual(["reaches log_request through the relational API (db.query), which has no user filter"]);
    // Admins never see the log: not even a count, not even in a reviewed admin function.
    const admin = readFileSync(path.join(WEB, "lib/admin-db.ts"), "utf8");
    const counted = admin.replace('from "progress" where "done" and "done_at"', 'from "learning_revision" where "result" = \'good\' and "done_at"');
    expect(counted).not.toBe(admin);
    expect(problems("lib/admin-db.ts", counted)).toContain("admin SQL that names the learning log");
    const helper = `${admin}\nexport async function listAdminUsersLog() { await requirePermission("users.view"); return sql\`select count(*) from "weak_area"\`; }`;
    expect(problems("lib/admin-db.ts", helper)).toEqual(["cross-user SQL outside the reviewed admin functions", "admin SQL that names the learning log"]);
    const adminCode = files.filter((f) => /^(lib\/(admin|suggestions-admin|content-db)|app\/\(app\)\/admin\/|app\/actions\/(admin|content)\.ts$)/.test(f));
    expect(adminCode.length).toBeGreaterThan(10);
    for (const rel of adminCode) {
      expect(readFileSync(path.join(WEB, rel), "utf8"), rel).not.toMatch(/learning_topic|learning_revision|weak_area|log_request|learningTopic|weakArea|log-db|my-log|current_focus|currentFocus/);
    }
  });

  it("covers the weekly plan (M12): a removed or weakened filter, another user's id, any other file, or an admin module is caught", () => {
    const data = readFileSync(path.join(WEB, "lib/plan-db.ts"), "utf8");
    const NO_FILTER = (keyword: string, table: string) => `${keyword} ${table} without a top-level user_id = $n condition`;
    const OTHER = "user_id is bound to ${otherId}, not the user's id";
    const probes: [string, string, string][] = [
      // Reads: a week range, one entry, everything (Download my data), the carry-over answer, Insights' tick days.
      ['from "plan_entry" where "user_id" = ${userId} and "week_start" between', 'from "plan_entry" where "week_start" between', NO_FILTER("from", "plan_entry")],
      ['where "user_id" = ${userId} and "id" = ${id}::uuid`);', 'where "id" = ${id}::uuid`);', NO_FILTER("from", "plan_entry")],
      ['from "plan_entry" where "user_id" = ${userId} order by', 'from "plan_entry" order by', "from plan_entry without a where clause"],
      ['from "user_settings" where "user_id" = ${userId}`', 'from "user_settings" where "user_id" = ${otherId}`', NO_FILTER("from", "user_settings")],
      ['where "user_id" = ${userId} and "done_at" >= ', 'where "user_id" = ${userId} or "done_at" >= ', "from plan_entry has a top-level or in its where clause"],
      // Adding: the week's count and the insert.
      ['where "user_id" = ${userId} and "week_start" = ${entry.week}::date', 'where "week_start" = ${entry.week}::date', NO_FILTER("from", "plan_entry")],
      ["select ${userId}, ${entry.week}::date", "select ${otherId}, ${entry.week}::date", OTHER],
      // Editing, removing, ticking.
      ['where "user_id" = ${userId} and "id" = ${current.id}::uuid', 'where "id" = ${current.id}::uuid', NO_FILTER("update", "plan_entry")],
      ['delete from "plan_entry" where "user_id" = ${userId} and "id"', 'delete from "plan_entry" where "id"', NO_FILTER("from", "plan_entry")],
      ['where "user_id" = ${userId} and "id" = ${id}::uuid and "item_id" is null', 'where "id" = ${id}::uuid and "item_id" is null', NO_FILTER("update", "plan_entry")],
      // Carry-over: the candidates, the insert and marking the originals moved.
      ['where p."user_id" = ${userId} and p."week_start" = ${fromWeek}::date', 'where p."week_start" = ${fromWeek}::date', NO_FILTER("from", "plan_entry")],
      ["select ${userId}, ${toWeek}::date, pick", "select ${otherId}, ${toWeek}::date, pick", OTHER],
      ['where "user_id" = ${userId} and "id" in (select pick."id" from pick)', 'where "id" in (select pick."id" from pick)', NO_FILTER("update", "plan_entry")],
      // "Not now": the settings row.
      ["values (${userId}, ${week}::date, now())", "values (${otherId}, ${week}::date, now())", OTHER],
      ['on conflict ("user_id") do update set "plan_carryover_dismissed"', 'on conflict ("plan_carryover_dismissed") do update set "plan_carryover_dismissed"', "on conflict without user_id in its target"],
      // A data function that doesn't take the user's id first.
      ["export async function deletePlanEntry(userId: string, db: Db, id: string)", "export async function deletePlanEntry(db: Db, userId: string, id: string)", "deletePlanEntry must take userId: string as its required first argument"],
    ];
    for (const [from, to, problem] of probes) {
      const broken = data.replace(from, to);
      expect(broken, from).not.toBe(data);
      expect(problems("lib/plan-db.ts", broken), from).toContain(problem);
    }
    // Drizzle's builder on the table is held to the same rules.
    const builder = `import { eq } from "drizzle-orm";\nimport { planEntry } from "@/db/schema";\nimport type { Db } from "@/db/client";\n`;
    expect(problems("lib/plan-db.ts", `${builder}export async function f(userId: string, db: Db) { return db.select().from(planEntry); }`)).toContain(
      "from(planEntry) needs one where() with eq(planEntry.userId, userId) at its top level",
    );
    expect(problems("lib/plan-db.ts", `${builder}export async function f(userId: string, db: Db) { return db.delete(planEntry).where(eq(planEntry.itemId, userId)); }`)).toContain(
      "delete(planEntry) needs one where() with eq(planEntry.userId, userId) at its top level",
    );
    // Anywhere else, the table can't be read, imported or reached through the relational API: the
    // pages, actions and exports go through lib/plan-db.ts.
    for (const rel of ["lib/my-plan.ts", "lib/plan.ts", "app/actions/plan.ts", "lib/settings.ts", "lib/data.ts"]) {
      expect(files, rel).toContain(rel);
      expect(problems(rel, 'const q = sql`select * from "plan_entry" where "title" = \'x\'`;'), rel).toContain("SQL that names a per-user table outside the allowed files");
      expect(problems(rel, "const q = sql`select count(*) from plan_entry where user_id = ${userId}`;"), rel).toContain("SQL that names a per-user table outside the allowed files");
      expect(problems(rel, `import { planEntry } from "@/db/schema";`)[0], rel).toMatch(/^imports the planEntry table: only /);
    }
    expect(problems("lib/my-plan.ts", "const rows = await db.query.planEntry.findMany();")).toEqual(["reaches planEntry through the relational API (db.query), which has no user filter"]);
    // Admins never see plans: not even a count, nor who has the section on.
    const admin = readFileSync(path.join(WEB, "lib/admin-db.ts"), "utf8");
    const counted = admin.replace('from "progress" where "done" and "done_at"', 'from "plan_entry" where "done_at" is not null and "done_at"');
    expect(counted).not.toBe(admin);
    expect(problems("lib/admin-db.ts", counted)).toContain("admin SQL that names the weekly plan");
    const helper = `${admin}\nexport async function listAdminUsersPlan() { await requirePermission("users.view"); return sql\`select count(*) from "plan_entry"\`; }`;
    expect(problems("lib/admin-db.ts", helper)).toEqual(["cross-user SQL outside the reviewed admin functions", "admin SQL that names the weekly plan"]);
    const adminCode = files.filter((f) => /^(lib\/(admin|suggestions-admin|content-db)|app\/\(app\)\/admin\/|app\/actions\/(admin|content)\.ts$)/.test(f));
    expect(adminCode.length).toBeGreaterThan(10);
    for (const rel of adminCode) {
      expect(readFileSync(path.join(WEB, rel), "utf8"), rel).not.toMatch(/plan_entry|planEntry|plan-db|my-plan|show_plan|showPlan|plan_carryover|planCarryover/);
    }
  });

  it("every reviewed admin function exists and is exported", () => {
    for (const [file, names] of ADMIN_FILES) {
      const source = readFileSync(path.join(WEB, file), "utf8");
      for (const name of names) expect(source).toContain(`export async function ${name}(`);
    }
  });
});

describe("the checker catches", () => {
  const DATA = "lib/progress-db.ts";
  const header = `import { and, eq, ne, or, sql } from "drizzle-orm";\nimport { progress, progressEvent } from "@/db/schema";\nimport type { Db } from "@/db/client";\n`;
  const fn = (body: string) => `${header}export async function f(userId: string, db: Db) { ${body} }`;

  // Every probe from the M4a review, plus the original rules.
  it.each([
    // Review probes.
    ["the relational API in any file", "app/(app)/page.tsx", `const rows = await db.query.progress.findMany();`, "reaches progress through the relational API (db.query), which has no user filter"],
    ["the relational API by key", DATA, fn(`return db.query["progress_event"].findMany();`), "reaches progress_event through the relational API (db.query), which has no user filter"],
    ["a table inside a sql template", DATA, fn("return db.execute(sql`select * from ${progress}`);"), "uses the progress table outside .from(), .update(), .delete() or .insert()"],
    ["$count", DATA, fn(`return db.$count(progress);`), "uses the progress table outside .from(), .update(), .delete() or .insert()"],
    ["a left join", DATA, fn(`return db.select().from(progressEvent).leftJoin(progress, eq(progress.itemId, progressEvent.itemId)).where(eq(progressEvent.userId, userId));`), "uses the progress table outside .from(), .update(), .delete() or .insert()"],
    ["an inner join", DATA, fn(`return db.select().from(progress).innerJoin(progressEvent, sql\`true\`).where(eq(progress.userId, userId));`), "uses the progressEvent table outside .from(), .update(), .delete() or .insert()"],
    ["ne instead of eq", DATA, fn(`return db.select().from(progress).where(ne(progress.userId, userId));`), "from(progress) needs one where() with eq(progress.userId, userId) at its top level"],
    ["the filter under or", DATA, fn("return db.select().from(progress).where(or(eq(progress.userId, userId), sql`true`));"), "from(progress) needs one where() with eq(progress.userId, userId) at its top level"],
    ["raw user_id = user_id", DATA, fn("return db.execute(sql`select note from progress where user_id = user_id and ${userId} = ${userId}`);"), "from progress without a top-level user_id = $n condition"],
    ["raw user_id = $1 or true", "scripts/lib/import-core.mjs", `export async function f(db, userId) { return db.query("select note from progress where user_id = $1 or true", [userId]); }`, "from progress has a top-level or in its where clause"],
    ["the table in a variable", DATA, fn(`const t = progress; return db.select().from(t);`), "uses the progress table outside .from(), .update(), .delete() or .insert()"],
    ["an exported arrow function taking Db", DATA, `${header}export const f = async (db: Db, userId: string) => db.select().from(progress).where(eq(progress.userId, userId));`, "f must take userId: string as its required first argument"],
    ["a cached arrow function taking Db", DATA, `${header}export const f = cache(async (db: Db) => 1);`, "f must take userId: string as its required first argument"],
    // Further holes of the same kind.
    ["a filter on another value", DATA, fn(`const other = "x"; return db.select().from(progress).where(eq(progress.userId, other));`), "from(progress) needs one where() with eq(progress.userId, userId) at its top level"],
    ["a second where() replacing the first", DATA, fn(`return db.select().from(progress).where(eq(progress.userId, userId)).where(sql\`true\`);`), "from(progress) needs one where() with eq(progress.userId, userId) at its top level"],
    ["$dynamic()", DATA, fn(`return db.select().from(progress).where(eq(progress.userId, userId)).$dynamic();`), "from(progress) uses $dynamic(), which hides conditions from this check"],
    ["a query outside a userId function", DATA, `${header}export async function f(db: Db, id: string) { return 1; }\nasync function g(db: Db, id: string) { return db.select().from(progress).where(eq(progress.userId, id)); }`, "from(progress) outside a function with a userId parameter"],
    ["an update moving rows to another user", DATA, fn(`await db.update(progress).set({ userId: "someone-else" }).where(eq(progress.userId, userId));`), "update(progress) must set fields by name, never userId"],
    ["an insert for another user", DATA, fn(`await db.insert(progress).values({ userId: "someone-else", itemId: "l1-1" });`), "insert into progress without userId: userId in values()"],
    ["an upsert targeting the item alone", DATA, fn(`await db.insert(progress).values({ userId, itemId: "l1-1" }).onConflictDoUpdate({ target: progress.itemId, set: { done: true } });`), "upsert on progress without progress.userId in its target"],
    ["a select without where", DATA, fn(`return db.select().from(progress);`), "from(progress) needs one where() with eq(progress.userId, userId) at its top level"],
    ["a delete without where", DATA, fn(`await db.delete(progressEvent);`), "delete(progressEvent) needs one where() with eq(progressEvent.userId, userId) at its top level"],
    ["sql.identifier", DATA, fn(`return sql.identifier("progress");`), "names a per-user table through sql.identifier(), which hides it from this check"],
    ["raw SQL without a where", "scripts/lib/import-core.mjs", "const Q = `delete from \"progress_event\"`;", "from progress_event without a where clause"],
    ["a sub-query without its own filter", "scripts/lib/import-core.mjs", "const Q = `select * from progress where user_id = $1 and item_id in (select item_id from progress_event where kind = 'done')`;", "from progress_event without a top-level user_id = $n condition"],
    ["a raw insert without user_id", "scripts/lib/import-core.mjs", "const Q = `insert into progress (item_id, done) values ($1, $2)`;", "insert into progress without a user_id column"],
    ["an upsert on item_id alone", "scripts/lib/import-core.mjs", "const Q = `insert into progress (user_id, item_id) values ($1, $2) on conflict (item_id) do nothing`;", "on conflict without user_id in its target"],
    ["an upsert that moves rows", "scripts/lib/import-core.mjs", "const Q = `insert into progress (user_id, item_id) values ($1, $2) on conflict (user_id, item_id) do update set user_id = 'x'`;", "on conflict do update sets user_id"],
    ["a raw update that moves rows", "scripts/lib/import-core.mjs", "const Q = `update progress set user_id = $2 where user_id = $1`;", "update progress sets user_id"],
    ["an insert binding user_id to another value", DATA, fn("return db.execute(sql`insert into progress (user_id, item_id) values (${id}, ${id})`);"), "user_id is bound to ${id}, not the user's id"],
    ["an insert-select binding user_id to another value", DATA, fn("return db.execute(sql`insert into progress_event (user_id, item_id, kind) select ${other}, item_id, 'done' from up`);"), "user_id is bound to ${other}, not the user's id"],
    ["a parameter other than userId bound to user_id", "scripts/lib/import-core.mjs", `export async function f(db, userId, id) { return db.query("select note from progress where user_id = $2", [userId, id]); }`, "SQL on a per-user table that is not given userId"],
    ["SQL sent without userId", "scripts/lib/import-core.mjs", `export async function f(db, userId, id) { return db.query("select note from progress where user_id = $1", [id]); }`, "SQL on a per-user table that is not given userId"],
    ["SQL sent outside a userId function", "scripts/lib/import-core.mjs", `const Q = "select note from progress where user_id = $1";\nexport async function f(db, id) { return db.query(Q, [id]); }`, "SQL on a per-user table outside a function with a userId parameter"],
    ["a data function without userId first", DATA, `${header}export async function f(db: Db, userId: string) { return db.select().from(progress).where(eq(progress.userId, userId)); }`, "f must take userId: string as its required first argument"],
    ["an optional userId", DATA, `${header}export async function f(userId: string = "", db: Db) { return 1; }`, "f must take userId: string as its required first argument"],
  ])("%s", (_label, file, source, problem) => {
    expect(problems(file, source)).toContain(problem);
  });

  // M4b: user_settings and export_token are per-user tables too.
  it.each([
    ["an unscoped settings read", DATA, fn(`return db.select().from(userSettings);`), "from(userSettings) needs one where() with eq(userSettings.userId, userId) at its top level"],
    ["a settings update for everyone", DATA, fn(`await db.update(userSettings).set({ showScaler: true });`), "update(userSettings) needs one where() with eq(userSettings.userId, userId) at its top level"],
    ["an export key lookup without a user", DATA, fn("return db.execute(sql`select user_id from export_token where token_hash = ${id}`);"), "from export_token without a top-level user_id = $n condition"],
    ["raw SQL on user_settings outside the allowed files", "lib/settings.ts", "const q = `update user_settings set show_scaler = true where user_id = $1`;", "SQL that names a per-user table outside the allowed files"],
    ["an upsert on user_settings on another key", DATA, fn("return db.execute(sql`insert into user_settings (user_id) values (${userId}) on conflict (show_scaler) do nothing`);"), "on conflict without user_id in its target"],
    ["an upsert whose table is hidden in a placeholder", "lib/places.ts", "const q = sql`insert into ${t} (key) values ($1) on conflict (key) do nothing`;", "SQL that names a per-user table outside the allowed files"],
  ])("%s", (_label, file, source, problem) => {
    const withTables = source.replace('import { progress, progressEvent } from "@/db/schema";', 'import { progress, progressEvent, userSettings, exportToken } from "@/db/schema";');
    expect(problems(file, withTables)).toContain(problem);
  });

  describe("in an admin module", () => {
    const ADMIN = "lib/admin-db.ts";
    const top = `import { sql } from "drizzle-orm";\n`;
    it.each([
      ["an exported function without the permission check", `${top}export async function getAdminOverview() { return 1; }`, "getAdminOverview must start with await requirePermission(…)"],
      ["the check after other work", `${top}export async function getAdminOverview() { const db = await getDb(); await requirePermission("metrics.view"); }`, "getAdminOverview must start with await requirePermission(…)"],
      ["the check not awaited", `${top}export async function getAdminOverview() { requirePermission("metrics.view"); }`, "getAdminOverview must start with await requirePermission(…)"],
      ["an exported arrow function without it", `${top}export const f = async () => 1;`, "f must start with await requirePermission(…)"],
      ["cross-user SQL in a function not reviewed", `${top}export async function listAuditLog() { await requirePermission("audit.view"); return sql\`select count(*) from progress\`; }`, "cross-user SQL outside the reviewed admin functions"],
      ["cross-user SQL in a helper", `${top}async function helper() { return sql\`select count(*) from progress\`; }`, "cross-user SQL outside the reviewed admin functions"],
      ["note text", `${top}export async function listAdminUsers() { await requirePermission("users.view"); return sql\`select note from progress\`; }`, "admin SQL that names note, link, token_hash or email"],
      ["links", `${top}export async function listAdminUsers() { await requirePermission("users.view"); return sql\`select count(*) from progress where link <> ''\`; }`, "admin SQL that names note, link, token_hash or email"],
      ["emails", `${top}export async function listAdminUsers() { await requirePermission("users.view"); return sql\`select count(*) from progress p join "user" u on u.id = p.user_id where u.email like '%x'\`; }`, "admin SQL that names note, link, token_hash or email"],
      ["stars (M9)", `${top}export async function listAdminUsers() { await requirePermission("users.view"); return sql\`select count(*) from progress where starred_at is not null\`; }`, "admin SQL that names starred_at or started_at"],
      ["in progress (M9)", `${top}export async function listAdminUsers() { await requirePermission("users.view"); return sql\`select count(*) from progress where started_at is not null\`; }`, "admin SQL that names starred_at or started_at"],
      ["settings", `${top}export async function listAdminUsers() { await requirePermission("users.view"); return sql\`select * from user_settings\`; }`, "admin SQL that names user_settings, export_token, user_notification_state or push_subscription"],
      ["a table object", `import { progress } from "@/db/schema";\n`, "imports the progress table: admin modules use reviewed SQL only"],
    ])("%s", (_label, source, problem) => {
      expect(problems(ADMIN, source)).toContain(problem);
    });

    it("accepts a reviewed count behind the permission check", () => {
      const ok = `${top}export async function listAdminUsers() {\n  const actor = await requirePermission("users.view");\n  return sql\`select count(*) from progress where done\`;\n}`;
      expect(problems(ADMIN, ok)).toEqual([]);
    });
  });

  it("any other file that imports the tables or writes SQL naming them", () => {
    const page = `import { progress } from "@/db/schema";\nconst q = "select note from progress where user_id = $1";`;
    expect(problems("app/(app)/page.tsx", page)).toEqual([
      "imports the progress table: only lib/progress-db.ts, lib/settings-db.ts, lib/notification-db.ts, lib/push-db.ts, lib/suggestions-db.ts, lib/jobs-db.ts, lib/log-db.ts, lib/plan-db.ts, scripts/lib/import-core.mjs, scripts/e2e-seed.mjs may query it",
      "SQL that names a per-user table outside the allowed files",
    ]);
  });

  it("a reviewed cross-user statement only where it is listed, and only exactly as listed", () => {
    expect(problems("scripts/lib/migrate-check.mjs", `const q = "select count(*)::int as n from progress";`)).toEqual([]);
    expect(problems("scripts/lib/migrate-check.mjs", `const q = "select note from progress";`)).toContain("SQL that names a per-user table outside the allowed files");
    expect(problems("lib/data.ts", `const q = "select count(*)::int as n from progress";`)).toContain("SQL that names a per-user table outside the allowed files");
  });

  it("aliasing tricks that would hide a table", () => {
    expect(problems(DATA, `import { progress as p } from "@/db/schema";`)).toContain("renames the progress table on import, which hides it from this check");
    expect(problems(DATA, `import * as schema from "@/db/schema";`)).toContain("imports the schema as a namespace, which hides table use from this check");
  });
});

describe("the checker accepts", () => {
  it("scoped Drizzle queries", () => {
    const ok = `import { and, eq } from "drizzle-orm";\nimport { progress } from "@/db/schema";\nimport type { Db } from "@/db/client";\ntype Row = typeof progress.$inferSelect;
export async function f(userId: string, db: Db, id: string) {
  await db.select({ id: progress.itemId }).from(progress).where(and(eq(progress.userId, userId), eq(progress.itemId, id)));
  await db.update(progress).set({ done: true }).where(eq(progress.userId, userId));
  await db.insert(progress).values({ userId, itemId: id }).onConflictDoUpdate({ target: [progress.userId, progress.itemId], set: { done: true } });
}`;
    expect(problems("lib/progress-db.ts", ok)).toEqual([]);
  });

  it("scoped SQL", () => {
    expect(checkSqlText(`select item_id from progress where user_id = $1 and item_id = any($2)`)).toEqual([]);
    expect(checkSqlText(`select * from "progress" where ("progress"."user_id" = $1 and "progress"."item_id" = $2) order by 1`)).toEqual([]);
    expect(checkSqlText("select * from progress where user_id = ${userId} and (done or note <> '')")).toEqual([]);
    expect(checkSqlText(`insert into "progress" ("user_id", "item_id") values ($1, $2) on conflict ("user_id", "item_id") do nothing`)).toEqual([]);
    expect(checkSqlText(`update progress set done = true where user_id = $1`)).toEqual([]);
    // Mentions that are not table references.
    expect(checkSqlText(`select to_regclass('public.progress_event')`)).toEqual([]);
    expect(checkSqlText(`returning "progress".*`)).toEqual([]);
    // Upserts on tables that aren't per-user (app_setting, user_permission) are not this check's business.
    expect(checkSqlText(`insert into "app_setting" ("key", "value") values ('user_cap', $1) on conflict ("key") do update set "value" = excluded."value"`)).toEqual([]);
    expect(problems("lib/places.ts", "const q = `insert into \"app_setting\" (\"key\") values ($1) on conflict (\"key\") do nothing`;")).toEqual([]);
  });
});
