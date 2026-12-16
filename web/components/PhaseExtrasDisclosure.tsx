"use client";

// The client parts of a phase's "Certifications & badges" group (M21, design spec 21.3 and 21.4):
// the disclosure with its live count, the live counts of its blocks, and the blocks that hide when
// the page filter leaves none of their rows. The rows themselves are server-rendered ItemRows.
import { createContext, use, useCallback, useId, useOptimistic } from "react";
import { OPEN_PHASE_EXTRAS_KEY } from "@/lib/open-state";
import { type ResourceTick, withResourceTick } from "@/lib/views";
import { Caret } from "./Card";
import { cn } from "./cn";
import { useFilter } from "./filter/FilterProvider";
import { DoneMark } from "./ResourceList";
import { ResourceTickContext } from "./row/ResourceTickContext";
import { Count } from "./ui";
import { useRememberedOpen } from "./useRememberedOpen";

const NO_DEFAULTS: string[] = [];

/** The group's rows as shown (optimistic): id → done. */
const LiveTicks = createContext<ReadonlyMap<string, boolean>>(new Map());

/**
 * "› Certifications & badges 2/4" over a `sunk` box. Closed by default and remembered per phase on
 * the device (OPEN_PHASE_EXTRAS_KEY); it opens while a search or filter matches one of its rows, and
 * for a link to one of its rows (ScrollToHash). Its rows report their ticks through
 * ResourceTickContext, inside their own transition, so the counts move at once and go back with the
 * box if the save fails (as LabList does). They never reach the phase card's count.
 *
 * When the page filter leaves none of its rows, the whole group hides, button included; its prep
 * lines and Phase 8's summary are not rows, so they never keep it shown.
 */
export function PhaseExtrasDisclosure({
  member,
  phaseName,
  rows,
  children,
}: {
  /** The phase card's key, "phase-6". */
  member: string;
  /** "Phase 6": read after the visible words, so 8 groups never share a name. */
  phaseName: string;
  /** Certification steps and badges, with their saved done state. */
  rows: readonly { id: string; done: boolean }[];
  children: React.ReactNode;
}) {
  const f = useFilter();
  const bodyId = useId();
  const { open, toggle } = useRememberedOpen({
    storageKey: OPEN_PHASE_EXTRAS_KEY,
    member,
    defaults: NO_DEFAULTS,
    matchInside: f.visibility.openExtras.has(member),
    revealable: true,
  });
  const saved: ResourceTick[] = rows.map((r) => ({ id: r.id, done: r.done, core: false }));
  const [shown, setShown] = useOptimistic(saved, withResourceTick);
  const report = useCallback((id: string, done: boolean) => setShown({ id, done }), [setShown]);
  const ticks = new Map(shown.map((r) => [r.id, r.done]));
  const done = shown.filter((r) => r.done).length;
  const anyShown = !f.provided || !f.active || rows.some((r) => f.visibility.items.has(r.id));
  return (
    <div hidden={!anyShown} className="border-t border-line">
      <div className="px-4">
        <button
          type="button"
          aria-expanded={open}
          aria-controls={bodyId}
          onClick={toggle}
          className="type-small grid min-h-11 w-fit grid-cols-[auto_auto] content-center items-center gap-x-2 rounded-sm text-left font-semibold text-accent"
        >
          <Caret open={open} />
          {/* Read as "Certifications & badges for Phase 6, 2 of 4 done" (design spec 21.10). */}
          <span>
            Certifications &amp; badges<span className="sr-only"> for {phaseName}{rows.length > 0 ? "," : ""}</span>
            {rows.length > 0 && (
              <>
                {" "}
                {/* One unit, so the mark never wraps to a line of its own. */}
                <span className="whitespace-nowrap">
                  <Count done={done} total={rows.length} className="font-medium" />
                  {done === rows.length && <DoneMark />}
                </span>
              </>
            )}
          </span>
        </button>
      </div>
      <div id={bodyId} hidden={!open} className="mx-4 mb-3">
        <div className="extras-box rounded-md border border-line bg-sunk [&>*]:border-line [&>:not([hidden])~:not([hidden])]:border-t">
          <LiveTicks value={ticks}>
            <ResourceTickContext value={report}>{children}</ResourceTickContext>
          </LiveTicks>
        </div>
      </div>
    </div>
  );
}

/** A block's "x/y", following its rows' ticks at once. */
export function LiveCount({ ids, className }: { ids: readonly string[]; className?: string }) {
  const ticks = use(LiveTicks);
  const done = ids.filter((id) => ticks.get(id) === true).length;
  return <Count done={done} total={ids.length} className={className} />;
}

/** A block of rows (a certification, the badges): hidden when the page filter leaves none of them. */
export function ExtrasBlock({ ids, className, children }: { ids: readonly string[]; className?: string; children: React.ReactNode }) {
  const f = useFilter();
  const anyShown = !f.provided || !f.active || ids.some((id) => f.visibility.items.has(id));
  return (
    <div hidden={!anyShown} className={cn(className)}>
      {children}
    </div>
  );
}
