// The Settings card "Notifications on this device" (M6b, design spec 11.13): which state shows for
// each combination of what the server and browser say, the chips, the copy, and the small helpers.
import { describe, expect, it } from "vitest";
import {
  PUSH_COPY,
  type PermissionState,
  type PushFacts,
  focusAfterRemove,
  isIosDevice,
  isIpadAsMac,
  keyToBytes,
  offText,
  orderDevices,
  pushCardState,
  pushChip,
  removeFailedLine,
  removedLine,
  testResultLine,
} from "@/lib/push-card";

const BASE: PushFacts = { available: true, ios: false, standalone: false, supported: true, permission: "default", subscribed: false, known: null };
const facts = (change: Partial<PushFacts>): PushFacts => ({ ...BASE, ...change });

const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1";
const IPAD_AS_MAC = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15";
const ANDROID = "Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36";

describe("pushCardState", () => {
  it("is checking until the first check has run", () => {
    expect(pushCardState(null)).toBe("checking");
  });

  it("A: not available whenever the server has no keys, whatever the browser says", () => {
    for (const permission of ["default", "granted", "denied"] as PermissionState[]) {
      for (const ios of [false, true]) {
        for (const supported of [false, true]) {
          for (const subscribed of [false, true]) {
            expect(pushCardState(facts({ available: false, permission, ios, supported, subscribed, known: subscribed }))).toBe("unavailable");
          }
        }
      }
    }
  });

  it("B1: Home Screen only on iPhone or iPad outside the Home Screen app, before feature checks", () => {
    expect(pushCardState(facts({ ios: true, standalone: false }))).toBe("home-screen");
    // Safari outside the Home Screen has no PushManager: still B1, not B2.
    expect(pushCardState(facts({ ios: true, standalone: false, supported: false }))).toBe("home-screen");
    expect(pushCardState(facts({ ios: true, standalone: false, permission: "denied" }))).toBe("home-screen");
    // From the Home Screen, the usual checks apply.
    expect(pushCardState(facts({ ios: true, standalone: true }))).toBe("off");
    expect(pushCardState(facts({ ios: true, standalone: true, supported: false }))).toBe("unsupported");
    // standalone alone (an installed app on Android or a computer) changes nothing.
    expect(pushCardState(facts({ ios: false, standalone: true }))).toBe("off");
  });

  it("B2: the browser can't, when a feature is missing", () => {
    expect(pushCardState(facts({ supported: false }))).toBe("unsupported");
    expect(pushCardState(facts({ supported: false, permission: "denied" }))).toBe("unsupported");
    expect(pushCardState(facts({ supported: false, subscribed: true, known: true, permission: "granted" }))).toBe("unsupported");
  });

  it("D: blocked when permission is denied, even with a subscription", () => {
    expect(pushCardState(facts({ permission: "denied" }))).toBe("blocked");
    expect(pushCardState(facts({ permission: "denied", subscribed: true, known: true }))).toBe("blocked");
  });

  it("E: on with permission, a subscription, and the server's yes (or no answer, offline)", () => {
    expect(pushCardState(facts({ permission: "granted", subscribed: true, known: true }))).toBe("on");
    expect(pushCardState(facts({ permission: "granted", subscribed: true, known: null }))).toBe("on");
  });

  it("C: off otherwise", () => {
    expect(pushCardState(facts({ permission: "default" }))).toBe("off");
    expect(pushCardState(facts({ permission: "granted" }))).toBe("off");
    // A subscription the server doesn't know (removed elsewhere, or another account's).
    expect(pushCardState(facts({ permission: "granted", subscribed: true, known: false }))).toBe("off");
    // A subscription without permission (can't normally happen) isn't On.
    expect(pushCardState(facts({ permission: "default", subscribed: true, known: true }))).toBe("off");
  });
});

describe("pushChip", () => {
  it("has words for every state, and a skeleton (null) while checking", () => {
    expect(pushChip("on")).toEqual({ label: "On", variant: "ok" });
    expect(pushChip("off")).toEqual({ label: "Off", variant: "neutral" });
    expect(pushChip("blocked")).toEqual({ label: "Blocked", variant: "warn" });
    expect(pushChip("home-screen")).toEqual({ label: "Home Screen only", variant: "neutral" });
    expect(pushChip("unavailable")).toEqual({ label: "Not available", variant: "neutral" });
    expect(pushChip("unsupported")).toEqual({ label: "Not available", variant: "neutral" });
    expect(pushChip("checking")).toBeNull();
  });
});

describe("device detection", () => {
  it("knows iPhone and iPad, including an iPad that says it's a Mac", () => {
    expect(isIosDevice(IPHONE, 5)).toBe(true);
    expect(isIosDevice(IPAD_AS_MAC, 5)).toBe(true);
    expect(isIpadAsMac(IPAD_AS_MAC, 5)).toBe(true);
    // A real Mac has no touch points.
    expect(isIosDevice(IPAD_AS_MAC, 0)).toBe(false);
    expect(isIpadAsMac(IPAD_AS_MAC, 0)).toBe(false);
    expect(isIpadAsMac(IPHONE, 5)).toBe(false);
    expect(isIosDevice(ANDROID, 5)).toBe(false);
  });
});

describe("keyToBytes", () => {
  it("decodes the base64url public key to its bytes", () => {
    const bytes = Uint8Array.from([4, ...Array.from({ length: 64 }, (_, i) => (i * 37) % 256)]);
    const key = Buffer.from(bytes).toString("base64url");
    expect(key).toHaveLength(87);
    expect(Array.from(keyToBytes(key))).toEqual(Array.from(bytes));
    expect(Array.from(keyToBytes("-_8"))).toEqual([0xfb, 0xff]);
  });
});

describe("orderDevices", () => {
  const devices = [
    { id: "a", label: "Chrome on Mac", createdAt: "2026-12-01T10:00:00.000Z" },
    { id: "b", label: "Safari on iPhone", createdAt: "2026-12-03T10:00:00.000Z" },
    { id: "c", label: "Firefox on Windows", createdAt: "2026-12-02T10:00:00.000Z" },
  ];
  it("puts this device first, then newest first", () => {
    expect(orderDevices(devices, null).map((d) => d.id)).toEqual(["b", "c", "a"]);
    expect(orderDevices(devices, "a").map((d) => d.id)).toEqual(["a", "b", "c"]);
    expect(orderDevices(devices, "zzz").map((d) => d.id)).toEqual(["b", "c", "a"]);
  });
});

describe("focusAfterRemove", () => {
  it("goes to the next row, else the previous one, else the heading (null)", () => {
    expect(focusAfterRemove(["a", "b", "c"], "a")).toBe("b");
    expect(focusAfterRemove(["a", "b", "c"], "b")).toBe("c");
    expect(focusAfterRemove(["a", "b", "c"], "c")).toBe("b");
    expect(focusAfterRemove(["a"], "a")).toBeNull();
    expect(focusAfterRemove(["a", "b"], "gone")).toBe("a");
  });
});

describe("copy (design spec 11.13)", () => {
  it("Off text depends on whether the browser was asked", () => {
    expect(offText("default")).toBe(
      "When you turn them on, your browser asks whether to allow notifications from FDE Journey. Choose Allow. You'll only get notifications about new reading and learning resources.",
    );
    expect(offText("granted")).toBe(
      "Your browser already allows notifications from FDE Journey, so it won't ask again. You'll only get notifications about new reading and learning resources.",
    );
  });

  it("maps each test result to its line", () => {
    expect(testResultLine("sent")).toEqual({
      status:
        "Test sent. It should arrive within a minute. If it doesn't, check that this device allows notifications from your browser and that Do Not Disturb or Focus is off.",
    });
    expect(testResultLine("failed")).toEqual({ error: "Couldn't send the test. Try again." });
    expect(testResultLine("gone")).toEqual({ error: "Notifications on this device had stopped working, so they're off now. Turn them on again to fix it." });
    expect(testResultLine("too-soon")).toEqual({ error: "You sent a test less than a minute ago. Try again in a minute." });
  });

  it("names the device in Remove's lines", () => {
    expect(removedLine("Chrome on Mac")).toBe("Removed Chrome on Mac.");
    expect(removeFailedLine("Chrome on Mac")).toBe("Couldn't remove Chrome on Mac. Try again.");
  });

  it("keeps the exact words, and never says push, subscription or endpoint", () => {
    expect(PUSH_COPY.turnOn).toBe("Turn on notifications");
    expect(PUSH_COPY.turnOff).toBe("Turn off notifications");
    expect(PUSH_COPY.sendTest).toBe("Send a test notification");
    expect(PUSH_COPY.error.limit).toBe("You have notifications on 10 devices. Remove one below, then try again.");
    expect(PUSH_COPY.state.unavailable).toBe("Notifications on this device aren't available yet.");
    const all = JSON.stringify(PUSH_COPY);
    expect(all).not.toMatch(/\bpush\b|subscription|endpoint|service worker|VAPID/i);
  });
});
