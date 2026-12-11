// Cross-device freshness (M13, PLAN.md): an open page reloads its data quietly when the person
// comes back to it, and once a minute while it stays in view, so a tick made on the phone shows on
// a laptop tab without a manual reload. These are the pure rules; components/PageFreshness.tsx
// listens to the browser and asks them. The owner chose this over server-sent events, which would
// hold a server function open per tab and keep the free database awake.

/** At most one refresh in this long, whatever asked for it (return and focus often fire together). */
export const REFRESH_MIN_GAP_MS = 30_000;
/** While the page stays visible, check this often. */
export const REFRESH_INTERVAL_MS = 60_000;
/**
 * The minute check stops after this long without a pointer, key, scroll or touch, so a tab left
 * open all day doesn't keep the database awake. Coming back to the tab, or any interaction, starts it again.
 */
export const IDLE_AFTER_MS = 15 * 60_000;
/**
 * Focus in a field counts as typing only this long after the last key, input or change in it.
 * Browsers put focus back where it was when the person returns to a tab, so focus alone would
 * hold refreshes for good (a search box left focused, say). Typed text that isn't saved yet is
 * protected separately: the forms hold refreshes while they have it (components/refreshHold.ts).
 */
export const TYPING_PAUSE_MS = 45_000;

/**
 * What asked for a refresh:
 * - "return": the tab became visible or the window got focus;
 * - "minute": the timer that runs while the tab is visible.
 */
export type RefreshTrigger = "return" | "minute";

export interface RefreshInput {
  trigger: RefreshTrigger;
  now: number;
  /** When the page's data was last fetched: the page load, or the last refresh started here. */
  lastRefreshAt: number;
  /** The last pointer, key, scroll or touch (or return to the tab). */
  lastActivityAt: number;
  /** `document.visibilityState === "visible"`. */
  visible: boolean;
  /** The browser reports a connection. */
  online: boolean;
  /** Typing, a dialog open, unsaved text or a page holding refreshes (see `isEditing`). */
  editing: boolean;
  /** The sign-in was refused since the page loaded; a refresh would leave for /login. */
  signedOut: boolean;
  /** A refresh started here hasn't finished yet. */
  inFlight: boolean;
}

/**
 * "refresh", or why not. Nothing is remembered for a skip: the next trigger asks again, so a
 * refresh skipped while typing happens at the next return or minute check once typing stops.
 */
export type RefreshDecision = "refresh" | "hidden" | "offline" | "signed-out" | "busy" | "editing" | "too-soon" | "idle";

export function shouldRefresh(s: RefreshInput): RefreshDecision {
  if (!s.visible) return "hidden";
  // Offline, Next would answer a failed refresh with a full page load, which shows the browser's
  // offline page and drops anything typed.
  if (!s.online) return "offline";
  if (s.signedOut) return "signed-out";
  if (s.inFlight) return "busy";
  if (s.editing) return "editing";
  if (s.now - s.lastRefreshAt < REFRESH_MIN_GAP_MS) return "too-soon";
  // Only the minute check sleeps; coming back to the tab always counts.
  if (s.trigger === "minute" && s.now - s.lastActivityAt >= IDLE_AFTER_MS) return "idle";
  return "refresh";
}

/** Input types that don't take typed text: focus on them is not typing. */
const NOT_TEXT_INPUTS = new Set(["checkbox", "radio", "button", "submit", "reset", "range", "color", "file", "image", "hidden"]);

/** The focused element, as far as the rule needs it (`document.activeElement`). */
export interface FocusedElement {
  /** Upper case, as the DOM gives it ("INPUT"). */
  tagName: string;
  /** An input's type ("" or unknown types count as text, as browsers treat them). */
  type?: string;
  isContentEditable?: boolean;
  readOnly?: boolean;
  disabled?: boolean;
}

/** Whether focus is in a control the person types or picks in: text inputs, textareas, selects, editable text. */
export function isTextEntry(el: FocusedElement | null): boolean {
  if (!el) return false;
  if (el.isContentEditable) return true;
  // A read-only or disabled field can hold focus but can't be edited, so a refresh can't disturb it.
  if (el.readOnly || el.disabled) return false;
  switch (el.tagName) {
    case "TEXTAREA":
    case "SELECT":
      return true;
    case "INPUT":
      return !NOT_TEXT_INPUTS.has((el.type ?? "").toLowerCase());
    default:
      return false;
  }
}

/**
 * Whether the person is in the middle of something a refresh could disturb:
 * - typing: focus in a text entry control that they typed or picked in within `TYPING_PAUSE_MS`;
 * - a dialog open (the app's dialogs are modal; their lists come from the page at open);
 * - a note, link or Weekly notes change not saved yet. A refresh keeps such text, but saves that
 *   fail usually mean a bad connection, and Next answers a failed refresh with a full page load;
 * - the page holds refreshes: a form with typed changes not saved yet, or an admin list showing
 *   more than its first page (components/refreshHold.ts).
 */
export function isEditing(s: {
  now: number;
  focused: FocusedElement | null;
  /** When the person last typed or picked in the focused element (null: their last key, input or change was elsewhere). */
  focusedTypedAt: number | null;
  dialogOpen: boolean;
  unsavedText: boolean;
  held: boolean;
}): boolean {
  const typing = isTextEntry(s.focused) && s.focusedTypedAt !== null && s.now - s.focusedTypedAt < TYPING_PAUSE_MS;
  return typing || s.dialogOpen || s.unsavedText || s.held;
}
