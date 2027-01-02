"use client";

import { useId } from "react";
import { OPEN_RESOURCES_KEY } from "@/lib/open-state";
import { Caret } from "./Card";
import { useFilter } from "./filter/FilterProvider";
import { ResourceTickContext } from "./row/ResourceTickContext";
import { useRow } from "./row/RowShell";
import { type ResourceBarState, RESOURCE_BAR_TEXT, resourceBarState } from "@/lib/views";
import { CheckIcon } from "./icons";
import { Count, ProgressBar } from "./ui";
import { useRememberedOpen } from "./useRememberedOpen";

const NO_DEFAULTS: string[] = [];

/**
 * The bar's fill by state (design spec 20.6), existing tokens only: `muted` while some are ticked
 * (and for the empty bar, which has no width), `kind-resources` once every core resource is
 * ticked, `accent` (the "Complete" colour) once all are. Each passes 3:1 on the track and the card.
 */
const BAR_FILL: Record<ResourceBarState, string> = {
  empty: "bg-muted",
  "in-progress": "bg-muted",
  "core-done": "bg-kind-resources",
  complete: "bg-accent",
};

/**
 * "› Learning resources x/y" under a roadmap task, with a progress bar under the label (design
 * spec 4, ResourceList). When the task has core resources, a second count follows: "· core 3/4".
 * The counts and the bar follow a resource's tick at once (optimistic) and come from the saved
 * progress after a reload. The live list is held by the task's row (RowShell), because the task's
 * core hint and soft lock read the same count. The bar is `aria-hidden`: the button's name already says "Learning
 * resources 4 of 11 done" (", 3 of 4 core done").
 *
 * M18 (design spec 20.6): the bar's colour shows its state (in progress, core done, complete), a
 * check mark follows the count when everything is ticked, and the button is described by the state
 * in words ("Core resources done, others left"), so colour is never the only sign.
 */
export function ResourceList({
  taskId,
  rowId = taskId,
  children,
}: {
  /** The task whose list this is: its remembered-open member ("l7-5"). */
  taskId: string;
  /** The row that holds it, when that isn't the task (a certification step, M23): a match on a resource opens it through that row. */
  rowId?: string;
  children: React.ReactNode;
}) {
  const f = useFilter();
  const bodyId = useId();
  const stateId = useId();
  const { open, toggle } = useRememberedOpen({
    storageKey: OPEN_RESOURCES_KEY,
    member: taskId,
    defaults: NO_DEFAULTS,
    matchInside: f.visibility.openParents.has(rowId),
    // A notification links straight to one of its rows (design spec 11.5).
    revealable: true,
  });
  const row = useRow();
  if (!row.resources) throw new Error("ResourceList must be inside a task row given its resources");
  const { progress } = row.resources;
  const { done, total, percent, coreDone, coreTotal } = progress;
  const state = resourceBarState(progress);
  return (
    <div className="col-span-full -mt-2 mb-1 pl-3 md:col-start-2 md:pl-0">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={bodyId}
        aria-describedby={stateId}
        onClick={toggle}
        className="type-small grid min-h-11 w-fit grid-cols-[auto_auto] content-center items-center gap-x-2 gap-y-1 rounded-sm text-left font-semibold text-accent"
      >
        <Caret open={open} />
        <span>
          {/* With a core count the name reads "… 4 of 11 done, 3 of 4 core done": the comma is in
              the first count's hidden words (a separate hidden span would be read as " , "). */}
          Learning resources <Count done={done} total={total} word={coreTotal > 0 ? "done," : "done"} className="font-medium" />
          {coreTotal > 0 && (
            // The dot is shown only. "· core 3/4" is one unit that moves whole to the next line
            // when the column is narrow.
            <>
              {" "}
              <span className="whitespace-nowrap">
                <span aria-hidden="true">· core </span>
                <Count done={coreDone} total={coreTotal} word="core done" className="font-medium" />
                {/* Inside the unit, so the mark never wraps to a line of its own. */}
                {state === "complete" && <DoneMark />}
              </span>
            </>
          )}
          {state === "complete" && coreTotal === 0 && <DoneMark />}
        </span>
        {/* Under the label, as wide as it, so it stays inside the text column at any width. */}
        <ProgressBar percent={percent} className="col-start-2" fillClassName={BAR_FILL[state]} state={state} />
        {/* The state in words: the button's description (not its name), never shown. */}
        <span id={stateId} hidden>
          {RESOURCE_BAR_TEXT[state]}
        </span>
      </button>
      <div id={bodyId} hidden={!open}>
        <ResourceTickContext value={row.reportChild}>{children}</ResourceTickContext>
      </div>
    </div>
  );
}

/**
 * The check after a complete task's counts (design spec 20.6); the hidden state words say it. Also
 * after a Labs group's count once every lab is ticked (LabList, 20.2), where "3 of 3 done" says it.
 */
export function DoneMark() {
  return <CheckIcon size={14} className="ml-1 inline-block align-[-2px] text-accent" />;
}
