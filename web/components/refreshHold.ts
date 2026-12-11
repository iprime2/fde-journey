"use client";

// Lets a page hold off the quiet refresh on return and at the minute check (M13,
// components/PageFreshness.tsx) while a refresh would undo what the person did there. The admin
// lists use it once "Load more" has added rows: fresh data from the server replaces the list with
// its first page, so the rows read so far, and focus among them, would go.
//
// Kept outside React state: nothing re-renders when a hold starts or ends. A page Next keeps
// mounted but hidden runs its effects' cleanups, so a hidden page never holds.
import { useEffect } from "react";

const holds = new Set<symbol>();

/** Holds refreshes while `on` and the component is shown. */
export function useHoldRefresh(on: boolean) {
  useEffect(() => {
    if (!on) return;
    const hold = Symbol("refresh hold");
    holds.add(hold);
    return () => {
      holds.delete(hold);
    };
  }, [on]);
}

/** Whether any shown component holds refreshes now. */
export const refreshHeld = () => holds.size > 0;

/** Whether two flat form records hold the same values (a draft against its empty or saved form). */
export function sameFields<T extends object>(a: T, b: T): boolean {
  return (Object.keys(a) as (keyof T)[]).every((k) => a[k] === b[k]);
}
