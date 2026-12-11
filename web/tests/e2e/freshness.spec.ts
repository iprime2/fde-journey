// Cross-device freshness (M13, components/PageFreshness.tsx): the same person is signed in in two
// browsers, as on a phone and a laptop. A change made in the first shows in the second when they
// come back to it, or at the minute check, without a reload; nothing they're typing is lost, and
// the minute check sleeps when nobody is there.
//
// Each screen size and attempt has its own made-up "refresh" user (scripts/lib/e2e-data.mjs). The
// second browser's clock is controlled (Playwright's clock: it runs normally and jumps when told),
// so the 30-second gap, the minute check and the 15-minute idle pause need no real waits.
import type { Browser, Page, TestInfo } from "@playwright/test";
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

/**
 * Counts the page's data refreshes for `path`: GET requests for the page's server components, not
 * prefetches and not saves (Server Actions are POSTs).
 */
function countRefreshes(page: Page, path: string): () => number {
  let n = 0;
  page.on("request", (r) => {
    const h = r.headers();
    if (r.method() !== "GET" || h["rsc"] !== "1" || h["next-router-prefetch"] || h["next-router-segment-prefetch"]) return;
    if (new URL(r.url()).pathname === path) n++;
  });
  return () => n;
}

/** What the browser does when the person comes back to the tab: it becomes visible, and the window gets focus. */
const comeBack = (page: Page) =>
  page.evaluate(() => {
    document.dispatchEvent(new Event("visibilitychange"));
    window.dispatchEvent(new Event("focus"));
  });

const tick = (page: Page, id: string) => page.locator(`#item-${id}`).getByRole("checkbox", { name: /^Mark done: / });

/** Waits for a save (and the page refresh after it) to finish. */
const settled = (page: Page) => page.waitForLoadState("networkidle");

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
      await tick(page, "pp1").check();
      await expect(tick(page, "pp1")).toBeChecked();
      await settled(page);

      // Just loaded, the page counts as fresh: coming back within 30 seconds does nothing.
      await comeBack(b);
      await b.waitForTimeout(500);
      expect(refreshes()).toBe(0);
      await expect(tick(b, "pp1")).not.toBeChecked();

      // Later, coming back refreshes it once (visibilitychange and focus together count once).
      await b.clock.fastForward("00:31");
      await comeBack(b);
      await expect(tick(b, "pp1")).toBeChecked();
      await settled(b);
      expect(refreshes()).toBe(1);
      expect(await stillSameLoad(b)).toBe(true);

      // Unticked in the first browser: the minute check brings it, still without a reload.
      await tick(page, "pp1").uncheck();
      await expect(tick(page, "pp1")).not.toBeChecked();
      await settled(page);
      await b.clock.fastForward("01:00");
      await expect(tick(b, "pp1")).not.toBeChecked();
      await settled(b);
      expect(refreshes()).toBe(2);
      expect(await stillSameLoad(b)).toBe(true);
      await expectNoSidewaysScroll(b);
      expect(other.errors).toEqual([]);
    } finally {
      await other.close();
    }
  });

  test("no refresh while a note has focus; the one skipped happens at the next return and keeps the note", async ({ page, browser, baseURL }, testInfo) => {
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
      await note.pressSequentially(draft);
      // Saved after the typing pause, before the other browser ticks: a save brings the page's
      // fresh data with its answer, which would show the tick without any refresh from here.
      await expect(announced(row)).toHaveText("Saved");
      await settled(b);

      await tick(page, "pp2").check();
      await expect(tick(page, "pp2")).toBeChecked();
      await settled(page);

      // Coming back while the note has focus: no refresh; the text and focus stay.
      await b.clock.fastForward("00:31");
      await comeBack(b);
      await b.waitForTimeout(500);
      expect(refreshes()).toBe(0);
      await expect(note).toBeFocused();
      await expect(note).toHaveValue(draft);
      await expect(tick(b, "pp2")).not.toBeChecked();
      // Nor at the minute check.
      await b.clock.fastForward("01:00");
      await b.waitForTimeout(500);
      expect(refreshes()).toBe(0);
      await expect(note).toBeFocused();
      await expect(note).toHaveValue(draft);

      // Escape closes the editor (focus goes to its button). The skipped refresh happens at the
      // next return, and the note is still the one typed here.
      await b.keyboard.press("Escape");
      await expect(row.getByRole("button", { name: "Edit note" })).toBeFocused();
      await comeBack(b);
      await expect(tick(b, "pp2")).toBeChecked();
      await settled(b);
      expect(refreshes()).toBe(1);
      await expect(row.getByText(draft)).toBeVisible();
      await row.getByRole("button", { name: "Edit note" }).click();
      await expect(note).toHaveValue(draft);
      expect(await stillSameLoad(b)).toBe(true);
      expect(other.errors).toEqual([]);
    } finally {
      await other.close();
    }
  });

  test("Settings follows a change made in another browser, and keeps a goal typed but not saved", async ({ page, browser, baseURL }, testInfo) => {
    skipNearMidnight(10);
    const other = await secondBrowser(browser, baseURL, testInfo);
    try {
      const b = other.page;
      await gotoReady(b, "/settings");
      await markLoad(b);
      const goalCard = b.getByRole("region", { name: "Weekly goal" });
      const goal = goalCard.getByRole("textbox", { name: "Items per week" });
      await goal.fill("7");
      // Focus off the field, onto its Save button: typed but not saved.
      await goalCard.getByRole("button", { name: "Save goal" }).focus();

      await gotoReady(page, "/settings");
      const projects = page.getByRole("switch", { name: "Projects" });
      await expect(projects).not.toBeChecked();
      await projects.click();
      await expect(projects).toBeChecked();
      await settled(page);

      await expect(b.getByRole("switch", { name: "Projects" })).not.toBeChecked();
      await b.clock.fastForward("00:31");
      await comeBack(b);
      await expect(b.getByRole("switch", { name: "Projects" })).toBeChecked();
      await expect(b.locator('nav[aria-label="Sections"] a[href="/projects"]')).not.toHaveCount(0);
      await expect(goal).toHaveValue("7");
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
      await tick(page, "pp3").check();
      await settled(page);

      // Nobody there for 16 minutes: the minute checks do nothing.
      await b.clock.fastForward("16:00");
      await b.clock.fastForward("01:00");
      await b.waitForTimeout(500);
      expect(refreshes()).toBe(0);
      await expect(tick(b, "pp3")).not.toBeChecked();

      // Coming back still refreshes, and counts as being there.
      await comeBack(b);
      await expect(tick(b, "pp3")).toBeChecked();
      await settled(b);
      expect(refreshes()).toBe(1);

      // Idle again; then a mouse move wakes the minute check.
      await tick(page, "pp3").uncheck();
      await settled(page);
      await b.clock.fastForward("16:00");
      await b.clock.fastForward("01:00");
      await b.waitForTimeout(500);
      expect(refreshes()).toBe(1);
      await b.mouse.move(5, 5);
      await b.mouse.move(20, 20);
      await b.clock.fastForward("01:00");
      await expect(tick(b, "pp3")).not.toBeChecked();
      await settled(b);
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
    const refreshes = countRefreshes(page, "/admin/users");
    // The table at 1280 px and wider, cards below it: both carry the row's id.
    const rows = page.locator("[data-row]").filter({ visible: true });
    await expect(rows).toHaveCount(50);
    await page.getByRole("button", { name: "Show 50 more" }).click();
    await expect.poll(() => rows.count()).toBeGreaterThan(50);
    const shown = await rows.count();

    await page.clock.fastForward("00:31");
    await comeBack(page);
    await page.clock.fastForward("01:00");
    await page.waitForTimeout(500);
    expect(refreshes()).toBe(0);
    await expect(rows).toHaveCount(shown);
  });
});
