// Browser side of push notifications (M6b): feature checks, this browser's subscription, and
// removing this device before sign-out. Only for client components: everything here touches
// `navigator` or `window`, and only when called.
//
// Nothing here registers the service worker except registerWorker(), which the Settings card calls
// only after the person presses "Turn on notifications". Reading the subscription uses
// getRegistration(), which never registers anything.
import { unsubscribePush } from "@/app/actions/push";
import { isIosDevice, isIpadAsMac, type PermissionState } from "./push-card";

export const WORKER_URL = "/sw.js";
export const WORKER_SCOPE = "/";

export interface BrowserFacts {
  ios: boolean;
  /** An iPad that says it's a Mac (sent to the server to name the device). */
  ipadAsMac: boolean;
  standalone: boolean;
  supported: boolean;
}

/** What this browser is and can do. Call after mount only. */
export function browserFacts(): BrowserFacts {
  const ua = navigator.userAgent;
  const touch = navigator.maxTouchPoints ?? 0;
  const standalone =
    (navigator as Navigator & { standalone?: boolean }).standalone === true ||
    (typeof window.matchMedia === "function" && window.matchMedia("(display-mode: standalone)").matches);
  return {
    ios: isIosDevice(ua, touch),
    ipadAsMac: isIpadAsMac(ua, touch),
    standalone,
    supported: "serviceWorker" in navigator && "PushManager" in window && "Notification" in window,
  };
}

export function currentPermission(): PermissionState {
  return "Notification" in window ? (Notification.permission as PermissionState) : "default";
}

/**
 * Asks for permission. Call it straight from the click handler, before any await, so the browser
 * counts the person's tap (Safari needs that). Older Safari takes a callback instead of returning a
 * promise; both are handled.
 */
export function askPermission(): Promise<PermissionState> {
  return new Promise((resolve) => {
    try {
      const maybe = Notification.requestPermission((value) => resolve(value as PermissionState));
      if (maybe && typeof maybe.then === "function") maybe.then((value) => resolve(value as PermissionState), () => resolve(currentPermission()));
    } catch {
      resolve(currentPermission());
    }
  });
}

/** This browser's push subscription, if the worker is already registered. Never registers it. */
export async function existingSubscription(): Promise<PushSubscription | null> {
  if (!("serviceWorker" in navigator)) return null;
  const registration = await navigator.serviceWorker.getRegistration(WORKER_SCOPE);
  if (!registration?.pushManager) return null;
  return registration.pushManager.getSubscription();
}

/** Registers the worker (Turn on only) and waits until it is active. */
export async function registerWorker(): Promise<ServiceWorkerRegistration> {
  await navigator.serviceWorker.register(WORKER_URL, { scope: WORKER_SCOPE });
  return navigator.serviceWorker.ready;
}

/**
 * Subscribes with the server's key. If an old subscription made with another key is in the way
 * (the keys were changed), it is dropped and subscribing is tried once more.
 */
export async function subscribe(registration: ServiceWorkerRegistration, applicationServerKey: Uint8Array<ArrayBuffer>): Promise<PushSubscription> {
  const options: PushSubscriptionOptionsInit = { userVisibleOnly: true, applicationServerKey };
  try {
    return await registration.pushManager.subscribe(options);
  } catch (error) {
    const old = await registration.pushManager.getSubscription().catch(() => null);
    if (!old) throw error;
    await old.unsubscribe().catch(() => false);
    return registration.pushManager.subscribe(options);
  }
}

/** Unsubscribes in the browser; never throws. */
export async function dropSubscription(subscription: PushSubscription | null): Promise<void> {
  if (!subscription) return;
  try {
    await subscription.unsubscribe();
  } catch {
    // The push service forgets it anyway once the server stops using it.
  }
}

function withTimeout<T>(work: Promise<T>, ms: number): Promise<T | undefined> {
  return new Promise((resolve) => {
    const timer = window.setTimeout(() => resolve(undefined), ms);
    work.then(
      (value) => {
        window.clearTimeout(timer);
        resolve(value);
      },
      () => {
        window.clearTimeout(timer);
        resolve(undefined);
      },
    );
  });
}

/** How long sign-out waits for each step of removing this device. */
export const SIGN_OUT_STEP_MS = 3000;

/**
 * Before sign-out (lead decision 4): delete this browser's device on the server, then unsubscribe
 * in the browser, so a shared computer stops getting notices. Best effort: each step gives up after
 * SIGN_OUT_STEP_MS, and nothing here ever throws or stops the sign-out.
 */
export async function forgetThisDevice(stepMs = SIGN_OUT_STEP_MS): Promise<void> {
  try {
    const subscription = await withTimeout(existingSubscription(), stepMs);
    if (!subscription) return;
    await withTimeout(unsubscribePush(subscription.endpoint), stepMs);
    await withTimeout(subscription.unsubscribe(), stepMs);
  } catch {
    // Sign out anyway.
  }
}
