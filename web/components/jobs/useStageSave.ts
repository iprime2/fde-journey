"use client";

// Saving an application's stage from its select (design spec 11.15.5), on a /jobs row and on the
// application's page. The value changes on screen at once; 500 ms after the last change (or on
// blur, if sooner) the value showing then is saved, so stepping through a closed select with the
// arrow keys saves (and records in the history) only where it stops. One save at a time per
// application: a change made while a save runs is saved when it returns, and only the latest
// value. Nothing is saved if the value is back to the saved one.
//
// A failed save puts the select back to the saved stage and keeps the stage that failed, for Try
// again (and the page's save-failed banner). `not-found` means it was deleted elsewhere; signed out
// marks the page signed out (every write control is disabled then).
import { useEffect, useRef, useState } from "react";
import { setJobStage } from "@/app/actions/jobs";
import type { JobApplication, JobStage } from "@/lib/jobs";
import { callAction } from "../notices";
import { useSaveStatus } from "../save/SaveStatusProvider";

export const STAGE_SAVE_DELAY_MS = 500;
/** "Saving…" shows on a row only when a save takes longer than this (11.15.5). */
export const SLOW_SAVE_MS = 1000;

export type StageProblem = { kind: "failed"; stage: JobStage } | { kind: "gone" } | null;

export interface StageSave {
  /** What the select shows. */
  value: JobStage;
  /** The stage as last saved (the server's). */
  saved: JobStage;
  saving: boolean;
  /** Saving for over a second (rows show "Saving…" only then). */
  slow: boolean;
  problem: StageProblem;
  change(stage: JobStage): void;
  /** The select lost focus: save now instead of waiting. */
  flush(): void;
  /** Try again after a failure: saves the stage that failed. */
  retry(): void;
}

export function useStageSave({
  jobId,
  serverStage,
  failureKey,
  pageUpdatedAt,
  onSaved,
  onGone,
}: {
  jobId: string;
  /** The stage in the latest server reading (it follows refreshes while nothing is pending here). */
  serverStage: JobStage;
  /** The key for the page's save-failed banner. */
  failureKey: string;
  /** The edit page sends its copy's `updatedAt`, for the `stale` flag; rows send nothing. */
  pageUpdatedAt?: () => string | undefined;
  onSaved(result: { job: JobApplication; stale: boolean; before: JobStage }): void;
  /** `not-found`: deleted in another tab or on another device. Called before the select is disabled. */
  onGone?(): void;
}): StageSave {
  const save = useSaveStatus();
  const [value, setValue] = useState(serverStage);
  const [saved, setSaved] = useState(serverStage);
  const [saving, setSaving] = useState(false);
  const [slow, setSlow] = useState(false);
  const [problem, setProblem] = useState<StageProblem>(null);

  // The latest values for the save loop (state would be a render behind).
  const valueRef = useRef(serverStage);
  const savedRef = useRef(serverStage);
  const inFlight = useRef(false);
  const timer = useRef<number | undefined>(undefined);
  const slowTimer = useRef<number | undefined>(undefined);

  // A fresh server reading (a refresh after any save, or another tab's change) while nothing is
  // waiting here: show it.
  const [waiting, setWaiting] = useState(false);
  const [seen, setSeen] = useState(serverStage);
  if (serverStage !== seen) {
    setSeen(serverStage);
    if (!saving && !waiting && value === saved) {
      setValue(serverStage);
      setSaved(serverStage);
    }
  }
  useEffect(() => {
    if (inFlight.current || timer.current !== undefined || valueRef.current !== savedRef.current) return;
    valueRef.current = serverStage;
    savedRef.current = serverStage;
  }, [serverStage]);

  useEffect(
    () => () => {
      window.clearTimeout(timer.current);
      window.clearTimeout(slowTimer.current);
    },
    [],
  );

  // The latest callbacks and page state, for a save that returns after later renders.
  const latest = useRef({ jobId, failureKey, pageUpdatedAt, onSaved, onGone, save });
  useEffect(() => {
    latest.current = { jobId, failureKey, pageUpdatedAt, onSaved, onGone, save };
  });

  async function run(stage: JobStage): Promise<void> {
    const { jobId: id, pageUpdatedAt: pageAt } = latest.current;
    inFlight.current = true;
    setSaving(true);
    setProblem(null);
    window.clearTimeout(slowTimer.current);
    slowTimer.current = window.setTimeout(() => setSlow(true), SLOW_SAVE_MS);
    const before = savedRef.current;
    const result = await callAction(() => setJobStage(id, stage, pageAt?.()));
    window.clearTimeout(slowTimer.current);
    setSlow(false);
    inFlight.current = false;
    setSaving(false);
    const { save: status, failureKey: key, onSaved: saved, onGone: gone } = latest.current;
    if (result.ok) {
      const now = result.value.job.status;
      savedRef.current = now;
      setSaved(now);
      status.clearFailure(key);
      saved({ ...result.value, before });
      // A change made while this save ran: save the latest value now.
      if (valueRef.current !== now && timer.current === undefined) void run(valueRef.current);
      return;
    }
    // Back to the saved stage: what's on screen must be what's saved.
    window.clearTimeout(timer.current);
    timer.current = undefined;
    setWaiting(false);
    valueRef.current = savedRef.current;
    setValue(savedRef.current);
    const code = result.error.code;
    if (code === "signed-out") {
      status.markSignedOut();
      return;
    }
    if (code === "not-found") {
      setProblem({ kind: "gone" });
      gone?.();
      return;
    }
    setProblem({ kind: "failed", stage });
    status.reportFailure(key);
  }

  function flush() {
    window.clearTimeout(timer.current);
    timer.current = undefined;
    setWaiting(false);
    if (inFlight.current) return; // saved when the running save returns
    if (valueRef.current === savedRef.current) return;
    void run(valueRef.current);
  }

  return {
    value,
    saved,
    saving,
    slow,
    problem,
    change(stage) {
      valueRef.current = stage;
      setValue(stage);
      if (problem?.kind === "failed") {
        setProblem(null);
        save.clearFailure(failureKey);
      }
      window.clearTimeout(timer.current);
      setWaiting(true);
      timer.current = window.setTimeout(() => {
        timer.current = undefined;
        flush();
      }, STAGE_SAVE_DELAY_MS);
    },
    flush() {
      if (timer.current !== undefined) flush();
    },
    retry() {
      if (problem?.kind !== "failed" || inFlight.current) return;
      const stage = problem.stage;
      valueRef.current = stage;
      setValue(stage);
      void run(stage);
    },
  };
}
