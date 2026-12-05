"use client";

// The unread notifications badge (design spec 11.6) on the sidebar's Notifications link, the More
// sheet's Notifications row and the More button. The number comes from the server with the
// navigation (one cached query per request; no polling). Opening /notifications clears every badge
// at once in the browser (clearUnread); the server's own value follows on the next navigation.
//
// The badge itself is aria-hidden: the link's or button's name carries the real number (never
// "9+"), through UnreadLabel: "Notifications, 3 new" and "More, 3 new notifications". Count
// changes are not announced (they only happen on navigation).
import { useSyncExternalStore } from "react";
import { badgeLabel } from "@/lib/content-view";
import { cn } from "../cn";

/** What the server knows: the unread count, and when the newest unread notice was published (ISO). */
export interface UnreadState {
  unread: number;
  newest: string | null;
}

export const NO_UNREAD: UnreadState = { unread: 0, newest: null };

// Notices up to this time (ISO) were seen in this browser tab, after the server's count was read.
let clearedUpTo: string | null = null;
const listeners = new Set<() => void>();

function subscribe(onChange: () => void) {
  listeners.add(onChange);
  return () => {
    listeners.delete(onChange);
  };
}

/** The notifications page was shown with notices up to `upTo`: no badge for those any more. */
export function clearUnread(upTo: string) {
  if (clearedUpTo !== null && clearedUpTo >= upTo) return;
  clearedUpTo = upTo;
  listeners.forEach((l) => l());
}

/** The number to show: the server's, unless everything it counted has been seen here since. */
export function useUnread({ unread, newest }: UnreadState): number {
  const cleared = useSyncExternalStore(
    subscribe,
    () => clearedUpTo,
    () => null,
  );
  if (unread < 1) return 0;
  if (cleared !== null && newest !== null && newest <= cleared) return 0;
  return unread;
}

/**
 * A label whose name carries the unread count: "Notifications" on screen, and the whole name as one
 * hidden text ("Notifications, 3 new"; "More, 3 new notifications"). One text, because a separate
 * hidden ", 3 new" is read with a space before the comma. Just the label at 0.
 */
export function UnreadLabel({ label, state, more = false }: { label: string; state: UnreadState; more?: boolean }) {
  const n = useUnread(state);
  if (n === 0) return label;
  return (
    <>
      <span aria-hidden="true">{label}</span>
      <span className="sr-only">{`${label}, ${n} new${more ? " notifications" : ""}`}</span>
    </>
  );
}

const BADGE =
  "inline-flex items-center justify-center rounded-full bg-accent font-mono text-xs font-semibold tabular-nums leading-none text-accent-ink forced-colors:border forced-colors:border-[CanvasText]";

/**
 * "1" to "9", then "9+"; nothing at 0 (no "0", no dot). `onIcon`: the smaller badge over the More
 * icon, with a 2 px surface ring that separates it from the icon.
 */
export function UnreadBadge({ state, onIcon = false, className }: { state: UnreadState; onIcon?: boolean; className?: string }) {
  const label = badgeLabel(useUnread(state));
  if (!label) return null;
  return (
    <span
      aria-hidden="true"
      data-unread-badge=""
      className={cn(BADGE, onIcon ? "absolute -top-1.5 -right-2.5 h-4 min-w-4 px-1 ring-2 ring-surface" : "h-5 min-w-5 px-1.5", className)}
    >
      {label}
    </span>
  );
}
