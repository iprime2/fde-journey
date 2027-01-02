// Stars and In progress (M9, design spec 12): the two toggles on item rows, the "In progress" and
// "Starred" filters with their empty states, Home's Starred card, Insights' In progress card, the
// certification chip, a task In progress from its resources and labs (M40, section 32), and links from Home and Insights landing on the row (a Scaler class in a
// closed module included).
//
// The saving tests run as the made-up "stars" user (scripts/lib/e2e-data.mjs), one per screen size
// and attempt, in order: Home's card and Insights' card show everything that user marked, so the
// desktop and phone runs must never share one. The @fresh test and the Scaler test read the owner's
// pages without saving.
import type { Locator, Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import { SAVE_FAILED_TEXT, expectNoSidewaysScroll, failSaves, gotoReady, holdSaves } from "./helpers";

const star = (scope: Locator, title: string) => scope.getByRole("button", { name: `Star: ${title}`, exact: true });
const inProgress = (scope: Locator, title: string) => scope.getByRole("button", { name: `In progress: ${title}`, exact: true });
const statusFilter = (page: Page) => page.getByRole("combobox", { name: "Show" });
const region = (page: Page, name: string) => page.getByRole("region", { name, exact: true });
const cardNamed = (page: Page, name: string) => page.locator("section", { has: page.getByRole("heading", { level: 2, name, exact: true }) });
/** A card head's status chip (the rows' In progress toggles say "In progress" too). */
const headChip = (card: Locator) => card.locator(":scope > div:first-child span.type-label");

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

    // Insights: the In progress card comes after the two charts (design spec 30.5), with its one line.
    await gotoReady(page, "/insights");
    const headings = await page.getByRole("heading", { level: 2 }).allInnerTexts();
    expect(headings.indexOf("In progress")).toBe(headings.indexOf("Active days") + 1);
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
    const upNext = page.getByRole("list", { name: "Up next this phase" }).getByRole("link").first();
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

  // M40 (design spec 32): l5-2 has three resources (the first two core) and two labs.
  test.describe("a task In progress from its resources and labs", () => {
    const task = { id: "l5-2", title: "Incident investigation and root-cause analysis" };
    const FROM_CHILDREN = "In progress, from its resources or labs";
    const taskRow = (page: Page) => page.locator(`#item-${task.id}`);
    /** The task's own controls: its rows' are deeper. */
    const mark = (page: Page) => page.locator(`#item-${task.id} > .action-cell [data-mark="started"]`);
    const taskTick = (page: Page) => page.locator(`#item-${task.id} > .tick-cell`).getByRole("checkbox");
    const child = (page: Page, id: string) => page.locator(`#item-${id}`);
    const childTick = (page: Page, id: string) => child(page, id).getByRole("checkbox");
    const childToggle = (page: Page, id: string) => child(page, id).getByRole("button", { name: /^In progress: / });
    const hint = (page: Page, text: string) => page.locator(`#item-${task.id} > .item-text > .core-hint`).filter({ hasText: text });

    const expectText = async (page: Page) => {
      await expect(mark(page)).toHaveText(FROM_CHILDREN);
      await expect(inProgress(taskRow(page), task.title)).toHaveCount(0);
    };
    const expectToggle = async (page: Page, pressed: boolean) => {
      await expect(inProgress(taskRow(page), task.title)).toHaveAttribute("aria-pressed", String(pressed));
      await expect(mark(page)).toHaveText("In progress");
    };
    /**
     * Does `act` and waits until the save it starts has answered. `settled` isn't enough here: it
     * returns at once on a page that was idle before, and a test that ends then loses its last save.
     */
    async function saved(page: Page, act: () => Promise<unknown>) {
      const answered = page.waitForResponse((r) => r.request().method() === "POST" && !!r.request().headers()["next-action"]);
      await act();
      expect((await answered).ok()).toBe(true);
    }
    /** Opens the page with the task's resources and labs open. */
    async function open(page: Page) {
      await gotoReady(page, `/roadmap#item-${task.id}`);
      for (const name of [/^Learning resources/, /^Labs for /]) {
        const button = taskRow(page).getByRole("button", { name });
        if ((await button.getAttribute("aria-expanded")) === "false") await button.click();
      }
    }

    test("starting a resource does it, the filter and Insights find it, and it goes with the resource's mark", async ({ page }) => {
      await open(page);
      await expectToggle(page, false);
      const release = await holdSaves(page, "/roadmap");
      await childToggle(page, "r5-2-1").click();
      // At once, before the save answers; it is text, not something to press.
      await expectText(page);
      await saved(page, () => release("continue"));
      await settled(page);
      await page.reload();
      await settled(page);
      await expectText(page);
      await expectNoSidewaysScroll(page);

      await gotoReady(page, "/roadmap?status=in-progress");
      await expect(taskRow(page)).toBeVisible();
      await expect(page.locator("#item-l5-1")).toBeHidden();

      await gotoReady(page, "/insights");
      const tasks = region(page, "In progress").getByRole("list", { name: "Roadmap tasks" });
      await expect(tasks.getByRole("link", { name: `${task.title} Phase 5 · first activity today`, exact: true })).toBeVisible();

      await open(page);
      await saved(page, () => childToggle(page, "r5-2-1").click());
      await expectToggle(page, false);
      await settled(page);
      await page.reload();
      await settled(page);
      await expectToggle(page, false);
    });

    test("a lab does it too, the task's own mark stays underneath, and focus isn't lost", async ({ page }) => {
      await open(page);
      await saved(page, () => inProgress(taskRow(page), task.title).click());
      await expectToggle(page, true);
      await settled(page);
      await expect(inProgress(taskRow(page), task.title)).toBeFocused();
      // A tick that arrives without moving focus, as one from another tab does.
      await saved(page, () => childTick(page, "lb5-2-1").evaluate((box: HTMLInputElement) => box.click()));
      await expectText(page);
      await expect(mark(page)).toBeFocused();
      await expect(taskTick(page)).not.toBeChecked();
      await settled(page);
      // And back: the toggle takes it.
      await saved(page, () => childTick(page, "lb5-2-1").evaluate((box: HTMLInputElement) => box.click()));
      await expectToggle(page, true);
      await expect(mark(page)).toBeFocused();
      await settled(page);
      // Focus that has moved on is left where it is, both ways.
      await taskTick(page).focus();
      for (const pressed of [true, false]) {
        await saved(page, () => childTick(page, "lb5-2-1").evaluate((box: HTMLInputElement) => box.click()));
        if (pressed) await expectText(page);
        else await expectToggle(page, true);
        await expect(taskTick(page)).toBeFocused();
        await settled(page);
      }
      await saved(page, () => childToggle(page, "lb5-2-2").click());
      await expectText(page);
      await settled(page);
      await saved(page, () => childToggle(page, "lb5-2-2").click());
      await expectToggle(page, true);
      await settled(page);
      await saved(page, () => inProgress(taskRow(page), task.title).click());
      await expectToggle(page, false);
      await settled(page);
    });

    test("every resource ticked leaves the task unticked with a hint; unticking a done task brings In progress back", async ({ page }) => {
      await open(page);
      await expect(hint(page, "Finish the core resources first (0 of 2 done)")).toBeVisible();
      await saved(page, () => childTick(page, "r5-2-1").click());
      await saved(page, () => childTick(page, "r5-2-2").click());
      await expect(hint(page, "Core resources done. Tick this task when you've finished it.")).toBeVisible();
      await saved(page, () => childTick(page, "r5-2-3").click());
      await expect(hint(page, "All resources done. Tick this task when you've finished it.")).toBeVisible();
      await expectText(page);
      await settled(page);
      await page.reload();
      await settled(page);
      await expect(taskTick(page)).not.toBeChecked();
      await expect(taskTick(page)).toHaveAccessibleDescription(/All resources done\. Tick this task when you've finished it\.$/);
      await expectText(page);

      await saved(page, () => taskTick(page).click());
      await expect(page.getByRole("dialog")).toHaveCount(0);
      await expect(mark(page)).toHaveCount(0);
      await expect(page.locator(`#item-${task.id} > .item-text > .core-hint`)).toHaveCount(0);
      await settled(page);
      const release = await holdSaves(page, "/roadmap");
      await taskTick(page).click();
      await expectText(page);
      await saved(page, () => release("continue"));
      await settled(page);
      for (const id of ["r5-2-1", "r5-2-2", "r5-2-3"]) {
        await saved(page, () => childTick(page, id).click());
        await expect(childTick(page, id)).not.toBeChecked();
        await settled(page);
      }
      await expectToggle(page, false);
    });

    test("a resource unticked while a lab is still started leaves the task In progress", async ({ page }) => {
      await open(page);
      await saved(page, () => childTick(page, "r5-2-1").click());
      await saved(page, () => childToggle(page, "lb5-2-1").click());
      await expect(childToggle(page, "lb5-2-1")).toHaveAttribute("aria-pressed", "true");
      await settled(page);
      await saved(page, () => childTick(page, "r5-2-1").click());
      await expect(childTick(page, "r5-2-1")).not.toBeChecked();
      await expectText(page);
      await settled(page);
      await expectText(page);
      await saved(page, () => childToggle(page, "lb5-2-1").click());
      await expectToggle(page, false);
      await settled(page);
    });

    test("AIP-C01's first step, unticked on Certifications with a resource done, says so at once", async ({ page }) => {
      const resource = childTick(page, "r7-5-1");
      await gotoReady(page, "/roadmap#item-r7-5-1");
      await saved(page, () => resource.click());
      await expect(resource).toBeChecked();
      await settled(page);

      await gotoReady(page, "/certs#item-c3-6");
      const step = page.locator("#item-c3-6");
      const stepMark = step.locator('[data-mark="started"]');
      const stepTick = step.getByRole("checkbox");
      await expect(stepMark).toHaveText(FROM_CHILDREN);
      await saved(page, () => stepTick.click());
      await expect(stepMark).toHaveCount(0);
      await settled(page);
      await page.reload();
      await settled(page);
      const release = await holdSaves(page, "/certs");
      await stepTick.click();
      await expect(stepTick).not.toBeChecked();
      // Before the save answers: text, never a toggle to press.
      await expect(stepMark).toHaveText(FROM_CHILDREN);
      await expect(step.getByRole("button", { name: /^In progress: / })).toHaveCount(0);
      await saved(page, () => release("continue"));
      await settled(page);

      await gotoReady(page, "/roadmap#item-r7-5-1");
      await saved(page, () => resource.click());
      await expect(resource).not.toBeChecked();
      await settled(page);
    });

    test.describe("when the save fails", () => {
      test.use({ allowedConsoleErrors: [/Failed to load resource: net::ERR_FAILED/] });

      test("with two saves on their way and the first one failing, the other keeps the task In progress", async ({ page }) => {
        await open(page);
        const release = await holdSaves(page, "/roadmap");
        await childToggle(page, "r5-2-1").click();
        await childTick(page, "lb5-2-1").click();
        await expectText(page);
        await saved(page, () => release("fail"));
        await expect(childToggle(page, "r5-2-1")).toHaveAttribute("aria-pressed", "false");
        await expect(child(page, "r5-2-1").getByText("Couldn't mark this in progress.")).toBeVisible();
        await settled(page);
        await expect(childTick(page, "lb5-2-1")).toBeChecked();
        await expectText(page);
        await page.reload();
        await settled(page);
        await expect(childToggle(page, "r5-2-1")).toHaveAttribute("aria-pressed", "false");
        await expectText(page);
        await saved(page, () => childTick(page, "lb5-2-1").click());
        await expectToggle(page, false);
        await settled(page);
      });

      test("both rows go back; a failed toggle on the task is dropped once a resource puts it In progress", async ({ page }) => {
        await open(page);
        for (const press of [childTick(page, "r5-2-1"), childToggle(page, "r5-2-1"), childTick(page, "lb5-2-1")]) {
          const release = await holdSaves(page, "/roadmap");
          await press.click();
          await expectText(page);
          await release("fail");
          await expectToggle(page, false);
        }
        await expect(childTick(page, "r5-2-1")).not.toBeChecked();
        await expect(childTick(page, "lb5-2-1")).not.toBeChecked();
        await page.reload();
        await settled(page);

        const restore = await failSaves(page, "/roadmap");
        await inProgress(taskRow(page), task.title).click();
        const line = taskRow(page).getByText("Couldn't mark this in progress.");
        const banner = page.getByRole("alert").filter({ hasText: SAVE_FAILED_TEXT });
        await expect(line).toBeVisible();
        await expect(banner).toBeVisible();
        await restore();
        await saved(page, () => childToggle(page, "r5-2-1").click());
        await expectText(page);
        await expect(line).toBeHidden();
        await expect(banner).toBeHidden();
        await settled(page);
        await saved(page, () => childToggle(page, "r5-2-1").click());
        await expectToggle(page, false);
        // The old failure doesn't come back with the toggle.
        await expect(line).toBeHidden();
        await settled(page);
      });
    });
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
