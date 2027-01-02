// M12 (design spec 15; scope in docs/M12-DESIGN.md): the weekly plan. Made-up learners, one per
// screen size and attempt, each starting with last week's made-up entries (scripts/lib/e2e-data.mjs,
// E2E_PLAN_LAST_WEEK):
// - "plan" has the new-user sections (Plan off) and one roadmap task In progress. It answers the
//   carry-over banner with Not now, turns the section on, plans an item from the empty week, plans a
//   task and a searched item for today in "Plan something", ticks both, sees Home's card, edits and
//   removes an entry, walks the weeks and the address, and hides the section again.
// - "carry" (Plan on) moves two of last week's three unfinished entries with Choose….
// - "carryall" (Plan on) moves them all with Move them.
// - "carryplanned" (Plan on) plans last week's item this week first, so Choose… lists it disabled;
//   then ticks a task that another tab removed, on /plan and on Home's card.
// Serial within each describe, because the tests build on the same person's plan. They keep India's
// zone (the default), so "today" is the IST date.
import type { Page } from "@playwright/test";
import { trackerContent } from "../../content/tracker-data";
import { addDays, formatDayMonth, istDate, weekStartOf } from "../../lib/dates";
import { expect, test } from "./fixtures";
import { FIRST_VISIT_TEXT, expectNoSidewaysScroll, gotoReady, isPhone, pageHeading } from "./helpers";

const DESCRIPTION = "What you mean to do each week, next to your classes and what's due. Weeks run Monday to Sunday in your time zone. Admins never see this.";
const HIDDEN = "You've hidden the weekly plan from your menu.";
const WEEKDAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

const STARTED = trackerContent.phases[0].tasks[1][0]; // l1-2, In progress for "plan"
const CARRIED_ITEM = trackerContent.phases[0].tasks[2][0]; // l1-3, last week's item entry
const SEARCHED = trackerContent.phases[0].tasks[3][0]; // l1-4
const TASK = "Rewatch CMU lecture 3";

const today = () => istDate(Date.now());
const thisWeek = () => weekStartOf(today());
const todayName = () => WEEKDAYS[(new Date(`${today()}T00:00:00Z`).getUTCDay() + 6) % 7];
/** "14 to 20 Dec" (the same year as today's, or across a new year). */
function range(week: string) {
  const end = addDays(week, 6);
  const year = (d: string) => d.slice(0, 4);
  const withYear = year(week) !== year(end) || year(week) !== year(today());
  const endText = `${formatDayMonth(end)}${withYear ? ` ${year(end)}` : ""}`;
  if (year(week) !== year(end)) return `${formatDayMonth(week)} ${year(week)} to ${endText}`;
  const [d, m] = formatDayMonth(week).split(" ");
  return formatDayMonth(end).endsWith(` ${m}`) ? `${d} to ${endText}` : `${formatDayMonth(week)} to ${endText}`;
}

const weekRange = (page: Page) => page.getByRole("heading", { level: 2 }).first();
const weeksNav = (page: Page) => page.getByRole("navigation", { name: "Weeks" });
const planButton = (page: Page) => page.getByRole("button", { name: "Plan something", exact: true });
const planDialog = (page: Page) => page.getByRole("dialog", { name: "Plan something" });
const anyDay = (page: Page) => page.getByRole("region", { name: "Any day this week" });
const announced = (page: Page, text: string) => page.locator('main [role="status"][aria-live="polite"]').filter({ hasText: text });
const carryBanner = (page: Page) => page.getByRole("status").filter({ hasText: /from last week (aren't|isn't) done/ });
const todayCard = (page: Page) => page.locator("section").filter({ has: page.locator('h3[aria-current="date"]') });
/** Home's Today card, and its Planned list. */
const homeToday = (page: Page) => page.getByRole("region", { name: "Today", exact: true });
const homePlanned = (page: Page) => homeToday(page).getByRole("list", { name: "Planned" });
const sectionLinks = (page: Page) => page.locator('nav[aria-label="Sections"] a[href="/plan"]');

test.describe("the weekly plan", () => {
  test.use({ as: "plan" });
  test.describe.configure({ mode: "serial" });

  test("off for a new user: the hidden banner, Not now, and Settings turns it on", async ({ page }) => {
    await gotoReady(page, "/plan");
    await expect(page).toHaveTitle("Weekly plan · FDE Journey");
    await expect(pageHeading(page)).toHaveText("Weekly plan");
    await expect(page.getByText(DESCRIPTION)).toBeVisible();
    await expect(page.getByRole("status").filter({ hasText: HIDDEN })).toBeVisible();
    await expect(sectionLinks(page)).toHaveCount(0);
    await expect(page.locator('nav[aria-label="Sections"] [aria-current="page"]')).toHaveCount(0);

    // The week bar: this week, "This week" goes nowhere.
    await expect(page.getByText("This week", { exact: true }).first()).toBeVisible();
    await expect(weekRange(page)).toHaveText(range(thisWeek()));
    await expect(weeksNav(page).getByRole("link", { name: "This week" })).toHaveAttribute("aria-disabled", "true");

    // Last week's three unfinished entries (the ticked one never counts): Not now.
    const banner = carryBanner(page);
    await expect(banner).toHaveText(/^3 entries from last week aren't done\. Move them to this week\?/);
    await banner.getByRole("button", { name: "Not now" }).click();
    await expect(banner).toHaveCount(0);
    await expect(announced(page, "OK. Last week's entries stay in last week.")).toHaveCount(1);
    await expect(planButton(page)).toBeFocused();

    // An empty week: the In progress item is a one-tap suggestion.
    await expect(page.getByText("Nothing planned yet.")).toBeVisible();
    await expect(page.getByText(`Roadmap · Phase 1 · In progress`)).toBeVisible();

    await page.getByRole("status").filter({ hasText: HIDDEN }).getByRole("link", { name: "Turn it back on in Settings" }).click();
    await expect(page).toHaveURL("/settings");
    const plan = page.getByRole("switch", { name: "Weekly plan" });
    await expect(plan).not.toBeChecked();
    await expect(plan).toHaveAccessibleDescription("What you mean to do each week, next to your classes and what's due.");
    const rowNames = await page
      .locator("section", { has: page.getByRole("heading", { name: "Sections" }) })
      .locator("li .type-body-strong")
      .allTextContents();
    expect(rowNames.slice(-2)).toEqual(["Learning log", "Weekly plan"]);
    await plan.click();
    await expect(plan).toBeChecked();
    await expect(sectionLinks(page)).not.toHaveCount(0);

    await gotoReady(page, "/plan");
    await expect(page.getByText(HIDDEN)).toHaveCount(0);
    // Answered for this week: the banner stays away.
    await expect(carryBanner(page)).toHaveCount(0);
    if (isPhone(test.info())) {
      // Never a bar cell: the More sheet's first row, before Insights, and focused on opening.
      const more = page.getByRole("button", { name: /^More/ });
      await more.click();
      const rows = page
        .locator(`[id="${await more.getAttribute("aria-controls")}"] ul`)
        .first()
        .getByRole("link");
      await expect(rows.nth(0)).toHaveAccessibleName("Plan");
      await expect(rows.nth(0)).toBeFocused();
      await expect(rows.nth(0)).toHaveAttribute("aria-current", "page");
      await expect(rows.nth(1)).toHaveAccessibleName("Insights");
      await page.keyboard.press("Escape");
    } else {
      const names = await page.getByRole("navigation", { name: "Sections" }).getByRole("link").allTextContents();
      expect(names.slice(0, 3)).toEqual(["Home", "Plan", "Insights"]);
      await expect(page.getByRole("navigation", { name: "Sections" }).getByRole("link", { name: "Plan", exact: true })).toHaveAttribute("aria-current", "page");
    }

    // Home: an item In progress means this isn't a first visit (M40), so no banner for one, and
    // "Plan your week" shows (that it waits for the banner: tests/unit/home-page.test.ts).
    await gotoReady(page, "/");
    await expect(page.getByRole("link", { name: "Plan your week" })).toBeVisible();
    await expect(page.getByText(FIRST_VISIT_TEXT)).toHaveCount(0);
    await expect(homePlanned(page)).toHaveCount(0);
    await expectNoSidewaysScroll(page);
  });

  test("plan from the empty week, then a task and a searched item for today; tick both; Home's card", async ({ page }) => {
    await gotoReady(page, "/plan");
    // The empty week's suggestion goes to Any day.
    await page.getByRole("button", { name: `Add: ${STARTED}` }).click();
    await expect(announced(page, `Added: ${STARTED}, any day. Use Plan something to add more.`)).toHaveCount(1);
    await expect(anyDay(page).getByRole("heading", { name: "Any day this week" })).toBeFocused();
    await expect(anyDay(page).getByRole("link", { name: STARTED })).toBeVisible();
    await expect(page.getByText("Nothing planned yet.")).toHaveCount(0);
    await expect(page.getByText("0 of 1 planned done")).toBeVisible();

    await planButton(page).click();
    const dialog = planDialog(page);
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole("searchbox", { name: "Search items" })).toBeFocused();
    await expect(dialog.getByText(`For ${range(thisWeek())}. 1 of 15 planned.`)).toBeVisible();
    // In progress: the one just planned, with its reason in place of Add.
    await expect(dialog.getByRole("heading", { name: "In progress" })).toBeVisible();
    await expect(dialog.getByText("Already planned this week")).toBeVisible();
    await dialog.getByRole("combobox", { name: "Day" }).selectOption({ label: `${todayName()} ${formatDayMonth(today())}` });

    // Search, then add.
    await dialog.getByRole("searchbox", { name: "Search items" }).fill("vectr zzq");
    await expect(dialog.getByText("No items match “vectr zzq”.")).toBeVisible();
    await dialog.getByRole("searchbox", { name: "Search items" }).fill(SEARCHED.split(",")[0]);
    await dialog.getByRole("button", { name: `Add: ${SEARCHED}` }).click();
    await expect(dialog.getByText("Added", { exact: true })).toBeVisible();
    await expect(dialog.getByRole("status").filter({ hasText: `Added: ${SEARCHED}, ${todayName()}.` })).toHaveCount(1);
    await expect(dialog.getByText(`For ${range(thisWeek())}. 2 of 15 planned.`)).toBeVisible();

    // The tabs: arrow keys move and select; the Day stays as chosen.
    const pickTab = dialog.getByRole("tab", { name: "Pick an item" });
    await expect(pickTab).toHaveAttribute("aria-selected", "true");
    await pickTab.focus();
    await page.keyboard.press("ArrowRight");
    const taskTab = dialog.getByRole("tab", { name: "Write a task" });
    await expect(taskTab).toBeFocused();
    await expect(taskTab).toHaveAttribute("aria-selected", "true");
    const task = dialog.getByRole("textbox", { name: "Task" });
    await dialog.getByRole("button", { name: "Add task" }).click();
    await expect(dialog.getByText("Write the task first.")).toBeVisible();
    await expect(task).toBeFocused();
    await task.fill(TASK);
    await page.keyboard.press("Enter");
    await expect(dialog.getByText(`Added: ${TASK}, ${todayName()}.`)).toBeVisible();
    await expect(task).toHaveValue("");
    await expect(task).toBeFocused();
    await dialog.getByRole("button", { name: "Done" }).click();
    await expect(dialog).toBeHidden();
    await expect(planButton(page)).toBeFocused();

    // Today's day holds both, open at every width; tick both.
    const day = todayCard(page);
    await expect(day.getByRole("heading", { level: 3 })).toHaveAttribute("aria-current", "date");
    await expect(day.getByText("Today", { exact: true })).toBeVisible();
    await expect(day.getByText(/^0 of 2 done/)).toBeVisible();
    await day.getByRole("checkbox", { name: `Mark done: ${TASK}` }).check();
    await expect(day.getByRole("checkbox", { name: `Mark done: ${TASK}` })).toBeChecked();
    await day.getByRole("checkbox", { name: `Mark done: ${SEARCHED}` }).click();
    // A roadmap task with core resources left asks first (the soft lock), as on its own page. l1-4
    // has core learning resources, and the seed ticks none of them for this made-up learner.
    expect(trackerContent.resources["l1-4"].items.some((r) => r.core)).toBe(true);
    const lock = page.getByRole("dialog", { name: `Mark “${SEARCHED}” done?` });
    await expect(lock).toBeVisible();
    await lock.getByRole("button", { name: "Mark done anyway" }).click();
    await expect(lock).toBeHidden();
    await expect(day.getByRole("checkbox", { name: `Mark done: ${SEARCHED}` })).toBeChecked();
    await expect(page.getByText("2 of 3 planned done")).toBeVisible();
    await expect(day.getByText(/^2 of 2 done/)).toBeVisible();

    // One tick everywhere: the roadmap shows the item done.
    await gotoReady(page, "/roadmap");
    await expect(page.getByRole("checkbox", { name: `Mark done: ${SEARCHED}` })).toBeChecked();

    // Home's card: today's two, done; the counts; the link.
    await gotoReady(page, "/");
    const card = homeToday(page);
    await expect(homePlanned(page)).toBeVisible();
    await expect(card.getByText(new RegExp(`^${todayName().slice(0, 3)} \\d`))).toBeVisible();
    // In the plan's own order, not open ones first.
    await expect(homePlanned(page).getByRole("checkbox")).toHaveCount(2);
    await expect(homePlanned(page).getByRole("checkbox").nth(0)).toHaveAccessibleName(`Mark done: ${SEARCHED}`);
    await expect(card.getByRole("checkbox", { name: `Mark done: ${TASK}` })).toBeChecked();
    await expect(card.getByRole("link", { name: "Weekly plan, 2 of 3 done this week" })).toBeVisible();
    // Unticking from Home saves as on /plan.
    await card.getByRole("checkbox", { name: `Mark done: ${TASK}` }).uncheck();
    await expect(card.getByRole("link", { name: "Weekly plan, 1 of 3 done this week" })).toBeVisible();
    await expectNoSidewaysScroll(page);
  });

  test("edit an entry's day and note, then remove one", async ({ page }) => {
    await gotoReady(page, "/plan");
    await page.getByRole("button", { name: `Edit: ${TASK}` }).click();
    const dialog = page.getByRole("dialog", { name: /^Edit entry/ });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole("textbox", { name: "Task" })).toBeFocused();
    await dialog.getByRole("combobox", { name: "Day" }).selectOption("");
    await dialog.getByRole("textbox", { name: "Note (optional)" }).fill("Made-up note: the attention part.");
    await expect(dialog.getByText("33 of 300 characters")).toBeVisible();
    await dialog.getByRole("button", { name: "Save changes" }).click();
    await expect(dialog).toBeHidden();
    await expect(announced(page, `Saved. ${TASK} is now on any day.`)).toHaveCount(1);
    await expect(anyDay(page).getByText("Made-up note: the attention part.")).toBeVisible();
    await expect(anyDay(page).getByRole("button", { name: `Edit: ${TASK}` })).toBeFocused();

    // Cancel and Escape go back to Edit.
    await page.keyboard.press("Enter");
    await expect(dialog).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(anyDay(page).getByRole("button", { name: `Edit: ${TASK}` })).toBeFocused();

    // Remove: two deliberate taps; focus to the next row's tick box.
    await anyDay(page)
      .getByRole("button", { name: `Edit: ${TASK}` })
      .click();
    await expect(dialog.getByText("Removing a task deletes it and its note.")).toBeVisible();
    await dialog.getByRole("button", { name: "Remove from plan" }).click();
    await expect(dialog).toBeHidden();
    await expect(announced(page, `Removed ${TASK} from this week.`)).toHaveCount(1);
    await expect(page.getByRole("button", { name: `Edit: ${TASK}` })).toHaveCount(0);
    await expect(page.locator(":focus")).toHaveCount(1);
    expect(await page.evaluate(() => document.activeElement?.tagName)).not.toBe("BODY");
    await expect(page.getByText("1 of 2 planned done")).toBeVisible();
  });

  test("week navigation and the address", async ({ page }) => {
    await gotoReady(page, "/plan");
    const nav = weeksNav(page);
    const next = nav.getByRole("link", { name: "Next week" });
    await next.click();
    await expect(page).toHaveURL(`/plan?week=${addDays(thisWeek(), 7)}`);
    await expect(page.getByText("Next week", { exact: true })).toBeVisible();
    await expect(weekRange(page)).toHaveText(range(addDays(thisWeek(), 7)));
    await expect(announced(page, `Showing ${range(addDays(thisWeek(), 7))}. Nothing planned yet.`)).toHaveCount(1);
    await expect(next).toBeFocused();
    await expect(nav.getByRole("link", { name: "This week" })).not.toHaveAttribute("aria-disabled", "true");
    for (let n = 2; n <= 4; n++) {
      await next.click();
      await expect(page).toHaveURL(`/plan?week=${addDays(thisWeek(), 7 * n)}`);
    }
    // The 4th week ahead: Next stays, but goes nowhere, and says why.
    await expect(page.getByText("In 4 weeks", { exact: true })).toBeVisible();
    await expect(next).toHaveAttribute("aria-disabled", "true");
    await expect(next).toHaveAccessibleDescription("You can plan up to 4 weeks ahead.");
    // aria-disabled: Playwright won't click it, so press it as a keyboard user would.
    await next.focus();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(`/plan?week=${addDays(thisWeek(), 28)}`);
    await expect(next).toBeFocused();
    await expect(planButton(page)).toBeVisible();

    await nav.getByRole("link", { name: "This week" }).click();
    await expect(page).toHaveURL("/plan");
    await nav.getByRole("link", { name: "Previous week" }).click();
    await expect(page).toHaveURL(`/plan?week=${addDays(thisWeek(), -7)}`);
    await expect(page.getByText("Last week", { exact: true })).toBeVisible();
    // A past week: ticks only. Last week's entries are there (Not now moved nothing).
    await expect(page.getByText("This week has passed. You can still tick its entries, but not plan or edit them.")).toBeVisible();
    await expect(planButton(page)).toHaveCount(0);
    await expect(page.getByRole("button", { name: /^Edit: / })).toHaveCount(0);
    await expect(page.getByRole("heading", { name: "Any day that week" })).toBeVisible();
    await expect(page.getByRole("checkbox", { name: "Mark done: Read the reranking notes" })).toBeVisible();

    // Back returns to the week before.
    await page.goBack();
    await expect(page).toHaveURL("/plan");

    // Addresses the page corrects, without a new history entry: a Wednesday, too far ahead, not a date.
    await gotoReady(page, `/plan?week=${addDays(thisWeek(), 9)}`);
    await expect(page).toHaveURL(`/plan?week=${addDays(thisWeek(), 7)}`);
    await gotoReady(page, "/plan?week=2099-01-07");
    await expect(page).toHaveURL(`/plan?week=${addDays(thisWeek(), 28)}`);
    await gotoReady(page, "/plan?week=soon");
    await expect(page).toHaveURL("/plan");
  });

  test("no sideways scrolling at 320 px: the page, a Dialog and Home", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 720 });
    await gotoReady(page, "/plan");
    await expect(weekRange(page)).toBeVisible();
    await expectNoSidewaysScroll(page);
    await planButton(page).click();
    await expect(planDialog(page)).toBeVisible();
    await expectNoSidewaysScroll(page);
    await page.keyboard.press("Escape");
    await expect(planButton(page)).toBeFocused();
    await gotoReady(page, "/");
    // The day's entry (SEARCHED) is in the Planned group.
    await expect(homePlanned(page)).toBeVisible();
    await expect(homeToday(page).getByRole("link", { name: "Weekly plan, 1 of 2 done this week" })).toBeVisible();
    await expectNoSidewaysScroll(page);
  });

  test("hidden again: the banner, no menu link and no Home card; the plan stays", async ({ page }) => {
    await gotoReady(page, "/settings");
    const plan = page.getByRole("switch", { name: "Weekly plan" });
    await plan.click();
    await expect(plan).not.toBeChecked();
    await gotoReady(page, "/plan");
    await expect(page.getByRole("status").filter({ hasText: HIDDEN })).toBeVisible();
    await expect(sectionLinks(page)).toHaveCount(0);
    await expect(page.getByText("1 of 2 planned done")).toBeVisible();
    await gotoReady(page, "/");
    await expect(homePlanned(page)).toHaveCount(0);
    await expect(page.getByText("Nothing planned for today.")).toHaveCount(0);
    await expect(page.getByRole("link", { name: "Plan your week" })).toHaveCount(0);
  });

  test("on again with nothing left this week: Home offers Plan your week", async ({ page }) => {
    await gotoReady(page, "/settings");
    await page.getByRole("switch", { name: "Weekly plan" }).click();
    await expect(page.getByRole("switch", { name: "Weekly plan" })).toBeChecked();
    await gotoReady(page, "/plan");
    for (const title of [STARTED, SEARCHED]) {
      await page.getByRole("button", { name: `Edit: ${title}` }).click();
      await page.getByRole("dialog", { name: /^Edit entry/ }).getByRole("button", { name: "Remove from plan" }).click();
      await expect(announced(page, `Removed ${title} from this week.`)).toHaveCount(1);
    }
    // An item is ticked, so the first-visit banner has gone and the line shows.
    await gotoReady(page, "/");
    await expect(page.getByText(FIRST_VISIT_TEXT)).toHaveCount(0);
    await expect(homePlanned(page)).toHaveCount(0);
    await expect(homeToday(page).getByText("Nothing planned for today.")).toHaveCount(0);
    await homeToday(page).getByRole("link", { name: "Plan your week" }).click();
    await expect(page).toHaveURL("/plan");
  });
});

test.describe("carry-over: Choose…", () => {
  test.use({ as: "carry" });

  test("choose two of last week's three; last week says where they went", async ({ page }) => {
    await gotoReady(page, "/plan");
    const banner = carryBanner(page);
    await expect(banner).toHaveText(/^3 entries from last week aren't done\. Move them to this week\?/);
    const choose = banner.getByRole("button", { name: "Choose which to move" });
    await choose.click();
    const dialog = page.getByRole("dialog", { name: "Move entries from last week" });
    await expect(dialog).toBeVisible();
    const boxes = dialog.getByRole("checkbox");
    await expect(boxes).toHaveCount(3);
    await expect(boxes.first()).toBeFocused();
    await expect(dialog.getByRole("button", { name: "Move 3 entries" })).toBeVisible();
    await dialog.getByRole("button", { name: "Cancel" }).click();
    await expect(dialog).toBeHidden();
    await expect(choose).toBeFocused();

    await choose.click();
    await dialog.getByRole("checkbox", { name: "Read the reranking notes" }).uncheck();
    await dialog.getByRole("button", { name: "Move 2 entries" }).click();
    await expect(dialog).toBeHidden();
    await expect(page.getByRole("status").filter({ hasText: "Moved 2 entries to this week." })).toBeVisible();
    await expect(anyDay(page).getByRole("heading", { name: "Any day this week" })).toBeFocused();
    await expect(anyDay(page).getByRole("link", { name: CARRIED_ITEM })).toBeVisible();
    await expect(anyDay(page).getByText(TASK)).toBeVisible();
    await expect(anyDay(page).getByText("Made-up note: the overlap part first.")).toBeVisible();
    await expect(carryBanner(page)).toHaveCount(0);

    // Answered: it doesn't come back this week, though one entry was left behind.
    await gotoReady(page, "/plan");
    await expect(carryBanner(page)).toHaveCount(0);

    await weeksNav(page).getByRole("link", { name: "Previous week" }).click();
    await expect(page.getByText("Last week", { exact: true })).toBeVisible();
    // A day with nothing in it is a plain heading at every width: no button that opens nothing.
    // Last week holds entries on Monday, Tuesday and Thursday only.
    const wednesday = page.getByRole("heading", { level: 3, name: /^Wednesday / });
    await expect(wednesday).toBeVisible();
    await expect(wednesday.locator("button")).toHaveCount(0);
    // Below md every day of another week starts closed: open them all.
    if (isPhone(test.info())) {
      const closed = page.locator("main h3 button[aria-expanded=false]");
      await expect(closed).toHaveCount(3);
      while ((await closed.count()) > 0) await closed.first().click();
    }
    const moved = page.getByRole("link", { name: `Moved to the week of ${formatDayMonth(thisWeek())}` });
    await expect(moved).toHaveCount(2);
    await expect(page.getByText("1 of 2 planned done · 2 moved")).toBeVisible();
    await expect(page.getByRole("checkbox", { name: "Mark done: Read the reranking notes" })).not.toBeChecked();
    const monday = page
      .locator("section")
      .filter({ has: page.getByRole("heading", { name: new RegExp(`^Monday ${formatDayMonth(addDays(thisWeek(), -7))}`) }) });
    await expect(monday.getByRole("checkbox", { name: "Mark done: Sketch the chunking demo" })).toBeChecked();
    await moved.first().click();
    await expect(page).toHaveURL("/plan");
    await expectNoSidewaysScroll(page);
  });
});

test.describe("carry-over: Move them", () => {
  test.use({ as: "carryall" });

  test("move every unfinished entry at once", async ({ page }) => {
    await gotoReady(page, "/plan");
    await carryBanner(page).getByRole("button", { name: "Move them" }).click();
    await expect(page.getByRole("status").filter({ hasText: "Moved 3 entries to this week." })).toBeVisible();
    await expect(anyDay(page).getByRole("heading", { name: "Any day this week" })).toBeFocused();
    await expect(anyDay(page).getByText("0 of 3 done")).toBeVisible();
    await expect(carryBanner(page)).toHaveCount(0);
    // Moved entries can be ticked in their new week.
    await anyDay(page).getByRole("checkbox", { name: "Mark done: Read the reranking notes" }).check();
    await expect(anyDay(page).getByText("1 of 3 done")).toBeVisible();
  });
});

test.describe("carry-over: an entry planned meanwhile, and a task removed in another tab", () => {
  test.use({ as: "carryplanned" });

  test("Choose… lists last week's item planned this week, disabled; a tick on a task removed elsewhere says so and the row goes", async ({ page, context }) => {
    const TODAY_TASK = "Made-up task for today";
    const RERANKING = "Read the reranking notes";
    await gotoReady(page, "/plan");
    await expect(carryBanner(page)).toHaveText(/^3 entries from last week aren't done\. Move them to this week\?/);

    // Last week's item is planned this week (Any day) before choosing; a task goes on today.
    await planButton(page).click();
    const plan = planDialog(page);
    await plan.getByRole("searchbox", { name: "Search items" }).fill(CARRIED_ITEM.split(",")[0]);
    await plan.getByRole("button", { name: `Add: ${CARRIED_ITEM}` }).click();
    await expect(plan.getByRole("status").filter({ hasText: `Added: ${CARRIED_ITEM}, any day.` })).toHaveCount(1);
    await plan.getByRole("combobox", { name: "Day" }).selectOption({ label: `${todayName()} ${formatDayMonth(today())}` });
    await plan.getByRole("tab", { name: "Write a task" }).click();
    await plan.getByRole("textbox", { name: "Task" }).fill(TODAY_TASK);
    await page.keyboard.press("Enter");
    await expect(plan.getByText(`Added: ${TODAY_TASK}, ${todayName()}.`)).toBeVisible();
    await plan.getByRole("button", { name: "Done" }).click();
    await expect(plan).toBeHidden();
    // The item can't move now, so the banner counts two.
    const banner = carryBanner(page);
    await expect(banner).toHaveText(/^2 entries from last week aren't done\. Move them to this week\?/);

    await banner.getByRole("button", { name: "Choose which to move" }).click();
    const dialog = page.getByRole("dialog", { name: "Move entries from last week" });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole("checkbox")).toHaveCount(3);
    const planned = dialog.getByRole("checkbox", { name: CARRIED_ITEM });
    await expect(planned).toBeDisabled();
    await expect(planned).not.toBeChecked();
    await expect(planned).toHaveAccessibleDescription(/^Already planned this week/);
    // Focus on the first entry that can move; only those count.
    await expect(dialog.getByRole("checkbox", { name: TASK })).toBeFocused();
    await expect(dialog.getByRole("checkbox", { name: RERANKING })).toBeChecked();
    await expect(dialog.getByRole("button", { name: "Move 2 entries" })).toBeVisible();
    await expectNoSidewaysScroll(page);
    await dialog.getByRole("button", { name: "Move 2 entries" }).click();
    await expect(dialog).toBeHidden();
    await expect(page.getByRole("status").filter({ hasText: "Moved 2 entries to this week." })).toBeVisible();
    await expect(anyDay(page).getByRole("heading", { name: "Any day this week" })).toBeFocused();
    await expect(anyDay(page).getByRole("link", { name: CARRIED_ITEM })).toHaveCount(1);
    await expect(anyDay(page).getByText("0 of 3 done", { exact: true })).toBeVisible();

    // Another tab removes a task; this one still shows it. Its tick says so, with no Try again, and
    // the row goes; focus moves to the next row's tick box, never the page.
    const other = await context.newPage();
    await gotoReady(other, "/plan");
    await anyDay(other).getByRole("button", { name: `Edit: ${RERANKING}` }).click();
    await other.getByRole("dialog", { name: /^Edit entry/ }).getByRole("button", { name: "Remove from plan" }).click();
    await expect(announced(other, `Removed ${RERANKING} from this week.`)).toHaveCount(1);
    await other.close();
    const stale = anyDay(page).getByRole("checkbox", { name: `Mark done: ${RERANKING}` });
    await stale.click();
    await expect(page.getByRole("status").filter({ hasText: "That entry was already removed in another tab or on another device." })).toBeVisible();
    await expect(stale).toHaveCount(0);
    await expect(page.getByText("Couldn't save this tick.")).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Try again" })).toHaveCount(0);
    await expect(anyDay(page).locator("input[type=checkbox]:focus")).toHaveCount(1);
    await expect(anyDay(page).getByText("0 of 2 done", { exact: true })).toBeVisible();

    // The same on Home's Today card: the message in the card, focus to "Today", also with the last entry
    // of the day, when the Planned group goes with it.
    await gotoReady(page, "/");
    const card = homeToday(page);
    const homeTick = card.getByRole("checkbox", { name: `Mark done: ${TODAY_TASK}` });
    await expect(homeTick).toBeVisible();
    const another = await context.newPage();
    await gotoReady(another, "/plan");
    await another.getByRole("button", { name: `Edit: ${TODAY_TASK}` }).click();
    await another.getByRole("dialog", { name: /^Edit entry/ }).getByRole("button", { name: "Remove from plan" }).click();
    await expect(announced(another, `Removed ${TODAY_TASK} from this week.`)).toHaveCount(1);
    await another.close();
    await homeTick.click();
    await expect(card.getByRole("status").filter({ hasText: "That entry was already removed in another tab or on another device." })).toBeVisible();
    await expect(homeTick).toHaveCount(0);
    await expect(card.getByText("Nothing planned for today.")).toBeVisible();
    await expect(card.getByText("Couldn't save this tick.")).toHaveCount(0);
    await expect(homePlanned(page)).toHaveCount(0);
    await expect(card.getByRole("heading", { level: 2, name: "Today" })).toBeFocused();
    await expectNoSidewaysScroll(page);
  });
});
