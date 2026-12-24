"use client";

// A card that opens and closes (design spec 4, CollapsibleCard): a Scaler module, and from M22 a
// Roadmap phase (design spec 22.2). The h2 holds a disclosure button; its ::after covers the whole
// head, so the full head is the tap target, and the focus ring is drawn on the head (.card-head in
// globals.css). DisclosureCard draws it; the wrappers below say where its open state comes from.
import { useId } from "react";
import { OPEN_MODULES_KEY, PHASE_ATTR } from "@/lib/open-state";
import type { ChipState } from "@/lib/status";
import { CARD_STYLES, CardHead, Caret } from "./Card";
import { useFilter } from "./filter/FilterProvider";
import { usePhaseOpen } from "./PhaseOpenProvider";
import { NameWithCode, ProgressBar } from "./ui";
import { useRememberedOpen } from "./useRememberedOpen";

interface HeadProps {
  title: string;
  sub?: string;
  subIsDate?: boolean;
  /** A finished Roadmap card's second line (M28, design spec 25). */
  completion?: string;
  chip?: ChipState;
  done: number;
  total: number;
}

function DisclosureCard({
  open,
  onToggle,
  hidden,
  describe = false,
  trailing,
  attrs,
  title,
  sub,
  subIsDate,
  completion,
  chip,
  done,
  total,
  children,
}: HeadProps & {
  open: boolean;
  onToggle(): void;
  hidden?: boolean;
  /** Describe the button by the date line and the chip-and-count group (phases, design spec 22.2). */
  describe?: boolean;
  trailing?: React.ReactNode;
  attrs?: Record<`data-${string}`, string | number>;
  children: React.ReactNode;
}) {
  const titleId = useId();
  const bodyId = useId();
  const subId = useId();
  const metaId = useId();
  return (
    <section aria-labelledby={titleId} hidden={hidden} className={CARD_STYLES} {...attrs}>
      <CardHead
        className="card-head min-h-14 rounded-lg"
        titleId={titleId}
        subId={subId}
        metaId={metaId}
        title={
          <button
            type="button"
            aria-expanded={open}
            aria-controls={bodyId}
            aria-describedby={describe ? `${subId} ${metaId}` : undefined}
            onClick={onToggle}
            className="flex gap-2 text-left"
          >
            <Caret open={open} className="self-start text-muted" />
            <span>
              <NameWithCode name={title} />
            </span>
          </button>
        }
        sub={sub}
        subIsDate={subIsDate}
        completion={completion}
        chip={chip}
        done={done}
        total={total}
        trailing={trailing}
      />
      <div id={bodyId} hidden={!open}>
        {children}
      </div>
    </section>
  );
}

/** A Scaler module, remembered under the tracker's key; the current module is open by default. */
export function CollapsibleCard({
  moduleNumber,
  currentModule,
  children,
  ...head
}: HeadProps & {
  moduleNumber: number;
  currentModule: number;
  children: React.ReactNode;
}) {
  const f = useFilter();
  const section = `mod-${moduleNumber}`;
  const { open, toggle } = useRememberedOpen({
    storageKey: OPEN_MODULES_KEY,
    member: String(moduleNumber),
    defaults: [String(currentModule)],
    matchInside: f.visibility.sections.has(section),
    asNumbers: true,
    // Home's and Insights' links to a class open its module first (ScrollToHash, design spec 12.11).
    revealable: true,
  });
  return (
    <DisclosureCard
      {...head}
      open={open}
      onToggle={toggle}
      hidden={f.provided && !f.visibility.sections.has(section)}
      attrs={{ "data-module": moduleNumber }}
    >
      {children}
    </DisclosureCard>
  );
}

/**
 * A Roadmap phase (M22, design spec 22.2): open state from PhaseOpenProvider. Its FilterSection
 * wrapper (SectionCards.tsx) hides it whole when the filter leaves nothing in it. The head shows a
 * 64 px progress bar after the Count, open or closed, so it never changes height on a toggle.
 */
export function PhaseCard({ member, children, ...head }: HeadProps & { member: string; children: React.ReactNode }) {
  const { isOpen, toggle } = usePhaseOpen();
  const percent = head.total > 0 ? (head.done / head.total) * 100 : 0;
  return (
    <DisclosureCard
      {...head}
      open={isOpen(member)}
      onToggle={() => toggle(member)}
      describe
      trailing={<ProgressBar percent={percent} className="w-16 shrink-0" />}
      attrs={{ [PHASE_ATTR]: member }}
    >
      {children}
    </DisclosureCard>
  );
}
