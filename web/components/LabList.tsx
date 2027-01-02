"use client";

import { useCallback, useId, useOptimistic } from "react";
import { OPEN_LABS_KEY } from "@/lib/open-state";
import { type ResourceTick, type TickChange, withResourceTick } from "@/lib/views";
import { Caret } from "./Card";
import { useFilter } from "./filter/FilterProvider";
import { DoneMark } from "./ResourceList";
import { ResourceTickContext } from "./row/ResourceTickContext";
import { useRow } from "./row/RowShell";
import { Count } from "./ui";
import { useRememberedOpen } from "./useRememberedOpen";

const NO_DEFAULTS: string[] = [];

/**
 * A Lab task's Labs group (M19, design spec 20.2): a disclosure "› Labs 1/2" over a `sunk` box
 * with one row per lab, never inside the resource list's disclosure. M20: closed by default and
 * remembered per task on the device (OPEN_LABS_KEY, apart from the resource lists' key); it opens
 * while a search or filter matches one of its labs, and for a link to one of its rows.
 *
 * The count follows a lab's tick at once (optimistic) and goes back with the box if the save fails:
 * each lab row reports its tick through ResourceTickContext, inside its own transition, as a
 * resource does to its list. The task's own tick sits outside this group, so it never reaches the
 * count, and a lab's tick never ticks the task or reaches its resources (it does put the task In
 * progress, M40). Once every lab is ticked, the
 * resource list's check mark follows the count.
 *
 * When the page filter leaves none of its labs (under "Not done" once every lab is ticked), the
 * whole group hides, button included, so no empty disclosure is left behind.
 */
export function LabList({
  taskId,
  taskTitle,
  labs,
  children,
}: {
  taskId: string;
  taskTitle: string;
  /** The task's labs and their saved done state, in list order. */
  labs: readonly { id: string; done: boolean }[];
  children: React.ReactNode;
}) {
  const f = useFilter();
  const labelId = useId();
  const bodyId = useId();
  const { open, toggle } = useRememberedOpen({
    storageKey: OPEN_LABS_KEY,
    member: taskId,
    defaults: NO_DEFAULTS,
    matchInside: f.visibility.openLabParents.has(taskId),
    // Home's Starred card, Insights and the pickers link straight to a lab's row (design spec 20.5).
    revealable: true,
  });
  const saved: ResourceTick[] = labs.map((l) => ({ id: l.id, done: l.done, core: false }));
  const [shown, setShown] = useOptimistic(saved, withResourceTick);
  // The task's row hears it too: a lab started or done puts the task In progress (M40).
  const { reportChild } = useRow();
  const report = useCallback(
    (id: string, change: TickChange) => {
      setShown({ id, ...change });
      reportChild(id, change);
    },
    [setShown, reportChild],
  );
  const done = shown.filter((l) => l.done).length;
  const anyShown = !f.provided || labs.some((l) => f.visibility.items.has(l.id));
  return (
    // -mt-1 takes back the resource list's bottom margin: the two 44 px buttons touch, never overlap.
    <div hidden={!anyShown} className="col-span-full -mt-1 mb-2 pl-3 md:col-start-2 md:pl-0">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={bodyId}
        onClick={toggle}
        className="type-small grid min-h-11 w-fit grid-cols-[auto_auto] content-center items-center gap-x-2 rounded-sm text-left font-semibold text-accent"
      >
        <Caret open={open} />
        {/* Read as "Labs for {task title} 1 of 2 done": 27 groups never share a name, and the visible
            "Labs" starts it (WCAG 2.5.3). The list is labelled by the same words. */}
        <span id={labelId}>
          Labs<span className="sr-only"> for {taskTitle}</span>{" "}
          {/* One unit, so the mark never wraps to a line of its own. */}
          <span className="whitespace-nowrap">
            <Count done={done} total={labs.length} className="font-medium" />
            {labs.length > 0 && done === labs.length && <DoneMark />}
          </span>
        </span>
      </button>
      <div id={bodyId} hidden={!open}>
        <ul aria-labelledby={labelId} className="lab-box rounded-md border border-line bg-sunk">
          <ResourceTickContext value={report}>{children}</ResourceTickContext>
        </ul>
      </div>
    </div>
  );
}
