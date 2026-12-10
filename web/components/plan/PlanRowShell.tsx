"use client";

// A planned entry's <li> with its one tick (design spec 15.6): an item entry is ticked with the
// item's own tick (toggleDone through RowShell, the soft lock included when a roadmap task's
// resources are given); a task with its own (togglePlanTask). Both optimistic, with "Couldn't save
// this tick." and Try again on failure, as every tick in the app.
import { togglePlanTask } from "@/app/actions/plan";
import type { PlanEntryView } from "@/lib/plan";
import type { ResourceTick } from "@/lib/views";
import { callAction } from "../notices";
import { RowShell, type TickResult } from "../row/RowShell";

async function saveTask(id: string, next: boolean): Promise<TickResult> {
  return callAction(() => togglePlanTask(id, next));
}

export function PlanRowShell({
  entry,
  readOnly,
  resources,
  domId,
  className,
  children,
}: {
  entry: Pick<PlanEntryView, "id" | "kind" | "itemId" | "done">;
  readOnly: boolean;
  /** A roadmap task's learning resources (the soft lock), or undefined. */
  resources?: ResourceTick[];
  /** The <li>'s id: unique on the page and across pages kept mounted ("entry-{id}" on /plan). */
  domId: string;
  className?: string;
  children: React.ReactNode;
}) {
  if (entry.kind === "task" || entry.itemId === null) {
    return (
      <RowShell id={entry.id} done={entry.done} readOnly={readOnly} domId={domId} className={className} saveTick={(next) => saveTask(entry.id, next)}>
        {children}
      </RowShell>
    );
  }
  return (
    <RowShell id={entry.itemId} done={entry.done} readOnly={readOnly} domId={domId} className={className} resources={resources}>
      {children}
    </RowShell>
  );
}
