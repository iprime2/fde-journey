// Database schema (Drizzle, Postgres). Migrations are generated from this file with
// `npm run db:generate` and committed in db/migrations/. Never edit a merged migration.
import { sql } from "drizzle-orm";
import { bigint, boolean, check, date, foreignKey, index, integer, jsonb, pgTable, primaryKey, smallint, text, timestamp, unique, uniqueIndex, uuid } from "drizzle-orm/pg-core";
// Relative, not "@/": drizzle-kit reads this file too.
import { AUDIT_ACTIONS, PERMISSIONS, USER_STATUSES } from "../lib/access-types";
import { CONTENT_KINDS, CONTENT_LEVELS, CONTENT_RESOURCE_TYPES, CONTENT_STATUSES, SUGGESTION_STATUSES } from "../lib/content-types";
import { JOB_SOURCES, JOB_STAGES } from "../lib/jobs-types";
import { LOG_RESULTS, LOG_SOURCES } from "../lib/log-types";
import { PLAN_SOURCES } from "../lib/plan-types";

const tz = { withTimezone: true, mode: "date" } as const;

/**
 * Saved progress, one row per user and item id (lib/ids.ts), same fields as the tracker's records.
 * Every query on this table filters on `user_id` (lib/progress-db.ts; tests/unit/isolation-guard.test.ts).
 */
export const progress = pgTable(
  "progress",
  {
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    itemId: text("item_id").notNull(),
    done: boolean("done").notNull().default(false),
    note: text("note").notNull().default(""),
    link: text("link").notNull().default(""),
    doneAt: timestamp("done_at", tz),
    updatedAt: timestamp("updated_at", tz).notNull().defaultNow(),
    // M9 (design spec 12), app only: the tracker artifact has neither. Null = off. Private to the
    // person; neither writes a progress_event row, so Insights never counts them as activity.
    // Neither changes `updated_at`, which stays the time of the last done, note or link change
    // (the tracker's field; scripts/import-progress.mjs compares it).
    /** When the item was starred; null when not starred. */
    starredAt: timestamp("starred_at", tz),
    /** When the item was marked In progress; null when not. Always null on a done item. */
    startedAt: timestamp("started_at", tz),
  },
  (t) => [
    primaryKey({ columns: [t.userId, t.itemId] }),
    // Defence in depth: the server validates first, these only stop bad rows from any other path.
    check("progress_note_length", sql`char_length(${t.note}) <= 10000`),
    check("progress_link_length", sql`char_length(${t.link}) <= 2000`),
    check("progress_link_https", sql`${t.link} = '' OR ${t.link} ~* '^https://'`),
    check("progress_done_at", sql`${t.done} OR ${t.doneAt} IS NULL`),
    // M9: ticking done clears In progress in the same write, and a done item can't be started.
    check("progress_started_not_done", sql`NOT ${t.done} OR ${t.startedAt} IS NULL`),
  ],
);

/** What a save changed. One row per change, written in the same statement as the change itself. */
export const PROGRESS_EVENT_KINDS = ["done", "undone", "note", "link"] as const;
export type ProgressEventKind = (typeof PROGRESS_EVENT_KINDS)[number];

/**
 * The history of saves, for the insights dashboard (M5). It records only that something changed,
 * never the note or link text: there is deliberately no column that could hold it.
 */
export const progressEvent = pgTable(
  "progress_event",
  {
    id: bigint("id", { mode: "number" }).primaryKey().generatedAlwaysAsIdentity(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    itemId: text("item_id").notNull(),
    kind: text("kind", { enum: PROGRESS_EVENT_KINDS }).notNull(),
    at: timestamp("at", tz).notNull().defaultNow(),
  },
  (t) => [
    index("progress_event_user_at_idx").on(t.userId, t.at),
    check("progress_event_kind", sql`${t.kind} IN ('done', 'undone', 'note', 'link')`),
    check("progress_event_item_id_length", sql`char_length(${t.itemId}) <= 64`),
  ],
);

// ---- Better Auth tables (Drizzle adapter). Field names follow Better Auth's generated schema.

export const user = pgTable(
  "user",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    email: text("email").notNull().unique(),
    emailVerified: boolean("email_verified").notNull().default(false),
    image: text("image"),
    createdAt: timestamp("created_at", tz).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", tz)
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
    // ---- M4b (lib/auth.ts declares these to Better Auth as additional fields)
    /** The GitHub username, refreshed at every sign-in. Null until the next sign-in for older users. */
    githubLogin: text("github_login"),
    status: text("status", { enum: USER_STATUSES }).notNull().default("active"),
    /** When the user last got a place. */
    activatedAt: timestamp("activated_at", tz),
    /** When the user last joined the waitlist: the queue's order. */
    waitlistedAt: timestamp("waitlisted_at", tz),
    /** Last sign-in or save, written at most once an hour (lib/activity.ts). */
    lastActiveAt: timestamp("last_active_at", tz),
  },
  (t) => [
    check("user_status", sql`${t.status} IN ('active', 'waitlisted', 'suspended')`),
    check("user_github_login", sql`${t.githubLogin} IS NULL OR ${t.githubLogin} ~ '^[A-Za-z0-9-]{1,39}$'`),
    index("user_status_waitlisted_idx").on(t.status, t.waitlistedAt),
    index("user_github_login_idx").on(sql`lower(${t.githubLogin})`),
  ],
);

export const session = pgTable(
  "session",
  {
    id: text("id").primaryKey(),
    expiresAt: timestamp("expires_at", tz).notNull(),
    token: text("token").notNull().unique(),
    createdAt: timestamp("created_at", tz).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", tz)
      .notNull()
      .$onUpdate(() => new Date()),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
  },
  (t) => [index("session_userId_idx").on(t.userId)],
);

export const account = pgTable(
  "account",
  {
    id: text("id").primaryKey(),
    /** For GitHub: the numeric GitHub user id, as text. The owner check compares this. */
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: timestamp("access_token_expires_at", tz),
    refreshTokenExpiresAt: timestamp("refresh_token_expires_at", tz),
    scope: text("scope"),
    password: text("password"),
    createdAt: timestamp("created_at", tz).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", tz)
      .notNull()
      .$onUpdate(() => new Date()),
  },
  (t) => [
    index("account_userId_idx").on(t.userId),
    // One GitHub account can belong to one user only.
    uniqueIndex("account_provider_account_idx").on(t.providerId, t.accountId),
  ],
);

export const verification = pgTable(
  "verification",
  {
    id: text("id").primaryKey(),
    identifier: text("identifier").notNull(),
    value: text("value").notNull(),
    expiresAt: timestamp("expires_at", tz).notNull(),
    createdAt: timestamp("created_at", tz).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", tz)
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (t) => [
    index("verification_identifier_idx").on(t.identifier),
    // Expired rows (old sign-in attempts) are deleted with one indexed query before each new one.
    index("verification_expiresAt_idx").on(t.expiresAt),
  ],
);

// ---- M4b: permissions, settings, audit, per-user settings and export keys

export const userPermission = pgTable(
  "user_permission",
  {
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    permission: text("permission", { enum: PERMISSIONS }).notNull(),
    grantedBy: text("granted_by").references(() => user.id, { onDelete: "set null" }),
    grantedAt: timestamp("granted_at", tz).notNull().defaultNow(),
  },
  (t) => [
    primaryKey({ columns: [t.userId, t.permission] }),
    check(
      "user_permission_permission",
      sql`${t.permission} IN ('metrics.view', 'users.view', 'users.manage', 'waitlist.manage', 'settings.manage', 'admins.manage', 'audit.view', 'content.manage')`,
    ),
  ],
);

/**
 * App-wide settings, changed from the admin pages. Keys: `user_cap` (0 to 1,000, seeded 100) and
 * `scaler_code_hash` (the Scaler access code, scrypt hash only; lib/access-code.ts).
 */
export const appSetting = pgTable(
  "app_setting",
  {
    key: text("key").primaryKey(),
    value: text("value").notNull(),
    updatedBy: text("updated_by").references(() => user.id, { onDelete: "set null" }),
    updatedAt: timestamp("updated_at", tz).notNull().defaultNow(),
  },
  (t) => [
    check("app_setting_key", sql`${t.key} IN ('user_cap', 'scaler_code_hash')`),
    // Nested CASE, so the cast only runs on digits (AND and OR don't promise an order).
    check(
      "app_setting_user_cap",
      sql`CASE WHEN ${t.key} <> 'user_cap' THEN true WHEN ${t.value} !~ '^[0-9]{1,4}$' THEN false ELSE ${t.value}::int <= 1000 END`,
    ),
    check("app_setting_value_length", sql`char_length(${t.value}) <= 512`),
  ],
);


/**
 * Who did what to whom, and when. `details` holds counts and non-personal fields only (permission
 * names, cap numbers), never note text, links, emails or codes. A deleted user's rows keep their
 * place with the user set to null: the log then shows "a deleted account".
 */
export const adminAudit = pgTable(
  "admin_audit",
  {
    id: bigint("id", { mode: "number" }).primaryKey().generatedAlwaysAsIdentity(),
    actorUserId: text("actor_user_id").references(() => user.id, { onDelete: "set null" }),
    action: text("action", { enum: AUDIT_ACTIONS }).notNull(),
    targetUserId: text("target_user_id").references(() => user.id, { onDelete: "set null" }),
    details: jsonb("details").notNull().default({}),
    at: timestamp("at", tz).notNull().defaultNow(),
  },
  (t) => [
    index("admin_audit_at_idx").on(t.at),
    index("admin_audit_action_at_idx").on(t.action, t.at),
    check(
      "admin_audit_action",
      sql`${t.action} IN ('let_in', 'let_in_many', 'waitlist_removed', 'suspended', 'reactivated', 'reactivated_to_waitlist', 'cap_changed', 'admin_added', 'permissions_changed', 'admin_removed', 'scaler_code_set', 'scaler_code_failed', 'account_deleted', 'content_added', 'content_updated', 'content_published', 'content_hidden', 'content_unhidden', 'suggestion_accepted', 'suggestion_declined')`,
    ),
    check("admin_audit_details_object", sql`jsonb_typeof(${t.details}) = 'object'`),
  ],
);

/**
 * One row per user: which sections show, and the Scaler unlock. Roadmap is always on (no column).
 * Users without a row get the defaults (lib/settings.ts). Per-user: every query filters on user_id.
 */
export const userSettings = pgTable(
  "user_settings",
  {
    userId: text("user_id")
      .primaryKey()
      .references(() => user.id, { onDelete: "cascade" }),
    showReading: boolean("show_reading").notNull().default(true),
    showScaler: boolean("show_scaler").notNull().default(false),
    showCerts: boolean("show_certs").notNull().default(true),
    showProjects: boolean("show_projects").notNull().default(false),
    showCareer: boolean("show_career").notNull().default(false),
    /** Set once the user entered the Scaler access code (the owner's row is set by migration 0003). */
    scalerUnlockedAt: timestamp("scaler_unlocked_at", tz),
    /** Access-code tries in the current hour-long window (rate limit, lib/settings-db.ts). */
    scalerAttempts: integer("scaler_attempts").notNull().default(0),
    scalerAttemptsSince: timestamp("scaler_attempts_since", tz),
    /** Items to complete per week, Monday to Sunday in the person's time zone (M5b, docs/M5-DESIGN.md); null means no goal. Added by migration 0006. */
    weeklyGoal: smallint("weekly_goal"),
    /**
     * The person's time zone (M5c, docs/M5-DESIGN.md), an IANA name by today's name ("Europe/London");
     * null means never chosen: Asia/Kolkata. Checked by lib/time-zone.ts on save. Added by migration 0007.
     */
    timeZone: text("time_zone"),
    /** The Jobs section (M8a, docs/M8-DESIGN.md): off for new users; migration 0009 turns it on for the owner's row. */
    showJobs: boolean("show_jobs").notNull().default(false),
    updatedAt: timestamp("updated_at", tz).notNull().defaultNow(),
    /** The Log section (M10, docs/M10-DESIGN.md): off for new users; migration 0011 turns it on for the owner's row. */
    showLog: boolean("show_log").notNull().default(false),
    /** The learning log's "Current focus" line (M10-DESIGN 6): null, or one line of 1 to 200 characters. */
    currentFocus: text("current_focus"),
    /** The Plan section (M12, docs/M12-DESIGN.md): off for new users; migration 0013 turns it on for the owner's row. */
    showPlan: boolean("show_plan").notNull().default(false),
    /**
     * The Monday (a date in the person's time zone) of the week whose carry-over banner the person
     * dismissed with "Not now" (M12-DESIGN 6), or null. The banner stays hidden for that week only.
     */
    planCarryoverDismissed: date("plan_carryover_dismissed", { mode: "string" }),
  },
  (t) => [
    check("user_settings_scaler_unlocked", sql`NOT ${t.showScaler} OR ${t.scalerUnlockedAt} IS NOT NULL`),
    check("user_settings_scaler_attempts", sql`${t.scalerAttempts} >= 0`),
    check("user_settings_weekly_goal", sql`${t.weeklyGoal} IS NULL OR ${t.weeklyGoal} BETWEEN 1 AND 50`),
    check("user_settings_time_zone", sql`${t.timeZone} IS NULL OR char_length(${t.timeZone}) BETWEEN 1 AND 64`),
    check("user_settings_current_focus", sql`${t.currentFocus} IS NULL OR char_length(${t.currentFocus}) BETWEEN 1 AND 200`),
    check("user_settings_plan_carryover_dismissed", sql`${t.planCarryoverDismissed} IS NULL OR extract(isodow from ${t.planCarryoverDismissed}) = 1`),
  ],
);

/**
 * The welcome tour (M11, docs/M11-DESIGN.md), per person. A table of its own rather than
 * user_settings columns: a user_settings row freezes that user's section choices (users without one
 * get the defaults, lib/sections.ts), so closing the tour must not create one. No row means the
 * tour hasn't been seen: migration 0012 gives every account that existed then a row with `seen_at`
 * set. Both dates are set once and never changed (lib/settings-db.ts). Per-user: every query
 * filters on user_id.
 */
export const userTour = pgTable("user_tour", {
  userId: text("user_id")
    .primaryKey()
    .references(() => user.id, { onDelete: "cascade" }),
  /** When the tour was first closed (any way), or null: not seen. */
  seenAt: timestamp("seen_at", tz),
  /** When the one-time "New: a short tour" banner on Home was dismissed (or the tour closed), or null. */
  bannerDismissedAt: timestamp("banner_dismissed_at", tz),
});

/**
 * Keys for the Claude export (`/api/export`). The key is shown once; only its SHA-256 hash is kept.
 * Per-user: every query filters on user_id, except the reviewed lookup by hash (lib/export-auth.ts).
 */
export const exportToken = pgTable(
  "export_token",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    tokenHash: text("token_hash").notNull(),
    createdAt: timestamp("created_at", tz).notNull().defaultNow(),
    lastUsedAt: timestamp("last_used_at", tz),
    revokedAt: timestamp("revoked_at", tz),
    /** Requests in the current hour-long window (rate limit). */
    windowStart: timestamp("window_start", tz),
    windowCount: integer("window_count").notNull().default(0),
    /**
     * M10: the key may also add to the learning log (POST /api/log). Set when the key is made and
     * never changed afterwards (make a new key instead). Off by default.
     */
    canWriteLog: boolean("can_write_log").notNull().default(false),
  },
  (t) => [
    uniqueIndex("export_token_hash_idx").on(t.tokenHash),
    index("export_token_user_idx").on(t.userId),
    check("export_token_hash_format", sql`${t.tokenHash} ~ '^[0-9a-f]{64}$'`),
  ],
);

// ---- M6a: admin-added content and in-app notifications (docs/M6-DESIGN.md)

/**
 * Papers, books and learning resources added by admins (lib/content-db.ts), merged into Reading and
 * the roadmap at read time (lib/content.ts). Public learning content, not per-user data. Rows are
 * never deleted: hiding keeps the id (and everyone's saved progress on it) forever.
 * Ids: `xp{n}` papers, `xb{n}` books, `xr{phase}-{task}-{n}` resources of roadmap task
 * `l{phase}-{task}` (lib/content-items.ts). The next number is taken under an advisory lock.
 */
export const contentItem = pgTable(
  "content_item",
  {
    id: text("id").primaryKey(),
    kind: text("kind", { enum: CONTENT_KINDS }).notNull(),
    /** The roadmap task (`l{phase}-{task}`), for resources only. */
    taskId: text("task_id"),
    /** The reading week's Monday, for papers only. */
    week: date("week", { mode: "string" }),
    title: text("title").notNull(),
    /** https only, tracking parameters removed (lib/content-items.ts cleanUrl). */
    url: text("url").notNull(),
    /** Author and year, or publisher. ("by" is an SQL keyword, hence the column name.) */
    by: text("by_line").notNull().default(""),
    /** Resources only. */
    resourceType: text("resource_type", { enum: CONTENT_RESOURCE_TYPES }),
    /** Resources only: "20 min", "6 lessons · 2 h". */
    length: text("length").notNull().default(""),
    /** Resources only. */
    level: text("level", { enum: CONTENT_LEVELS }),
    core: boolean("core").notNull().default(false),
    why: text("why").notNull().default(""),
    status: text("status", { enum: CONTENT_STATUSES }).notNull().default("draft"),
    createdBy: text("created_by").references(() => user.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", tz).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", tz).notNull().defaultNow(),
    /** The first publish. Set once, never cleared: it also says whether the notification was sent. */
    publishedAt: timestamp("published_at", tz),
  },
  (t) => [
    index("content_item_status_kind_idx").on(t.status, t.kind),
    index("content_item_task_idx").on(t.taskId),
    check("content_item_id_format", sql`${t.id} ~ '^(x[pb][1-9][0-9]*|xr[1-9][0-9]*-[1-9][0-9]*-[1-9][0-9]*)$'`),
    check("content_item_kind", sql`${t.kind} IN ('paper', 'book', 'resource')`),
    check("content_item_status", sql`${t.status} IN ('draft', 'published', 'hidden')`),
    // The id's prefix matches the kind.
    check("content_item_id_kind", sql`CASE ${t.kind} WHEN 'paper' THEN ${t.id} ~ '^xp' WHEN 'book' THEN ${t.id} ~ '^xb' ELSE ${t.id} ~ '^xr' END`),
    // A resource has a task and nothing else does; its id carries that task (xr1-2-… for l1-2).
    check("content_item_task", sql`(${t.kind} = 'resource') = (${t.taskId} IS NOT NULL)`),
    check(
      "content_item_task_format",
      sql`${t.taskId} IS NULL OR (${t.taskId} ~ '^l[1-9][0-9]*-[1-9][0-9]*$' AND ${t.id} ~ ('^xr' || substr(${t.taskId}, 2) || '-[1-9][0-9]*$'))`,
    ),
    // A paper has a week (a Monday) and nothing else does.
    check("content_item_week", sql`(${t.kind} = 'paper') = (${t.week} IS NOT NULL)`),
    check("content_item_week_monday", sql`${t.week} IS NULL OR extract(isodow from ${t.week}) = 1`),
    check("content_item_url_https", sql`${t.url} ~ '^https://[^[:space:]]+$'`),
    check("content_item_url_length", sql`char_length(${t.url}) <= 2000`),
    check("content_item_title_length", sql`char_length(${t.title}) BETWEEN 1 AND 200`),
    check("content_item_by_length", sql`char_length(${t.by}) <= 120`),
    check("content_item_why_length", sql`char_length(${t.why}) <= 600`),
    check("content_item_length_length", sql`char_length(${t.length}) <= 40`),
    check("content_item_resource_type", sql`${t.resourceType} IS NULL OR ${t.resourceType} IN ('video', 'article', 'docs', 'course', 'interactive')`),
    check("content_item_level", sql`${t.level} IS NULL OR ${t.level} IN ('beginner', 'intermediate')`),
    // Type and level are required for resources, and only resources have type, level or length.
    check(
      "content_item_resource_fields",
      sql`CASE WHEN ${t.kind} = 'resource' THEN ${t.resourceType} IS NOT NULL AND ${t.level} IS NOT NULL ELSE ${t.resourceType} IS NULL AND ${t.level} IS NULL AND ${t.length} = '' END`,
    ),
    check("content_item_published_at", sql`${t.status} <> 'published' OR ${t.publishedAt} IS NOT NULL`),
  ],
);

/**
 * One in-app notice per published item, the same for every user (so no per-user rows). Written in
 * the statement that first publishes the item; the unique index makes a second one impossible.
 */
export const notification = pgTable(
  "notification",
  {
    id: bigint("id", { mode: "number" }).primaryKey().generatedAlwaysAsIdentity(),
    contentItemId: text("content_item_id")
      .notNull()
      .references(() => contentItem.id, { onDelete: "cascade" }),
    /** "New reading: {title}" or "New resource for {task}: {title}". */
    title: text("title").notNull(),
    createdAt: timestamp("created_at", tz).notNull().defaultNow(),
  },
  (t) => [
    index("notification_created_at_idx").on(t.createdAt),
    uniqueIndex("notification_content_item_idx").on(t.contentItemId),
    check("notification_title_length", sql`char_length(${t.title}) BETWEEN 1 AND 500`),
  ],
);

/**
 * Per-user notification state. A table of its own rather than user_settings columns: a
 * user_settings row freezes that user's section choices (users without one get the defaults,
 * lib/sections.ts), so opening the bell or sending a test notice must not create one.
 * Per-user: every query filters on user_id (lib/notification-db.ts, lib/push-db.ts).
 */
export const userNotificationState = pgTable("user_notification_state", {
  userId: text("user_id")
    .primaryKey()
    .references(() => user.id, { onDelete: "cascade" }),
  /** When the user last opened the notifications list; unread means created after it. Null: never (M6b made it nullable, for rows made by a test notice). */
  seenAt: timestamp("seen_at", tz),
  /** The user's last test push notice (M6b): one a minute per person, whatever happens to their devices. */
  pushTestAt: timestamp("push_test_at", tz),
});

// ---- M6b: browser push (docs/M6-DESIGN.md)

/**
 * One row per browser that turned notifications on (lib/push-db.ts). The endpoint and keys are
 * personal device data: used only to send notices, never shown to anyone (not even the owner of
 * the row: the Settings list shows the label), never logged, deleted on "Turn off", when the push
 * service says the subscription is gone (404 or 410), and with the account (cascade).
 * Per-user: every query filters on user_id, except the two reviewed statements (sending to
 * everyone, lib/push.ts; moving a browser to the account now using it, lib/push-db.ts). The test
 * notice's rate limit lives in user_notification_state.push_test_at, per person.
 */
export const pushSubscription = pgTable(
  "push_subscription",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    /** The push service's address for this browser: https, from a known push service (lib/push-subscription.ts). */
    endpoint: text("endpoint").notNull(),
    /** The browser's P-256 public key, base64url (65 bytes). */
    p256dh: text("p256dh").notNull(),
    /** The browser's auth secret, base64url (16 bytes). */
    auth: text("auth").notNull(),
    /** "Chrome on Mac": worked out on the server from the user agent when it subscribed. */
    label: text("label").notNull(),
    createdAt: timestamp("created_at", tz).notNull().defaultNow(),
    /** The last notice the push service accepted for this browser. */
    lastSuccessAt: timestamp("last_success_at", tz),
  },
  (t) => [
    uniqueIndex("push_subscription_endpoint_idx").on(t.endpoint),
    index("push_subscription_user_idx").on(t.userId),
    check("push_subscription_endpoint_https", sql`${t.endpoint} ~ '^https://[^[:space:]]+$'`),
    check("push_subscription_endpoint_length", sql`char_length(${t.endpoint}) <= 2048`),
    check("push_subscription_p256dh_format", sql`${t.p256dh} ~ '^[A-Za-z0-9_-]{87}$'`),
    check("push_subscription_auth_format", sql`${t.auth} ~ '^[A-Za-z0-9_-]{22}$'`),
    check("push_subscription_label_length", sql`char_length(${t.label}) BETWEEN 1 AND 60`),
  ],
);

// ---- M6c: learner suggestions (docs/M6-DESIGN.md, "M6c: learner suggestions")

/**
 * A paper, book or learning resource a learner suggests for admins to add (lib/suggestions-db.ts for
 * the learner's own rows, lib/suggestions-admin.ts for the admin queue). Per-user data: a learner
 * reads and changes only their own rows (every query filters on user_id; the isolation guard
 * checks it); admins read the queue through content.manage. Deleted with the account (cascade).
 * The shared fields have the same checks as content_item's; "why" is required here.
 * An accepted suggestion points at the draft made from it. content_item rows are never deleted, so
 * the set-null on content_item_id can't fire in practice: if one ever were deleted, the
 * suggestion_item check (an item exactly when accepted) refuses it while a suggestion points at it.
 */
export const contentSuggestion = pgTable(
  "content_suggestion",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    kind: text("kind", { enum: CONTENT_KINDS }).notNull(),
    /** The roadmap task (`l{phase}-{task}`), for resources only. */
    taskId: text("task_id"),
    title: text("title").notNull(),
    /** https only, tracking parameters removed (lib/content-items.ts cleanUrl). */
    url: text("url").notNull(),
    /** Author and year, or publisher; optional. ("by" is an SQL keyword, as in content_item.) */
    by: text("by_line").notNull().default(""),
    why: text("why").notNull(),
    status: text("status", { enum: SUGGESTION_STATUSES }).notNull().default("waiting"),
    /** The draft an admin saved from it: set exactly when accepted. */
    contentItemId: text("content_item_id").references(() => contentItem.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", tz).notNull().defaultNow(),
    /** When an admin accepted or declined it: set exactly then (withdrawing is the learner's own act and leaves it null). */
    decidedAt: timestamp("decided_at", tz),
    /** The admin who decided; null once that account is deleted. Never shown to the learner. */
    decidedBy: text("decided_by").references(() => user.id, { onDelete: "set null" }),
  },
  (t) => [
    index("content_suggestion_user_status_idx").on(t.userId, t.status),
    index("content_suggestion_status_created_idx").on(t.status, t.createdAt),
    check("content_suggestion_kind", sql`${t.kind} IN ('paper', 'book', 'resource')`),
    check("content_suggestion_status", sql`${t.status} IN ('waiting', 'accepted', 'declined', 'withdrawn')`),
    // A resource has a task and nothing else does.
    check("content_suggestion_task", sql`(${t.kind} = 'resource') = (${t.taskId} IS NOT NULL)`),
    check("content_suggestion_task_format", sql`${t.taskId} IS NULL OR ${t.taskId} ~ '^l[1-9][0-9]*-[1-9][0-9]*$'`),
    check("content_suggestion_url_https", sql`${t.url} ~ '^https://[^[:space:]]+$'`),
    check("content_suggestion_url_length", sql`char_length(${t.url}) <= 2000`),
    check("content_suggestion_title_length", sql`char_length(${t.title}) BETWEEN 1 AND 200`),
    check("content_suggestion_by_length", sql`char_length(${t.by}) <= 120`),
    check("content_suggestion_why_length", sql`char_length(${t.why}) BETWEEN 1 AND 600`),
    check("content_suggestion_item", sql`(${t.status} = 'accepted') = (${t.contentItemId} IS NOT NULL)`),
    check("content_suggestion_decided_at", sql`(${t.status} IN ('accepted', 'declined')) = (${t.decidedAt} IS NOT NULL)`),
    check("content_suggestion_decided_by", sql`${t.decidedBy} IS NULL OR ${t.status} IN ('accepted', 'declined')`),
  ],
);

// ---- M8a: job applications (docs/M8-DESIGN.md)

/**
 * A role a person is applying for (lib/jobs-db.ts). Private to the person: every query filters on
 * user_id (the isolation guard checks it), admins never read it, and it goes with the account
 * (cascade). Optional text fields are '' when empty; optional choices and dates are null.
 * Status changes go through lib/jobs-db.ts setJobStage, which writes a job_application_event row
 * in the same statement.
 */
export const jobApplication = pgTable(
  "job_application",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    company: text("company").notNull(),
    role: text("role").notNull(),
    /** The posting: '' or https only, tracking parameters removed (lib/content-items.ts cleanUrl). */
    url: text("url").notNull().default(""),
    source: text("source", { enum: JOB_SOURCES }),
    /** A name or a profile link, nothing more (owner's choice, 2026-12-09). */
    contact: text("contact").notNull().default(""),
    status: text("status", { enum: JOB_STAGES }).notNull().default("interested"),
    /** A date in the person's time zone; filled in the first time the status reaches Applied or later, and editable. */
    appliedOn: date("applied_on", { mode: "string" }),
    nextStep: text("next_step").notNull().default(""),
    /** A date in the person's time zone; only with a next step. */
    nextStepDue: date("next_step_due", { mode: "string" }),
    notes: text("notes").notNull().default(""),
    createdAt: timestamp("created_at", tz).notNull().defaultNow(),
    /** Every save and stage change; the edit form's stale-tab guard compares it (to the millisecond). */
    updatedAt: timestamp("updated_at", tz).notNull().defaultNow(),
  },
  (t) => [
    index("job_application_user_status_idx").on(t.userId, t.status),
    // The target of job_application_event's (application_id, user_id) key: an event always belongs to its application's person.
    unique("job_application_id_user_key").on(t.id, t.userId),
    check("job_application_company_length", sql`char_length(${t.company}) BETWEEN 1 AND 120`),
    check("job_application_role_length", sql`char_length(${t.role}) BETWEEN 1 AND 120`),
    check("job_application_url_https", sql`${t.url} = '' OR ${t.url} ~ '^https://[^[:space:]]+$'`),
    check("job_application_url_length", sql`char_length(${t.url}) <= 2000`),
    check("job_application_source", sql`${t.source} IS NULL OR ${t.source} IN ('company_site', 'job_board', 'linkedin', 'referral', 'recruiter', 'other')`),
    check("job_application_status", sql`${t.status} IN ('interested', 'applied', 'screening', 'interviewing', 'offer', 'accepted', 'rejected', 'withdrawn', 'no_reply')`),
    check("job_application_contact_length", sql`char_length(${t.contact}) <= 200`),
    check("job_application_next_step_length", sql`char_length(${t.nextStep}) <= 200`),
    check("job_application_notes_length", sql`char_length(${t.notes}) <= 4000`),
    // A due date needs a next step.
    check("job_application_next_step_due", sql`${t.nextStepDue} IS NULL OR ${t.nextStep} <> ''`),
    check("job_application_applied_on", sql`${t.appliedOn} IS NULL OR ${t.appliedOn} BETWEEN '2000-01-01' AND '2100-12-31'`),
    check("job_application_next_step_due_range", sql`${t.nextStepDue} IS NULL OR ${t.nextStepDue} BETWEEN '2000-01-01' AND '2100-12-31'`),
  ],
);

/**
 * An application's stage history: one row per stage change (from, to, when), and one when it is
 * added (from null). Written in the same statement as the change (lib/jobs-db.ts). Per-user: every
 * query filters on user_id, and the (application_id, user_id) key makes an event of another
 * person's application impossible. Deleted with the application, and with the account (cascade).
 */
export const jobApplicationEvent = pgTable(
  "job_application_event",
  {
    id: bigint("id", { mode: "number" }).primaryKey().generatedAlwaysAsIdentity(),
    applicationId: uuid("application_id").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    /** Null for the row written when the application was added. */
    fromStatus: text("from_status", { enum: JOB_STAGES }),
    toStatus: text("to_status", { enum: JOB_STAGES }).notNull(),
    at: timestamp("at", tz).notNull().defaultNow(),
  },
  (t) => [
    index("job_application_event_application_idx").on(t.applicationId),
    foreignKey({ name: "job_application_event_application_fk", columns: [t.applicationId, t.userId], foreignColumns: [jobApplication.id, jobApplication.userId] }).onDelete("cascade"),
    check("job_application_event_to_status", sql`${t.toStatus} IN ('interested', 'applied', 'screening', 'interviewing', 'offer', 'accepted', 'rejected', 'withdrawn', 'no_reply')`),
    check(
      "job_application_event_from_status",
      sql`${t.fromStatus} IS NULL OR (${t.fromStatus} IN ('interested', 'applied', 'screening', 'interviewing', 'offer', 'accepted', 'rejected', 'withdrawn', 'no_reply') AND ${t.fromStatus} <> ${t.toStatus})`,
    ),
  ],
);

// ---- M10: learning log and spaced revision (docs/M10-DESIGN.md)

/**
 * A topic the person has learned, with where it stands in the spaced-revision schedule (lib/log.ts,
 * lib/log-db.ts). Private to the person: every query filters on user_id (the isolation guard checks
 * it), admins never read it, and it goes with the account (cascade). `stage` (0 to 2) and
 * `next_revision` are set only by the schedule rules (M10-DESIGN 4) or moved by the person; a null
 * `next_revision` means Learned (always at the last stage). Names are unique per person, ignoring
 * letter case. Dates are dates in the person's time zone.
 */
export const learningTopic = pgTable(
  "learning_topic",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    /** An item id the person could see when it was linked (`l1-3`, `r1-1-3`, `pp7`, `cr14`, `xr2-1-1`), or null. */
    itemId: text("item_id"),
    firstLearned: date("first_learned", { mode: "string" }).notNull(),
    /** 1 to 5, or null when not set. */
    confidence: smallint("confidence"),
    stage: smallint("stage").notNull().default(0),
    /** Null when Learned. */
    nextRevision: date("next_revision", { mode: "string" }),
    notes: text("notes").notNull().default(""),
    source: text("source", { enum: LOG_SOURCES }).notNull().default("app"),
    createdAt: timestamp("created_at", tz).notNull().defaultNow(),
    /** Every change, revisions included; the edit form's stale-tab guard compares it (to the millisecond). */
    updatedAt: timestamp("updated_at", tz).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("learning_topic_user_name_idx").on(t.userId, sql`lower(${t.name})`),
    index("learning_topic_user_next_idx").on(t.userId, t.nextRevision),
    // The target of learning_revision's (topic_id, user_id) key: a revision always belongs to its topic's person.
    unique("learning_topic_id_user_key").on(t.id, t.userId),
    check("learning_topic_name_length", sql`char_length(${t.name}) BETWEEN 1 AND 120`),
    check("learning_topic_item_id", sql`${t.itemId} IS NULL OR ${t.itemId} ~ '^[a-z][a-z0-9-]{0,63}$'`),
    check("learning_topic_first_learned", sql`${t.firstLearned} BETWEEN '2000-01-01' AND '2100-12-31'`),
    check("learning_topic_confidence", sql`${t.confidence} IS NULL OR ${t.confidence} BETWEEN 1 AND 5`),
    check("learning_topic_stage", sql`${t.stage} BETWEEN 0 AND 2`),
    check("learning_topic_next_revision", sql`${t.nextRevision} IS NULL OR ${t.nextRevision} BETWEEN '2000-01-01' AND '2100-12-31'`),
    // Learned (no next revision) only at the last stage.
    check("learning_topic_learned_stage", sql`${t.nextRevision} IS NOT NULL OR ${t.stage} = 2`),
    check("learning_topic_notes_length", sql`char_length(${t.notes}) <= 2000`),
    check("learning_topic_source", sql`${t.source} IN ('app', 'claude')`),
  ],
);

/**
 * One revision (a quick self-quiz) of a topic: its date, result and optional score and one-line
 * note. Never the questions or the answers. Per-user: every query filters on user_id, and the
 * (topic_id, user_id) key makes a revision of another person's topic impossible. Deleted with the
 * topic, and with the account (cascade).
 */
export const learningRevision = pgTable(
  "learning_revision",
  {
    id: bigint("id", { mode: "number" }).primaryKey().generatedAlwaysAsIdentity(),
    topicId: uuid("topic_id").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    revisedOn: date("revised_on", { mode: "string" }).notNull(),
    result: text("result", { enum: LOG_RESULTS }).notNull(),
    /** Right answers; with `outOf`, or both null. */
    score: smallint("score"),
    outOf: smallint("out_of"),
    note: text("note").notNull().default(""),
    source: text("source", { enum: LOG_SOURCES }).notNull().default("app"),
    createdAt: timestamp("created_at", tz).notNull().defaultNow(),
  },
  (t) => [
    // Every read is the person's own (user_id first): the whole log's per-topic counts, one topic's
    // history, the export and Insights' days. It also serves the cascade from a deleted topic.
    index("learning_revision_user_topic_idx").on(t.userId, t.topicId),
    foreignKey({ name: "learning_revision_topic_fk", columns: [t.topicId, t.userId], foreignColumns: [learningTopic.id, learningTopic.userId] }).onDelete("cascade"),
    check("learning_revision_result", sql`${t.result} IN ('good', 'shaky', 'missed')`),
    check("learning_revision_score", sql`(${t.score} IS NULL AND ${t.outOf} IS NULL) OR (${t.score} IS NOT NULL AND ${t.outOf} IS NOT NULL AND ${t.outOf} BETWEEN 1 AND 20 AND ${t.score} BETWEEN 0 AND ${t.outOf})`),
    check("learning_revision_note_length", sql`char_length(${t.note}) <= 1000`),
    check("learning_revision_revised_on", sql`${t.revisedOn} BETWEEN '2000-01-01' AND '2100-12-31'`),
    check("learning_revision_source", sql`${t.source} IN ('app', 'claude')`),
  ],
);

/**
 * Something the person keeps getting wrong: open, or resolved on a date. Optionally tied to one of
 * their own topics: the foreign key is (topic_id, user_id) → learning_topic (id, user_id), so the
 * database refuses a link to another person's topic, and deleting the topic keeps the weak area and
 * clears only topic_id (ON DELETE SET NULL ("topic_id"), Postgres 15+). Drizzle can't declare a
 * column list for SET NULL (setting both columns would break user_id's NOT NULL), so that key is
 * written by hand at the end of migration 0011 ("weak_area_topic_fk") and isn't declared here.
 * Per-user: every query filters on user_id; deleted with the account (cascade).
 */
export const weakArea = pgTable(
  "weak_area",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    text: text("text").notNull(),
    /** Composite foreign key with user_id, written by hand in migration 0011 (see above). */
    topicId: uuid("topic_id"),
    openedOn: date("opened_on", { mode: "string" }).notNull(),
    /** Null while open. */
    resolvedOn: date("resolved_on", { mode: "string" }),
    source: text("source", { enum: LOG_SOURCES }).notNull().default("app"),
    createdAt: timestamp("created_at", tz).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", tz).notNull().defaultNow(),
  },
  (t) => [
    index("weak_area_user_resolved_idx").on(t.userId, t.resolvedOn),
    // The foreign key's lookups when a topic is deleted.
    index("weak_area_topic_idx").on(t.topicId),
    check("weak_area_text_length", sql`char_length(${t.text}) BETWEEN 1 AND 200`),
    check("weak_area_opened_on", sql`${t.openedOn} BETWEEN '2000-01-01' AND '2100-12-31'`),
    check("weak_area_resolved_on", sql`${t.resolvedOn} IS NULL OR (${t.resolvedOn} >= ${t.openedOn} AND ${t.resolvedOn} <= '2100-12-31')`),
    check("weak_area_source", sql`${t.source} IN ('app', 'claude')`),
  ],
);

/**
 * The answer POST /api/log sent for each operation that carried a `ref`, so a retried request is
 * answered from here and writes nothing twice. Holds that answer only (names, dates, stages).
 * Rows older than 30 days are deleted on the person's next log write (in the app or through the endpoint). Per-user; deleted with the account.
 */
export const logRequest = pgTable(
  "log_request",
  {
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    ref: text("ref").notNull(),
    /** SHA-256 (hex) of the operation as sent (lib/log-api.ts operationHash): a ref reused for a different operation is refused. */
    opHash: text("op_hash").notNull(),
    result: jsonb("result").notNull(),
    createdAt: timestamp("created_at", tz).notNull().defaultNow(),
  },
  (t) => [
    primaryKey({ name: "log_request_user_ref_pk", columns: [t.userId, t.ref] }),
    check("log_request_op_hash", sql`${t.opHash} ~ '^[0-9a-f]{64}$'`),
    check("log_request_ref_length", sql`char_length(${t.ref}) BETWEEN 1 AND 64`),
    check("log_request_result_object", sql`jsonb_typeof(${t.result}) = 'object'`),
  ],
);

// ---- M12: the weekly plan (docs/M12-DESIGN.md)

/**
 * One planned entry of a week (Monday to Sunday in the person's time zone): an item the person can
 * see (`item_id`) or a short task (`title`), never both. An item's done state is its `progress`
 * row, so `done_at` is only ever set on a task. `moved_to_week` marks an unfinished entry that the
 * carry-over copied into a later week (the copy is a new row; this one stays, so the history stays
 * true). An item appears at most once per week (partial unique index). The 15-per-week limit is
 * checked in the insert's own transaction (lib/plan-db.ts). Private to the person: every query
 * filters on user_id (the isolation guard checks it), admins never read it, and it goes with the
 * account (cascade). Dates are dates in the person's time zone, never times.
 */
export const planEntry = pgTable(
  "plan_entry",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    /** The week's Monday. */
    weekStart: date("week_start", { mode: "string" }).notNull(),
    /** An item id (`l1-3`, `r1-1-3`, `pp7`, `cr14`, `xr2-1-1`); null for a task. */
    itemId: text("item_id"),
    /** A task's text, one line of 1 to 120 characters; null for an item. */
    title: text("title"),
    /** 1 = Monday to 7 = Sunday; null for "Any day this week". */
    day: smallint("day"),
    /** One line of 1 to 300 characters, or null. */
    note: text("note"),
    /** When a task was ticked; null while not done, and always null for an item. */
    doneAt: timestamp("done_at", tz),
    /** The Monday of the week this unfinished entry was moved to, or null. */
    movedToWeek: date("moved_to_week", { mode: "string" }),
    source: text("source", { enum: PLAN_SOURCES }).notNull().default("app"),
    createdAt: timestamp("created_at", tz).notNull().defaultNow(),
    /** Every change; the edit form's stale-tab guard compares it (to the millisecond). */
    updatedAt: timestamp("updated_at", tz).notNull().defaultNow(),
  },
  (t) => [
    index("plan_entry_user_week_idx").on(t.userId, t.weekStart),
    uniqueIndex("plan_entry_user_week_item_idx").on(t.userId, t.weekStart, t.itemId).where(sql`${t.itemId} IS NOT NULL`),
    check("plan_entry_week_start", sql`extract(isodow from ${t.weekStart}) = 1 AND ${t.weekStart} BETWEEN '2000-01-03' AND '2100-12-27'`),
    // Exactly one of item and task.
    check("plan_entry_kind", sql`(${t.itemId} IS NULL) <> (${t.title} IS NULL)`),
    check("plan_entry_item_id", sql`${t.itemId} IS NULL OR ${t.itemId} ~ '^[a-z][a-z0-9-]{0,63}$'`),
    check("plan_entry_title_length", sql`${t.title} IS NULL OR char_length(${t.title}) BETWEEN 1 AND 120`),
    check("plan_entry_day", sql`${t.day} IS NULL OR ${t.day} BETWEEN 1 AND 7`),
    check("plan_entry_note_length", sql`${t.note} IS NULL OR char_length(${t.note}) BETWEEN 1 AND 300`),
    // An item's done state is its progress row.
    check("plan_entry_done_task", sql`${t.doneAt} IS NULL OR ${t.itemId} IS NULL`),
    check("plan_entry_moved_to_week", sql`${t.movedToWeek} IS NULL OR (extract(isodow from ${t.movedToWeek}) = 1 AND ${t.movedToWeek} > ${t.weekStart} AND ${t.movedToWeek} <= '2100-12-27')`),
    check("plan_entry_source", sql`${t.source} IN ('app', 'claude')`),
  ],
);

/** The tables Better Auth's Drizzle adapter needs, keyed by its model names. */
export const authSchema = { user, session, account, verification };
