"use client";

// Settings: the "Weekly goal" card (M5b, design spec 10.10.2). An optional number of items to mark
// done each week, 1 to 50. It renders on the server with the saved goal, so it has no loading state
// of its own (the page's CardsSkeleton covers it). The card checks the field first
// (lib/weekly-goal-card.ts) and sends a number; the server checks again (setWeeklyGoal).
//
// Results go in the card's own status line (role="status", empty until the person acts) and an
// error line under the field (role="alert"), not the page banners, which are off screen at 390 px.
// Focus: after Save, back on "Save goal"; after Turn off, the card's h2 (the button is gone); after
// an error, the field (or "Turn off goal" when turning off failed).
//
// Arriving from Insights (`/settings#weekly-goal`) scrolls the card into view and focuses its h2,
// also on a return visit, when Cache Components shows the kept page again (its effects run again),
// and when the cards stream in after the navigation (the hash target didn't exist yet when the
// browser and Next looked for it). Once per history entry: Back to it doesn't do it again.
import { useEffect, useId, useRef, useState } from "react";
import { setWeeklyGoal } from "@/app/actions/settings";
import { GOAL_COPY, WEEKLY_GOAL_ANCHOR, checkGoalText, goalChip, savedLine, turnOffFailedLine } from "@/lib/weekly-goal-card";
import type { WeeklyGoal } from "@/lib/weekly-goal";
import { CARD_STYLES } from "../Card";
import { cn } from "../cn";
import { callAction } from "../notices";
import { useHoldRefresh } from "../refreshHold";
import { useCanWrite, useSaveStatus } from "../save/SaveStatusProvider";
import { Spinner, StatusChip, buttonStyles } from "../ui";
import { useHashArrival } from "./useHashArrival";

type Busy = "save" | "off" | null;
type FocusTarget = "field" | "save" | "off" | "heading";

interface FieldError {
  message: string;
  /** A check error (the field's fault): `aria-invalid` and the danger border. Not for a failed connection. */
  invalid: boolean;
  /** A new key per error, so the alert is announced again even when the words repeat. */
  key: number;
}

const goalText = (goal: WeeklyGoal) => (goal === null ? "" : String(goal));

export function WeeklyGoalCard({ initial }: { initial: WeeklyGoal }) {
  const titleId = useId();
  const introId = useId();
  const fieldId = useId();
  const hintId = useId();
  const errorId = useId();
  const root = useRef<HTMLElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const saveButton = useRef<HTMLButtonElement>(null);
  const offButton = useRef<HTMLButtonElement>(null);
  const save = useSaveStatus();
  const canWrite = useCanWrite(false);

  const [saved, setSaved] = useState<WeeklyGoal>(initial);
  const [text, setText] = useState(goalText(initial));
  const [busy, setBusy] = useState<Busy>(null);
  const [status, setStatus] = useState("");
  const [error, setErrorState] = useState<FieldError | null>(null);
  const errorCount = useRef(0);
  const setError = (message: string, invalid: boolean) => setErrorState({ message, invalid, key: ++errorCount.current });

  // A new saved goal from the server (a refresh after a save elsewhere) replaces the card's copy;
  // the field follows it unless the person has typed something else.
  const [seen, setSeen] = useState(initial);
  if (initial !== seen) {
    setSeen(initial);
    setSaved(initial);
    if (busy === null && text.trim() === goalText(saved)) setText(goalText(initial));
  }
  // Typed and not saved yet: no quiet refresh (M13), which could fail into a full page load.
  useHoldRefresh(text.trim() !== goalText(saved));

  // ---- Focus: set the target, then the next commit moves it (a button is enabled, or appears, only then).
  const pendingFocus = useRef<FocusTarget | null>(null);
  useEffect(() => {
    const target = pendingFocus.current;
    if (!target || busy !== null) return;
    pendingFocus.current = null;
    const el = { field: field.current, save: saveButton.current, off: offButton.current, heading: heading.current }[target];
    // A disabled control can't take focus (offline, or signed out mid-action), and focus must never
    // drop to the page: the heading instead.
    const usable = el && !(el instanceof HTMLButtonElement || el instanceof HTMLInputElement ? el.disabled : false);
    (usable ? el : heading.current)?.focus();
  });

  // ---- Arriving at /settings#weekly-goal (see the top of this file).
  useHashArrival(WEEKLY_GOAL_ANCHOR, root, heading);

  // ---- Actions

  function begin(kind: Exclude<Busy, null>) {
    setBusy(kind);
    setStatus("");
    setErrorState(null);
  }

  function end(focus: FocusTarget) {
    pendingFocus.current = focus;
    setBusy(null);
  }

  async function submit() {
    if (busy !== null || !canWrite) return;
    const check = checkGoalText(text);
    if (!check.ok) {
      setStatus("");
      setError(check.message, true);
      field.current?.focus();
      return;
    }
    begin("save");
    const result = await callAction(() => setWeeklyGoal(check.goal));
    if (result.ok) {
      const goal = result.value.weeklyGoal;
      setSaved(goal);
      setText(goalText(goal));
      setStatus(goal === null ? GOAL_COPY.turnedOff : savedLine(goal));
      end("save");
      return;
    }
    if (result.error.code === "signed-out") {
      save.markSignedOut();
    } else if (result.error.code === "invalid") {
      setError(result.error.message, true);
    } else {
      // The typed value stays.
      setError(GOAL_COPY.saveFailed, false);
    }
    end("field");
  }

  async function turnOff() {
    if (busy !== null || !canWrite || saved === null) return;
    const before = saved;
    begin("off");
    const result = await callAction(() => setWeeklyGoal(null));
    if (result.ok && result.value.weeklyGoal === null) {
      setSaved(null);
      setText("");
      setStatus(GOAL_COPY.turnedOff);
      end("heading");
      return;
    }
    if (!result.ok && result.error.code === "signed-out") save.markSignedOut();
    else setError(turnOffFailedLine(before), false);
    end("off");
  }

  // ---- Rendering

  const invalid = error?.invalid ?? false;
  return (
    // A fixed id is safe here: only Settings renders this card, once. It is the anchor Insights links to.
    <section ref={root} id={WEEKLY_GOAL_ANCHOR} aria-labelledby={titleId} className={cn(CARD_STYLES, "scroll-mt-4")}>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3.5">
        <div className="min-w-0 flex-[1_1_220px]">
          <h2 ref={heading} id={titleId} tabIndex={-1} className="type-title w-fit [overflow-wrap:anywhere]">
            {GOAL_COPY.title}
          </h2>
        </div>
        <div className="flex items-center gap-3 self-start whitespace-nowrap">
          <StatusChip chip={goalChip(saved)} />
        </div>
      </div>
      <form
        noValidate
        className="grid justify-items-start gap-3 px-4 pb-4"
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
      >
        <p id={introId} className="type-small max-w-[34em] text-muted">
          {GOAL_COPY.intro}
        </p>
        <div className="grid max-w-full gap-1.5">
          <label htmlFor={fieldId} className="type-body-strong w-fit">
            {GOAL_COPY.label}
          </label>
          <p id={hintId} className="type-small text-muted">
            {GOAL_COPY.hint}
          </p>
          <div className="flex flex-wrap items-start gap-2">
            <input
              ref={field}
              id={fieldId}
              type="text"
              inputMode="numeric"
              autoComplete="off"
              enterKeyHint="done"
              value={text}
              onChange={(e) => setText(e.target.value)}
              disabled={busy !== null}
              aria-invalid={invalid || undefined}
              aria-describedby={cn(introId, hintId, error && errorId)}
              className={cn("type-input h-11 w-24 rounded-md border bg-surface px-3 text-ink", invalid ? "border-danger" : "border-line-strong")}
            />
            <button
              ref={saveButton}
              type="submit"
              disabled={!canWrite || busy !== null}
              aria-busy={busy === "save" || undefined}
              className={buttonStyles.secondary}
            >
              {busy === "save" && <Spinner />}
              {busy === "save" ? GOAL_COPY.saving : GOAL_COPY.save}
            </button>
            {saved !== null && (
              <button
                ref={offButton}
                type="button"
                onClick={() => void turnOff()}
                disabled={!canWrite || busy !== null}
                aria-busy={busy === "off" || undefined}
                className={buttonStyles.ghost}
              >
                {busy === "off" && <Spinner />}
                {busy === "off" ? GOAL_COPY.turningOff : GOAL_COPY.turnOff}
              </button>
            )}
          </div>
          {error && (
            <p key={error.key} id={errorId} role="alert" className="type-small max-w-[34em] text-danger">
              {error.message}
            </p>
          )}
        </div>
        {/* Empty until the person acts. `empty:sr-only`, not `empty:hidden`: it takes no room in the
            grid but stays in the accessibility tree, so screen readers announce what fills it. */}
        <p role="status" className="type-small max-w-[34em] text-ink empty:sr-only">
          {status}
        </p>
      </form>
    </section>
  );
}
