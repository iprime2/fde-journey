"use client";

// Cross-device freshness (M13): a tick made on the phone shows on an open laptop tab without a
// reload. Saves reach the database at once; an open page just never asked again. So the page asks
// the server for its data again (router.refresh(), which keeps client state such as typed text and
// scroll) when the person comes back to the tab (it becomes visible, or the window gets focus), and
// once a minute while it stays visible. The rules are in lib/freshness.ts: at most once every 30
// seconds; never while the person is typing, has a dialog open or has unsaved text, or while the
// page holds refreshes (components/refreshHold.ts); and the minute check sleeps offline and after
// 15 minutes without interaction. A skipped refresh isn't queued: the next return or minute check
// asks again.
import { useRouter } from "next/navigation";
import { useEffect, useEffectEvent, useRef, useTransition } from "react";
import { type FocusedElement, REFRESH_INTERVAL_MS, type RefreshTrigger, isEditing, shouldRefresh } from "@/lib/freshness";
import { refreshHeld } from "./refreshHold";
import { useSaveStatus } from "./save/SaveStatusProvider";

/** What counts as the person being there, for the idle pause. */
const ACTIVITY_EVENTS = ["pointerdown", "pointermove", "keydown", "scroll", "touchstart", "wheel"] as const;

function focusedElement(): FocusedElement | null {
  const el = document.activeElement;
  if (!(el instanceof HTMLElement)) return null;
  const field = el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement ? el : null;
  return {
    tagName: el.tagName,
    type: el instanceof HTMLInputElement ? el.type : undefined,
    isContentEditable: el.isContentEditable,
    readOnly: field?.readOnly ?? false,
    disabled: field?.disabled ?? (el instanceof HTMLSelectElement ? el.disabled : false),
  };
}

/**
 * The app's dialogs are native <dialog> elements opened with showModal(). A page Next keeps mounted
 * but hidden doesn't count, so a dialog left open there can't stop refreshes for good.
 */
function dialogOpen(): boolean {
  for (const d of document.querySelectorAll<HTMLElement>("dialog[open], [role='dialog'], [aria-modal='true']")) {
    if (typeof d.checkVisibility !== "function" || d.checkVisibility()) return true;
  }
  return false;
}

export function PageFreshness() {
  const router = useRouter();
  const save = useSaveStatus();
  const [pending, startTransition] = useTransition();
  // Set on mount: the page has just been loaded, so its data is fresh.
  const lastRefreshAt = useRef(0);
  const lastActivityAt = useRef(0);
  const inFlight = useRef(false);
  useEffect(() => {
    inFlight.current = pending;
  }, [pending]);

  const attempt = useEffectEvent((trigger: RefreshTrigger) => {
    const now = Date.now();
    const decision = shouldRefresh({
      trigger,
      now,
      lastRefreshAt: lastRefreshAt.current,
      lastActivityAt: lastActivityAt.current,
      visible: document.visibilityState === "visible",
      online: navigator.onLine,
      editing: isEditing({ focused: focusedElement(), dialogOpen: dialogOpen(), unsavedText: save.unsaved.any(), held: refreshHeld() }),
      signedOut: save.signedOut,
      inFlight: inFlight.current,
    });
    if (decision !== "refresh") return;
    // Set before the refresh starts, so focus and visibilitychange firing together refresh once.
    lastRefreshAt.current = now;
    startTransition(() => router.refresh());
  });

  useEffect(() => {
    const now = Date.now();
    lastRefreshAt.current = now;
    lastActivityAt.current = now;
    let timer: number | undefined;
    const startTimer = () => {
      if (timer === undefined) timer = window.setInterval(() => attempt("minute"), REFRESH_INTERVAL_MS);
    };
    const stopTimer = () => {
      window.clearInterval(timer);
      timer = undefined;
    };
    const onReturn = () => {
      if (document.visibilityState !== "visible") return;
      // Coming back is interaction: the minute check runs again after an idle pause.
      lastActivityAt.current = Date.now();
      startTimer();
      attempt("return");
    };
    const onVisibility = () => {
      if (document.visibilityState === "visible") onReturn();
      else stopTimer();
    };
    const onActivity = () => {
      lastActivityAt.current = Date.now();
    };
    if (document.visibilityState === "visible") startTimer();
    document.addEventListener("visibilitychange", onVisibility);
    // Not captured: focus moving between elements inside the page isn't a return.
    window.addEventListener("focus", onReturn);
    // Captured, so scrolls inside scrolling boxes count too (scroll events don't bubble).
    for (const type of ACTIVITY_EVENTS) window.addEventListener(type, onActivity, { capture: true, passive: true });
    return () => {
      stopTimer();
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("focus", onReturn);
      for (const type of ACTIVITY_EVENTS) window.removeEventListener(type, onActivity, { capture: true });
    };
  }, []);

  return null;
}
