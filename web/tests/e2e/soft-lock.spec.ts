// The soft lock on roadmap task ticks and the core hint (design spec 4, ItemRow, v0.8.3). Ticking a
// task on while some of its core resources are unticked asks first; "Not yet" and Escape save
// nothing, "Mark done anyway" saves. Unticking, tasks without core resources and resources never ask.
// Every test that saves uses its own tasks, different on desktop and phone (helpers.ts); no other
// test ticks these.
import type { Locator, Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import { expectNoSidewaysScroll, forProject, gotoReady } from "./helpers";

/** A roadmap task with learning resources: its id, title, how many resources, and which are core. */
interface Task {
  id: string;
  title: string;
  resources: number;
  core: number[];
}

const taskRow = (page: Page, task: { id: string }) => page.locator(`#item-${task.id}`);
/** The task's own tick box (not one of its resources'). */
const taskTick = (page: Page, task: { id: string }) => taskRow(page, task).locator(":scope > .tick-cell").getByRole("checkbox");
const resourceTick = (page: Page, task: { id: string }, n: number) => page.locator(`#item-r${task.id.slice(1)}-${n}`).getByRole("checkbox");
const listToggle = (page: Page, task: { id: string }) => taskRow(page, task).getByRole("button", { name: /^Learning resources/ });
/** The hint line, as shown (it is aria-hidden: screen readers hear it on the tick box). */
const hintOf = (page: Page, task: { id: string }) => taskRow(page, task).locator(":scope > .item-text > .core-hint");
const dialog = (page: Page) => page.getByRole("dialog");
const hintText = (done: number, total: number) => `Finish the core ${total === 1 ? "resource" : "resources"} first (${done} of ${total} done)`;
const bodyText = (done: number, total: number) => `You've done ${done} of ${total} core resources for this task. Mark it done anyway?`;

async function openList(page: Page, task: Task) {
  const toggle = listToggle(page, task);
  if ((await toggle.getAttribute("aria-expanded")) === "false") await toggle.click();
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
}

const isSave = (request: { method(): string; headers(): Record<string, string> }) =>
  request.method() === "POST" && !!request.headers()["next-action"];

/**
 * Clicks a box that saves and waits for the save's answer. Next sends queued saves one at a time, so
 * `networkidle` can come between two of them, and a reload then loses the ones still waiting.
 */
async function clickAndSave(page: Page, box: Locator) {
  const answered = page.waitForResponse((r) => isSave(r.request()));
  await box.click();
  expect((await answered).ok()).toBe(true);
}

/** Start with nothing ticked in the task or its list, whatever an earlier (retried) run left. */
async function clear(page: Page, task: Task) {
  // Unticking the task never asks.
  const tick = taskTick(page, task);
  if (await tick.isChecked()) {
    await clickAndSave(page, tick);
    await expect(tick).not.toBeChecked();
  }
  await expect(dialog(page)).toHaveCount(0);
  if (task.resources > 0) {
    await openList(page, task);
    for (let n = 1; n <= task.resources; n++) {
      const r = resourceTick(page, task, n);
      if (await r.isChecked()) {
        await clickAndSave(page, r);
        await expect(r).not.toBeChecked();
      }
    }
  }
  await page.waitForLoadState("networkidle");
}

/** Hold every save on `path` for `ms`, so a test can act before the server answers. Returns the undo. */
async function slowSaves(page: Page, path: string, ms: number) {
  await page.route(`**${path}`, async (route) => {
    if (isSave(route.request())) await new Promise((r) => setTimeout(r, ms));
    await route.continue();
  });
  return () => page.unroute(`**${path}`);
}

async function reload(page: Page) {
  await page.waitForLoadState("networkidle");
  await page.reload();
  await page.waitForLoadState("networkidle");
}

test.describe("soft lock on task ticks", () => {
  test("asks first; Not yet and Escape save nothing and return focus to the box", async ({ page }, testInfo) => {
    // l1-3: core 4 and 5 of 5. l1-4: core 3, 4 and 5 of 5.
    const task = forProject<Task>(
      testInfo,
      { id: "l1-3", title: "Prompt engineering and context engineering", resources: 5, core: [4, 5] },
      { id: "l1-4", title: "LLM APIs, streaming and structured outputs", resources: 5, core: [3, 4, 5] },
    );
    await gotoReady(page, "/roadmap");
    await clear(page, task);
    const tick = taskTick(page, task);
    const total = task.core.length;

    // The count is the live one: a core resource ticked a moment ago, still saving, already counts.
    const restore = await slowSaves(page, "/roadmap", 1500);
    const saved = page.waitForResponse((r) => isSave(r.request()));
    await resourceTick(page, task, task.core[0]).click();
    await expect(hintOf(page, task)).toHaveText(hintText(1, total));
    await tick.click();
    await expect(dialog(page)).toBeVisible();
    await expect(dialog(page)).toHaveAccessibleName(`Mark “${task.title}” done?`);
    await expect(dialog(page)).toHaveAccessibleDescription(bodyText(1, total));
    await expect(tick).not.toBeChecked();
    // Not a destructive dialog: focus starts on the confirm button, as in every primary Dialog.
    await expect(dialog(page).getByRole("button", { name: "Mark done anyway" })).toBeFocused();
    await dialog(page).getByRole("button", { name: "Not yet" }).click();
    await expect(dialog(page)).toHaveCount(0);
    await expect(tick).not.toBeChecked();
    await expect(tick).toBeFocused();
    expect((await saved).ok()).toBe(true);
    await restore();

    // Keyboard: Space asks, Tab stays in the dialog, Escape counts as Not yet.
    await tick.focus();
    await page.keyboard.press("Space");
    await expect(dialog(page)).toBeVisible();
    await expect(dialog(page).getByRole("button", { name: "Mark done anyway" })).toBeFocused();
    await page.keyboard.press("Shift+Tab");
    await expect(dialog(page).getByRole("button", { name: "Not yet" })).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(dialog(page).getByRole("button", { name: "Mark done anyway" })).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(dialog(page)).toHaveCount(0);
    await expect(tick).not.toBeChecked();
    await expect(tick).toBeFocused();

    // Nothing was saved.
    await reload(page);
    await expect(tick).not.toBeChecked();
    await expect(hintOf(page, task)).toHaveText(hintText(1, total));
    await clear(page, task);
  });

  test("Mark done anyway ticks it, and unticking never asks", async ({ page }, testInfo) => {
    // l1-5: core 4 and 5 of 5. l2-7: core 1 and 4 of 5.
    const task = forProject<Task>(
      testInfo,
      { id: "l1-5", title: "Build a multi-provider LLM playground", resources: 5, core: [4, 5] },
      { id: "l2-7", title: "Build a 50+ question evaluation set on the FAA dataset before tuning retrieval", resources: 5, core: [1, 4] },
    );
    await gotoReady(page, "/roadmap");
    await clear(page, task);
    const tick = taskTick(page, task);
    const total = task.core.length;
    await expect(hintOf(page, task)).toHaveText(hintText(0, total));

    // With the mouse.
    await tick.click();
    await expect(dialog(page)).toHaveAccessibleDescription(bodyText(0, total));
    await clickAndSave(page, dialog(page).getByRole("button", { name: "Mark done anyway" }));
    await expect(dialog(page)).toHaveCount(0);
    await expect(tick).toBeChecked();
    await expect(tick).toBeFocused();
    // A done task shows no hint.
    await expect(hintOf(page, task)).toHaveCount(0);
    await reload(page);
    await expect(tick).toBeChecked();
    await expect(hintOf(page, task)).toHaveCount(0);

    // Unticking never asks.
    await clickAndSave(page, tick);
    await expect(tick).not.toBeChecked();
    await expect(dialog(page)).toHaveCount(0);
    await expect(hintOf(page, task)).toHaveText(hintText(0, total));
    await reload(page);
    await expect(tick).not.toBeChecked();

    // With the keyboard: Space asks, Enter on the focused "Mark done anyway" ticks.
    await tick.focus();
    await page.keyboard.press("Space");
    await expect(dialog(page).getByRole("button", { name: "Mark done anyway" })).toBeFocused();
    const answered = page.waitForResponse((r) => isSave(r.request()));
    await page.keyboard.press("Enter");
    expect((await answered).ok()).toBe(true);
    await expect(dialog(page)).toHaveCount(0);
    await expect(tick).toBeChecked();
    await expect(tick).toBeFocused();
    await reload(page);
    await expect(tick).toBeChecked();
    await clear(page, task);
  });

  test("with every core resource ticked it never asks, and a later untick leaves the task done", async ({ page }, testInfo) => {
    // l2-1: core 1, 3 and 5 of 5. l2-2: core 2, 4 and 5 of 5.
    const task = forProject<Task>(
      testInfo,
      { id: "l2-1", title: "Embeddings and vector databases", resources: 5, core: [1, 3, 5] },
      { id: "l2-2", title: "Document extraction, chunking and metadata", resources: 5, core: [2, 4, 5] },
    );
    await gotoReady(page, "/roadmap");
    await clear(page, task);
    const tick = taskTick(page, task);
    const total = task.core.length;

    // The hint shows, in the text column, and screen readers hear it once: on the tick box.
    const hint = hintOf(page, task);
    await expect(hint).toBeVisible();
    await expect(hint).toHaveText(hintText(0, total));
    await expect(hint).toHaveAttribute("aria-hidden", "true");
    await expect(hint).not.toHaveAttribute("role");
    await expect(hint).not.toHaveAttribute("aria-live");
    await expect(tick).toHaveAccessibleDescription(hintText(0, total));

    // A resource that isn't core leaves the hint alone; core ones move it; no resource tick asks.
    const plain = Array.from({ length: task.resources }, (_, k) => k + 1).find((n) => !task.core.includes(n))!;
    await clickAndSave(page, resourceTick(page, task, plain));
    await expect(resourceTick(page, task, plain)).toBeChecked();
    await expect(hint).toHaveText(hintText(0, total));
    for (const [k, n] of task.core.entries()) {
      await clickAndSave(page, resourceTick(page, task, n));
      await expect(resourceTick(page, task, n)).toBeChecked();
      await expect(dialog(page)).toHaveCount(0);
      if (k + 1 < total) await expect(hint).toHaveText(hintText(k + 1, total));
    }
    // Every core resource ticked, others left: the line says the task can be ticked (M40, design spec 32.3).
    const coreDone = "Core resources done. Tick this task when you've finished it.";
    await expect(hint).toHaveText(coreDone);
    await expect(tick).toHaveAccessibleDescription(coreDone);
    await page.waitForLoadState("networkidle");

    await clickAndSave(page, tick);
    await expect(dialog(page)).toHaveCount(0);
    await expect(tick).toBeChecked();
    await reload(page);
    await expect(tick).toBeChecked();

    // Unticking a core resource later never unticks the task, and a done task shows no hint.
    await openList(page, task);
    await clickAndSave(page, resourceTick(page, task, task.core[0]));
    await expect(resourceTick(page, task, task.core[0])).not.toBeChecked();
    await expect(tick).toBeChecked();
    await expect(hintOf(page, task)).toHaveCount(0);
    await reload(page);
    await expect(tick).toBeChecked();
    await expect(resourceTick(page, task, task.core[0])).not.toBeChecked();

    // Unticking the task never asks; the hint comes back.
    await clickAndSave(page, tick);
    await expect(dialog(page)).toHaveCount(0);
    await expect(tick).not.toBeChecked();
    await expect(hintOf(page, task)).toHaveText(hintText(total - 1, total));
    await clear(page, task);
  });

  test("a task without core resources never asks and shows no hint", async ({ page }) => {
    // Every roadmap task now has core picks except l1-1, which states.spec expects to stay unticked,
    // so this checks l1-1 without ticking it. The "never asks" rule for a task with no core
    // resources is covered in tests/unit/core-lock.test.ts (askBeforeDone with total 0).
    await gotoReady(page, "/roadmap");

    // l1-1 has learning resources but none is core: no hint, no description (not ticked here).
    await expect(hintOf(page, { id: "l1-1" })).toHaveCount(0);
    await expect(taskTick(page, { id: "l1-1" })).toHaveAccessibleDescription("");
    await expect(listToggle(page, { id: "l1-1" })).not.toContainText("core");
  });

  test("the hint and the dialog fit at 320 px, with no sideways scroll", async ({ page }, testInfo) => {
    // Opens the dialog and answers Not yet, so nothing is saved. l3-1 has four core resources (since 2026-12-10), l3-2 two.
    const task = forProject(testInfo, { id: "l3-1" }, { id: "l3-2" });
    await page.setViewportSize({ width: 320, height: 700 });
    await gotoReady(page, "/roadmap");
    await expectNoSidewaysScroll(page);
    const tick = taskTick(page, task);
    await expect(tick).not.toBeChecked();
    const hint = hintOf(page, task);
    await expect(hint).toHaveText(/^Finish the core resources first \(\d of [24] done\)$/);

    // Inside the text column.
    const text = await taskRow(page, task).locator(":scope > .item-text").boundingBox();
    const box = await hint.boundingBox();
    expect(text && box).toBeTruthy();
    expect(box!.x).toBeGreaterThanOrEqual(text!.x);
    expect(box!.x + box!.width).toBeLessThanOrEqual(text!.x + text!.width + 1);

    await tick.click();
    await expect(dialog(page)).toBeVisible();
    await expectNoSidewaysScroll(page);
    const d = await dialog(page).boundingBox();
    expect(d).toBeTruthy();
    expect(d!.x).toBeGreaterThanOrEqual(0);
    expect(d!.x + d!.width).toBeLessThanOrEqual(320);
    // Below 768 px the buttons stack, full width, Not yet first.
    const [notYet, markDone] = await Promise.all([
      dialog(page).getByRole("button", { name: "Not yet" }).boundingBox(),
      dialog(page).getByRole("button", { name: "Mark done anyway" }).boundingBox(),
    ]);
    expect(notYet!.y).toBeLessThan(markDone!.y);
    expect(Math.abs(notYet!.width - markDone!.width)).toBeLessThanOrEqual(1);
    expect(notYet!.height).toBeGreaterThanOrEqual(44);
    await dialog(page).getByRole("button", { name: "Not yet" }).click();
    await expect(dialog(page)).toHaveCount(0);
    await expect(tick).not.toBeChecked();
    await expect(tick).toBeFocused();
    await expectNoSidewaysScroll(page);
  });
});
