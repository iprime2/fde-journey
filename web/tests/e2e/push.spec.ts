// Notifications on this device (M6b, design spec 11.13): the Settings card's states, Turn on and
// off, Remove, the device limit, the test notice, signing out, the privacy section, and the files a
// browser needs without signing in. The "not available yet" state is in owner-only.spec.ts (that
// server has no VAPID keys).
//
// No notice is ever delivered. The main test server has a throwaway VAPID key pair (tests/e2e/
// vapid.ts). In the browser, PushManager.subscribe and getSubscription are replaced by an init
// script that hands out a made-up subscription on the real push service's host, kept in
// localStorage so it survives a reload. Its p256dh key is 65 bytes starting 0x04 but not a point on
// the curve, so a test notice fails while being encrypted, before it leaves the server: the card
// shows "Couldn't send the test", every time, with no network. Headless Chromium reports
// notifications as denied whatever the context grants, so the same script reports them as allowed
// (tests of other permissions override it). The service worker itself (public/sw.js) is registered
// for real.
//
// Spare users (scripts/lib/e2e-data.mjs): "push" starts with no devices; "pushfull" starts with ten,
// the most allowed. Each screen size and attempt has its own, so nothing here touches another test.
import { type Browser, type BrowserContext, type Locator, type Page, devices as playwrightDevices } from "@playwright/test";
import { E2E_PUSH_DEVICE_LABELS } from "../../scripts/lib/e2e-data.mjs";
import { SESSION_COOKIE, secondSessionToken, signedSessionCookie, spareUserFor, userSessionToken } from "./auth";
import { expect, test } from "./fixtures";
import { expectNoSidewaysScroll, gotoReady, isPhone } from "./helpers";

const CARD = "Notifications on this device";
const ENDPOINT_KEY = "e2e-fake-push-endpoint";
const FAKE_P256DH = Buffer.concat([Buffer.from([4]), Buffer.alloc(64, 1)]).toString("base64url");
const FAKE_AUTH = Buffer.alloc(16, 2).toString("base64url");
/** The device name the server gives Playwright's desktop Chrome user agent. */
const THIS_LABEL = "Chrome on Windows";
const FIREFOX_MAC = "Mozilla/5.0 (Macintosh; Intel Mac OS X 14.7; rv:133.0) Gecko/20100101 Firefox/133.0";
const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1";

const COPY = {
  offGranted:
    "Your browser already allows notifications from FDE Journey, so it won't ask again. You'll only get notifications about new reading and learning resources.",
  offAsk:
    "When you turn them on, your browser asks whether to allow notifications from FDE Journey. Choose Allow. You'll only get notifications about new reading and learning resources.",
  on: "This device gets a notification when new reading or a learning resource is added.",
  blocked: "Your browser is blocking notifications from FDE Journey, so the app can't ask again. To allow them:",
  unsupported:
    "This browser can't show notifications from FDE Journey. Recent versions of Chrome, Edge, Firefox and Safari can. Private or incognito windows usually can't.",
};

/** Stands in for the browser's push service, with notifications allowed (see the top of the file). */
async function stubPush(context: BrowserContext) {
  await context.addInitScript(
    ({ key, p256dh, auth }) => {
      Object.defineProperty(Notification, "permission", { get: () => "granted", configurable: true });
      const make = (endpoint: string) => ({
        endpoint,
        expirationTime: null,
        options: { userVisibleOnly: true, applicationServerKey: null },
        getKey: () => null,
        toJSON: () => ({ endpoint, expirationTime: null, keys: { p256dh, auth } }),
        unsubscribe: async () => {
          localStorage.removeItem(key);
          return true;
        },
      });
      PushManager.prototype.subscribe = async function () {
        const endpoint = `https://fcm.googleapis.com/fcm/send/test-${crypto.randomUUID()}`;
        localStorage.setItem(key, endpoint);
        return make(endpoint) as unknown as PushSubscription;
      };
      PushManager.prototype.getSubscription = async function () {
        const endpoint = localStorage.getItem(key);
        return endpoint ? (make(endpoint) as unknown as PushSubscription) : null;
      };
    },
    { key: ENDPOINT_KEY, p256dh: FAKE_P256DH, auth: FAKE_AUTH },
  );
}

/** Another browser, signed in as the same spare user with `token`. */
async function otherBrowser(browser: Browser, baseURL: string, token: string, userAgent?: string): Promise<BrowserContext> {
  const context = await browser.newContext({ baseURL, userAgent, viewport: { width: 1280, height: 900 } });
  await context.addCookies([{ name: SESSION_COOKIE, value: signedSessionCookie(token), url: baseURL, httpOnly: true, sameSite: "Lax" }]);
  await context.grantPermissions(["notifications"], { origin: baseURL });
  await stubPush(context);
  return context;
}

const card = (page: Page) => page.getByRole("region", { name: CARD });
const chip = (scope: Locator, label: string) => scope.getByText(label, { exact: true });
/** The rows of "Your devices": list items with a Remove button. */
const rows = (scope: Locator) => scope.getByRole("listitem").filter({ has: scope.page().getByRole("button", { name: /^Remove / }) });
const workerCount = (page: Page) => page.evaluate(async () => (await navigator.serviceWorker.getRegistrations()).length);

test.describe("notifications on this device", () => {
  test.use({ as: "push" });
  test.describe.configure({ mode: "serial" });

  test.beforeEach(async ({ context, baseURL }) => {
    await context.grantPermissions(["notifications"], { origin: baseURL });
    await stubPush(context);
  });

  test("Turn on adds this device, the test notice's result shows, Turn off removes it", async ({ page }) => {
    await gotoReady(page, "/settings");
    const push = card(page);
    await expect(chip(push, "Off")).toBeVisible();
    await expect(push.getByText(COPY.offGranted)).toBeVisible();
    await expect(push.getByRole("link", { name: "Notifications page" })).toHaveAttribute("href", "/notifications");
    await expect(push.getByText("No devices yet.")).toBeVisible();
    await expect(push.getByRole("status")).toHaveText("");
    // Delete account names the devices too (the owner's card, elsewhere, can't delete).
    await expect(page.getByText(/settings, suggestions, job applications, learning log, weekly plan, notification devices and sign-ins\. It can't be undone/)).toBeVisible();
    // Nothing is registered on a visit, only on Turn on.
    expect(await workerCount(page)).toBe(0);

    const turnOn = push.getByRole("button", { name: "Turn on notifications" });
    expect((await turnOn.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    await turnOn.click();
    await expect(push.getByRole("status")).toHaveText("Notifications are on for this device.");
    await expect(chip(push, "On")).toBeVisible();
    await expect(push.getByText(COPY.on)).toBeVisible();
    const test1 = push.getByRole("button", { name: "Send a test notification" });
    await expect(test1).toBeFocused();
    await expect(rows(push)).toHaveCount(1);
    await expect(rows(push).first()).toContainText(THIS_LABEL);
    await expect(rows(push).first()).toContainText(/Added \d{1,2} [A-Z][a-z]{2} \d{4}, \d{2}:\d{2} IST/);
    await expect(chip(rows(push).first(), "This device")).toBeVisible();
    await expect(push.getByRole("button", { name: `Remove ${THIS_LABEL}, this device` })).toBeVisible();
    expect(await workerCount(page)).toBe(1);
    expect(await page.evaluate(async () => (await navigator.serviceWorker.getRegistration("/"))?.scope)).toMatch(/\/$/);

    // Still on after a reload: the browser's subscription is the server's device.
    await gotoReady(page, "/settings");
    await expect(chip(card(page), "On")).toBeVisible();
    await expect(chip(rows(card(page)).first(), "This device")).toBeVisible();

    // The test notice can't really be delivered here: it fails, then a second try is too soon.
    const sendTest = card(page).getByRole("button", { name: "Send a test notification" });
    await sendTest.click();
    await expect(card(page).getByRole("alert")).toHaveText("Couldn't send the test. Try again.");
    await expect(sendTest).toBeFocused();
    await expect(chip(card(page), "On")).toBeVisible();
    await sendTest.click();
    await expect(card(page).getByRole("alert")).toHaveText("You sent a test less than a minute ago. Try again in a minute.");

    await card(page).getByRole("button", { name: "Turn off notifications" }).click();
    await expect(card(page).getByRole("status")).toHaveText("Notifications are off for this device.");
    await expect(card(page).getByRole("alert")).toHaveCount(0);
    await expect(chip(card(page), "Off")).toBeVisible();
    await expect(card(page).getByText("No devices yet.")).toBeVisible();
    await expect(card(page).getByRole("button", { name: "Turn on notifications" })).toBeFocused();
    expect(await page.evaluate((key) => localStorage.getItem(key), ENDPOINT_KEY)).toBeNull();
    await expectNoSidewaysScroll(page);
  });

  test("Remove: another device, then this one", async ({ page, browser, baseURL }, testInfo) => {
    await gotoReady(page, "/settings");
    await card(page).getByRole("button", { name: "Turn on notifications" }).click();
    await expect(chip(card(page), "On")).toBeVisible();

    // A second browser (Firefox on a Mac, as far as the server can tell) turns them on too.
    const user = spareUserFor("push", testInfo.project.name, testInfo.retry);
    const other = await otherBrowser(browser, baseURL!, userSessionToken(user, testInfo.project.name, testInfo.retry), FIREFOX_MAC);
    try {
      const otherPage = await other.newPage();
      await gotoReady(otherPage, "/settings");
      await card(otherPage).getByRole("button", { name: "Turn on notifications" }).click();
      await expect(card(otherPage).getByRole("status")).toHaveText("Notifications are on for this device.");
    } finally {
      await other.close();
    }

    await gotoReady(page, "/settings");
    const push = card(page);
    // This device first, then the newer one.
    await expect(rows(push)).toHaveCount(2);
    await expect(rows(push).nth(0)).toContainText(THIS_LABEL);
    await expect(rows(push).nth(1)).toContainText("Firefox on Mac");
    await expect(chip(rows(push).nth(1), "This device")).toHaveCount(0);

    await push.getByRole("button", { name: /^Remove Firefox on Mac, added / }).click();
    await expect(push.getByRole("status")).toHaveText("Removed Firefox on Mac.");
    await expect(rows(push)).toHaveCount(1);
    // It was the last row: focus goes to the row before it.
    const removeThis = push.getByRole("button", { name: `Remove ${THIS_LABEL}, this device` });
    await expect(removeThis).toBeFocused();
    await expect(chip(push, "On")).toBeVisible();

    await page.keyboard.press("Enter");
    await expect(push.getByRole("status")).toHaveText("Removed this device. Notifications are off for it.");
    await expect(chip(push, "Off")).toBeVisible();
    await expect(push.getByText("No devices yet.")).toBeVisible();
    await expect(push.getByRole("heading", { level: 3, name: "Your devices" })).toBeFocused();
    expect(await page.evaluate((key) => localStorage.getItem(key), ENDPOINT_KEY)).toBeNull();
  });

  test("signing out removes this device", async ({ page, browser, baseURL }, testInfo) => {
    await gotoReady(page, "/settings");
    await card(page).getByRole("button", { name: "Turn on notifications" }).click();
    await expect(chip(rows(card(page)).first(), "This device")).toBeVisible();

    if (isPhone(testInfo)) {
      await page.getByRole("button", { name: "More", exact: true }).click();
      await page.getByRole("navigation", { name: "Sections" }).getByRole("button", { name: "Sign out" }).click();
    } else {
      await page.getByRole("button", { name: /^Account: / }).click();
      await page.getByRole("button", { name: "Sign out" }).click();
    }
    await expect(page).toHaveURL("/login?status=signed-out");
    // Unsubscribed in the browser…
    expect(await page.evaluate((key) => localStorage.getItem(key), ENDPOINT_KEY)).toBeNull();

    // …and gone from the server, as a second browser signed in as the same person sees.
    const user = spareUserFor("push", testInfo.project.name, testInfo.retry);
    const other = await otherBrowser(browser, baseURL!, secondSessionToken(user, testInfo.project.name, testInfo.retry));
    try {
      const otherPage = await other.newPage();
      await gotoReady(otherPage, "/settings");
      await expect(card(otherPage).getByText("No devices yet.")).toBeVisible();
    } finally {
      await other.close();
    }
  });
});

test.describe("notifications: the device limit", () => {
  test.use({ as: "pushfull" });

  test("ten devices: Turn on says so; removing one makes room", async ({ page, context, baseURL }) => {
    await context.grantPermissions(["notifications"], { origin: baseURL });
    await stubPush(context);
    await gotoReady(page, "/settings");
    const push = card(page);
    await expect(rows(push)).toHaveCount(10);
    // Newest first.
    await expect(rows(push).first()).toContainText(E2E_PUSH_DEVICE_LABELS[0]);
    await expect(rows(push).last()).toContainText(E2E_PUSH_DEVICE_LABELS[9]);
    await expect(chip(push, "This device")).toHaveCount(0);

    const turnOn = push.getByRole("button", { name: "Turn on notifications" });
    await turnOn.click();
    await expect(push.getByRole("alert")).toHaveText("You have notifications on 10 devices. Remove one below, then try again.");
    await expect(push.getByRole("status")).toHaveText("");
    await expect(chip(push, "Off")).toBeVisible();
    await expect(turnOn).toBeFocused();
    await expect(rows(push)).toHaveCount(10);
    // Not saved, so not kept in the browser either.
    expect(await page.evaluate((key) => localStorage.getItem(key), ENDPOINT_KEY)).toBeNull();

    const oldest = E2E_PUSH_DEVICE_LABELS[9];
    await push.getByRole("button", { name: new RegExp(`^Remove ${oldest}, added `) }).click();
    await expect(push.getByRole("status")).toHaveText(`Removed ${oldest}.`);
    await expect(push.getByRole("alert")).toHaveCount(0);
    await expect(rows(push)).toHaveCount(9);
    await expect(push.getByRole("button", { name: new RegExp(`^Remove ${E2E_PUSH_DEVICE_LABELS[8]}, added `) })).toBeFocused();

    await turnOn.click();
    await expect(push.getByRole("status")).toHaveText("Notifications are on for this device.");
    await expect(rows(push)).toHaveCount(10);
    await expect(rows(push).first()).toContainText(THIS_LABEL);
    await expect(chip(rows(push).first(), "This device")).toBeVisible();
    await expectNoSidewaysScroll(page);
  });
});

test.describe("notifications: states that need nothing saved", () => {
  // The owner, who has no devices: nothing here saves one.

  test("blocked: the steps to allow them, and no button", async ({ page, context }) => {
    await stubPush(context);
    await context.addInitScript(() => {
      Object.defineProperty(Notification, "permission", { get: () => "denied", configurable: true });
    });
    await gotoReady(page, "/settings");
    const push = card(page);
    await expect(chip(push, "Blocked")).toBeVisible();
    await expect(push.getByText(COPY.blocked)).toBeVisible();
    const steps = push.getByRole("list").first().getByRole("listitem");
    await expect(steps).toHaveCount(3);
    await expect(steps.nth(0)).toHaveText(/^On a computer: click the icon at the left of the address bar/);
    await expect(steps.nth(1)).toHaveText(/^On Android: /);
    await expect(steps.nth(2)).toHaveText(/^In the Home Screen app on iPhone or iPad: /);
    await expect(push.getByText("The steps can differ a little between browsers.")).toBeVisible();
    await expect(push.getByRole("button", { name: /notification/ })).toHaveCount(0);
    expect(await workerCount(page)).toBe(0);
  });

  test("choosing Block at the prompt: Blocked, said in the status line, focus on the heading", async ({ page, context }) => {
    await stubPush(context);
    await context.addInitScript(() => {
      let permission = "default";
      Object.defineProperty(Notification, "permission", { get: () => permission, configurable: true });
      Notification.requestPermission = ((callback?: (p: NotificationPermission) => void) => {
        permission = "denied";
        callback?.("denied");
        return Promise.resolve("denied");
      }) as typeof Notification.requestPermission;
    });
    await gotoReady(page, "/settings");
    const push = card(page);
    await expect(push.getByText(COPY.offAsk)).toBeVisible();
    await push.getByRole("button", { name: "Turn on notifications" }).click();
    await expect(push.getByRole("status")).toHaveText(
      "You chose Block, so notifications stay off. You can allow them later in your browser's settings.",
    );
    await expect(chip(push, "Blocked")).toBeVisible();
    await expect(push.getByRole("heading", { level: 2, name: CARD })).toBeFocused();
    expect(await workerCount(page)).toBe(0);
  });

  test("a browser that can't: says so, no button", async ({ page, context }) => {
    await context.addInitScript(() => {
      delete (window as { PushManager?: unknown }).PushManager;
    });
    await gotoReady(page, "/settings");
    const push = card(page);
    await expect(chip(push, "Not available")).toBeVisible();
    await expect(push.getByText(COPY.unsupported)).toBeVisible();
    await expect(push.getByRole("button", { name: /notification/ })).toHaveCount(0);
  });

  test("the card sits after Sections and before Your data, and the header says so", async ({ page }) => {
    await gotoReady(page, "/settings");
    await expect(page.getByText("Choose your sections, weekly goal, time zone and notifications, download your data or delete your account.")).toBeVisible();
    const titles = await page.locator("main h2").allTextContents();
    const at = titles.indexOf(CARD);
    expect(at).toBeGreaterThan(titles.indexOf("Sections"));
    expect(titles[at + 1]).toBe("Your data");
    await expect(page.getByText(/activity history, the devices you get notifications on, your suggestions, your job applications, your learning log and your weekly plan\./)).toBeVisible();
  });
});

test.describe("notifications on iPhone, outside the Home Screen app", () => {
  test.use({ userAgent: IPHONE });

  test("Home Screen only: the steps, and no button", async ({ page }) => {
    await gotoReady(page, "/settings");
    const push = card(page);
    await expect(chip(push, "Home Screen only")).toBeVisible();
    // The arrow is hidden from screen readers and read as ", then".
    await expect(push.getByText(/^On iPhone and iPad, add FDE Journey to your Home Screen first \(Share/)).toBeVisible();
    await expect(push.locator('[aria-hidden="true"]', { hasText: "→" })).toBeVisible();
    const steps = push.getByRole("list").first().getByRole("listitem");
    await expect(steps).toHaveText([
      "Tap Share (the square with an arrow pointing up).",
      "Choose Add to Home Screen, then Add.",
      "Open FDE Journey from your Home Screen, sign in, and come back here to turn notifications on.",
    ]);
    await expect(push.getByText("Needs iOS or iPadOS 16.4 or later.")).toBeVisible();
    await expect(push.getByRole("button", { name: /notification/ })).toHaveCount(0);
    await expectNoSidewaysScroll(page);
  });
});

test.describe("notifications: public files and the privacy page", () => {
  test.use({ signedIn: false });

  test("the service worker and the manifest load without signing in", async ({ page }) => {
    const sw = await page.request.get("/sw.js", { maxRedirects: 0 });
    expect(sw.status()).toBe(200);
    expect(sw.headers()["content-type"]).toMatch(/^application\/javascript/);
    expect(sw.headers()["cache-control"]).toContain("no-cache");
    expect(await sw.text()).toContain('addEventListener("notificationclick"');

    const manifest = await page.request.get("/manifest.webmanifest", { maxRedirects: 0 });
    expect(manifest.status()).toBe(200);
    const body = (await manifest.json()) as { name?: string; display?: string; start_url?: string };
    expect(body).toMatchObject({ name: "FDE Journey", display: "standalone", start_url: "/" });

    const icon = await page.request.get("/apple-icon.png", { maxRedirects: 0 });
    expect(icon.status()).toBe(200);
    expect(icon.headers()["content-type"]).toBe("image/png");
  });

  test("the privacy page has a section on notifications, in its place", async ({ page }) => {
    await gotoReady(page, "/privacy");
    const titles = await page.locator("h2").allTextContents();
    const at = titles.indexOf("Notifications on your devices");
    expect(titles.slice(at - 1, at + 2)).toEqual(["Where it's stored", "Notifications on your devices", "Who can see it"]);
    await expect(page.getByText(/^If you turn on notifications in Settings, your browser gives FDE Journey a push subscription: a private web address/)).toBeVisible();
    await expect(page.getByText(/Admins never see it\.$/)).toBeVisible();
    await expect(page.getByText(/activity history, the devices you get notifications on \(each one's name and the date you added it\)/)).toBeVisible();
    await expect(page.getByText(/suggestions, job applications, learning log, weekly plan, export keys, notification devices and sign-ins at once\./)).toBeVisible();
    await expect(page.getByText("Last updated 10 Dec 2026.")).toBeVisible();
  });
});

// Playwright's desktop Chrome user agent is what THIS_LABEL assumes.
test("the device name these tests expect matches Playwright's user agent", () => {
  expect(playwrightDevices["Desktop Chrome"].userAgent).toMatch(/Windows NT .* Chrome\//);
});
