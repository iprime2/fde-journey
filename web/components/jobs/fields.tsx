// Pieces shared by the Jobs forms and selects (design spec 11.15.4 to 11.15.6): the stage options
// in their two groups, the stage select's looks (with the read-only look when it can't change), and
// the labelled field with its hint and error. No hooks, so any component can use them.
import { JOB_STAGE_LABELS, type JobStage } from "@/lib/jobs";
import { STAGE_GROUPS } from "@/lib/jobs-view";
import { cn } from "../cn";
import { INPUT_STYLES, SELECT_STYLES, fieldBorder } from "../form/fields";

/** `<optgroup label="Open">` Interested … Offer, `<optgroup label="Closed">` Accepted … No reply. */
export function StageOptions() {
  return STAGE_GROUPS.map((g) => (
    <optgroup key={g.label} label={g.label}>
      {g.stages.map((s) => (
        <option key={s} value={s}>
          {JOB_STAGE_LABELS[s]}
        </option>
      ))}
    </optgroup>
  ));
}

/**
 * A stage select. Disabled (offline, signed out) it keeps full-contrast text in the read-only look
 * (`sunk`, `ink`, the strong line), an exception to the shared 0.5 fade: the stage must stay readable.
 */
export const STAGE_SELECT_STYLES = cn(
  SELECT_STYLES,
  "border-line-strong disabled:cursor-not-allowed disabled:bg-sunk disabled:text-ink disabled:opacity-100",
);

export const isStage = (value: string): value is JobStage => Object.hasOwn(JOB_STAGE_LABELS, value);

/** Date fields are 12 rem wide at most, at every width (11.15.6). */
const DATE_STYLES = INPUT_STYLES.replace("max-w-full", "max-w-[12rem]");

const describe = (...ids: (string | false | null | undefined)[]) => ids.filter(Boolean).join(" ") || undefined;

/**
 * A labelled text, link or date field (the shared look of 11.4): label `body-strong` with
 * "(optional)" in `font-normal text-muted`, then the hint, the field and its error. `readOnly`
 * (signed out) keeps the text readable and copyable.
 */
export function JobField({
  id,
  label,
  optional = false,
  hint,
  value,
  error,
  readOnly = false,
  inputRef,
  type = "text",
  autoComplete = "off",
  placeholder,
  className,
  onChange,
  onBlur,
}: {
  id: string;
  label: string;
  optional?: boolean;
  hint?: string;
  value: string;
  error?: string;
  readOnly?: boolean;
  inputRef?: (el: HTMLInputElement | null) => void;
  type?: "text" | "url" | "date";
  autoComplete?: string;
  placeholder?: string;
  className?: string;
  onChange(value: string): void;
  onBlur?(): void;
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
        placeholder={placeholder}
        readOnly={readOnly}
        onChange={(e) => onChange(e.target.value)}
        onBlur={onBlur}
        autoComplete={autoComplete}
        {...(type === "url" ? { inputMode: "url" as const, spellCheck: false } : {})}
        aria-invalid={error ? true : undefined}
        aria-describedby={describe(hint && hintId, error && errorId)}
        className={cn(type === "date" ? DATE_STYLES : INPUT_STYLES, fieldBorder(error))}
      />
      {error && (
        <p id={errorId} className="type-small text-danger [overflow-wrap:anywhere]">
          {error}
        </p>
      )}
    </div>
  );
}
