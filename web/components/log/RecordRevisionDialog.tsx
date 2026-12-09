"use client";

// The Record revision Dialog (design spec 13.6): the shared Dialog's box in its form variant (not
// destructive, so a click on the backdrop does nothing; Escape cancels unless pending). Mount it only
// while it is open.
//
// - "How did it go?": three native radios, none chosen at first, each described by what it does
//   ("Moves to the 7-day stage. Next revision: Wed 16 Dec."), worked out here from the topic's stage
//   and the Date field with the server's rules (lib/log-view.ts revisionEffectLine). A Date before
//   the latest revision replaces the three lines with the back-dated line.
// - Missed shows "Add as a weak area" (off), and when ticked the weak area's text, filled with the
//   topic's name. One save does both, all or nothing.
// - Focus: on open, the first radio; Cancel and Escape return it to the opener. A failed save keeps
//   the Dialog open with the values; field problems go under their fields with "Fix the 1 problem
//   above, then save again." and focus moves to the first.
// - Outcomes that close it (saved, not found, signed out) go to `onDone`; the page words them in the
//   card's status line and moves focus.
import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { recordRevision } from "@/app/actions/log";
import { LOG_LIMITS, type LogResult, type LogTopicRow, type WeakAreaRow } from "@/lib/log";
import { type Problems, REVISION_FIELDS, type RevisionField, type RevisionValues, emptyRevision, firstProblem, revisionFieldOf, revisionInput, revisionProblems } from "@/lib/log-form";
import { LOG_COPY, backdatedLine, dialogSub, fixProblemsLine, revisionEffectLine } from "@/lib/log-view";
import { cn } from "../cn";
import { INPUT_STYLES, fieldBorder } from "../form/fields";
import { callAction } from "../notices";
import { useCanWrite, useSaveStatus } from "../save/SaveStatusProvider";
import { Spinner, buttonStyles } from "../ui";
import { DATE_STYLES, TEXT_LINK, TickCheckbox, describe } from "./parts";

const RESULTS: readonly LogResult[] = ["good", "shaky", "missed"];

export type RevisionOutcome =
  | { kind: "saved"; result: LogResult; topic: LogTopicRow; stale: boolean; moved: boolean; weakArea: WeakAreaRow | null }
  | { kind: "gone" }
  | { kind: "signed-out" };

type FormError = { kind: "fields"; n: number } | { kind: "text"; text: string; n: number } | { kind: "learned"; n: number };

export function RecordRevisionDialog({
  topic,
  today,
  loadedUpdatedAt,
  onCancel,
  onDone,
}: {
  topic: LogTopicRow;
  today: string;
  /** The topic page sends its `updatedAt` (the `stale` flag); /log sends none. */
  loadedUpdatedAt?: string;
  onCancel(): void;
  onDone(outcome: RevisionOutcome): void;
}) {
  const baseId = useId();
  const id = (f: string) => `${baseId}-${f}`;
  const save = useSaveStatus();
  const canWrite = useCanWrite(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const fields = useRef<Partial<Record<RevisionField | "save", HTMLElement | null>>>({});
  const [values, setValues] = useState<RevisionValues>(() => emptyRevision(today, topic.name));
  const [errors, setErrors] = useState<Problems<RevisionField>>({});
  const [formError, setFormError] = useState<FormError | null>(null);
  const [pending, setPending] = useState(false);
  const focusNext = useRef<RevisionField | "save" | null>(null);

  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    const active = document.activeElement;
    if (active instanceof HTMLElement && !d.contains(active)) opener.current = active;
    if (!d.open) d.showModal();
    fields.current.result?.focus();
    return () => {
      if (d.open) d.close();
    };
  }, []);

  useEffect(() => {
    const target = focusNext.current;
    if (!target) return;
    focusNext.current = null;
    fields.current[target]?.focus();
  });

  function cancel() {
    if (pending) return;
    dialog.current?.close();
    if (opener.current?.isConnected) opener.current.focus();
    onCancel();
  }

  function set<K extends keyof RevisionValues>(field: K, value: RevisionValues[K]) {
    const next = { ...values, [field]: value };
    // Choosing another result hides the weak area: it isn't saved, and its problem goes.
    setValues(next);
    if (Object.keys(errors).length > 0) {
      const now = revisionProblems(next, today, topic.firstLearned);
      setErrors((e) => {
        const out: Problems<RevisionField> = {};
        for (const f of Object.keys(e) as RevisionField[]) if (now[f]) out[f] = now[f];
        return out;
      });
    }
  }

  function blurCheck(field: RevisionField) {
    const problem = revisionProblems(values, today, topic.firstLearned, { required: false })[field];
    if (problem) setErrors((e) => ({ ...e, [field]: problem }));
  }

  function showProblems(problems: Problems<RevisionField>, n: number) {
    setErrors(problems);
    setFormError({ kind: "fields", n });
    focusNext.current = firstProblem(problems, REVISION_FIELDS);
  }

  async function submit() {
    if (pending || !canWrite) return;
    const n = (formError?.n ?? 0) + 1;
    setFormError(null);
    const problems = revisionProblems(values, today, topic.firstLearned);
    if (firstProblem(problems, REVISION_FIELDS)) return showProblems(problems, n);
    setErrors({});
    setPending(true);
    const result = await callAction(() => recordRevision(topic.id, revisionInput(values), loadedUpdatedAt ?? null));
    setPending(false);
    if (result.ok) {
      dialog.current?.close();
      onDone({ kind: "saved", result: values.result as LogResult, ...result.value });
      return;
    }
    const error = result.error;
    if (error.code === "signed-out") {
      dialog.current?.close();
      if (opener.current?.isConnected) opener.current.focus();
      save.markSignedOut();
      onDone({ kind: "signed-out" });
      return;
    }
    if (error.code === "not-found") {
      dialog.current?.close();
      onDone({ kind: "gone" });
      return;
    }
    if (error.code === "invalid") {
      const field = revisionFieldOf(error.field);
      if (field) return showProblems({ [field]: error.message }, n);
    }
    if (error.code === "limit" && error.limit === "weakAreas") return showProblems({ weakArea: error.message }, n);
    focusNext.current = "save";
    if (error.code === "learned") return setFormError({ kind: "learned", n });
    setFormError({ kind: "text", text: error.code === "limit" ? error.message : LOG_COPY.revisionFailed, n });
  }

  const backdated = values.date && values.date >= topic.firstLearned && values.date <= today ? backdatedLine(values.date, topic.latestRevision) : null;
  // The effect lines follow the Date field while it holds a date the server would take; otherwise today's.
  const effectDate = values.date && values.date >= topic.firstLearned && values.date <= today ? values.date : today;
  const problemCount = Object.keys(errors).length;

  return (
    <dialog
      ref={dialog}
      aria-labelledby={`${id("title")} ${id("sub")}`}
      onCancel={(e) => {
        e.preventDefault();
        cancel();
      }}
      className="dialog m-auto max-h-[calc(100dvh-32px)] w-[min(440px,calc(100%-32px))] max-w-none overflow-y-auto rounded-lg border border-line bg-surface p-5 text-ink shadow-overlay md:p-6"
    >
      <div className="grid gap-1">
        <h2 id={id("title")} className="type-title">
          {LOG_COPY.dialogTitle}
        </h2>
        <p id={id("sub")} className="type-small text-muted [overflow-wrap:anywhere]">
          <bdi>{topic.name}</bdi>
          {dialogSub(topic).slice(topic.name.length)}
        </p>
      </div>
      <form
        noValidate
        className="mt-4 grid gap-5"
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
      >
        {/* 1. The result */}
        <fieldset className="grid min-w-0 gap-1" aria-describedby={describe(backdated && id("backdated"), errors.result && id("result-error"))}>
          <legend className="type-body-strong mb-1">{LOG_COPY.resultLegend}</legend>
          {backdated && (
            <p id={id("backdated")} className="type-small mb-1 text-ink">
              {backdated}
            </p>
          )}
          {RESULTS.map((r, i) => {
            const optionId = id(`result-${r}`);
            return (
              <label key={r} htmlFor={optionId} className="grid cursor-pointer grid-cols-[44px_minmax(0,1fr)] items-start">
                <span className="grid size-11 place-items-center">
                  <input
                    ref={
                      i === 0
                        ? (el) => {
                            fields.current.result = el;
                          }
                        : undefined
                    }
                    id={optionId}
                    type="radio"
                    name={id("result")}
                    value={r}
                    checked={values.result === r}
                    disabled={pending}
                    onChange={() => set("result", r)}
                    aria-labelledby={`${optionId}-l`}
                    aria-describedby={backdated ? undefined : `${optionId}-d`}
                    className="radio"
                  />
                </span>
                <span className="grid py-2.5">
                  <span id={`${optionId}-l`} className="type-body-strong">
                    {LOG_COPY.resultLabels[r]}
                  </span>
                  {!backdated && (
                    <span id={`${optionId}-d`} className="type-small text-muted">
                      {revisionEffectLine(topic.stage, r, effectDate)}
                    </span>
                  )}
                </span>
              </label>
            );
          })}
          {errors.result && (
            <p id={id("result-error")} className="type-small text-danger">
              {errors.result}
            </p>
          )}
        </fieldset>

        {/* 2. Missed: "Add as a weak area" */}
        {values.result === "missed" && (
          <div className="grid gap-3">
            <TickCheckbox
              id={id("add-weak")}
              label={LOG_COPY.addWeakArea}
              checked={values.addWeak}
              disabled={pending}
              inputRef={(el) => {
                if (!values.addWeak) fields.current.weakArea = el;
              }}
              describedBy={!values.addWeak && errors.weakArea ? id("weak-limit") : undefined}
              onChange={(checked) => set("addWeak", checked)}
            />
            {!values.addWeak && errors.weakArea && (
              <p id={id("weak-limit")} className="type-small text-danger">
                {errors.weakArea}
              </p>
            )}
            {values.addWeak && (
              <div className="grid min-w-0 gap-1.5">
                <label htmlFor={id("weak")} className="type-body-strong w-fit">
                  {LOG_COPY.weakAreaLabel}
                </label>
                <p id={id("weak-hint")} className="type-small text-muted">
                  {LOG_COPY.weakAreaShortHint}
                </p>
                <input
                  ref={(el) => {
                    fields.current.weakArea = el;
                  }}
                  id={id("weak")}
                  type="text"
                  autoComplete="off"
                  value={values.weakArea}
                  readOnly={pending}
                  onChange={(e) => set("weakArea", e.target.value)}
                  onBlur={() => blurCheck("weakArea")}
                  aria-invalid={errors.weakArea ? true : undefined}
                  aria-describedby={describe(id("weak-hint"), errors.weakArea && id("weak-error"))}
                  className={cn(INPUT_STYLES, fieldBorder(errors.weakArea))}
                />
                {errors.weakArea && (
                  <p id={id("weak-error")} className="type-small text-danger [overflow-wrap:anywhere]">
                    {errors.weakArea}
                  </p>
                )}
              </div>
            )}
          </div>
        )}

        {/* 3. Date */}
        <div className="grid min-w-0 gap-1.5">
          <label htmlFor={id("date")} className="type-body-strong w-fit">
            {LOG_COPY.dateLabel}
          </label>
          <p id={id("date-hint")} className="type-small text-muted">
            {LOG_COPY.dateHint}
          </p>
          <input
            ref={(el) => {
              fields.current.date = el;
            }}
            id={id("date")}
            type="date"
            value={values.date}
            min={topic.firstLearned}
            max={today}
            readOnly={pending}
            onChange={(e) => set("date", e.target.value)}
            onBlur={() => blurCheck("date")}
            aria-invalid={errors.date ? true : undefined}
            aria-describedby={describe(id("date-hint"), errors.date && id("date-error"))}
            className={cn(DATE_STYLES, fieldBorder(errors.date))}
          />
          {errors.date && (
            <p id={id("date-error")} className="type-small text-danger">
              {errors.date}
            </p>
          )}
        </div>

        {/* 4. Score */}
        <fieldset className="grid min-w-0 gap-1.5" aria-describedby={id("score-hint")}>
          <legend className="type-body-strong mb-1.5">
            Score<span className="font-normal text-muted"> (optional)</span>
          </legend>
          <p id={id("score-hint")} className="type-small text-muted">
            {LOG_COPY.scoreHint}
          </p>
          <div className="flex items-center gap-2">
            <label htmlFor={id("score")} className="sr-only">
              {LOG_COPY.scoreRight}
            </label>
            <input
              ref={(el) => {
                fields.current.score = el;
              }}
              id={id("score")}
              type="text"
              inputMode="numeric"
              autoComplete="off"
              value={values.score}
              readOnly={pending}
              onChange={(e) => set("score", e.target.value)}
              aria-invalid={errors.score ? true : undefined}
              aria-describedby={errors.score ? id("score-error") : undefined}
              className={cn(INPUT_STYLES, "w-20", fieldBorder(errors.score))}
            />
            <span aria-hidden="true" className="type-body text-muted">
              {LOG_COPY.scoreOf}
            </span>
            <label htmlFor={id("out-of")} className="sr-only">
              {LOG_COPY.scoreOutOf}
            </label>
            <input
              ref={(el) => {
                fields.current.outOf = el;
              }}
              id={id("out-of")}
              type="text"
              inputMode="numeric"
              autoComplete="off"
              value={values.outOf}
              readOnly={pending}
              onChange={(e) => set("outOf", e.target.value)}
              aria-invalid={errors.outOf ? true : undefined}
              aria-describedby={errors.outOf ? id("out-of-error") : undefined}
              className={cn(INPUT_STYLES, "w-20", fieldBorder(errors.outOf))}
            />
          </div>
          {errors.score && (
            <p id={id("score-error")} className="type-small text-danger">
              {errors.score}
            </p>
          )}
          {errors.outOf && (
            <p id={id("out-of-error")} className="type-small text-danger">
              {errors.outOf}
            </p>
          )}
        </fieldset>

        {/* 5. Note */}
        <div className="grid min-w-0 gap-1.5">
          <label htmlFor={id("note")} className="type-body-strong w-fit">
            Note<span className="font-normal text-muted"> (optional)</span>
          </label>
          <p id={id("note-hint")} className="type-small text-muted">
            {LOG_COPY.noteHint}
          </p>
          <input
            ref={(el) => {
              fields.current.note = el;
            }}
            id={id("note")}
            type="text"
            autoComplete="off"
            value={values.note}
            readOnly={pending}
            maxLength={LOG_LIMITS.revisionNote * 2}
            onChange={(e) => set("note", e.target.value)}
            onBlur={() => blurCheck("note")}
            aria-invalid={errors.note ? true : undefined}
            aria-describedby={describe(id("note-hint"), errors.note && id("note-error"))}
            className={cn(INPUT_STYLES, fieldBorder(errors.note))}
          />
          {errors.note && (
            <p id={id("note-error")} className="type-small text-danger">
              {errors.note}
            </p>
          )}
        </div>

        {/* 6. The form's error line */}
        {formError && (formError.kind !== "fields" || problemCount > 0) && (
          <p key={formError.n} role="alert" className="type-small rounded-md bg-danger-soft px-3.5 py-2.5 text-danger [overflow-wrap:anywhere]">
            {formError.kind === "fields" && fixProblemsLine(problemCount)}
            {formError.kind === "text" && formError.text}
            {formError.kind === "learned" && (
              <>
                <bdi>{topic.name}</bdi> was marked learned in another tab, so this wasn&apos;t saved. Open it to revise it again.{" "}
                <Link href={`/log/${topic.id}`} className={TEXT_LINK}>
                  Open <bdi>{topic.name}</bdi>
                </Link>
              </>
            )}
          </p>
        )}

        {/* 7. Buttons */}
        <div className="grid gap-2 md:flex md:justify-end">
          <button type="button" onClick={cancel} disabled={pending} className={cn(buttonStyles.secondary, "w-full md:w-auto")}>
            {LOG_COPY.cancel}
          </button>
          <button
            ref={(el) => {
              fields.current.save = el;
            }}
            type="submit"
            disabled={!canWrite || pending}
            aria-busy={pending || undefined}
            className={cn(buttonStyles.primary, "w-full md:w-auto")}
          >
            {pending && <Spinner />}
            {pending ? LOG_COPY.saving : LOG_COPY.saveRevision}
          </button>
        </div>
      </form>
    </dialog>
  );
}
