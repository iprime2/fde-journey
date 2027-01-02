// Card and its head (design spec 4, Card). No client code, so both Server and Client Components
// can render it.
import type { ChipState } from "@/lib/status";
import { cn } from "./cn";
import { Count, StatusChip } from "./ui";

export const CARD_STYLES = "min-w-0 rounded-lg border border-line bg-surface";

/**
 * The coloured head of a card that lists rows (M34, design spec 29.2; `.card-tone` in globals.css).
 * `alone`: nothing shows below it (a closed card, or a day with nothing planned), so all four
 * corners are round. The radius is the card's 12 px less its 1 px border.
 */
export const cardTone = (alone = false) => cn("card-tone", alone ? "rounded-[11px]" : "rounded-t-[11px]");

/** A head that opens and closes its card: the whole head is the target (`.card-head` in globals.css). */
export const DISCLOSURE_HEAD = "card-head group/head min-h-14";

/**
 * The disclosure button inside a DISCLOSURE_HEAD's heading: the caret and the title. Pointing at
 * the head underlines the title and turns the caret `ink` (design spec 29.2).
 */
export function DisclosureButton({
  open,
  controls,
  describedBy,
  onClick,
  className,
  children,
}: {
  open: boolean;
  controls: string;
  describedBy?: string;
  onClick(): void;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <button type="button" aria-expanded={open} aria-controls={controls} aria-describedby={describedBy} onClick={onClick} className={cn("flex gap-2 text-left", className)}>
      <Caret open={open} className="self-start text-muted group-hover/head:text-ink" />
      <span className="underline-offset-2 group-hover/head:underline">{children}</span>
    </button>
  );
}

/**
 * Wrapping row: [h2 and sub line] [chip and count]. The chip and count stay together, so at
 * 390 px they move to the next line as one group.
 */
export function CardHead({
  title,
  titleId,
  sub,
  subIsDate,
  completion,
  chip,
  done,
  total,
  countWord,
  className,
  titleRef,
  subId,
  metaId,
  trailing,
  foot,
}: {
  /** The heading's content: text, or a disclosure button for a collapsible card. */
  title: React.ReactNode;
  titleId?: string;
  sub?: string;
  subIsDate?: boolean;
  /**
   * A finished Roadmap card's second line (M28, design spec 25), inside the sub line's element, so
   * whatever is described by `subId` is described by it too.
   */
  completion?: string;
  chip?: ChipState;
  done?: number;
  total?: number;
  /** The Count's hidden word: "3 of 7 done" by default, "1 of 7 passed" with "passed". */
  countWord?: string;
  className?: string;
  /**
   * Makes the h2 a focus target (`tabindex="-1"`, hugging its text), for a card that is arrived at
   * by its anchor (the Settings Sections card, design spec 14.4).
   */
  titleRef?: React.Ref<HTMLHeadingElement>;
  /** Ids for the sub line and the chip-and-count group, so a disclosure button can be described by them (M22). */
  subId?: string;
  metaId?: string;
  /** After the Count, inside the same nowrap group: a Roadmap phase's small progress bar (M22, design spec 22.2). */
  trailing?: React.ReactNode;
  /** Under the title and sub line (a closed card's "Something here isn't saved", M34). */
  foot?: React.ReactNode;
}) {
  const hasCount = done !== undefined && total !== undefined;
  const focusable = titleRef !== undefined;
  return (
    <div className={cn("flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3.5", className)}>
      {/* With only a title and a Count, a smaller basis keeps both on one line at 390 px (design spec 29.3). */}
      <div className={cn("min-w-0", sub || chip ? "flex-[1_1_220px]" : "flex-[1_1_160px]")}>
        <h2 ref={titleRef} id={titleId} tabIndex={focusable ? -1 : undefined} className={cn("type-title [overflow-wrap:anywhere]", focusable && "w-fit")}>
          {title}
        </h2>
        {sub && (
          <p id={subId} className={cn("max-w-[48em] text-pretty text-muted", subIsDate ? "type-num" : "type-small")}>
            {sub}
            {completion && (
              <>
                {/* Read as two sentences, not one run of dates. */}
                <span className="sr-only">. </span>
                <span className="block">{completion}</span>
              </>
            )}
          </p>
        )}
        {foot}
      </div>
      {(chip || hasCount) && (
        // Level with the title: at the top beside a title with a sub line, else centred on the head.
        <div id={metaId} className={cn("flex items-center gap-3 whitespace-nowrap", sub && "self-start")}>
          {chip && <StatusChip chip={chip} />}
          {hasCount && <Count done={done} total={total} word={countWord} />}
          {trailing}
        </div>
      )}
    </div>
  );
}

/** The first thing in a card's body, under the head's line (design spec 29.3). */
export function CardDescription({ children, note }: { children: React.ReactNode; note?: string }) {
  return (
    <div className="grid gap-1 border-t border-line px-4 py-3">
      <p className="type-small max-w-[44em] text-muted">{children}</p>
      {note && <p className="type-small max-w-[44em] text-muted">{note}</p>}
    </div>
  );
}

/** The "›" before a collapsible title; turns to point down when open. */
export function Caret({ open, className }: { open: boolean; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn("inline-block font-mono motion-safe:transition-transform motion-safe:duration-200", open && "rotate-90", className)}
    >
      ›
    </span>
  );
}
