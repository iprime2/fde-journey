"use client";

import { useCallback, useId, useOptimistic } from "react";
import { OPEN_RESOURCES_KEY } from "@/lib/open-state";
import { type ResourceTick, resourceProgress, withResourceTick } from "@/lib/views";
import { Caret } from "./Card";
import { useFilter } from "./filter/FilterProvider";
import { ResourceTickContext } from "./row/ResourceTickContext";
import { Count, ProgressBar } from "./ui";
import { useRememberedOpen } from "./useRememberedOpen";

const NO_DEFAULTS: string[] = [];

/**
 * "› Learning resources x/y" under a roadmap task, with a progress bar under the label (design
 * spec 4, ResourceList). When the task has core resources, a second count follows: "· core 3/4".
 * The counts and the bar follow a resource's tick at once (optimistic) and come from the saved
 * progress after a reload. The bar is `aria-hidden`: the button's name already says "Learning
 * resources 4 of 11 done" (", 3 of 4 core done").
 */
export function ResourceList({
  taskId,
  resources,
  children,
}: {
  taskId: string;
  /** The task's resources and their saved done state, in list order. */
  resources: ResourceTick[];
  children: React.ReactNode;
}) {
  const f = useFilter();
  const bodyId = useId();
  const { open, toggle } = useRememberedOpen({
    storageKey: OPEN_RESOURCES_KEY,
    member: taskId,
    defaults: NO_DEFAULTS,
    matchInside: f.visibility.openParents.has(taskId),
  });
  const [shown, setShown] = useOptimistic(resources, withResourceTick);
  const report = useCallback((id: string, done: boolean) => setShown({ id, done }), [setShown]);
  const { done, total, percent, coreDone, coreTotal } = resourceProgress(shown);
  return (
    <div className="col-span-full -mt-2 mb-1 pl-3 md:col-start-2 md:pl-0">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={bodyId}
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
              </span>
            </>
          )}
        </span>
        {/* Under the label, as wide as it, so it stays inside the text column at any width. */}
        <ProgressBar percent={percent} className="col-start-2" />
      </button>
      <div id={bodyId} hidden={!open}>
        <ResourceTickContext value={report}>{children}</ResourceTickContext>
      </div>
    </div>
  );
}
