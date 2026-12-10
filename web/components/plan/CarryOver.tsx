"use client";

// Carry-over (design spec 15.8): on the current week, when last week has unfinished entries and the
// person hasn't answered for this week, an info banner asks "3 entries from last week aren't done.
// Move them to this week?" with "Move them", "Choose…" (not for a single entry) and "Not now".
// Nothing moves by itself. The page hides the banner while offline, read-only or signed out.
//
// - Move them: every entry that can move becomes a new entry this week (day cleared, note kept);
//   the result goes in the page's result banner and focus moves to "Any day this week".
// - Choose…: a form-variant Dialog with one checkbox per entry, all ticked at first; an entry whose
//   item was planned this week meanwhile is listed unticked and disabled, "Already planned this week".
// - Not now: the banner goes for this week, on every device. Focus moves to "Plan something".
// - A press after the person's Monday midnight (the page still shows the week that ended): the
//   server refuses it and nothing changes; the page says so and loads the new week (onWeekTurned),
//   whose own banner then asks about the week that just ended.
import { useEffect, useId, useRef, useState } from "react";
import { moveCarryOver } from "@/app/actions/plan";
import type { ActionResult } from "@/lib/action-result";
import type { PlanCarryOver } from "@/lib/plan";
import {
  PLAN_COPY,
  carryBannerText,
  carryMoveLabel,
  carryResultText,
  chooseButtonLabel,
  chooseRows,
  entryPlace,
  entryTitle,
  isWeekTurned,
  roomError,
  roomLine,
} from "@/lib/plan-view";
import { cn } from "../cn";
import { CheckIcon } from "../icons";
import { callAction, useNotices } from "../notices";
import { useSaveStatus } from "../save/SaveStatusProvider";
import { Spinner, buttonStyles } from "../ui";

const INLINE_BUTTON = "inline-flex min-h-11 items-center underline underline-offset-2 disabled:cursor-not-allowed disabled:opacity-50";

type Moved = ActionResult<{
  week: string;
  moved: unknown[];
  skipped: number;
  overLimit: number;
}>;

export function CarryOverBanner({
  week,
  carryOver,
  room,
  onMoved,
  onNotNow,
  onWeekTurned,
  answer,
}: {
  /** The week the page shows (this week when it loaded): a move once that week has ended is refused. */
  week: string;
  carryOver: PlanCarryOver;
  /** How many more entries this week can hold. */
  room: number;
  onMoved(resultText: string): void;
  onNotNow(): void;
  /** The server refused the press because the week has turned: nothing changed; the page loads the new week. */
  onWeekTurned(): void;
  answer(): Promise<ActionResult<{ week: string }>>;
}) {
  const notices = useNotices();
  const save = useSaveStatus();
  const [pending, setPending] = useState<"move" | "not-now" | null>(null);
  const [choosing, setChoosing] = useState(false);
  const chooseButton = useRef<HTMLButtonElement>(null);
  const one = carryOver.count === 1;

  /** A move's answer; true when it moved (the banner goes with the fresh week). */
  function settle(result: Moved): boolean {
    if (result.ok) {
      onMoved(
        carryResultText({
          moved: result.value.moved.length,
          skipped: result.value.skipped,
          overLimit: result.value.overLimit,
        }),
      );
      return true;
    }
    if (result.error.code === "signed-out") save.markSignedOut();
    else if (isWeekTurned(result.error)) onWeekTurned();
    else notices.error(result.error.code === "failed" ? PLAN_COPY.moveFailed : result.error.message);
    return false;
  }

  async function moveAll() {
    if (pending) return;
    setPending("move");
    const result = await callAction(() => moveCarryOver(week, "all"));
    setPending(null);
    settle(result);
  }

  async function notNow() {
    if (pending) return;
    setPending("not-now");
    const result = await answer();
    setPending(null);
    if (result.ok) return onNotNow();
    if (result.error.code === "signed-out") save.markSignedOut();
    else if (isWeekTurned(result.error)) onWeekTurned();
    else notices.error(result.error.code === "failed" ? PLAN_COPY.notNowFailed : result.error.message);
  }

  return (
    <>
      <div role="status" className="type-small rounded-md bg-sunk px-3.5 py-2.5 text-ink [overflow-wrap:anywhere]">
        {carryBannerText(carryOver.count)}
        <span className="flex flex-wrap gap-x-4 md:ml-2 md:inline-flex">
          <button
            type="button"
            disabled={pending !== null}
            aria-busy={pending === "move" || undefined}
            onClick={() => void moveAll()}
            className={cn(INLINE_BUTTON, "font-semibold")}
          >
            {pending === "move" ? PLAN_COPY.moving : carryMoveLabel(carryOver.count)}
          </button>
          {!one && (
            <button
              ref={chooseButton}
              type="button"
              disabled={pending !== null}
              aria-label={PLAN_COPY.chooseName}
              onClick={() => setChoosing(true)}
              className={INLINE_BUTTON}
            >
              {PLAN_COPY.choose}
            </button>
          )}
          <button type="button" disabled={pending !== null} onClick={() => void notNow()} className={INLINE_BUTTON}>
            {PLAN_COPY.notNow}
          </button>
        </span>
      </div>
      {/* Outside the status region, so the Dialog's changes aren't read as banner updates. */}
      {choosing && (
        <ChooseDialog
          carryOver={carryOver}
          room={room}
          onCancel={() => {
            setChoosing(false);
            chooseButton.current?.focus();
          }}
          onMove={async (ids) => {
            const result = await callAction(() => moveCarryOver(week, ids));
            if (result.ok) {
              // After the Dialog has closed (closing a modal dialog puts focus back where it was).
              return () => {
                setChoosing(false);
                settle(result);
              };
            }
            if (result.error.code === "signed-out") {
              return () => {
                setChoosing(false);
                save.markSignedOut();
                chooseButton.current?.focus();
              };
            }
            if (isWeekTurned(result.error)) {
              return () => {
                setChoosing(false);
                onWeekTurned();
              };
            }
            return result.error.code === "failed" ? PLAN_COPY.chooseFailed : result.error.message;
          }}
        />
      )}
    </>
  );
}

function ChooseDialog({
  carryOver,
  room,
  onCancel,
  onMove,
}: {
  carryOver: PlanCarryOver;
  room: number;
  onCancel(): void;
  /** Moves the ticked entries; returns the error line's text, or what to do once the Dialog has closed. */
  onMove(ids: string[]): Promise<string | (() => void)>;
}) {
  const baseId = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const first = useRef<HTMLInputElement>(null);
  const moveButton = useRef<HTMLButtonElement>(null);
  // Entries that can move, all ticked at first; those planned this week meanwhile are listed disabled.
  const rows = chooseRows(carryOver);
  const firstMovable = rows.find((r) => !r.planned)?.entry.id;
  const [ticked, setTicked] = useState<ReadonlySet<string>>(() => new Set(carryOver.entries.map((e) => e.id)));
  // Only entries that can still move count (a refresh can turn one into "Already planned this week").
  const chosen = carryOver.entries.filter((e) => ticked.has(e.id)).map((e) => e.id);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<{ text: string; n: number } | null>(null);

  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (!d.open) d.showModal();
    first.current?.focus();
    return () => {
      if (d.open) d.close();
    };
  }, []);

  function cancel() {
    if (pending) return;
    dialog.current?.close();
    onCancel();
  }

  async function submit() {
    if (pending) return;
    const n = (error?.n ?? 0) + 1;
    if (chosen.length === 0) return setError({ text: PLAN_COPY.tickOne, n });
    if (chosen.length > room) return setError({ text: roomError(room, chosen.length), n });
    setError(null);
    setPending(true);
    const answer = await onMove(chosen);
    setPending(false);
    if (typeof answer === "function") {
      dialog.current?.close();
      answer();
      return;
    }
    setError({ text: answer, n });
    moveButton.current?.focus();
  }

  const room_ = roomLine(room, chosen.length);

  return (
    <dialog
      ref={dialog}
      aria-labelledby={`${baseId}-title`}
      aria-describedby={`${baseId}-body`}
      onCancel={(e) => {
        e.preventDefault();
        cancel();
      }}
      className="dialog m-auto max-h-[calc(100dvh-32px)] w-[min(440px,calc(100%-32px))] max-w-none overflow-y-auto rounded-lg border border-line bg-surface p-5 text-ink shadow-overlay md:p-6"
    >
      <h2 id={`${baseId}-title`} className="type-title">
        {PLAN_COPY.chooseTitle}
      </h2>
      <p id={`${baseId}-body`} className="type-small mt-1 text-muted">
        {PLAN_COPY.chooseBody}
      </p>
      <form
        noValidate
        className="mt-4 grid gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
      >
        <fieldset className="grid min-w-0 gap-1">
          <legend className="type-body-strong mb-1">{PLAN_COPY.chooseLegend}</legend>
          {rows.map(({ entry: e, planned }) => {
            const boxId = `${baseId}-entry-${e.id}`;
            const title = entryTitle(e);
            return (
              <label
                key={e.id}
                htmlFor={boxId}
                className={cn("grid grid-cols-[44px_minmax(0,1fr)] items-start", planned ? "cursor-not-allowed" : "cursor-pointer")}
              >
                <span className="relative grid size-11 place-items-center">
                  <input
                    ref={e.id === firstMovable ? first : undefined}
                    id={boxId}
                    type="checkbox"
                    className="tick peer"
                    checked={!planned && ticked.has(e.id)}
                    disabled={pending || planned}
                    onChange={(ev) =>
                      setTicked((t) => {
                        const next = new Set(t);
                        if (ev.target.checked) next.add(e.id);
                        else next.delete(e.id);
                        return next;
                      })
                    }
                    aria-describedby={planned ? `${boxId}-why ${boxId}-place` : `${boxId}-place`}
                  />
                  <CheckIcon size={14} className="pointer-events-none absolute hidden text-accent-ink peer-checked:block" />
                </span>
                <span className="grid min-w-0 py-2.5">
                  <span dir="auto" className="type-body-strong [overflow-wrap:anywhere]">
                    {title}
                  </span>
                  {planned && (
                    <span id={`${boxId}-why`} className="type-small text-muted">
                      {PLAN_COPY.alreadyPlanned}
                    </span>
                  )}
                  <span id={`${boxId}-place`} className="type-small text-muted">
                    {entryPlace(e)}
                  </span>
                  {e.note && (
                    <span dir="auto" className="type-small truncate text-muted">
                      {e.note}
                    </span>
                  )}
                </span>
              </label>
            );
          })}
        </fieldset>
        {room_ && <p className="type-small text-warn">{room_}</p>}
        {error && (
          <p key={error.n} role="alert" className="type-small rounded-md bg-danger-soft px-3.5 py-2.5 text-danger">
            {error.text}
          </p>
        )}
        <div className="grid gap-2 md:flex md:justify-end">
          <button type="button" onClick={cancel} disabled={pending} className={cn(buttonStyles.secondary, "w-full md:w-auto")}>
            {PLAN_COPY.cancel}
          </button>
          <button ref={moveButton} type="submit" disabled={pending} aria-busy={pending || undefined} className={cn(buttonStyles.primary, "w-full md:w-auto")}>
            {pending && <Spinner />}
            {pending ? PLAN_COPY.moving : chooseButtonLabel(chosen.length)}
          </button>
        </div>
      </form>
    </dialog>
  );
}
