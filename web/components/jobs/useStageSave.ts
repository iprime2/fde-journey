"use client";

// Saving an application's stage from its select (design spec 11.15.5), on a /jobs row and on the
// application's page. The value changes on screen at once; 500 ms after the last change (or on
// blur, if sooner) the value showing then is saved, so stepping through a closed select with the
// arrow keys saves (and records in the history) only where it stops. One save at a time per
// application: a change made while a save runs is saved when it returns, and only the latest
// value. Nothing is saved if the value is back to the saved one.
//
// The timing is lib/stage-queue.ts (tested apart); this adds the action, the failure states and
// the page's callbacks. A change still waiting for its delay is sent when the component goes
// (hidden or left) and on `pagehide`.
//
// A failed save puts the select back to the saved stage and keeps the stage that failed, for Try
// again (and the page's save-failed banner). `not-found` means it was deleted elsewhere; signed out
// marks the page signed out (every write control is disabled then).
import { useEffect, useRef, useState } from "react";
import { setJobStage } from "@/app/actions/jobs";
import type { JobApplication, JobStage } from "@/lib/jobs";
import { StageQueue, type StageQueueState, type StageSendResult } from "@/lib/stage-queue";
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
  /** Saves anything waiting; resolves when no stage save is waiting or running. */
  settle(): Promise<void>;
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
  /**
   * The edit page sends the `updatedAt` its form is based on, for the `stale` flag; rows send
   * nothing. Read when each save is sent, after `onSaved` of the one before (so keep it in a ref).
   */
  pageUpdatedAt?: () => string | undefined;
  /** Called before a waiting change is sent, so `pageUpdatedAt` can follow the returned `updatedAt`. */
  onSaved(result: { job: JobApplication; stale: boolean; before: JobStage }): void;
  /** `not-found`: deleted in another tab or on another device. Called before the select is disabled. */
  onGone?(): void;
}): StageSave {
  const save = useSaveStatus();
  const [state, setState] = useState<StageQueueState<JobStage>>(() => ({ value: serverStage, saved: serverStage, saving: false, waiting: false, slow: false }));
  const [problem, setProblem] = useState<StageProblem>(null);

  // The latest callbacks and page state, for a save that returns after later renders.
  const latest = useRef({ jobId, failureKey, pageUpdatedAt, onSaved, onGone, save });
  useEffect(() => {
    latest.current = { jobId, failureKey, pageUpdatedAt, onSaved, onGone, save };
  });

  const [queue] = useState(
    () =>
      new StageQueue<JobStage>({
        initial: serverStage,
        delayMs: STAGE_SAVE_DELAY_MS,
        slowMs: SLOW_SAVE_MS,
        onChange: setState,
        async send(stage): Promise<StageSendResult<JobStage>> {
          const before = queue.state().saved;
          setProblem(null);
          const { jobId: id, pageUpdatedAt: pageAt } = latest.current;
          const result = await callAction(() => setJobStage(id, stage, pageAt?.()));
          const { save: status, failureKey: key, onSaved: saved, onGone: gone } = latest.current;
          if (result.ok) {
            status.clearFailure(key);
            saved({ ...result.value, before });
            return { ok: true, saved: result.value.job.status };
          }
          const code = result.error.code;
          if (code === "signed-out") status.markSignedOut();
          else if (code === "not-found") {
            setProblem({ kind: "gone" });
            gone?.();
          } else {
            setProblem({ kind: "failed", stage });
            status.reportFailure(key);
          }
          return { ok: false };
        },
      }),
  );

  // A fresh server reading (a refresh after any save, or another tab's change) while nothing is
  // waiting here: show it.
  useEffect(() => {
    queue.serverReading(serverStage);
  }, [queue, serverStage]);

  // Leaving or hiding the page (Next keeps hidden pages and runs this cleanup), or the tab going
  // away: send a change still waiting for its delay.
  useEffect(() => {
    const onPageHide = () => queue.flushIfPending();
    window.addEventListener("pagehide", onPageHide);
    return () => {
      window.removeEventListener("pagehide", onPageHide);
      queue.flushIfPending();
      queue.dispose();
    };
  }, [queue]);

  return {
    value: state.value,
    saved: state.saved,
    saving: state.saving,
    slow: state.slow,
    problem,
    change(stage) {
      if (problem?.kind === "failed") {
        setProblem(null);
        save.clearFailure(failureKey);
      }
      queue.change(stage);
    },
    flush() {
      queue.flushIfPending();
    },
    settle() {
      return queue.settle();
    },
    retry() {
      if (problem?.kind !== "failed" || state.saving) return;
      queue.retry(problem.stage);
    },
  };
}
