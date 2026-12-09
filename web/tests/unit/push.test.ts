// Browser push (M6b) on a real in-memory database, with `web-push` mocked (nothing leaves the
// process) and Next's after() captured. Made-up users A and B (and the owner) go through every
// action: each is refused when signed out, and only ever sees or changes its own devices. Then
// sending (expired subscriptions deleted, successes recorded, errors never thrown or logged with
// secrets), publishing (one send on the first publish only), push switched off, the test notice's
// rate limit, account deletion, Download my data, and every statement on push_subscription.
// All keys, endpoints and names are made up; the VAPID pair is generated per run.
import { createECDH, randomBytes } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const request = vi.hoisted(() => ({ headers: new Headers() }));
const nextHeaders = vi.hoisted(() => () => ({
  headers: async () => request.headers,
  cookies: async () => ({ get: () => undefined, set: () => {} }),
}));
vi.mock("next/headers", nextHeaders);
vi.mock("next/headers.js", nextHeaders);
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/navigation", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/navigation")>()),
  redirect: (url: string) => {
    throw new Error(`REDIRECT ${url}`);
  },
}));
const scheduled = vi.hoisted(() => [] as (() => unknown)[]);
vi.mock("next/server", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/server")>()),
  connection: vi.fn(async () => {}),
  after: vi.fn((task: () => unknown) => {
    scheduled.push(task);
  }),
}));
const webPush = vi.hoisted(() => {
  class WebPushError extends Error {
    constructor(
      message: string,
      readonly statusCode: number,
      readonly headers: Record<string, string>,
      readonly body: string,
      readonly endpoint: string,
    ) {
      super(message);
      this.name = "WebPushError";
    }
  }
  return { sendNotification: vi.fn(), WebPushError };
});
vi.mock("web-push", () => ({ ...webPush, default: webPush }));

import { eq, sql } from "drizzle-orm";
import { after } from "next/server";
import { getPushState, isThisDevice, removeDevice, sendTestPush, subscribePush, unsubscribePush } from "@/app/actions/push";
import type { Db } from "@/db/client";
import { pushSubscription, userNotificationState } from "@/db/schema";
import * as contentDb from "@/lib/content-db";
import { markNotificationsSeen } from "@/app/actions/notifications";
import { getMyPushState, pushAvailable, PUBLISH_TTL_SECONDS, sendToAll, vapidConfig } from "@/lib/push";
import { getNotifications } from "@/lib/notifications";
import { PublicOnlyAgent } from "@/lib/push-network";
import { PUSH_DEVICES_MAX, saveSubscription } from "@/lib/push-db";
import { buildClaudeExport, buildMyData, deleteUserAccount } from "@/lib/settings";
import { captureOutput } from "./support/capture-output";
import { SSRF_ENDPOINTS } from "./support/push-endpoints";
import { checkSqlText } from "./support/query-guard";
import { OWNER_ID, emptyDb, recordStatements, seedUser, setTestEnv } from "./support/db";

setTestEnv();

const CHROME_MAC = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
/** The private key as `web-push generate-vapid-keys` prints it: always 32 bytes. Node drops leading
 * zero bytes, so about 1 key in 256 comes back as 31 bytes and would fail the format check. */
function privateKeyOf(ecdh: ReturnType<typeof createECDH>): string {
  const key = ecdh.getPrivateKey();
  return Buffer.concat([Buffer.alloc(32 - key.length), key]).toString("base64url");
}
const vapid = createECDH("prime256v1");
vapid.generateKeys();
const VAPID = { VAPID_PUBLIC_KEY: vapid.getPublicKey().toString("base64url"), VAPID_PRIVATE_KEY: privateKeyOf(vapid), VAPID_SUBJECT: "mailto:push-test@example.com" };

function pushOn() {
  Object.assign(process.env, VAPID);
}
function pushOff() {
  for (const name of Object.keys(VAPID)) delete process.env[name];
}

let db: Db;
const cookies = new Map<string, string>();
const as = (userId: string | null, userAgent = CHROME_MAC) => {
  request.headers = new Headers(userId ? { cookie: cookies.get(userId)!, "user-agent": userAgent } : { "user-agent": userAgent });
};
let gh = 0;
async function add(userId: string) {
  gh += 1;
  const githubId = userId === "owner" ? OWNER_ID : `95000000${String(gh).padStart(4, "0")}`;
  cookies.set(userId, (await seedUser(db, { userId, githubId, email: `${userId}@example.com` })).cookie);
}

/** A made-up browser subscription: a real P-256 point and 16 random bytes, on a known push host. */
let n = 0;
function browser(host = "fcm.googleapis.com") {
  n += 1;
  const key = createECDH("prime256v1");
  key.generateKeys();
  return { endpoint: `https://${host}/fcm/send/made-up-endpoint-${n}-${randomBytes(6).toString("hex")}`, expirationTime: null, keys: { p256dh: key.getPublicKey().toString("base64url"), auth: randomBytes(16).toString("base64url") } };
}
type Browser = ReturnType<typeof browser>;

async function turnOn(userId: string, sub: Browser = browser(), flags: Record<string, unknown> = {}) {
  as(userId);
  const result = await subscribePush({ ...sub, ...flags });
  if (!result.ok) throw new Error(result.error.message);
  return { sub, device: result.value.device };
}

const rows = () => db.select().from(pushSubscription).orderBy(pushSubscription.createdAt, pushSubscription.id);
const rowsOf = (userId: string) => db.select().from(pushSubscription).where(eq(pushSubscription.userId, userId));

/** Runs what after() scheduled, as Next does once the response has gone. */
async function runScheduled() {
  const tasks = scheduled.splice(0);
  for (const task of tasks) await task();
  return tasks.length;
}

beforeEach(async () => {
  process.env.SIGNUP_MODE = "capped";
  pushOn();
  db = await emptyDb();
  cookies.clear();
  scheduled.length = 0;
  vi.mocked(after).mockClear();
  webPush.sendNotification.mockReset();
  webPush.sendNotification.mockResolvedValue({ statusCode: 201, body: "", headers: {} });
  for (const who of ["owner", "a", "b"]) await add(who);
});
afterEach(() => {
  vi.restoreAllMocks();
  pushOff();
});

describe("config", () => {
  it("is available only with all three VAPID variables, well formed", () => {
    expect(pushAvailable({ ...VAPID })).toBe(true);
    expect(vapidConfig({ ...VAPID })).toEqual({ publicKey: VAPID.VAPID_PUBLIC_KEY, privateKey: VAPID.VAPID_PRIVATE_KEY, subject: VAPID.VAPID_SUBJECT });
    expect(pushAvailable({ ...VAPID, VAPID_SUBJECT: "https://fde-journey.example.com" })).toBe(true);
    for (const name of Object.keys(VAPID)) {
      expect(pushAvailable({ ...VAPID, [name]: undefined }), name).toBe(false);
      expect(pushAvailable({ ...VAPID, [name]: "   " }), name).toBe(false);
    }
  });

  it("is off when the two keys aren't a pair, and says so by variable name only, once", () => {
    const other = createECDH("prime256v1");
    other.generateKeys();
    const output = captureOutput();
    const mismatched = { ...VAPID, VAPID_PUBLIC_KEY: other.getPublicKey().toString("base64url") };
    expect(pushAvailable(mismatched)).toBe(false);
    expect(pushAvailable(mismatched)).toBe(false);
    expect(pushAvailable({ ...VAPID, VAPID_PRIVATE_KEY: privateKeyOf(other) })).toBe(false);
    expect(pushAvailable({ ...VAPID })).toBe(true);
    const lines = output.filter((l) => l.includes("not a key pair"));
    expect(lines).toEqual(["warn: Push is off: VAPID_PUBLIC_KEY and VAPID_PRIVATE_KEY are not a key pair."]);
    for (const secret of [VAPID.VAPID_PRIVATE_KEY, VAPID.VAPID_PUBLIC_KEY, privateKeyOf(other)]) expect(output.join("\n")).not.toContain(secret);
  });

  it("is off with malformed values, and says which variable by name only", () => {
    const output = captureOutput();
    expect(pushAvailable({ ...VAPID, VAPID_PRIVATE_KEY: "short" })).toBe(false);
    expect(pushAvailable({ ...VAPID, VAPID_PUBLIC_KEY: VAPID.VAPID_PRIVATE_KEY })).toBe(false);
    expect(pushAvailable({ ...VAPID, VAPID_SUBJECT: "http://example.com" })).toBe(false);
    expect(pushAvailable({ ...VAPID, VAPID_SUBJECT: "someone@example.com" })).toBe(false);
    const text = output.join("\n");
    expect(text).toContain("VAPID_PRIVATE_KEY");
    expect(text).not.toContain(VAPID.VAPID_PRIVATE_KEY);
    expect(text).not.toContain(VAPID.VAPID_PUBLIC_KEY);
    expect(text).not.toContain("short");
  });
});

describe("every action refuses visitors without a session", () => {
  it.each([
    ["getPushState", () => getPushState()],
    ["subscribePush", () => subscribePush(browser())],
    ["isThisDevice", () => isThisDevice(browser().endpoint)],
    ["unsubscribePush", () => unsubscribePush(browser().endpoint)],
    ["removeDevice", () => removeDevice("00000000-0000-4000-8000-000000000000")],
    ["sendTestPush", () => sendTestPush()],
  ])("%s", async (_name, call) => {
    const { sub } = await turnOn("a");
    as(null);
    expect(await call()).toMatchObject({ ok: false, error: { code: "signed-out" } });
    expect(webPush.sendNotification).not.toHaveBeenCalled();
    expect((await rows()).map((r) => r.endpoint)).toEqual([sub.endpoint]);
    await expect(getMyPushState()).rejects.toThrow(/REDIRECT \/login/);
  });

  it("refuses a waitlisted user too", async () => {
    await seedUser(db, { userId: "w", githubId: "950000009999", email: "w@example.com", status: "waitlisted" }).then((s) => cookies.set("w", s.cookie));
    as("w");
    expect(await subscribePush(browser())).toMatchObject({ ok: false, error: { code: "signed-out" } });
    expect(await getPushState()).toMatchObject({ ok: false, error: { code: "signed-out" } });
    expect(await rows()).toEqual([]);
  });
});

describe("subscribePush", () => {
  it("saves the device with a name from the user agent and the card's flags, and getPushState lists it without the endpoint", async () => {
    const first = await turnOn("a");
    expect(first.device).toEqual({ id: expect.any(String), label: "Chrome on Mac", createdAt: expect.any(String) });
    as("a", "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148");
    const second = await subscribePush({ ...browser(), standalone: true });
    expect(second).toMatchObject({ ok: true, value: { device: { label: "Home Screen app on iPhone" } } });
    as("a");
    const state = await getPushState();
    expect(state).toEqual({ ok: true, value: { available: true, publicKey: VAPID.VAPID_PUBLIC_KEY, devices: [expect.objectContaining({ label: "Home Screen app on iPhone" }), first.device] } });
    expect(JSON.stringify(state)).not.toContain("made-up-endpoint");
    expect(JSON.stringify(state)).not.toContain(first.sub.keys.auth);
    expect(Object.keys(state.ok ? state.value.devices[0] : {}).sort()).toEqual(["createdAt", "id", "label"]);
    expect(await getMyPushState()).toEqual(state.ok ? state.value : null);
  });

  it("refuses bad subscriptions and unknown push services with a field error, saving nothing", async () => {
    as("a");
    expect(await subscribePush({ ...browser(), endpoint: "https://169.254.169.254/latest" })).toMatchObject({ ok: false, error: { code: "invalid", field: "endpoint" } });
    expect(await subscribePush({ ...browser(), endpoint: "http://fcm.googleapis.com/fcm/send/x" })).toMatchObject({ ok: false, error: { code: "invalid", field: "endpoint" } });
    expect(await subscribePush({ ...browser(), keys: { p256dh: "x", auth: "y" } })).toMatchObject({ ok: false, error: { code: "invalid", field: "keys" } });
    expect(await subscribePush("nope")).toMatchObject({ ok: false, error: { code: "invalid", field: "subscription" } });
    expect(await rows()).toEqual([]);
  });

  it("updates the same device when pressed again, keeping its id and date", async () => {
    const { sub, device } = await turnOn("a");
    await db.update(pushSubscription).set({ lastSuccessAt: new Date("2026-12-01T00:00:00Z") });
    const renewed = { ...sub, keys: browser().keys };
    as("a", "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0");
    expect(await subscribePush(renewed)).toEqual({ ok: true, value: { device: { ...device, label: "Edge on Windows" } } });
    const [row] = await rows();
    expect(row).toMatchObject({ id: device.id, userId: "a", p256dh: renewed.keys.p256dh, auth: renewed.keys.auth, lastSuccessAt: new Date("2026-12-01T00:00:00Z") });
    expect(await rows()).toHaveLength(1);
  });

  it("moves a browser another account used to the account now turning it on", async () => {
    const { sub, device } = await turnOn("a");
    await db.update(pushSubscription).set({ lastSuccessAt: new Date("2026-12-01T00:00:00Z") });
    const moved = await turnOn("b", sub);
    expect(moved.device.id).toBe(device.id);
    expect(await rowsOf("a")).toEqual([]);
    const [row] = await rowsOf("b");
    expect(row).toMatchObject({ endpoint: sub.endpoint, lastSuccessAt: null });
    expect(row.createdAt.getTime()).toBeGreaterThanOrEqual(new Date(device.createdAt).getTime());
    as("a");
    expect(await getPushState()).toMatchObject({ ok: true, value: { devices: [] } });
    expect(await isThisDevice(sub.endpoint)).toEqual({ ok: true, value: { id: null } });
    as("b");
    expect(await isThisDevice(sub.endpoint)).toEqual({ ok: true, value: { id: device.id } });
  });

  it("allows 10 devices per person; an 11th is refused with device-limit, re-saving one isn't", async () => {
    const mine: Browser[] = [];
    for (let i = 0; i < PUSH_DEVICES_MAX; i++) mine.push((await turnOn("a")).sub);
    as("a");
    const refused = await subscribePush(browser());
    expect(refused).toEqual({ ok: false, error: { code: "device-limit", message: "You have notifications on 10 devices. Remove one below, then try again." } });
    expect(await rowsOf("a")).toHaveLength(PUSH_DEVICES_MAX);
    expect((await subscribePush(mine[3])).ok).toBe(true);
    // Moving a browser in counts for the account it moves to.
    const bs = (await turnOn("b")).sub;
    as("a");
    expect(await subscribePush(bs)).toMatchObject({ ok: false, error: { code: "device-limit" } });
    expect(await rowsOf("b")).toHaveLength(1);
    // Two at once still can't pass the limit.
    as("a");
    await removeDevice((await rowsOf("a"))[0].id);
    const both = await Promise.all([subscribePush(browser()), subscribePush(browser())]);
    expect(both.filter((r) => r.ok)).toHaveLength(1);
    expect(await rowsOf("a")).toHaveLength(PUSH_DEVICES_MAX);
    // Other people aren't affected.
    expect((await turnOn("owner")).device.label).toBe("Chrome on Mac");
  });

  it("is refused while push isn't available", async () => {
    pushOff();
    as("a");
    expect(await subscribePush(browser())).toEqual({ ok: false, error: { code: "not-found", message: "Notifications on this device aren't available yet." } });
    expect(await rows()).toEqual([]);
  });
});

describe("per-user scoping", () => {
  it("isThisDevice, unsubscribePush and removeDevice only reach the caller's own devices", async () => {
    const aDevice = await turnOn("a");
    const bDevice = await turnOn("b");
    as("a");
    expect(await isThisDevice(aDevice.sub.endpoint)).toEqual({ ok: true, value: { id: aDevice.device.id } });
    expect(await isThisDevice(bDevice.sub.endpoint)).toEqual({ ok: true, value: { id: null } });
    expect(await isThisDevice(42)).toMatchObject({ ok: false, error: { code: "invalid", field: "endpoint" } });
    expect(await unsubscribePush(bDevice.sub.endpoint)).toEqual({ ok: true, value: { removed: false } });
    expect(await removeDevice(bDevice.device.id)).toEqual({ ok: false, error: { code: "not-found", message: "That device isn't there any more." } });
    expect(await removeDevice("not-a-uuid")).toMatchObject({ ok: false, error: { code: "not-found" } });
    expect(await sendTestPush(bDevice.device.id)).toMatchObject({ ok: false, error: { code: "not-found" } });
    expect(webPush.sendNotification).not.toHaveBeenCalled();
    expect(await rowsOf("b")).toHaveLength(1);
    expect(await unsubscribePush(aDevice.sub.endpoint)).toEqual({ ok: true, value: { removed: true } });
    expect(await unsubscribePush(aDevice.sub.endpoint)).toEqual({ ok: true, value: { removed: false } });
    as("b");
    expect(await removeDevice(bDevice.device.id)).toEqual({ ok: true, value: { removed: true } });
    expect(await rows()).toEqual([]);
  });

  it("turning off and removing work while push is unavailable, so old devices can be cleared", async () => {
    const one = await turnOn("a");
    const two = await turnOn("a");
    pushOff();
    as("a");
    expect(await getPushState()).toEqual({ ok: true, value: { available: false, publicKey: null, devices: [expect.objectContaining({ id: two.device.id }), expect.objectContaining({ id: one.device.id })] } });
    expect(await unsubscribePush(one.sub.endpoint)).toEqual({ ok: true, value: { removed: true } });
    expect(await removeDevice(two.device.id)).toEqual({ ok: true, value: { removed: true } });
  });
});

describe("sendTestPush", () => {
  it("sends only to the caller's devices, at most once a minute per person", async () => {
    const a1 = await turnOn("a");
    const a2 = await turnOn("a");
    const b1 = await turnOn("b");
    as("a");
    expect(await sendTestPush()).toEqual({ ok: true, value: { result: "sent", sent: 2, failed: 0, gone: 0 } });
    const sentTo = webPush.sendNotification.mock.calls.map(([sub]) => (sub as { endpoint: string }).endpoint).sort();
    expect(sentTo).toEqual([a1.sub.endpoint, a2.sub.endpoint].sort());
    const [, payload, options] = webPush.sendNotification.mock.calls[0];
    expect(JSON.parse(payload as string)).toEqual({ title: "FDE Journey", body: "Test notification: notifications work on this device.", url: "/settings", tag: "test" });
    expect(options).toMatchObject({ TTL: 300, vapidDetails: { publicKey: VAPID.VAPID_PUBLIC_KEY, privateKey: VAPID.VAPID_PRIVATE_KEY, subject: VAPID.VAPID_SUBJECT } });
    // Again within the minute, to any device: too soon, nothing sent.
    webPush.sendNotification.mockClear();
    expect(await sendTestPush(a1.device.id)).toEqual({ ok: true, value: { result: "too-soon", sent: 0, failed: 0, gone: 0 } });
    expect(await sendTestPush()).toMatchObject({ ok: true, value: { result: "too-soon" } });
    expect(webPush.sendNotification).not.toHaveBeenCalled();
    // B has their own minute.
    as("b");
    expect(await sendTestPush(b1.device.id)).toEqual({ ok: true, value: { result: "sent", sent: 1, failed: 0, gone: 0 } });
    // A minute later A may again; with an id, only that device.
    await db.update(userNotificationState).set({ pushTestAt: sql`now() - interval '61 seconds'` }).where(eq(userNotificationState.userId, "a"));
    webPush.sendNotification.mockClear();
    as("a");
    expect(await sendTestPush(a2.device.id)).toMatchObject({ ok: true, value: { result: "sent", sent: 1 } });
    expect(webPush.sendNotification.mock.calls.map(([sub]) => (sub as { endpoint: string }).endpoint)).toEqual([a2.sub.endpoint]);
  });

  it("lets only one of two presses at the same moment through", async () => {
    await turnOn("a");
    as("a");
    const results = await Promise.all([sendTestPush(), sendTestPush(), sendTestPush()]);
    expect(results.map((r) => (r.ok ? r.value.result : r.error.code)).sort()).toEqual(["sent", "too-soon", "too-soon"]);
    expect(webPush.sendNotification).toHaveBeenCalledTimes(1);
  });

  it("tells sent, failed and gone apart; gone deletes the device", async () => {
    const { device } = await turnOn("a");
    as("a");
    webPush.sendNotification.mockRejectedValueOnce(new webPush.WebPushError("Received unexpected response code", 500, {}, "", "x"));
    expect(await sendTestPush(device.id)).toEqual({ ok: true, value: { result: "failed", sent: 0, failed: 1, gone: 0 } });
    expect(await rowsOf("a")).toHaveLength(1);
    await db.update(userNotificationState).set({ pushTestAt: null });
    webPush.sendNotification.mockRejectedValueOnce(new webPush.WebPushError("Received unexpected response code", 410, {}, "", "x"));
    expect(await sendTestPush(device.id)).toEqual({ ok: true, value: { result: "gone", sent: 0, failed: 0, gone: 1 } });
    expect(await rowsOf("a")).toEqual([]);
  });

  it("is not-found with no devices, and while push isn't available", async () => {
    as("a");
    expect(await sendTestPush()).toMatchObject({ ok: false, error: { code: "not-found" } });
    await turnOn("a");
    pushOff();
    as("a");
    expect(await sendTestPush()).toEqual({ ok: false, error: { code: "not-found", message: "Notifications on this device aren't available yet." } });
    expect(webPush.sendNotification).not.toHaveBeenCalled();
    expect(await db.select().from(userNotificationState)).toEqual([]);
  });
});

const PAYLOAD = { title: "FDE Journey" as const, body: "New reading: A made-up paper", url: "/reading#item-xp1", tag: "item-xp1" };

describe("sendToAll", () => {
  it("sends to every active user's devices with a 3-day TTL, records successes, deletes 404 and 410", async () => {
    const owner = await turnOn("owner");
    const a = await turnOn("a");
    const gone404 = await turnOn("b");
    const gone410 = await turnOn("b");
    webPush.sendNotification.mockImplementation(async (sub: { endpoint: string }) => {
      if (sub.endpoint === gone404.sub.endpoint) throw new webPush.WebPushError("Received unexpected response code", 404, {}, "", sub.endpoint);
      if (sub.endpoint === gone410.sub.endpoint) throw new webPush.WebPushError("Received unexpected response code", 410, {}, "", sub.endpoint);
      return { statusCode: 201, body: "", headers: {} };
    });
    expect(await sendToAll(PAYLOAD)).toEqual({ sent: 2, gone: 2, failed: 0, skipped: 0 });
    expect(webPush.sendNotification).toHaveBeenCalledTimes(4);
    const [sub, payload, options] = webPush.sendNotification.mock.calls[0];
    expect(sub).toEqual({ endpoint: owner.sub.endpoint, keys: owner.sub.keys });
    expect(JSON.parse(payload as string)).toEqual(PAYLOAD);
    expect(options).toMatchObject({ TTL: PUBLISH_TTL_SECONDS, timeout: 10_000, contentEncoding: "aes128gcm" });
    expect(PUBLISH_TTL_SECONDS).toBe(259_200);
    const left = await rows();
    expect(left.map((r) => r.id).sort()).toEqual([owner.device.id, a.device.id].sort());
    expect(left.every((r) => r.lastSuccessAt instanceof Date)).toBe(true);
  });

  it("skips suspended and waitlisted users, and in owner-only mode everyone but the owner", async () => {
    const owner = await turnOn("owner");
    const a = await turnOn("a");
    await turnOn("b");
    await db.execute(sql`update "user" set "status" = 'suspended' where "id" = 'b'`);
    expect(await sendToAll(PAYLOAD)).toEqual({ sent: 2, gone: 0, failed: 0, skipped: 0 });
    await db.execute(sql`update "user" set "status" = 'waitlisted' where "id" = 'b'`);
    webPush.sendNotification.mockClear();
    await sendToAll(PAYLOAD);
    expect(webPush.sendNotification.mock.calls.map(([s]) => (s as { endpoint: string }).endpoint).sort()).toEqual([owner.sub.endpoint, a.sub.endpoint].sort());
    process.env.SIGNUP_MODE = "owner-only";
    webPush.sendNotification.mockClear();
    expect(await sendToAll(PAYLOAD)).toEqual({ sent: 1, gone: 0, failed: 0, skipped: 0 });
    expect(webPush.sendNotification.mock.calls[0][0]).toMatchObject({ endpoint: owner.sub.endpoint });
  });

  it("checks the push service list again before sending, whatever is in the table", async () => {
    const good = await turnOn("a");
    const id = (await turnOn("a")).device.id;
    // A row that got past the save check somehow (the table only requires https).
    await db.update(pushSubscription).set({ endpoint: "https://internal.example/made-up" }).where(eq(pushSubscription.id, id));
    const output = captureOutput();
    expect(await sendToAll(PAYLOAD)).toEqual({ sent: 1, gone: 0, failed: 1, skipped: 0 });
    expect(webPush.sendNotification.mock.calls.map(([s]) => (s as { endpoint: string }).endpoint)).toEqual([good.sub.endpoint]);
    expect(output.join("\n")).not.toContain("internal.example");
  });

  it("never throws, and logs only error names and status codes", async () => {
    const devices = [await turnOn("a"), await turnOn("b"), await turnOn("owner")];
    const secrets = devices.flatMap((d) => [d.sub.endpoint, d.sub.keys.p256dh, d.sub.keys.auth]);
    let call = 0;
    webPush.sendNotification.mockImplementation(async (sub: { endpoint: string; keys: { auth: string } }) => {
      call += 1;
      if (call === 1) throw new webPush.WebPushError(`Received unexpected response code ${sub.endpoint}`, 500, { "x-key": sub.keys.auth }, `body ${sub.endpoint}`, sub.endpoint);
      if (call === 2) throw Object.assign(new Error(`socket hang up at ${sub.endpoint}`), { code: "ECONNRESET" });
      // A non-Error value carrying the endpoint.
      throw `failed for ${sub.endpoint} ${sub.keys.auth}`;
    });
    const output = captureOutput();
    expect(await sendToAll(PAYLOAD)).toEqual({ sent: 0, gone: 0, failed: 3, skipped: 0 });
    const text = output.join("\n");
    expect(text).toContain("WebPushError, status 500");
    expect(text).toContain("ECONNRESET");
    for (const secret of [...secrets, VAPID.VAPID_PRIVATE_KEY, "New reading", "made-up-endpoint", "socket hang up"]) expect(text).not.toContain(secret);
    expect(await rows()).toHaveLength(3);
  });

  it("never throws when the database fails, and logs no query parameters", async () => {
    await turnOn("a");
    const client = (db as unknown as { $client: { query: (...args: unknown[]) => Promise<unknown> } }).$client;
    const real = client.query;
    client.query = vi.fn(async () => {
      throw new Error("relation push_subscription params: made-up-secret-value");
    });
    const output = captureOutput();
    try {
      expect(await sendToAll(PAYLOAD)).toEqual({ sent: 0, gone: 0, failed: 0, skipped: 0 });
    } finally {
      client.query = real;
    }
    expect(output.join("\n")).toContain("Push: sending a new item's notice failed");
    expect(output.join("\n")).not.toContain("made-up-secret-value");
  });

  it("sends nothing while push isn't available", async () => {
    await turnOn("a");
    pushOff();
    expect(await sendToAll(PAYLOAD)).toEqual({ sent: 0, gone: 0, failed: 0, skipped: 0 });
    expect(webPush.sendNotification).not.toHaveBeenCalled();
  });
});

describe("publishing", () => {
  const PAPER = { kind: "paper" as const, week: "2026-12-07", title: "A made-up paper", url: "https://example.com/p1", by: "Example Author", why: "Made-up reason.", core: true };
  const RESOURCE = { kind: "resource" as const, taskId: "l1-1", title: "A made-up video", url: "https://example.com/r1", by: "Example Channel", resourceType: "video" as const, length: "20 min", level: "beginner" as const, core: true, why: "Made-up reason." };

  async function publishNew(input: typeof PAPER | typeof RESOURCE) {
    as("owner");
    const created = await contentDb.createItem(input);
    if (!created.ok) throw new Error(created.error.message);
    const published = await contentDb.publishItem(created.value.item.id);
    if (!published.ok) throw new Error(published.error.message);
    return created.value.item.id;
  }

  it("schedules one send after the first publish, with the in-app notice's text and link, the admin included", async () => {
    await turnOn("owner");
    await turnOn("a");
    const id = await publishNew(PAPER);
    expect(webPush.sendNotification).not.toHaveBeenCalled();
    expect(after).toHaveBeenCalledTimes(1);
    expect(await runScheduled()).toBe(1);
    expect(webPush.sendNotification).toHaveBeenCalledTimes(2);
    expect(JSON.parse(webPush.sendNotification.mock.calls[0][1] as string)).toEqual({ title: "FDE Journey", body: "New reading: A made-up paper", url: `/reading#item-${id}`, tag: `item-${id}` });

    // Hide, unhide, publish again: the notification is reused, so nothing is sent.
    as("owner");
    expect((await contentDb.hideItem(id)).ok).toBe(true);
    expect((await contentDb.unhideItem(id)).ok).toBe(true);
    expect(await contentDb.publishItem(id)).toMatchObject({ ok: true, value: { notified: false } });
    expect(after).toHaveBeenCalledTimes(1);
    expect(await runScheduled()).toBe(0);
    expect(webPush.sendNotification).toHaveBeenCalledTimes(2);
  });

  it("words a resource's notice like the in-app one", async () => {
    await turnOn("a");
    const id = await publishNew(RESOURCE);
    await runScheduled();
    const body = JSON.parse(webPush.sendNotification.mock.calls[0][1] as string) as { body: string; url: string };
    expect(body.body).toMatch(/^New resource for .+: A made-up video$/);
    expect(body.url).toBe(`/roadmap#item-${id}`);
  });

  it("schedules nothing while push isn't available, and publishing still works", async () => {
    await turnOn("a");
    pushOff();
    await publishNew(PAPER);
    expect(after).not.toHaveBeenCalled();
    expect(webPush.sendNotification).not.toHaveBeenCalled();
  });

  it("still publishes when after() can't be used (no request), and logs that", async () => {
    vi.mocked(after).mockImplementationOnce(() => {
      throw new Error("`after` was called outside a request scope.");
    });
    const output = captureOutput();
    await publishNew(PAPER);
    expect(output.join("\n")).toContain("Push: couldn't schedule a new item's notice (Error)");
  });
});

describe("your data", () => {
  it("Download my data lists each device's name and date, oldest first; the Claude export has none", async () => {
    const one = await turnOn("a");
    const two = await turnOn("a", browser(), { isIpad: true });
    await turnOn("b");
    const mine = await buildMyData(db, "a", false);
    expect(mine.notifications.devices).toEqual([
      { label: one.device.label, createdAt: one.device.createdAt },
      { label: "Chrome on iPad", createdAt: two.device.createdAt },
    ]);
    const json = JSON.stringify(mine);
    for (const secret of [one.sub.endpoint, one.sub.keys.p256dh, one.sub.keys.auth, one.device.id]) expect(json).not.toContain(secret);
    expect(JSON.stringify(await buildClaudeExport(db, "a", false))).not.toMatch(/devices|made-up-endpoint|Chrome on Mac/);
  });

  it("deleting the account deletes its devices and nobody else's", async () => {
    await turnOn("a");
    await turnOn("a");
    await turnOn("b");
    expect(await deleteUserAccount(db, "a", null)).toBe(true);
    expect(await rowsOf("a")).toEqual([]);
    expect(await rowsOf("b")).toHaveLength(1);
  });

  it("the data layer refuses to run without a user id", async () => {
    const sub = { endpoint: browser().endpoint, p256dh: browser().keys.p256dh, auth: browser().keys.auth };
    for (const bad of ["", undefined, null]) await expect(saveSubscription(bad as unknown as string, db, sub, "x")).rejects.toThrow("A user id is required");
  });
});

describe("isolation at run time", () => {
  it("sends every statement on push_subscription with a user filter, but the two reviewed ones", async () => {
    const statements = recordStatements(db);
    statements.length = 0;
    const a = await turnOn("a");
    const b = await turnOn("b");
    await turnOn("b", a.sub); // the move
    for (const who of ["a", "b"]) {
      as(who);
      await getPushState();
      await isThisDevice(b.sub.endpoint);
      await sendTestPush();
      await sendTestPush(b.device.id);
      await unsubscribePush(a.sub.endpoint);
      await removeDevice(b.device.id);
    }
    const c = await turnOn("a");
    webPush.sendNotification.mockRejectedValueOnce(new webPush.WebPushError("gone", 410, {}, "", "x"));
    await sendToAll(PAYLOAD);
    await buildMyData(db, "a", false);
    const sent = [...statements];
    expect((await rows()).map((r) => r.id)).not.toContain(c.device.id);

    const touching = sent.filter((s) => /\b(from|into|update|join)\s+"?push_subscription"?(?![\w."])/i.test(s));
    expect(touching.length).toBeGreaterThan(15);
    const unscoped = touching.filter((s) => checkSqlText(s).length > 0);
    expect(unscoped.length).toBeGreaterThan(0);
    for (const s of unscoped) {
      expect(s).toMatch(/^(insert into "push_subscription" \("user_id", "endpoint", "p256dh", "auth", "label"\) select \$1, \$2, \$3, \$4, \$5 where exists \(select 1 from "push_subscription" where "user_id" = \$6 and "endpoint" = \$7\) or \(select count\(\*\) from "push_subscription" where "user_id" = \$8\) < \$9 on conflict \("endpoint"\) do update set "user_id" = excluded\."user_id"|select s\."id", s\."user_id", s\."endpoint", s\."p256dh", s\."auth" from "push_subscription" s join "user" u on u\."id" = s\."user_id" where u\."status" = 'active' and )/);
    }
  });
});

describe("request forgery (B1)", () => {
  it("refuses every look-alike endpoint on save", async () => {
    as("a");
    for (const endpoint of SSRF_ENDPOINTS) {
      expect(await subscribePush({ ...browser(), endpoint }), JSON.stringify(endpoint)).toMatchObject({ ok: false, error: { code: "invalid", field: "endpoint" } });
    }
    expect(await rows()).toEqual([]);
  });

  it("refuses them again on send, even if one were in the table", async () => {
    const good = await turnOn("owner");
    // Only what the table's own check allows (https, no whitespace) can be stored at all.
    const storable = SSRF_ENDPOINTS.filter((e) => /^https:\/\/[^\s]+$/.test(e) && e.length <= 2048);
    expect(storable.length).toBeGreaterThanOrEqual(10);
    for (const endpoint of storable) {
      const sub = browser();
      await db.insert(pushSubscription).values({ userId: "a", endpoint, p256dh: sub.keys.p256dh, auth: sub.keys.auth, label: "Chrome on Mac" });
    }
    const output = captureOutput();
    expect(await sendToAll(PAYLOAD)).toEqual({ sent: 1, gone: 0, failed: storable.length, skipped: 0 });
    expect(webPush.sendNotification.mock.calls.map(([s]) => (s as { endpoint: string }).endpoint)).toEqual([good.sub.endpoint]);
    // The test notice goes through the same check.
    as("a");
    expect(await sendTestPush()).toMatchObject({ ok: true, value: { result: "failed", sent: 0, failed: storable.length } });
    expect(webPush.sendNotification).toHaveBeenCalledTimes(1);
    expect(output.join("\n")).not.toMatch(/10\.0\.0\.5|169\.254|localhost|internal-admin|evil/);
  });

  it("sends through the public-only agent", async () => {
    await turnOn("a");
    await sendToAll(PAYLOAD);
    const options = webPush.sendNotification.mock.calls[0][2] as { agent?: unknown };
    expect(options.agent).toBeInstanceOf(PublicOnlyAgent);
  });
});

describe("the publish deadline (N3)", () => {
  it("starts no request after the deadline and logs how many were skipped, as counts", async () => {
    for (const who of ["owner", "a", "b"]) {
      await turnOn(who);
      await turnOn(who);
    }
    await turnOn("a");
    const output = captureOutput();
    expect(await sendToAll(PAYLOAD, { deadlineMs: 0 })).toEqual({ sent: 0, gone: 0, failed: 0, skipped: 7 });
    expect(webPush.sendNotification).not.toHaveBeenCalled();
    expect(output.join("\n")).toContain("Push: stopped at the deadline; 7 of 7 notices not sent");

    // Five go at once (the concurrency); they take longer than the deadline, so the other two never start.
    webPush.sendNotification.mockImplementation(() => new Promise((resolve) => setTimeout(() => resolve({ statusCode: 201 }), 120)));
    expect(await sendToAll(PAYLOAD, { deadlineMs: 60 })).toEqual({ sent: 5, gone: 0, failed: 0, skipped: 2 });
    expect(webPush.sendNotification).toHaveBeenCalledTimes(5);
    expect(output.join("\n")).not.toContain("made-up-endpoint");
  });
});

describe("the test notice's rate limit is per person (S2)", () => {
  it("survives removing and adding devices", async () => {
    const first = await turnOn("a");
    as("a");
    expect(await sendTestPush()).toMatchObject({ ok: true, value: { result: "sent" } });
    expect(await removeDevice(first.device.id)).toEqual({ ok: true, value: { removed: true } });
    const second = await turnOn("a");
    as("a");
    expect(await sendTestPush(second.device.id)).toMatchObject({ ok: true, value: { result: "too-soon" } });
    expect(webPush.sendNotification).toHaveBeenCalledTimes(1);
    const [state] = await db.select().from(userNotificationState).where(eq(userNotificationState.userId, "a"));
    expect(state.pushTestAt).toBeInstanceOf(Date);
    expect(state.seenAt).toBeNull();
  });

  it("a test notice's row doesn't change what's unread or the seen time in Download my data", async () => {
    await turnOn("a");
    as("a");
    const before = await getNotifications();
    expect(await sendTestPush()).toMatchObject({ ok: true, value: { result: "sent" } });
    expect(await getNotifications()).toEqual(before);
    expect((await buildMyData(db, "a", false)).notifications.seenAt).toBeNull();
    // Opening the list later still records the time.
    const seen = await markNotificationsSeen();
    expect(seen).toMatchObject({ ok: true, value: { moved: true } });
    expect((await buildMyData(db, "a", false)).notifications.seenAt).toBe(seen.ok ? seen.value.seenAt : "");
    const [state] = await db.select().from(userNotificationState).where(eq(userNotificationState.userId, "a"));
    expect(state.pushTestAt).toBeInstanceOf(Date);
  });

  it("an unknown device id records nothing", async () => {
    await turnOn("a");
    as("a");
    expect(await sendTestPush("00000000-0000-4000-8000-000000000000")).toMatchObject({ ok: false, error: { code: "not-found" } });
    expect(await db.select().from(userNotificationState)).toEqual([]);
    expect(await sendTestPush()).toMatchObject({ ok: true, value: { result: "sent" } });
  });
});
