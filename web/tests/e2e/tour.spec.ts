// The welcome tour (M11, design spec 14): it opens by itself once on Home for a new person (not on a
// deep link), walks with Next and Back, closes for good with Skip tour, Escape or Done (also after a
// reload and in a new tab), replays from Settings and the first-visit banner with focus back on the
// opener, "Show me" lands on the right place, and existing people get the one-time "New" banner
// ("Take the tour", "No thanks") instead. Desktop and phone (sheet and card shapes).
//
// Made-up users (scripts/lib/e2e-data.mjs), one per screen size and attempt: "tour" signed up after
// migration 0012 (the tour opens), "tourbanner" and "tournothanks" had an account before it and one
// done item (the "New" banner shows). The shared "active" user (seen, banner dismissed, an export
// key) replays from Settings, which changes nothing stored for them.
import type { Locator, Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import { FIRST_VISIT_TEXT, expectNoSidewaysScroll, gotoReady, isPhone, pageHeading } from "./helpers";

const tour = (page: Page) => page.getByRole("dialog");
const tourHeading = (page: Page) => tour(page).getByRole("heading", { level: 2 });
const button = (scope: Page | Locator, name: string) => scope.getByRole("button", { name, exact: true });
const NEW_BANNER = "New: a short tour of the app.";
const ANNOUNCEMENT = "Dismissed. You can take the tour any time from Settings, under Help.";
const HEADINGS = ["Welcome to FDE Journey", "Home shows where you are", "Tick, note, star", "Your sections", "See your progress", "Notifications and Settings"];

/** The step on screen: its heading (with the hidden "Step n of 6: ") has focus and names the dialog. */
async function expectStep(page: Page, n: number) {
  const name = `Step ${n} of 6: ${HEADINGS[n - 1]}`;
  await expect(tourHeading(page)).toHaveText(name);
  await expect(tourHeading(page)).toBeFocused();
  await expect(tour(page)).toHaveAccessibleName(name);
  await expect(button(tour(page), "Back")).toHaveCount(n === 1 ? 0 : 1);
  await expect(button(tour(page), "Skip tour")).toHaveCount(n === 6 ? 0 : 1);
  await expect(button(tour(page), n === 6 ? "Done" : "Next")).toBeVisible();
}

/** Server Actions on their way (the "seen" and banner saves): wait for them before checking the server. */
function trackActions(page: Page) {
  let pending = 0;
  page.on("request", (r) => {
    if (r.method() === "POST" && r.headers()["next-action"]) pending++;
  });
  page.on("requestfinished", (r) => {
    if (r.method() === "POST" && r.headers()["next-action"]) pending--;
  });
  page.on("requestfailed", (r) => {
    if (r.method() === "POST" && r.headers()["next-action"]) pending--;
  });
  return async () => {
    await expect.poll(() => pending, { message: "Server Actions still on their way" }).toBe(0);
  };
}

/** The sheet below 768 px (full width, on the bottom edge); the 512 px card with its top edge at 120 px above. */
async function expectShape(page: Page) {
  const box = await tour(page).boundingBox();
  const viewport = page.viewportSize();
  if (!box || !viewport) throw new Error("No dialog box");
  if (isPhone(test.info())) {
    expect(box.x).toBe(0);
    expect(box.width).toBe(viewport.width);
    expect(Math.round(box.y + box.height)).toBe(viewport.height);
  } else {
    expect(box.width).toBe(512);
    expect(Math.round(box.y)).toBe(120);
    expect(Math.round(box.x)).toBe((viewport.width - 512) / 2);
  }
  await expectNoSidewaysScroll(page);
}

/** A client navigation by the menu (phones: the bottom bar for these). */
async function navigateTo(page: Page, name: "Home" | "Roadmap") {
  // The sidebar's section links add their count to the name ("Roadmap 0 of 57 done").
  await page.getByRole("navigation", { name: "Sections" }).getByRole("link", { name: new RegExp(`^${name}\\b`) }).filter({ visible: true }).first().click();
  await expect(pageHeading(page)).toHaveText(name === "Home" ? "FDE Journey" : "Roadmap");
}

/** Home in a new tab (fresh sessionStorage), so only the server's state decides. */
async function homeInNewTab(page: Page): Promise<Page> {
  const other = await page.context().newPage();
  await gotoReady(other, "/");
  await expect(pageHeading(other)).toHaveText("FDE Journey");
  return other;
}

test.describe("a new person", () => {
  // One made-up person per screen size: the second test needs the tour already closed by the first.
  test.describe.configure({ mode: "serial" });
  test.use({ as: "tour" });

  // These two leave the tour unseen (nothing closes it), so the tests after them still find it new.
  test("a full page load of Home opens it on step 1, its heading focused", async ({ page }) => {
    await page.goto("/");
    await expect(tour(page)).toBeVisible();
    await expectStep(page, 1);
    await expectShape(page);
  });

  test("Back while it's open: the page behind isn't left inert, and Home shows it again", async ({ page }) => {
    await gotoReady(page, "/roadmap");
    await navigateTo(page, "Home");
    await expectStep(page, 1);
    await button(tour(page), "Next").click();
    await expectStep(page, 2);

    // The browser's Back button: Home is kept but hidden, and its dialog is closed, not marked seen.
    await page.goBack();
    await expect(page).toHaveURL(/\/roadmap$/);
    await expect(pageHeading(page)).toHaveText("Roadmap");
    await expect(tour(page)).toHaveCount(0);
    const stuck = await page.evaluate(() => ({
      openDialogs: document.querySelectorAll("dialog[open]").length,
      modal: document.querySelector(":modal") !== null,
      inert: document.querySelector("main")?.closest("[inert]") !== null,
    }));
    expect(stuck).toEqual({ openDialogs: 0, modal: false, inert: false });
    // The page works: a click reaches the menu, and focus can land on the page.
    await navigateTo(page, "Home");

    // Back on Home: the tour shows again (it was never closed), with focus on its heading.
    await expect(tour(page)).toBeVisible();
    await expect(tourHeading(page)).toBeFocused();
    await expect(tourHeading(page)).toHaveText(/^Step [12] of 6: /);
    await expect.poll(() => page.evaluate(() => document.querySelectorAll("dialog[open]").length)).toBe(1);
    await expectShape(page);
  });

  test("not on a deep link; opens once on Home, walks with Next and Back, Escape closes it for good", async ({ page }) => {
    const settled = trackActions(page);
    await gotoReady(page, "/roadmap");
    await expect(pageHeading(page)).toHaveText("Roadmap");
    await expect(tour(page)).toHaveCount(0);

    // First visit to Home (a client navigation): the tour opens over it on step 1.
    await navigateTo(page, "Home");
    await expect(tour(page)).toBeVisible();
    await expectStep(page, 1);
    await expect(tour(page).getByText("admins see only counts and dates")).toBeVisible();
    await expectShape(page);

    for (let n = 2; n <= 6; n++) {
      await button(tour(page), "Next").click();
      await expectStep(page, n);
      if (n === 4) {
        // A new person's sections: the defaults, the off sentence and the link to Settings.
        await expect(tour(page).getByText("Roadmap, Reading, Certifications and Courses.", { exact: false })).toBeVisible();
        await expect(tour(page).getByText("Scaler, Projects, Career, Jobs, the learning log and the weekly plan are off.", { exact: false })).toBeVisible();
        await expect(tour(page).getByRole("link", { name: "Show me in Settings, ends the tour" })).toBeVisible();
        await expectShape(page);
      }
    }
    await expect(tour(page).getByText("manage your Claude export keys")).toHaveCount(0);
    await button(tour(page), "Back").click();
    await expectStep(page, 5);
    await expect(tour(page).getByRole("link", { name: "Show me Insights, ends the tour" })).toBeVisible();

    // A click on the backdrop does nothing.
    await page.mouse.click(5, 5);
    await expect(tour(page)).toBeVisible();

    await page.keyboard.press("Escape");
    await expect(tour(page)).toHaveCount(0);
    await expect(pageHeading(page)).toBeFocused();
    await settled();

    // Not again: back to Home in this tab, after a reload, and in a new tab.
    await navigateTo(page, "Roadmap");
    await navigateTo(page, "Home");
    await expect(button(page, "Take the tour")).toBeVisible();
    await expect(tour(page)).toHaveCount(0);
    await page.reload();
    await page.waitForLoadState("networkidle");
    await expect(pageHeading(page)).toHaveText("FDE Journey");
    await expect(button(page, "Take the tour")).toBeVisible();
    await expect(tour(page)).toHaveCount(0);
    const other = await homeInNewTab(page);
    await expect(button(other, "Take the tour")).toBeVisible();
    await expect(tour(other)).toHaveCount(0);
    await other.close();
  });

  test("the first-visit banner's Take the tour replays it; Skip tour returns focus to the button", async ({ page }) => {
    await gotoReady(page, "/");
    await expect(pageHeading(page)).toHaveText("FDE Journey");
    await expect(tour(page)).toHaveCount(0);
    const banner = page.getByRole("status").filter({ hasText: FIRST_VISIT_TEXT });
    await expect(banner).toContainText("Not sure where to start? Take the tour.");
    await expect(page.getByText(NEW_BANNER)).toHaveCount(0);
    const take = button(banner, "Take the tour");
    await take.click();
    await expectStep(page, 1);
    await button(tour(page), "Skip tour").click();
    await expect(tour(page)).toHaveCount(0);
    await expect(take).toBeFocused();
  });

  // Last: signing out ends this person's session.
  test("sign-out forgets that the tour was closed in this tab", async ({ page }) => {
    await gotoReady(page, "/");
    await expect(pageHeading(page)).toHaveText("FDE Journey");
    await expect(tour(page)).toHaveCount(0);
    // Closed in this tab (the replay's close sets the flag too).
    await button(page, "Take the tour").click();
    await button(tour(page), "Skip tour").click();
    expect(await page.evaluate(() => sessionStorage.getItem("fdej:tour-closed"))).toBe("1");

    if (isPhone(test.info())) await page.getByRole("navigation", { name: "Sections" }).getByRole("button", { name: "More", exact: true }).click();
    else await page.getByRole("button", { name: /^Account: / }).click();
    await page.getByRole("button", { name: "Sign out" }).filter({ visible: true }).click();
    await expect(page).toHaveURL(/\/login/);
    expect(await page.evaluate(() => sessionStorage.getItem("fdej:tour-closed"))).toBeNull();
  });
});

test.describe("replay from Settings", () => {
  test.use({ as: "active" });

  const helpCard = (page: Page) => page.getByRole("region", { name: "Help" });
  const replay = (page: Page) => button(helpCard(page), "Take the welcome tour again");

  test("Skip tour, Escape and Done return focus to the Help button; keyboard only", async ({ page }) => {
    await gotoReady(page, "/settings");
    await expect(helpCard(page)).toContainText("A one-minute tour of what's where in the app.");
    // The Help card comes after Claude export keys and before Delete account.
    const headings = await page.getByRole("heading", { level: 2 }).filter({ visible: true }).allInnerTexts();
    expect(headings.indexOf("Help")).toBe(headings.indexOf("Delete account") - 1);

    await replay(page).click();
    await expectStep(page, 1);
    await expectShape(page);
    await button(tour(page), "Skip tour").click();
    await expect(tour(page)).toHaveCount(0);
    await expect(replay(page)).toBeFocused();

    await page.keyboard.press("Enter");
    await expectStep(page, 1);
    await page.keyboard.press("Escape");
    await expect(tour(page)).toHaveCount(0);
    await expect(replay(page)).toBeFocused();

    // Keyboard only: from a step's heading, Tab reaches Back, then Next; Enter moves on.
    await page.keyboard.press("Enter");
    await expectStep(page, 1);
    await page.keyboard.press("Tab");
    await expect(button(tour(page), "Next")).toBeFocused();
    await page.keyboard.press("Enter");
    await expectStep(page, 2);
    await page.keyboard.press("Tab");
    await expect(button(tour(page), "Back")).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(button(tour(page), "Next")).toBeFocused();
    // Tab never reaches the page behind (it's inert): past the last control focus may leave for the
    // browser's own controls (Chrome's native modal), then comes back to Skip tour.
    await page.keyboard.press("Tab");
    expect(await page.evaluate(() => !document.activeElement || document.activeElement === document.body || !!document.activeElement.closest("dialog"))).toBe(true);
    if (!(await button(tour(page), "Skip tour").evaluate((el) => el === document.activeElement))) await page.keyboard.press("Tab");
    await expect(button(tour(page), "Skip tour")).toBeFocused();
    for (let n = 3; n <= 6; n++) {
      await button(tour(page), "Next").click();
      await expectStep(page, n);
    }
    // This person has an export key: step 6 names them.
    await expect(tour(page).getByText("manage your Claude export keys", { exact: false })).toBeVisible();
    await button(tour(page), "Done").click();
    await expect(tour(page)).toHaveCount(0);
    await expect(replay(page)).toBeFocused();
  });

  test("Show me in Settings lands on the Sections card; Show me Insights opens Insights", async ({ page }) => {
    await gotoReady(page, "/settings");
    await replay(page).click();
    for (let n = 2; n <= 4; n++) await button(tour(page), "Next").click();
    await expectStep(page, 4);
    await tour(page).getByRole("link", { name: "Show me in Settings, ends the tour" }).click();
    await expect(tour(page)).toHaveCount(0);
    await expect(page).toHaveURL(/\/settings#sections$/);
    await expect(page.getByRole("region", { name: "Sections" }).getByRole("heading", { name: "Sections" })).toBeFocused();

    await replay(page).click();
    for (let n = 2; n <= 5; n++) await button(tour(page), "Next").click();
    await tour(page).getByRole("link", { name: "Show me Insights, ends the tour" }).click();
    await expect(page).toHaveURL(/\/insights$/);
    await expect(pageHeading(page)).toHaveText("Insights");
    await expect(pageHeading(page)).toBeFocused();
    await expect(tour(page)).toHaveCount(0);
  });
});

test.describe("the one-time New banner", () => {
  test.describe("Take the tour", () => {
    test.use({ as: "tourbanner" });

    test("the banner goes, the tour opens; Show me in Settings from Home; neither comes back", async ({ page }) => {
      const settled = trackActions(page);
      await gotoReady(page, "/");
      await expect(tour(page)).toHaveCount(0);
      await expect(page.getByText(FIRST_VISIT_TEXT)).toHaveCount(0);
      const banner = page.getByRole("status").filter({ hasText: NEW_BANNER });
      await expect(banner).toBeVisible();
      await expectNoSidewaysScroll(page);
      await button(banner, "Take the tour").click();
      await expectStep(page, 1);
      await expect(page.getByText(NEW_BANNER)).toHaveCount(0);

      for (let n = 2; n <= 4; n++) await button(tour(page), "Next").click();
      await tour(page).getByRole("link", { name: "Show me in Settings, ends the tour" }).click();
      await expect(page).toHaveURL(/\/settings#sections$/);
      await expect(pageHeading(page)).toHaveText("Settings");
      await expect(page.getByRole("region", { name: "Sections" }).getByRole("heading", { name: "Sections" })).toBeFocused();
      await settled();

      const other = await homeInNewTab(page);
      await expect(other.getByText(NEW_BANNER)).toHaveCount(0);
      await expect(tour(other)).toHaveCount(0);
      await other.close();
    });
  });

  test.describe("No thanks", () => {
    test.use({ as: "tournothanks" });

    test("the banner goes at once, focus moves to the h1 and it's announced; it doesn't come back", async ({ page }) => {
      const settled = trackActions(page);
      await gotoReady(page, "/");
      const banner = page.getByRole("status").filter({ hasText: NEW_BANNER });
      await expect(banner).toBeVisible();
      await expect(button(banner, "No thanks")).toBeVisible();
      await button(banner, "No thanks").click();
      await expect(page.getByText(NEW_BANNER)).toHaveCount(0);
      await expect(pageHeading(page)).toBeFocused();
      await expect(page.getByRole("status").filter({ hasText: ANNOUNCEMENT })).toHaveCount(1);
      await expect(tour(page)).toHaveCount(0);
      await settled();

      await page.reload();
      await page.waitForLoadState("networkidle");
      await expect(pageHeading(page)).toHaveText("FDE Journey");
      await expect(page.getByText(NEW_BANNER)).toHaveCount(0);
      await expect(tour(page)).toHaveCount(0);
    });
  });
});

test.describe("never shown", () => {
  test("to the owner, who has seen it: no tour and no New banner on Home", async ({ page }) => {
    await gotoReady(page, "/");
    await expect(pageHeading(page)).toHaveText("FDE Journey");
    await expect(page.getByText(NEW_BANNER)).toHaveCount(0);
    await expect(tour(page)).toHaveCount(0);
  });

  test.describe("someone who has seen it", () => {
    test.use({ as: "active" });

    test("a full page load of Home: no tour, no New banner", async ({ page }) => {
      await page.goto("/");
      await expect(pageHeading(page)).toHaveText("FDE Journey");
      // Home's data is in (the tour would open just after it), then two more frames.
      await expect(page.getByText("This week:", { exact: false }).first()).toBeVisible();
      await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
      await expect(tour(page)).toHaveCount(0);
      await expect(page.getByText(NEW_BANNER)).toHaveCount(0);
    });
  });

  test.describe("signed out", () => {
    test.use({ signedIn: false });

    test("read-only visitors never get the tour: Home sends them to sign in", async ({ page }) => {
      await gotoReady(page, "/");
      await expect(page).toHaveURL(/\/login/);
      await expect(tour(page)).toHaveCount(0);
      await expect(page.getByText(NEW_BANNER)).toHaveCount(0);
    });
  });
});
