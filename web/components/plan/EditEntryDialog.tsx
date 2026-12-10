"use client";

// The Edit Dialog (design spec 15.6): the shared Dialog box in its form variant (not destructive: a
// click on the backdrop does nothing; Escape cancels unless a save is on its way). Mount it only
// while it is open.
//
// - Fields: "Task" (tasks only), "Day" (Any day, Monday … Sunday of the entry's week) and "Note".
//   Field problems go under their fields with "Fix the 1 problem above, then save again.", and focus
//   moves to the first.
// - "Remove from plan" under a divider: two deliberate taps (Edit, then Remove), so no second
//   confirmation. Removing an item entry never unticks the item.
// - The stale-tab guard (`updatedAt`): a `conflict` keeps the values and offers "Load the saved
//   version", which fills the fields with the saved entry once the fresh week has arrived.
// - Outcomes that close it go to `onDone`; the page announces them and moves focus.
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { removePlanEntry, updatePlanEntry } from "@/app/actions/plan";
import { fixProblemsLine } from "@/lib/log-view";
import { PLAN_LIMITS, PLAN_MESSAGES, type PlanDay, type PlanEntryView, type PlanWeekView, checkTaskText, dayOptions, planTextLength } from "@/lib/plan";
import { PLAN_COPY, editSub, entryTitle, noteCounter } from "@/lib/plan-view";
import { cn } from "../cn";
import { INPUT_STYLES, SELECT_STYLES, TEXTAREA_STYLES, fieldBorder } from "../form/fields";
import { describe } from "../log/parts";
import { callAction } from "../notices";
import { useCanWrite, useSaveStatus } from "../save/SaveStatusProvider";
import { Spinner, buttonStyles } from "../ui";

export type EditOutcome =
  | { kind: "saved"; entry: PlanEntryView; changed: boolean }
  | { kind: "removed" }
  | { kind: "gone"; message: string }
  | { kind: "signed-out" };

type Field = "text" | "day" | "note";
const FIELDS: readonly Field[] = ["text", "day", "note"];
type Problems = Partial<Record<Field, string>>;

interface Values {
  text: string;
  day: string;
  note: string;
}

const valuesOf = (e: PlanEntryView): Values => ({
  text: e.kind === "task" ? (e.title ?? "") : "",
  day: e.day === null ? "" : String(e.day),
  note: e.note ?? "",
});

type FormError = { kind: "fields"; n: number } | { kind: "text"; text: string; n: number } | { kind: "conflict"; n: number } | { kind: "loaded"; n: number };

export function EditEntryDialog({
  entry,
  view,
  onCancel,
  onDone,
}: {
  /** The entry as the page shows it now (the fresh copy after a refresh). */
  entry: PlanEntryView;
  view: Pick<PlanWeekView, "today">;
  onCancel(): void;
  onDone(outcome: EditOutcome): void;
}) {
  const baseId = useId();
  const id = (f: string) => `${baseId}-${f}`;
  const router = useRouter();
  const save = useSaveStatus();
  const canWrite = useCanWrite(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const controls = useRef<Partial<Record<Field | "save" | "remove" | "cancel" | "load", HTMLElement | null>>>({});
  const isTask = entry.kind === "task";
  const [values, setValues] = useState<Values>(() => valuesOf(entry));
  const [loadedUpdatedAt, setLoadedUpdatedAt] = useState(entry.updatedAt);
  const [errors, setErrors] = useState<Problems>({});
  const [formError, setFormError] = useState<FormError | null>(null);
  const [pending, setPending] = useState<"save" | "remove" | null>(null);
  const [wantSaved, setWantSaved] = useState(false);
  const focusNext = useRef<Field | "save" | "remove" | "cancel" | "load" | null>(null);
  const title = entryTitle(entry);

  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    const active = document.activeElement;
    if (active instanceof HTMLElement && !d.contains(active)) opener.current = active;
    if (!d.open) d.showModal();
    controls.current[isTask ? "text" : "day"]?.focus();
    return () => {
      if (d.open) d.close();
    };
  }, [isTask]);

  useEffect(() => {
    const target = focusNext.current;
    if (!target) return;
    focusNext.current = null;
    controls.current[target]?.focus();
  });

  // "Load the saved version": the fresh entry arrives with the refresh started on the conflict.
  if (wantSaved && entry.updatedAt !== loadedUpdatedAt) {
    setWantSaved(false);
    setValues(valuesOf(entry));
    setLoadedUpdatedAt(entry.updatedAt);
    setErrors({});
    setFormError({ kind: "loaded", n: (formError?.n ?? 0) + 1 });
  }

  function close() {
    dialog.current?.close();
  }

  function cancel() {
    if (pending) return;
    close();
    if (opener.current?.isConnected) opener.current.focus();
    onCancel();
  }

  function set<K extends keyof Values>(field: K, value: Values[K]) {
    setValues((v) => ({ ...v, [field]: value }));
    if (errors[field]) setErrors((e) => ({ ...e, [field]: undefined }));
  }

  function problemsOf(v: Values): Problems {
    const out: Problems = {};
    if (isTask) {
      const t = checkTaskText(v.text);
      if (!t.ok) out.text = t.message;
    }
    // Measured as the server measures it (after its one-line clean-up), so it never refuses what saving accepts.
    const noteLength = planTextLength(v.note);
    if (noteLength > PLAN_LIMITS.note) out.note = PLAN_MESSAGES.noteLength(noteLength);
    return out;
  }

  function showProblems(problems: Problems, n: number) {
    setErrors(problems);
    setFormError({ kind: "fields", n });
    focusNext.current = FIELDS.find((f) => problems[f]) ?? "save";
  }

  /** Answers both buttons share. Returns true when handled. */
  function common(code: string, message: string, n: number): boolean {
    if (code === "signed-out") {
      close();
      if (opener.current?.isConnected) opener.current.focus();
      save.markSignedOut();
      onDone({ kind: "signed-out" });
      return true;
    }
    if (code === "not-found") {
      close();
      onDone({ kind: "gone", message: PLAN_MESSAGES.notFound });
      return true;
    }
    if (code === "past") {
      setFormError({ kind: "text", text: message, n });
      focusNext.current = "cancel";
      return true;
    }
    return false;
  }

  async function submit() {
    if (pending || !canWrite) return;
    const n = (formError?.n ?? 0) + 1;
    setFormError(null);
    const problems = problemsOf(values);
    if (Object.keys(problems).length > 0) return showProblems(problems, n);
    setErrors({});
    setPending("save");
    const input = {
      day: values.day === "" ? null : Number(values.day),
      note: values.note,
      ...(isTask ? { text: values.text } : {}),
    };
    const result = await callAction(() => updatePlanEntry(entry.id, input, loadedUpdatedAt));
    setPending(null);
    if (result.ok) {
      close();
      onDone({
        kind: "saved",
        entry: result.value.entry,
        changed: result.value.changed,
      });
      return;
    }
    const error = result.error;
    if (common(error.code, error.message, n)) return;
    if (error.code === "conflict") {
      setFormError({ kind: "conflict", n });
      focusNext.current = "load";
      // The saved version, for "Load the saved version".
      router.refresh();
      return;
    }
    if (error.code === "invalid" && (error.field === "text" || error.field === "day" || error.field === "note"))
      return showProblems({ [error.field]: error.message }, n);
    focusNext.current = "save";
    setFormError({
      kind: "text",
      text: error.code === "invalid" ? error.message : PLAN_COPY.saveFailed,
      n,
    });
  }

  async function remove() {
    if (pending || !canWrite) return;
    const n = (formError?.n ?? 0) + 1;
    setFormError(null);
    setPending("remove");
    const result = await callAction(() => removePlanEntry(entry.id));
    setPending(null);
    if (result.ok) {
      close();
      onDone({ kind: "removed" });
      return;
    }
    if (common(result.error.code, result.error.message, n)) return;
    focusNext.current = "remove";
    setFormError({ kind: "text", text: PLAN_COPY.removeFailed, n });
  }

  function loadSaved() {
    if (entry.updatedAt !== loadedUpdatedAt) {
      setValues(valuesOf(entry));
      setLoadedUpdatedAt(entry.updatedAt);
      setErrors({});
      setFormError({ kind: "loaded", n: (formError?.n ?? 0) + 1 });
      focusNext.current = isTask ? "text" : "day";
      return;
    }
    setWantSaved(true);
    router.refresh();
  }

  const problemCount = Object.values(errors).filter(Boolean).length;
  const noteLength = planTextLength(values.note);
  const options = dayOptions(entry.week, view.today);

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
          {PLAN_COPY.editTitle}
        </h2>
        <p id={id("sub")} className="type-small text-muted [overflow-wrap:anywhere]">
          <bdi>{title}</bdi>
          {editSub(entry).slice(title.length)}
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
        {isTask && (
          <div className="grid min-w-0 gap-1.5">
            <label htmlFor={id("text")} className="type-body-strong w-fit">
              {PLAN_COPY.taskLabel}
            </label>
            <p id={id("text-hint")} className="type-small text-muted">
              {PLAN_COPY.taskHint}
            </p>
            <input
              ref={(el) => {
                controls.current.text = el;
              }}
              id={id("text")}
              type="text"
              autoComplete="off"
              dir="auto"
              value={values.text}
              readOnly={pending !== null}
              onChange={(e) => set("text", e.target.value)}
              aria-invalid={errors.text ? true : undefined}
              aria-describedby={describe(id("text-hint"), errors.text && id("text-error"))}
              className={cn(INPUT_STYLES, fieldBorder(errors.text))}
            />
            {errors.text && (
              <p id={id("text-error")} className="type-small text-danger [overflow-wrap:anywhere]">
                {errors.text}
              </p>
            )}
          </div>
        )}

        <div className="grid min-w-0 gap-1.5">
          <label htmlFor={id("day")} className="type-body-strong w-fit">
            {PLAN_COPY.dayLabel}
          </label>
          <select
            ref={(el) => {
              controls.current.day = el;
            }}
            id={id("day")}
            value={values.day}
            disabled={pending !== null}
            onChange={(e) => set("day", e.target.value)}
            aria-invalid={errors.day ? true : undefined}
            aria-describedby={errors.day ? id("day-error") : undefined}
            className={cn(SELECT_STYLES, fieldBorder(errors.day))}
          >
            {options.map((o) => (
              <option key={o.value ?? "any"} value={o.value === null ? "" : String(o.value as PlanDay)}>
                {o.label}
              </option>
            ))}
          </select>
          {errors.day && (
            <p id={id("day-error")} className="type-small text-danger">
              {errors.day}
            </p>
          )}
        </div>

        <div className="grid min-w-0 gap-1.5">
          <label htmlFor={id("note")} className="type-body-strong w-fit">
            {PLAN_COPY.noteLabel}
            <span className="font-normal text-muted"> (optional)</span>
          </label>
          <p id={id("note-hint")} className="type-small text-muted">
            {PLAN_COPY.noteHint}
          </p>
          <textarea
            ref={(el) => {
              controls.current.note = el;
            }}
            id={id("note")}
            rows={3}
            dir="auto"
            value={values.note}
            readOnly={pending !== null}
            onChange={(e) => set("note", e.target.value)}
            aria-invalid={errors.note ? true : undefined}
            aria-describedby={describe(id("note-hint"), id("note-count"), errors.note && id("note-error"))}
            className={cn(TEXTAREA_STYLES, "min-h-[96px]", fieldBorder(errors.note))}
          />
          <p id={id("note-count")} className={cn("type-small type-num", noteLength > PLAN_LIMITS.note ? "text-danger" : "text-muted")}>
            {noteCounter(noteLength)}
          </p>
          {errors.note && (
            <p id={id("note-error")} className="type-small text-danger [overflow-wrap:anywhere]">
              {errors.note}
            </p>
          )}
        </div>

        {formError && (formError.kind !== "fields" || problemCount > 0) && (
          <div
            key={formError.n}
            role={formError.kind === "loaded" ? "status" : "alert"}
            className={cn(
              "type-small rounded-md px-3.5 py-2.5 [overflow-wrap:anywhere]",
              formError.kind === "loaded" ? "bg-sunk text-ink" : "bg-danger-soft text-danger",
            )}
          >
            {formError.kind === "fields" && fixProblemsLine(problemCount)}
            {formError.kind === "text" && formError.text}
            {formError.kind === "loaded" && PLAN_COPY.loadedSaved}
            {formError.kind === "conflict" && (
              <>
                {PLAN_MESSAGES.conflict}{" "}
                <button
                  ref={(el) => {
                    controls.current.load = el;
                  }}
                  type="button"
                  onClick={loadSaved}
                  className="inline-flex min-h-11 items-center font-semibold underline underline-offset-2"
                >
                  {PLAN_COPY.loadSaved}
                </button>
              </>
            )}
          </div>
        )}

        <div className="grid gap-2 md:flex md:justify-end">
          <button
            ref={(el) => {
              controls.current.cancel = el;
            }}
            type="button"
            onClick={cancel}
            disabled={pending !== null}
            className={cn(buttonStyles.secondary, "w-full md:w-auto")}
          >
            {PLAN_COPY.cancel}
          </button>
          <button
            ref={(el) => {
              controls.current.save = el;
            }}
            type="submit"
            disabled={!canWrite || pending !== null}
            aria-busy={pending === "save" || undefined}
            className={cn(buttonStyles.primary, "w-full md:w-auto")}
          >
            {pending === "save" && <Spinner />}
            {pending === "save" ? PLAN_COPY.saving : PLAN_COPY.save}
          </button>
        </div>
      </form>
      <div className="mt-5 grid gap-2 border-t border-line pt-5">
        <button
          ref={(el) => {
            controls.current.remove = el;
          }}
          type="button"
          onClick={() => void remove()}
          disabled={!canWrite || pending !== null}
          aria-busy={pending === "remove" || undefined}
          aria-describedby={id("remove-line")}
          className={cn(buttonStyles.dangerSecondary, "w-full md:w-fit")}
        >
          {pending === "remove" && <Spinner />}
          {pending === "remove" ? PLAN_COPY.removing : PLAN_COPY.remove}
        </button>
        <p id={id("remove-line")} className="type-small text-muted">
          {isTask ? PLAN_COPY.removeTaskLine : PLAN_COPY.removeItemLine}
        </p>
      </div>
    </dialog>
  );
}
