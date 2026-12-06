"use client";

// The signed-in person's time zone, for values the browser works out (M5c, design spec 10.11): the
// readiness countdown, the sidebar's days left and the midnight refresh. The layout streams it in
// from the person's settings (<UserTimeZone>); a save on Settings sets the new one at once
// (setUserTimeZone), and the revalidated layout then sends the same. Until it arrives the zone is
// null, and those values show their "–" placeholder.
import { useEffect, useSyncExternalStore } from "react";
import type { TimeZone } from "@/lib/time-zone";

let current: TimeZone | null = null;
const listeners = new Set<() => void>();

/** Sets the person's zone in this tab (the layout does, and the Settings card after a save). */
export function setUserTimeZone(zone: TimeZone) {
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
  useEffect(() => setUserTimeZone(zone), [zone]);
  return null;
}
