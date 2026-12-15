// The learning log's pages (M10, docs/M10-DESIGN.md): the signed-in person's own log. Server-only.
//
// Each read takes the user from the session (requireUser) and reads only that user's rows through
// the scoped data layer (lib/log-db.ts). Dates ("today", due, overdue) are the person's own, in
// their time zone (M5c). Request-time data: call these inside a <Suspense> boundary.
import "server-only";
import { cache } from "react";
import { COURSES } from "@/content/courses";
import { LABS } from "@/content/labs";
import { trackerContent } from "@/content/tracker-data";
import { type Db, getDb } from "@/db/client";
import type { SectionChoices } from "./access-types";
import { readPublishedItems } from "./content";
import { groupPublished } from "./content-items";
import { dateIn } from "./dates";
import { type LinkedItem, type LogOverview, type LogTopic, type LogTopicRow, isLogId, logOverview } from "./log";
import { countDueTopics, readLogState, readRevisions } from "./log-db";
import { toTopicRow, toWeakRow } from "./log-plan";
import { GROUP_LABELS, type MarkableItem, listMarkableItems } from "./marks";
import { describeError, rethrowNextControl, withSafeErrors } from "./safe-log";
import { getIdentity, requireUser } from "./session";
import { getMySettings, getMyTimeZone, userSettingsFor } from "./settings";
import type { TimeZone } from "./time-zone";
import { getNowMs } from "./today";

/**
 * Every item the person can see (lib/marks.ts listMarkableItems): sections they show (Scaler only
 * while unlocked), published admin items only. A topic's linked item must be one of these when it
 * is set or changed (M10-DESIGN 2), and the picker (design spec 13.9) lists them.
 */
export async function visibleItems(db: Db, sections: SectionChoices): Promise<MarkableItem[]> {
  return listMarkableItems(trackerContent, COURSES, sections, groupPublished(await readPublishedItems(db)), LABS);
}

/** A topic's linked item as its page shows it: title and place while the person can see it, the bare id otherwise. */
export function linkedItemOf(itemId: string | null, items: readonly MarkableItem[]): LinkedItem | null {
  if (itemId === null) return null;
  const found = items.find((i) => i.id === itemId);
  if (!found) return { id: itemId, available: false, title: null, href: null, sectionLabel: null };
  return { id: itemId, available: true, title: found.title, href: found.href, sectionLabel: GROUP_LABELS[found.group] };
}

/** The /log page for one user at `nowMs`, with "today" in `timeZone`. The caller takes `userId` from the session. */
export async function buildLogOverview(db: Db, userId: string, timeZone: TimeZone, nowMs: number): Promise<LogOverview> {
  const state = await readLogState(userId, db);
  return logOverview(
    state.topics.map((t) => toTopicRow(t, state.weak)),
    state.weak.map((w) => toWeakRow(w, state.topics)),
    state.focus,
    dateIn(nowMs, timeZone),
  );
}

/**
 * The signed-in person's log for /log (lib/log.ts LogOverview): due, upcoming and learned topics in
 * their orders, weak areas, the current focus and the counts. Shown whether or not the section is
 * on (hidden, the page shows the banner and still works). Redirects as requireUser() does.
 * Memoised per request.
 */
export const getMyLog = cache(async (): Promise<LogOverview> => {
  const me = await requireUser();
  const [nowMs, timeZone] = await Promise.all([getNowMs(), getMyTimeZone()]);
  return withSafeErrors("Reading the learning log", async () => buildLogOverview(await getDb(), me.userId, timeZone, nowMs));
});

/** One topic of `userId` with everything for its page, or null when it isn't theirs or isn't there. */
export async function buildLogTopic(db: Db, userId: string, id: string, sections: SectionChoices): Promise<LogTopic | null> {
  if (!isLogId(id)) return null;
  const state = await readLogState(userId, db);
  const topic = state.topics.find((t) => t.id === id);
  if (!topic) return null;
  const [revisions, items] = await Promise.all([readRevisions(userId, db, topic.id), topic.itemId ? visibleItems(db, sections) : Promise.resolve([])]);
  return {
    ...toTopicRow(topic, state.weak),
    linkedItem: linkedItemOf(topic.itemId, items),
    revisions,
    weakAreaCount: state.weak.filter((w) => w.topicId === topic.id).length,
  };
}

/**
 * One of the signed-in person's topics with its revision history and linked item, for /log/{id};
 * null when the id isn't one of theirs (another person's looks exactly like a missing one: show the
 * not-found page). Redirects as requireUser() does. Memoised per request.
 */
export const getMyTopic = cache(async (id: string): Promise<LogTopic | null> => {
  const me = await requireUser();
  if (!isLogId(id)) return null;
  const settings = await getMySettings();
  return withSafeErrors("Reading a learning topic", async () => buildLogTopic(await getDb(), me.userId, id, settings.sections));
});

/**
 * The items a topic can link to, for the picker (design spec 13.9): what the person can see now.
 * Redirects as requireUser() does. Memoised per request.
 */
export const getMyLinkableItems = cache(async (): Promise<MarkableItem[]> => {
  await requireUser();
  const settings = await getMySettings();
  return withSafeErrors("Reading linkable items", async () => visibleItems(await getDb(), settings.sections));
});

/**
 * Topics due today or overdue (overdue included), for the menu count (design spec 13.2; hidden at 0).
 * Null, never a redirect or an error, when nobody active is signed in, the section is off, or the
 * count fails (the menu then shows no count and still works). Memoised per request.
 */
export const getMyDueTopicCount = cache(async (): Promise<number | null> => {
  try {
    const me = await getIdentity();
    if (!me || me.status !== "active") return null;
    const db = await getDb();
    const [nowMs, settings] = await Promise.all([getNowMs(), userSettingsFor(db, me.userId, me.isSuperAdmin)]);
    if (!settings.sections.log) return null;
    return await countDueTopics(me.userId, db, dateIn(nowMs, settings.timeZone));
  } catch (error) {
    rethrowNextControl(error);
    console.error(`Counting due learning topics failed (${describeError(error)})`);
    return null;
  }
});

/** Home's "Revision due" card (design spec 13.11): the first three due topics in the /log order, and how many are due. */
export interface RevisionDue {
  today: string;
  /** Up to three, most overdue first. */
  topics: LogTopicRow[];
  total: number;
}

/** Topics Home's card shows. */
export const REVISION_DUE_CAP = 3;

/**
 * Home's "Revision due" card, or null when the section is off or nothing is due (then Home shows
 * nothing at all). Redirects as requireUser() does. Memoised per request.
 */
export const getMyRevisionDue = cache(async (): Promise<RevisionDue | null> => {
  await requireUser();
  const settings = await getMySettings();
  if (!settings.sections.log) return null;
  const log = await getMyLog();
  if (log.due.length === 0) return null;
  return { today: log.today, topics: log.due.slice(0, REVISION_DUE_CAP), total: log.due.length };
});
