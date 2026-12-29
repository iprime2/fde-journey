// The class's " · on now" and " · ended" as the clock moves (components/clock.tsx, design spec 30.3).
// The browser test (tests/e2e/today.spec.ts) needs a real class day; this one never skips. React's
// store hook is replaced by one that keeps what the component gives it, as no DOM is available here;
// the minute timer is the real one, on fake time.
import { afterEach, beforeEach, expect, it, vi } from "vitest";

type Store = { subscribe(onChange: () => void): () => void; browser(): unknown; server(): unknown };
const react = vi.hoisted(() => ({ store: null as unknown, hydrating: false }));
vi.mock("react", async (original) => ({
  ...(await original<typeof import("react")>()),
  useSyncExternalStore: (subscribe: Store["subscribe"], browser: Store["browser"], server: Store["server"]) => {
    react.store = { subscribe, browser, server };
    return react.hydrating ? server() : browser();
  },
}));

import { ClassState } from "@/components/clock";

const startMs = Date.parse("2026-12-30T03:30:00Z");
const endMs = Date.parse("2026-12-30T06:00:00Z");
const show = () => ClassState({ startMs, endMs });

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal("window", globalThis);
  vi.stubGlobal("document", { addEventListener: vi.fn(), removeEventListener: vi.fn() });
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it("changes at the class's start and end minutes without a reload", () => {
  vi.setSystemTime(startMs - 30_000);
  let shown = show();
  const changes: unknown[] = [shown];
  // As React does: ask again whenever the store says it changed.
  const stop = (react.store as Store).subscribe(() => {
    const next = show();
    if (next !== shown) changes.push(next);
    shown = next;
  });
  expect(changes).toEqual([""]);
  vi.advanceTimersByTime(31_000);
  expect(changes).toEqual(["", " · on now"]);
  vi.advanceTimersByTime(endMs - startMs - 60_000);
  expect(changes).toEqual(["", " · on now"]);
  vi.advanceTimersByTime(60_000);
  expect(changes).toEqual(["", " · on now", " · ended"]);
  stop();
  expect(vi.getTimerCount()).toBe(0);
});

it("shows nothing on the server and the first browser render, so hydration always matches", () => {
  vi.setSystemTime(startMs + 60_000);
  react.hydrating = true;
  expect(show()).toBeNull();
  react.hydrating = false;
  expect(show()).toBe(" · on now");
});
