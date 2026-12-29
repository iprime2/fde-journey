"use client";

// A planned entry's <li> with its one tick (design spec 15.6): an item entry is ticked with the
// item's own tick (toggleDone through RowShell, the soft lock included when a roadmap task's
// resources are given); a task with its own (togglePlanTask). Both optimistic, with "Couldn't save
// this tick." and Try again on failure, as every tick in the app.
//
// A task removed in another tab or on another device answers `not-found`: Try again could never
// succeed, so there is no failure line. The page that holds the row (PlanGoneContext: /plan, and
// Home's Today card) says so, moves focus off the row and refreshes, and the row goes.
import { useRouter } from "next/navigation";
import { createContext, use } from "react";
import { togglePlanTask } from "@/app/actions/plan";
import type { PlanEntryView } from "@/lib/plan";
import type { ResourceTick } from "@/lib/views";
import { callAction } from "../notices";
import { RowShell, type TickResult } from "../row/RowShell";

/** Told when a task's tick answers `not-found` (the entry is gone): show the message, move focus, refresh. */
export const PlanGoneContext = createContext<((entryId: string) => void) | null>(null);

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
  const gone = use(PlanGoneContext);
  const router = useRouter();
  if (entry.kind === "task" || entry.itemId === null) {
    const saveTask = async (next: boolean): Promise<TickResult> => {
      const result = await callAction(() => togglePlanTask(entry.id, next));
      if (!result.ok && result.error.code === "not-found") {
        if (gone) gone(entry.id);
        else router.refresh();
      }
      return result;
    };
    return (
      <RowShell id={entry.id} done={entry.done} readOnly={readOnly} domId={domId} className={className} saveTick={saveTask}>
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
