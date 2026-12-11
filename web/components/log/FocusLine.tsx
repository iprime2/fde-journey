"use client";

// The current focus line on /log (design spec 13.4): "Current focus" and the text (or "Not set.")
// with "Edit" ("Set a focus" when empty), edited in place, not in a Dialog. Enter saves; Escape
// cancels and returns focus to the button. Not guarded by `updatedAt`: one line, the last save
// wins. A saved focus is announced ("Current focus saved." / "… cleared.") in a hidden polite region.
import { useEffect, useId, useRef, useState } from "react";
import { setCurrentFocus } from "@/app/actions/log";
import { checkFocus } from "@/lib/log";
import { LOG_COPY } from "@/lib/log-view";
import { cn } from "../cn";
import { INPUT_STYLES, fieldBorder } from "../form/fields";
import { callAction } from "../notices";
import { useHoldRefresh } from "../refreshHold";
import { useCanWrite, useSaveStatus } from "../save/SaveStatusProvider";
import { Spinner, buttonStyles } from "../ui";
import { describe } from "./parts";

export function FocusLine({ focus }: { focus: string | null }) {
  const baseId = useId();
  const id = (f: string) => `${baseId}-${f}`;
  const save = useSaveStatus();
  const canWrite = useCanWrite(false);
  // The focus as last saved here (a refresh brings the server's).
  const [source, setSource] = useState(focus);
  const [shown, setShown] = useState(focus);
  if (focus !== source) {
    setSource(focus);
    setShown(focus);
  }
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState("");
  // Edited and not saved yet: no quiet refresh (M13), which could fail into a full page load.
  useHoldRefresh(editing && value !== (shown ?? ""));
  const [error, setError] = useState<string | null>(null);
  const [failed, setFailed] = useState<number>(0);
  const [pending, setPending] = useState(false);
  const [announce, setAnnounce] = useState<{ text: string; n: number }>({ text: "", n: 0 });
  const editButton = useRef<HTMLButtonElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const focusAfter = useRef<"field" | "button" | null>(null);

  useEffect(() => {
    const target = focusAfter.current;
    if (!target) return;
    focusAfter.current = null;
    if (target === "field") {
      field.current?.focus();
      field.current?.select();
    } else editButton.current?.focus();
  });

  function startEdit() {
    setValue(shown ?? "");
    setError(null);
    setFailed(0);
    setEditing(true);
    focusAfter.current = "field";
  }

  function cancel() {
    if (pending) return;
    setEditing(false);
    setError(null);
    setFailed(0);
    focusAfter.current = "button";
  }

  async function submit() {
    if (pending || !canWrite) return;
    setFailed(0);
    const check = checkFocus(value);
    if (!check.ok) {
      setError(check.message);
      field.current?.focus();
      return;
    }
    setError(null);
    setPending(true);
    const result = await callAction(() => setCurrentFocus(value));
    setPending(false);
    if (result.ok) {
      const saved = result.value.currentFocus;
      setShown(saved);
      setEditing(false);
      setAnnounce((a) => ({ text: saved ? LOG_COPY.focusSaved : LOG_COPY.focusCleared, n: a.n + 1 }));
      focusAfter.current = "button";
      return;
    }
    if (result.error.code === "signed-out") {
      save.markSignedOut();
      return;
    }
    if (result.error.code === "invalid" && result.error.field === "focus") {
      setError(result.error.message);
      field.current?.focus();
      return;
    }
    setFailed((f) => f + 1);
  }

  return (
    <div className="grid gap-1">
      {editing ? (
        <form
          noValidate
          className="grid max-w-[34em] gap-1.5"
          onSubmit={(e) => {
            e.preventDefault();
            void submit();
          }}
        >
          <label htmlFor={id("field")} className="type-body-strong w-fit">
            Current focus<span className="font-normal text-muted"> (optional)</span>
          </label>
          <p id={id("hint")} className="type-small text-muted">
            {LOG_COPY.focusHint}
          </p>
          <input
            ref={field}
            id={id("field")}
            type="text"
            autoComplete="off"
            value={value}
            readOnly={save.signedOut || pending}
            onChange={(e) => {
              setValue(e.target.value);
              if (error) setError(checkFocus(e.target.value).ok ? null : error);
            }}
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                e.preventDefault();
                cancel();
              }
            }}
            aria-invalid={error ? true : undefined}
            aria-describedby={describe(id("hint"), error && id("error"))}
            className={cn(INPUT_STYLES, fieldBorder(error))}
          />
          {error && (
            <p id={id("error")} className="type-small text-danger">
              {error}
            </p>
          )}
          <div className="mt-1 flex flex-wrap gap-2">
            <button type="submit" disabled={!canWrite || pending} aria-busy={pending || undefined} className={buttonStyles.primarySm}>
              {pending && <Spinner />}
              {pending ? LOG_COPY.saving : LOG_COPY.focusSave}
            </button>
            <button type="button" disabled={pending} onClick={cancel} className={buttonStyles.secondarySm}>
              {LOG_COPY.cancel}
            </button>
          </div>
          {failed > 0 && (
            <p key={failed} role="alert" className="type-small text-danger">
              {LOG_COPY.focusFailed}
            </p>
          )}
        </form>
      ) : (
        // Below md the button goes under the text; from md it sits at the end of the line.
        <div className="grid justify-items-start gap-1.5 md:flex md:items-center md:gap-x-3">
          <div className="flex min-w-0 flex-wrap items-baseline gap-x-1.5 md:flex-1">
            <span className="type-label text-muted">{LOG_COPY.focusLabel}</span>
            {shown ? (
              <span className="type-body max-w-[34em] text-ink [overflow-wrap:anywhere]">{shown}</span>
            ) : (
              <span className="type-body text-muted">{LOG_COPY.focusNotSet}</span>
            )}
          </div>
          <button
            ref={editButton}
            type="button"
            onClick={startEdit}
            disabled={save.signedOut}
            aria-label={shown ? "Edit current focus" : undefined}
            className={buttonStyles.secondarySm}
          >
            {shown ? LOG_COPY.focusEdit : LOG_COPY.focusSet}
          </button>
        </div>
      )}
      <p role="status" aria-live="polite" className="sr-only">
        <span key={announce.n}>{announce.text}</span>
      </p>
    </div>
  );
}
