"use server";
// Browser push (M6b): the Settings card "Notifications on this device" (design spec 11.13). Every
// action takes the user from the server session first (requireUser; waitlisted users are refused),
// validates its input, and touches only that user's devices (lib/push-db.ts). Results are typed
// (lib/action-result.ts); a missing session answers "signed-out". No result ever holds an endpoint
// or a key: endpoints only go up, from the browser.
//
//   const state = await getPushState();
//   if (state.ok && state.value.available) {
//     const sub = await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: state.value.publicKey });
//     const saved = await subscribePush({ ...sub.toJSON(), standalone, isIpad });
//     if (!saved.ok && saved.error.code === "device-limit") showLimit();
//   }
//   const mine = await isThisDevice(sub.endpoint); // { id } of this browser's row, or { id: null }
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { getDb } from "@/db/client";
import { type ActionResult, fail, invalid, ok } from "@/lib/action-result";
import { type PushDevice, type PushState, deviceView, pushAvailable, pushStateFor, sendTest } from "@/lib/push";
import { PUSH_DEVICES_MAX, deleteByEndpoint, deleteDevice, findDeviceId, saveSubscription, takeTestPush } from "@/lib/push-db";
import { deviceFlags, deviceLabel, parseEndpointToRemove, parseSubscription } from "@/lib/push-subscription";
import { requireUser } from "@/lib/session";
import { guarded } from "./guard";

const UNAVAILABLE = "Notifications on this device aren't available yet.";
const DEVICE_GONE = "That device isn't there any more.";
const NOT_A_DEVICE = "That isn't a device address.";
const DEVICE_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** The Settings list shows the devices. */
function refreshSettings() {
  revalidatePath("/settings");
}

/**
 * The card's state: `available` (all three VAPID variables set), the VAPID `publicKey` (null when
 * unavailable) and the user's `devices` ({ id, label, createdAt }), newest first.
 */
export async function getPushState(): Promise<ActionResult<PushState>> {
  return guarded("Reading push devices", async () => {
    const me = await requireUser({ onSignedOut: "throw" });
    return ok(await pushStateFor(me.userId));
  });
}

/**
 * "Turn on notifications": saves this browser's subscription for the user. Send
 * `{ ...subscription.toJSON(), standalone, isIpad }`: the flags (booleans) help name the device,
 * with the request's user agent ("Chrome on Mac", "Home Screen app on iPhone"). Pressing it again
 * updates the same device. If another account used this browser before, the device moves to this
 * user. Errors:
 * - "invalid", field "subscription", "endpoint" or "keys": not a subscription, or not from a known
 *   push service;
 * - "device-limit": the user already has 10 devices (re-saving one of them never counts);
 * - "not-found": push isn't available.
 */
export async function subscribePush(subscription: unknown): Promise<ActionResult<{ device: PushDevice }>> {
  return guarded("Turning on push", async () => {
    const me = await requireUser({ onSignedOut: "throw" });
    if (!pushAvailable()) return fail({ code: "not-found", message: UNAVAILABLE });
    const parsed = parseSubscription(subscription);
    if (!parsed.ok) return invalid(parsed.message, parsed.field);
    const label = deviceLabel((await headers()).get("user-agent"), deviceFlags(subscription));
    const row = await saveSubscription(me.userId, await getDb(), parsed.value, label);
    if (!row) return fail({ code: "device-limit", message: `You have notifications on ${PUSH_DEVICES_MAX} devices. Remove one below, then try again.` });
    refreshSettings();
    return ok({ device: deviceView(row) });
  });
}

/**
 * Is this browser's subscription one of the user's devices? Send `subscription.endpoint`; returns
 * that device's `id` (to mark "This device" in the list, or to remove it), or `id: null`. Never
 * sends an endpoint back. Works while push is unavailable too.
 */
export async function isThisDevice(endpoint: unknown): Promise<ActionResult<{ id: string | null }>> {
  return guarded("Checking this device", async () => {
    const me = await requireUser({ onSignedOut: "throw" });
    const clean = parseEndpointToRemove(endpoint);
    if (!clean) return invalid(NOT_A_DEVICE, "endpoint");
    return ok({ id: await findDeviceId(me.userId, await getDb(), clean) });
  });
}

/**
 * "Turn off notifications", and before signing out: removes the user's device with this endpoint
 * (call it with subscription.endpoint, then unsubscribe in the browser). `removed` is false when it
 * wasn't theirs or was already gone: either way it no longer gets notices for this user. Works
 * while push is unavailable too.
 */
export async function unsubscribePush(endpoint: unknown): Promise<ActionResult<{ removed: boolean }>> {
  return guarded("Turning off push", async () => {
    const me = await requireUser({ onSignedOut: "throw" });
    const clean = parseEndpointToRemove(endpoint);
    if (!clean) return invalid(NOT_A_DEVICE, "endpoint");
    const removed = await deleteByEndpoint(me.userId, await getDb(), clean);
    if (removed) refreshSettings();
    return ok({ removed });
  });
}

/** "Remove" next to a device in the list. Another user's device, or one already gone, is "not-found". */
export async function removeDevice(id: unknown): Promise<ActionResult<{ removed: true }>> {
  return guarded("Removing a push device", async () => {
    const me = await requireUser({ onSignedOut: "throw" });
    if (typeof id !== "string" || !DEVICE_ID.test(id)) return fail({ code: "not-found", message: DEVICE_GONE });
    if (!(await deleteDevice(me.userId, await getDb(), id))) return fail({ code: "not-found", message: DEVICE_GONE });
    refreshSettings();
    return ok({ removed: true });
  });
}

/** What "Send a test notification" did. */
export type TestPushOutcome =
  /** The push service accepted it for every device it went to. */
  | { result: "sent"; sent: number; failed: number; gone: number }
  /** At least one device's push service said it has gone (404 or 410): those rows are deleted. */
  | { result: "gone"; sent: number; failed: number; gone: number }
  /** Nothing gone, but at least one failed otherwise (the device is kept). */
  | { result: "failed"; sent: number; failed: number; gone: number }
  /** A test was sent in the last minute (one a minute per person, across their devices). Nothing sent. */
  | { result: "too-soon"; sent: 0; failed: 0; gone: 0 };

/**
 * "Send a test notification": to the user's device `id` (the one isThisDevice returned), or to all
 * of their devices when `id` is left out. At most one a minute per person. Waits for the push
 * service. "not-found" when push isn't available or the device isn't theirs (or they have none).
 */
export async function sendTestPush(id?: unknown): Promise<ActionResult<TestPushOutcome>> {
  return guarded<TestPushOutcome>("Sending a test notice", async () => {
    const me = await requireUser({ onSignedOut: "throw" });
    if (!pushAvailable()) return fail({ code: "not-found", message: UNAVAILABLE });
    if (id !== undefined && id !== null && (typeof id !== "string" || !DEVICE_ID.test(id))) return fail({ code: "not-found", message: DEVICE_GONE });
    const targets = await takeTestPush(me.userId, await getDb(), typeof id === "string" ? id : null);
    if (targets === "too-soon") return ok({ result: "too-soon", sent: 0, failed: 0, gone: 0 });
    if (targets.length === 0) return fail({ code: "not-found", message: typeof id === "string" ? DEVICE_GONE : "Turn on notifications on this device first." });
    const { sent, failed, gone } = await sendTest(targets);
    if (gone > 0) refreshSettings();
    return ok({ result: gone > 0 ? "gone" : failed > 0 ? "failed" : "sent", sent, failed, gone });
  });
}
