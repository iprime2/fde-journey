// Courses & badges (M14): the Claude FDE path card at the top of the page, and the provider card
// that holds the path's rows and puts them in path order while the path filter is on. Server
// Components.
import { useId } from "react";
import type { ClaudePath } from "@/content/courses";
import type { CardModel, PathPartOrder, PathProgress } from "@/lib/views";
import { CARD_STYLES, CardDescription, CardHead } from "../Card";
import { FilterSection } from "../filter/Filtered";
import { ItemRow } from "../ItemRow";
import { Count, ExternalLink, NameWithCode, ProgressBar } from "../ui";
import { PathFilterButton } from "./PathFilterButton";
import { PathOrderedList } from "./PathOrderedList";
import { PathViewStatus } from "./PathViewStatus";
import { TagSwitch } from "./TagSwitch";

/** The path's sub line: what it is, and that it isn't a certification. */
export const PATH_SUB =
  "Anthropic's learning path for Forward Deployed Engineers: 11 courses, about 9.5 h in all. A learning path, not a certification.";
/** Only what the content plan's cr31 and cr32 notes say (COURSES.md). */
export const PATH_DELIVER_NOTE = "Deliver covers qualifying use cases, pilots, baselines and adoption.";
export const PATH_PAGE_NOTE = "(on Anthropic's Partner Academy; registration is for Claude Partner Network members).";
/** The host card's sub line while it shows the path in order. */
export const PATH_ORDER_SUB = "Build first, then Deliver. Use Show all courses to see every course by provider.";

/**
 * Progress out of the path's courses, split into its parts, the notes that keep it honest, a link
 * to the official page and the button that shows the path in order.
 */
export function PathCard({ path, progress, notes }: { path: ClaudePath; progress: PathProgress; notes: readonly string[] }) {
  const titleId = useId();
  return (
    <section aria-labelledby={titleId} className={CARD_STYLES}>
      <CardHead title={path.name} titleId={titleId} sub={PATH_SUB} done={progress.done} total={progress.total} />
      <div className="grid gap-3 px-4 pb-4">
        <ul className="grid grid-cols-2 gap-x-6 gap-y-3">
          {progress.parts.map((part) => (
            <li key={part.key} className="grid gap-1.5">
              <span className="flex items-baseline justify-between gap-3">
                <span className="type-body-strong">{part.title}</span>
                <Count done={part.done} total={part.total} />
              </span>
              <ProgressBar percent={part.total > 0 ? (part.done / part.total) * 100 : 0} />
            </li>
          ))}
        </ul>
        <div className="type-small grid max-w-[34em] gap-1 text-muted">
          <p>{PATH_DELIVER_NOTE}</p>
          {notes.map((note) => (
            <p key={note}>{note}</p>
          ))}
          <p>
            <ExternalLink href={path.url}>Open the path page</ExternalLink> {PATH_PAGE_NOTE}
          </p>
        </div>
        <div>
          <PathFilterButton tag={path.tag} />
          <PathViewStatus tag={path.tag} />
        </div>
      </div>
    </section>
  );
}

/**
 * The provider card that holds the path's rows (Anthropic). With the path filter on, its head
 * becomes the path's and its rows go into path order (PathOrderedList); off, it is the plain
 * provider card (SectionCard). Hidden when the filter leaves none of its rows, like every card.
 */
export function PathHostCard({
  card,
  path,
  parts,
  pathDone,
  readOnly,
}: {
  card: CardModel;
  path: ClaudePath;
  parts: readonly PathPartOrder[];
  /** The path's courses ticked done. */
  pathDone: number;
  readOnly: boolean;
}) {
  const total = parts.reduce((n, p) => n + p.ids.length, 0);
  return (
    <FilterSection section={card.key} className="grid">
      <section className={CARD_STYLES}>
        <TagSwitch
          tag={path.tag}
          on={<CardHead title={`${path.name}, in order`} sub={PATH_ORDER_SUB} done={pathDone} total={total} />}
          off={<CardHead title={<NameWithCode name={card.title} />} sub={card.sub} subIsDate={card.subIsDate} chip={card.chip} done={card.done} total={card.rows.length} />}
        />
        {card.desc && <CardDescription>{card.desc}</CardDescription>}
        <PathOrderedList tag={path.tag} parts={parts} rows={card.rows.map((r) => ({ id: r.id, node: <ItemRow key={r.id} row={r} readOnly={readOnly} /> }))} />
      </section>
    </FilterSection>
  );
}
