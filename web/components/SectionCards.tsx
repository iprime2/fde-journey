// Cards for the section pages. Server Components.
import { useId } from "react";
import Link from "next/link";
import { type CardModel, type CertRoadmapLink, type ModuleCardModel, OPTIONAL_HEADING, type StageModel } from "@/lib/views";
import { CARD_STYLES, CardDescription, CardHead, cardTone } from "./Card";
import { cn } from "./cn";
import { CollapsibleCard, PhaseCard, SectionDisclosure } from "./CollapsibleCard";
import { FilterSection } from "./filter/Filtered";
import { ItemList, ItemRow } from "./ItemRow";
import { JournalEditor } from "./JournalEditor";
import { LiveCount, StageBlock, StageCard } from "./StageCard";

/**
 * A card on Certifications, Courses & badges, Projects or Reading: a disclosure (M34, design spec
 * 29.3). The head holds facts only; the description and the Roadmap link come first in the body.
 */
export function SectionCard({ card, readOnly }: { card: CardModel & { roadmap?: CertRoadmapLink }; readOnly: boolean }) {
  return (
    <FilterSection section={card.key} className="grid">
      <SectionDisclosure member={card.key} title={card.title} sub={card.sub} subIsDate={card.subIsDate} chip={card.chip} done={card.done} total={card.rows.length}>
        {card.desc && <CardDescription note={card.note}>{card.desc}</CardDescription>}
        {/* A certification with a certification phase links to it (M23, design spec 23.9): same tab; the deep link opens the phase. */}
        {card.roadmap && <CardLink {...card.roadmap} />}
        <ItemList rows={card.rows} readOnly={readOnly} />
      </SectionDisclosure>
    </FilterSection>
  );
}

/** Career's milestones: the same head, always open (one list beside the notes editor; design spec 29.10). */
export function PlainSectionCard({ card, readOnly }: { card: CardModel; readOnly: boolean }) {
  const titleId = useId();
  return (
    <FilterSection section={card.key} className="grid">
      <section aria-labelledby={titleId} className={CARD_STYLES}>
        <CardHead className={cardTone()} titleId={titleId} title={card.title} sub={card.sub} done={card.done} total={card.rows.length} />
        <ItemList rows={card.rows} readOnly={readOnly} />
      </section>
    </FilterSection>
  );
}

/** A line in a card that is one same-tab link to where related rows are. */
function CardLink({ href, text, className }: { href: string; text: string; className?: string }) {
  return (
    <p className={cn("type-small px-4", className)}>
      <Link href={href} className="inline-flex min-h-11 items-center font-semibold text-accent underline underline-offset-2">
        {text}
      </Link>
    </p>
  );
}

/**
 * A Roadmap card (M22, design spec 22.2): a disclosure whose head (title, dates, chip, count and a
 * small progress bar) always shows; its rows show while open. A certification or badge phase (M23,
 * 23.5) adds its description and, for badges, the optional block, and its head follows its ticks
 * at once. The FilterSection wrapper stays, so a card with no match still hides whole.
 */
export function PhaseSectionCard({ card, readOnly, today }: { card: CardModel; readOnly: boolean; today: string }) {
  const stage = card.stage;
  return (
    <FilterSection section={card.key} className="grid">
      {stage ? (
        <StageCard
          member={card.key}
          title={card.title}
          sub={card.sub}
          completion={card.completion}
          kind={stage.kind}
          start={stage.start}
          end={stage.end}
          today={today}
          counted={card.rows.map((r) => ({ id: r.id, done: r.done }))}
          optional={stage.optional.map((r) => ({ id: r.id, done: r.done }))}
        >
          <StageDescription stage={stage} />
          <ItemList rows={card.rows} readOnly={readOnly} />
          {stage.optional.length > 0 && <OptionalBlock stage={stage} readOnly={readOnly} />}
        </StageCard>
      ) : (
        <PhaseCard member={card.key} title={card.title} sub={card.sub} subIsDate={card.subIsDate} completion={card.completion} chip={card.chip} done={card.done} total={card.rows.length}>
          {card.desc && <CardDescription>{card.desc}</CardDescription>}
          <ItemList rows={card.rows} readOnly={readOnly} />
          {/* An optional phase's exam (M29, design spec 26): a pointer, never a row to tick here. */}
          {card.exam && <CardLink {...card.exam} className="border-t border-line py-1" />}
        </PhaseCard>
      )}
    </FilterSection>
  );
}

/** The facts (a certification's), the note and where else the rows show (design spec 23.5). */
function StageDescription({ stage }: { stage: StageModel }) {
  return (
    <div className="grid gap-1 border-t border-line px-4 py-3">
      {stage.facts && <p className="type-num">{stage.facts}</p>}
      <p className="type-small max-w-[44em] text-muted">{stage.note}</p>
      <p className="type-small max-w-[44em] text-muted">{stage.same}</p>
    </div>
  );
}

/** A badge phase's optional badges, after the core ones: listed, never counted in the head. */
function OptionalBlock({ stage, readOnly }: { stage: StageModel; readOnly: boolean }) {
  const titleId = useId();
  const ids = stage.optional.map((r) => r.id);
  return (
    <StageBlock ids={ids} className="border-t border-line">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-3">
        <h3 id={titleId} className="type-body-strong min-w-0 flex-[1_1_200px]">
          {OPTIONAL_HEADING}
          <span className="sr-only"> in {stage.label}</span>
        </h3>
        <LiveCount ids={ids} className="self-start" />
      </div>
      <ul aria-labelledby={titleId}>
        {stage.optional.map((r) => (
          <ItemRow key={r.id} row={r} readOnly={readOnly} />
        ))}
      </ul>
    </StageBlock>
  );
}

export function ModuleCard({ card, readOnly }: { card: ModuleCardModel; readOnly: boolean }) {
  return (
    <CollapsibleCard
      moduleNumber={card.n}
      member={card.key}
      title={card.title}
      sub={card.sub}
      chip={card.chip}
      done={card.done}
      total={card.rows.length}
    >
      <ItemList rows={card.rows} readOnly={readOnly} />
    </CollapsibleCard>
  );
}

/** Weekly notes on Career (design spec 4, JournalEditor). */
export function JournalCard({ note, sub, readOnly }: { note: string; sub: string; readOnly: boolean }) {
  const titleId = useId();
  return (
    <FilterSection section="journal" className="grid">
      <section aria-labelledby={titleId} className={CARD_STYLES}>
        <CardHead className={cardTone()} title="Weekly notes" titleId={titleId} sub={sub} />
        <JournalEditor note={note} labelledBy={titleId} readOnly={readOnly} />
      </section>
    </FilterSection>
  );
}
