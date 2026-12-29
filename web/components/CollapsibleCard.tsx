"use client";

// A card that opens and closes (design spec 4, CollapsibleCard): a Roadmap phase (M22, 22.2), a
// Scaler module, and every card on Certifications, Courses & badges, Projects and Reading (M34,
// 29.3). The h2 holds a disclosure button; its ::after covers the whole head, so the full head is
// the tap target, and the focus ring is drawn on the head (.card-head in globals.css).
// DisclosureCard draws it; SectionDisclosure and its wrappers take the open state from the page's
// CardOpenProvider. The body is hidden when closed, never unmounted: drafts and failed saves stay.
import { useId } from "react";
import { OPEN_CARD_ATTR, PHASE_ATTR } from "@/lib/open-state";
import type { ChipState } from "@/lib/status";
import { CARD_STYLES, CardHead, DISCLOSURE_HEAD, DisclosureButton, cardTone } from "./Card";
import { useCardOpen } from "./CardOpenProvider";
import { cn } from "./cn";
import { useFilter } from "./filter/FilterProvider";
import { NameWithCode, ProgressBar } from "./ui";

export interface DisclosureHead {
  title: string;
  sub?: string;
  subIsDate?: boolean;
  /** A finished Roadmap card's second line (M28, design spec 25). */
  completion?: string;
  chip?: ChipState;
  done: number;
  total: number;
}

type DataAttrs = Record<`data-${string}`, string | number>;

/** A closed card's line when a row inside has a failed, refused or waiting save (M34, design spec 29.10). */
export const UNSAVED_INSIDE = "Something here isn't saved. Open to see it.";

export function DisclosureCard({
  open,
  onToggle,
  hidden,
  attrs,
  title,
  sub,
  subIsDate,
  completion,
  chip,
  done,
  total,
  after,
  children,
}: DisclosureHead & {
  open: boolean;
  onToggle(): void;
  hidden?: boolean;
  attrs?: DataAttrs;
  /** After the body, open or closed: a live region that must keep speaking while the card is closed. */
  after?: React.ReactNode;
  children: React.ReactNode;
}) {
  const titleId = useId();
  const bodyId = useId();
  const subId = useId();
  const metaId = useId();
  const unsavedId = useId();
  return (
    <section aria-labelledby={titleId} hidden={hidden} className={cn("open-card", CARD_STYLES)} {...attrs}>
      <CardHead
        className={cn(DISCLOSURE_HEAD, cardTone(!open))}
        titleId={titleId}
        subId={subId}
        metaId={metaId}
        title={
          // Described by the sub line and the chip-and-count group, so tabbing through closed heads
          // tells their dates and progress (design spec 22.2).
          <DisclosureButton open={open} controls={bodyId} describedBy={cn(sub && subId, metaId, unsavedId)} onClick={onToggle}>
            <NameWithCode name={title} />
          </DisclosureButton>
        }
        sub={sub}
        subIsDate={subIsDate}
        completion={completion}
        chip={chip}
        done={done}
        total={total}
        // Open or closed, so the head never changes height on a toggle.
        trailing={<ProgressBar percent={total > 0 ? (done / total) * 100 : 0} className="w-16 shrink-0" />}
        foot={
          // CSS shows the line (.unsaved-inside in globals.css). The button is described by the
          // wrapper, which is always displayed: a description that names a hidden element itself is
          // read out even while it is hidden, but a hidden child of a shown one is left out.
          <div id={unsavedId}>
            <p className="unsaved-inside type-small text-warn">{UNSAVED_INSIDE}</p>
          </div>
        }
      />
      <div id={bodyId} hidden={!open}>
        {children}
      </div>
      {after}
    </section>
  );
}

/**
 * A card whose open state is the page's (CardOpenProvider), which "Collapse all" / "Expand all"
 * reaches. Its FilterSection wrapper (SectionCards.tsx) hides it whole when the filter leaves
 * nothing in it.
 */
export function SectionDisclosure({
  member,
  attrs,
  children,
  ...head
}: DisclosureHead & {
  /** The card's key ("cert-0"). */
  member: string;
  hidden?: boolean;
  attrs?: DataAttrs;
  children: React.ReactNode;
}) {
  const { isOpen, toggle } = useCardOpen();
  return (
    <DisclosureCard {...head} open={isOpen(member)} onToggle={() => toggle(member)} attrs={{ ...attrs, [OPEN_CARD_ATTR]: member }}>
      {children}
    </DisclosureCard>
  );
}

/** A Scaler module: `mod-3`, hidden by itself (it has no FilterSection). */
export function CollapsibleCard({ moduleNumber, member, children, ...head }: DisclosureHead & { moduleNumber: number; member: string; children: React.ReactNode }) {
  const f = useFilter();
  return (
    <SectionDisclosure {...head} member={member} hidden={f.provided && !f.visibility.sections.has(member)} attrs={{ "data-module": moduleNumber }}>
      {children}
    </SectionDisclosure>
  );
}

/** A Roadmap phase (M22, design spec 22.2). */
export function PhaseCard({ member, children, ...head }: DisclosureHead & { member: string; children: React.ReactNode }) {
  return (
    <SectionDisclosure {...head} member={member} attrs={{ [PHASE_ATTR]: member }}>
      {children}
    </SectionDisclosure>
  );
}
