// Stars and In progress (M9, design spec 12): the two toggles on item rows, the "In progress" and
// "Starred" filters with their empty states, Home's Starred card, Insights' In progress card, the
// certification chip, and links from Home and Insights landing on the row (a Scaler class in a
// closed module included).
//
// The saving tests run as the made-up "stars" user (scripts/lib/e2e-data.mjs), one per screen size
// and attempt, in order: Home's card and Insights' card show everything that user marked, so the
// desktop and phone runs must never share one. The @fresh test and the Scaler test read the owner's
// pages without saving.
import type { Locator, Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import { SAVE_FAILED_TEXT, expectNoSidewaysScroll, failSaves, gotoReady } from "./helpers";

const star = (scope: Locator, title: string) => scope.getByRole("button", { name: `Star: ${title}`, exact: true });
const inProgress = (scope: Locator, title: string) => scope.getByRole("button", { name: `In progress: ${title}`, exact: true });
const statusFilter = (page: Page) => page.getByRole("combobox", { name: "Show" });
const region = (page: Page, name: string) => page.getByRole("region", { name, exact: true });
const cardNamed = (page: Page, name: string) => page.locator("section", { has: page.getByRole("heading", { level: 2, name, exact: true }) });
/** A card head's status chip (the rows' In progress toggles say "In progress" too). */
const headChip = (card: Locator) => card.locator(":scope > div:first-child span.rounded-full");

const STARRED_EMPTY = "Nothing starred yet. Use the star on any item.";
const IN_PROGRESS_EMPTY = "Nothing in progress on this page. Use In progress on an item you've started.";
const INSIGHTS_EMPTY = "Nothing in progress. Use In progress on an item you've started, and it shows here with how long it's been going.";

/** Waits for the save to finish and the page to refresh, as after a tick. */
async function settled(page: Page) {
  await page.waitForLoadState("networkidle");
}

/**
 * The star is last in the row's action cell, at the right end of its line (12.3): its right edge is
 * the row's right padding (16 px) in from the row's right edge, at phone and desktop width.
 */
async function expectStarAtRightEdge(row: Locator, button: Locator) {
  const r = (await row.boundingBox())!;
  const s = (await button.boundingBox())!;
  expect(Math.abs(r.x + r.width - 16 - (s.x + s.width))).toBeLessThanOrEqual(1);
  expect(s.width).toBe(32);
  expect(s.height).toBe(32);
}

test.describe("before anything is starred or started", () => {
  test("rows show both toggles off, the filter offers both, and the empty states say so", { tag: "@fresh" }, async ({ page }) => {
    await gotoReady(page, "/career");
    const row = page.locator("#item-k1");
    const title = "Start job applications";
    await expect(star(row, title)).toHaveAttribute("aria-pressed", "false");
    await expect(inProgress(row, title)).toHaveAttribute("aria-pressed", "false");
    await expect(inProgress(row, title)).toHaveText("In progress");
    // Tab order in a row: tick, note button, In progress, star (no title link on a career row).
    await row.getByRole("button", { name: /^(Add|Edit) note$/ }).focus();
    await page.keyboard.press("Tab");
    await expect(inProgress(row, title)).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(star(row, title)).toBeFocused();
    await expectStarAtRightEdge(row, star(row, title));

    await expect(statusFilter(page).locator("option")).toHaveText(["All items", "Not done", "In progress", "Done", "With notes", "Starred"]);
    await statusFilter(page).selectOption("starred");
    await expect(page).toHaveURL(/\/career\?status=starred$/);
    await expect(page.getByText(STARRED_EMPTY)).toBeVisible();
    await expect(page.getByRole("button", { name: "Clear search and filter" })).toHaveCount(0);

    // A search doesn't change the message while nothing is in progress at all.
    await gotoReady(page, "/projects?status=in-progress&q=nexus");
    await expect(page.getByText(IN_PROGRESS_EMPTY)).toBeVisible();
    await expectNoSidewaysScroll(page);

    await gotoReady(page, "/");
    await expect(region(page, "Starred")).toHaveCount(0);

    // Insights: the In progress card is the second card, after Done per week, with its one line.
    await gotoReady(page, "/insights");
    const headings = await page.getByRole("heading", { level: 2 }).allInnerTexts();
    expect(headings.indexOf("In progress")).toBe(headings.indexOf("Done per week") + 1);
    await expect(region(page, "In progress")).toContainText(INSIGHTS_EMPTY);
  });
});

test.describe("starring and In progress", () => {
  test.describe.configure({ mode: "serial" });
  test.use({ as: "stars" });

  test("a star saves at once, survives a reload, fills Home's card and the Starred filter, and comes off", async ({ page }) => {
    const task = { id: "l2-1", title: "Embeddings and vector databases" };
    const course = { id: "cr2", title: "Building agents" };

    await gotoReady(page, "/");
    await expect(region(page, "Starred")).toHaveCount(0);

    await gotoReady(page, "/roadmap");
    const row = page.locator(`#item-${task.id}`);
    const taskStar = star(row, task.title);
    await expect(taskStar).toHaveAttribute("aria-pressed", "false");
    await expectStarAtRightEdge(row, taskStar);
    await taskStar.click();
    await expect(taskStar).toHaveAttribute("aria-pressed", "true");
    await settled(page);
    await page.reload();
    await settled(page);
    await expect(taskStar).toHaveAttribute("aria-pressed", "true");

    await gotoReady(page, "/courses");
    const courseStar = star(page.locator(`#item-${course.id}`), course.title);
    await courseStar.click();
    await expect(courseStar).toHaveAttribute("aria-pressed", "true");
    await settled(page);

    // Home: open items, most recently starred first; nothing done yet.
    await gotoReady(page, "/");
    const card = region(page, "Starred");
    await expect(card).toBeVisible();
    await expect(card.getByText("Open items first, then done ones.")).toBeVisible();
    await expect(card.getByText("0 of 2 done")).toBeAttached();
    const entries = card.getByRole("link");
    await expect(entries).toHaveCount(2);
    await expect(entries.nth(0)).toHaveAccessibleName(`${course.title} Courses & badges`);
    await expect(entries.nth(1)).toHaveAccessibleName(`${task.title} Roadmap · Phase 2`);
    await expect(card.getByText(/shown\. All starred:/)).toHaveCount(0);
    await expectNoSidewaysScroll(page);

    // The link lands on the row (Courses & badges has ScrollToHash since M9).
    await entries.nth(0).click();
    await expect(page).toHaveURL(new RegExp(`/courses#item-${course.id}$`));
    await expect(page.locator(`#item-${course.id}`)).toBeInViewport();

    // Under the Starred filter only starred rows show; unstarring one removes it once saved.
    await gotoReady(page, "/roadmap?status=starred");
    await expect(row).toBeVisible();
    await expect(page.locator("#item-l2-2")).toBeHidden();
    await taskStar.click();
    await expect(row).toBeHidden();
    await expect(page.getByText(STARRED_EMPTY)).toBeVisible();

    await gotoReady(page, "/courses");
    await courseStar.click();
    await expect(courseStar).toHaveAttribute("aria-pressed", "false");
    await settled(page);
    await gotoReady(page, "/");
    await expect(region(page, "Starred")).toHaveCount(0);
  });

  test("In progress shows on the certification, the filter, Home and Insights, and ticking done clears it", async ({ page }) => {
    const step = { id: "c3-1", title: "Review the domains where you're weakest" };
    const certName = "AWS Certified Generative AI Developer – Professional (AIP-C01)";

    await gotoReady(page, "/certs");
    const cert = cardNamed(page, certName);
    const row = page.locator(`#item-${step.id}`);
    const toggle = inProgress(row, step.title);
    const tick = row.getByRole("checkbox", { name: `Mark done: ${step.title}` });
    await expect(headChip(cert)).toHaveText("Third");
    await expect(toggle).toHaveAttribute("aria-pressed", "false");

    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-pressed", "true");
    // The chip follows the saved data: "In progress" replaces the priority (12.6).
    await expect(headChip(cert)).toHaveText("In progress");
    await expectNoSidewaysScroll(page);
    await page.reload();
    await settled(page);
    await expect(toggle).toHaveAttribute("aria-pressed", "true");

    await gotoReady(page, "/certs?status=in-progress");
    await expect(row).toBeVisible();
    await expect(page.locator("#item-c3-3")).toBeHidden();

    // Insights: the entry, its place and its age, under its group.
    await gotoReady(page, "/insights");
    const card = region(page, "In progress");
    await expect(card.getByRole("heading", { level: 3, name: "Certifications" })).toBeVisible();
    const entry = card.getByRole("link", { name: `${step.title} ${certName} · started today`, exact: true });
    await expect(entry).toBeVisible();
    await expectNoSidewaysScroll(page);
    await entry.click();
    await expect(page).toHaveURL(new RegExp(`/certs#item-${step.id}$`));
    await expect(row).toBeInViewport();

    // Ticking done hides the toggle at once and clears In progress in the same save.
    await tick.click();
    await expect(tick).toBeChecked();
    await expect(toggle).toHaveCount(0);
    await settled(page);
    await page.reload();
    await settled(page);
    await expect(toggle).toHaveCount(0);
    await gotoReady(page, "/insights");
    await expect(region(page, "In progress")).toContainText("Nothing in progress.");

    // Unticking brings the toggle back, off; with no step done or started the priority returns.
    await gotoReady(page, "/certs");
    await tick.click();
    await expect(tick).not.toBeChecked();
    await expect(toggle).toHaveAttribute("aria-pressed", "false");
    await expect(headChip(cert)).toHaveText("Third");
    await settled(page);
  });

  test("Home's Up next says which task is In progress", async ({ page }) => {
    await gotoReady(page, "/");
    const upNext = page.getByRole("heading", { level: 3, name: "Up next this phase" }).locator("xpath=..").getByRole("link").first();
    const href = (await upNext.getAttribute("href"))!;
    // The title is the link's second span (the first is the "→").
    const title = (await upNext.locator(":scope > span").nth(1).innerText()).trim();
    const id = href.split("#item-")[1];

    await gotoReady(page, "/roadmap");
    const toggle = inProgress(page.locator(`#item-${id}`), title);
    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-pressed", "true");
    await settled(page);

    await gotoReady(page, "/");
    await expect(page.getByRole("link", { name: `${title} · In progress`, exact: true })).toBeVisible();

    await gotoReady(page, "/roadmap");
    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-pressed", "false");
    await settled(page);
  });

  test.describe("when a save fails", () => {
    // The test cuts the save request, so the browser logs the failed request on purpose.
    test.use({ allowedConsoleErrors: [/Failed to load resource: net::ERR_FAILED/] });

    test("the star and In progress go back, say so, and Try again saves them", async ({ page }) => {
      const task = { id: "l2-3", title: "Semantic, keyword and hybrid search" };
      await gotoReady(page, "/roadmap");
      const row = page.locator(`#item-${task.id}`);
      const taskStar = star(row, task.title);
      const toggle = inProgress(row, task.title);

      const restore = await failSaves(page, "/roadmap");
      await taskStar.click();
      await expect(row.getByText("Couldn't save this star.")).toBeVisible();
      await expect(taskStar).toHaveAttribute("aria-pressed", "false");
      await toggle.click();
      await expect(row.getByText("Couldn't mark this in progress.")).toBeVisible();
      await expect(toggle).toHaveAttribute("aria-pressed", "false");
      await expect(page.getByRole("alert").filter({ hasText: SAVE_FAILED_TEXT })).toBeVisible();

      const retries = row.getByRole("button", { name: "Try again" });
      await expect(retries).toHaveCount(2);
      // Order under the title: In progress, then the star.
      await expect(retries.nth(0)).toHaveAccessibleDescription("Couldn't mark this in progress.");
      await expect(retries.nth(1)).toHaveAccessibleDescription("Couldn't save this star.");

      await restore();
      await retries.nth(1).click();
      await expect(taskStar).toBeFocused();
      await expect(taskStar).toHaveAttribute("aria-pressed", "true");
      await expect(row.getByText("Couldn't save this star.")).toBeHidden();
      await row.getByRole("button", { name: "Try again" }).click();
      await expect(toggle).toBeFocused();
      await expect(toggle).toHaveAttribute("aria-pressed", "true");
      await expect(row.getByText("Couldn't mark this in progress.")).toBeHidden();
      await expect(page.getByRole("alert").filter({ hasText: SAVE_FAILED_TEXT })).toBeHidden();
      await settled(page);

      // Clean up for the next run.
      await taskStar.click();
      await toggle.click();
      await expect(taskStar).toHaveAttribute("aria-pressed", "false");
      await expect(toggle).toHaveAttribute("aria-pressed", "false");
      await settled(page);
    });
  });
});

test.describe("links to a Scaler class", () => {
  test("open its closed module, store it as open, and scroll to the row", async ({ page }) => {
    await gotoReady(page, "/scaler");
    const closed = page.locator("section[data-module]").filter({ has: page.locator('h2 > button[aria-expanded="false"]') }).last();
    const n = await closed.getAttribute("data-module");
    expect(n).not.toBeNull();

    // A full load from elsewhere, as from Home's or Insights' link (a hash change alone wouldn't load the page).
    await gotoReady(page, "/");
    await page.goto(`/scaler#item-s${n}-2`);
    await settled(page);
    const card = page.locator(`section[data-module="${n}"]`);
    await expect(card.locator("h2 > button")).toHaveAttribute("aria-expanded", "true");
    await expect(page.locator(`#item-s${n}-2`)).toBeInViewport();
    const stored = await page.evaluate(() => window.localStorage.getItem("fde-open-modules"));
    expect(JSON.parse(stored ?? "[]")).toContain(Number(n));
  });
});
