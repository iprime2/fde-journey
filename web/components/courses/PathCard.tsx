// Courses & badges (M14): the Claude FDE path card at the top of the page, and the path view that
// replaces the provider cards while the path filter is on. Server Components.
import { useId } from "react";
import type { ClaudePath } from "@/content/courses";
import type { PathPartModel, PathProgress } from "@/lib/views";
import { CARD_STYLES, CardHead } from "../Card";
import { FilterItems } from "../filter/Filtered";
import { ItemList } from "../ItemRow";
import { Count, ExternalLink, ProgressBar } from "../ui";
import { PathFilterButton } from "./PathFilterButton";

/** The path's sub line: what it is, and that it isn't a certification. */
export const PATH_SUB =
  "Anthropic's learning path for Forward Deployed Engineers: 11 free, self-paced courses, about 9.5 h in all. A learning path, not a certification.";
export const PATH_DELIVER_NOTE = "Deliver is the FDE-specific part: scoping a pilot, a baseline, a success metric and adoption.";
export const PATH_PAGE_NOTE = "On Anthropic's Partner Academy, where registration is for Claude Partner Network members.";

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
        </div>
      </div>
    </section>
  );
}

/** The path's courses in path order, under "Build" and "Deliver" (shown while the path filter is on). */
export function PathList({ path, parts, readOnly }: { path: ClaudePath; parts: PathPartModel[]; readOnly: boolean }) {
  const titleId = useId();
  const rows = parts.flatMap((p) => p.rows);
  return (
    <FilterItems ids={rows.map((r) => r.id)} className="grid">
      <section aria-labelledby={titleId} className={CARD_STYLES}>
        <CardHead
          title={`${path.name}, in order`}
          titleId={titleId}
          sub="Build first, then Deliver. Ticks, notes and stars are the same as in the provider cards."
          done={rows.filter((r) => r.done).length}
          total={rows.length}
        />
        {parts.map((part) => (
          <FilterItems key={part.key} ids={part.rows.map((r) => r.id)}>
            <h3 className="type-label px-4 pt-1 pb-2 text-muted">
              {part.title} · {part.range.toLowerCase()}
            </h3>
            <ItemList rows={part.rows} readOnly={readOnly} />
          </FilterItems>
        ))}
      </section>
    </FilterItems>
  );
}
