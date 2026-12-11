"use client";

// An application's own page, /jobs/{id} (design spec 11.15.6): the header (h1 "{role} at
// {company}", Added and Last changed), the Stage card (saves at once, like a tick), the form (Next
// step and Details, one "Save changes"), the Stage history and Delete.
//
// Stale tabs (11.4's guard, adapted): "Save changes" sends the application's `updatedAt` as this
// page last had it (`base`: loaded, or returned by its own last save or stage change). If it was
// changed elsewhere since, nothing is written: the message shows above the button, the typed values
// stay so they can be copied (also through any other refresh), and "Load the saved version"
// refreshes the page to the saved application.
//
// The Stage card isn't guarded (the last change wins), but it doesn't hide staleness: a stage save
// sends `base`, and the page takes the returned `updatedAt` only when the server says this copy was
// current (`stale: false`). A refresh that brings the version this page already has (after its own
// stage save, say) keeps any typed values; "Applied on" takes the server's date only while the
// person hasn't edited it. `base` is also kept in a ref, set as soon as a save returns: a stage
// change waiting behind the one that just returned is sent before the page renders again, and
// "Save changes" waits for any stage save to finish (`stage.settle()`) and then reads it, so
// neither sends an `updatedAt` this page has already moved past.
//
// Delete: the action redirects to /jobs itself (replacing this page's history entry), so the
// list arrives with its answer and this page never renders the deleted application as not found.
// The result banner is handed over before the call and taken back if the action doesn't redirect.
import Link from "next/link";
import { unstable_rethrow, useRouter } from "next/navigation";
import { useEffect, useEffectEvent, useId, useRef, useState, useTransition } from "react";
import { deleteJob, updateJob } from "@/app/actions/jobs";
import { ACTION_FAILED } from "@/lib/action-result";
import type { BannerSpec } from "@/lib/banners";
import { JOB_SOURCE_LABELS, JOB_SOURCES, JOB_LIMITS, type JobApplication, cleanNotes } from "@/lib/jobs";
import {
  EDIT_FIELDS,
  type EditField,
  type EditValues,
  JOB_FIELD_COPY,
  JOBS_COPY,
  type JobProblems,
  appliedSetText,
  deletedText,
  editInput,
  firstJobProblem,
  fixProblemsLine,
  historyRows,
  isFormField,
  jobDate,
  jobFieldProblem,
  jobName,
  jobProblems,
  notesCount,
  sameEditValues,
  savedText,
  stageFailedText,
  toEditValues,
} from "@/lib/jobs-view";
import type { TimeZone } from "@/lib/time-zone";
import { CARD_STYLES, CardHead } from "../Card";
import { cn } from "../cn";
import { type ConfirmOutcome, ConfirmDialog } from "../Dialog";
import { SELECT_STYLES, TEXTAREA_STYLES, fieldBorder } from "../form/fields";
import { NoticeBanners, callAction, useNotices } from "../notices";
import { Facts } from "../PageHeader";
import { useHoldRefresh } from "../refreshHold";
import { InlineButton } from "../save/SaveLines";
import { useCanWrite, useSaveStatus } from "../save/SaveStatusProvider";
import { Spinner, buttonStyles } from "../ui";
import { JobField, STAGE_SELECT_STYLES, StageOptions, isStage } from "./fields";
import { handOverJobsBanner, takeJobsBanner } from "./flash";
import { useStageSave } from "./useStageSave";

const SAVED_CLEAR_MS = 2500;

/** The first rendered `main h1` (Next keeps hidden pages in the document). */
const visibleHeading = () => [...document.querySelectorAll<HTMLElement>("main h1")].find((h) => h.getClientRects().length > 0) ?? null;

/** True for Next's own control errors (the redirect an action answers with). */
function isNextNavigation(error: unknown): boolean {
  try {
    unstable_rethrow(error);
    return false;
  } catch {
    return true;
  }
}

type FormError = { kind: "fields"; n: number } | { kind: "text"; text: string; n: number } | { kind: "deleted"; n: number };

export function JobEditor({ job, timeZone, hidden }: { job: JobApplication; timeZone: TimeZone; hidden: BannerSpec | null }) {
  const router = useRouter();
  const notices = useNotices();
  const save = useSaveStatus();
  const canWrite = useCanWrite(false);
  const readOnly = save.signedOut;
  const baseId = useId();
  const id = (f: string) => `${baseId}-${f}`;

  // The application as the server last gave it (the page, or an action's answer).
  const [current, setCurrent] = useState(job);
  const [source, setSource] = useState(job);
  // The `updatedAt` the form's values are based on, sent with "Save changes".
  const [base, setBase] = useState(job.updatedAt);
  // The same, for code that runs before the next render (see the top of this file).
  const baseRef = useRef(job.updatedAt);
  // The application as the last save answered (stage or form), before the next render.
  const lastSaved = useRef(job);
  const [values, setValues] = useState<EditValues>(() => toEditValues(job));
  const [saved, setSaved] = useState<EditValues>(() => toEditValues(job));
  // "Applied on" edited by the person since the last load or save: a stage save never overwrites it.
  const [appliedTouched, setAppliedTouched] = useState(false);
  const [errors, setErrors] = useState<JobProblems>({});
  const [formError, setFormError] = useState<FormError | null>(null);
  // Changed in another tab: `n` changes on every refusal, so the alert is announced again.
  const [conflict, setConflict] = useState<{ n: number } | null>(null);
  const [pending, setPending] = useState(false);
  const [status, setStatus] = useState<{ text: string; sticky: boolean } | null>(null);
  const [stageLine, setStageLine] = useState<{ text: string; sticky: boolean } | null>(null);
  const [deleting, setDeleting] = useState(false);
  // "Load the saved version" was pressed: the next fresh application replaces the typed values.
  const [reloadAsked, setReloadAsked] = useState(false);
  const [reloaded, setReloaded] = useState(0);
  const [reloading, startReload] = useTransition();
  // Typed and not saved yet: no quiet refresh (M13), which could fail into a full page load.
  useHoldRefresh(!sameEditValues(values, saved));

  if (job !== source) {
    // A fresh reading from the server: the actions refresh the page, and so do "Load the saved
    // version" and the midnight refresh. The header, the stage and the history follow it.
    setSource(job);
    setCurrent(job);
    const fresh = toEditValues(job);
    if (reloadAsked) {
      setValues(fresh);
      setSaved(fresh);
      setBase(job.updatedAt);
      setAppliedTouched(false);
      setConflict(null);
      setErrors({});
      setFormError(null);
      setStatus(null);
      setReloadAsked(false);
      setReloaded((r) => r + 1);
    } else if (conflict) {
      // The message shows: keep the typed values and the `updatedAt` they were based on, so the next
      // save is refused again instead of overwriting the other tab's change.
      setSaved(fresh);
    } else if (job.updatedAt === base) {
      // The version this page already has (its own stage save): keep any typing.
      setSaved(fresh);
      if (!appliedTouched) setValues((v) => ({ ...v, appliedOn: fresh.appliedOn }));
    } else if (sameEditValues(values, saved)) {
      // Changed elsewhere, nothing typed here: show the saved version.
      setValues(fresh);
      setSaved(fresh);
      setBase(job.updatedAt);
      setAppliedTouched(false);
    }
    // Changed elsewhere with typing here: keep both; "Save changes" will say so.
  }

  const name = jobName(current);
  const fieldRefs = useRef<Partial<Record<EditField, HTMLElement | null>>>({});
  const saveButton = useRef<HTMLButtonElement>(null);
  const loadButton = useRef<HTMLButtonElement>(null);
  const stageSelect = useRef<HTMLSelectElement>(null);
  const focusNext = useRef<EditField | "save" | "h1" | null>(null);
  useEffect(() => {
    const target = focusNext.current;
    if (!target) return;
    focusNext.current = null;
    if (target === "h1") return void visibleHeading()?.focus();
    if (target === "save") {
      const active = document.activeElement;
      if (!active || active === document.body) saveButton.current?.focus();
      return;
    }
    fieldRefs.current[target]?.focus();
  });

  // "Saved." clears after 2.5 s; a line with more in it stays until the next change.
  useEffect(() => {
    if (!status || status.sticky) return;
    const timer = window.setTimeout(() => setStatus(null), SAVED_CLEAR_MS);
    return () => window.clearTimeout(timer);
  }, [status]);
  useEffect(() => {
    if (!stageLine || stageLine.sticky) return;
    const timer = window.setTimeout(() => setStageLine(null), SAVED_CLEAR_MS);
    return () => window.clearTimeout(timer);
  }, [stageLine]);

  // Follow `base` and `current` as rendered (the server reading's branch above sets them in render).
  useEffect(() => {
    baseRef.current = base;
  }, [base]);
  useEffect(() => {
    lastSaved.current = current;
  }, [current]);

  // ---- Stage (11.15.5)

  // "Applied on" as saved when the stage was last chosen, to tell whether the server filled it in.
  const appliedBefore = useRef<string | null>(job.appliedOn);

  const stage = useStageSave({
    jobId: current.id,
    serverStage: current.status,
    failureKey: `job-stage-${current.id}`,
    pageUpdatedAt: () => baseRef.current,
    onSaved: ({ job: next, stale }) => {
      // Filled in by the server: empty when the stage was chosen, set now (11.15.5).
      const filled = !appliedBefore.current && next.appliedOn;
      lastSaved.current = next;
      setCurrent(next);
      if (!stale) {
        baseRef.current = next.updatedAt;
        setBase(next.updatedAt);
        setSaved((s) => ({ ...s, appliedOn: next.appliedOn ?? "" }));
        if (!appliedTouched) setValues((v) => ({ ...v, appliedOn: next.appliedOn ?? "" }));
      }
      setStageLine(filled && next.appliedOn ? { text: appliedSetText(next.appliedOn), sticky: true } : { text: JOBS_COPY.saved, sticky: false });
    },
  });

  // ---- After "Load the saved version"

  const afterReload = useEffectEvent(() => {
    notices.info(JOBS_COPY.reloaded);
    focusNext.current = "h1";
    requestAnimationFrame(() => {
      if (focusNext.current === "h1") {
        focusNext.current = null;
        visibleHeading()?.focus();
      }
    });
  });
  useEffect(() => {
    if (reloaded > 0) afterReload();
  }, [reloaded]);
  // The refresh ended without a fresh application: say so; the edits stay.
  const reloadFailed = useEffectEvent(() => {
    if (!reloadAsked) return;
    setReloadAsked(false);
    notices.error(ACTION_FAILED.message);
    if (!document.activeElement || document.activeElement === document.body) loadButton.current?.focus();
  });
  useEffect(() => {
    if (reloading) return;
    const frame = requestAnimationFrame(() => reloadFailed());
    return () => cancelAnimationFrame(frame);
  }, [reloading]);

  function loadSaved() {
    if (reloading) return;
    setReloadAsked(true);
    startReload(() => router.refresh());
  }

  // ---- The form

  const ref = (field: EditField) => (el: HTMLElement | null) => {
    fieldRefs.current[field] = el;
  };

  function set(field: EditField, value: string) {
    const next = { ...values, [field]: value } as EditValues;
    setValues(next);
    if (field === "appliedOn") setAppliedTouched(true);
    if (status?.sticky) setStatus(null);
    // Fields with a problem are checked again as anything changes, so a message goes once it's
    // fixed (a next step typed also clears "Add the next step, or clear its due date.").
    if (Object.keys(errors).length > 0) {
      setErrors((e) => {
        const out: JobProblems = {};
        for (const f of Object.keys(e) as EditField[]) {
          const problem = f === field || f === "nextStepDue" ? jobFieldProblem(f, next, { required: true }) : e[f];
          if (problem) out[f] = problem;
        }
        return out;
      });
    }
  }

  function blurCheck(field: EditField) {
    const problem = jobFieldProblem(field, values, { required: false });
    if (problem) setErrors((e) => ({ ...e, [field]: problem }));
  }

  function showProblems(problems: JobProblems, n: number) {
    setErrors(problems);
    setFormError({ kind: "fields", n });
    focusNext.current = firstJobProblem(problems, EDIT_FIELDS);
  }

  async function submit() {
    if (pending || !canWrite || reloading) return;
    const n = (formError?.n ?? conflict?.n ?? 0) + 1;
    setFormError(null);
    setStatus(null);
    const problems = jobProblems(values, EDIT_FIELDS);
    if (firstJobProblem(problems, EDIT_FIELDS)) return showProblems(problems, n);
    setErrors({});
    setPending(true);
    // A stage chosen just before: let its save finish first, then send what it returned.
    await stage.settle();
    // "Applied on" left alone: the server's (a stage save may have just filled it in).
    const sending = appliedTouched ? values : { ...values, appliedOn: lastSaved.current.appliedOn ?? "" };
    const result = await callAction(() => updateJob(current.id, editInput(sending), baseRef.current));
    setPending(false);
    focusNext.current = "save";
    if (result.ok) {
      const { job: next, removedParams } = result.value;
      const fresh = toEditValues(next);
      lastSaved.current = next;
      baseRef.current = next.updatedAt;
      setCurrent(next);
      setBase(next.updatedAt);
      // Typed while it saved: keep it (the form shows it's not saved yet).
      setValues((v) => (sameEditValues(v, sending) ? fresh : v));
      setSaved(fresh);
      setAppliedTouched(false);
      setConflict(null);
      setStatus({ text: savedText(removedParams), sticky: removedParams.length > 0 });
      return;
    }
    const error = result.error;
    if (error.code === "signed-out") {
      focusNext.current = null;
      save.markSignedOut();
      return;
    }
    if (error.code === "conflict") {
      setConflict((c) => ({ n: (c?.n ?? 0) + 1 }));
      return;
    }
    if (error.code === "invalid" && isFormField(error.field, EDIT_FIELDS)) return showProblems({ [error.field]: error.message }, n);
    if (error.code === "not-found") return setFormError({ kind: "deleted", n });
    setFormError({ kind: "text", text: JOBS_COPY.saveFailed, n });
  }

  // ---- Delete (the destructive Dialog)

  async function remove(): Promise<ConfirmOutcome> {
    // Shown on /jobs, which the action's redirect opens (taken back below if it doesn't).
    handOverJobsBanner(deletedText(name));
    let result: Awaited<ReturnType<typeof deleteJob>> | undefined;
    try {
      result = await deleteJob(current.id);
    } catch (error) {
      // Deleted: the router is already on its way to /jobs, so the Dialog stays busy.
      if (isNextNavigation(error)) return new Promise<ConfirmOutcome>(() => {});
    }
    takeJobsBanner();
    if (result && typeof result === "object" && "ok" in result && !result.ok) {
      if (result.error.code === "not-found") {
        handOverJobsBanner(JOBS_COPY.alreadyDeleted);
        // Back mustn't return to a deleted page.
        router.replace("/jobs");
        return null;
      }
      if (result.error.code === "signed-out") {
        save.markSignedOut();
        return null;
      }
    }
    return { error: JOBS_COPY.deleteFailed };
  }

  const describe = (...ids: (string | false | null | undefined)[]) => ids.filter(Boolean).join(" ") || undefined;
  const problemCount = Object.keys(errors).length;
  const history = historyRows(current.history, timeZone);
  const notesLength = cleanNotes(values.notes).length;
  const field = (f: Exclude<EditField, "source" | "notes">, extra: Partial<React.ComponentProps<typeof JobField>> = {}) => (
    <JobField
      id={id(f)}
      label={JOB_FIELD_COPY[f].label}
      optional={f !== "company" && f !== "role"}
      hint={JOB_FIELD_COPY[f].hint}
      value={values[f]}
      error={errors[f]}
      readOnly={readOnly}
      inputRef={ref(f)}
      onChange={(v) => set(f, v)}
      onBlur={() => blurCheck(f)}
      {...extra}
    />
  );

  return (
    <>
      <header className="grid gap-1.5">
        {/* tabIndex -1: focus moves here after client navigation and after loading the saved version. */}
        <h1 tabIndex={-1} className="type-display w-fit max-w-full [overflow-wrap:anywhere]">
          <bdi>{current.role}</bdi> at <bdi>{current.company}</bdi>
        </h1>
        <Facts
          facts={[
            { label: JOBS_COPY.added, value: jobDate(current.createdAt, timeZone) },
            { label: JOBS_COPY.lastChanged, value: jobDate(current.updatedAt, timeZone) },
          ]}
        />
      </header>

      <NoticeBanners banners={hidden ? [hidden] : []} />

      {/* ---- Stage */}
      <section aria-labelledby={id("stage-title")} className={CARD_STYLES}>
        <CardHead title={JOBS_COPY.stageCard} titleId={id("stage-title")} />
        <div className="grid gap-1.5 px-4 pb-4">
          <label htmlFor={id("stage")} className="type-body-strong w-fit">
            {JOBS_COPY.stageLabel}
          </label>
          <p id={id("stage-hint")} className="type-small text-muted">
            {JOBS_COPY.stageHint}
          </p>
          <select
            ref={stageSelect}
            id={id("stage")}
            value={stage.value}
            disabled={!canWrite || stage.problem?.kind === "gone"}
            onChange={(e) => {
              if (!isStage(e.target.value)) return;
              setStageLine(null);
              appliedBefore.current = current.appliedOn;
              stage.change(e.target.value);
            }}
            onBlur={stage.flush}
            aria-describedby={describe(id("stage-hint"), stage.problem?.kind === "failed" && id("stage-failed"))}
            className={STAGE_SELECT_STYLES}
          >
            <StageOptions />
          </select>
          <div className="type-num grid min-h-11 content-center">
            {stage.saving && <p className="text-muted">{JOBS_COPY.saving}</p>}
            {/* Announced: "Saved.", the date applied, or the failure (its visible copy is below, with Try again). */}
            <div role="status" aria-live="polite" className={cn(stage.problem ? "sr-only" : "text-muted")}>
              {!stage.saving && stage.problem?.kind === "failed" && <p>{stageFailedText(stage.saved)}</p>}
              {!stage.saving && stage.problem?.kind === "gone" && <p>{JOBS_COPY.rowDeleted}</p>}
              {!stage.saving && !stage.problem && stageLine && <p>{stageLine.text}</p>}
            </div>
            {stage.problem?.kind === "failed" && (
              <p className="text-danger">
                <span id={id("stage-failed")} aria-hidden="true">
                  {stageFailedText(stage.saved)}
                </span>{" "}
                <InlineButton
                  describedBy={id("stage-failed")}
                  disabled={!canWrite}
                  onClick={() => {
                    stageSelect.current?.focus();
                    appliedBefore.current = current.appliedOn;
                    stage.retry();
                  }}
                >
                  {JOBS_COPY.tryAgain}
                </InlineButton>
              </p>
            )}
            {stage.problem?.kind === "gone" && (
              <p aria-hidden="true" className="text-danger">
                {JOBS_COPY.rowDeleted}
              </p>
            )}
          </div>
        </div>
      </section>

      {/* ---- The form: Next step and Details, one Save */}
      <form
        noValidate
        className="grid gap-5 lg:gap-6"
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
      >
        <section aria-labelledby={id("next-title")} className={CARD_STYLES}>
          <CardHead title={JOBS_COPY.nextStepCard} titleId={id("next-title")} />
          <div className="grid gap-5 px-4 pb-4 md:grid-cols-[minmax(0,1fr)_12rem] md:gap-x-4">
            {field("nextStep")}
            {field("nextStepDue", { type: "date" })}
          </div>
        </section>

        <section aria-labelledby={id("details-title")} className={CARD_STYLES}>
          <CardHead title={JOBS_COPY.detailsCard} titleId={id("details-title")} />
          <div className="grid gap-5 px-4 pb-4">
            {field("company", { autoComplete: "organization" })}
            {field("role")}
            {field("url", { type: "url", placeholder: "https://…" })}
            <div className="grid min-w-0 gap-1.5">
              <label htmlFor={id("source")} className="type-body-strong w-fit">
                {JOB_FIELD_COPY.source.label}
                <span className="font-normal text-muted"> (optional)</span>
              </label>
              <select
                ref={ref("source")}
                id={id("source")}
                value={values.source}
                disabled={readOnly}
                onChange={(e) => set("source", e.target.value)}
                aria-invalid={errors.source ? true : undefined}
                aria-describedby={errors.source ? id("source-error") : undefined}
                className={cn(SELECT_STYLES, fieldBorder(errors.source), "disabled:bg-sunk disabled:text-ink")}
              >
                <option value="">{JOBS_COPY.notSet}</option>
                {JOB_SOURCES.map((s) => (
                  <option key={s} value={s}>
                    {JOB_SOURCE_LABELS[s]}
                  </option>
                ))}
              </select>
              {errors.source && (
                <p id={id("source-error")} className="type-small text-danger">
                  {errors.source}
                </p>
              )}
            </div>
            {field("appliedOn", { type: "date" })}
            {field("contact")}
            <div className="grid min-w-0 gap-1.5">
              <label htmlFor={id("notes")} className="type-body-strong w-fit">
                {JOB_FIELD_COPY.notes.label}
                <span className="font-normal text-muted"> (optional)</span>
              </label>
              <p id={id("notes-hint")} className="type-small text-muted">
                {JOB_FIELD_COPY.notes.hint}
              </p>
              <textarea
                ref={ref("notes")}
                id={id("notes")}
                value={values.notes}
                readOnly={readOnly}
                onChange={(e) => set("notes", e.target.value)}
                onBlur={() => blurCheck("notes")}
                aria-invalid={errors.notes ? true : undefined}
                aria-describedby={describe(id("notes-hint"), id("notes-count"), errors.notes && id("notes-error"))}
                className={cn(TEXTAREA_STYLES, "min-h-[160px]", fieldBorder(errors.notes))}
              />
              {/* Not a live region: it would be read on every keystroke. */}
              <p id={id("notes-count")} className={cn("type-num", notesLength > JOB_LIMITS.notes ? "text-danger" : "text-muted")}>
                {notesCount(values.notes)}
              </p>
              {errors.notes && (
                <p id={id("notes-error")} className="type-small text-danger">
                  {errors.notes}
                </p>
              )}
            </div>
          </div>
        </section>

        {formError && (formError.kind !== "fields" || problemCount > 0) && (
          <p key={formError.n} role="alert" className="type-small max-w-[34em] text-danger">
            {formError.kind === "fields" && fixProblemsLine(problemCount)}
            {formError.kind === "text" && formError.text}
            {formError.kind === "deleted" && (
              <>
                {JOBS_COPY.deletedForm}{" "}
                <Link href="/jobs" className="inline-flex min-h-11 items-center font-semibold text-accent underline underline-offset-2">
                  {JOBS_COPY.goToJobs}
                </Link>
              </>
            )}
          </p>
        )}

        {/* Changed in another tab (11.15.6): the message, then the way out. */}
        {conflict && (
          <div className="grid gap-2 md:justify-items-start">
            <p key={conflict.n} id={id("conflict")} role="alert" className="type-small max-w-[34em] text-danger">
              {JOBS_COPY.conflict}
            </p>
            <button
              ref={loadButton}
              type="button"
              onClick={loadSaved}
              disabled={!canWrite || pending || reloading}
              aria-busy={reloading || undefined}
              aria-describedby={id("conflict")}
              className={cn(buttonStyles.secondary, "w-full md:w-auto")}
            >
              {reloading && <Spinner />}
              {reloading ? JOBS_COPY.loading : JOBS_COPY.loadSaved}
            </button>
          </div>
        )}

        <div className="grid gap-1">
          <button
            ref={saveButton}
            type="submit"
            disabled={!canWrite || pending || reloading}
            aria-busy={pending || undefined}
            className={cn(buttonStyles.primary, "w-full md:w-fit")}
          >
            {pending && <Spinner />}
            {pending ? JOBS_COPY.saving : JOBS_COPY.saveChanges}
          </button>
          <p role="status" className="type-small max-w-[34em] text-ink empty:sr-only">
            {status?.text}
          </p>
        </div>
      </form>

      {/* ---- Stage history */}
      <section aria-labelledby={id("history-title")} className={CARD_STYLES}>
        <CardHead title={JOBS_COPY.historyCard} titleId={id("history-title")} sub={JOBS_COPY.historySub} />
        <ol className="pb-2">
          {history.map((row, i) => (
            <li key={i} className="grid min-h-10 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 border-t border-line px-4 py-2">
              <span className="type-body-strong">{row.stage}</span>
              <span className="type-num text-muted">
                <span className="sr-only">, </span>
                {row.date}
              </span>
            </li>
          ))}
        </ol>
      </section>

      {/* ---- Delete */}
      <section aria-labelledby={id("delete-title")} className={CARD_STYLES}>
        <CardHead title={JOBS_COPY.deleteCard} titleId={id("delete-title")} />
        <div className="grid justify-items-start gap-3 px-4 pb-4">
          <p className="type-small max-w-[34em] text-muted">{JOBS_COPY.deleteText}</p>
          <button type="button" disabled={!canWrite} onClick={() => setDeleting(true)} className={buttonStyles.dangerSecondary}>
            {JOBS_COPY.deleteButton}
          </button>
        </div>
      </section>

      {deleting && (
        <ConfirmDialog
          tone="danger"
          title={
            <>
              Delete <bdi>{current.role}</bdi> at <bdi>{current.company}</bdi>?
            </>
          }
          body={JOBS_COPY.deleteBody}
          confirmLabel={JOBS_COPY.deleteConfirm}
          pendingLabel={JOBS_COPY.deleting}
          onConfirm={remove}
          onClose={() => setDeleting(false)}
        />
      )}
    </>
  );
}
