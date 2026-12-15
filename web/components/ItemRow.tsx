// Every task, class, resource, paper, book and milestone (design spec 4, ItemRow).
// Server Component. The row element, the tick box, the note controls, In progress and the star
// (M9, design spec 12.3) are small client parts;
// the title's done style follows the tick box in CSS (.item-row in globals.css), so an optimistic
// tick restyles the title at once. The meta line starts with the item's id, a copy button (M17,
// design spec 19). A Lab-tagged task shows its own Lab row under its learning resources (M18,
// design spec 20): a nested row with its own tick, note, In progress and star.
import Link from "next/link";
import { suggestTaskHref } from "@/lib/suggest-view";
import { type RowModel, resourceTicks } from "@/lib/views";
import { cn } from "./cn";
import { PlusIcon } from "./icons";
import { NoteArea } from "./notes/NoteArea";
import { ResourceList } from "./ResourceList";
import { CopyId } from "./row/CopyId";
import { RowShell } from "./row/RowShell";
import { RowChips } from "./row/RowChips";
import { MarkErrors, StarButton, StartedToggle } from "./row/RowMarks";
import { TagIndex } from "./row/TagIndex";
import { CoreHint, TaskDescription, TickBox, TickError } from "./row/TickBox";
import { ExternalLink } from "./ui";

export function ItemRow({
  row,
  readOnly,
  inList = false,
}: {
  row: RowModel;
  readOnly: boolean;
  /** Inside a resource list box: no divider above the first row. */
  inList?: boolean;
}) {
  // The controls' names: a Lab row's "Hands-on lab for {task title}", or the title.
  const name = row.name ?? row.title;
  return (
    <RowShell
      id={row.id}
      done={row.done}
      starred={row.starred}
      inProgress={row.inProgress}
      readOnly={readOnly}
      resources={row.resources && resourceTicks(row.resources)}
      described={Boolean(row.description)}
      className={cn(
        "item-row grid grid-cols-[44px_minmax(0,1fr)] items-start border-t border-line py-1 pr-4 pl-1 md:grid-cols-[44px_minmax(0,1fr)_auto]",
        inList && "first:border-t-0 pr-3",
      )}
    >
      <TickBox title={name} />
      <div className="item-text min-w-0 py-2.5">
        {row.index && <span className="type-num mr-1.5 text-muted">{row.index}</span>}
        {row.tagIndex && <TagIndex tag={row.tagIndex.tag} index={row.tagIndex.index} />}
        {row.url ? (
          <ExternalLink href={row.url} className="item-title type-body-strong">
            {row.title}
          </ExternalLink>
        ) : (
          <span className="item-title type-body-strong [overflow-wrap:anywhere]">{row.title}</span>
        )}
        {/* The meta line starts with the item's id, a copy button (M17, design spec 19.2); a row with no meta gets the id alone. */}
        <span className="type-small block max-w-[34em] text-muted">
          <CopyId id={row.id} />
          {row.meta && (
            <>
              {/* 2 px more on the left, so the id's focus ring (2 px out, 2 px wide) never covers the dot. */}
              <span aria-hidden="true" className="ml-0.5">
                {" · "}
              </span>
              <span>{row.meta}</span>
            </>
          )}
        </span>
        {row.why && (
          <span className="type-small block max-w-[34em] text-muted">
            {row.whyLead && (
              <>
                <b className="font-semibold text-ink">{row.whyLead}</b>{" "}
              </>
            )}
            {row.why}
          </span>
        )}
        {((row.chips && row.chips.length > 0) || row.isNew) && <RowChips chips={row.chips} isNew={row.isNew} />}
        {row.description && <TaskDescription text={row.description} />}
        {row.resources && <CoreHint />}
        <TickError />
        <MarkErrors />
      </div>
      <NoteArea
        itemId={row.id}
        title={name}
        note={row.note}
        link={row.link}
        placeholder={row.notePlaceholder}
        readOnly={readOnly}
        marks={
          <>
            <StartedToggle title={name} />
            <StarButton title={name} />
          </>
        }
      />
      {row.resources && (
        <ResourceList taskId={row.id}>
          {row.resources.start && (
            <p className="type-small mt-1 mb-2 max-w-[34em] text-muted">
              <b className="font-semibold text-ink">Start here:</b> {row.resources.start}
            </p>
          )}
          <ul className="rounded-md border border-line bg-sunk">
            {row.resources.rows.map((r) => (
              <ItemRow key={r.id} row={r} readOnly={readOnly} inList />
            ))}
          </ul>
          {/* M6c (design spec 11.14.3): shows only while the list is open; not a row, so filters never hide it. */}
          {/* Named "…, {task title}" so the 57 links aren't 57 identical names; the visible words start the name. */}
          <Link
            href={suggestTaskHref(row.id)}
            prefetch={false}
            aria-label={`Suggest a resource for this task, ${row.title}`}
            className="type-small mt-1 inline-flex min-h-11 w-fit items-center gap-1.5 font-semibold text-accent underline underline-offset-2"
          >
            <PlusIcon size={16} />
            Suggest a resource for this task
          </Link>
        </ResourceList>
      )}
      {row.lab && (
        // Always shown (not inside the resource list's disclosure), in the same box style. Outside
        // the list, so its tick never reaches the resource count or bar, and the task's tick never
        // reaches it.
        <ul aria-label={`Lab for ${row.title}`} className="lab-box col-span-full mb-2 ml-3 rounded-md border border-line bg-sunk md:col-start-2 md:ml-0">
          <ItemRow row={row.lab} readOnly={readOnly} inList />
        </ul>
      )}
    </RowShell>
  );
}

/** The rows of a card. */
export function ItemList({ rows, readOnly }: { rows: RowModel[]; readOnly: boolean }) {
  return (
    <ul>
      {rows.map((r) => (
        <ItemRow key={r.id} row={r} readOnly={readOnly} />
      ))}
    </ul>
  );
}
