// The timing behind saving an application's stage from its select (design spec 11.15.5), apart
// from React so it can be tested with fake timers (components/jobs/useStageSave.ts wraps it).
//
// - The value changes at once; DELAY ms after the last change (or at once on `flush`, such as on
//   blur) the value showing then is sent. Stepping through a closed select with the arrow keys
//   sends only where it stops.
// - One send at a time: a change made while a send runs is sent when it returns, and only the
//   latest value. Nothing is sent when the value is back to the saved one.
// - A failed send puts the value back to the saved one.
// - `settle()` sends anything waiting and resolves once nothing is waiting or running, so another
//   save (the edit page's "Save changes") can follow with the `updatedAt` the stage save returned.
// - `flushIfPending()` sends a change still waiting for its delay: when the page is hidden or left.
//
//   const queue = new StageQueue({ initial: "applied", delayMs: 500, slowMs: 1000, send, onChange });
//   // send(stage, before) => Promise<{ ok: true, saved: stage } | { ok: false }>
//   queue.change("interviewing"); // sent 500 ms later
//   await queue.settle();         // sent now, and finished

export interface StageQueueState<S extends string> {
  /** What the select shows. */
  value: S;
  /** As last saved. */
  saved: S;
  /** A send is running. */
  saving: boolean;
  /** A change is waiting for its delay. */
  waiting: boolean;
  /** The running send has taken longer than `slowMs`. */
  slow: boolean;
}

/** What a send came back with: the stage now saved, or a failure (the caller has shown it). */
export type StageSendResult<S extends string> = { ok: true; saved: S } | { ok: false };

/** Sends `stage`; `before` is the stage saved until now. */
export type StageSender<S extends string> = (stage: S, before: S) => Promise<StageSendResult<S>>;

export interface StageQueueOptions<S extends string> {
  initial: S;
  delayMs: number;
  slowMs: number;
  /** Or later, with `setSender` (before the first send). */
  send?: StageSender<S>;
  onChange(state: StageQueueState<S>): void;
}

export class StageQueue<S extends string> {
  private value: S;
  private saved: S;
  private inFlight = false;
  private slow = false;
  private timer: ReturnType<typeof setTimeout> | undefined;
  private slowTimer: ReturnType<typeof setTimeout> | undefined;
  private waiters: (() => void)[] = [];
  private sender: StageSender<S> | undefined;

  constructor(private readonly options: StageQueueOptions<S>) {
    this.value = options.initial;
    this.saved = options.initial;
    this.sender = options.send;
  }

  /** What sends a stage from now on (a component's latest callbacks). */
  setSender(send: StageSender<S>): void {
    this.sender = send;
  }

  state(): StageQueueState<S> {
    return { value: this.value, saved: this.saved, saving: this.inFlight, waiting: this.timer !== undefined, slow: this.slow };
  }

  /** The person chose a stage: show it, and send it after the delay. */
  change(stage: S): void {
    this.value = stage;
    this.clearTimer();
    this.timer = setTimeout(() => {
      this.timer = undefined;
      this.flush();
    }, this.options.delayMs);
    this.emit();
  }

  /** Send now instead of waiting (or after the running send, which picks it up). */
  flush(): void {
    this.clearTimer();
    if (this.inFlight) return this.emit();
    if (this.value === this.saved) {
      this.emit();
      return this.release();
    }
    void this.run(this.value);
  }

  /** Send a change still waiting for its delay (blur, the page hidden or left); nothing otherwise. */
  flushIfPending(): void {
    if (this.timer !== undefined) this.flush();
  }

  /** Sends anything waiting; resolves when nothing is waiting or running. */
  settle(): Promise<void> {
    this.flush();
    if (!this.inFlight) return Promise.resolve();
    return new Promise((resolve) => this.waiters.push(resolve));
  }

  /** Try again after a failure: send this stage now (not while a send runs). */
  retry(stage: S): void {
    if (this.inFlight) return;
    this.clearTimer();
    this.value = stage;
    void this.run(stage);
  }

  /**
   * A fresh server reading (a refresh, or another tab's change): taken only while nothing is
   * waiting or running here and the value is the saved one. Returns whether it was taken.
   */
  serverReading(stage: S): boolean {
    if (this.inFlight || this.timer !== undefined || this.value !== this.saved) return false;
    if (stage === this.saved) return true;
    this.value = stage;
    this.saved = stage;
    this.emit();
    return true;
  }

  /** Stops the "slow" timer (the component is gone or hidden); a running send still finishes. */
  dispose(): void {
    clearTimeout(this.slowTimer);
  }

  private async run(stage: S): Promise<void> {
    this.inFlight = true;
    this.slow = false;
    clearTimeout(this.slowTimer);
    this.slowTimer = setTimeout(() => {
      this.slow = true;
      this.emit();
    }, this.options.slowMs);
    this.emit();
    let result: StageSendResult<S>;
    try {
      if (!this.sender) throw new Error("StageQueue: no sender");
      result = await this.sender(stage, this.saved);
    } catch {
      result = { ok: false };
    }
    clearTimeout(this.slowTimer);
    this.inFlight = false;
    this.slow = false;
    if (result.ok) {
      this.saved = result.saved;
      // A change made while this send ran, and not waiting for its delay: send the latest now.
      if (this.value !== this.saved && this.timer === undefined) return this.run(this.value);
    } else {
      // Back to the saved stage: what shows must be what's saved.
      this.clearTimer();
      this.value = this.saved;
    }
    this.emit();
    if (this.timer === undefined) this.release();
  }

  private clearTimer() {
    clearTimeout(this.timer);
    this.timer = undefined;
  }

  private release() {
    const waiting = this.waiters;
    this.waiters = [];
    for (const resolve of waiting) resolve();
  }

  private emit() {
    this.options.onChange(this.state());
  }
}
