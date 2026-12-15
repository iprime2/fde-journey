"use client";

import { useCallback, useId, useOptimistic } from "react";
import { type ResourceTick, withResourceTick } from "@/lib/views";
import { useFilter } from "./filter/FilterProvider";
import { ResourceTickContext } from "./row/ResourceTickContext";
import { Count } from "./ui";

/**
 * A Lab task's Labs group (M19, design spec 20.2): the label "Labs 1/2" over a `sunk` box with one
 * row per lab. Always shown, never inside the resource list's disclosure.
 *
 * The count follows a lab's tick at once (optimistic) and goes back with the box if the save fails:
 * each lab row reports its tick through ResourceTickContext, inside its own transition, as a
 * resource does to its list. The task's own tick sits outside this group, so it never reaches the
 * count, and a lab's tick never reaches the task or its resources.
 *
 * When the page filter leaves none of its labs (under "Not done" once every lab is ticked), the
 * whole group hides, so no empty box is left behind.
 */
export function LabList({
  taskTitle,
  labs,
  children,
}: {
  taskTitle: string;
  /** The task's labs and their saved done state, in list order. */
  labs: readonly { id: string; done: boolean }[];
  children: React.ReactNode;
}) {
  const f = useFilter();
  const labelId = useId();
  const saved: ResourceTick[] = labs.map((l) => ({ id: l.id, done: l.done, core: false }));
  const [shown, setShown] = useOptimistic(saved, withResourceTick);
  const report = useCallback((id: string, done: boolean) => setShown({ id, done }), [setShown]);
  const done = shown.filter((l) => l.done).length;
  const anyShown = !f.provided || labs.some((l) => f.visibility.items.has(l.id));
  return (
    <div hidden={!anyShown} className="col-span-full mb-2 pl-3 md:col-start-2 md:pl-0">
      {/* Read as "Labs for {task title} 1 of 2 done": 27 groups never share a name, and the visible
          "Labs" starts it (WCAG 2.5.3). A label, not a heading: 27 "Labs" headings would crowd the outline. */}
      <p id={labelId} className="type-small mb-1 font-semibold text-ink">
        Labs<span className="sr-only"> for {taskTitle}</span> <Count done={done} total={labs.length} className="font-medium" />
      </p>
      <ul aria-labelledby={labelId} className="lab-box rounded-md border border-line bg-sunk">
        <ResourceTickContext value={report}>{children}</ResourceTickContext>
      </ul>
    </div>
  );
}
