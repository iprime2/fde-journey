"use client";

// The "New suggestion" card on /suggest (design spec 11.14.2). Fields are checked here first with
// the server's rules and words (lib/suggest-view.ts), so the server's answer is a fallback: format
// and length rules on blur when a field isn't empty, "required" only on Send. Duplicates and the
// limit come back from the server. Results go in the card's own status line (role="status", in the
// DOM from the first render) and error line (role="alert"), not the page banners, which are a
// screen above the button at 390 px.
//
// The parent keys this card by the address's `?task=`, so a second task's link starts a fresh form.
import { useEffect, useId, useRef, useState } from "react";
import { suggestContent } from "@/app/actions/suggestions";
import type { SuggestTaskGroup } from "@/lib/content-tasks";
import { CONTENT_LIMITS, type ContentKind } from "@/lib/content-types";
import { characterCount, oneLine, withRemoved } from "@/lib/content-view";
import {
  SUGGEST_COPY,
  SUGGEST_KIND_OPTIONS,
  type SuggestProblems,
  type SuggestValues,
  emptySuggestValues,
  firstSuggestProblem,
  isSuggestField,
  sendProblemsLine,
  suggestByHint,
  suggestFieldProblem,
  suggestInput,
  suggestProblems,
} from "@/lib/suggest-view";
import { type MySuggestion, type SuggestionField, SUGGESTION_LIMIT_MESSAGE } from "@/lib/suggestions";
import { CARD_STYLES } from "../Card";
import { cn } from "../cn";
import { INPUT_STYLES, RadioGroup, SELECT_STYLES, TEXTAREA_STYLES, fieldBorder } from "../form/fields";
import { callAction } from "../notices";
import { sameFields, useHoldRefresh } from "../refreshHold";
import { useCanWrite, useSaveStatus } from "../save/SaveStatusProvider";
import { Spinner, buttonStyles } from "../ui";

export function SuggestForm({
  task,
  groups,
  atLimit,
  onSent,
}: {
  /** The task the address preselected (`?task=`, already checked on the server), or null. */
  task: string | null;
  groups: SuggestTaskGroup[];
  /** The person already has 5 waiting: the limit line shows first in the form. */
  atLimit: boolean;
  onSent(suggestion: MySuggestion): void;
}) {
  const baseId = useId();
  const id = (f: string) => `${baseId}-${f}`;
  const save = useSaveStatus();
  const canWrite = useCanWrite(false);

  const [values, setValues] = useState<SuggestValues>(() => emptySuggestValues(task));
  // Typed and not sent yet: no quiet refresh (M13), which could fail into a full page load.
  useHoldRefresh(!sameFields(values, emptySuggestValues(task)));
  const [errors, setErrors] = useState<SuggestProblems>({});
  // The form error line: after a failed Send, the problem count, or the server's limit or failure.
  // `n` changes on every Send, so the same words are announced again.
  // "fields": "Fix the 2 problems above, then send again.", counted live (it goes once they're fixed).
  const [formError, setFormError] = useState<{ text: string; n: number; limit?: boolean } | { fields: true; n: number } | null>(null);
  // A refused sixth suggestion's error goes once one is withdrawn: it would contradict the list.
  const [wasAtLimit, setWasAtLimit] = useState(atLimit);
  if (atLimit !== wasAtLimit) {
    setWasAtLimit(atLimit);
    if (!atLimit && formError && "limit" in formError && formError.limit) setFormError(null);
  }
  const [status, setStatus] = useState("");
  const [pending, setPending] = useState(false);

  const fieldRefs = useRef<Partial<Record<SuggestionField, HTMLElement | null>>>({});
  const sendButton = useRef<HTMLButtonElement>(null);
  // Focus asked for after Send: a field with a problem, or back to Send if it fell to the page
  // (the button is disabled while sending). Moved after the next commit, once the field exists.
  const focusNext = useRef<SuggestionField | "send" | null>(null);
  useEffect(() => {
    const target = focusNext.current;
    if (!target) return;
    focusNext.current = null;
    if (target === "send") {
      const active = document.activeElement;
      if (!active || active === document.body) sendButton.current?.focus();
      return;
    }
    fieldRefs.current[target]?.focus();
  });

  const ref = (field: SuggestionField) => (el: HTMLElement | null) => {
    fieldRefs.current[field] = el;
  };

  function set<K extends keyof SuggestValues>(field: K, value: SuggestValues[K]) {
    const next = { ...values, [field]: value };
    setValues(next);
    // Fields with a problem are checked again as anything changes, so a message goes once it's fixed
    // (choosing Paper also clears "Choose the roadmap task…").
    if (Object.keys(errors).length > 0) {
      setErrors((e) => {
        const out: SuggestProblems = {};
        for (const f of Object.keys(e) as SuggestionField[]) {
          const problem = f === field || f === "taskId" ? suggestFieldProblem(f, next, { required: true }) : e[f];
          if (problem) out[f] = problem;
        }
        return out;
      });
    }
  }

  /** Format and length rules on blur, when the field isn't empty. Fixes are picked up as the field changes. */
  function blurCheck(field: SuggestionField) {
    const problem = suggestFieldProblem(field, values, { required: false });
    if (problem) setErrors((e) => ({ ...e, [field]: problem }));
  }

  function showFieldProblems(problems: SuggestProblems, n: number) {
    setErrors(problems);
    setFormError({ fields: true, n });
    focusNext.current = firstSuggestProblem(problems);
  }

  async function send() {
    if (pending || !canWrite) return;
    const n = (formError?.n ?? 0) + 1;
    setStatus("");
    setFormError(null);
    const problems = suggestProblems(values);
    if (firstSuggestProblem(problems)) {
      showFieldProblems(problems, n);
      return;
    }
    setErrors({});
    setPending(true);
    const result = await callAction(() => suggestContent(suggestInput(values)));
    setPending(false);
    if (result.ok) {
      setValues(emptySuggestValues(task));
      setStatus(withRemoved(SUGGEST_COPY.sent, result.value.removedParams));
      onSent(result.value.suggestion);
      focusNext.current = "send";
      return;
    }
    const error = result.error;
    if (error.code === "signed-out") {
      save.markSignedOut();
      return;
    }
    if (error.code === "duplicate") return showFieldProblems({ url: error.message }, n);
    if (error.code === "invalid" && isSuggestField(error.field)) return showFieldProblems({ [error.field]: error.message }, n);
    // The limit's words come from the server (the spec's); anything else is the card's own failure line.
    // Only the waiting limit clears itself once a Withdraw takes the person under 5; the daily one stays.
    setFormError(error.code === "limit" ? { text: error.message, n, limit: error.message === SUGGESTION_LIMIT_MESSAGE } : { text: SUGGEST_COPY.sendFailed, n });
    focusNext.current = "send";
  }

  const describe = (...ids: (string | false | null | undefined)[]) => ids.filter(Boolean).join(" ") || undefined;
  const errorLine = (field: SuggestionField) =>
    errors[field] ? (
      <p id={id(`${field}-error`)} className="type-small text-danger [overflow-wrap:anywhere]">
        {errors[field]}
      </p>
    ) : null;
  const kind = values.kind;
  const problemCount = Object.keys(errors).length;
  const whyLength = oneLine(values.why).length;

  return (
    <section aria-labelledby={id("title")} className={CARD_STYLES}>
      <div className="px-4 py-3.5">
        <h2 id={id("title")} tabIndex={-1} className="type-title w-fit">
          {SUGGEST_COPY.formTitle}
        </h2>
      </div>
      <form
        noValidate
        className="grid gap-5 px-4 pb-4"
        onSubmit={(e) => {
          e.preventDefault();
          void send();
        }}
      >
        {atLimit && (
          <p id={id("limit")} className="type-small max-w-[34em] text-warn">
            {SUGGEST_COPY.limit}
          </p>
        )}

        <RadioGroup
          name={id("kind")}
          legend={SUGGEST_COPY.kindLegend}
          options={SUGGEST_KIND_OPTIONS}
          value={kind}
          error={errors.kind}
          errorId={id("kind-error")}
          firstRef={ref("kind")}
          onChange={(v) => set("kind", v as ContentKind)}
        />

        {kind === "resource" && (
          <div className="grid min-w-0 gap-1.5">
            <label htmlFor={id("task")} className="type-body-strong w-fit">
              {SUGGEST_COPY.taskLabel}
            </label>
            <p id={id("task-hint")} className="type-small text-muted">
              {SUGGEST_COPY.taskHint}
            </p>
            <select
              ref={ref("taskId")}
              id={id("task")}
              value={values.taskId}
              onChange={(e) => set("taskId", e.target.value)}
              aria-invalid={errors.taskId ? true : undefined}
              aria-describedby={describe(id("task-hint"), errors.taskId && id("taskId-error"))}
              className={cn(SELECT_STYLES, fieldBorder(errors.taskId))}
            >
              <option value="">{SUGGEST_COPY.taskPlaceholder}</option>
              {groups.map((g) => (
                <optgroup key={g.label} label={g.label}>
                  {g.tasks.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.label}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
            {errorLine("taskId")}
          </div>
        )}

        <TextField
          id={id("title-field")}
          field="title"
          label="Title"
          hint={SUGGEST_COPY.titleHint}
          value={values.title}
          error={errors.title}
          errorId={id("title-error")}
          inputRef={ref("title")}
          onChange={(v) => set("title", v)}
          onBlur={() => blurCheck("title")}
        />
        <TextField
          id={id("url")}
          field="url"
          label="Link"
          hint={SUGGEST_COPY.linkHint}
          value={values.url}
          error={errors.url}
          errorId={id("url-error")}
          inputRef={ref("url")}
          type="url"
          placeholder="https://…"
          onChange={(v) => set("url", v)}
          onBlur={() => blurCheck("url")}
        />
        <TextField
          id={id("by")}
          field="by"
          label="By"
          optional
          hint={suggestByHint(kind)}
          value={values.by}
          error={errors.by}
          errorId={id("by-error")}
          inputRef={ref("by")}
          onChange={(v) => set("by", v)}
          onBlur={() => blurCheck("by")}
        />

        <div className="grid min-w-0 gap-1.5">
          <label htmlFor={id("why")} className="type-body-strong w-fit">
            Why it&apos;s worth it
          </label>
          <p id={id("why-hint")} className="type-small text-muted">
            {SUGGEST_COPY.whyHint}
          </p>
          <textarea
            ref={ref("why")}
            id={id("why")}
            value={values.why}
            onChange={(e) => set("why", e.target.value)}
            onBlur={() => blurCheck("why")}
            aria-invalid={errors.why ? true : undefined}
            aria-describedby={describe(id("why-hint"), id("why-count"), errors.why && id("why-error"))}
            className={cn(TEXTAREA_STYLES, fieldBorder(errors.why))}
          />
          {/* Not a live region: it would be read on every keystroke. */}
          <p id={id("why-count")} className={cn("type-num", whyLength > CONTENT_LIMITS.why ? "text-danger" : "text-muted")}>
            {characterCount(values.why, CONTENT_LIMITS.why)}
          </p>
          {errorLine("why")}
        </div>

        {formError && ("text" in formError || problemCount > 0) && (
          <p key={formError.n} role="alert" className="type-small max-w-[34em] text-danger">
            {"text" in formError ? formError.text : sendProblemsLine(problemCount)}
          </p>
        )}

        <div className="grid gap-1">
          <button
            ref={sendButton}
            type="submit"
            disabled={!canWrite || pending}
            aria-busy={pending || undefined}
            aria-describedby={atLimit ? id("limit") : undefined}
            className={cn(buttonStyles.primary, "w-fit")}
          >
            {pending && <Spinner />}
            {pending ? SUGGEST_COPY.sending : SUGGEST_COPY.send}
          </button>
          <p role="status" className="type-small max-w-[34em] text-ink empty:sr-only">
            {status}
          </p>
        </div>
      </form>
    </section>
  );
}

function TextField({
  id,
  field,
  label,
  optional = false,
  hint,
  value,
  error,
  errorId,
  inputRef,
  type = "text",
  placeholder,
  onChange,
  onBlur,
}: {
  id: string;
  field: SuggestionField;
  label: string;
  /** "(optional)" after the label: only "By" (the form's one optional field). */
  optional?: boolean;
  hint: string;
  value: string;
  error?: string;
  errorId: string;
  inputRef: (el: HTMLInputElement | null) => void;
  type?: "text" | "url";
  placeholder?: string;
  onChange(value: string): void;
  onBlur(): void;
}) {
  const hintId = `${id}-hint`;
  return (
    <div className="grid min-w-0 gap-1.5" data-field={field}>
      <label htmlFor={id} className="type-body-strong w-fit">
        {label}
        {optional && <span className="font-normal text-muted"> (optional)</span>}
      </label>
      <p id={hintId} className="type-small text-muted">
        {hint}
      </p>
      <input
        ref={inputRef}
        id={id}
        type={type}
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        onBlur={onBlur}
        autoComplete="off"
        {...(type === "url" ? { inputMode: "url" as const, spellCheck: false } : {})}
        aria-invalid={error ? true : undefined}
        aria-describedby={[hintId, error && errorId].filter(Boolean).join(" ")}
        className={cn(INPUT_STYLES, fieldBorder(error))}
      />
      {error && (
        <p id={errorId} className="type-small text-danger [overflow-wrap:anywhere]">
          {error}
        </p>
      )}
    </div>
  );
}
