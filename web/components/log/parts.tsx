// Pieces shared by the learning log's pages (M10, design spec 13): the stage and "Claude" chips with
// their hidden prefixes, the due line in its tone, the labelled field with hint and error, and the
// dashed empty box. No hooks, so Server and Client Components can both use them.
import { LOG_COPY, stageChip, topicDueLine } from "@/lib/log-view";
import type { LogTopicRow } from "@/lib/log";
import { cn } from "../cn";
import { INPUT_STYLES, fieldBorder } from "../form/fields";
import { CheckIcon } from "../icons";
import { StatusChip } from "../ui";

/** "3-day" (`neutral`, read "Stage: 3-day") or "Learned" (`ok`), then "Claude" (read "Added by Claude") when Claude added it. */
export function TopicChips({ topic, className }: { topic: Pick<LogTopicRow, "stage" | "nextRevision" | "source">; className?: string }) {
  const learned = topic.nextRevision === null;
  return (
    <span className={cn("flex flex-wrap gap-2", className)}>
      <span>
        {!learned && <span className="sr-only">{LOG_COPY.stagePrefix}</span>}
        <StatusChip chip={{ variant: learned ? "ok" : "neutral", label: stageChip(topic) }} />
      </span>
      {topic.source === "claude" && <ClaudeChip />}
    </span>
  );
}

export function ClaudeChip() {
  return (
    <span>
      <span className="sr-only">{LOG_COPY.addedByPrefix}</span>
      <StatusChip chip={{ variant: "neutral", label: LOG_COPY.claudeChip }} />
    </span>
  );
}

const DUE_TONES = { danger: "font-medium text-danger", strong: "font-medium text-ink", muted: "text-muted" } as const;

/** "Overdue by 2 days" (danger), "Due today" (ink), "Due Sat 12 Dec" (muted), "Learned on 4 Dec" (muted). */
export function DueText({ topic, today, className }: { topic: Pick<LogTopicRow, "nextRevision" | "learnedOn">; today: string; className?: string }) {
  const due = topicDueLine(topic, today);
  return <p className={cn(DUE_TONES[due.tone], className)}>{due.text}</p>;
}

/** Date fields are 12 rem wide at most, at every width (13.14). */
export const DATE_STYLES = INPUT_STYLES.replace("max-w-full", "max-w-[12rem]");

export const describe = (...ids: (string | false | null | undefined)[]) => ids.filter(Boolean).join(" ") || undefined;

/**
 * A labelled text or date field (the shared look of 11.4): label `body-strong` with "(optional)"
 * in `font-normal text-muted`, then the hint, the field and its error. `readOnly` (signed out)
 * keeps the text readable and copyable. `after` goes under the error (the "Open it" link).
 */
export function LogField({
  id,
  label,
  optional = false,
  hint,
  value,
  error,
  errorExtra,
  readOnly = false,
  inputRef,
  type = "text",
  min,
  max,
  className,
  onChange,
  onBlur,
  onKeyDown,
}: {
  id: string;
  label: string;
  optional?: boolean;
  hint?: string;
  value: string;
  error?: string;
  /** Follows the error's text on its line (the duplicate name's "Open it"). */
  errorExtra?: React.ReactNode;
  readOnly?: boolean;
  inputRef?: (el: HTMLInputElement | null) => void;
  type?: "text" | "date";
  min?: string;
  max?: string;
  className?: string;
  onChange(value: string): void;
  onBlur?(): void;
  onKeyDown?(e: React.KeyboardEvent<HTMLInputElement>): void;
}) {
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  return (
    <div className={cn("grid min-w-0 content-start gap-1.5", className)}>
      <label htmlFor={id} className="type-body-strong w-fit">
        {label}
        {optional && <span className="font-normal text-muted"> (optional)</span>}
      </label>
      {hint && (
        <p id={hintId} className="type-small text-muted">
          {hint}
        </p>
      )}
      <input
        ref={inputRef}
        id={id}
        type={type}
        value={value}
        min={min}
        max={max}
        readOnly={readOnly}
        onChange={(e) => onChange(e.target.value)}
        onBlur={onBlur}
        onKeyDown={onKeyDown}
        autoComplete="off"
        aria-invalid={error ? true : undefined}
        aria-describedby={describe(hint && hintId, error && errorId)}
        className={cn(type === "date" ? DATE_STYLES : INPUT_STYLES, fieldBorder(error))}
      />
      {error && (
        <p className="type-small text-danger [overflow-wrap:anywhere]">
          <span id={errorId}>{error}</span>
          {errorExtra && <> {errorExtra}</>}
        </p>
      )}
    </div>
  );
}

/** The dashed empty state (design spec 4, EmptyState). */
export function EmptyBox({ children, action }: { children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="type-small grid justify-items-center gap-3 rounded-lg border border-dashed border-line bg-surface p-7 text-center text-muted">
      <p className="max-w-[34em]">{children}</p>
      {action}
    </div>
  );
}

/** The underlined link the spec gives a 44 px target ("Open it", "Add details", "Go to Learning log"). */
export const TEXT_LINK = "inline-flex min-h-11 items-center font-semibold text-accent underline underline-offset-2";

/**
 * A native checkbox in the 44 px tick cell (the Admins tab's look): the whole label row is the
 * target. `hint` goes under the label, in the box's description.
 */
export function TickCheckbox({
  id,
  label,
  hint,
  checked,
  disabled = false,
  describedBy,
  inputRef,
  onChange,
}: {
  id: string;
  label: string;
  hint?: string;
  checked: boolean;
  disabled?: boolean;
  /** More ids for the box's description (an error under it). */
  describedBy?: string;
  inputRef?: (el: HTMLInputElement | null) => void;
  onChange(checked: boolean): void;
}) {
  return (
    <label htmlFor={id} className={cn("grid w-fit max-w-full grid-cols-[44px_minmax(0,1fr)] items-start", !disabled && "cursor-pointer")}>
      <span className="relative grid size-11 place-items-center">
        <input
          ref={inputRef}
          id={id}
          type="checkbox"
          className="tick peer"
          checked={checked}
          disabled={disabled}
          onChange={(e) => onChange(e.target.checked)}
          aria-describedby={describe(hint && `${id}-hint`, describedBy)}
        />
        <CheckIcon size={14} className="pointer-events-none absolute hidden text-accent-ink peer-checked:block" />
      </span>
      <span className="grid py-2.5">
        <span className="type-body-strong">{label}</span>
        {hint && (
          <span id={`${id}-hint`} className="type-small max-w-[34em] text-muted">
            {hint}
          </span>
        )}
      </span>
    </label>
  );
}

/**
 * `text` with the first occurrence of each of `names` wrapped in <bdi> (user text inside a sentence,
 * design spec 13.15), in order: "Recorded Good for <bdi>Reranking</bdi>. …".
 */
export function WithNames({ text, names }: { text: string; names: readonly string[] }) {
  const parts: React.ReactNode[] = [];
  let rest = text;
  names.forEach((name, i) => {
    const at = name ? rest.indexOf(name) : -1;
    if (at < 0) return;
    parts.push(rest.slice(0, at), <bdi key={i}>{name}</bdi>);
    rest = rest.slice(at + name.length);
  });
  parts.push(rest);
  return <>{parts}</>;
}
