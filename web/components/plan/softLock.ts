// The soft lock on plan rows (design spec 15.6 and 15.10: "the item's own tick, soft lock
// included"): a roadmap task planned this week gets its learning resources, as the roadmap page
// gives its row, so ticking it with core resources left asks first. Pure: the page passes the
// content, progress and published items it already read.
import type { TrackerContent } from "@/content/types";
import type { PublishedContent } from "@/lib/content-items";
import type { PlanEntryView } from "@/lib/plan";
import type { ProgressMap } from "@/lib/progress";
import type { StartedItems } from "@/lib/started";
import type { TimeZone } from "@/lib/time-zone";
import { type ResourceTick, resourceTicks, roadmapView } from "@/lib/views";

/** Each planned roadmap task's resources (saved state), by item id; other entries get none. */
export function planResourceTicks(
  entries: readonly Pick<PlanEntryView, "itemId">[],
  content: TrackerContent,
  progress: ProgressMap,
  today: string,
  added: PublishedContent,
  zone: TimeZone,
  /** The request's own (getStarted), so it isn't worked out again. */
  started: StartedItems,
): Record<string, ResourceTick[]> {
  const wanted = new Set(entries.flatMap((e) => (e.itemId && /^l\d+-\d+$/.test(e.itemId) ? [e.itemId] : [])));
  if (wanted.size === 0) return {};
  const out: Record<string, ResourceTick[]> = {};
  // No labs: only the tasks' resources matter to the soft lock.
  for (const card of roadmapView(content, progress, today, {}, added, zone, null, started)) {
    for (const row of card.rows) {
      if (wanted.has(row.id) && row.resources) out[row.id] = resourceTicks(row.resources);
    }
  }
  return out;
}
