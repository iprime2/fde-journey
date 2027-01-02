// What is In progress (M40, design spec 32): the one place that decides it. A roadmap task is In
// progress once it, or something under it, is started: its own mark, or a learning resource or lab
// its row shows that is done or In progress. Nothing is stored for the second kind, so it follows
// the saved ticks by itself. Every other item has only its own mark (M9, design spec 12.4).
// Pure functions, safe to import from client components.
import { TASK_RESOURCES_FROM } from "@/content/resources-from";
import type { Stage } from "@/content/stages";
import type { Labs, TrackerContent } from "@/content/types";
import type { PublishedContent } from "./content-items";
import { isContentItemId } from "./content-types";
import { labId, phaseTaskId, resourceId } from "./ids";
import { type ProgressMap, type ProgressRecord, isInProgress } from "./progress";
import { certStepIds } from "./timeline";

/** An item that is In progress. An item that isn't has no entry in StartedItems. */
export interface StartedState {
  /** ISO: the earliest known start (its own mark, or a child's start or tick); null when nothing under it has a date. */
  since: string | null;
  /** The person marked the item itself. */
  own: boolean;
  /** ISO: when they marked it, or null. `since` can be earlier, from something under it. */
  ownAt: string | null;
  /** Something under it is done or In progress. */
  fromChildren: boolean;
}

/** Item id → its state, for items In progress only. */
export interface StartedItems extends ReadonlyMap<string, StartedState> {
  /**
   * Done items with something started or done under them: not In progress, but they will be the
   * moment they are unticked, and their row has to know that before the page refreshes.
   */
  readonly onceUnticked: ReadonlySet<string>;
}

/** A learning resource or lab that puts its task In progress. The task's row uses it too, on what it shows now. */
export const startsParent = (child: { done: boolean; started?: boolean }): boolean => child.done || child.started === true;

/** An item's own mark as a state; undefined when it has none. */
export const ownStart = (record: Pick<ProgressRecord, "done" | "startedAt"> | undefined): StartedState | undefined =>
  isInProgress(record) ? { since: record!.startedAt, own: true, ownAt: record!.startedAt, fromChildren: false } : undefined;

const timeOf = (iso: string | null) => (iso === null ? NaN : Date.parse(iso));

/** Sort by `since`, oldest first; unknown dates last. Equal ones keep their order. */
export function oldestFirst(a: string | null, b: string | null): number {
  const [x, y] = [timeOf(a), timeOf(b)];
  if (Number.isNaN(x) || Number.isNaN(y)) return Number(Number.isNaN(x)) - Number(Number.isNaN(y));
  return x - y;
}

/** The earliest of some ISO times, or null when none is known. */
const earliest = (times: readonly (string | null)[]): string | null => {
  const first = [...times].sort(oldestFirst)[0] ?? null;
  return Number.isNaN(timeOf(first)) ? null : first;
};

/** A task's resource ids: the content's, then the published admin ones. */
const resourceIdsOf = (c: TrackerContent, added: PublishedContent, taskId: string): string[] => [
  ...(c.resources[taskId]?.items.map((_, k) => resourceId(taskId, k)) ?? []),
  ...(added.resources[taskId] ?? []).map((r) => r.id),
];

/**
 * What sits under each item that has something under it: a roadmap task's resources (a retired
 * task's that its list shows too) and labs, and the resources a certification's first step carries
 * (AIP-C01). `hidden`: a retired item, and what sat under it and shows nowhere now.
 */
function family(c: TrackerContent, labs: Labs, stages: readonly Stage[], added: PublishedContent): { children: Map<string, string[]>; hidden: Set<string> } {
  const children = new Map<string, string[]>();
  const hidden = new Set<string>(c.retired);
  const labTasks = new Set(c.labTasks);
  for (const phase of c.phases) {
    phase.tasks.forEach((_, j) => {
      const id = phaseTaskId(phase.n, j);
      const own = resourceIdsOf(c, added, id);
      const labIds = labTasks.has(id) ? (labs[id] ?? []).map((_lab, k) => labId(id, k)) : [];
      if (hidden.has(id)) {
        for (const child of [...own, ...labIds]) hidden.add(child);
        return;
      }
      const from = TASK_RESOURCES_FROM[id];
      children.set(id, [...own, ...(from ? resourceIdsOf(c, added, from) : []), ...labIds]);
    });
  }
  for (const stage of stages) {
    if (stage.kind !== "cert" || !stage.resourcesFrom) continue;
    const [step] = certStepIds(c.certs[stage.cert], stage.cert, c.retired);
    if (step) children.set(step, resourceIdsOf(c, added, stage.resourcesFrom));
  }
  for (const ids of children.values()) for (const id of ids) hidden.delete(id);
  return { children, hidden };
}

/**
 * Everything In progress (design spec 32.1):
 * 1. A done item never is, whatever is under it.
 * 2. Else it is when it carries its own mark, or a child is done or In progress.
 * 3. This never ticks anything, and core or not makes no difference.
 * Notes, links and stars don't count; neither do retired items or unpublished admin items.
 *
 * `starts` (item id → ISO) is for known first starts from the history; nothing passes it yet.
 */
export function startedItems(
  c: TrackerContent,
  labs: Labs,
  stages: readonly Stage[],
  added: PublishedContent,
  progress: ProgressMap,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars -- M40's history work (PR 2) passes and reads it
  starts?: ReadonlyMap<string, string>,
): StartedItems {
  const { children, hidden } = family(c, labs, stages, added);
  const published = new Set(added.ids);
  const out = new Map<string, StartedState>();
  for (const [id, record] of progress) {
    if (hidden.has(id) || (isContentItemId(id) && !published.has(id))) continue;
    const state = ownStart(record);
    if (state) out.set(id, state);
  }
  const onceUnticked = new Set<string>();
  for (const [id, ids] of children) {
    const active = ids.flatMap((child) => {
      const record = progress.get(child);
      return record && startsParent({ done: record.done, started: isInProgress(record) }) ? [record] : [];
    });
    if (active.length === 0) continue;
    if (progress.get(id)?.done) {
      onceUnticked.add(id);
      continue;
    }
    const own = out.get(id);
    const times = active.flatMap((r) => [r.startedAt, r.doneAt]);
    out.set(id, { since: earliest([own?.since ?? null, ...times]), own: own !== undefined, ownAt: own?.ownAt ?? null, fromChildren: true });
  }
  return Object.assign(out, { onceUnticked });
}
