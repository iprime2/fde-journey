// Back and Forward to an address with a #target (/roadmap#item-…, /settings#weekly-goal) focus the
// page's h1, as Back and Forward to any other address do (components/nav/RouteFocus.tsx). The
// browser's own handling of a #target history entry used to clear focus to the body afterwards.
// First arrival at such an address is unchanged: the roadmap scrolls to the task
// (components/ScrollToHash.tsx) and Settings focuses the Weekly goal card's heading.
import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import { gotoReady, isPhone, pageHeading } from "./helpers";

/** Follow a navigation link (on phones, Insights is in the More sheet): a client navigation. */
async function navigateToInsights(page: Page) {
  const nav = page.getByRole("navigation", { name: "Sections" });
  if (isPhone(test.info())) await nav.getByRole("button", { name: "More", exact: true }).click();
  await nav.getByRole("link", { name: "Insights", exact: true }).filter({ visible: true }).click();
  await expect(page).toHaveURL("/insights");
  await expect(pageHeading(page)).toHaveText("Insights");
  await expect(pageHeading(page)).toBeFocused();
}

/** The h1 with focus, after giving the browser a moment to (wrongly) take it away again. */
async function expectHeadingKeepsFocus(page: Page, text: string) {
  await expect(pageHeading(page)).toHaveText(text);
  await expect(pageHeading(page)).toBeFocused();
  await page.waitForTimeout(500);
  await expect(pageHeading(page)).toBeFocused();
}

test("Back and Forward to a roadmap task's address focus the Roadmap heading", async ({ page }) => {
  await gotoReady(page, "/");
  const next = page.getByRole("region", { name: /^(Phase \d+|Certification|Badges) · / }).getByRole("link").first();
  const title = (await next.innerText()).replace(/^→\s*/, "").trim();
  const task = page.getByRole("checkbox", { name: `Mark done: ${title}` });

  // First arrival: the task is scrolled into view and the h1 has focus.
  await next.click();
  await expect(page).toHaveURL(/\/roadmap#item-(l\d+-\d+|c\d+-\d+|cr\d+)$/);
  const address = page.url();
  await expect(task).toBeInViewport();
  await expect(pageHeading(page)).toBeFocused();

  // Back to the task's address.
  await navigateToInsights(page);
  await page.goBack();
  await expect(page).toHaveURL(address);
  await expectHeadingKeepsFocus(page, "Roadmap");
  await expect(task).toBeInViewport();

  // Back to Home (no #target), then Forward to the task's address again.
  await page.goBack();
  await expect(page).toHaveURL("/");
  await expectHeadingKeepsFocus(page, "FDE Journey");
  await page.goForward();
  await expect(page).toHaveURL(address);
  await expectHeadingKeepsFocus(page, "Roadmap");
});

test("Back and Forward to /settings#weekly-goal focus the Settings heading, not the card", async ({ page }) => {
  const card = page.getByRole("region", { name: "Weekly goal" });
  const cardHeading = card.getByRole("heading", { name: "Weekly goal" });

  // First arrival from Insights (the owner has no goal, so the tile offers the link): the card's h2
  // takes focus.
  await gotoReady(page, "/insights");
  await page.getByRole("region", { name: "This week at a glance" }).getByRole("link", { name: "Set a weekly goal" }).click();
  await expect(page).toHaveURL("/settings#weekly-goal");
  await expect(cardHeading).toBeFocused();
  await expect(cardHeading).toBeInViewport();

  // Back to it: the page's h1, as on any page (the card acts once per history entry).
  await navigateToInsights(page);
  await page.goBack();
  await expect(page).toHaveURL("/settings#weekly-goal");
  await expectHeadingKeepsFocus(page, "Settings");
  await expect(cardHeading).not.toBeFocused();

  // Back to Insights, then Forward to it again.
  await page.goBack();
  await expect(page).toHaveURL("/insights");
  await expectHeadingKeepsFocus(page, "Insights");
  await page.goForward();
  await expect(page).toHaveURL("/settings#weekly-goal");
  await expectHeadingKeepsFocus(page, "Settings");
});

test("after Back to a #target address, a click or Tab right away isn't undone", async ({ page }) => {
  const card = page.getByRole("region", { name: "Weekly goal" });
  const intro = card.getByText(/^Pick how many items you want to mark done each week/);
  await gotoReady(page, "/insights");
  await page.getByRole("region", { name: "This week at a glance" }).getByRole("link", { name: "Set a weekly goal" }).click();
  await expect(page).toHaveURL("/settings#weekly-goal");

  // A click on text (nothing focusable) right after Back: focus goes to the body and stays there.
  await navigateToInsights(page);
  await page.goBack();
  await expect(page).toHaveURL("/settings#weekly-goal");
  await intro.click();
  await page.waitForTimeout(500);
  await expect(pageHeading(page)).not.toBeFocused();
  expect(await page.evaluate(() => document.activeElement === document.body)).toBe(true);

  // Tab right after Back: focus moves on and stays where Tab put it.
  await navigateToInsights(page);
  await page.goBack();
  await expect(page).toHaveURL("/settings#weekly-goal");
  await page.keyboard.press("Tab");
  await page.waitForTimeout(500);
  await expect(pageHeading(page)).not.toBeFocused();
  expect(await page.evaluate(() => document.activeElement !== null && document.activeElement !== document.body)).toBe(true);
});
