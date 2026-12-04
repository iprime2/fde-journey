// The soft lock on roadmap task ticks (design spec 4, ItemRow, v0.8.3). Pure functions, used by the
// task row (components/row/RowShell.tsx) with the live core count: saved ticks plus any optimistic
// resource ticks still on their way to the server.
//
// It is a nudge, not a rule: ticking a task on while some of its core resources are unticked asks
// once, in a dialog, and "Mark done anyway" saves as normal. So nothing here runs on the server, and
// the server keeps accepting every tick (app/actions/progress.ts, toggleDone). It never applies to
// unticking, to tasks without core resources, to resources themselves or to other sections (only a
// roadmap task row has learning resources), and it never changes or unticks saved data.

/** A task's core learning resources: how many are ticked, and how many there are. */
export interface CoreCount {
  done: number;
  total: number;
}

/** The task has core resources and not all of them are ticked. */
export const coreUnfinished = (core: CoreCount): boolean => core.total > 0 && core.done < core.total;

/**
 * Ask before saving this tick? Only when a task that isn't done is being ticked on while it has
 * unfinished core resources. Unticking, a task that is already done, and a task with no core
 * resources (or all of them ticked) never ask.
 */
export function askBeforeDone(next: boolean, done: boolean, core: CoreCount): boolean {
  return next && !done && coreUnfinished(core);
}

/** "resources" or "resource", for a count of `total`. */
const resources = (total: number) => (total === 1 ? "resource" : "resources");

/**
 * The muted line on the task row while it is not done and its core resources are unfinished:
 * "Finish the core resources first (2 of 4 done)". Null when there is nothing to say.
 */
export function coreHint(done: boolean, core: CoreCount): string | null {
  if (done || !coreUnfinished(core)) return null;
  return `Finish the core ${resources(core.total)} first (${core.done} of ${core.total} done)`;
}

/** The confirmation dialog's copy (design spec 8). */
export function coreLockCopy(title: string, core: CoreCount) {
  return {
    title: `Mark “${title}” done?`,
    body: `You've done ${core.done} of ${core.total} core ${resources(core.total)} for this task. Mark it done anyway?`,
    confirm: "Mark done anyway",
    cancel: "Not yet",
  } as const;
}
