// End-to-end tests only: creates a fresh local test database with a made-up owner, the session
// every test shares, and spare sessions for tests that sign out, so Playwright can sign in without
// GitHub. The owner is "Sam Example" (initials "SE") with a made-up GitHub avatar URL (u/0, not a
// real account). The browser never fetches it: tests/e2e/fixtures.ts answers every request to
// avatars.githubusercontent.com with a solid-colour PNG made in the test. playwright.config.ts runs
// it right before `next start`; the browser then sends a cookie signed with the test run's secret.
//
// It also adds a second made-up user ("Alex Other", scripts/lib/e2e-data.mjs) with saved progress
// and no session. The owner starts with nothing saved (the @fresh tests check that), so any of
// Alex's rows showing up on the owner's pages would fail them. Every progress row has its user_id.
//
// M4b adds made-up users in every state (E2E_USERS): another active user with progress and a Claude
// export key (its hash only, E2E_EXPORT_KEY_HASH), a waitlisted user, a suspended user (with
// sessions, to prove they end on sight), and an admin with some permissions. Each gets its own
// sessions (E2E_USER_SESSION_TOKENS, one per project and attempt).
//
// Nothing in the app knows about this: there is no test sign-in route or flag in production code.
// The seed refuses to run unless scripts/lib/e2e-guard.mjs passes (E2E_AUTH=1, not on Vercel, no
// DATABASE_URL, and a folder named pglite-e2e* directly inside web/.data/).
import { randomBytes, scryptSync } from "node:crypto";
import { rmSync, writeFileSync } from "node:fs";
import { checkE2eSeedEnv } from "./lib/e2e-guard.mjs";
import { openScriptDb } from "./lib/db.mjs";
import {
  E2E_EVENT_HISTORY_START,
  E2E_INSIGHTS_DONE,
  E2E_INSIGHTS_EVENTS_NOW,
  e2eInsightsSeedFile,
  e2eIstDate,
  e2eIstMonday,
  E2E_ACTIVE_DONE,
  E2E_ACTIVE_NOTE,
  E2E_OTHER_DONE,
  E2E_OTHER_GITHUB_ID,
  E2E_OTHER_LINK,
  E2E_OTHER_NOTE,
  E2E_OTHER_USER,
  E2E_PLAN_LAST_WEEK,
  E2E_PLAN_ON_ROLES,
  E2E_PLAN_ROLES,
  E2E_PLAN_STARTED,
  E2E_PUSH_DEVICE_LABELS,
  E2E_SCALER_CODE,
  E2E_TOUR_BANNER_DONE,
  E2E_TOUR_BANNER_ROLES,
  E2E_SHARED_LOGIN_PEOPLE,
  E2E_TARGETS,
  E2E_USERS,
  e2eSuggesterSeed,
  E2E_TODAY_ANY_DAY,
  E2E_TODAY_TASKS,
  E2E_TODAY_TOPICS,
  e2eDateIn,
  e2eTodaySeedFile,
  e2eTodayZones,
} from "./lib/e2e-data.mjs";

/** Made-up avatar URL for the test owner. u/0 is not a GitHub account; tests route it anyway. */
const E2E_OWNER_IMAGE = "https://avatars.githubusercontent.com/u/0?v=4";

const check = checkE2eSeedEnv(process.env);
if (!check.ok) {
  console.error(`e2e seed refused: ${check.reason}`);
  process.exit(1);
}

rmSync(check.dataDir, { recursive: true, force: true });
rmSync(e2eInsightsSeedFile(check.dataDir), { force: true });
rmSync(e2eTodaySeedFile(check.dataDir), { force: true });
const db = await openScriptDb({ kind: "pglite", dataDir: check.dataDir });
try {
  await db.query(
    `insert into "user" (id, name, email, email_verified, image, created_at, updated_at)
     values ('e2e-owner', 'Sam Example', 'owner@example.com', true, $1, now(), now())`,
    [E2E_OWNER_IMAGE],
  );
  await db.query(
    `insert into account (id, account_id, provider_id, user_id, created_at, updated_at)
     values ('e2e-owner-github', $1, 'github', 'e2e-owner', now(), now())`,
    [check.ownerId],
  );
  if (E2E_OTHER_GITHUB_ID === check.ownerId) throw new Error("The second test user must not have the owner's GitHub id.");
  await db.query(
    `insert into "user" (id, name, email, email_verified, created_at, updated_at)
     values ($1, 'Alex Other', 'other@example.com', true, now(), now())`,
    [E2E_OTHER_USER],
  );
  await db.query(
    `insert into account (id, account_id, provider_id, user_id, created_at, updated_at)
     values ('e2e-other-github', $1, 'github', $2, now(), now())`,
    [E2E_OTHER_GITHUB_ID, E2E_OTHER_USER],
  );
  for (const itemId of E2E_OTHER_DONE) {
    await db.query(
      `insert into progress (user_id, item_id, done, note, link, done_at, updated_at)
       values ($1, $2, true, $3, $4, now(), now())`,
      [E2E_OTHER_USER, itemId, E2E_OTHER_NOTE, E2E_OTHER_LINK],
    );
  }
  await db.query(`insert into progress (user_id, item_id, note, updated_at) values ($1, 'journal', $2, now())`, [E2E_OTHER_USER, E2E_OTHER_NOTE]);

  // M4b users. The waitlisted user joined a day ago; the owner's GitHub login is set as sign-in would.
  await db.query(`update "user" set github_login = 'sam-example' where id = 'e2e-owner'`);
  for (const u of [...Object.values(E2E_USERS), ...Object.values(E2E_TARGETS), ...E2E_SHARED_LOGIN_PEOPLE]) {
    // Wren Waiting joined a day ago; every spare waitlisted user an hour ago, so Wren stays first.
    const joined = u.id === E2E_USERS.waitlisted.id ? "1 day" : "1 hour";
    await db.query(
      `insert into "user" (id, name, email, email_verified, github_login, status, activated_at, waitlisted_at, created_at, updated_at)
       values ($1, $2, $3, true, $4, $5,
         case when $5 = 'active' then now() end, case when $5 = 'waitlisted' then now() - $6::interval end, now() - interval '2 days', now())`,
      [u.id, u.name, `${u.id}@example.com`, u.login, u.status, joined],
    );
    await db.query(
      `insert into account (id, account_id, provider_id, user_id, created_at, updated_at) values ($1, $2, 'github', $3, now(), now())`,
      [`${u.id}-github`, u.githubId, u.id],
    );
    for (const permission of u.permissions ?? []) {
      await db.query(`insert into user_permission (user_id, permission, granted_by) values ($1, $2, 'e2e-owner')`, [u.id, permission]);
    }
  }
  for (const itemId of E2E_ACTIVE_DONE) {
    await db.query(
      `insert into progress (user_id, item_id, done, note, done_at, updated_at) values ($1, $2, true, $3, now(), now())`,
      [E2E_USERS.active.id, itemId, E2E_ACTIVE_NOTE],
    );
  }
  // M5a: every spare "insights" user, and M5b's "goal" users, get the same made-up history
  // (E2E_INSIGHTS_DONE). A completion gets its "done" event only from the first day of save history
  // on, as the app would have written it. None of them has a weekly goal to start with.
  const seedNow = Date.now();
  for (const u of Object.values(E2E_USERS).filter((x) => x.id.startsWith("e2e-insights-") || x.id.startsWith("e2e-goal-"))) {
    for (const { itemId, weeksAgo } of E2E_INSIGHTS_DONE) {
      const at = e2eIstMonday(seedNow, weeksAgo);
      await db.query(`insert into progress (user_id, item_id, done, done_at, updated_at) values ($1, $2, true, $3, $3)`, [u.id, itemId, at]);
      if (e2eIstDate(at) >= E2E_EVENT_HISTORY_START) {
        await db.query(`insert into progress_event (user_id, item_id, kind, at) values ($1, $2, 'done', $3)`, [u.id, itemId, at]);
      }
    }
    await db.query(`update progress set note = $3, link = $4 where user_id = $1 and item_id = $2`, [u.id, "l1-1", "Made-up note for the Insights tests.", "https://example.com/insights"]);
    await db.query(`insert into progress (user_id, item_id, done, updated_at) values ($1, 'l1-5', false, now())`, [u.id]);
    for (const { itemId, kind } of E2E_INSIGHTS_EVENTS_NOW) {
      await db.query(`insert into progress_event (user_id, item_id, kind, at) values ($1, $2, $3, now())`, [u.id, itemId, kind]);
    }
  }

  // M11: the welcome tour (user_tour; no row means not seen). Every made-up person is created after
  // migration 0012, so without a row the tour would open on their first Home visit, over the other
  // tests. So everyone has seen it and dismissed the one-time "New" banner, and no existing layout
  // changes, except the tour's own users (tests/e2e/tour.spec.ts): "tour" (new: no row) and the
  // banner users (seen, as 0012 marks accounts from before M11, banner not dismissed; one done item,
  // so the first-visit banner doesn't show instead). No settings rows: the tour never needs one.
  const tourBannerIds = Object.values(E2E_USERS)
    .filter((u) => E2E_TOUR_BANNER_ROLES.some((role) => u.id.startsWith(`e2e-${role}-`)))
    .map((u) => u.id);
  const tourNewIds = Object.values(E2E_USERS)
    .filter((u) => u.newUser === true)
    .map((u) => u.id);
  const tourOwnIds = new Set([...tourBannerIds, ...tourNewIds]);
  const everyone = ["e2e-owner", E2E_OTHER_USER, ...[...Object.values(E2E_USERS), ...Object.values(E2E_TARGETS), ...E2E_SHARED_LOGIN_PEOPLE].map((u) => u.id)];
  for (const id of everyone.filter((x) => !tourOwnIds.has(x))) {
    await db.query(`insert into user_tour (user_id, seen_at, banner_dismissed_at) values ($1, now(), now())`, [id]);
  }
  for (const id of tourBannerIds) {
    await db.query(`insert into user_tour (user_id, seen_at) values ($1, now() - interval '1 day')`, [id]);
  }
  // The made-up people now pass migration 0003's default cap of 100 active users (M11 added 18), so
  // the admin tests would find every place taken. The test database's cap is raised to keep free
  // places, as those tests expect; they read the cap from the page, never assume 100.
  await db.query(`update app_setting set value = '160' where key = 'user_cap'`);
  for (const id of tourBannerIds) {
    await db.query(`insert into progress (user_id, item_id, done, done_at, updated_at) values ($1, $2, true, now(), now())`, [id, E2E_TOUR_BANNER_DONE]);
  }

  // M12: the weekly plan's users (tests/e2e/plan.spec.ts). "plan" starts with one item In progress
  // (nothing done, so Home still shows the first-visit banner). All four have last week's entries
  // (IST weeks: they keep the default zone); the carry-over users have the Plan section on.
  for (const u of Object.values(E2E_USERS).filter((x) => x.id.startsWith("e2e-plan-"))) {
    await db.query(`insert into progress (user_id, item_id, started_at, updated_at) values ($1, $2, now() - interval '1 day', now())`, [u.id, E2E_PLAN_STARTED]);
  }
  const lastWeek = e2eIstDate(e2eIstMonday(seedNow, 1));
  const hasRole = (roles, u) => roles.some((role) => u.id.startsWith(`e2e-${role}-`));
  for (const u of Object.values(E2E_USERS).filter((x) => hasRole(E2E_PLAN_ROLES, x))) {
    if (hasRole(E2E_PLAN_ON_ROLES, u)) await db.query(`insert into user_settings (user_id, show_plan) values ($1, true)`, [u.id]);
    for (const [i, e] of E2E_PLAN_LAST_WEEK.entries()) {
      await db.query(
        `insert into plan_entry (user_id, week_start, item_id, title, day, note, done_at, created_at, updated_at)
         values ($1, $2, $3, $4, $5, $6, case when $7 then now() end, now() - make_interval(days => 7, mins => $8), now() - make_interval(days => 7, mins => $8))`,
        [u.id, lastWeek, e.itemId, e.title, e.day, e.note, e.done, 60 - i],
      );
    }
  }

  // M35: the "today" users (tests/e2e/today.spec.ts): every section on, a zone where today has a class
  // when there is one, three entries for today and one for any day, three topics due, and one done
  // item, so Home doesn't show the first-visit banner.
  const zones = e2eTodayZones(seedNow);
  const todayZone = zones.classZone ?? "Asia/Kolkata";
  const day = e2eDateIn(todayZone, seedNow);
  for (const u of Object.values(E2E_USERS).filter((x) => x.id.startsWith("e2e-today-"))) {
    await db.query(
      `insert into user_settings (user_id, show_reading, show_scaler, show_certs, show_projects, show_career, show_jobs, show_log, show_plan, scaler_unlocked_at, time_zone)
       values ($1, true, true, true, true, true, true, true, true, now(), $2)`,
      [u.id, todayZone],
    );
    await db.query(`insert into progress (user_id, item_id, done, done_at, updated_at) values ($1, 'k1', true, now(), now())`, [u.id]);
    for (const [i, title] of [...E2E_TODAY_TASKS, E2E_TODAY_ANY_DAY].entries()) {
      await db.query(
        `insert into plan_entry (user_id, week_start, title, day, created_at, updated_at)
         values ($1, date_trunc('week', $2::date)::date, $3, case when $4 then extract(isodow from $2::date)::smallint end, now() - make_interval(mins => $5), now())`,
        [u.id, day, title, i < E2E_TODAY_TASKS.length, 30 - i],
      );
    }
    for (const t of E2E_TODAY_TOPICS) {
      await db.query(`insert into learning_topic (user_id, name, first_learned, next_revision) values ($1, $2, $3::date - 10, $3::date - $4::int)`, [u.id, t.name, day, t.overdue]);
    }
  }
  writeFileSync(e2eTodaySeedFile(check.dataDir), JSON.stringify(zones));

  // M6b: every spare "pushfull" user starts with the most devices allowed (E2E_PUSH_DEVICE_LABELS).
  // Made-up endpoints and keys in the stored format (p256dh 65 bytes starting 0x04, auth 16 bytes).
  const fakeP256dh = Buffer.concat([Buffer.from([4]), Buffer.alloc(64, 7)]).toString("base64url");
  const fakeAuth = Buffer.alloc(16, 9).toString("base64url");
  for (const u of Object.values(E2E_USERS).filter((x) => x.id.startsWith("e2e-pushfull-"))) {
    for (const [i, label] of E2E_PUSH_DEVICE_LABELS.entries()) {
      await db.query(
        `insert into push_subscription (user_id, endpoint, p256dh, auth, label, created_at) values ($1, $2, $3, $4, $5, now() - make_interval(days => $6))`,
        [u.id, `https://fcm.googleapis.com/fcm/send/e2e-seed-${u.id}-${i + 1}`, fakeP256dh, fakeAuth, label, i + 1],
      );
    }
  }

  // M6c: made-up suggestions: each "suggester" target has four waiting for the owner to act on (e2eSuggesterSeed).
  const seedSuggestions = async (userId, rows) => {
    for (const r of rows) {
      const decided = r.status === "declined";
      await db.query(
        `insert into content_suggestion (user_id, kind, task_id, title, url, by_line, why, status, created_at, decided_at, decided_by)
         values ($1, $2, $3, $4, $5, $6, $7, $8, now() - make_interval(hours => $9), case when $10 then now() - interval '1 hour' end, case when $10 then 'e2e-owner' end)`,
        [userId, r.kind, r.taskId, r.title, r.url, r.by, r.why, r.status, r.hoursAgo, decided],
      );
    }
  };
  for (const [key, u] of Object.entries(E2E_TARGETS).filter(([k]) => k.startsWith("suggester-"))) {
    await seedSuggestions(u.id, e2eSuggesterSeed(key.slice("suggester-".length)));
  }

  writeFileSync(
    e2eInsightsSeedFile(check.dataDir),
    JSON.stringify({ monday: e2eIstDate(e2eIstMonday(seedNow, 0)), today: e2eIstDate(new Date(seedNow)) }),
  );

  if (check.exportKeyHash) {
    await db.query(`insert into export_token (user_id, token_hash) values ($1, $2)`, [E2E_USERS.active.id, check.exportKeyHash]);
  }

  // The made-up Scaler access code, stored as the app stores it (lib/access-code.ts): scrypt with
  // N=2^15, r=8, p=1 over the normalised code (trimmed, NFKC, upper case).
  const salt = randomBytes(16);
  const key = scryptSync(E2E_SCALER_CODE.normalize("NFKC").trim().toUpperCase(), salt, 32, { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 });
  await db.query(`insert into app_setting (key, value) values ('scaler_code_hash', $1)`, [
    ["scrypt", 32768, 8, 1, salt.toString("base64url"), key.toString("base64url")].join("$"),
  ]);

  const sessions = [
    ["e2e-session", check.token, "e2e-owner"],
    ...check.spareTokens.map((token, i) => [`e2e-spare-session-${i + 1}`, token, "e2e-owner"]),
    ...check.userTokens.map(({ user, token }, i) => [`e2e-user-session-${i + 1}`, token, E2E_USERS[user].id]),
  ];
  for (const [id, token, userId] of sessions) {
    await db.query(
      `insert into session (id, expires_at, token, created_at, updated_at, user_id)
       values ($1, now() + interval '1 day', $2, now(), now(), $3)`,
      [id, token, userId],
    );
  }
  console.log(
    `e2e seed: test database ready (${sessions.length} sessions, 1 other user with ${E2E_OTHER_DONE.length + 1} progress rows, ${Object.keys(E2E_USERS).length} M4b users).`,
  );
} finally {
  await db.close();
}
