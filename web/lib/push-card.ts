// The Settings card "Notifications on this device" (M6b, design spec 11.13): which state it shows,
// its chip, and every line of its copy. Pure functions and constants, no browser or server code, so
// the card (components/settings/PushCard.tsx) and the unit tests share them.
import type { ChipState } from "./status";

/**
 * - unavailable (A): the server has no VAPID keys.
 * - home-screen (B1): iPhone or iPad, not opened from the Home Screen.
 * - unsupported (B2): no service worker, Push API or Notification API.
 * - off (C), blocked (D), on (E).
 * - checking (F1): before the first check in the browser. ("Working", F2, keeps the state shown
 *   and only changes the buttons, so it isn't a state here.)
 */
export type PushCardState = "unavailable" | "home-screen" | "unsupported" | "off" | "blocked" | "on" | "checking";

export type PermissionState = "default" | "granted" | "denied";

/** What the browser and server said, once the first check has run. */
export interface PushFacts {
  /** The server has its VAPID keys (getPushState().available). */
  available: boolean;
  /** iPhone, iPod or iPad (an iPad that reports a Mac counts). */
  ios: boolean;
  /** Opened from the Home Screen (navigator.standalone, or display-mode: standalone). */
  standalone: boolean;
  /** serviceWorker, PushManager and Notification all exist. */
  supported: boolean;
  /** Notification.permission. */
  permission: PermissionState;
  /** This browser has a push subscription. */
  subscribed: boolean;
  /**
   * The server knows that subscription as one of this person's devices: true or false, or null
   * when it couldn't be asked (offline). Without an answer, a subscription counts as On.
   */
  known: boolean | null;
}

/** The card's state, worked out in the spec's order: A, B1, B2, then D, E, C. */
export function pushCardState(facts: PushFacts | null): PushCardState {
  if (facts === null) return "checking";
  if (!facts.available) return "unavailable";
  if (facts.ios && !facts.standalone) return "home-screen";
  if (!facts.supported) return "unsupported";
  if (facts.permission === "denied") return "blocked";
  if (facts.permission === "granted" && facts.subscribed && facts.known !== false) return "on";
  return "off";
}

/** The chip in the card's head. Null while checking (a skeleton pill shows instead). */
export function pushChip(state: PushCardState): ChipState | null {
  switch (state) {
    case "on":
      return { label: "On", variant: "ok" };
    case "off":
      return { label: "Off", variant: "neutral" };
    case "blocked":
      return { label: "Blocked", variant: "warn" };
    case "home-screen":
      return { label: "Home Screen only", variant: "neutral" };
    case "unavailable":
    case "unsupported":
      return { label: "Not available", variant: "neutral" };
    case "checking":
      return null;
  }
}

/** iPhone or iPad from the user agent: iPadOS reports a Mac, so "Macintosh" with touch counts. */
export function isIosDevice(userAgent: string, maxTouchPoints: number): boolean {
  return /\b(iPhone|iPad|iPod)\b/.test(userAgent) || isIpadAsMac(userAgent, maxTouchPoints);
}

/** An iPad that says it's a Mac. The server names the device "… on iPad" from this flag. */
export function isIpadAsMac(userAgent: string, maxTouchPoints: number): boolean {
  return /\bMacintosh\b/.test(userAgent) && maxTouchPoints > 1;
}

/** The VAPID public key (base64url, as the server gives it) as bytes for applicationServerKey. */
export function keyToBytes(base64url: string): Uint8Array<ArrayBuffer> {
  const padded = base64url.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - (base64url.length % 4)) % 4);
  const raw = atob(padded);
  const bytes = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
  return bytes;
}

/** This device first, then newest added first. */
export function orderDevices<T extends { id: string; createdAt: string }>(devices: readonly T[], thisId: string | null): T[] {
  return [...devices].sort((a, b) => {
    if (a.id === thisId) return -1;
    if (b.id === thisId) return 1;
    return Date.parse(b.createdAt) - Date.parse(a.createdAt) || (a.id < b.id ? 1 : -1);
  });
}

/**
 * Where focus goes after a row is removed: the next row's id, or the previous row's if it was the
 * last, or null (the list is empty: the "Your devices" heading).
 */
export function focusAfterRemove(ids: readonly string[], removed: string): string | null {
  const index = ids.indexOf(removed);
  const rest = ids.filter((id) => id !== removed);
  if (rest.length === 0) return null;
  if (index < 0) return rest[0];
  return rest[Math.min(index, rest.length - 1)];
}

// ---- Copy (design spec 11.13, exact)

export const PUSH_COPY = {
  title: "Notifications on this device",
  devicesTitle: "Your devices",
  noDevices: "No devices yet.",
  thisDevice: "This device",
  turnOn: "Turn on notifications",
  turningOn: "Turning on…",
  turnOff: "Turn off notifications",
  turningOff: "Turning off…",
  sendTest: "Send a test notification",
  sending: "Sending…",
  remove: "Remove",
  removing: "Removing…",
  state: {
    unavailable: "Notifications on this device aren't available yet.",
    unsupported:
      "This browser can't show notifications from FDE Journey. Recent versions of Chrome, Edge, Firefox and Safari can. Private or incognito windows usually can't.",
    offAsk:
      "When you turn them on, your browser asks whether to allow notifications from FDE Journey. Choose Allow. You'll only get notifications about new reading and learning resources.",
    offGranted:
      "Your browser already allows notifications from FDE Journey, so it won't ask again. You'll only get notifications about new reading and learning resources.",
    blocked: "Your browser is blocking notifications from FDE Journey, so the app can't ask again. To allow them:",
    on: "This device gets a notification when new reading or a learning resource is added.",
  },
  homeScreenSteps: [
    "Tap Share (the square with an arrow pointing up).",
    "Choose Add to Home Screen, then Add.",
    "Open FDE Journey from your Home Screen, sign in, and come back here to turn notifications on.",
  ],
  homeScreenNote: "Needs iOS or iPadOS 16.4 or later.",
  allowSteps: [
    "On a computer: click the icon at the left of the address bar, find Notifications and choose Allow. Then reload this page.",
    "On Android: tap the icon at the left of the address bar, then Permissions, and allow Notifications. Then reload this page.",
    "In the Home Screen app on iPhone or iPad: open the Settings app, then Notifications, then FDE Journey, and turn on Allow Notifications.",
  ],
  allowNote: "The steps can differ a little between browsers.",
  result: {
    on: "Notifications are on for this device.",
    blockChosen: "You chose Block, so notifications stay off. You can allow them later in your browser's settings.",
    promptClosed: "Nothing changed. Notifications are still off.",
    off: "Notifications are off for this device.",
    testSent:
      "Test sent. It should arrive within a minute. If it doesn't, check that this device allows notifications from your browser and that Do Not Disturb or Focus is off.",
    removedThis: "Removed this device. Notifications are off for it.",
    allowedAgain: "Your browser now allows notifications. Turn them on to finish.",
  },
  error: {
    subscribe: "Couldn't turn on notifications. Try again. Private or incognito windows often can't get them.",
    save: "Couldn't turn on notifications, and nothing was changed. Try again.",
    limit: "You have notifications on 10 devices. Remove one below, then try again.",
    off: "Couldn't turn off notifications. They're still on. Try again.",
    test: "Couldn't send the test. Try again.",
    gone: "Notifications on this device had stopped working, so they're off now. Turn them on again to fix it.",
    tooSoon: "You sent a test less than a minute ago. Try again in a minute.",
  },
} as const;

/** The intro paragraph's text around its "Notifications page" link. */
export const PUSH_INTRO = {
  before:
    "Get a notification on this phone or computer when new reading or a learning resource is added. The same news is always on the ",
  link: "Notifications page",
  after: ", so nothing is lost if this stays off.",
} as const;

export const removedLine = (label: string) => `Removed ${label}.`;
export const removeFailedLine = (label: string) => `Couldn't remove ${label}. Try again.`;

/** The state text for C (Off), which depends on whether the browser has been asked yet. */
export const offText = (permission: PermissionState) => (permission === "granted" ? PUSH_COPY.state.offGranted : PUSH_COPY.state.offAsk);

/** What "Send a test notification" shows for each result: a status line, or an error line. */
export type TestPushResult = "sent" | "failed" | "gone" | "too-soon";
export function testResultLine(result: TestPushResult): { status: string } | { error: string } {
  switch (result) {
    case "sent":
      return { status: PUSH_COPY.result.testSent };
    case "gone":
      return { error: PUSH_COPY.error.gone };
    case "too-soon":
      return { error: PUSH_COPY.error.tooSoon };
    case "failed":
      return { error: PUSH_COPY.error.test };
  }
}
