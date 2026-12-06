"use client";

// The signed-in person's time zone, for values the browser works out (M5c, design spec 10.11): the
// readiness countdown, the sidebar's days left and the midnight refresh. The layout streams it in
// from the person's settings (<UserTimeZone>), and a save on Settings sends the new one. Until it
// arrives the zone is null, and those values show their "–" placeholder.
import { useEffect, useSyncExternalStore } from "react";
import type { TimeZone } from "@/lib/time-zone";

let current: TimeZone | null = null;
const listeners = new Set<() => void>();

function setZone(zone: TimeZone) {
  if (zone === current) return;
  current = zone;
  listeners.forEach((l) => l());
}

function subscribe(onChange: () => void) {
  listeners.add(onChange);
  return () => listeners.delete(onChange);
}

/** The person's zone, or null before the layout has sent it (and on the server). */
export function useUserTimeZone(): TimeZone | null {
  return useSyncExternalStore(
    subscribe,
    () => current,
    () => null,
  );
}

/** Hands the person's saved zone to the browser's clock values. Renders nothing. */
export function UserTimeZone({ zone }: { zone: TimeZone }) {
  useEffect(() => setZone(zone), [zone]);
  return null;
}
