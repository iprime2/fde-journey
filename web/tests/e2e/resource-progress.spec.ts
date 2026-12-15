// The progress bar under a roadmap task's "Learning resources x/y" (design spec 4, ResourceList):
// it shows while the list is closed, follows a resource's tick at once, survives a reload, is full
// when every resource is done, and stays apart from the task's own tick. It never causes sideways
// scrolling. Every test that saves uses its own task, different on desktop and phone (helpers.ts).
import type { Locator, Page, Response } from "@playwright/test";
import { expect, test } from "./fixtures";
import { expectNoSidewaysScroll, failSaves, forProject, gotoReady, isPhone } from "./helpers";

/** A roadmap task with learning resources: its id, how many resources, and its own tick's name. */
interface Task {
  id: string;
  resources: number;
  /** Core resources in the list, by position (the button adds "· core x/y" when there are any). */
  core: number[];
  title: RegExp;
}

const TASKS: { desktop: Task; phone: Task } = {
  // Four resources each; no other test ticks these. Core since 2026-12-04: l4-10 1 and 2; l4-11 2 to 4.
  desktop: { id: "l4-10", resources: 4, core: [1, 2], title: /^Mark done: Claude SDKs/ },
  phone: { id: "l4-11", resources: 4, core: [2, 3, 4], title: /^Mark done: OpenAI SDKs/ },
};

/** The disclosure button's name with resources 1 to `ticked` done: "… 2 of 4 done, 1 of 2 core done". */
const listName = (task: Task, ticked: number) => {
  const coreDone = task.core.filter((n) => n <= ticked).length;
  return `Learning resources ${ticked} of ${task.resources} done, ${coreDone} of ${task.core.length} core done`;
};

const toggleIn = (row: Locator) => row.getByRole("button", { name: /^Learning resources/ });
/** The bar's track: decorative, inside the disclosure button. */
const barIn = (row: Locator) => toggleIn(row).locator('[aria-hidden="true"].bg-sunk');
/** The bar's fill, as a percentage of the track. */
const fillOf = (row: Locator) => barIn(row).locator("span").evaluate((el) => parseFloat((el as HTMLElement).style.width));
const resourceTick = (page: Page, taskId: string, n: number) =>
  page.locator(`#item-r${taskId.slice(1)}-${n}`).getByRole("checkbox");

/**
 * Start with nothing ticked in the task or its list, whatever an earlier (retried) run left. Waits
 * for every untick's save to answer, not for `networkidle`: Next sends queued saves one at a time,
 * so `networkidle` can come between two of them, and a later reload (or a later save counter)
 * would then meet the leftovers.
 */
async function clear(page: Page, task: Task, taskTick: Locator) {
  const boxes: Locator[] = [];
  for (let n = 1; n <= task.resources; n++) {
    const tick = resourceTick(page, task.id, n);
    if (await tick.isChecked()) boxes.push(tick);
  }
  if (await taskTick.isChecked()) boxes.push(taskTick);
  if (boxes.length === 0) return;
  const answered = savesAnswered(page, boxes.length);
  for (const box of boxes) {
    await box.click();
    await expect(box).not.toBeChecked();
  }
  expect(await answered).toEqual(Array(boxes.length).fill(true));
}

const isSave = (request: { method(): string; headers(): Record<string, string> }) =>
  request.method() === "POST" && !!request.headers()["next-action"];

/**
 * Resolves with each save's `ok` once `count` saves have answered. Next sends queued Server Actions
 * one at a time, so on a busy machine `networkidle` can come in the gap between two of them, and a
 * reload then drops the ones still waiting: wait for the answers themselves before reloading.
 */
function savesAnswered(page: Page, count: number): Promise<boolean[]> {
  const oks: boolean[] = [];
  return new Promise((resolve) => {
    const onResponse = (response: Response) => {
      if (!isSave(response.request())) return;
      oks.push(response.ok());
      if (oks.length < count) return;
      page.off("response", onResponse);
      resolve(oks);
    };
    page.on("response", onResponse);
  });
}

/**
 * Hold every save on `path` for `ms`, so a test can see what shows before the server answers.
 * Returns the undo; call it only once the held save has answered (`networkidle` doesn't wait for a
 * request held here).
 */
async function slowSaves(page: Page, path: string, ms: number) {
  await page.route(`**${path}`, async (route) => {
    if (isSave(route.request())) await new Promise((r) => setTimeout(r, ms));
    await route.continue();
  });
  return () => page.unroute(`**${path}`);
}

test.describe("learning resources progress bar", () => {
  test("fills as resources are ticked, at once and after a reload, and empties as they are unticked", async ({ page }, testInfo) => {
    const task = forProject(testInfo, TASKS.desktop, TASKS.phone);
    await gotoReady(page, "/roadmap");
    const row = page.locator(`#item-${task.id}`);
    const toggle = toggleIn(row);
    const taskTick = row.getByRole("checkbox", { name: task.title });
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    await toggle.click();
    await clear(page, task, taskTick);

    // Closed: the bar shows, empty, and the button's name says the count once (the bar is hidden
    // from screen readers).
    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    await expect(barIn(row)).toBeVisible();
    await expect(barIn(row)).toHaveAttribute("aria-hidden", "true");
    await expect(toggle).toHaveAccessibleName(listName(task, 0));
    expect(await fillOf(row)).toBe(0);

    // Tick one: the bar moves before the save returns.
    await toggle.click();
    const restore = await slowSaves(page, "/roadmap", 1500);
    const saved = page.waitForResponse((r) => isSave(r.request()));
    await resourceTick(page, task.id, 1).click();
    await expect.poll(() => fillOf(row), { timeout: 1000 }).toBeCloseTo(100 / task.resources);
    await expect(toggle).toHaveAccessibleName(listName(task, 1));
    // The task's own tick is not touched by its resources.
    await expect(taskTick).not.toBeChecked();
    expect((await saved).ok()).toBe(true);
    await page.waitForLoadState("networkidle");
    await restore();
    expect(await fillOf(row)).toBeCloseTo(100 / task.resources);

    // A reload keeps it, and it shows with the list closed.
    await page.reload();
    await page.waitForLoadState("networkidle");
    expect(await fillOf(row)).toBeCloseTo(100 / task.resources);
    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    await expect(barIn(row)).toBeVisible();
    await expect(taskTick).not.toBeChecked();
    await toggle.click();

    // The task's own tick never changes the bar. Its core resources aren't all done, so the soft
    // lock asks first (v0.8.3; soft-lock.spec.ts covers it).
    await taskTick.click();
    await page.getByRole("dialog").getByRole("button", { name: "Mark done anyway" }).click();
    await expect(taskTick).toBeChecked();
    await page.waitForLoadState("networkidle");
    expect(await fillOf(row)).toBeCloseTo(100 / task.resources);
    await taskTick.click();
    await expect(taskTick).not.toBeChecked();
    await page.waitForLoadState("networkidle");

    // Every resource done: a full bar, still with the task unticked.
    const rest = savesAnswered(page, task.resources - 1);
    for (let n = 2; n <= task.resources; n++) await resourceTick(page, task.id, n).click();
    await expect.poll(() => fillOf(row)).toBe(100);
    expect(await rest).toEqual(Array(task.resources - 1).fill(true));
    await page.waitForLoadState("networkidle");
    await page.reload();
    await page.waitForLoadState("networkidle");
    expect(await fillOf(row)).toBe(100);
    await expect(toggle).toHaveAccessibleName(listName(task, task.resources));
    await expect(taskTick).not.toBeChecked();

    // Unticking brings it down, at once and after a reload.
    const untick = savesAnswered(page, 1);
    await resourceTick(page, task.id, task.resources).click();
    await expect.poll(() => fillOf(row)).toBeCloseTo((100 * (task.resources - 1)) / task.resources);
    expect(await untick).toEqual([true]);
    await page.waitForLoadState("networkidle");
    await page.reload();
    await page.waitForLoadState("networkidle");
    expect(await fillOf(row)).toBeCloseTo((100 * (task.resources - 1)) / task.resources);

    await clear(page, task, taskTick);
    expect(await fillOf(row)).toBe(0);
    // Leave the list closed, as other tests expect a closed list by default.
    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
  });

  test("sits inside the text column, with no sideways scroll at 320, 390 and 1280 px", async ({ page }) => {
    test.skip(isPhone(test.info()), "sets its own screen sizes");
    for (const width of [320, 390, 1280]) {
      await page.setViewportSize({ width, height: 900 });
      await gotoReady(page, "/roadmap");
      await expectNoSidewaysScroll(page);
      const row = page.locator("#item-l1-2");
      const bar = await barIn(row).boundingBox();
      const text = await row.locator(":scope > .item-text").boundingBox();
      const note = await row.locator(":scope > *").getByRole("button", { name: /^(Add|Edit) note$/ }).first().boundingBox();
      const card = await row.boundingBox();
      expect(bar && text && note && card, `${width} px`).toBeTruthy();
      // Inside the row, never wider than the text column, and clear of the note button.
      expect(bar!.width, `${width} px`).toBeGreaterThan(0);
      expect(bar!.x, `${width} px`).toBeGreaterThanOrEqual(card!.x);
      expect(bar!.x + bar!.width, `${width} px`).toBeLessThanOrEqual(text!.x + text!.width + 1);
      const overlapsNote = bar!.x < note!.x + note!.width && note!.x < bar!.x + bar!.width && bar!.y < note!.y + note!.height && note!.y < bar!.y + bar!.height;
      expect(overlapsNote, `${width} px`).toBe(false);
    }
  });

  for (const scheme of ["light", "dark"] as const) {
    test(`the fill reaches 3:1 against its track and the card (${scheme})`, async ({ page }) => {
      test.skip(isPhone(test.info()), "colours don't depend on the screen size");
      await page.emulateMedia({ colorScheme: scheme });
      await gotoReady(page, "/roadmap");
      const row = page.locator("#item-l1-2");
      const [fill, track, card] = await Promise.all([
        barIn(row).locator("span").evaluate((el) => getComputedStyle(el).backgroundColor),
        barIn(row).evaluate((el) => getComputedStyle(el).backgroundColor),
        row.locator("xpath=ancestor::section[1]").evaluate((el) => getComputedStyle(el).backgroundColor),
      ]);
      expect(contrast(fill, track), `fill on track: ${fill} on ${track}`).toBeGreaterThanOrEqual(3);
      expect(contrast(fill, card), `fill on card: ${fill} on ${card}`).toBeGreaterThanOrEqual(3);
    });
  }
});

/** WCAG 2.x contrast ratio of two computed `rgb(r, g, b)` colours. */
function contrast(a: string, b: string): number {
  const luminance = (rgb: string) => {
    const [r, g, bl] = (rgb.match(/\d+(\.\d+)?/g) ?? []).slice(0, 3).map((v) => {
      const c = Number(v) / 255;
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

test.describe("learning resources progress bar, when a save fails", () => {
  // The test cuts the save request, so the browser logs the failed request on purpose.
  test.use({ allowedConsoleErrors: [/Failed to load resource: net::ERR_FAILED/] });

  test("goes back with the box", async ({ page }, testInfo) => {
    // Five resources each; no other test ticks these.
    const task = forProject<Task>(testInfo, { id: "l1-7", resources: 5, core: [1, 3, 4], title: /^Mark done: Structured-extraction test$/ }, { id: "l2-8", resources: 5, core: [1, 2], title: /^Mark done: Add Langfuse tracing/ });
    await gotoReady(page, "/roadmap");
    const row = page.locator(`#item-${task.id}`);
    const taskTick = row.getByRole("checkbox", { name: task.title });
    await toggleIn(row).click();
    await clear(page, task, taskTick);

    const restore = await failSaves(page, "/roadmap");
    const tick = resourceTick(page, task.id, 2);
    await tick.click();
    await expect(page.locator(`#item-r${task.id.slice(1)}-2`).getByText("Couldn't save this tick.")).toBeVisible();
    await expect(tick).not.toBeChecked();
    expect(await fillOf(row)).toBe(0);
    await expect(toggleIn(row)).toHaveAccessibleName(listName(task, 0));
    await restore();
    await toggleIn(row).click();
  });
});
