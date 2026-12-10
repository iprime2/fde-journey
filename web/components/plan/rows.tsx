// The weekly plan's rows (design spec 15.5 and 15.6), shared by /plan and Home's card. No hooks, so
// Server and Client Components can both render them; the tick parts are client components.
//
// - AutoRow: what the app fills in (a Scaler class, a revision due, a job next step). No tick box:
//   the section's icon sits in the tick column and a kicker says what it is.
// - EntryRow: a planned item or task, with its tick (PlanRowShell), its title (a link to the item's
//   row, or the task's text), the place line, the "Claude" chip, the note, and an `edit` slot.
//   Moved entries and items that aren't available have no tick, and say why in words.
import Link from "next/link";
import type { PlanAutoRow, PlanEntryView } from "@/lib/plan";
import { PLAN_COPY, entryPlace, entryTitle, movedWeekText, unavailableLine } from "@/lib/plan-view";
import type { ResourceTick } from "@/lib/views";
import { cn } from "../cn";
import { ClipboardListIcon, GraduationCapIcon, NotebookPenIcon } from "../icons";
import { CoreHint, TickBox, TickError } from "../row/TickBox";
import { StatusChip } from "../ui";
import { PlanRowShell } from "./PlanRowShell";

const AUTO_ICONS = {
  class: GraduationCapIcon,
  revision: NotebookPenIcon,
  job: ClipboardListIcon,
} as const;
const TONES = {
  muted: "text-muted",
  strong: "font-medium text-ink",
  danger: "font-medium text-danger",
} as const;

/** The ItemRow grid and padding, so every row's text lines up. */
export const ROW_GRID = "grid grid-cols-[44px_minmax(0,1fr)] items-start border-t border-line py-1 pr-4 pl-1";

export function AutoRow({ row }: { row: PlanAutoRow }) {
  const Icon = AUTO_ICONS[row.kind];
  return (
    <li className={ROW_GRID}>
      <span className="grid size-11 place-items-center text-muted">
        <Icon size={20} />
      </span>
      <div className="min-w-0 py-2.5">
        <span className="type-label block text-muted">{row.kicker}</span>
        {row.href ? (
          <Link href={row.href} className="type-body-strong text-accent underline underline-offset-2 [overflow-wrap:anywhere]">
            {row.text}
          </Link>
        ) : (
          <span className="type-body-strong block [overflow-wrap:anywhere]">{row.text}</span>
        )}
        {row.extra && <span className="type-small block text-muted [overflow-wrap:anywhere]">{row.extra}</span>}
        {row.detail && <span className={cn("type-small block [overflow-wrap:anywhere]", TONES[row.tone ?? "muted"])}>{row.detail}</span>}
      </div>
    </li>
  );
}

/** The "Claude" chip, read "Added by Claude" (design spec 15.6, as the learning log's). */
function ClaudeChip() {
  return (
    <span>
      <span className="sr-only">{PLAN_COPY.addedByPrefix}</span>
      <StatusChip chip={{ variant: "neutral", label: PLAN_COPY.claudeChip }} />
    </span>
  );
}

export function EntryRow({
  entry,
  readOnly,
  currentWeek,
  resources,
  domId,
  edit,
  className,
}: {
  entry: PlanEntryView;
  readOnly: boolean;
  /** For the "Moved to the week of …" link. */
  currentWeek: string;
  resources?: ResourceTick[];
  domId: string;
  /** The Edit button (/plan only), placed in column 3 from md and under the text below it. */
  edit?: React.ReactNode;
  className?: string;
}) {
  const title = entryTitle(entry);
  const moved = entry.movedToWeek !== null;
  const unavailable = unavailableLine(entry);
  const linked = entry.kind === "item" && entry.item !== null && entry.available === "yes";
  const greyed = moved || entry.available !== "yes";
  return (
    <PlanRowShell
      entry={entry}
      readOnly={readOnly}
      resources={resources}
      domId={domId}
      className={cn("item-row", ROW_GRID, "md:grid-cols-[44px_minmax(0,1fr)_auto]", className)}
    >
      {entry.canTick ? <TickBox title={title} /> : <span aria-hidden="true" className="size-11" />}
      <div className="item-text min-w-0 py-2.5">
        {linked && entry.item ? (
          <Link
            href={entry.item.href}
            className={cn("item-title type-body-strong underline underline-offset-2 [overflow-wrap:anywhere]", greyed ? "text-muted" : "text-accent")}
          >
            {title}
          </Link>
        ) : (
          <span
            dir={entry.kind === "task" ? "auto" : undefined}
            className={cn("item-title type-body-strong [overflow-wrap:anywhere]", greyed ? "text-muted" : "text-ink")}
          >
            {entry.title === null && entry.itemId ? (
              <>
                An item that isn&apos;t available now (<span dir="ltr">{entry.itemId}</span>)
              </>
            ) : (
              title
            )}
          </span>
        )}
        <span className="type-small block max-w-[34em] text-muted">{unavailable ?? entryPlace(entry)}</span>
        {moved && entry.movedToWeek && (
          <span className="type-small block text-muted">
            Moved to{" "}
            <Link
              href={entry.movedToWeek === currentWeek ? "/plan" : `/plan?week=${entry.movedToWeek}`}
              aria-label={`Moved to ${movedWeekText(entry.movedToWeek)}`}
              className="text-accent underline underline-offset-2"
            >
              {movedWeekText(entry.movedToWeek)}
            </Link>
          </span>
        )}
        {entry.source === "claude" && (
          <span className="mt-1 flex flex-wrap gap-2">
            <ClaudeChip />
          </span>
        )}
        {entry.note && (
          <span dir="auto" className="type-small mt-1 block max-w-[34em] text-ink [overflow-wrap:anywhere]">
            {entry.note}
          </span>
        )}
        <CoreHint />
        <TickError />
      </div>
      {edit}
    </PlanRowShell>
  );
}
