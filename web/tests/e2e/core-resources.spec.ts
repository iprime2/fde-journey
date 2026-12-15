// Core learning resources (design spec 4, ResourceList and row chips, v0.8.2): a "Core" tag chip on
// each core resource, and a second count, "· core x/y", on the list's button when the task has any.
// Tests that save use their own task, different on desktop and phone (helpers.ts).
import type { Locator, Page, Response } from "@playwright/test";
import { expect, test } from "./fixtures";
import { expectNoSidewaysScroll, forProject, gotoReady } from "./helpers";

const toggleIn = (row: Locator) => row.getByRole("button", { name: /^Learning resources/ });
const resourceRow = (page: Page, taskId: string, n: number) => page.locator(`#item-r${taskId.slice(1)}-${n}`);
const coreChip = (row: Locator) => row.getByText("Core", { exact: true });

/**
 * Resolves with each save's `ok` once `count` saves have answered (as in resource-progress.spec.ts).
 * Next sends queued saves one at a time, so `networkidle` can come between two of them: wait for
 * the answers themselves before reloading or counting the next saves.
 */
function savesAnswered(page: Page, count: number): Promise<boolean[]> {
  const oks: boolean[] = [];
  return new Promise((resolve) => {
    const onResponse = (response: Response) => {
      const request = response.request();
      if (request.method() !== "POST" || !request.headers()["next-action"]) return;
      oks.push(response.ok());
      if (oks.length < count) return;
      page.off("response", onResponse);
      resolve(oks);
    };
    page.on("response", onResponse);
  });
}

/** Unticks every ticked box among `boxes`, and waits until each untick's save has answered. */
async function untickAll(page: Page, boxes: readonly Locator[]) {
  const ticked: Locator[] = [];
  for (const box of boxes) if (await box.isChecked()) ticked.push(box);
  if (ticked.length === 0) return;
  const answered = savesAnswered(page, ticked.length);
  for (const box of ticked) {
    await box.click();
    await expect(box).not.toBeChecked();
  }
  expect(await answered).toEqual(Array(ticked.length).fill(true));
}

async function openList(row: Locator) {
  const toggle = toggleIn(row);
  if ((await toggle.getAttribute("aria-expanded")) === "false") await toggle.click();
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
}

test.describe("core learning resources", () => {
  test("a core resource shows the Core chip; a resource that isn't core doesn't", async ({ page }) => {
    await gotoReady(page, "/roadmap");
    const task = page.locator("#item-l1-2");
    await openList(task);
    // In the content: r1-2-5 is core, r1-2-1 is not.
    const chip = coreChip(resourceRow(page, "l1-2", 5));
    await expect(chip).toBeVisible();
    // The outlined tag style: a transparent background, never a status colour.
    await expect(chip).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
    await expect(chip).toHaveCSS("white-space", "nowrap");
    await expect(coreChip(resourceRow(page, "l1-2", 1))).toHaveCount(0);
    // The task row itself has no chip, and its button shows the core count.
    await expect(toggleIn(task)).toHaveAccessibleName(/^Learning resources \d+ of 13 done, \d+ of 4 core done$/);
    await expect(toggleIn(task).getByText("· core", { exact: false })).toBeVisible();
  });

  test("a task without core resources shows one count, as before", async ({ page }) => {
    await gotoReady(page, "/roadmap");
    const toggle = toggleIn(page.locator("#item-l1-1"));
    await expect(toggle).toHaveAccessibleName(/^Learning resources \d+ of 11 done$/);
    await expect(toggle).not.toContainText("core");
    await openList(page.locator("#item-l1-1"));
    await expect(coreChip(page.locator("#item-l1-1"))).toHaveCount(0);
  });

  test("ticking a core resource raises the core count at once and after a reload; others leave it alone", async ({ page }, testInfo) => {
    // Five resources each. l2-3: core 3, 4, 5; l2-4: core 2, 4, 5. No other test ticks these.
    const task = forProject(testInfo, { id: "l2-3", core: 4, plain: 1, coreTotal: 3 }, { id: "l2-4", core: 2, plain: 1, coreTotal: 3 });
    await gotoReady(page, "/roadmap");
    const row = page.locator(`#item-${task.id}`);
    const toggle = toggleIn(row);
    await openList(row);
    const coreTick = resourceRow(page, task.id, task.core).getByRole("checkbox");
    const plainTick = resourceRow(page, task.id, task.plain).getByRole("checkbox");
    // Start clean, whatever an earlier (retried) run left.
    for (const tick of [coreTick, plainTick]) {
      if (await tick.isChecked()) {
        await tick.click();
        await expect(tick).not.toBeChecked();
      }
    }
    await page.waitForLoadState("networkidle");
    const name = (done: number, coreDone: number) => `Learning resources ${done} of 5 done, ${coreDone} of ${task.coreTotal} core done`;
    await expect(toggle).toHaveAccessibleName(name(0, 0));

    // A resource that isn't core: the first count moves, the core count doesn't.
    await plainTick.click();
    await expect(toggle).toHaveAccessibleName(name(1, 0));
    // A core resource: both move, at once (before the save returns, as the box does).
    await coreTick.click();
    await expect(toggle).toHaveAccessibleName(name(2, 1));
    await page.waitForLoadState("networkidle");

    await page.reload();
    await page.waitForLoadState("networkidle");
    await expect(toggle).toHaveAccessibleName(name(2, 1));
    await expect(coreTick).toBeChecked();

    // Unticking brings it back down; clean up for other runs.
    await coreTick.click();
    await expect(toggle).toHaveAccessibleName(name(1, 0));
    await plainTick.click();
    await expect(toggle).toHaveAccessibleName(name(0, 0));
    await page.waitForLoadState("networkidle");
    await page.reload();
    await page.waitForLoadState("networkidle");
    await expect(toggle).toHaveAccessibleName(name(0, 0));
    await toggle.click();
  });

  test("the bar's colour shows its state as resources are ticked, with the state in words and a check mark when all are done", async ({ page }, testInfo) => {
    // Design spec 20.6. Five resources each, no other test ticks them: l1-6 core 2, 4, 5; l2-6 core 2, 4.
    const task = forProject(testInfo, { id: "l1-6", core: [2, 4, 5], plain: [1, 3] }, { id: "l2-6", core: [2, 4], plain: [1, 3, 5] });
    await gotoReady(page, "/roadmap");
    const row = page.locator(`#item-${task.id}`);
    const toggle = toggleIn(row);
    const bar = toggle.locator("[data-state]");
    const fillColour = () => bar.locator("span").evaluate((el) => getComputedStyle(el).backgroundColor);
    const check = toggle.locator("svg").filter({ has: page.locator("path[d='M20 6 9 17l-5-5']") });
    const tickOf = (n: number) => resourceRow(page, task.id, n).getByRole("checkbox");
    const allTicks = [1, 2, 3, 4, 5].map(tickOf);
    await openList(row);
    // Start clean, whatever an earlier (retried) run left; every untick has answered after this.
    await untickAll(page, allTicks);
    const expectState = async (state: string, words: string) => {
      await expect(bar).toHaveAttribute("data-state", state);
      await expect(toggle).toHaveAccessibleDescription(words);
    };
    await expectState("empty", "Not started");
    await expect(check).toHaveCount(0);
    // The five ticks' saves, counted only now that the clean-up's have all answered.
    const fiveSaved = savesAnswered(page, 5);

    // A resource that isn't core: in progress.
    await tickOf(task.plain[0]).click();
    await expectState("in-progress", "In progress");
    const inProgress = await fillColour();
    // Every core resource: core done, in another colour.
    for (const n of task.core) await tickOf(n).click();
    await expectState("core-done", "Core resources done, others left");
    const coreDone = await fillColour();
    expect(coreDone).not.toBe(inProgress);
    await expect(check).toHaveCount(0);
    // The rest: complete, in a third colour, with the check mark.
    for (const n of task.plain.slice(1)) await tickOf(n).click();
    await expectState("complete", "All resources done");
    const complete = await fillColour();
    expect(new Set([inProgress, coreDone, complete]).size).toBe(3);
    await expect(check).toBeVisible();
    // The name is unchanged: the state is the button's description, not its name.
    await expect(toggle).toHaveAccessibleName(/^Learning resources 5 of 5 done, \d of \d core done$/);

    // Kept through a reload once all five saves have answered.
    expect(await fiveSaved).toEqual(Array(5).fill(true));
    await page.reload();
    await page.waitForLoadState("networkidle");
    await expectState("complete", "All resources done");

    // Unticking a core resource goes back to in progress; then clean up.
    await openList(row);
    const oneSaved = savesAnswered(page, 1);
    await tickOf(task.core[0]).click();
    await expectState("in-progress", "In progress");
    expect(await oneSaved).toEqual([true]);
    await untickAll(page, allTicks);
    await expectState("empty", "Not started");
    await toggle.click();
  });

  test("chips and the core count fit at 320 px, with no sideways scroll", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 800 });
    await gotoReady(page, "/roadmap");
    const task = page.locator("#item-l1-2");
    await openList(task);
    await expectNoSidewaysScroll(page);
    const card = await task.boundingBox();
    const toggle = await toggleIn(task).boundingBox();
    const chip = await coreChip(resourceRow(page, "l1-2", 5)).boundingBox();
    expect(card && toggle && chip).toBeTruthy();
    for (const box of [toggle!, chip!]) {
      expect(box.x).toBeGreaterThanOrEqual(card!.x);
      expect(box.x + box.width).toBeLessThanOrEqual(card!.x + card!.width);
    }
    // One line: the chip is no taller than a single line of label type plus its padding.
    expect(chip!.height).toBeLessThan(24);
    await toggleIn(task).click();
  });
});
