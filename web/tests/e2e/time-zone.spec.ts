// The person's time zone (M5c, design spec 10.11): the Settings card (the list, the device line,
// saving, a refused zone, a failed save, focus) and the dates that follow the saved zone: Home's
// readiness countdown, the sidebar's days left, and the Insights description and "This week".
// Each screen size and attempt has its own made-up "zone" user with no history
// (scripts/lib/e2e-data.mjs); serial, because the tests change that user's zone in turn. The browser
// is set to London, so the card offers "this device's" zone.
import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import { expectNoSidewaysScroll, failSaves, gotoReady, isPhone } from "./helpers";

const card = (page: Page) => page.getByRole("region", { name: "Time zone" });
const select = (page: Page) => card(page).getByRole("combobox", { name: "Time zone" });
const saveButton = (page: Page) => card(page).getByRole("button", { name: "Save time zone" });
const deviceButton = (page: Page) => card(page).getByRole("button", { name: "Use this device's time zone" });
const status = (page: Page) => card(page).getByRole("status");

const READINESS_REVIEW = "2027-02-15";
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** Today's date in a zone, "YYYY-MM-DD", worked out here with the runtime's own zone data. */
const todayIn = (zone: string) => new Intl.DateTimeFormat("en-CA", { timeZone: zone, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
const dayMs = (iso: string) => Date.parse(`${iso}T00:00:00Z`);
const isoOf = (ms: number) => new Date(ms).toISOString().slice(0, 10);
const daysLeftIn = (zone: string) => Math.round((dayMs(READINESS_REVIEW) - dayMs(todayIn(zone))) / 86_400_000);
const weekday = (iso: string) => `${WEEKDAYS[new Date(dayMs(iso)).getUTCDay()]} ${new Date(dayMs(iso)).getUTCDate()} ${MONTHS[new Date(dayMs(iso)).getUTCMonth()]}`;
/** The Insights "This week" fact for a zone: "Mon 30 Nov – Sun 6 Dec". */
function weekIn(zone: string): string {
  const today = dayMs(todayIn(zone));
  const monday = today - ((new Date(today).getUTCDay() + 6) % 7) * 86_400_000;
  return `${weekday(isoOf(monday))} – ${weekday(isoOf(monday + 6 * 86_400_000))}`;
}

/**
 * A zone whose date differs from India's right now, so the days left change when it's saved: 14 hours
 * ahead of UTC (8.5 hours ahead of India) from 15:30 India time, 11 hours behind before then.
 */
function farZone(): { id: string; place: string } {
  return todayIn("Pacific/Kiritimati") !== todayIn("Asia/Kolkata") ? { id: "Pacific/Kiritimati", place: "Kiritimati" } : { id: "Pacific/Pago_Pago", place: "Pago Pago" };
}

test.describe("the time zone", () => {
  test.use({ as: "zone", timezoneId: "Europe/London" });
  test.describe.configure({ mode: "serial" });

  test("the card offers the list and this device's zone, and saves a zone that every date then follows", async ({ page }) => {
    await gotoReady(page, "/");
    await expect(page.getByText(`15 Feb 2027 · ${daysLeftIn("Asia/Kolkata")} days left`)).toBeVisible();

    await gotoReady(page, "/settings");
    // Fourth, after Weekly goal, before Notifications on this device (a new user: Scaler's unlock card shows too).
    const titles = await page.locator("main h2").filter({ visible: true }).allTextContents();
    expect(titles.slice(0, 5)).toEqual(["Sections", "Unlock Scaler course", "Weekly goal", "Time zone", "Notifications on this device"]);
    await expect(page.getByText("Choose your sections, weekly goal, time zone and notifications, download your data or delete your account.")).toBeVisible();

    // Never set: India.
    await expect(select(page)).toHaveValue("Asia/Kolkata");
    await expect(select(page).locator("option:checked")).toHaveText("India (UTC+05:30)");
    await expect(select(page).locator("option").first()).toHaveText("UTC");
    await expect(select(page).locator('option[value="Asia/Calcutta"]')).toHaveCount(0);
    await expect(select(page).locator("optgroup").first()).toHaveAttribute("label", "Africa");
    await expect(status(page)).toBeEmpty();
    expect((await select(page).boundingBox())!.height).toBeGreaterThanOrEqual(44);
    await expectNoSidewaysScroll(page);

    // The device line, after the page has loaded: London isn't the saved zone.
    await expect(card(page).getByText("This device is set to London (Europe/London).")).toBeVisible();
    await expect(deviceButton(page)).toHaveAccessibleDescription("This device is set to London (Europe/London).");
    await deviceButton(page).click();
    await expect(select(page)).toHaveValue("Europe/London");
    await expect(status(page)).toHaveText("London (Europe/London) is selected but not saved yet.");
    await expect(saveButton(page)).toBeFocused();
    await expect(deviceButton(page)).toHaveCount(0);
    // Selecting only: nothing is saved.
    await page.reload();
    await page.waitForLoadState("networkidle");
    await expect(select(page)).toHaveValue("Asia/Kolkata");

    // Pick a zone (the status line clears) and save it.
    const far = farZone();
    await deviceButton(page).click();
    await select(page).selectOption(far.id);
    await expect(status(page)).toBeEmpty();
    await saveButton(page).click();
    await expect(status(page)).toHaveText(`Saved. Your time zone is ${far.place} (${far.id}).`);
    await expect(saveButton(page)).toBeFocused();
    // The sidebar's days left follow at once, without a reload (one more or one fewer than India's).
    const left = daysLeftIn(far.id);
    expect(left).not.toBe(daysLeftIn("Asia/Kolkata"));
    if (!isPhone(test.info())) await expect(page.getByText(`Readiness review · ${left} days left`)).toBeVisible();
    // London is offered again: it's neither the saved nor the selected zone.
    await expect(deviceButton(page)).toBeVisible();
    await page.reload();
    await page.waitForLoadState("networkidle");
    await expect(select(page)).toHaveValue(far.id);

    // Home and the sidebar count the days left in the saved zone.
    await gotoReady(page, "/");
    await expect(page.getByText(`15 Feb 2027 · ${left} days left`)).toBeVisible();
    if (!isPhone(test.info())) await expect(page.getByText(`Readiness review · ${left} days left`)).toBeVisible();

    // Insights names the zone and counts this week in it.
    await gotoReady(page, "/insights");
    await expect(page.getByText(`How your learning is going, week by week. Weeks run Monday to Sunday in your time zone, ${far.place} (${far.id}).`)).toBeVisible();
    const thisWeek = page.getByRole("main").getByRole("term").filter({ hasText: "This week" }).filter({ visible: true });
    await expect(thisWeek.locator("xpath=following-sibling::dd")).toHaveText(weekIn(far.id));
  });

  test("the card never makes Settings scroll sideways, from 320 to 1280 px", async ({ page }) => {
    for (const width of [320, 390, 768, 1280]) {
      await page.setViewportSize({ width, height: 900 });
      await gotoReady(page, "/settings");
      await expect(select(page)).toBeVisible();
      await expectNoSidewaysScroll(page);
      // The select fits inside the card.
      const [box, cardBox] = [await select(page).boundingBox(), await card(page).boundingBox()];
      expect(box!.x + box!.width).toBeLessThanOrEqual(cardBox!.x + cardBox!.width);
    }
  });

  test.describe("when saving fails", () => {
    // The failed save is a request the browser reports as failed.
    test.use({ allowedConsoleErrors: [/Failed to load resource: net::ERR_FAILED/] });

    test("a refused zone marks the field; a failed save keeps the pick and names the saved zone", async ({ page }) => {
      await gotoReady(page, "/settings");
      const saved = await select(page).inputValue();

      // A zone the server doesn't offer (as if the list changed after the page was made).
      await select(page).evaluate((el) => (el as HTMLSelectElement).add(new Option("Nowhere (UTC+00:00)", "Mars/Olympus_Mons")));
      await select(page).selectOption("Mars/Olympus_Mons");
      await saveButton(page).click();
      const alert = card(page).getByRole("alert");
      await expect(alert).toHaveText("That time zone can't be saved. Reload the page to get the current list, then choose again.");
      await expect(select(page)).toHaveAttribute("aria-invalid", "true");
      await expect(select(page)).toBeFocused();

      // Choosing again clears the error.
      await select(page).selectOption("Europe/Berlin");
      await expect(alert).toHaveCount(0);
      await expect(select(page)).not.toHaveAttribute("aria-invalid", "true");

      // The connection fails: the pick stays, the message names the zone still saved.
      const undo = await failSaves(page, "/settings");
      await saveButton(page).click();
      const place = saved === "Pacific/Kiritimati" ? "Kiritimati" : "Pago Pago";
      await expect(alert).toHaveText(`Couldn't save your time zone. It's still ${place} (${saved}). Check your connection and try again.`);
      await expect(select(page)).toHaveValue("Europe/Berlin");
      await expect(select(page)).not.toHaveAttribute("aria-invalid", "true");
      await expect(saveButton(page)).toBeFocused();
      await undo();

      // Enter on the button tries again.
      await page.keyboard.press("Enter");
      await expect(status(page)).toHaveText("Saved. Your time zone is Berlin (Europe/Berlin).");
      await expect(alert).toHaveCount(0);
    });
  });
});
