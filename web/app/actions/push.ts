"use server";
// Browser push (M6b): the Settings card "Notifications on this device". Every action takes the user
// from the server session first (requireUser; waitlisted users are refused), validates its input,
// and touches only that user's devices (lib/push-db.ts). Results are typed (lib/action-result.ts);
// a missing session answers "signed-out". No result ever holds an endpoint or a key.
//
//   const state = await getPushState();
//   if (state.ok && state.value.available) {
//     const sub = await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: state.value.publicKey });
//     const saved = await subscribePush(sub.toJSON());
//   }
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { getDb } from "@/db/client";
import { type ActionResult, fail, invalid, ok } from "@/lib/action-result";
import { type PushDevice, type PushState, type SendSummary, deviceView, pushAvailable, pushStateFor, sendTest } from "@/lib/push";
import { deleteByEndpoint, deleteDevice, listDevices, saveSubscription, takeTestPush } from "@/lib/push-db";
import { deviceLabel, parseEndpointToRemove, parseSubscription } from "@/lib/push-subscription";
import { requireUser } from "@/lib/session";
import { guarded } from "./guard";

const UNAVAILABLE = "Notifications on this device aren't available yet.";
const DEVICE_GONE = "That device isn't there any more.";
const DEVICE_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** The Settings list shows the devices. */
function refreshSettings() {
  revalidatePath("/settings");
}

/** The card's state: whether push is available, the VAPID public key, and the user's devices. */
export async function getPushState(): Promise<ActionResult<PushState>> {
  return guarded("Reading push devices", async () => {
    const me = await requireUser({ onSignedOut: "throw" });
    return ok(await pushStateFor(me.userId));
  });
}

/**
 * "Turn on": saves this browser's subscription (PushSubscription.toJSON()) for the user, labelled
 * from the request's user agent ("Chrome on Mac"). Pressing it again updates the same device. If
 * another account used this browser before, the device moves to this user. "invalid" (field
 * "subscription", "endpoint" or "keys") for anything that isn't a subscription from a known push
 * service; "not-found" while push isn't available.
 */
export async function subscribePush(subscription: unknown): Promise<ActionResult<{ device: PushDevice }>> {
  return guarded("Turning on push", async () => {
    const me = await requireUser({ onSignedOut: "throw" });
    if (!pushAvailable()) return fail({ code: "not-found", message: UNAVAILABLE });
    const parsed = parseSubscription(subscription);
    if (!parsed.ok) return invalid(parsed.message, parsed.field);
    const label = deviceLabel((await headers()).get("user-agent"));
    const row = await saveSubscription(me.userId, await getDb(), parsed.value, label);
    refreshSettings();
    return ok({ device: deviceView(row) });
  });
}

/**
 * "Turn off" in this browser: removes the user's device with this endpoint (call it with
 * subscription.endpoint, then unsubscribe in the browser). `removed` is false when it wasn't
 * theirs or was already gone: either way it no longer gets notices for this user. Works while
 * push is unavailable too.
 */
export async function unsubscribePush(endpoint: unknown): Promise<ActionResult<{ removed: boolean }>> {
  return guarded("Turning off push", async () => {
    const me = await requireUser({ onSignedOut: "throw" });
    const clean = parseEndpointToRemove(endpoint);
    if (!clean) return invalid("That isn't a device address.", "endpoint");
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

/**
 * "Send a test": a test notice to each of the user's own devices, at most one a minute
 * ("rate-limited" otherwise). "not-found" while push isn't available or when they have no devices.
 * Waits for the push services and returns the counts; devices the push service says are gone
 * (`removed`) are deleted.
 */
export async function sendTestPush(): Promise<ActionResult<SendSummary>> {
  return guarded("Sending a test notice", async () => {
    const me = await requireUser({ onSignedOut: "throw" });
    if (!pushAvailable()) return fail({ code: "not-found", message: UNAVAILABLE });
    const db = await getDb();
    if ((await listDevices(me.userId, db)).length === 0) return fail({ code: "not-found", message: "Turn on notifications on this device first." });
    const targets = await takeTestPush(me.userId, db);
    if (targets === null) return fail({ code: "rate-limited", message: "You can send one test a minute. Try again shortly." });
    if (targets.length === 0) return fail({ code: "not-found", message: "Turn on notifications on this device first." });
    const summary = await sendTest(targets);
    if (summary.removed > 0) refreshSettings();
    return ok(summary);
  });
}
