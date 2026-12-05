// Browser push (M6b): checking a subscription from the browser, the push service allowlist, and
// the device name worked out from the user agent. Pure functions; all values are made up.
import { createECDH, randomBytes } from "node:crypto";
import { describe, expect, it } from "vitest";
import { parse as legacyParse } from "node:url";
import { SSRF_ENDPOINTS } from "./support/push-endpoints";
import { ENDPOINT_MAX, LABEL_MAX, deviceFlags, deviceLabel, isKnownPushHost, parseEndpoint, parseEndpointToRemove, parseSubscription } from "@/lib/push-subscription";

const ecdh = createECDH("prime256v1");
ecdh.generateKeys();
const P256DH = ecdh.getPublicKey().toString("base64url");
const AUTH = randomBytes(16).toString("base64url");
const ENDPOINT = "https://fcm.googleapis.com/fcm/send/made-up-endpoint-1";
const sub = (over: Record<string, unknown> = {}, keys: Record<string, unknown> = {}) => ({ endpoint: ENDPOINT, expirationTime: null, keys: { p256dh: P256DH, auth: AUTH, ...keys }, ...over });

describe("isKnownPushHost", () => {
  it("accepts exactly the push services the lead listed", () => {
    for (const host of ["fcm.googleapis.com", "updates.push.services.mozilla.com", "web.push.apple.com", "api.push.apple.com", "wns2-par02p.notify.windows.com", "FCM.GOOGLEAPIS.COM"]) {
      expect(isKnownPushHost(host), host).toBe(true);
    }
  });

  it("refuses everything else, look-alikes included", () => {
    for (const host of [
      "localhost",
      "127.0.0.1",
      "169.254.169.254",
      "example.com",
      "googleapis.com",
      "evil-fcm.googleapis.com.example.com",
      "fcm.googleapis.com.example.com",
      "notfcm.googleapis.com",
      "push.apple.com",
      "notify.windows.com",
      "evilnotify.windows.com",
      "push.services.mozilla.com",
      "other.push.services.mozilla.com",
      "fcm.googleapis.com.",
    ]) {
      expect(isKnownPushHost(host), host).toBe(false);
    }
  });
});

describe("parseEndpoint", () => {
  it("accepts https endpoints on known push services as they are", () => {
    for (const url of [ENDPOINT, "https://updates.push.services.mozilla.com/wpush/v2/made-up", "https://web.push.apple.com/made-up", "https://wns2-made-up.notify.windows.com/w/?token=made-up"]) {
      expect(parseEndpoint(url), url).toBe(url);
    }
  });

  it("refuses http, other hosts, credentials, ports, spaces, and anything too long", () => {
    for (const url of [
      "http://fcm.googleapis.com/fcm/send/x",
      "https://example.com/push",
      "https://127.0.0.1/push",
      "https://user:pass@fcm.googleapis.com/fcm/send/x",
      "https://fcm.googleapis.com:8443/fcm/send/x",
      "https://fcm.googleapis.com/fcm/send/a b",
      "https://fcm.googleapis.com@example.com/x",
      "javascript:alert(1)",
      `https://fcm.googleapis.com/fcm/send/${"a".repeat(ENDPOINT_MAX)}`,
      "",
      42,
      null,
    ]) {
      expect(parseEndpoint(url), String(url)).toBeNull();
    }
    const longest = `https://fcm.googleapis.com/fcm/send/${"a".repeat(ENDPOINT_MAX - 36)}`;
    expect(longest.length).toBe(ENDPOINT_MAX);
    expect(parseEndpoint(longest)).toBe(longest);
    expect(parseEndpoint(`${longest}a`)).toBeNull();
  });
});

describe("parseEndpoint against URL-parser differences (B1)", () => {
  it.each(SSRF_ENDPOINTS.map((e) => [JSON.stringify(e), e]))("refuses %s", (_label, endpoint) => {
    expect(parseEndpoint(endpoint)).toBeNull();
    expect(parseSubscription(sub({ endpoint }))).toMatchObject({ ok: false, field: "endpoint" });
  });

  it("the reviewer's five really do split the two parsers (so this test means something)", () => {
    for (const endpoint of SSRF_ENDPOINTS.slice(0, 5)) {
      const whatwg = new URL(endpoint).hostname;
      expect(whatwg.endsWith(".push.apple.com") || whatwg.endsWith(".notify.windows.com"), endpoint).toBe(true);
      expect(legacyParse(endpoint).hostname, endpoint).not.toBe(whatwg);
    }
  });

  it("still accepts real-looking endpoints from each push service, where both parsers agree", () => {
    for (const endpoint of [
      "https://fcm.googleapis.com/fcm/send/dMade-up:APA91bMadeUp_token-1",
      "https://updates.push.services.mozilla.com/wpush/v2/gAAAAABmadeup",
      "https://web.push.apple.com/QMadeUpToken",
      "https://api.push.apple.com/3/device/madeup",
      "https://wns2-par02p.notify.windows.com/w/?token=AwYAAABmade%2bup%2fx%3d",
    ]) {
      expect(parseEndpoint(endpoint), endpoint).toBe(endpoint);
      expect(legacyParse(endpoint).hostname).toBe(new URL(endpoint).hostname);
    }
  });
});

describe("parseSubscription", () => {
  it("accepts PushSubscription.toJSON() and keeps the keys as unpadded base64url", () => {
    expect(parseSubscription(sub())).toEqual({ ok: true, value: { endpoint: ENDPOINT, p256dh: P256DH, auth: AUTH } });
    // Padded or plain base64 keys come out the same.
    const padded = Buffer.from(P256DH, "base64url").toString("base64");
    expect(parseSubscription(sub({}, { p256dh: padded, auth: `${Buffer.from(AUTH, "base64url").toString("base64")}` }))).toEqual({ ok: true, value: { endpoint: ENDPOINT, p256dh: P256DH, auth: AUTH } });
    // The card's flags and unknown fields are ignored here.
    expect(parseSubscription(sub({ standalone: true, isIpad: false, extra: "x" })).ok).toBe(true);
  });

  it("refuses anything that isn't a subscription", () => {
    for (const input of [null, undefined, "x", 1, [], [sub()]]) expect(parseSubscription(input)).toMatchObject({ ok: false, field: "subscription" });
    for (const endpoint of [undefined, "", 1, "http://fcm.googleapis.com/x", "ftp://x", `https://fcm.googleapis.com/${"a".repeat(ENDPOINT_MAX)}`]) {
      expect(parseSubscription(sub({ endpoint })), String(endpoint)).toMatchObject({ ok: false, field: "endpoint" });
    }
  });

  it("refuses an endpoint on an unknown host with its own message", () => {
    const result = parseSubscription(sub({ endpoint: "https://internal.example/push" }));
    expect(result).toEqual({ ok: false, field: "endpoint", message: "This browser's push service isn't supported, so notifications can't be turned on here." });
  });

  it("refuses keys of the wrong size, shape or curve point", () => {
    const compressed = Buffer.concat([Buffer.from([0x02]), randomBytes(32)]).toString("base64url");
    const wrongLead = Buffer.concat([Buffer.from([0x05]), randomBytes(64)]).toString("base64url");
    for (const keys of [
      { p256dh: undefined },
      { p256dh: "" },
      { p256dh: compressed },
      { p256dh: wrongLead },
      { p256dh: `${P256DH}AA` },
      { p256dh: "not base64!" },
      { auth: undefined },
      { auth: randomBytes(15).toString("base64url") },
      { auth: randomBytes(17).toString("base64url") },
      { auth: 12 },
    ]) {
      expect(parseSubscription(sub({}, keys)), JSON.stringify(keys)).toMatchObject({ ok: false, field: "keys" });
    }
    expect(parseSubscription({ endpoint: ENDPOINT })).toMatchObject({ ok: false, field: "keys" });
    expect(parseSubscription({ endpoint: ENDPOINT, keys: "x" })).toMatchObject({ ok: false, field: "keys" });
  });
});

describe("parseEndpointToRemove", () => {
  it("takes any string of a sane length (it only ever matches the user's own rows)", () => {
    expect(parseEndpointToRemove(ENDPOINT)).toBe(ENDPOINT);
    for (const bad of ["", "a".repeat(ENDPOINT_MAX + 1), null, undefined, 3, {}]) expect(parseEndpointToRemove(bad)).toBeNull();
  });
});

describe("deviceLabel", () => {
  const UA = {
    chromeMac: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
    chromeWindows: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
    chromeAndroid: "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36",
    chromeOs: "Mozilla/5.0 (X11; CrOS x86_64 14541.0.0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
    edgeWindows: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0",
    operaLinux: "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 OPR/115.0.0.0",
    samsung: "Mozilla/5.0 (Linux; Android 14; SM-S918B) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/26.0 Chrome/122.0.0.0 Mobile Safari/537.36",
    firefoxLinux: "Mozilla/5.0 (X11; Ubuntu; Linux x86_64; rv:133.0) Gecko/20100101 Firefox/133.0",
    safariMac: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15",
    safariIphone: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1",
    homeScreenIphone: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148",
    chromeIpad: "Mozilla/5.0 (iPad; CPU OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/131.0.0.0 Mobile/15E148 Safari/604.1",
    unknownWindows: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) SomeBrowser/1.0",
  };

  it.each([
    [UA.chromeMac, {}, "Chrome on Mac"],
    [UA.chromeWindows, {}, "Chrome on Windows"],
    [UA.chromeAndroid, {}, "Chrome on Android"],
    [UA.chromeOs, {}, "Chrome on ChromeOS"],
    [UA.edgeWindows, {}, "Edge on Windows"],
    [UA.operaLinux, {}, "Opera on Linux"],
    [UA.samsung, {}, "Samsung Internet on Android"],
    [UA.firefoxLinux, {}, "Firefox on Linux"],
    [UA.safariMac, {}, "Safari on Mac"],
    [UA.safariIphone, {}, "Safari on iPhone"],
    [UA.chromeIpad, {}, "Chrome on iPad"],
    [UA.unknownWindows, {}, "A browser on Windows"],
    ["Firefox/133.0", {}, "Firefox"],
    ["", {}, "A browser"],
    [null, {}, "A browser"],
    [undefined, {}, "A browser"],
    // The card's flags.
    [UA.homeScreenIphone, { standalone: true }, "Home Screen app on iPhone"],
    [UA.safariMac, { isIpad: true }, "Safari on iPad"],
    [UA.safariMac, { isIpad: true, standalone: true }, "Home Screen app on iPad"],
    // A desktop "standalone" (an installed app on a computer) keeps the browser's name.
    [UA.chromeMac, { standalone: true }, "Chrome on Mac"],
    // isIpad only matters for a browser that reports a Mac.
    [UA.chromeWindows, { isIpad: true }, "Chrome on Windows"],
  ])("%s %j → %s", (ua, flags, label) => {
    expect(deviceLabel(ua, flags)).toBe(label);
  });

  it("is never empty or longer than the limit, and reads only the start of a huge user agent", () => {
    expect(deviceLabel(`${"x".repeat(100_000)} Firefox/1`)).toBe("A browser");
    for (const ua of Object.values(UA)) {
      const label = deviceLabel(ua, { standalone: true, isIpad: true });
      expect(label.length).toBeGreaterThan(0);
      expect(label.length).toBeLessThanOrEqual(LABEL_MAX);
    }
  });

  it("takes the flags only when they are exactly true", () => {
    expect(deviceFlags({ standalone: true, isIpad: true })).toEqual({ standalone: true, isIpad: true });
    for (const bad of [null, "x", { standalone: "true", isIpad: 1 }, { standalone: {}, isIpad: [] }]) expect(deviceFlags(bad)).toEqual({ standalone: false, isIpad: false });
  });
});
