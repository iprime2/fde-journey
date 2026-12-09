"use client";

// "Add application" on /jobs (design spec 11.15.4): the button opens a short form card in its
// place (company, role, link, stage), not a page or a Dialog. The button goes once focus is in the
// form (on "Company"), so only one "Add application" is ever on screen, and comes back when the
// form closes, with focus on it. Fields are checked here first with the server's rules and words
// (lib/jobs-view.ts), so the server's answer is a fallback: format and length on blur when a field
// isn't empty, "required" only on save.
//
// Results go in the status line under the button (role="status", in the DOM from the first
// render), or the form's error line (role="alert"). After a save the list refreshes from the
// server (the action revalidates), so the new row appears in its place.
import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { createJob } from "@/app/actions/jobs";
import type { JobApplication, JobStage } from "@/lib/jobs";
import {
  ADD_FIELDS,
  type AddField,
  type AddValues,
  EMPTY_ADD,
  JOBS_COPY,
  type JobProblems,
  addInput,
  addedText,
  firstJobProblem,
  fixProblemsLine,
  isFormField,
  jobFieldProblem,
  jobName,
  jobProblems,
} from "@/lib/jobs-view";
import { CARD_STYLES, CardHead } from "../Card";
import { cn } from "../cn";
import { PlusIcon } from "../icons";
import { callAction } from "../notices";
import { useCanWrite, useSaveStatus } from "../save/SaveStatusProvider";
import { Spinner, buttonStyles } from "../ui";
import { JobField, STAGE_SELECT_STYLES, StageOptions, isStage } from "./fields";

/** The result line: "Added AI Engineer at Example Corp." with company and role isolated, then "Add details". */
interface Added {
  job: Pick<JobApplication, "id" | "role" | "company">;
  removed: string[];
}

export function AddJob({ atLimit }: { atLimit: boolean }) {
  const limitId = useId();
  const [open, setOpen] = useState(false);
  // The button stays until focus is inside the form, then goes (11.15.4).
  const [buttonShown, setButtonShown] = useState(true);
  const [added, setAdded] = useState<Added | null>(null);
  const addButton = useRef<HTMLButtonElement>(null);
  const focusButton = useRef(false);
  useEffect(() => {
    if (!focusButton.current || !buttonShown) return;
    focusButton.current = false;
    addButton.current?.focus();
  });

  function close(result: Added | null) {
    setOpen(false);
    setButtonShown(true);
    if (result) setAdded(result);
    focusButton.current = true;
  }

  return (
    <div className="grid gap-2">
      {buttonShown && (
        <button
          ref={addButton}
          type="button"
          onClick={() => {
            setAdded(null);
            setOpen(true);
          }}
          aria-describedby={atLimit ? limitId : undefined}
          aria-expanded={open || undefined}
          className={cn(buttonStyles.primary, "w-fit")}
        >
          <PlusIcon size={20} />
          {JOBS_COPY.add}
        </button>
      )}
      {open && <AddForm onFocused={() => setButtonShown(false)} onDone={close} />}
      {atLimit && (
        <p id={limitId} className="type-small max-w-[34em] text-warn">
          {JOBS_COPY.limitLine}
        </p>
      )}
      <div className="grid justify-items-start">
        <p role="status" className="type-small max-w-[34em] text-ink [overflow-wrap:anywhere] empty:sr-only">
          {added && (
            <>
              Added <bdi>{added.job.role}</bdi> at <bdi>{added.job.company}</bdi>.{addedText("", added.removed).replace(/^Added \./, "")}
            </>
          )}
        </p>
        {added && (
          <Link
            href={`/jobs/${added.job.id}`}
            aria-label={`${JOBS_COPY.addDetails}: ${jobName(added.job)}`}
            className="type-small inline-flex min-h-11 items-center font-semibold text-accent underline underline-offset-2"
          >
            {JOBS_COPY.addDetails}
          </Link>
        )}
      </div>
    </div>
  );
}

function AddForm({ onFocused, onDone }: { onFocused(): void; onDone(result: Added | null): void }) {
  const baseId = useId();
  const id = (f: string) => `${baseId}-${f}`;
  const save = useSaveStatus();
  const canWrite = useCanWrite(false);
  const readOnly = save.signedOut;

  const [values, setValues] = useState<AddValues>(EMPTY_ADD);
  const [errors, setErrors] = useState<JobProblems>({});
  // The form's error line after a failed save; `n` changes on every save, so the same words are announced again.
  const [formError, setFormError] = useState<{ text: string; n: number } | { fields: true; n: number } | null>(null);
  const [pending, setPending] = useState(false);

  const fieldRefs = useRef<Partial<Record<AddField, HTMLElement | null>>>({});
  const saveButton = useRef<HTMLButtonElement>(null);
  const focusNext = useRef<AddField | "save" | null>(null);
  useEffect(() => {
    const target = focusNext.current;
    if (!target) return;
    focusNext.current = null;
    if (target === "save") {
      const active = document.activeElement;
      if (!active || active === document.body) saveButton.current?.focus();
      return;
    }
    fieldRefs.current[target]?.focus();
  });

  // Opening: focus "Company", then the parent removes the button.
  const opened = useRef(false);
  useEffect(() => {
    if (opened.current) return;
    opened.current = true;
    fieldRefs.current.company?.focus();
    onFocused();
  }, [onFocused]);

  const ref = (field: AddField) => (el: HTMLElement | null) => {
    fieldRefs.current[field] = el;
  };

  function set<K extends keyof AddValues>(field: K, value: AddValues[K]) {
    const next = { ...values, [field]: value };
    setValues(next);
    // A field with a problem is checked again as it changes, so the message goes once it's fixed.
    if (errors[field]) {
      const problem = jobFieldProblem(field, next, { required: true });
      setErrors((e) => {
        const out = { ...e };
        if (problem) out[field] = problem;
        else delete out[field];
        return out;
      });
    }
  }

  function blurCheck(field: AddField) {
    const problem = jobFieldProblem(field, values, { required: false });
    if (problem) setErrors((e) => ({ ...e, [field]: problem }));
  }

  function showProblems(problems: JobProblems, n: number) {
    setErrors(problems);
    setFormError({ fields: true, n });
    focusNext.current = firstJobProblem(problems, ADD_FIELDS);
  }

  async function submit() {
    if (pending || !canWrite) return;
    const n = (formError?.n ?? 0) + 1;
    setFormError(null);
    const problems = jobProblems(values, ADD_FIELDS);
    if (firstJobProblem(problems, ADD_FIELDS)) return showProblems(problems, n);
    setErrors({});
    setPending(true);
    const result = await callAction(() => createJob(addInput(values)));
    setPending(false);
    if (result.ok) {
      const { job, removedParams } = result.value;
      onDone({ job: { id: job.id, role: job.role, company: job.company }, removed: removedParams });
      return;
    }
    const error = result.error;
    if (error.code === "signed-out") {
      save.markSignedOut();
      return;
    }
    if (error.code === "invalid" && isFormField(error.field, ADD_FIELDS)) return showProblems({ [error.field]: error.message }, n);
    // The limit's words are the server's (the spec's); anything else is the form's own failure line.
    setFormError({ text: error.code === "limit" ? error.message : JOBS_COPY.addFailed, n });
    focusNext.current = "save";
  }

  const problemCount = Object.keys(errors).length;

  return (
    <section aria-labelledby={id("title")} className={CARD_STYLES}>
      <CardHead title={JOBS_COPY.formTitle} titleId={id("title")} />
      <form
        noValidate
        className="grid gap-5 px-4 pb-4 md:grid-cols-2 md:gap-x-4"
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
      >
        <JobField
          id={id("company")}
          label="Company"
          hint={JOBS_COPY.companyHint}
          value={values.company}
          error={errors.company}
          readOnly={readOnly}
          inputRef={ref("company")}
          autoComplete="organization"
          onChange={(v) => set("company", v)}
          onBlur={() => blurCheck("company")}
        />
        <JobField
          id={id("role")}
          label="Role"
          hint={JOBS_COPY.roleHint}
          value={values.role}
          error={errors.role}
          readOnly={readOnly}
          inputRef={ref("role")}
          onChange={(v) => set("role", v)}
          onBlur={() => blurCheck("role")}
        />
        <JobField
          id={id("url")}
          label="Link to the posting"
          optional
          hint={JOBS_COPY.linkHint}
          value={values.url}
          error={errors.url}
          readOnly={readOnly}
          inputRef={ref("url")}
          type="url"
          placeholder="https://…"
          onChange={(v) => set("url", v)}
          onBlur={() => blurCheck("url")}
        />
        <div className="grid min-w-0 content-start gap-1.5">
          <label htmlFor={id("stage")} className="type-body-strong w-fit">
            Stage
          </label>
          <p id={id("stage-hint")} className="type-small text-muted">
            {JOBS_COPY.addStageHint}
          </p>
          <select
            ref={ref("status")}
            id={id("stage")}
            value={values.status}
            disabled={readOnly}
            onChange={(e) => {
              if (isStage(e.target.value)) set("status", e.target.value as JobStage);
            }}
            aria-describedby={id("stage-hint")}
            className={STAGE_SELECT_STYLES}
          >
            <StageOptions />
          </select>
        </div>

        {formError && ("text" in formError || problemCount > 0) && (
          <p key={formError.n} role="alert" className="type-small max-w-[34em] text-danger md:col-span-2">
            {"text" in formError ? formError.text : fixProblemsLine(problemCount)}
          </p>
        )}

        <div className="grid gap-2 md:col-span-2 md:flex">
          <button
            ref={saveButton}
            type="submit"
            disabled={!canWrite || pending}
            aria-busy={pending || undefined}
            className={cn(buttonStyles.primary, "w-full md:w-auto")}
          >
            {pending && <Spinner />}
            {pending ? JOBS_COPY.saving : JOBS_COPY.save}
          </button>
          <button type="button" onClick={() => onDone(null)} disabled={pending} className={cn(buttonStyles.secondary, "w-full md:w-auto")}>
            {JOBS_COPY.cancel}
          </button>
        </div>
      </form>
    </section>
  );
}
