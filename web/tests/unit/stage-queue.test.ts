// The stage select's save timing (lib/stage-queue.ts; design spec 11.15.5), with fake timers.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { StageQueue, type StageQueueState, type StageSendResult } from "@/lib/stage-queue";

type Stage = "interested" | "applied" | "screening" | "interviewing" | "offer";

/** A queue whose sends wait until the test answers them. */
function setup(initial: Stage = "interested") {
  const sent: { stage: Stage; answer(result: StageSendResult<Stage>): void }[] = [];
  const states: StageQueueState<Stage>[] = [];
  const queue = new StageQueue<Stage>({
    initial,
    delayMs: 500,
    slowMs: 1000,
    send: (stage) => new Promise((resolve) => sent.push({ stage, answer: resolve })),
    onChange: (s) => states.push(s),
  });
  const last = () => states.at(-1) ?? queue.state();
  /** Answers the oldest unanswered send as saved, and lets its follow-up run. */
  async function save(n = 0) {
    const s = sent[n];
    s.answer({ ok: true, saved: s.stage });
    await vi.advanceTimersByTimeAsync(0);
  }
  return { queue, sent, last, save };
}

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

describe("StageQueue", () => {
  it("shows a change at once and sends it 500 ms after the last change", async () => {
    const { queue, sent, last } = setup();
    queue.change("applied");
    expect(last()).toMatchObject({ value: "applied", saved: "interested", waiting: true, saving: false });
    await vi.advanceTimersByTimeAsync(499);
    expect(sent).toHaveLength(0);
    await vi.advanceTimersByTimeAsync(1);
    expect(sent.map((s) => s.stage)).toEqual(["applied"]);
    expect(last()).toMatchObject({ saving: true, waiting: false });
  });

  it("stepping through with the arrow keys sends only where it stops", async () => {
    const { queue, sent, last, save } = setup();
    for (const stage of ["applied", "screening", "interviewing", "offer", "interviewing"] as const) {
      queue.change(stage);
      await vi.advanceTimersByTimeAsync(100);
    }
    await vi.advanceTimersByTimeAsync(500);
    expect(sent.map((s) => s.stage)).toEqual(["interviewing"]);
    await save();
    expect(last()).toMatchObject({ value: "interviewing", saved: "interviewing", saving: false });
  });

  it("sends nothing when the value is back to the saved one", async () => {
    const { queue, sent, last } = setup();
    queue.change("offer");
    queue.change("interested");
    await vi.advanceTimersByTimeAsync(1000);
    expect(sent).toHaveLength(0);
    expect(last()).toMatchObject({ value: "interested", waiting: false, saving: false });
  });

  it("flushIfPending (blur, the page hidden or left) sends a waiting change at once, and nothing otherwise", async () => {
    const { queue, sent } = setup();
    queue.flushIfPending();
    expect(sent).toHaveLength(0);
    queue.change("applied");
    queue.flushIfPending();
    expect(sent.map((s) => s.stage)).toEqual(["applied"]);
    // The timer was cleared: nothing more later.
    await vi.advanceTimersByTimeAsync(1000);
    expect(sent).toHaveLength(1);
  });

  it("one send at a time: a change made meanwhile is sent when it returns, only the latest", async () => {
    const { queue, sent, last, save } = setup();
    queue.change("applied");
    await vi.advanceTimersByTimeAsync(500);
    queue.change("screening");
    await vi.advanceTimersByTimeAsync(600);
    queue.change("interviewing");
    await vi.advanceTimersByTimeAsync(600);
    // Still one send: the first hasn't returned.
    expect(sent.map((s) => s.stage)).toEqual(["applied"]);
    await save(0);
    expect(sent.map((s) => s.stage)).toEqual(["applied", "interviewing"]);
    expect(last()).toMatchObject({ value: "interviewing", saved: "applied", saving: true });
    await save(1);
    expect(last()).toMatchObject({ value: "interviewing", saved: "interviewing", saving: false });
  });

  it("a change still in its delay when a send returns waits for its own delay", async () => {
    const { queue, sent, save } = setup();
    queue.change("applied");
    queue.flushIfPending();
    queue.change("offer");
    await save(0);
    expect(sent).toHaveLength(1);
    await vi.advanceTimersByTimeAsync(500);
    expect(sent.map((s) => s.stage)).toEqual(["applied", "offer"]);
  });

  it("settle sends anything waiting and resolves once the chain is done", async () => {
    const { queue, sent, save } = setup();
    let settled = false;
    queue.change("applied");
    await vi.advanceTimersByTimeAsync(500);
    queue.change("interviewing");
    void queue.settle().then(() => (settled = true));
    await vi.advanceTimersByTimeAsync(0);
    expect(settled).toBe(false);
    await save(0);
    // The waiting change went next: still not settled.
    expect(sent.map((s) => s.stage)).toEqual(["applied", "interviewing"]);
    expect(settled).toBe(false);
    await save(1);
    expect(settled).toBe(true);
  });

  it("each send gets the stage saved until then", async () => {
    const befores: Stage[] = [];
    const queue = new StageQueue<Stage>({
      initial: "interested",
      delayMs: 500,
      slowMs: 1000,
      send: async (stage, before) => {
        befores.push(before);
        return { ok: true, saved: stage };
      },
      onChange: () => {},
    });
    queue.change("applied");
    await vi.advanceTimersByTimeAsync(500);
    queue.change("offer");
    await vi.advanceTimersByTimeAsync(500);
    expect(befores).toEqual(["interested", "applied"]);
  });

  it("settle resolves at once when nothing is waiting or running", async () => {
    const { queue, sent } = setup();
    await expect(queue.settle()).resolves.toBeUndefined();
    expect(sent).toHaveLength(0);
  });

  it("settle also resolves after a failure", async () => {
    const { queue, sent } = setup();
    let settled = false;
    queue.change("applied");
    void queue.settle().then(() => (settled = true));
    sent[0].answer({ ok: false });
    await vi.advanceTimersByTimeAsync(0);
    expect(settled).toBe(true);
  });

  it("a failed send puts the value back to the saved one and drops a waiting change", async () => {
    const { queue, sent, last } = setup("applied");
    queue.change("offer");
    queue.flushIfPending();
    queue.change("interviewing");
    sent[0].answer({ ok: false });
    await vi.advanceTimersByTimeAsync(1000);
    expect(sent).toHaveLength(1);
    expect(last()).toMatchObject({ value: "applied", saved: "applied", saving: false, waiting: false });
  });

  it("a send that throws counts as failed", async () => {
    const states: StageQueueState<Stage>[] = [];
    const queue = new StageQueue<Stage>({
      initial: "applied",
      delayMs: 500,
      slowMs: 1000,
      send: () => Promise.reject(new Error("offline")),
      onChange: (s) => states.push(s),
    });
    queue.change("offer");
    await vi.advanceTimersByTimeAsync(500);
    expect(states.at(-1)).toMatchObject({ value: "applied", saving: false });
  });

  it("retry sends the stage at once, but not while a send runs", async () => {
    const { queue, sent, save } = setup();
    queue.retry("offer");
    expect(sent.map((s) => s.stage)).toEqual(["offer"]);
    queue.retry("applied");
    expect(sent).toHaveLength(1);
    await save(0);
    queue.retry("applied");
    expect(sent.map((s) => s.stage)).toEqual(["offer", "applied"]);
  });

  it("is slow after a second of sending, and not after it returns", async () => {
    const { queue, last, save } = setup();
    queue.change("applied");
    queue.flushIfPending();
    await vi.advanceTimersByTimeAsync(999);
    expect(last().slow).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    expect(last().slow).toBe(true);
    await save(0);
    expect(last().slow).toBe(false);
  });

  it("takes a server reading only while nothing is waiting or running here", async () => {
    const { queue, last, save } = setup();
    expect(queue.serverReading("screening")).toBe(true);
    expect(last()).toMatchObject({ value: "screening", saved: "screening" });
    queue.change("offer");
    expect(queue.serverReading("applied")).toBe(false);
    queue.flushIfPending();
    expect(queue.serverReading("applied")).toBe(false);
    await save(0);
    expect(queue.serverReading("applied")).toBe(true);
    expect(last()).toMatchObject({ value: "applied", saved: "applied" });
  });
});
