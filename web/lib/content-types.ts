// Names and limits for admin-added content (M6a, docs/M6-DESIGN.md), shared by the database
// schema, the server code and the front end. Pure constants, safe to import anywhere, client
// components included. No "@/" imports: drizzle-kit reads this file through db/schema.ts.

/** What an admin can add: a paper or book (Reading), or a learning resource under a roadmap task. */
export const CONTENT_KINDS = ["paper", "book", "resource"] as const;
export type ContentKind = (typeof CONTENT_KINDS)[number];

/** Drafts are seen by admins only; hidden items keep their id and saved progress, but show nowhere. */
export const CONTENT_STATUSES = ["draft", "published", "hidden"] as const;
export type ContentStatus = (typeof CONTENT_STATUSES)[number];

/** The same choices as code resources (content/types.ts, ResourceType). Resources only. */
export const CONTENT_RESOURCE_TYPES = ["video", "article", "docs", "course", "interactive"] as const;
export type ContentResourceType = (typeof CONTENT_RESOURCE_TYPES)[number];

/** The same choices as code resources (content/types.ts, Resource.level). Resources only. */
export const CONTENT_LEVELS = ["beginner", "intermediate"] as const;
export type ContentLevel = (typeof CONTENT_LEVELS)[number];

/** Field limits (M6-DESIGN "Validation on save"). The database checks the same numbers. */
export const CONTENT_LIMITS = {
  title: 200,
  why: 600,
  by: 120,
  /** "20 min", "6 lessons · 2 h". */
  length: 40,
  /** Links, as for saved progress links. */
  url: 2000,
  /** "New resource for {task}: {title}": a task title plus the item's title. */
  notificationTitle: 500,
} as const;

/** How many notifications the bell's list shows. */
export const NOTIFICATIONS_LIMIT = 20;

/**
 * Admin-added ids (never reused; they can't collide with code ids, which never start with "x"):
 * papers `xp{n}`, books `xb{n}`, resources `xr{phase}-{task}-{n}` with `n` counted per task.
 */
export const CONTENT_ID_PATTERN = /^(?:x[pb][1-9][0-9]*|xr[1-9][0-9]*-[1-9][0-9]*-[1-9][0-9]*)$/;

/** True for an id in the shape of an admin-added item (whether or not such an item exists). */
export const isContentItemId = (id: unknown): id is string => typeof id === "string" && id.length <= 64 && CONTENT_ID_PATTERN.test(id);
