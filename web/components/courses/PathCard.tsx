// Courses & badges (M14): the Claude FDE path card at the top of the page, and the provider card
// that holds the path's rows and puts them in path order while the path filter is on. Server
// Components.
import type { ClaudePath } from "@/content/courses";
import type { CardModel, PathPartOrder, PathProgress } from "@/lib/views";
import { CardDescription } from "../Card";
import { FilterSection } from "../filter/Filtered";
import { ItemRow } from "../ItemRow";
import { Count, ExternalLink, ProgressBar } from "../ui";
import { PathDisclosure, PathHostDisclosure } from "./PathDisclosure";
import { PathFilterButton } from "./PathFilterButton";
import { PathOrderedList } from "./PathOrderedList";
import { PathViewStatus } from "./PathViewStatus";
import { TagSwitch } from "./TagSwitch";

/** The path card's description: what it is, and that it isn't a certification. */
export const PATH_SUB =
  "Anthropic's learning path for Forward Deployed Engineers: 11 courses, about 9.5 h in all. A learning path, not a certification.";
/** Only what the content plan's cr31 and cr32 notes say (COURSES.md). */
export const PATH_DELIVER_NOTE = "Deliver covers qualifying use cases, pilots, baselines and adoption.";
export const PATH_PAGE_NOTE = "(on Anthropic's Partner Academy; registration is for Claude Partner Network members).";
/** The host card's description while it shows the path in order. */
export const PATH_ORDER_SUB = "Build first, then Deliver. Use Show all courses to see every course by provider.";

/**
 * Progress out of the path's courses, split into its parts, the notes that keep it honest, a link
 * to the official page and the button that shows the path in order.
 */
export function PathCard({ path, progress, notes }: { path: ClaudePath; progress: PathProgress; notes: readonly string[] }) {
  return (
    // The status is outside the body: the toolbar's filter switches the view while this card is closed.
    <PathDisclosure title={path.name} done={progress.done} total={progress.total} after={<PathViewStatus tag={path.tag} />}>
      <CardDescription>{PATH_SUB}</CardDescription>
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
        <div className="type-small grid max-w-[44em] gap-1 text-muted">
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
        </div>
      </div>
    </PathDisclosure>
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
      <PathHostDisclosure
        member={card.key}
        tag={path.tag}
        on={{ title: `${path.name}, in order`, done: pathDone, total }}
        off={{ title: card.title, sub: card.sub, subIsDate: card.subIsDate, chip: card.chip, done: card.done, total: card.rows.length }}
      >
        <TagSwitch tag={path.tag} on={<CardDescription>{PATH_ORDER_SUB}</CardDescription>} off={card.desc && <CardDescription>{card.desc}</CardDescription>} />
        <PathOrderedList tag={path.tag} parts={parts} rows={card.rows.map((r) => ({ id: r.id, node: <ItemRow key={r.id} row={r} readOnly={readOnly} /> }))} />
      </PathHostDisclosure>
    </FilterSection>
  );
}
