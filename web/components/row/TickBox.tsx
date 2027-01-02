"use client";

import { useEffect, useId, useRef, useState } from "react";
import { coreLockCopy } from "@/lib/core-lock";
import { ConfirmDialog } from "../Dialog";
import { CheckIcon } from "../icons";
import { InlineButton } from "../save/SaveLines";
import { useRow } from "./RowShell";

/**
 * A real checkbox in a 44 by 44 px label cell (design spec 4, ItemRow). On a roadmap task with
 * unfinished core resources, ticking it on asks first (the soft lock, v0.8.3): the box stays
 * unticked until "Mark done anyway", and focus comes back to it either way.
 */
export function TickBox({ title }: { title: string }) {
  const row = useRow();
  const box = useRef<HTMLInputElement>(null);
  const copy = row.asking && coreLockCopy(title, row.asking);
  return (
    <>
      <label className={`tick-cell relative grid size-11 place-items-center ${row.canWrite ? "cursor-pointer" : "cursor-not-allowed"}`}>
        <input
          ref={box}
          type="checkbox"
          className="tick peer"
          checked={row.done}
          disabled={!row.canWrite}
          onChange={(e) => row.request(e.target.checked)}
          aria-label={`Mark done: ${title}`}
          // The description first, then the hint, in the order they show (design spec 17.5). The hint
          // line is read here, once: it is hidden from screen readers where it is shown.
          aria-describedby={describedBy(row.descriptionId, row.hint ? row.hintId : null)}
        />
        <CheckIcon size={14} className="pointer-events-none absolute hidden text-accent-ink peer-checked:block" />
      </label>
      {/* Outside the label, so a click inside the dialog never reaches the tick box. A modal
          dialog sits in the top layer, so it takes no cell in the row's grid. */}
      {copy && (
        <ConfirmDialog
          title={copy.title}
          body={copy.body}
          confirmLabel={copy.confirm}
          cancelLabel={copy.cancel}
          pendingLabel="Saving…"
          tone="primary"
          returnFocusTo={box}
          // Nothing to wait for: the tick saves like any other (optimistic, with "Couldn't save this
          // tick." on failure) once the dialog has closed and focus is back on the box.
          onConfirm={async () => null}
          onClose={(reason) => row.answer(reason === "done")}
        />
      )}
    </>
  );
}

const describedBy = (...ids: (string | null)[]) => ids.filter(Boolean).join(" ") || undefined;

/**
 * A roadmap task's description (M15, design spec 17.2; clamped in M26): two lines at first, with
 * "See more" when the text runs longer. The clamp is visual only, so the full text stays in the page
 * for search, screen readers and the tick box's description.
 */
export function TaskDescription({ text }: { text: string }) {
  const row = useRow();
  const ref = useRef<HTMLParagraphElement>(null);
  const [open, setOpen] = useState(false);
  const [long, setLong] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || open) return;
    const measure = () => setLong(el.scrollHeight > el.clientHeight + 1);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [open, text]);
  return (
    <>
      <p
        ref={ref}
        id={row.descriptionId ?? undefined}
        className={`task-description type-small mt-1 row-measure text-muted${open ? "" : " line-clamp-2"}`}
      >
        {text}
      </p>
      {(long || open) && (
        <button
          type="button"
          className="task-description-toggle type-small text-muted underline underline-offset-2 hover:text-ink"
          aria-expanded={open}
          aria-controls={row.descriptionId ?? undefined}
          onClick={() => setOpen((v) => !v)}
        >
          {open ? "See less" : "See more"}
        </button>
      )}
    </>
  );
}

/** "Finish the core resources first (2 of 4 done)", or that the task can be ticked (M40): one muted line in the text column. */
export function CoreHint() {
  const row = useRow();
  if (!row.hint) return null;
  return (
    <span id={row.hintId} aria-hidden="true" className="core-hint type-small mt-1 block row-measure text-muted">
      {row.hint}
    </span>
  );
}

/** "Couldn't save this tick." with Try again, under the title after a failed tick. */
export function TickError() {
  const row = useRow();
  const messageId = useId();
  if (row.failedTarget === null) return null;
  return (
    <p data-save-problem="" className="type-small mt-1 text-danger">
      <span id={messageId}>Couldn&apos;t save this tick.</span>{" "}
      <InlineButton describedBy={messageId} onClick={row.retry} disabled={!row.canWrite}>
        Try again
      </InlineButton>
    </p>
  );
}
