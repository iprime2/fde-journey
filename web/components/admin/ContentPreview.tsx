// The add and edit page's "Preview" card (design spec 11.4): the row as learners will see it, from
// the same meta builders as the real rows (paperMeta, bookMeta, resourceMeta), so the two can't
// drift. Static: a drawn tick box, no note button, the title as text, nothing focusable, and
// aria-hidden, because everything in it is already in the labelled fields. Empty fields show
// their names ("Title", "By") in muted, so the shape is visible from the start.
import type { Resource } from "@/content/types";
import { type ContentFormValues, oneLine, previewSub } from "@/lib/content-view";
import { formatDayMonth } from "@/lib/dates";
import { CORE_CHIP, bookMeta, paperMeta, resourceMeta } from "@/lib/views";
import { CARD_STYLES, CardHead } from "../Card";
import { cn } from "../cn";
import { NEW_CHIP } from "../row/RowChips";
import { StatusChip } from "../ui";

/** A day with no paper week chosen yet: never "this week". */
const NO_WEEK = "1970-01-05";

export function ContentPreview({
  values,
  taskTitle,
  resourceIndex,
  todayIso,
}: {
  values: ContentFormValues;
  taskTitle: string | null;
  /** The resource's number in its task's list, once the task is known. */
  resourceIndex: number | null;
  todayIso: string;
}) {
  const kind = values.kind;
  const title = oneLine(values.title);
  const by = oneLine(values.by) || "By";
  const why = oneLine(values.why);

  let index: string | null = null;
  let meta = "";
  if (kind === "paper") {
    index = values.week ? `Week of ${formatDayMonth(values.week)}` : "Week of …";
    meta = paperMeta({ by, core: values.core, week: values.week || NO_WEEK }, todayIso);
  } else if (kind === "book") {
    meta = bookMeta({ by, core: values.core });
  } else if (kind === "resource") {
    index = resourceIndex ? `${resourceIndex}.` : null;
    const shape = {
      by,
      type: (values.resourceType || "Type") as Resource["type"],
      length: oneLine(values.length) || "Length",
      level: (values.level || "level") as Resource["level"],
    } as Resource;
    meta = resourceMeta(shape);
  }
  const chips = [NEW_CHIP, ...(kind === "resource" && values.core ? [CORE_CHIP] : [])];

  const row = (
    <div className={cn("grid grid-cols-[44px_minmax(0,1fr)] items-start py-1 pr-3 pl-1")}>
      <span className="grid size-11 place-items-center">
        <span className="size-5 rounded-[5px] border-2 border-line-strong" />
      </span>
      <div className="min-w-0 py-2.5">
        {index && <span className="type-num mr-1.5 text-muted">{index}</span>}
        {title ? (
          <span className="type-body-strong text-accent underline underline-offset-2 [overflow-wrap:anywhere]">
            {title}
            <span> ↗</span>
          </span>
        ) : (
          <span className="type-body-strong text-muted">Title</span>
        )}
        <span className="type-small block max-w-[34em] text-muted [overflow-wrap:anywhere]">{meta}</span>
        <span className="type-small block max-w-[34em] text-muted [overflow-wrap:anywhere]">{why || "Why it's worth it"}</span>
        <span className="mt-1 flex flex-wrap gap-2">
          {chips.map((chip) => (
            <StatusChip key={chip.label} chip={chip} />
          ))}
        </span>
      </div>
    </div>
  );

  return (
    <section aria-hidden="true" className={CARD_STYLES}>
      <CardHead title="Preview" sub={kind ? previewSub(kind, taskTitle, resourceIndex) : undefined} />
      <div className="px-4 pb-4">
        {kind === "" ? (
          <p className="type-small text-muted">Choose a kind to see a preview.</p>
        ) : kind === "resource" ? (
          <div className="rounded-md border border-line bg-sunk">{row}</div>
        ) : (
          <div className="rounded-md border border-line">{row}</div>
        )}
      </div>
    </section>
  );
}
