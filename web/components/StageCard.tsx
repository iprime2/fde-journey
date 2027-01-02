"use client";

// A certification or badge phase on the Roadmap (M23, design spec 23.5): the M22 phase card, whose
// head (Count, bar and chip) follows its rows' ticks at once. Its rows are the same items as on
// Certifications or Courses & badges (same ids), server-rendered ItemRows; each reports its tick
// through ResourceTickContext inside its own transition (as LabList's rows do), so the head's
// Count and the optional block's Count move at once and go back with the box if the save fails.
// Optional badges never reach the head. The completion line (M28, design spec 25) is the server's:
// it hides at once on an untick, and after a finishing tick it arrives with the refresh.
import { createContext, use, useCallback, useOptimistic } from "react";
import { timelineChip } from "@/lib/timeline";
import { type ResourceTick, type TickChange, withResourceTick } from "@/lib/views";
import { PhaseCard } from "./CollapsibleCard";
import { useFilter } from "./filter/FilterProvider";
import { ResourceTickContext } from "./row/ResourceTickContext";
import { Count } from "./ui";

/** The card's rows as shown (optimistic): id → done. */
const LiveTicks = createContext<ReadonlyMap<string, boolean>>(new Map());

export interface StageTick {
  id: string;
  done: boolean;
}

export function StageCard({
  member,
  title,
  sub,
  completion,
  kind,
  start,
  end,
  today,
  counted,
  optional,
  children,
}: {
  /** The card's key ("exam-aif-c01"). */
  member: string;
  title: string;
  sub?: string;
  /** The saved completion line, shown only while the card is also complete as ticked now. */
  completion?: string;
  kind: "cert" | "badges";
  start: string;
  end: string;
  /** The person's today: the chip says This phase, Behind or Upcoming by it. */
  today: string;
  /** The rows the head counts, in order: a certification's steps (the exam last) or the core badges. */
  counted: readonly StageTick[];
  /** A badge phase's optional badges: their ticks move only the optional block's Count. */
  optional: readonly StageTick[];
  children: React.ReactNode;
}) {
  const saved: ResourceTick[] = [...counted, ...optional].map((r) => ({ id: r.id, done: r.done, core: false }));
  const [shown, setShown] = useOptimistic(saved, withResourceTick);
  // Unticking what decides the date drops the saved line until the saves settle, so ticking it again
  // straight away doesn't bring the old date back. A failed untick restores it.
  const [line, setLine] = useOptimistic(completion);
  const report = useCallback(
    (id: string, { done }: TickChange) => {
      // A step's or badge's In progress mark moves nothing in the head.
      if (done === undefined) return;
      setShown({ id, done });
      const deciding = kind === "cert" ? counted.slice(-1) : counted;
      if (!done && deciding.some((r) => r.id === id)) setLine(undefined);
    },
    [setShown, setLine, kind, counted],
  );
  const ticks = new Map(shown.map((r) => [r.id, r.done]));
  const done = counted.filter((r) => ticks.get(r.id) === true).length;
  // A certification phase is passed once its exam step, the last counted row, is ticked.
  const passed = kind === "cert" && counted.length > 0 && ticks.get(counted[counted.length - 1].id) === true;
  const chip = timelineChip({ kind, start, end }, today, done, counted.length, passed);
  const complete = kind === "cert" ? passed : done === counted.length;
  return (
    <PhaseCard member={member} title={title} sub={sub} subIsDate completion={complete ? line : undefined} chip={chip} done={done} total={counted.length}>
      <LiveTicks value={ticks}>
        <ResourceTickContext value={report}>{children}</ResourceTickContext>
      </LiveTicks>
    </PhaseCard>
  );
}

/** A block's "x/y", following its rows' ticks at once. */
export function LiveCount({ ids, className }: { ids: readonly string[]; className?: string }) {
  const ticks = use(LiveTicks);
  const done = ids.filter((id) => ticks.get(id) === true).length;
  return <Count done={done} total={ids.length} className={className} />;
}

/** A block of rows (the optional badges): hidden when the page filter leaves none of them. */
export function StageBlock({ ids, className, children }: { ids: readonly string[]; className?: string; children: React.ReactNode }) {
  const f = useFilter();
  const anyShown = !f.provided || !f.active || ids.some((id) => f.visibility.items.has(id));
  return (
    <div hidden={!anyShown} className={className}>
      {children}
    </div>
  );
}
