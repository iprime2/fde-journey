// Form pieces shared by the admin Content form (design spec 11.4) and the learner's Suggest form
// (11.14.2): the field looks and the radio rows. No hooks, so any component can use them.

export const INPUT_STYLES = "type-input h-11 w-full max-w-full rounded-md border bg-surface px-3 text-ink read-only:bg-sunk";
export const SELECT_STYLES = "type-input h-11 w-full max-w-full rounded-md border bg-surface px-3 text-ink";
export const TEXTAREA_STYLES = "type-input min-h-[120px] w-full max-w-full resize-y rounded-md border bg-surface px-3 py-2.5 text-ink read-only:bg-sunk";
/** Red for a field with a problem, otherwise the strong line. */
export const fieldBorder = (problem: unknown) => (problem ? "border-danger" : "border-line-strong");

/**
 * Radio rows (design spec 11.4): a fieldset and legend; each option a 44 px cell with a real radio
 * drawn as a 20 px circle, then its label and description. The whole label is clickable; arrow
 * keys move between options (native).
 */
export function RadioGroup({
  name,
  legend,
  options,
  value,
  error,
  errorId,
  firstRef,
  onChange,
}: {
  name: string;
  legend: string;
  options: { value: string; label: string; description: string }[];
  value: string;
  error?: string;
  errorId?: string;
  firstRef?: (el: HTMLInputElement | null) => void;
  onChange(value: string): void;
}) {
  return (
    <fieldset className="grid min-w-0 gap-1">
      <legend className="type-body-strong mb-1">{legend}</legend>
      {options.map((o, i) => {
        const optionId = `${name}-${o.value}`;
        return (
          <label key={o.value} htmlFor={optionId} className="grid cursor-pointer grid-cols-[44px_minmax(0,1fr)] items-start">
            <span className="grid size-11 place-items-center">
              <input
                ref={i === 0 ? firstRef : undefined}
                id={optionId}
                type="radio"
                name={name}
                value={o.value}
                checked={value === o.value}
                onChange={() => onChange(o.value)}
                aria-labelledby={`${optionId}-l`}
                aria-describedby={[`${optionId}-d`, error && errorId].filter(Boolean).join(" ")}
                className="radio"
              />
            </span>
            <span className="grid py-2.5">
              <span id={`${optionId}-l`} className="type-body-strong">
                {o.label}
              </span>
              <span id={`${optionId}-d`} className="type-small text-muted">
                {o.description}
              </span>
            </span>
          </label>
        );
      })}
      {error && (
        <p id={errorId} className="type-small text-danger">
          {error}
        </p>
      )}
    </fieldset>
  );
}
