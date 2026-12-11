"use client";

// A topic's own page, /log/{id} (design spec 13.9): the header (h1 the topic's name, its facts), the
// Revision card (Record revision, or Revise again for a Learned topic), the form (one "Details" card
// and "Save changes"), the Revision history and Delete.
//
// Stale tabs (the Jobs guard, 11.15.6): "Save changes" sends the topic's `updatedAt` as this page
// last had it (`base`: loaded, or returned by its own last save, revision or Revise again). If it
// was changed elsewhere since (another tab, device or a Claude session), nothing is written: the
// message shows above the button, the typed values stay, and "Load the saved version" refreshes the
// page. A revision or Revise again sends `base` too, and the page takes the returned `updatedAt` only
// when the server says this copy was current (`stale: false`), so the person's own revision never
// makes their next Save refuse.
//
// Delete: the action redirects to /log itself (replacing this page's history entry). The result
// banner is handed over before the call and taken back if the action doesn't redirect.
import Link from "next/link";
import { unstable_rethrow, useRouter } from "next/navigation";
import { useEffect, useEffectEvent, useId, useRef, useState, useTransition } from "react";
import { deleteTopic, reviseAgain, updateTopic } from "@/app/actions/log";
import { ACTION_FAILED } from "@/lib/action-result";
import type { BannerSpec } from "@/lib/banners";
import { formatDate, formatWeekdayDate } from "@/lib/dates";
import { LOG_LIMITS, LOG_REVISIONS_MAX, type LogTopic, type LogTopicRow } from "@/lib/log";
import {
  EDIT_TOPIC_FIELDS,
  type EditTopicField,
  type EditTopicValues,
  type Problems,
  editTopicInput,
  editTopicProblems,
  firstProblem,
  isFieldOf,
  sameEditTopicValues,
  toEditTopicValues,
} from "@/lib/log-form";
import {
  LOG_COPY,
  deleteDialog,
  deletedText,
  fixProblemsLine,
  historyRow,
  learnedCardText,
  noRevisionsLine,
  notesCount,
  revisedAgainText,
  revisionSavedText,
  stageChip,
} from "@/lib/log-view";
import { cleanNotes } from "@/lib/jobs";
import type { MarkableItem } from "@/lib/marks";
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
import { handOverLogBanner, takeLogBanner } from "./flash";
import { ItemPicker } from "./ItemPicker";
import { ClaudeChip, DueText, LogField, TEXT_LINK, WithNames, describe } from "./parts";
import { RecordRevisionDialog, type RevisionOutcome } from "./RecordRevisionDialog";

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

/** "Wed 16 Dec", with the year when it isn't this year's; "None" for a Learned topic. */
const nextRevisionFact = (next: string | null, today: string) =>
  next === null ? "None" : `${formatWeekdayDate(next)}${next.slice(0, 4) === today.slice(0, 4) ? "" : ` ${next.slice(0, 4)}`}`;

type FormError = { kind: "fields"; n: number } | { kind: "text"; text: string; n: number } | { kind: "deleted"; n: number };
type RevisionLine = { text: string; names: string[]; n: number; tone: "ink" | "danger"; retry?: boolean };

export function TopicEditor({ topic, today, items, hidden }: { topic: LogTopic; today: string; items: readonly MarkableItem[]; hidden: BannerSpec | null }) {
  const router = useRouter();
  const notices = useNotices();
  const save = useSaveStatus();
  const canWrite = useCanWrite(false);
  const readOnly = save.signedOut;
  const baseId = useId();
  const id = (f: string) => `${baseId}-${f}`;

  // The topic as the server last gave it (the page, or an action's answer).
  const [current, setCurrent] = useState<LogTopic>(topic);
  const [source, setSource] = useState(topic);
  // The `updatedAt` the form's values are based on, sent with "Save changes".
  const [base, setBase] = useState(topic.updatedAt);
  const baseRef = useRef(topic.updatedAt);
  const [values, setValues] = useState<EditTopicValues>(() => toEditTopicValues(topic));
  const [saved, setSaved] = useState<EditTopicValues>(() => toEditTopicValues(topic));
  const [errors, setErrors] = useState<Problems<EditTopicField>>({});
  const [duplicate, setDuplicate] = useState<{ id: string; name: string } | null>(null);
  const [formError, setFormError] = useState<FormError | null>(null);
  const [conflict, setConflict] = useState<{ n: number } | null>(null);
  const [pending, setPending] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [revisionLine, setRevisionLine] = useState<RevisionLine | null>(null);
  const [recording, setRecording] = useState(false);
  const [bringingBack, setBringingBack] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [reloadAsked, setReloadAsked] = useState(false);
  const [reloaded, setReloaded] = useState(0);
  const [reloading, startReload] = useTransition();
  // Typed and not saved yet: no quiet refresh (M13), which could fail into a full page load.
  useHoldRefresh(!sameEditTopicValues(values, saved));

  if (topic !== source) {
    // A fresh reading from the server: the actions refresh the page, and so do "Load the saved
    // version" and the midnight refresh. The header, the Revision card and the history follow it.
    setSource(topic);
    setCurrent(topic);
    const fresh = toEditTopicValues(topic);
    if (reloadAsked) {
      setValues(fresh);
      setSaved(fresh);
      setBase(topic.updatedAt);
      setConflict(null);
      setErrors({});
      setFormError(null);
      setStatus(null);
      setReloadAsked(false);
      setReloaded((r) => r + 1);
    } else if (conflict) {
      setSaved(fresh);
    } else if (topic.updatedAt === base) {
      // The version this page already has (its own revision): keep any typing.
      setSaved(fresh);
    } else if (sameEditTopicValues(values, saved)) {
      // Changed elsewhere, nothing typed here: show the saved version.
      setValues(fresh);
      setSaved(fresh);
      setBase(topic.updatedAt);
    }
  }

  useEffect(() => {
    baseRef.current = base;
  }, [base]);

  // The fields, for focus after a problem: a plain object kept for the page's life (filled by ref callbacks).
  const [fieldEls] = useState<Partial<Record<EditTopicField, HTMLElement | null>>>(() => ({}));
  const saveButton = useRef<HTMLButtonElement>(null);
  const loadButton = useRef<HTMLButtonElement>(null);
  const recordButton = useRef<HTMLButtonElement>(null);
  const reviseButton = useRef<HTMLButtonElement>(null);
  const focusNext = useRef<EditTopicField | "save" | "h1" | "record" | "revise" | null>(null);
  useEffect(() => {
    const target = focusNext.current;
    if (!target) return;
    focusNext.current = null;
    if (target === "h1") return void visibleHeading()?.focus();
    if (target === "record") return void recordButton.current?.focus();
    if (target === "revise") return void reviseButton.current?.focus();
    if (target === "save") {
      const active = document.activeElement;
      if (!active || active === document.body) saveButton.current?.focus();
      return;
    }
    fieldEls[target]?.focus();
  });

  // "Saved." clears after 2.5 s.
  useEffect(() => {
    if (!status) return;
    const timer = window.setTimeout(() => setStatus(null), SAVED_CLEAR_MS);
    return () => window.clearTimeout(timer);
  }, [status]);

  // ---- After "Load the saved version"

  const afterReload = useEffectEvent(() => {
    notices.info(LOG_COPY.loadedSaved);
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

  // ---- The schedule moved here (a revision or Revise again): take the new topic.

  function scheduleMoved(next: LogTopicRow, stale: boolean) {
    setCurrent((c) => ({ ...c, ...next }));
    if (stale) return;
    baseRef.current = next.updatedAt;
    setBase(next.updatedAt);
    const fresh = toEditTopicValues(next);
    setSaved((s) => ({ ...s, nextRevision: fresh.nextRevision }));
    // "Next revision" left alone follows the schedule.
    setValues((v) => (v.nextRevision === saved.nextRevision ? { ...v, nextRevision: fresh.nextRevision } : v));
  }

  function recorded(outcome: RevisionOutcome) {
    setRecording(false);
    if (outcome.kind === "signed-out") return;
    const n = (revisionLine?.n ?? 0) + 1;
    if (outcome.kind === "gone") {
      setRevisionLine({ text: `${current.name} was deleted in another tab or on another device.`, names: [current.name], n, tone: "danger" });
      return;
    }
    scheduleMoved(outcome.topic, outcome.stale);
    setRevisionLine({
      text: revisionSavedText(outcome.result, outcome),
      names: [outcome.topic.name, ...(outcome.weakArea ? [outcome.weakArea.text] : [])],
      n,
      tone: "ink",
    });
    focusNext.current = outcome.topic.nextRevision === null ? "revise" : "record";
  }

  async function bringBack() {
    if (bringingBack || !canWrite) return;
    setBringingBack(true);
    const n = (revisionLine?.n ?? 0) + 1;
    const result = await callAction(() => reviseAgain(current.id, baseRef.current));
    setBringingBack(false);
    if (result.ok) {
      scheduleMoved(result.value.topic, result.value.stale);
      setRevisionLine({ text: revisedAgainText(result.value.topic.nextRevision ?? today), names: [], n, tone: "ink" });
      save.clearFailure(`log-revise-${current.id}`);
      focusNext.current = "record";
      return;
    }
    if (result.error.code === "signed-out") return save.markSignedOut();
    if (result.error.code === "not-found") {
      setRevisionLine({ text: `${current.name} was deleted in another tab or on another device.`, names: [current.name], n, tone: "danger" });
      return;
    }
    setRevisionLine({ text: LOG_COPY.reviseAgainFailed, names: [], n, tone: "danger", retry: true });
    save.reportFailure(`log-revise-${current.id}`);
  }

  // ---- The form

  const ref = (field: EditTopicField) => (el: HTMLElement | null) => {
    fieldEls[field] = el;
  };

  function set(field: EditTopicField, value: string) {
    const next = { ...values, [field]: value };
    setValues(next);
    if (field === "name") setDuplicate(null);
    if (Object.keys(errors).length > 0) {
      const now = editTopicProblems(next, today, current);
      setErrors((e) => {
        const out: Problems<EditTopicField> = {};
        for (const f of Object.keys(e) as EditTopicField[]) {
          const problem = f === field ? now[f] : e[f];
          if (problem) out[f] = problem;
        }
        return out;
      });
    }
  }

  function blurCheck(field: EditTopicField) {
    const problem = editTopicProblems(values, today, current, { required: false })[field];
    if (problem) setErrors((e) => ({ ...e, [field]: problem }));
  }

  function showProblems(problems: Problems<EditTopicField>, n: number) {
    setErrors(problems);
    setFormError({ kind: "fields", n });
    focusNext.current = firstProblem(problems, EDIT_TOPIC_FIELDS);
  }

  async function submit() {
    if (pending || !canWrite || reloading) return;
    const n = (formError?.n ?? conflict?.n ?? 0) + 1;
    setFormError(null);
    setStatus(null);
    setDuplicate(null);
    const problems = editTopicProblems(values, today, current);
    if (firstProblem(problems, EDIT_TOPIC_FIELDS)) return showProblems(problems, n);
    setErrors({});
    setPending(true);
    const sending = values;
    const result = await callAction(() => updateTopic(current.id, editTopicInput(sending), baseRef.current));
    setPending(false);
    focusNext.current = "save";
    if (result.ok) {
      const next = result.value.topic;
      const fresh = toEditTopicValues(next);
      baseRef.current = next.updatedAt;
      setCurrent((c) => ({ ...c, ...next }));
      setBase(next.updatedAt);
      setValues((v) => (sameEditTopicValues(v, sending) ? fresh : v));
      setSaved(fresh);
      setConflict(null);
      setStatus(LOG_COPY.saved);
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
    if (error.code === "duplicate" && error.field === "name") {
      setDuplicate(error.topic);
      return showProblems({ name: error.message }, n);
    }
    if (error.code === "invalid" && isFieldOf(error.field, EDIT_TOPIC_FIELDS)) return showProblems({ [error.field]: error.message }, n);
    if (error.code === "not-found") return setFormError({ kind: "deleted", n });
    setFormError({ kind: "text", text: LOG_COPY.saveFailed, n });
  }

  // ---- Delete (the destructive Dialog)

  async function remove(): Promise<ConfirmOutcome> {
    handOverLogBanner(deletedText(current.name));
    let result: Awaited<ReturnType<typeof deleteTopic>> | undefined;
    try {
      result = await deleteTopic(current.id);
    } catch (error) {
      // Deleted: the router is already on its way to /log, so the Dialog stays busy.
      if (isNextNavigation(error)) return new Promise<ConfirmOutcome>(() => {});
    }
    takeLogBanner();
    if (result && typeof result === "object" && "ok" in result && !result.ok) {
      if (result.error.code === "not-found") {
        handOverLogBanner(LOG_COPY.alreadyDeleted);
        router.replace("/log");
        return null;
      }
      if (result.error.code === "signed-out") {
        save.markSignedOut();
        return null;
      }
    }
    return { error: LOG_COPY.deleteFailed };
  }

  const learned = current.nextRevision === null;
  const problemCount = Object.keys(errors).length;
  const notesLength = cleanNotes(values.notes).length;
  const dialogText = deleteDialog(current, current.weakAreaCount);

  return (
    <>
      <header className="grid gap-1.5">
        {/* tabIndex -1: focus moves here after client navigation and after loading the saved version. */}
        <h1 tabIndex={-1} className="type-display w-fit max-w-full [overflow-wrap:anywhere]">
          {current.name}
        </h1>
        <Facts
          facts={[
            { label: LOG_COPY.facts.firstLearned, value: formatDate(current.firstLearned) },
            { label: LOG_COPY.facts.stage, value: stageChip(current) },
            { label: LOG_COPY.facts.nextRevision, value: nextRevisionFact(current.nextRevision, today) },
            ...(current.source === "claude" ? [{ label: LOG_COPY.facts.addedBy, value: "Claude" }] : []),
          ]}
        />
      </header>

      <NoticeBanners banners={hidden ? [hidden] : []} />

      {/* ---- Revision */}
      <section aria-labelledby={id("revision-title")} className={CARD_STYLES}>
        <CardHead title={LOG_COPY.revisionCard} titleId={id("revision-title")} />
        <div className="grid justify-items-start gap-2 px-4 pb-4">
          {learned ? (
            <p className="type-body text-ink">{current.learnedOn ? learnedCardText(current.learnedOn) : LOG_COPY.learnedChip}</p>
          ) : (
            <DueText topic={current} today={today} className="type-body" />
          )}
          <p role="status" className={cn("type-small [overflow-wrap:anywhere] empty:sr-only", revisionLine?.tone === "danger" ? "text-danger" : "text-ink")}>
            {revisionLine && (
              <span key={revisionLine.n}>
                <WithNames text={revisionLine.text} names={revisionLine.names} />
              </span>
            )}
          </p>
          {revisionLine?.retry && (
            <InlineButton disabled={!canWrite} onClick={() => void bringBack()}>
              Try again
            </InlineButton>
          )}
          {learned ? (
            <button
              ref={reviseButton}
              type="button"
              disabled={!canWrite || bringingBack}
              aria-busy={bringingBack || undefined}
              onClick={() => void bringBack()}
              className={cn(buttonStyles.secondary, "w-full md:w-fit")}
            >
              {bringingBack && <Spinner />}
              {bringingBack ? LOG_COPY.saving : LOG_COPY.reviseAgain}
            </button>
          ) : (
            <button
              ref={recordButton}
              type="button"
              disabled={!canWrite}
              onClick={() => {
                setRevisionLine(null);
                setRecording(true);
              }}
              className={cn(buttonStyles.primary, "w-full md:w-fit")}
            >
              {LOG_COPY.record}
            </button>
          )}
        </div>
      </section>

      {/* ---- The form */}
      <form
        noValidate
        className="grid gap-5 lg:gap-6"
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
      >
        <section aria-labelledby={id("details-title")} className={CARD_STYLES}>
          <CardHead title={LOG_COPY.detailsCard} titleId={id("details-title")} />
          <div className="grid gap-5 px-4 pb-4 md:grid-cols-2 md:gap-x-4">
            <LogField
              id={id("name")}
              label={LOG_COPY.nameLabel}
              hint={`Up to ${LOG_LIMITS.name} characters.`}
              value={values.name}
              error={errors.name}
              errorExtra={
                duplicate && errors.name ? (
                  <Link href={`/log/${duplicate.id}`} aria-label={`Open ${duplicate.name}`} className={TEXT_LINK}>
                    Open it
                  </Link>
                ) : null
              }
              readOnly={readOnly}
              inputRef={ref("name")}
              className="md:col-span-2"
              onChange={(v) => set("name", v)}
              onBlur={() => blurCheck("name")}
            />
            <div className="md:col-span-2">
              <ItemPicker
                items={items}
                value={values.itemId}
                hint={LOG_COPY.itemHint}
                error={errors.itemId}
                disabled={readOnly}
                itemRef={ref("itemId")}
                onChange={(v) => set("itemId", v)}
              />
            </div>
            <LogField
              id={id("first")}
              label={LOG_COPY.firstLearnedLabel}
              hint="Changing it doesn't move the next revision."
              type="date"
              max={today}
              value={values.firstLearned}
              error={errors.firstLearned}
              readOnly={readOnly}
              inputRef={ref("firstLearned")}
              onChange={(v) => set("firstLearned", v)}
              onBlur={() => blurCheck("firstLearned")}
            />
            {!learned && (
              <LogField
                id={id("next")}
                label={LOG_COPY.facts.nextRevision}
                hint="Set by your results. Change it to move this revision to another day."
                type="date"
                min={today}
                value={values.nextRevision}
                error={errors.nextRevision}
                readOnly={readOnly}
                inputRef={ref("nextRevision")}
                onChange={(v) => set("nextRevision", v)}
                onBlur={() => blurCheck("nextRevision")}
              />
            )}
            <div className="grid min-w-0 content-start gap-1.5 md:col-span-2">
              <label htmlFor={id("confidence")} className="type-body-strong w-fit">
                Confidence<span className="font-normal text-muted"> (optional)</span>
              </label>
              <p id={id("confidence-hint")} className="type-small text-muted">
                How sure you feel, from 1 to 5.
              </p>
              <select
                ref={ref("confidence")}
                id={id("confidence")}
                value={values.confidence}
                disabled={readOnly}
                onChange={(e) => set("confidence", e.target.value)}
                aria-invalid={errors.confidence ? true : undefined}
                aria-describedby={describe(id("confidence-hint"), errors.confidence && id("confidence-error"))}
                className={cn(SELECT_STYLES, fieldBorder(errors.confidence), "md:max-w-[16rem] disabled:bg-sunk disabled:text-ink")}
              >
                {LOG_COPY.confidenceOptions.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
              {errors.confidence && (
                <p id={id("confidence-error")} className="type-small text-danger">
                  {errors.confidence}
                </p>
              )}
            </div>
            <div className="grid min-w-0 gap-1.5 md:col-span-2">
              <label htmlFor={id("notes")} className="type-body-strong w-fit">
                Notes<span className="font-normal text-muted"> (optional)</span>
              </label>
              <p id={id("notes-hint")} className="type-small text-muted">
                Anything worth keeping about this topic. Up to {LOG_LIMITS.notes.toLocaleString("en-GB")} characters.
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
              <p id={id("notes-count")} className={cn("type-num", notesLength > LOG_LIMITS.notes ? "text-danger" : "text-muted")}>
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
                {LOG_COPY.topicGone}{" "}
                <Link href="/log" className={TEXT_LINK}>
                  {LOG_COPY.goToLog}
                </Link>
              </>
            )}
          </p>
        )}

        {conflict && (
          <div className="grid gap-2 md:justify-items-start">
            <p key={conflict.n} id={id("conflict")} role="alert" className="type-small max-w-[34em] text-danger">
              This topic was changed in another tab, on another device or by a Claude session after you opened it, so your edits weren&apos;t saved. Copy
              anything you need, then load the saved version.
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
              {reloading ? "Loading…" : LOG_COPY.loadSaved}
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
            {pending ? LOG_COPY.saving : LOG_COPY.saveChanges}
          </button>
          <p role="status" className="type-small max-w-[34em] text-ink empty:sr-only">
            {status}
          </p>
        </div>
      </form>

      {/* ---- Revision history */}
      <section aria-labelledby={id("history-title")} className={CARD_STYLES}>
        <CardHead title={LOG_COPY.historyCard} titleId={id("history-title")} sub={LOG_COPY.historySub} />
        {current.revisions.length === 0 ? (
          <p className="type-small border-t border-line px-4 py-3 text-muted">{noRevisionsLine(current.nextRevision)}</p>
        ) : (
          <ol className="pb-2">
            {current.revisions.map((r, i) => {
              const h = historyRow(r);
              return (
                <li key={i} className="grid min-h-10 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 border-t border-line px-4 py-2">
                  <span className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
                    <span className="sr-only">{h.spoken}</span>
                    <span aria-hidden="true" className="type-body-strong">
                      {h.result}
                    </span>
                    {h.claude && <ClaudeChip />}
                  </span>
                  <span aria-hidden="true" className="type-num text-muted">
                    {h.date}
                  </span>
                  {h.note && (
                    <span aria-hidden="true" className="type-small col-span-2 whitespace-pre-line text-muted [overflow-wrap:anywhere]">
                      {h.note}
                    </span>
                  )}
                </li>
              );
            })}
          </ol>
        )}
        {current.revisionCount >= LOG_REVISIONS_MAX && <p className="type-small px-4 pb-3 text-warn">{LOG_COPY.historyLimitLine}</p>}
      </section>

      {/* ---- Delete */}
      <section aria-labelledby={id("delete-title")} className={CARD_STYLES}>
        <CardHead title={LOG_COPY.deleteCard} titleId={id("delete-title")} />
        <div className="grid justify-items-start gap-3 px-4 pb-4">
          <p className="type-small max-w-[34em] text-muted">{LOG_COPY.deleteText}</p>
          <button type="button" disabled={!canWrite} onClick={() => setDeleting(true)} className={buttonStyles.dangerSecondary}>
            {LOG_COPY.deleteCard}
          </button>
        </div>
      </section>

      {recording && (
        <RecordRevisionDialog topic={current} today={today} loadedUpdatedAt={base} onCancel={() => setRecording(false)} onDone={recorded} />
      )}

      {deleting && (
        <ConfirmDialog
          tone="danger"
          title={
            <>
              Delete <bdi>{current.name}</bdi>?
            </>
          }
          body={dialogText.body}
          confirmLabel={LOG_COPY.deleteButton}
          pendingLabel={LOG_COPY.deleting}
          onConfirm={remove}
          onClose={() => setDeleting(false)}
        />
      )}
    </>
  );
}
