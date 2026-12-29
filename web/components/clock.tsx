"use client";

// Values that depend on the current time: worked out in the browser and refreshed every minute. The
// next Scaler class is in IST; the countdowns count days in the person's time zone (M5c). The server
// render (and the first browser render) show "–" (design spec 4, Facts), as do the countdowns until
// the person's zone has arrived.
import { useSyncExternalStore } from "react";
import { CLASS_SCHEDULE, READINESS_REVIEW } from "@/content/schedule";
import { classStateText, countdownLabel, dateIn, daysLeftLabel, nextClassLabel } from "@/lib/dates";
import { useUserTimeZone } from "./UserTimeZone";

const listeners = new Set<() => void>();
let timer: number | undefined;

function tick() {
  listeners.forEach((l) => l());
  timer = window.setTimeout(tick, 60_000 - (Date.now() % 60_000) + 50);
}

function subscribe(onChange: () => void) {
  listeners.add(onChange);
  if (listeners.size === 1) {
    timer = window.setTimeout(tick, 60_000 - (Date.now() % 60_000) + 50);
    document.addEventListener("visibilitychange", notifyAll);
  }
  return () => {
    listeners.delete(onChange);
    if (listeners.size === 0) {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", notifyAll);
    }
  };
}

function notifyAll() {
  listeners.forEach((l) => l());
}

/** The current minute (epoch ms, rounded down), or null before the browser has rendered. */
export function useCurrentMinute(): number | null {
  return useSyncExternalStore(
    subscribe,
    () => Math.floor(Date.now() / 60_000) * 60_000,
    () => null,
  );
}

function Pending() {
  return (
    <>
      <span aria-hidden="true">–</span>
      <span className="sr-only">Loading</span>
    </>
  );
}

/** `dated`: always "Wed 30 Dec, 09:00 IST", never "Today", which is India's day (Home's phase panel). */
export function NextClass({ dated = false }: { dated?: boolean }) {
  const now = useCurrentMinute();
  return now === null ? <Pending /> : <>{nextClassLabel(now, CLASS_SCHEDULE, { dated })}</>;
}

/** " · on now" or " · ended" after today's class (design spec 30.3); nothing before it, or before the browser has rendered. */
export function ClassState({ startMs, endMs }: { startMs: number; endMs: number }) {
  const now = useCurrentMinute();
  return now === null ? null : classStateText(now, { startMs, endMs });
}

export function Countdown() {
  const now = useCurrentMinute();
  const zone = useUserTimeZone();
  return now === null || zone === null ? <Pending /> : <>{countdownLabel(dateIn(now, zone), READINESS_REVIEW)}</>;
}

/** Sidebar footer: "82 days left". */
export function DaysLeft() {
  const now = useCurrentMinute();
  const zone = useUserTimeZone();
  return now === null || zone === null ? <Pending /> : <>{daysLeftLabel(dateIn(now, zone), READINESS_REVIEW)}</>;
}
