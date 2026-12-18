// The weekly goal (M5b, design spec 10.10): the Settings card (checks, saving, changing, turning off,
// failed saves, focus), the "Set a weekly goal" link from Insights to /settings#weekly-goal on a
// first and a return visit, the Insights tile, chart and table with a goal, and Home's line. Each
// screen size and attempt has its own made-up "goal" user with the Insights users' made-up history
// (scripts/lib/e2e-data.mjs); serial, because the tests change that user's goal in turn.
import type { Locator, Page } from "@playwright/test";
import { e2eInsightsExpected } from "../../scripts/lib/e2e-data.mjs";
import { expect, test } from "./fixtures";
import { SIGNED_OUT_TEXT, expectNoSidewaysScroll, failSaves, gotoReady, isPhone, pageHeading, replaceSessionCookie } from "./helpers";
import { seedClock } from "./insights-seed";

const goalCard = (page: Page) => page.getByRole("region", { name: "Weekly goal" });
const goalHeading = (page: Page) => goalCard(page).getByRole("heading", { name: "Weekly goal" });
const field = (page: Page) => goalCard(page).getByRole("textbox", { name: "Items per week" });
const saveButton = (page: Page) => goalCard(page).getByRole("button", { name: "Save goal" });
const offButton = (page: Page) => goalCard(page).getByRole("button", { name: "Turn off goal" });
const glance = (page: Page) => page.getByRole("region", { name: "This week at a glance" });
const weekTile = (page: Page) => glance(page).getByRole("listitem").first();
const weeklyCard = (page: Page) => page.getByRole("region", { name: "Done per week" });
/** The visible number on the This week tile ("3 of 8"), without its hidden sentence. */
const tileValue = (page: Page) => weekTile(page).locator(".type-num-lg > span").first();
const setGoalLink = (page: Page) => glance(page).getByRole("link", { name: "Set a weekly goal" });

const items = (n: number) => `${n} ${n === 1 ? "item" : "items"}`;
const streakText = (n: number) => (n > 0 ? `${n}-week streak` : "no streak yet");

/** The "Done per week" table, opened, and its column headers. */
async function openWeeklyTable(page: Page): Promise<Locator> {
  const card = weeklyCard(page);
  await card.getByText("Show as table").click();
  await expect(card.getByText("Hide table")).toBeVisible();
  return card.getByRole("table");
}

/** Body rows as text: [week, done, (goal met,) by kind]. */
async function tableRows(table: Locator): Promise<string[][]> {
  const rows = table.locator("tbody tr");
  const out: string[][] = [];
  for (let i = 0; i < (await rows.count()); i++) {
    const row = rows.nth(i);
    out.push([(await row.locator("th").innerText()).trim(), ...(await row.locator("td").allInnerTexts()).map((t) => t.trim())]);
  }
  return out;
}

/**
 * Follow a navigation link (the sidebar; on phones the bottom bar, or the More sheet for Insights
 * and Settings): a client navigation, so pages visited before can be shown again as kept.
 */
async function navigateTo(page: Page, name: "Home" | "Insights" | "Settings") {
  const nav = page.getByRole("navigation", { name: "Sections" });
  if (isPhone(test.info()) && name !== "Home") await nav.getByRole("button", { name: "More", exact: true }).click();
  await nav.getByRole("link", { name, exact: true }).filter({ visible: true }).click();
  await expect(page).toHaveURL({ Home: "/", Insights: "/insights", Settings: "/settings" }[name]);
  await expect(pageHeading(page)).toHaveText({ Home: "FDE Journey", Insights: "Insights", Settings: "Settings" }[name]);
}

const navigateToInsights = (page: Page) => navigateTo(page, "Insights");

/** Home's Insights link, by its whole accessible name. */
const homeLine = (page: Page, text: string) => page.getByRole("link", { name: `${text} Insights`, exact: true });

/** Arrived from the tile's link: the address, and the card in view with its heading focused. */
async function expectArrivedAtGoalCard(page: Page) {
  await expect(page).toHaveURL("/settings#weekly-goal");
  await expect(goalHeading(page)).toBeFocused();
  await expect(goalHeading(page)).toBeInViewport();
  await expect(field(page)).toBeInViewport();
}

async function saveGoal(page: Page, text: string) {
  await field(page).fill(text);
  await saveButton(page).click();
}

test.describe("the weekly goal", () => {
  test.use({ as: "goal" });
  test.describe.configure({ mode: "serial" });

  test("without a goal, the tile links to the card, which comes into view with its heading focused", async ({ page }) => {
    const E = e2eInsightsExpected(seedClock().shift);
    // Home: the line without a goal, as before.
    await gotoReady(page, "/");
    await expect(page.getByRole("link", { name: `This week: ${E.thisWeek} done · ${streakText(E.currentStreak)} Insights`, exact: true })).toBeVisible();

    await gotoReady(page, "/insights");
    await expect(weekTile(page)).toContainText(`done this week · ${E.lastWeek} last week`);
    await expect(glance(page).getByText(`${items(E.thisWeek)} done this week, ${E.lastWeek} last week`, { exact: true })).toBeAttached();
    await expect(setGoalLink(page)).toHaveAttribute("href", "/settings#weekly-goal");
    // A 44 px target.
    expect((await setGoalLink(page).locator("..").boundingBox())!.height).toBeGreaterThanOrEqual(44);
    // The chart and table as in M5a: no line, no "Goal met" column.
    await expect(page.getByRole("img", { name: "Bar chart of items done per week, last 12 weeks", exact: true })).toBeVisible();
    await expect(weeklyCard(page).locator("[data-goal-line]")).toHaveCount(0);
    const table = await openWeeklyTable(page);
    await expect(table.getByRole("columnheader")).toHaveText(["Week of", "Done", "By kind"]);

    // First visit to Settings in this tab: the cards stream in after the navigation.
    await setGoalLink(page).click();
    await expectArrivedAtGoalCard(page);
    // Third, after Sections, before Time zone (M5c) and Notifications on this device (a new user:
    // Scaler's unlock card shows too).
    const titles = await page.locator("main h2").filter({ visible: true }).allTextContents();
    expect(titles.slice(0, 5)).toEqual(["Sections", "Unlock Scaler course", "Weekly goal", "Time zone", "Notifications on this device"]);
    await expect(goalCard(page).getByText("Off", { exact: true })).toBeVisible();
    await expect(field(page)).toHaveValue("");
    await expect(offButton(page)).toHaveCount(0);
    await expect(goalCard(page).getByRole("status")).toBeEmpty();
    await expect(field(page)).toHaveAccessibleDescription(
      "Pick how many items you want to mark done each week, Monday to Sunday. Every item you tick in a section you show counts. Missing the goal never breaks your streak. A whole number from 1 to 50.",
    );
  });

  test("the link also lands on the card on a return visit to Settings, and on a full page load", async ({ page }) => {
    await gotoReady(page, "/settings");
    await page.evaluate(() => window.scrollTo(0, 0));
    // Client navigation, so Settings stays mounted (hidden) and is shown again by the link.
    await navigateToInsights(page);
    await setGoalLink(page).click();
    await expectArrivedAtGoalCard(page);

    // Away and back once more: still lands on the card.
    await navigateToInsights(page);
    await setGoalLink(page).click();
    await expectArrivedAtGoalCard(page);

    // Back to that entry, after leaving it: the card doesn't take focus again (once per entry). (Focus
    // lands on the page's h1, from RouteFocus: checked in back-to-hash.spec.ts.)
    await navigateToInsights(page);
    await page.goBack();
    await expect(page).toHaveURL("/settings#weekly-goal");
    await expect(pageHeading(page)).toHaveText("Settings");
    // The arrival waits a few frames before it acts: give it time to (wrongly) act.
    await page.waitForTimeout(500);
    await expect(goalHeading(page)).not.toBeFocused();

    // Settings from the navigation, without the anchor: the h1 has focus, as on any page.
    await navigateToInsights(page);
    const nav = page.getByRole("navigation", { name: "Sections" });
    if (isPhone(test.info())) await nav.getByRole("button", { name: "More", exact: true }).click();
    await nav.getByRole("link", { name: "Settings", exact: true }).filter({ visible: true }).click();
    await expect(page).toHaveURL("/settings");
    await expect(pageHeading(page)).toBeFocused();

    // A full page load of the address (from another page: the same address again would only be a
    // jump within the page, not a load).
    await gotoReady(page, "/");
    await gotoReady(page, "/settings#weekly-goal");
    await expect(goalHeading(page)).toBeFocused();
    await expect(goalHeading(page)).toBeInViewport();
  });

  test("checks the field before sending, and says what's wrong under it", async ({ page }) => {
    await gotoReady(page, "/settings");
    const alert = goalCard(page).getByRole("alert");
    await expect(alert).toHaveCount(0);

    // Empty.
    await saveButton(page).click();
    await expect(alert).toHaveText("Enter a number from 1 to 50.");
    await expect(field(page)).toHaveAttribute("aria-invalid", "true");
    await expect(field(page)).toBeFocused();
    await expect(field(page)).toHaveAccessibleDescription(/A whole number from 1 to 50\. Enter a number from 1 to 50\.$/);

    // Not a whole number from 1 to 50; Enter in the field presses Save goal.
    for (const text of ["0", "51", "8.5", "-3", "eight"]) {
      await field(page).fill(text);
      await field(page).press("Enter");
      await expect(alert).toHaveText("Enter a whole number from 1 to 50.");
      await expect(field(page)).toBeFocused();
    }
    // Nothing was saved.
    await expect(goalCard(page).getByText("Off", { exact: true })).toBeVisible();
    await expect(offButton(page)).toHaveCount(0);
    await expect(goalCard(page).getByRole("status")).toBeEmpty();
    await page.reload();
    await expect(field(page)).toHaveValue("");
  });

  test("saving a goal: the card confirms it, and the tile, chart, table and Home show it", async ({ page }) => {
    const E = e2eInsightsExpected(seedClock().shift);
    // Visit Home and Insights first, so both are kept (hidden) when the goal is saved.
    await gotoReady(page, "/");
    await expect(homeLine(page, `This week: ${E.thisWeek} done · ${streakText(E.currentStreak)}`)).toBeVisible();
    await navigateToInsights(page);
    await expect(setGoalLink(page)).toBeVisible();
    await navigateTo(page, "Settings");
    // Leading zeros are fine: "08" saves as 8.
    await saveGoal(page, "08");
    await expect(goalCard(page).getByRole("status")).toHaveText("Saved. Your goal is 8 items a week.");
    await expect(field(page)).toHaveValue("8");
    await expect(goalCard(page).getByText("On", { exact: true })).toBeVisible();
    await expect(offButton(page)).toBeVisible();
    await expect(saveButton(page)).toBeFocused();
    await expect(field(page)).not.toHaveAttribute("aria-invalid", "true");
    await expect(goalCard(page).getByRole("alert")).toHaveCount(0);
    // Tab order: field, Save goal, Turn off goal.
    await page.keyboard.press("Tab");
    await expect(offButton(page)).toBeFocused();

    // The kept pages show the new goal, by client navigation (no reload).
    const toGoNow = 8 - E.thisWeek;
    await navigateToInsights(page);
    await expect(tileValue(page)).toHaveText(`${E.thisWeek} of 8`);
    await expect(weekTile(page)).toContainText(`${toGoNow} to go`);
    await expect(setGoalLink(page)).toHaveCount(0);
    await navigateTo(page, "Home");
    await expect(homeLine(page, `This week: ${E.thisWeek} of 8 done · ${streakText(E.currentStreak)}`)).toBeVisible();
    await navigateTo(page, "Settings");
    await expect(field(page)).toHaveValue("8");

    // Kept after a reload.
    await page.reload();
    await expect(field(page)).toHaveValue("8");
    await expect(goalCard(page).getByText("On", { exact: true })).toBeVisible();

    // Insights, under the goal (the made-up history has fewer than 8 this week).
    await gotoReady(page, "/insights");
    const toGo = 8 - E.thisWeek;
    await expect(tileValue(page)).toHaveText(`${E.thisWeek} of 8`);
    await expect(weekTile(page)).toContainText(`${toGo} to go`);
    await expect(weekTile(page)).not.toContainText("Goal met");
    await expect(glance(page).getByText(`${items(E.thisWeek)} done this week, out of your goal of 8: ${toGo} to go. ${E.lastWeek} last week.`, { exact: true })).toBeAttached();
    await expect(setGoalLink(page)).toHaveCount(0);

    const chart = page.getByRole("img", { name: "Bar chart of items done per week, last 12 weeks, with a dashed line at your weekly goal of 8", exact: true });
    await expect(chart).toBeVisible();
    await expect(chart.locator("[data-goal-label]").filter({ visible: true })).toHaveText("Goal 8");
    await expect(chart.locator("[data-goal-line]")).toHaveCount(2); // the phone and the wide plot
    await expect(weeklyCard(page)).toContainText("The dashed line is your weekly goal; earlier weeks are compared with today's goal.");
    await expect(weeklyCard(page).getByText(/Your weekly goal is 8: you haven't met it in these 12 weeks yet\./)).toBeAttached();
    // The label sits in the gutter, right of the plot, beside the line.
    const label = (await chart.locator("[data-goal-label]").filter({ visible: true }).boundingBox())!;
    const lastTotal = (await chart.locator("[data-total]").filter({ visible: true }).last().boundingBox())!;
    expect(label.x).toBeGreaterThan(lastTotal.x + lastTotal.width - 1);

    const table = await openWeeklyTable(page);
    await expect(table.locator("caption")).toHaveText("Items done per week, last 12 weeks, newest first, with your weekly goal of 8");
    await expect(table.getByRole("columnheader")).toHaveText(["Week of", "Done", "Goal met", "By kind"]);
    const rows = await tableRows(table);
    // This week isn't over: "Not yet"; past weeks under the goal: "No".
    expect(rows[0][2]).toBe("Not yet");
    expect(rows.slice(1).map((r) => r[2])).toEqual(Array(11).fill("No"));

    // Home.
    await gotoReady(page, "/");
    await expect(page.getByRole("link", { name: `This week: ${E.thisWeek} of 8 done · ${streakText(E.currentStreak)} Insights`, exact: true })).toBeVisible();
  });

  test("changing the goal to one this week has reached shows it as met", async ({ page }) => {
    const E = e2eInsightsExpected(seedClock().shift);
    test.skip(E.thisWeek < 1, "the seed's week has already ended: nothing done this week yet");
    const goal = E.thisWeek;
    await gotoReady(page, "/settings");
    await expect(field(page)).toHaveValue("8");
    await saveGoal(page, String(goal));
    await expect(goalCard(page).getByRole("status")).toHaveText(`Saved. Your goal is ${items(goal)} a week.`);
    // Saving the same number again saves and confirms again.
    await saveButton(page).click();
    await expect(saveButton(page)).toBeFocused();
    await expect(goalCard(page).getByRole("status")).toHaveText(`Saved. Your goal is ${items(goal)} a week.`);

    await gotoReady(page, "/insights");
    await expect(tileValue(page)).toHaveText(`${E.thisWeek} of ${goal}`);
    await expect(weekTile(page)).toContainText("Goal met");
    await expect(glance(page).getByText(`${items(E.thisWeek)} done this week: your goal of ${goal} is met. ${E.lastWeek} last week.`, { exact: true })).toBeAttached();
    await expect(page.getByRole("img", { name: `Bar chart of items done per week, last 12 weeks, with a dashed line at your weekly goal of ${goal}`, exact: true })).toBeVisible();
    const rows = await tableRows(await openWeeklyTable(page));
    expect(rows[0][2]).toBe("Yes");
    // Past weeks are compared with today's goal.
    for (const row of rows.slice(1)) expect(row[2]).toBe(Number(row[1]) >= goal ? "Yes" : "No");

    await gotoReady(page, "/");
    await expect(page.getByRole("link", { name: `This week: ${E.thisWeek} of ${goal} done · goal met · ${streakText(E.currentStreak)} Insights`, exact: true })).toBeVisible();
  });

  test("with a goal, Settings and Insights never scroll sideways, from 320 to 1280 px", async ({ page }) => {
    for (const width of [320, 390, 768, 1280]) {
      await page.setViewportSize({ width, height: 900 });
      await gotoReady(page, "/settings");
      await expect(offButton(page)).toBeVisible();
      await expectNoSidewaysScroll(page);
      await gotoReady(page, "/insights");
      await expect(page.locator("[data-goal-label]").filter({ visible: true })).toBeVisible();
      await openWeeklyTable(page);
      await expectNoSidewaysScroll(page);
    }
  });

  test.describe("offline", () => {
    // Prefetches made while offline fail in the browser's console.
    test.use({ allowedConsoleErrors: [/Failed to load resource: net::ERR_INTERNET_DISCONNECTED/] });

    test("offline, both buttons are disabled and the field still takes typing", async ({ page, context }) => {
      await gotoReady(page, "/settings");
      await expect(offButton(page)).toBeEnabled();
      await context.setOffline(true);
      await expect(saveButton(page)).toBeDisabled();
      await expect(offButton(page)).toBeDisabled();
      await expect(field(page)).toBeEnabled();
      await field(page).fill("12");
      await field(page).press("Enter");
      await expect(goalCard(page).getByRole("status")).toBeEmpty();
      await expect(goalCard(page).getByRole("alert")).toHaveCount(0);
      await context.setOffline(false);
      await expect(saveButton(page)).toBeEnabled();
      await expect(offButton(page)).toBeEnabled();
    });
  });

  test("signed out during the visit, Turn off changes nothing, and focus goes to the heading", async ({ page, baseURL }) => {
    await gotoReady(page, "/settings");
    await expect(goalCard(page).getByText("On", { exact: true })).toBeVisible();
    // The sign-in ends, only for this browser.
    await replaceSessionCookie(page, baseURL);
    await offButton(page).click();
    await expect(page.getByRole("alert").filter({ hasText: SIGNED_OUT_TEXT })).toBeVisible();
    // Nothing changed, and the card has no error of its own: the banner says it.
    await expect(goalCard(page).getByText("On", { exact: true })).toBeVisible();
    await expect(goalCard(page).getByRole("alert")).toHaveCount(0);
    await expect(goalCard(page).getByRole("status")).toBeEmpty();
    // Both buttons are disabled now; focus never drops to the page.
    await expect(offButton(page)).toBeDisabled();
    await expect(saveButton(page)).toBeDisabled();
    await expect(goalHeading(page)).toBeFocused();
  });

  test("signed out during the visit, Save goal keeps the typed value", async ({ page, baseURL }) => {
    await gotoReady(page, "/settings");
    const saved = await field(page).inputValue();
    await replaceSessionCookie(page, baseURL);
    await saveGoal(page, "9");
    await expect(page.getByRole("alert").filter({ hasText: SIGNED_OUT_TEXT })).toBeVisible();
    await expect(field(page)).toHaveValue("9");
    await expect(field(page)).toBeFocused();
    await expect(saveButton(page)).toBeDisabled();
    await expect(goalCard(page).getByRole("alert")).toHaveCount(0);
    await expect(goalCard(page).getByText("On", { exact: true })).toBeVisible();
    expect(saved).not.toBe("9");
  });

  test.describe("when saving fails", () => {
    test.use({ allowedConsoleErrors: [/Failed to load resource: net::ERR_FAILED/] });

    test("the typed value and the saved goal stay, and the card says what happened", async ({ page }) => {
      await gotoReady(page, "/settings");
      const saved = await field(page).inputValue();
      expect(saved).not.toBe("");
      const undo = await failSaves(page, "/settings");

      await saveGoal(page, "7");
      const alert = goalCard(page).getByRole("alert");
      await expect(alert).toHaveText("Couldn't save your goal. Check your connection and try again.");
      await expect(field(page)).toHaveValue("7");
      await expect(field(page)).toBeFocused();
      // Not the field's fault.
      await expect(field(page)).not.toHaveAttribute("aria-invalid", "true");
      await expect(goalCard(page).getByText("On", { exact: true })).toBeVisible();

      await offButton(page).click();
      await expect(alert).toHaveText(`Couldn't turn off your goal. It's still ${items(Number(saved))} a week. Try again.`);
      await expect(offButton(page)).toBeFocused();
      await expect(goalCard(page).getByText("On", { exact: true })).toBeVisible();
      await undo();

      await page.reload();
      await expect(field(page)).toHaveValue(saved);
    });
  });

  test("turning the goal off: the card says so, and Insights and Home go back to no goal", async ({ page }) => {
    const E = e2eInsightsExpected(seedClock().shift);
    // Home and Insights kept (hidden) with the goal on, then Settings by client navigation.
    await gotoReady(page, "/");
    await expect(page.getByRole("link", { name: new RegExp(`^This week: ${E.thisWeek} of \\d+ done`) })).toBeVisible();
    await navigateToInsights(page);
    await expect(tileValue(page)).toContainText(" of ");
    await navigateTo(page, "Settings");
    await offButton(page).click();
    await expect(goalCard(page).getByRole("status")).toHaveText("Weekly goal turned off.");
    await expect(field(page)).toHaveValue("");
    await expect(goalCard(page).getByText("Off", { exact: true })).toBeVisible();
    await expect(offButton(page)).toHaveCount(0);
    // The pressed button is gone: focus goes to the card's heading, never the page.
    await expect(goalHeading(page)).toBeFocused();

    // The kept pages go back to no goal, by client navigation.
    await navigateToInsights(page);
    await expect(setGoalLink(page)).toBeVisible();
    await expect(tileValue(page)).toHaveText(String(E.thisWeek));
    await navigateTo(page, "Home");
    await expect(homeLine(page, `This week: ${E.thisWeek} done · ${streakText(E.currentStreak)}`)).toBeVisible();

    await gotoReady(page, "/insights");
    await expect(setGoalLink(page)).toBeVisible();
    await expect(tileValue(page)).toHaveText(String(E.thisWeek));
    await expect(page.locator("[data-goal-line]")).toHaveCount(0);
    const table = await openWeeklyTable(page);
    await expect(table.getByRole("columnheader")).toHaveText(["Week of", "Done", "By kind"]);

    await gotoReady(page, "/");
    await expect(page.getByRole("link", { name: `This week: ${E.thisWeek} done · ${streakText(E.currentStreak)} Insights`, exact: true })).toBeVisible();
  });
});

test.describe("the weekly goal elsewhere in Settings and on the privacy page", () => {
  test("the page header, Your data and Claude export keys name it", async ({ page }) => {
    await gotoReady(page, "/settings");
    await expect(page.getByText("Choose your sections, weekly goal, time zone and notifications, download your data or delete your account.")).toBeVisible();
    await expect(page.getByText(/section choices, weekly goal, time zone, activity history, the devices you get notifications on, your suggestions, your job applications, your learning log and your weekly plan\. It comes as a JSON file/)).toBeVisible();
    await expect(page.getByText(/^An export key lets Claude \(the AI assistant\) read your progress \(ticks, stars, what's in progress, notes, links, section choices, weekly goal and time zone\), your job applications without their contact line, and your learning log and weekly plan while they're on\./)).toBeVisible();
  });

  test("the privacy page says it's stored, exported and downloaded", async ({ page }) => {
    await gotoReady(page, "/privacy");
    await expect(page.getByText("What you add: what you mark done and when, the items you star or mark in progress and when, your notes and links, your Weekly notes, which sections you show, your weekly goal if you set one, your time zone if you choose one, and the papers, books and learning resources you suggest.")).toBeVisible();
    await expect(page.getByText(/your ticks, stars, what's in progress, notes, links, section choices, weekly goal, time zone, job applications \(without their contact line\) and, while they're on, your learning log and weekly plan, until you revoke the key in Settings\./)).toBeVisible();
    await expect(page.getByText(/ticks, stars, what's in progress, notes, links, Weekly notes, section choices, weekly goal, time zone, activity history, the devices you get notifications on/)).toBeVisible();
  });
});
