"use client";

// The In progress toggle and the star in a row's action cell, after the note button (design spec
// 12.3 and 12.4), and their failure lines under the title (12.5). State and saving live in the
// row (RowShell), because ticking done clears In progress in the same optimistic step.
import { useId } from "react";
import { cn } from "../cn";
import { StarIcon } from "../icons";
import { InlineButton } from "../save/SaveLines";
import { useRow } from "./RowShell";

/** The colour change on hover, as the note button's; never animated without motion-safe. */
const TRANSITION = "motion-safe:transition-[color,background-color,border-color] motion-safe:duration-150";

/**
 * "In progress" in both states: a hollow circle and an outline when off, a filled dot on
 * `accent-soft` when on (12.4). Not rendered on a done row; it comes back off when unticked.
 */
export function StartedToggle({ title }: { title: string }) {
  const row = useRow();
  if (row.done) return null;
  const on = row.inProgress;
  return (
    <button
      type="button"
      data-mark="started"
      aria-pressed={on}
      aria-label={`In progress: ${title}`}
      disabled={!row.canWrite}
      onClick={() => row.saveStarted(!on)}
      className={cn(
        // 32 px visible, 44 px to tap: 6 px above and below only, so it never overlaps its neighbours.
        "relative inline-flex h-8 items-center gap-1.5 rounded-md pr-3 pl-2.5 type-small font-medium whitespace-nowrap",
        "after:absolute after:inset-x-0 after:-inset-y-1.5 after:content-['']",
        TRANSITION,
        "enabled:cursor-pointer enabled:hover:border-accent enabled:hover:text-accent disabled:cursor-not-allowed disabled:opacity-50",
        on ? "border border-transparent bg-accent-soft text-accent" : "border border-line-strong text-muted",
      )}
    >
      {/* SVG, not a CSS background, so the dot survives forced-colours mode. */}
      <svg width={10} height={10} viewBox="0 0 10 10" aria-hidden="true" focusable="false" className="flex-none">
        <circle cx={5} cy={5} r={4} fill={on ? "currentColor" : "none"} stroke="currentColor" strokeWidth={1.75} />
      </svg>
      In progress
    </button>
  );
}

/**
 * The app's one icon-only control (12.3): an outline star (`muted`) or a filled one (`accent`),
 * 20 px in a 32 px box with a 44 by 44 px hit area, last in the cell and pushed to the right end
 * of its line.
 */
export function StarButton({ title }: { title: string }) {
  const row = useRow();
  const on = row.starred;
  return (
    <button
      type="button"
      data-mark="star"
      aria-pressed={on}
      aria-label={`Star: ${title}`}
      disabled={!row.canWrite}
      onClick={() => row.saveStar(!on)}
      className={cn(
        "relative ml-auto grid size-8 flex-none place-items-center rounded-md",
        "after:absolute after:-inset-1.5 after:content-['']",
        TRANSITION,
        "enabled:cursor-pointer enabled:hover:bg-hover disabled:cursor-not-allowed disabled:opacity-50",
        on ? "text-accent" : "text-muted enabled:hover:text-accent",
      )}
    >
      <StarIcon size={20} filled={on} />
    </button>
  );
}

/** One failure line with Try again, built like the tick's (TickBox.tsx, TickError). */
function MarkError({ message, onRetry, disabled }: { message: string; onRetry(): void; disabled: boolean }) {
  const messageId = useId();
  return (
    <p data-save-problem="" className="type-small mt-1 text-danger">
      <span id={messageId}>{message}</span>{" "}
      <InlineButton describedBy={messageId} onClick={onRetry} disabled={disabled}>
        Try again
      </InlineButton>
    </p>
  );
}

/** The In progress and star failure lines, in that order, after the tick's (12.5). */
export function MarkErrors() {
  const row = useRow();
  return (
    <>
      {row.startedFailed !== null && (
        <MarkError
          message={row.startedFailed ? "Couldn't mark this in progress." : "Couldn't clear In progress."}
          onRetry={row.retryStarted}
          disabled={!row.canWrite}
        />
      )}
      {row.starFailed !== null && <MarkError message="Couldn't save this star." onRetry={row.retryStar} disabled={!row.canWrite} />}
    </>
  );
}
