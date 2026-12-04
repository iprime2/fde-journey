"use client";

// The <li> of an item row. It hides itself when the page filter leaves it out, and holds the
// row's tick: optimistic (it changes at once), saved through toggleDone, and on failure back to
// the saved value with "Couldn't save this tick." and Try again (design spec 4, ItemRow).
//
// A roadmap task's row also holds its learning resources' ticks (optimistic, as their own boxes),
// so the resource list's counts and bar, the core hint and the soft lock all read one live count.
// Soft lock (v0.8.3, lib/core-lock.ts): ticking the task on while some core resources are unticked
// asks first; nothing is saved until the learner chooses "Mark done anyway". A nudge only: the
// server accepts every tick, so there is no server-side check.
import { createContext, startTransition, use, useCallback, useId, useOptimistic, useRef, useState } from "react";
import { toggleDone } from "@/app/actions/progress";
import { type CoreCount, askBeforeDone, coreHint } from "@/lib/core-lock";
import { type ResourceProgress, type ResourceTick, resourceProgress, withResourceTick } from "@/lib/views";
import { useFilter } from "../filter/FilterProvider";
import { safeCall } from "../save/safeCall";
import { useCanWrite, useSaveStatus } from "../save/SaveStatusProvider";
import { ResourceTickContext } from "./ResourceTickContext";

interface RowState {
  done: boolean;
  canWrite: boolean;
  /** Saves the tick (no questions asked). */
  toggle(next: boolean): void;
  /** The tick box changed: saves it, or first asks (the soft lock). */
  request(next: boolean): void;
  /** Set after a failed tick: the value it tried to save. */
  failedTarget: boolean | null;
  retry(): void;
  /** A roadmap task's learning resources, live (optimistic); null for every other row. */
  resources: { progress: ResourceProgress; report(id: string, done: boolean): void } | null;
  /** The live core count while the soft lock asks; null when it isn't asking. */
  asking: CoreCount | null;
  /** "Mark done anyway" (true: saves the tick) or "Not yet" and Escape (false: saves nothing). */
  answer(markDone: boolean): void;
  /** "Finish the core resources first (2 of 4 done)", or null. */
  hint: string | null;
  /** The hint line's id: the tick box is described by it. */
  hintId: string;
}

const NO_RESOURCES: ResourceTick[] = [];

const RowContext = createContext<RowState | null>(null);

export function RowShell({
  id,
  done,
  readOnly,
  resources,
  className,
  children,
}: {
  id: string;
  /** Saved value from the server. */
  done: boolean;
  readOnly: boolean;
  /** A roadmap task's learning resources and their saved done state, in list order. */
  resources?: ResourceTick[];
  className?: string;
  children: React.ReactNode;
}) {
  const f = useFilter();
  const page = useSaveStatus();
  const canWrite = useCanWrite(readOnly);
  const [shownDone, setShownDone] = useOptimistic(done);
  // Set only for a learning resource: its task's count and bar follow this tick at once.
  const reportResourceTick = use(ResourceTickContext);
  const [failedTarget, setFailedTarget] = useState<boolean | null>(null);
  const rowRef = useRef<HTMLLIElement>(null);
  const failureKey = `tick:${id}`;
  const hintId = useId();
  // A resource row inside this task's list reports its tick here, inside its own transition, so the
  // counts change at once and go back with its box if the save fails.
  const [shownResources, setShownResources] = useOptimistic(resources ?? NO_RESOURCES, withResourceTick);
  const reportResource = useCallback((itemId: string, next: boolean) => setShownResources({ id: itemId, done: next }), [setShownResources]);
  const progress = resources ? resourceProgress(shownResources) : null;
  const core: CoreCount = { done: progress?.coreDone ?? 0, total: progress?.coreTotal ?? 0 };
  const [asking, setAsking] = useState(false);

  function toggle(next: boolean) {
    startTransition(async () => {
      setShownDone(next);
      reportResourceTick?.(id, next);
      const result = await safeCall(() => toggleDone(id, next));
      if (result.ok) {
        setFailedTarget(null);
        page.clearFailure(failureKey);
      } else if (result.error.code === "signed-out") {
        // The signed-out banner explains it; the box goes back to its saved value.
        setFailedTarget(null);
        page.markSignedOut();
      } else {
        setFailedTarget(next);
        page.reportFailure(failureKey);
      }
    });
  }

  const state: RowState = {
    done: shownDone,
    canWrite,
    toggle,
    request: (next) => {
      // The live count, so a core resource ticked a moment ago (still saving) already counts.
      if (askBeforeDone(next, shownDone, core)) setAsking(true);
      else toggle(next);
    },
    asking: asking ? core : null,
    answer: (markDone) => {
      setAsking(false);
      if (markDone) toggle(true);
    },
    hint: resources ? coreHint(shownDone, core) : null,
    hintId,
    resources: progress ? { progress, report: reportResource } : null,
    failedTarget,
    retry: () => {
      if (failedTarget === null) return;
      // The message and its Try again go once the tick saves, so focus moves to the box first.
      rowRef.current?.querySelector<HTMLInputElement>(":scope > .tick-cell > input")?.focus();
      toggle(failedTarget);
    },
  };

  return (
    <RowContext value={state}>
      <li ref={rowRef} id={`item-${id}`} hidden={f.provided && !f.visibility.items.has(id)} className={className}>
        {children}
      </li>
    </RowContext>
  );
}

export function useRow(): RowState {
  const row = use(RowContext);
  if (!row) throw new Error("useRow must be used inside a RowShell");
  return row;
}
