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
//
// Stars and In progress (M9, design spec 12.3 to 12.5) live here too, saved like the tick
// (optimistic, back to the saved value with an inline failure line and the page's banner). Ticking
// done hides In progress in the same optimistic step, because the tick's save also clears it; if
// that save fails, both go back.
//
// A row with resources or labs under it is also In progress once one of them is started or done
// (M40, design spec 32, lib/started.ts). Those rows report their ticks and In progress marks here,
// inside their own transitions, so this row follows at once and goes back with them on a failure.
//
// The weekly plan (M12, design spec 15.6 and 15.10) reuses it: `domId` gives its rows their own
// element id (`entry-{id}`), so a page kept mounted in the background never holds a second
// `item-{id}`; `saveTick` saves a task's own tick (togglePlanTask) instead of an item's.
import { createContext, startTransition, use, useCallback, useEffect, useId, useOptimistic, useRef, useState } from "react";
import { toggleDone, toggleStar, toggleStarted } from "@/app/actions/progress";
import { type CoreCount, askBeforeDone, taskHint } from "@/lib/core-lock";
import type { SaveResult } from "@/lib/save-result";
import { startsParent } from "@/lib/started";
import { type ResourceProgress, type ResourceTick, type TickChange, resourceProgress, withResourceTick } from "@/lib/views";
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
  resources: { progress: ResourceProgress } | null;
  /** A resource or lab under this row changed (optimistic): call it inside the transition that saves it. */
  reportChild(id: string, change: TickChange): void;
  /** The live core count while the soft lock asks; null when it isn't asking. */
  asking: CoreCount | null;
  /** "Mark done anyway" (true: saves the tick) or "Not yet" and Escape (false: saves nothing). */
  answer(markDone: boolean): void;
  /** "Finish the core resources first (2 of 4 done)", "All resources done. Tick this task…", or null. */
  hint: string | null;
  /** The hint line's id: the tick box is described by it. */
  hintId: string;
  /** A roadmap task's description line's id (M15, design spec 17.5), or null when the row has none. */
  descriptionId: string | null;
  /** Starred, as shown (optimistic). */
  starred: boolean;
  /** In progress, as shown (optimistic); always false while the row shows as done. */
  inProgress: boolean;
  /** In progress because of a resource or lab under it (M40): said in words, with no toggle to switch it off. */
  fromChildren: boolean;
  saveStar(next: boolean): void;
  saveStarted(next: boolean): void;
  /** Set after a failed star save: the value it tried to save. */
  starFailed: boolean | null;
  /** Set after a failed In progress save: the value it tried to save. */
  startedFailed: boolean | null;
  retryStar(): void;
  retryStarted(): void;
}

/** The row's own controls in its action cell (the nested resource rows have their own). */
const ACTION_CELL = ":scope > .action-cell";

const NO_TICKS: ResourceTick[] = [];

/** A roadmap task id ("l7-5"), the only kind of row the soft lock asks for. */
const ROADMAP_TASK = /^l[1-9][0-9]*-[1-9][0-9]*$/;

const RowContext = createContext<RowState | null>(null);

/** What a tick's save answers: SaveResult, or a plan task's ActionResult (only `ok` and the error's code and field are read). */
export type TickResult = { ok: true } | { ok: false; error: { code: string; field?: string } };

export function RowShell({
  id,
  done,
  starred = false,
  started = false,
  fromChildren = false,
  readOnly,
  resources,
  labs,
  className,
  domId,
  saveTick,
  described = false,
  children,
}: {
  id: string;
  /** Saved value from the server. */
  done: boolean;
  /** Saved star (M9). */
  starred?: boolean;
  /** The row's own saved In progress mark (M9); never true with `done`. */
  started?: boolean;
  /** Saved: something under it is started or done (M40), also when the row is done. Read only when its resources and labs aren't here (/certs). */
  fromChildren?: boolean;
  readOnly: boolean;
  /** A roadmap task's learning resources and their saved done state, in list order. */
  resources?: ResourceTick[];
  /** A roadmap task's labs, the same way: with the resources, what puts it In progress (M40). */
  labs?: ResourceTick[];
  className?: string;
  /** The <li>'s id; `item-{id}` by default. */
  domId?: string;
  /** Saves the tick instead of toggleDone(id) (a plan task, M12). Must never throw: return "failed" instead. */
  saveTick?: (next: boolean) => Promise<TickResult>;
  /** The row shows a description (a roadmap task, M15): the tick box is described by it. */
  described?: boolean;
  children: React.ReactNode;
}) {
  const f = useFilter();
  const page = useSaveStatus();
  const canWrite = useCanWrite(readOnly);
  const [shownDone, setShownDone] = useOptimistic(done);
  // Set only for a learning resource or a lab (M19): its list's count (and a resource's bar) follows this tick at once.
  const reportResourceTick = use(ResourceTickContext);
  const [failedTarget, setFailedTarget] = useState<boolean | null>(null);
  const rowRef = useRef<HTMLLIElement>(null);
  const failureKey = `tick:${id}`;
  const hintId = useId();
  // From useId, never the item id: a page kept mounted in the background may hold the same row.
  const descriptionId = useId();
  // A resource row inside this task's list reports its tick here, inside its own transition, so the
  // counts change at once and go back with its box if the save fails.
  const [shownResources, setShownResources] = useOptimistic(resources ?? NO_TICKS, withResourceTick);
  const [shownLabs, setShownLabs] = useOptimistic(labs ?? NO_TICKS, withResourceTick);
  // Each list ignores an id that isn't its own.
  const reportChild = useCallback(
    (itemId: string, change: TickChange) => {
      setShownResources({ id: itemId, ...change });
      setShownLabs({ id: itemId, ...change });
    },
    [setShownResources, setShownLabs],
  );
  const hasChildren = resources !== undefined || labs !== undefined;
  const savedFromChildren = hasChildren ? [...(resources ?? NO_TICKS), ...(labs ?? NO_TICKS)].some(startsParent) : fromChildren;
  const shownFromChildren = hasChildren ? [...shownResources, ...shownLabs].some(startsParent) : fromChildren;
  const progress = resources ? resourceProgress(shownResources) : null;
  // The soft lock and its hint are for roadmap tasks only (`l` ids): a certification step carrying a
  // retired task's resources (AIP-C01 step 1, M23, design spec 23.5) never asks.
  const lockable = progress !== null && ROADMAP_TASK.test(id);
  const core: CoreCount = { done: lockable ? progress.coreDone : 0, total: lockable ? progress.coreTotal : 0 };
  const [asking, setAsking] = useState(false);
  const [shownStarred, setShownStarred] = useOptimistic(starred);
  const [shownStarted, setShownStarted] = useOptimistic(started);
  const [starFailed, setStarFailed] = useState<boolean | null>(null);
  const [startedFailed, setStartedFailed] = useState<boolean | null>(null);
  const starKey = `star:${id}`;
  const startedKey = `started:${id}`;

  // A row that is done (ticked here or in another tab), or In progress from its resources or labs
  // (M40), has no In progress toggle, so an old In progress failure has no Try again left on the
  // page: drop its line, and take it out of the banner too. Only a row that put one in the banner
  // clears it, so other rows send the banner nothing.
  const noToggle = done || savedFromChildren;
  if (noToggle && startedFailed !== null) setStartedFailed(null);
  const noToggleNow = useRef(noToggle);
  const startedInBanner = useRef(false);
  const { clearFailure } = page;
  useEffect(() => {
    noToggleNow.current = noToggle;
    if (!noToggle || !startedInBanner.current) return;
    startedInBanner.current = false;
    clearFailure(startedKey);
  }, [noToggle, clearFailure, startedKey]);

  /** After a save returns: clear its failure, show the signed-out banner, or keep its Try again. */
  function settle(result: SaveResult | TickResult, key: string, setFailed: (target: boolean | null) => void, next: boolean) {
    if (result.ok) {
      setFailed(null);
      page.clearFailure(key);
    } else if (result.error.code === "invalid" && result.error.field === "started") {
      // The item was ticked done elsewhere, so it can't be In progress. Not a connection problem and
      // Try again would be refused again: drop the failure; the refreshed page shows the row as done.
      setFailed(null);
      page.clearFailure(key);
    } else if (result.error.code === "not-found") {
      // A plan task removed in another tab (M12): Try again would be refused again. Drop the failure;
      // the plan row's page says so and refreshes, and the row goes (PlanRowShell).
      setFailed(null);
      page.clearFailure(key);
    } else if (result.error.code === "signed-out") {
      // The signed-out banner explains it; the control goes back to its saved value.
      setFailed(null);
      page.markSignedOut();
    } else if (key === startedKey && noToggleNow.current) {
      // The toggle went while this was saving (M40): there is nothing to press Try again for.
      setFailed(null);
      page.clearFailure(key);
    } else {
      setFailed(next);
      page.reportFailure(key);
      if (key === startedKey) startedInBanner.current = true;
    }
  }

  function toggle(next: boolean) {
    startTransition(async () => {
      setShownDone(next);
      // The tick's save clears In progress on the server too (one write); a failure brings both back.
      if (next) setShownStarted(false);
      reportResourceTick?.(id, { done: next });
      const result = saveTick ? await saveTick(next) : await safeCall(() => toggleDone(id, next));
      settle(result, failureKey, setFailedTarget, next);
      if (result.ok && next) {
        // Done clears In progress, so an old In progress failure has nothing left to retry.
        setStartedFailed(null);
        page.clearFailure(startedKey);
      }
    });
  }

  function saveStar(next: boolean) {
    startTransition(async () => {
      setShownStarred(next);
      settle(await safeCall(() => toggleStar(id, next)), starKey, setStarFailed, next);
    });
  }

  function saveStarted(next: boolean) {
    startTransition(async () => {
      setShownStarted(next);
      reportResourceTick?.(id, { started: next });
      settle(await safeCall(() => toggleStarted(id, next)), startedKey, setStartedFailed, next);
    });
  }

  /** Try again moves focus to the control first: the failure line and its button go once it saves. */
  function focusMark(mark: "star" | "started") {
    rowRef.current?.querySelector<HTMLButtonElement>(`${ACTION_CELL} [data-mark="${mark}"]`)?.focus();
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
    hint: lockable ? taskHint(shownDone, progress) : null,
    hintId,
    descriptionId: described ? descriptionId : null,
    resources: progress ? { progress } : null,
    reportChild,
    failedTarget,
    retry: () => {
      if (failedTarget === null) return;
      // The message and its Try again go once the tick saves, so focus moves to the box first.
      rowRef.current?.querySelector<HTMLInputElement>(":scope > .tick-cell > input")?.focus();
      toggle(failedTarget);
    },
    starred: shownStarred,
    inProgress: !shownDone && (shownStarted || shownFromChildren),
    fromChildren: !shownDone && shownFromChildren,
    saveStar,
    saveStarted,
    starFailed,
    // No toggle, nothing to retry: the line goes with it (done, or In progress from what is under it).
    startedFailed: shownDone || shownFromChildren ? null : startedFailed,
    retryStar: () => {
      if (starFailed === null) return;
      focusMark("star");
      saveStar(starFailed);
    },
    retryStarted: () => {
      if (startedFailed === null) return;
      focusMark("started");
      saveStarted(startedFailed);
    },
  };

  return (
    <RowContext value={state}>
      <li ref={rowRef} id={domId ?? `item-${id}`} hidden={f.provided && !f.visibility.items.has(id)} className={className}>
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
