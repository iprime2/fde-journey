"use client";

// Settings: the "Time zone" card (M5c, design spec 10.11.2). A native select of every zone, grouped
// by region, with today's offsets; the server builds the list (timeZoneOptions) so the labels match
// after hydration. It renders on the server with the saved zone, so it has no loading state of its
// own (the page's CardsSkeleton covers it). Nothing saves until "Save time zone": arrow keys on a
// closed select change the value at once.
//
// After the page has loaded, a line under the controls offers this device's zone when it differs
// (lib/time-zone-card.ts, deviceSuggestion); its button selects the zone and doesn't save.
//
// Results go in the card's own status line (role="status", empty until the person acts) and an error
// line under the field (role="alert"), as on the Weekly goal card. Focus: after Save or the device
// button, "Save time zone"; after a refusal, the select; a disabled target falls back to the h2.
import { useEffect, useId, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { setTimeZone } from "@/app/actions/settings";
import {
  TIME_ZONE_ANCHOR,
  ZONE_COPY,
  deviceLine,
  deviceSelectedLine,
  deviceSuggestion,
  optionIds,
  zoneSaveFailedLine,
  zoneSavedLine,
} from "@/lib/time-zone-card";
import type { TimeZone, ZoneOptions } from "@/lib/time-zone";
import { CARD_STYLES } from "../Card";
import { cn } from "../cn";
import { callAction } from "../notices";
import { useHoldRefresh } from "../refreshHold";
import { InlineButton } from "../save/SaveLines";
import { setUserTimeZone } from "../UserTimeZone";
import { useCanWrite, useSaveStatus } from "../save/SaveStatusProvider";
import { Spinner, buttonStyles } from "../ui";

type FocusTarget = "field" | "save" | "heading";

interface FieldError {
  message: string;
  /** The server refused the zone: `aria-invalid` and the danger border. Not for a failed connection. */
  invalid: boolean;
  /** A new key per error, so the alert is announced again even when the words repeat. */
  key: number;
}

const noSubscribe = () => () => {};

/** The browser's own zone, read once after hydration (null on the server and the first render). */
function useDeviceZone(): string | null {
  return useSyncExternalStore(
    noSubscribe,
    () => Intl.DateTimeFormat().resolvedOptions().timeZone ?? null,
    () => null,
  );
}

export function TimeZoneCard({ initial, options }: { initial: TimeZone; options: ZoneOptions }) {
  const titleId = useId();
  const introId = useId();
  const historyId = useId();
  const fieldId = useId();
  const hintId = useId();
  const errorId = useId();
  const deviceId = useId();
  const heading = useRef<HTMLHeadingElement>(null);
  const field = useRef<HTMLSelectElement>(null);
  const saveButton = useRef<HTMLButtonElement>(null);
  const save = useSaveStatus();
  const canWrite = useCanWrite(false);

  const [saved, setSaved] = useState<TimeZone>(initial);
  const [selected, setSelected] = useState<TimeZone>(initial);
  // Picked and not saved yet: no quiet refresh (M13), which could fail into a full page load.
  useHoldRefresh(selected !== saved);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const [error, setErrorState] = useState<FieldError | null>(null);
  const errorCount = useRef(0);
  const setError = (message: string, invalid: boolean) => setErrorState({ message, invalid, key: ++errorCount.current });

  // A new saved zone from the server (a refresh after a save elsewhere) replaces the card's copy; the
  // field follows it unless the person has picked something else.
  const [seen, setSeen] = useState(initial);
  if (initial !== seen) {
    setSeen(initial);
    setSaved(initial);
    if (!busy && selected === saved) setSelected(initial);
  }

  const ids = useMemo(() => optionIds(options), [options]);
  const device = deviceSuggestion(useDeviceZone(), ids, saved, selected);

  // ---- Focus: set the target, then the next commit moves it (the button is enabled only then).
  const pendingFocus = useRef<FocusTarget | null>(null);
  useEffect(() => {
    const target = pendingFocus.current;
    if (!target || busy) return;
    pendingFocus.current = null;
    const el = { field: field.current, save: saveButton.current, heading: heading.current }[target];
    const usable = el && !(el instanceof HTMLButtonElement || el instanceof HTMLSelectElement ? el.disabled : false);
    (usable ? el : heading.current)?.focus();
  });

  function pick(zone: TimeZone) {
    setSelected(zone);
    setStatus("");
    setErrorState(null);
  }

  function chooseDevice(zone: TimeZone) {
    pick(zone);
    setStatus(deviceSelectedLine(zone));
    pendingFocus.current = "save";
  }

  async function submit() {
    if (busy || !canWrite) return;
    const before = saved;
    setBusy(true);
    setStatus("");
    setErrorState(null);
    const result = await callAction(() => setTimeZone(selected));
    if (result.ok) {
      const zone = result.value.timeZone;
      setSaved(zone);
      setSelected(zone);
      // The sidebar's days left and the midnight refresh follow it now, not after the next page load.
      setUserTimeZone(zone);
      setStatus(zoneSavedLine(zone));
      pendingFocus.current = "save";
    } else if (result.error.code === "signed-out") {
      save.markSignedOut();
      pendingFocus.current = "save";
    } else if (result.error.code === "invalid") {
      setError(result.error.message, true);
      pendingFocus.current = "field";
    } else {
      // The picked zone stays; the connection, not the field, is at fault.
      setError(zoneSaveFailedLine(before), false);
      pendingFocus.current = "save";
    }
    setBusy(false);
  }

  const invalid = error?.invalid ?? false;
  return (
    // A fixed id is safe here: only Settings renders this card, once.
    <section id={TIME_ZONE_ANCHOR} aria-labelledby={titleId} className={cn(CARD_STYLES, "scroll-mt-4")}>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3.5">
        <div className="min-w-0 flex-[1_1_220px]">
          <h2 ref={heading} id={titleId} tabIndex={-1} className="type-title w-fit [overflow-wrap:anywhere]">
            {ZONE_COPY.title}
          </h2>
        </div>
      </div>
      <form
        noValidate
        // One column no wider than the card: otherwise the select's longest option would size it.
        className="grid grid-cols-[minmax(0,1fr)] justify-items-start gap-3 px-4 pb-4"
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
      >
        <p id={introId} className="type-small max-w-[34em] text-muted">
          {ZONE_COPY.intro}
        </p>
        <p id={historyId} className="type-small max-w-[34em] text-muted">
          {ZONE_COPY.history}
        </p>
        <div className="grid w-full max-w-full grid-cols-[minmax(0,1fr)] gap-1.5">
          <label htmlFor={fieldId} className="type-body-strong w-fit">
            {ZONE_COPY.label}
          </label>
          <p id={hintId} className="type-small max-w-[34em] text-muted">
            {ZONE_COPY.hint}
          </p>
          <div className="flex flex-wrap items-start gap-2">
            <select
              ref={field}
              id={fieldId}
              value={selected}
              onChange={(e) => pick(e.target.value)}
              disabled={busy}
              aria-invalid={invalid || undefined}
              aria-describedby={cn(introId, historyId, hintId, error && errorId)}
              className={cn(
                "type-input h-11 min-w-0 flex-[0_1_26rem] rounded-md border bg-surface px-3 text-ink",
                invalid ? "border-danger" : "border-line-strong",
              )}
            >
              <option value={options.utc.id}>{options.utc.label}</option>
              {options.groups.map((group) => (
                <optgroup key={group.label} label={group.label}>
                  {group.options.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.label}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
            <button ref={saveButton} type="submit" disabled={!canWrite || busy} aria-busy={busy || undefined} className={buttonStyles.secondary}>
              {busy && <Spinner />}
              {busy ? ZONE_COPY.saving : ZONE_COPY.save}
            </button>
          </div>
          {error && (
            <p key={error.key} id={errorId} role="alert" className="type-small max-w-[34em] text-danger">
              {error.message}
            </p>
          )}
        </div>
        {device && (
          <p className="type-small max-w-[34em] text-muted">
            <span id={deviceId}>{deviceLine(device)}</span>{" "}
            <span className="text-accent">
              <InlineButton describedBy={deviceId} onClick={() => chooseDevice(device)} disabled={busy} onRemovedWhileFocused={() => saveButton.current?.focus()}>
                {ZONE_COPY.useDevice}
              </InlineButton>
            </span>
          </p>
        )}
        {/* Empty until the person acts. `empty:sr-only`, not `empty:hidden`: it stays in the
            accessibility tree, so screen readers announce what fills it. */}
        <p role="status" className="type-small max-w-[34em] text-ink empty:sr-only">
          {status}
        </p>
      </form>
    </section>
  );
}
