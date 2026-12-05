// Admin-added content for learners (M6a): the published items, merged into the Roadmap, Reading,
// the navigation counts, Insights and the exports after the code items. Server-only.
//
// Admin items are public learning content, the same for everyone, so these reads take no user
// filter: there is no per-user data in `content_item`. Pages still go through requireUser() first,
// as every data read does. Drafts and hidden items never leave this module: every read here asks
// for `status = 'published'` (the (status, kind) index).
import "server-only";
import { type SQL, sql } from "drizzle-orm";
import { cache } from "react";
import { type Db, getDb } from "@/db/client";
import { type ContentItem, type ContentRow, type PublishedContent, groupPublished, rowToItem } from "./content-items";
import { isContentItemId } from "./content-types";
import { withSafeErrors } from "./safe-log";
import { requireUser } from "./session";

type Rows<T> = { rows: T[] };

/**
 * The columns of a `content_item` row as ContentRow names them. Timestamps come back as epoch
 * milliseconds and the week as text, so the Neon HTTP driver and PGlite give the same values.
 */
export function contentColumns(alias?: string): SQL {
  const c = (name: string) => (alias ? `${alias}."${name}"` : `"${name}"`);
  return sql.raw(
    [
      `${c("id")} as id`,
      `${c("kind")} as kind`,
      `${c("task_id")} as task_id`,
      `to_char(${c("week")}, 'YYYY-MM-DD') as week`,
      `${c("title")} as title`,
      `${c("url")} as url`,
      `${c("by_line")} as by_line`,
      `${c("resource_type")} as resource_type`,
      `${c("length")} as length`,
      `${c("level")} as level`,
      `${c("core")} as core`,
      `${c("why")} as why`,
      `${c("status")} as status`,
      `${c("created_by")} as created_by`,
      `(extract(epoch from ${c("created_at")}) * 1000)::float8 as created_ms`,
      `(extract(epoch from ${c("updated_at")}) * 1000)::float8 as updated_ms`,
      `(extract(epoch from ${c("published_at")}) * 1000)::float8 as published_ms`,
    ].join(", "),
  );
}

/** Every published item, in publish order. One query on the (status, kind) index. */
export async function readPublishedItems(db: Db): Promise<ContentItem[]> {
  const result = (await db.execute(sql`
    select ${contentColumns()} from "content_item" where "status" = 'published' order by "published_at", "id"`)) as unknown as Rows<ContentRow>;
  return result.rows.map(rowToItem);
}

/**
 * True when `id` is a published admin item: what saving accepts besides code ids. One primary-key
 * lookup, and only for ids shaped like admin ids (`x…`); anything else is false without a query.
 */
export async function isPublishedItem(db: Db, id: string): Promise<boolean> {
  if (!isContentItemId(id)) return false;
  const result = (await db.execute(sql`
    select 1 as ok from "content_item" where "id" = ${id} and "status" = 'published' limit 1`)) as unknown as Rows<{ ok: number }>;
  return result.rows.length > 0;
}

/** The published ids (exports and Insights). */
export async function readPublishedIds(db: Db): Promise<Set<string>> {
  return new Set((await readPublishedItems(db)).map((i) => i.id));
}

/**
 * The published admin items, grouped for the pages (lib/content-items.ts, PublishedContent).
 * Redirects as requireUser() does. Request-time data: call it inside a <Suspense> boundary.
 * Memoised per request, so the page, the navigation counts and Insights share one query.
 */
export const getPublishedContent = cache(async (): Promise<PublishedContent> => {
  await requireUser();
  return withSafeErrors("Reading added content", async () => groupPublished(await readPublishedItems(await getDb())));
});
