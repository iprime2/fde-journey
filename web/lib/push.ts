// Browser push notifications (M6b, docs/M6-DESIGN.md). Server-only: it holds the VAPID private key
// and is the only module that imports `web-push` (tests/unit/push-bundle.test.ts checks that, and
// that the proxy never reaches this file).
//
// - Config: VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY and VAPID_SUBJECT. With any of them missing or
//   malformed, push is off: pushAvailable() is false, nothing is sent, the Settings card says it
//   isn't available yet, and publishing works as before.
// - Sending: sendToAll() (a first publish, scheduled with Next's after() so the admin's response
//   isn't held up) and sendTest() (one user's own devices). A few requests at a time, a short TTL
//   (how long the push service keeps a notice for a device that is offline) and a socket timeout.
//   A 404 or 410 from the push service means the subscription is gone: its row is deleted. A
//   success sets last_success_at.
// - Logs: error names and status codes only, never an endpoint, a key or the payload.
// - Neither ever throws into its caller.
import "server-only";
import { createECDH } from "node:crypto";
import { sql } from "drizzle-orm";
import { after } from "next/server";
import type { RequestOptions } from "web-push";
import { type Db, getDb } from "@/db/client";
import { ownerGithubId } from "./owner";
import { type PushDeviceRow, type PushTarget, deleteDevice, listDevices, markDelivered } from "./push-db";
import { pushAgent } from "./push-network";
import { parseEndpoint } from "./push-subscription";
import { describeError, withSafeErrors } from "./safe-log";
import { requireUser } from "./session";
import { signupMode } from "./signup-mode";

type Env = Record<string, string | undefined>;

/**
 * What the service worker (public/sw.js) shows (design spec 11.13, "The notification"): the app's
 * name, one line, where a tap goes, and a tag so a repeat replaces the earlier notice.
 */
export interface PushPayload {
  title: "FDE Journey";
  /** "New reading: {title}", the same text as the in-app notice. At most PUSH_BODY_MAX characters. */
  body: string;
  /** A path in the app ("/reading#item-xp3"), the same link as the in-app notice. */
  url: string;
  /** "item-xp3" for a new item, "test" for the test notice. */
  tag: string;
}

export const PUSH_TITLE = "FDE Journey" as const;
export const PUSH_BODY_MAX = 500;
/** Requests to push services at once. */
export const PUSH_CONCURRENCY = 5;
/** A new item's notice: kept for an offline device for 3 days (lead decision 8). The in-app list keeps it anyway. */
export const PUBLISH_TTL_SECONDS = 3 * 24 * 60 * 60;
/** A test notice is only useful right away. */
export const TEST_TTL_SECONDS = 5 * 60;
/** Each push service request gives up after this long. */
export const PUSH_TIMEOUT_MS = 10_000;
/** A publish stops starting new requests after this long (after() runs within the function's time limit). */
export const SEND_ALL_DEADLINE_MS = 25_000;
/** The most subscriptions one publish sends to (well above the user cap). */
export const SEND_ALL_LIMIT = 10_000;

export interface VapidConfig {
  publicKey: string;
  privateKey: string;
  subject: string;
}

const PUBLIC_KEY = /^[A-Za-z0-9_-]{87}$/;
const PRIVATE_KEY = /^[A-Za-z0-9_-]{43}$/;
const MAILTO = /^mailto:[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validSubject(subject: string): boolean {
  if (MAILTO.test(subject)) return true;
  try {
    const url = new URL(subject);
    return url.protocol === "https:" && !url.username && !url.password;
  } catch {
    return false;
  }
}

/** Warnings already printed: each one once per process. */
const warned = new Set<string>();
function warnOnce(message: string) {
  if (!warned.has(message)) console.warn(message);
  warned.add(message);
}

/** The last key pair checked, so the check runs once per pair, not on every request. */
let checkedPair: { publicKey: string; privateKey: string; matches: boolean } | null = null;

/** True when `privateKey` is the private half of `publicKey` (P-256, as web-push generates them). */
function keysMatch(publicKey: string, privateKey: string): boolean {
  if (checkedPair && checkedPair.publicKey === publicKey && checkedPair.privateKey === privateKey) return checkedPair.matches;
  let matches = false;
  try {
    const ecdh = createECDH("prime256v1");
    ecdh.setPrivateKey(Buffer.from(privateKey, "base64url"));
    matches = ecdh.getPublicKey().toString("base64url") === publicKey;
  } catch {
    matches = false;
  }
  checkedPair = { publicKey, privateKey, matches };
  return matches;
}

/**
 * The VAPID settings, or null when push is off: any of the three missing, or present but not in
 * the shape web-push needs (keys as `npx web-push generate-vapid-keys` prints them; the subject an
 * https URL or a mailto: address), or the two keys not a pair. Each problem is logged once, by
 * variable name only.
 */
export function vapidConfig(env: Env = process.env): VapidConfig | null {
  const publicKey = env.VAPID_PUBLIC_KEY?.trim() ?? "";
  const privateKey = env.VAPID_PRIVATE_KEY?.trim() ?? "";
  const subject = env.VAPID_SUBJECT?.trim() ?? "";
  if (!publicKey || !privateKey || !subject) return null;
  const bad = [
    PUBLIC_KEY.test(publicKey) && Buffer.from(publicKey, "base64url")[0] === 0x04 ? null : "VAPID_PUBLIC_KEY",
    PRIVATE_KEY.test(privateKey) ? null : "VAPID_PRIVATE_KEY",
    validSubject(subject) ? null : "VAPID_SUBJECT",
  ].filter((name) => name !== null);
  if (bad.length > 0) {
    warnOnce(`Push is off: ${bad.join(", ")} ${bad.length === 1 ? "is" : "are"} not in the expected format.`);
    return null;
  }
  if (!keysMatch(publicKey, privateKey)) {
    warnOnce("Push is off: VAPID_PUBLIC_KEY and VAPID_PRIVATE_KEY are not a key pair.");
    return null;
  }
  return { publicKey, privateKey, subject };
}

/** True when push is set up. False means nothing is ever sent. */
export const pushAvailable = (env: Env = process.env): boolean => vapidConfig(env) !== null;

/** What happened to one round of sending. Counts only. */
export interface SendSummary {
  /** Accepted by the push service. */
  sent: number;
  /** Gone (404 or 410): the subscription was deleted. */
  gone: number;
  /** Any other failure, or an endpoint not on a known push service (not sent). Logged as names and codes; the subscription is kept. */
  failed: number;
  /** Not tried: the deadline passed first. Logged as a count. */
  skipped: number;
}

const NOTHING_SENT: SendSummary = { sent: 0, gone: 0, failed: 0, skipped: 0 };

/** `web-push`, loaded when first needed (a CommonJS module: its exports may sit on `default`). */
async function loadWebPush(): Promise<typeof import("web-push")> {
  const mod = (await import("web-push")) as typeof import("web-push") & { default?: typeof import("web-push") };
  return typeof mod.sendNotification === "function" ? mod : (mod.default ?? mod);
}

/** The push service's HTTP status on a failed send (WebPushError.statusCode), or null. */
function statusOf(error: unknown): number | null {
  const status = typeof error === "object" && error !== null ? (error as { statusCode?: unknown }).statusCode : undefined;
  return typeof status === "number" && Number.isInteger(status) && status >= 100 && status <= 599 ? status : null;
}

/** "WebPushError, status 403": the error's names and codes, and the status. Never a message, endpoint or body. */
function describeSendError(error: unknown): string {
  const status = statusOf(error);
  return status === null ? describeError(error) : `${describeError(error)}, status ${status}`;
}

/** The payload as sent: fixed title, body capped, path and tag kept. */
function payloadText(payload: PushPayload): string {
  return JSON.stringify({ title: PUSH_TITLE, body: payload.body.slice(0, PUSH_BODY_MAX), url: payload.url, tag: payload.tag });
}

/**
 * Sends one payload to each target, PUSH_CONCURRENCY at a time, through the public-only agent
 * (lib/push-network.ts). With a `deadline` (a Date.now() time), no new request starts after it;
 * the rest count as skipped. Never throws: every failure is counted and logged as names and codes.
 */
async function deliver(db: Db, targets: readonly PushTarget[], payload: PushPayload, config: VapidConfig, ttl: number, deadline: number | null = null): Promise<SendSummary> {
  if (targets.length === 0) return { ...NOTHING_SENT };
  const webPush = await loadWebPush();
  const body = payloadText(payload);
  const options: RequestOptions = {
    vapidDetails: { subject: config.subject, publicKey: config.publicKey, privateKey: config.privateKey },
    TTL: ttl,
    timeout: PUSH_TIMEOUT_MS,
    urgency: "normal",
    contentEncoding: "aes128gcm",
    agent: pushAgent(),
  };
  const summary: SendSummary = { ...NOTHING_SENT };
  let next = 0;
  const worker = async () => {
    while (next < targets.length) {
      if (deadline !== null && Date.now() >= deadline) return;
      const target = targets[next];
      next += 1;
      // Checked again before every request (it was checked on save): the server only ever sends
      // to the known push services, whatever is in the table.
      if (parseEndpoint(target.endpoint) === null) {
        summary.failed += 1;
        console.error("Push: skipped a subscription that isn't on a known push service");
        continue;
      }
      try {
        await webPush.sendNotification({ endpoint: target.endpoint, keys: { p256dh: target.p256dh, auth: target.auth } }, body, options);
        summary.sent += 1;
        await markDelivered(target.userId, db, target.id).catch((error: unknown) => {
          console.error(`Push: recording a delivery failed (${describeError(error)})`);
        });
      } catch (error) {
        const status = statusOf(error);
        if (status === 404 || status === 410) {
          summary.gone += 1;
          await deleteDevice(target.userId, db, target.id).catch((dbError: unknown) => {
            console.error(`Push: removing an expired subscription failed (${describeError(dbError)})`);
          });
        } else {
          summary.failed += 1;
          console.error(`Push: a notice wasn't delivered (${describeSendError(error)})`);
        }
      }
    }
  };
  await Promise.all(Array.from({ length: Math.min(PUSH_CONCURRENCY, targets.length) }, worker));
  summary.skipped = targets.length - next;
  if (summary.skipped > 0) console.error(`Push: stopped at the deadline; ${summary.skipped} of ${targets.length} notices not sent`);
  return summary;
}

interface TargetRow {
  id: string;
  user_id: string;
  endpoint: string;
  p256dh: string;
  auth: string;
}

/**
 * Every subscription that should get a new item's notice: those of active users (not suspended or
 * waitlisted; the publishing admin included), and in owner-only sign-up mode only the owner's
 * (nobody else can use the app then).
 * The one query on push_subscription without a user filter: a publish goes to everyone. It is
 * listed, word for word, as a reviewed statement in tests/unit/isolation-guard.test.ts.
 */
async function readAllTargets(db: Db): Promise<PushTarget[]> {
  const ownerId = ownerGithubId(process.env);
  if (!ownerId) return [];
  const everyone = signupMode() !== "owner-only";
  const result = (await db.execute(
    sql`select s."id", s."user_id", s."endpoint", s."p256dh", s."auth" from "push_subscription" s join "user" u on u."id" = s."user_id" where u."status" = 'active' and (${everyone}::boolean or exists (select 1 from "account" a where a."user_id" = u."id" and a."provider_id" = 'github' and a."account_id" = ${ownerId})) order by s."created_at", s."id" limit ${SEND_ALL_LIMIT}`,
  )) as unknown as { rows: TargetRow[] };
  return result.rows.map((r) => ({ id: r.id, userId: r.user_id, endpoint: r.endpoint, p256dh: r.p256dh, auth: r.auth }));
}

/**
 * Sends a new item's notice to every subscribed device (see readAllTargets), starting no request
 * after `deadlineMs` (SEND_ALL_DEADLINE_MS). With push off, sends nothing. Never throws: a
 * failure to read the list is logged as names and codes, and counts as nothing sent.
 */
export async function sendToAll(payload: PushPayload, { deadlineMs = SEND_ALL_DEADLINE_MS }: { deadlineMs?: number } = {}): Promise<SendSummary> {
  const deadline = Date.now() + deadlineMs;
  const config = vapidConfig();
  if (!config) return { ...NOTHING_SENT };
  try {
    const db = await getDb();
    return await deliver(db, await readAllTargets(db), payload, config, PUBLISH_TTL_SECONDS, deadline);
  } catch (error) {
    console.error(`Push: sending a new item's notice failed (${describeError(error)})`);
    return { ...NOTHING_SENT };
  }
}

/** The test notice ("Send a test" in Settings). */
export const TEST_PAYLOAD: PushPayload = { title: PUSH_TITLE, body: "Test notification: notifications work on this device.", url: "/settings", tag: "test" };

/**
 * Sends the test notice to `targets`: one user's own devices, as takeTestPush (lib/push-db.ts)
 * returned them. With push off, sends nothing. Never throws.
 */
export async function sendTest(targets: readonly PushTarget[]): Promise<SendSummary> {
  const config = vapidConfig();
  if (!config) return { ...NOTHING_SENT };
  try {
    return await deliver(await getDb(), targets, TEST_PAYLOAD, config, TEST_TTL_SECONDS);
  } catch (error) {
    console.error(`Push: sending a test notice failed (${describeError(error)})`);
    return { ...NOTHING_SENT };
  }
}

/**
 * After a first publish (lib/content-db.ts publishItem): sends the notice to everyone once the
 * response has gone, with Next's after(). Returns whether it was scheduled: false with push off,
 * or when there is no request to wait for (a script; logged). Never throws.
 */
export function schedulePushToAll(payload: PushPayload): boolean {
  if (!pushAvailable()) return false;
  try {
    after(() => sendToAll(payload));
    return true;
  } catch (error) {
    console.error(`Push: couldn't schedule a new item's notice (${describeError(error)})`);
    return false;
  }
}

// ---- What the Settings card reads

/** One device in the Settings list. Never the endpoint or keys. */
export interface PushDevice {
  id: string;
  /** "Chrome on Mac". */
  label: string;
  /** ISO timestamp: when notifications were turned on there. */
  createdAt: string;
}

export interface PushState {
  /** False: notifications aren't available yet (the VAPID settings are missing). */
  available: boolean;
  /** The VAPID public key for PushManager.subscribe({ applicationServerKey }); null when unavailable. */
  publicKey: string | null;
  /** The user's devices with notifications on, newest first. */
  devices: PushDevice[];
}

export const deviceView = (row: PushDeviceRow): PushDevice => ({ id: row.id, label: row.label, createdAt: row.createdAt.toISOString() });

/** The Settings card's state for one user (the caller takes `userId` from the session). */
export async function pushStateFor(userId: string): Promise<PushState> {
  return withSafeErrors("Reading push devices", async () => {
    const config = vapidConfig();
    const devices = await listDevices(userId, await getDb());
    return { available: config !== null, publicKey: config?.publicKey ?? null, devices: devices.map(deviceView) };
  });
}

/**
 * The signed-in user's Settings card state. Redirects as requireUser() does. Request-time data:
 * call it inside a <Suspense> boundary.
 */
export async function getMyPushState(): Promise<PushState> {
  return pushStateFor((await requireUser()).userId);
}
