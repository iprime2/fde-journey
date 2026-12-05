// Browser push (M6b): checking a browser's subscription and naming the device. Pure functions, no
// database and no secrets, so they are easy to test; the Server Actions (app/actions/push.ts) use
// them before anything is stored.
//
// A subscription is what the browser's PushSubscription.toJSON() gives:
//   { endpoint: "https://fcm.googleapis.com/fcm/send/…", expirationTime: null, keys: { p256dh, auth } }
// The server later sends an HTTPS request to the endpoint, so the endpoint must be https on a known
// push service: a made-up endpoint can't make the server call any other address. Server-only: it
// uses Node's legacy URL parser, the one web-push sends with.
import "server-only";
import { parse as legacyParse } from "node:url";

/** Longest endpoint accepted. Real ones are 150 to 500 characters; the table allows the same. */
export const ENDPOINT_MAX = 2048;
/** Longest label stored ("Samsung Internet on Android" is 27). */
export const LABEL_MAX = 60;
/** Only this much of the user agent is read. */
const USER_AGENT_MAX = 512;

/**
 * The push services browsers use (lead decision 7, M6-DESIGN.md): a host matches if it is exactly
 * one of PUSH_HOSTS, or ends with "." and one of PUSH_HOST_SUFFIXES. Nothing else, so a made-up
 * endpoint can never make the server send a request to another host (an internal one, say).
 * - Chrome, Edge on Android, Opera, Samsung Internet and other Chromium browsers: Firebase Cloud Messaging.
 * - Firefox: Mozilla's push service.
 * - Safari (macOS 13+, iOS and iPadOS 16.4+ from the Home Screen): Apple's push service.
 * - Edge on Windows: Windows Push Notification Services.
 */
export const PUSH_HOSTS: readonly string[] = ["fcm.googleapis.com", "updates.push.services.mozilla.com", "web.push.apple.com"];
export const PUSH_HOST_SUFFIXES: readonly string[] = ["notify.windows.com", "push.apple.com"];

export function isKnownPushHost(hostname: string): boolean {
  const host = hostname.toLowerCase();
  return PUSH_HOSTS.includes(host) || PUSH_HOST_SUFFIXES.some((suffix) => host.endsWith(`.${suffix}`));
}

/** A checked subscription, keys as unpadded base64url (as the table stores them). */
export interface PushSubscriptionInput {
  endpoint: string;
  p256dh: string;
  auth: string;
}

export type ParsedSubscription = { ok: true; value: PushSubscriptionInput } | { ok: false; field: "subscription" | "endpoint" | "keys"; message: string };

const NOT_A_SUBSCRIPTION = "This browser sent something that isn't a push subscription. Try turning notifications on again.";
const UNKNOWN_SERVICE = "This browser's push service isn't supported, so notifications can't be turned on here.";

/**
 * base64url (or plain base64, which some browsers' older APIs give) decoded to bytes, padding
 * optional; null for anything else. The result is re-encoded by the caller as unpadded base64url.
 */
function decodeKey(value: unknown, maxLength: number): Buffer | null {
  if (typeof value !== "string" || value.length === 0 || value.length > maxLength) return null;
  if (!/^[A-Za-z0-9_\-+/]+={0,2}$/.test(value)) return null;
  return Buffer.from(value.replace(/=+$/, "").replace(/\+/g, "-").replace(/\//g, "_"), "base64url");
}

/** A plain DNS host name, lower case: letters, digits and hyphens, at least two labels. */
const PLAIN_HOST = /^[a-z0-9-]+(\.[a-z0-9-]+)+$/;
/** Printable ASCII with no space or backslash: what real endpoints are made of. */
const PLAIN_TEXT = /^[\x21-\x5b\x5d-\x7e]+$/;

/**
 * The endpoint, if it is an https address on a known push service, written plainly. Two URL
 * parsers read it: the WHATWG one here, and Node's legacy url.parse() in web-push, which decides
 * where the request really goes. They read odd host names differently ("https://10.0.0.5;.push.apple.com/"
 * is a push.apple.com host to one and 10.0.0.5 to the other), so the endpoint must be one both
 * agree on:
 * - only printable ASCII, no spaces or backslashes;
 * - the WHATWG host a plain lower-case DNS name, on the allowlist;
 * - the raw text starting with exactly "https://{that host}/": no user, password, port, upper case,
 *   percent-encoding or Unicode in the host as written;
 * - url.parse() reading the same host, with no user or port.
 * Used on save and again before each send (lib/push.ts).
 */
export function parseEndpoint(value: unknown): string | null {
  if (typeof value !== "string" || value.length === 0 || value.length > ENDPOINT_MAX) return null;
  if (!PLAIN_TEXT.test(value) || !value.startsWith("https://")) return null;
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return null;
  }
  const host = url.hostname;
  if (url.protocol !== "https:" || url.username || url.password || url.port) return null;
  if (!PLAIN_HOST.test(host) || !value.startsWith(`https://${host}/`)) return null;
  let legacy: ReturnType<typeof legacyParse>;
  try {
    legacy = legacyParse(value);
  } catch {
    return null;
  }
  if (legacy.protocol !== "https:" || legacy.hostname !== host || legacy.auth || legacy.port) return null;
  return isKnownPushHost(host) ? value : null;
}

/**
 * Checks a subscription from the browser. Endpoint: https, at most ENDPOINT_MAX characters, on a
 * known push service. Keys: p256dh a P-256 public key (65 bytes, starting 0x04), auth 16 bytes.
 * `expirationTime` and anything else are ignored.
 */
export function parseSubscription(input: unknown): ParsedSubscription {
  if (typeof input !== "object" || input === null || Array.isArray(input)) return { ok: false, field: "subscription", message: NOT_A_SUBSCRIPTION };
  const { endpoint, keys } = input as { endpoint?: unknown; keys?: unknown };
  if (typeof endpoint !== "string" || endpoint.length === 0 || endpoint.length > ENDPOINT_MAX || !/^https:\/\//.test(endpoint)) {
    return { ok: false, field: "endpoint", message: NOT_A_SUBSCRIPTION };
  }
  const cleanEndpoint = parseEndpoint(endpoint);
  if (!cleanEndpoint) return { ok: false, field: "endpoint", message: UNKNOWN_SERVICE };
  if (typeof keys !== "object" || keys === null || Array.isArray(keys)) return { ok: false, field: "keys", message: NOT_A_SUBSCRIPTION };
  const { p256dh, auth } = keys as { p256dh?: unknown; auth?: unknown };
  const publicKey = decodeKey(p256dh, 100);
  const secret = decodeKey(auth, 30);
  if (!publicKey || publicKey.length !== 65 || publicKey[0] !== 0x04 || !secret || secret.length !== 16) {
    return { ok: false, field: "keys", message: NOT_A_SUBSCRIPTION };
  }
  return { ok: true, value: { endpoint: cleanEndpoint, p256dh: publicKey.toString("base64url"), auth: secret.toString("base64url") } };
}

/** An endpoint the browser sent to turn notifications off: a string of a sane length, else null. */
export function parseEndpointToRemove(value: unknown): string | null {
  return typeof value === "string" && value.length > 0 && value.length <= ENDPOINT_MAX ? value : null;
}

/** First match wins: Edge, Opera and Samsung Internet also say "Chrome", Chrome also says "Safari". */
const BROWSERS: readonly [RegExp, string][] = [
  [/\bEdg(e|A|iOS)?\//, "Edge"],
  [/\bOPR\/|\bOpera\b/, "Opera"],
  [/\bSamsungBrowser\//, "Samsung Internet"],
  [/\bFirefox\/|\bFxiOS\//, "Firefox"],
  [/\bChrome\/|\bCriOS\/|\bChromium\//, "Chrome"],
  [/\bVersion\/[\d.]+.*\bSafari\//, "Safari"],
];

/** iPhone and iPad before Mac: iOS user agents say "like Mac OS X". Android before Linux. */
const SYSTEMS: readonly [RegExp, string][] = [
  [/\biPhone\b|\biPod\b/, "iPhone"],
  [/\biPad\b/, "iPad"],
  [/\bAndroid\b/, "Android"],
  [/\bCrOS\b/, "ChromeOS"],
  [/\bWindows\b/, "Windows"],
  [/\bMacintosh\b|\bMac OS X\b/, "Mac"],
  [/\bLinux\b/, "Linux"],
];

/** What the card tells the server about the browser, besides its user agent (design spec 11.13). */
export interface DeviceFlags {
  /** Opened from the Home Screen (navigator.standalone, or display-mode: standalone). */
  standalone?: unknown;
  /** An iPad that reports itself as a Mac ("Macintosh" with more than one touch point). */
  isIpad?: unknown;
}

/** The flags the browser sent alongside the subscription; anything but `true` counts as false. */
export function deviceFlags(input: unknown): { standalone: boolean; isIpad: boolean } {
  const flags = typeof input === "object" && input !== null ? (input as DeviceFlags) : {};
  return { standalone: flags.standalone === true, isIpad: flags.isIpad === true };
}

/**
 * A short device name for the Settings list, from the browser's user agent and the card's two
 * flags (design spec 11.13): "{browser} on {system}" ("Chrome on Mac", "Safari on iPhone"), "A
 * browser on Windows" for an unknown browser, just the browser when the system is unknown, "A
 * browser" when neither is known, and "Home Screen app on iPhone" or "… on iPad" for the iOS Home
 * Screen app. An iPad that reports a Mac (isIpad) counts as an iPad. Only this name is stored,
 * never the user agent. Never longer than LABEL_MAX, never empty.
 */
export function deviceLabel(userAgent: string | null | undefined, flags: { standalone?: boolean; isIpad?: boolean } = {}): string {
  const ua = typeof userAgent === "string" ? userAgent.slice(0, USER_AGENT_MAX) : "";
  const browser = BROWSERS.find(([pattern]) => pattern.test(ua))?.[1] ?? null;
  let system = SYSTEMS.find(([pattern]) => pattern.test(ua))?.[1] ?? null;
  if (flags.isIpad === true && (system === "Mac" || system === null)) system = "iPad";
  const ios = system === "iPhone" || system === "iPad";
  const label = ios && flags.standalone === true ? `Home Screen app on ${system}` : system ? `${browser ?? "A browser"} on ${system}` : (browser ?? "A browser");
  return label.slice(0, LABEL_MAX);
}
