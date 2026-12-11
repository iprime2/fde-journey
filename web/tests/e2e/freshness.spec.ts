// Cross-device freshness (M13, components/PageFreshness.tsx): the same person is signed in in two
// browsers, as on a phone and a laptop. A change made in the first shows in the second when they
// come back to it, or at the minute check, without a reload; nothing they're typing is lost, and
// the minute check sleeps when nobody is there.
//
// Each screen size and attempt has its own made-up "refresh" user (scripts/lib/e2e-data.mjs). The
// second browser's clock is controlled (Playwright's clock: it runs normally and jumps when told),
// so the 30-second gap, the minute check, the typing pause and the idle pause need no real waits.
import type { Browser, Page, Request, TestInfo } from "@playwright/test";
import { msUntilNextIstMidnight } from "../../lib/dates";
import { SESSION_COOKIE, signedSessionCookie, spareUserFor, userSessionToken } from "./auth";
import { AVATAR_ROUTE, TEST_AVATAR_PNG } from "./avatar";
import { expect, test } from "./fixtures";
import { announced, expectNoSidewaysScroll, gotoReady } from "./helpers";

/** The second browser, signed in as the same made-up user as `page`. Its errors are collected. */
async function secondBrowser(browser: Browser, baseURL: string | undefined, testInfo: TestInfo) {
  const { viewport, isMobile, hasTouch } = testInfo.project.use;
  const context = await browser.newContext({ baseURL, viewport, isMobile, hasTouch });
  await context.route(AVATAR_ROUTE, (route) => route.fulfill({ status: 200, contentType: "image/png", body: TEST_AVATAR_PNG }));
  const token = userSessionToken(spareUserFor("refresh", testInfo.project.name, testInfo.retry), testInfo.project.name, testInfo.retry);
  await context.addCookies([{ name: SESSION_COOKIE, value: signedSessionCookie(token), url: baseURL ?? "", httpOnly: true, sameSite: "Lax" }]);
  const page = await context.newPage();
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(`console.error: ${m.text()}`);
  });
  // The page's clock is controlled from here on (it runs normally until told to jump).
  await page.clock.install();
  return { page, errors, close: () => context.close() };
}

/** Marks the loaded document; the mark is gone if the page ever reloads. */
const markLoad = (page: Page) => page.evaluate(() => Object.assign(window, { __freshnessMark: true }));
const stillSameLoad = (page: Page) => page.evaluate(() => (window as { __freshnessMark?: boolean }).__freshnessMark === true);

/** A data refresh of `path`: a GET for the page's server components, not a prefetch and not a save (Server Actions are POSTs). */
function isRefresh(r: Request, path: string): boolean {
  const h = r.headers();
  if (r.method() !== "GET" || h["rsc"] !== "1" || h["next-router-prefetch"] || h["next-router-segment-prefetch"]) return false;
  return new URL(r.url()).pathname === path;
}

/** Counts the page's data refreshes for `path` from now on. */
function countRefreshes(page: Page, path: string): () => number {
  let n = 0;
  page.on("request", (r) => {
    if (isRefresh(r, path)) n++;
  });
  return () => n;
}

/**
 * Runs `act` (a trigger) and checks that no refresh of `path` starts. When one is due it starts at
 * once (the decision is made in the event handler or timer), so one that does start fails the
 * test straight away; otherwise it passes after a second of quiet.
 */
async function expectNoRefresh(page: Page, path: string, act: () => Promise<unknown>) {
  const started = page.waitForRequest((r) => isRefresh(r, path), { timeout: 1_000 }).then(
    () => true,
    () => false,
  );
  await act();
  expect(await started, "a refresh started").toBe(false);
}

/** Runs `act` and waits for the server's answer to the save it starts. */
async function saving(page: Page, act: () => Promise<unknown>) {
  const answered = page.waitForResponse((r) => r.request().method() === "POST" && !!r.request().headers()["next-action"]);
  await act();
  await answered;
}

/** What the browser does when the person comes back to the tab: it becomes visible, and the window gets focus. */
const comeBack = (page: Page) =>
  page.evaluate(() => {
    document.dispatchEvent(new Event("visibilitychange"));
    window.dispatchEvent(new Event("focus"));
  });

const tick = (page: Page, id: string) => page.locator(`#item-${id}`).getByRole("checkbox", { name: /^Mark done: / });

/**
 * The page also refreshes at the person's midnight (MidnightRefresh; the made-up user has the
 * default zone, India's). A test that jumps the clock past it would count that refresh too.
 */
function skipNearMidnight(minutes: number) {
  test.skip(msUntilNextIstMidnight(Date.now()) < minutes * 60_000, "too close to midnight in India for the clock jumps");
}

test.describe("cross-device freshness", () => {
  test.use({ as: "refresh" });
  test.describe.configure({ mode: "serial" });

  test("a tick made in another browser shows on return and at the minute check, without a reload", async ({ page, browser, baseURL }, testInfo) => {
    skipNearMidnight(10);
    const other = await secondBrowser(browser, baseURL, testInfo);
    try {
      const b = other.page;
      await gotoReady(b, "/reading");
      await markLoad(b);
      const refreshes = countRefreshes(b, "/reading");
      await gotoReady(page, "/reading");

      await expect(tick(b, "pp1")).not.toBeChecked();
      await saving(page, () => tick(page, "pp1").check());

      // Just loaded, the page counts as fresh: coming back within 30 seconds does nothing.
      await expectNoRefresh(b, "/reading", () => comeBack(b));
      await expect(tick(b, "pp1")).not.toBeChecked();

      // Later, coming back refreshes it once (visibilitychange and focus together count once).
      await b.clock.fastForward("00:31");
      await comeBack(b);
      await expect(tick(b, "pp1")).toBeChecked();
      expect(refreshes()).toBe(1);
      expect(await stillSameLoad(b)).toBe(true);

      // Unticked in the first browser: the minute check brings it, still without a reload.
      await saving(page, () => tick(page, "pp1").uncheck());
      await b.clock.fastForward("01:00");
      await expect(tick(b, "pp1")).not.toBeChecked();
      expect(refreshes()).toBe(2);
      expect(await stillSameLoad(b)).toBe(true);
      await expectNoSidewaysScroll(b);
      expect(other.errors).toEqual([]);
    } finally {
      await other.close();
    }
  });

  test("no refresh while typing in a note; once typing has paused 45 seconds, focus alone doesn't hold it", async ({ page, browser, baseURL }, testInfo) => {
    skipNearMidnight(10);
    const draft = "Half way through the paper; the method section is the useful part.";
    const other = await secondBrowser(browser, baseURL, testInfo);
    try {
      const b = other.page;
      await gotoReady(b, "/reading");
      await markLoad(b);
      const refreshes = countRefreshes(b, "/reading");
      await gotoReady(page, "/reading");

      const row = b.locator("#item-pp2");
      await row.getByRole("button", { name: "Add note" }).click();
      const note = row.getByRole("textbox", { name: /^Note for / });
      await expect(note).toBeFocused();
      // Saved after the typing pause, before the other browser ticks: a save brings the page's
      // fresh data with its answer, which would show the tick without any refresh from here.
      await saving(b, () => note.pressSequentially(draft));
      await expect(announced(row)).toHaveText("Saved");

      await saving(page, () => tick(page, "pp2").check());

      // Coming back 31 seconds after typing, focus still in the note: no refresh.
      await b.clock.fastForward("00:31");
      await expectNoRefresh(b, "/reading", () => comeBack(b));
      await expect(note).toBeFocused();
      await expect(note).toHaveValue(draft);
      await expect(tick(b, "pp2")).not.toBeChecked();

      // More than 45 seconds after the last key, focus in the note no longer counts as typing
      // (browsers put focus back on return): coming back refreshes, and the note and focus stay.
      await b.clock.fastForward("00:20");
      await comeBack(b);
      await expect(tick(b, "pp2")).toBeChecked();
      expect(refreshes()).toBe(1);
      await expect(note).toBeFocused();
      await expect(note).toHaveValue(draft);
      expect(await stillSameLoad(b)).toBe(true);
      expect(other.errors).toEqual([]);
    } finally {
      await other.close();
    }
  });

  test("Settings: a goal typed and not saved, or an open dialog, holds the refresh; then it follows a change made elsewhere", async ({ page, browser, baseURL }, testInfo) => {
    skipNearMidnight(10);
    const other = await secondBrowser(browser, baseURL, testInfo);
    try {
      const b = other.page;
      await gotoReady(b, "/settings");
      await markLoad(b);
      const refreshes = countRefreshes(b, "/settings");
      const goalCard = b.getByRole("region", { name: "Weekly goal" });
      const goal = goalCard.getByRole("textbox", { name: "Items per week" });
      await goal.fill("7");
      // Focus off the field, onto its Save button: typed but not saved.
      await goalCard.getByRole("button", { name: "Save goal" }).focus();

      await gotoReady(page, "/settings");
      const projects = page.getByRole("switch", { name: "Projects" });
      await expect(projects).not.toBeChecked();
      await saving(page, () => projects.click());
      await expect(projects).toBeChecked();

      // The unsaved goal holds it: a failed refresh on a bad connection would be a full page load.
      await b.clock.fastForward("00:31");
      await expectNoRefresh(b, "/settings", () => comeBack(b));
      await expect(goal).toHaveValue("7");
      await expect(b.getByRole("switch", { name: "Projects" })).not.toBeChecked();

      // Back to the saved goal (none), but a dialog is open: still no refresh.
      await goal.fill("");
      await b.getByRole("button", { name: "Delete my account" }).click();
      const dialog = b.getByRole("dialog", { name: "Delete your account?" });
      await expect(dialog).toBeVisible();
      await expectNoRefresh(b, "/settings", () => comeBack(b));

      // Dialog closed: coming back brings the switch and the menu up to date.
      await b.keyboard.press("Escape");
      await expect(dialog).toBeHidden();
      await comeBack(b);
      await expect(b.getByRole("switch", { name: "Projects" })).toBeChecked();
      await expect(b.locator('nav[aria-label="Sections"] a[href="/projects"]')).not.toHaveCount(0);
      expect(refreshes()).toBe(1);
      expect(await stillSameLoad(b)).toBe(true);
      expect(other.errors).toEqual([]);
    } finally {
      await other.close();
    }
  });

  test("the minute check sleeps after 15 minutes without interaction; coming back or any interaction wakes it", async ({ page, browser, baseURL }, testInfo) => {
    skipNearMidnight(40);
    const other = await secondBrowser(browser, baseURL, testInfo);
    try {
      const b = other.page;
      await gotoReady(b, "/reading");
      const refreshes = countRefreshes(b, "/reading");
      await gotoReady(page, "/reading");
      await saving(page, () => tick(page, "pp3").check());

      // Nobody there for 16 minutes: the minute checks do nothing.
      await expectNoRefresh(b, "/reading", async () => {
        await b.clock.fastForward("16:00");
        await b.clock.fastForward("01:00");
      });
      await expect(tick(b, "pp3")).not.toBeChecked();

      // Coming back still refreshes, and counts as being there.
      await comeBack(b);
      await expect(tick(b, "pp3")).toBeChecked();
      expect(refreshes()).toBe(1);

      // Idle again; then a mouse move wakes the minute check.
      await saving(page, () => tick(page, "pp3").uncheck());
      await expectNoRefresh(b, "/reading", async () => {
        await b.clock.fastForward("16:00");
        await b.clock.fastForward("01:00");
      });
      await b.mouse.move(5, 5);
      await b.mouse.move(20, 20);
      await b.clock.fastForward("01:00");
      await expect(tick(b, "pp3")).not.toBeChecked();
      expect(refreshes()).toBe(2);
      expect(other.errors).toEqual([]);
    } finally {
      await other.close();
    }
  });
});

// Admin lists (components/refreshHold.ts): once "Show 50 more" has added rows, a refresh would cut
// the list back to its first page, so the page holds refreshes until it is loaded again. The owner
// is an admin; nothing here saves.
test.describe("an admin list that has loaded more", () => {
  test("keeps its rows when the person comes back and at the minute check", async ({ page }) => {
    skipNearMidnight(10);
    await page.clock.install();
    await gotoReady(page, "/admin/users");
    // The table at 1280 px and wider, cards below it: both carry the row's id.
    const rows = page.locator("[data-row]").filter({ visible: true });
    await expect(rows).toHaveCount(50);
    await page.getByRole("button", { name: "Show 50 more" }).click();
    await expect.poll(() => rows.count()).toBeGreaterThan(50);
    const shown = await rows.count();

    await page.clock.fastForward("00:31");
    await expectNoRefresh(page, "/admin/users", () => comeBack(page));
    await expectNoRefresh(page, "/admin/users", () => page.clock.fastForward("01:00"));
    await expect(rows).toHaveCount(shown);
  });
});

// Admin forms: a permission ticked and not saved holds the refresh (and a fresh reading would keep
// it anyway). Nothing is saved: Ada's card goes back to normal when the page closes.
test.describe("an admin form with changes not saved", () => {
  test("keeps a ticked permission through a return and the minute check", async ({ page }) => {
    skipNearMidnight(10);
    await page.clock.install();
    await gotoReady(page, "/admin/admins");
    const ada = page.getByRole("region", { name: "Ada Admin, admin" });
    const box = ada.getByRole("checkbox", { name: "Manage the waitlist" });
    const saveButton = ada.getByRole("button", { name: "Save changes" });
    await expect(box).not.toBeChecked();
    await box.check();
    await expect(saveButton).toBeEnabled();

    await page.clock.fastForward("00:31");
    await expectNoRefresh(page, "/admin/admins", () => comeBack(page));
    await expectNoRefresh(page, "/admin/admins", () => page.clock.fastForward("01:00"));
    await expect(box).toBeChecked();
    await expect(saveButton).toBeEnabled();
  });
});
