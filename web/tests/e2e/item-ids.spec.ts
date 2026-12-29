// M17 (design spec 19): every row shows its item id at the start of its meta line, as a small
// button that copies it. Copying never ticks the row or opens a disclosure; "Copied" shows for
// 2 seconds and a polite live region says "Copied {id}". Search matches ids. Nothing here saves;
// the rows these tests click are ones no other test ticks, different on desktop and phone.
import type { BrowserContext, Locator, Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import { boxOf, expectNoSidewaysScroll, forProject, gotoReady } from "./helpers";

const copyButton = (scope: Page | Locator, id: string) => scope.getByRole("button", { name: `Copy item id ${id}`, exact: true });
/** The row's own meta line (a task's resource list sits inside the row too). */
const metaLine = (page: Page, id: string) => page.locator(`#item-${id} > .item-text > span:has(> button[data-item-id])`);
const ownTick = (page: Page, id: string) => page.locator(`#item-${id} > .tick-cell > input`);
/** The app's one live region for copied ids. */
const copyStatus = (page: Page) => page.locator("[data-copy-id-status]");
const search = (page: Page) => page.getByRole("searchbox", { name: "Search this page" });
const resourcesToggle = (page: Page, taskId: string) => page.locator(`#item-${taskId}`).getByRole("button", { name: /^Learning resources/ });

async function allowClipboard(context: BrowserContext) {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
}

test.describe("item ids on rows", () => {
  test("a roadmap task, a learning resource, a Scaler class, a course, a paper and a career milestone show their ids", async ({ page }) => {
    await gotoReady(page, "/roadmap");
    // A task: the id first, then " · " and the tag.
    await expect(copyButton(page, "l2-6")).toHaveText("l2-6");
    await expect(metaLine(page, "l2-6")).toHaveText(/^l2-6 · \S/);
    // A learning resource, once its list is open.
    await expect(copyButton(page, "r1-1-3")).toBeHidden();
    await resourcesToggle(page, "l1-1").click();
    await expect(copyButton(page, "r1-1-3")).toBeVisible();
    await expect(copyButton(page, "r1-1-3")).toHaveText("r1-1-3");
    await expect(metaLine(page, "r1-1-3")).toHaveText(/^r1-1-3 · \S/);

    // A Scaler class: its module opens while a search matches inside it.
    await gotoReady(page, "/scaler?q=s2-3");
    await expect(copyButton(page, "s2-3")).toBeVisible();
    await expect(copyButton(page, "s2-3")).toHaveText("s2-3");

    await gotoReady(page, "/courses");
    await expect(copyButton(page.locator("#item-cr12"), "cr12")).toHaveText("cr12");

    await gotoReady(page, "/reading");
    await expect(copyButton(page.locator("#item-pp1"), "pp1")).toHaveText("pp1");
    await expect(copyButton(page.locator("#item-bk1"), "bk1")).toHaveText("bk1");

    await gotoReady(page, "/career");
    await expect(copyButton(page.locator("#item-k1"), "k1")).toHaveText("k1");
    await expect(metaLine(page, "k1")).toHaveText(/^k1 · \S/);
    // The weekly notes have no id.
    await expect(page.getByRole("button", { name: /^Copy item id journal/ })).toHaveCount(0);
  });

  test("clicking an id copies it and says Copied, without ticking the row or opening its list", async ({ page, context }, testInfo) => {
    await allowClipboard(context);
    // Two tasks with learning resources, one per project (they run at the same time).
    const id = forProject(testInfo, "l6-1", "l6-2");
    await gotoReady(page, "/roadmap");
    const button = copyButton(page, id);
    const toggle = resourcesToggle(page, id);
    await expect(ownTick(page, id)).not.toBeChecked();
    await expect(toggle).toHaveAttribute("aria-expanded", "false");

    await button.click();
    await expect(button).toHaveText("Copied");
    // The name stays the same while "Copied" shows (19.3).
    await expect(button).toHaveAccessibleName(`Copy item id ${id}`);
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(id);
    await expect(copyStatus(page)).toHaveRole("status");
    await expect(copyStatus(page)).toHaveAttribute("aria-live", "polite");
    await expect(copyStatus(page)).toHaveText(`Copied ${id}`);
    await expect(ownTick(page, id)).not.toBeChecked();
    await expect(toggle).toHaveAttribute("aria-expanded", "false");

    // After 2 seconds the id shows again and the live region empties.
    await expect(button).toHaveText(id, { timeout: 4000 });
    await expect(copyStatus(page)).toHaveText("");
    await expect(ownTick(page, id)).not.toBeChecked();
  });

  test("a learning resource's id copies inside its open list and leaves the list open", async ({ page, context }, testInfo) => {
    await allowClipboard(context);
    const [taskId, id] = forProject(testInfo, ["l6-1", "r6-1-2"], ["l6-2", "r6-2-2"]);
    await gotoReady(page, "/roadmap");
    await resourcesToggle(page, taskId).click();
    await copyButton(page, id).click();
    await expect(copyButton(page, id)).toHaveText("Copied");
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(id);
    await expect(ownTick(page, id)).not.toBeChecked();
    await expect(resourcesToggle(page, taskId)).toHaveAttribute("aria-expanded", "true");
  });

  test("works from the keyboard, with a visible focus ring", async ({ page, context }, testInfo) => {
    await allowClipboard(context);
    const id = forProject(testInfo, "l3-5", "l8-1");
    await gotoReady(page, "/roadmap");
    // The id is the next stop after the row's tick box.
    await ownTick(page, id).focus();
    await page.keyboard.press("Tab");
    const button = copyButton(page, id);
    await expect(button).toBeFocused();
    const ring = await button.evaluate((el) => {
      const s = getComputedStyle(el);
      return { outline: s.outlineStyle, width: s.outlineWidth, underline: s.textDecorationLine };
    });
    expect(ring).toEqual({ outline: "solid", width: "2px", underline: "underline" });

    await page.keyboard.press("Enter");
    await expect(button).toHaveText("Copied");
    await expect(copyStatus(page)).toHaveText(`Copied ${id}`);
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(id);
    await expect(button).toBeFocused();
    await expect(ownTick(page, id)).not.toBeChecked();

    // Space works too, once the id is back.
    await expect(button).toHaveText(id, { timeout: 4000 });
    await page.keyboard.press("Space");
    await expect(button).toHaveText("Copied");
    await expect(ownTick(page, id)).not.toBeChecked();
  });

  test("Copied doesn't stick after leaving the page within 2 seconds and coming back", async ({ page, context }, testInfo) => {
    // Next keeps a page it navigates away from mounted but hidden (React Activity); the reset
    // timer must start again when the page shows (code review of M17).
    await allowClipboard(context);
    const id = forProject(testInfo, "l7-1", "l7-2");
    await gotoReady(page, "/roadmap");
    const button = copyButton(page, id);
    await button.click();
    await expect(button).toHaveText("Copied");
    await page.getByRole("link", { name: "Home", exact: true }).first().click();
    await expect(page).toHaveURL(/\/home$|\/$/);
    await page.goBack();
    await expect(page).toHaveURL(/\/roadmap/);
    await expect(copyButton(page, id)).toHaveText(id, { timeout: 4000 });
  });

  test("says Couldn't copy when the clipboard refuses", async ({ page }, testInfo) => {
    await page.addInitScript(() => {
      Object.defineProperty(navigator, "clipboard", {
        configurable: true,
        value: { writeText: () => Promise.reject(new Error("refused")), readText: () => Promise.reject(new Error("refused")) },
      });
    });
    const id = forProject(testInfo, "k3", "k4");
    await gotoReady(page, "/career");
    const button = copyButton(page, id);
    await button.click();
    await expect(button).toHaveText("Couldn't copy");
    await expect(button).toHaveAccessibleName(`Copy item id ${id}`);
    await expect(copyStatus(page)).toHaveText(`Couldn't copy ${id}`);
    await expect(button).toHaveText(id, { timeout: 4000 });
    await expect(ownTick(page, id)).not.toBeChecked();
  });

  test("the id's target is at least 24 by 24 px and keeps the meta line's height", async ({ page }) => {
    await gotoReady(page, "/career");
    // "k1" is the shortest kind of id. Its box hugs its text, so the text after it is spaced as after
    // any id; a layer over it widens the target (M34, design spec 29.6). So this asks what a pointer
    // hits at the corners of a 24 by 24 px square from the button's top left.
    const k1 = copyButton(page, "k1");
    await k1.scrollIntoViewIfNeeded();
    expect((await boxOf(k1)).height).toBeGreaterThanOrEqual(24);
    const hits = await k1.evaluate((el) => {
      const { left, top } = el.getBoundingClientRect();
      return [
        [0.5, 0.5],
        [23.5, 0.5],
        [0.5, 23.5],
        [23.5, 23.5],
      ].map(([x, y]) => document.elementFromPoint(left + x, top + y) === el);
    });
    expect(hits).toEqual([true, true, true, true]);
    // A one-line meta line is as tall as one line of small text (13 px at 1.45).
    await page.setViewportSize({ width: 1280, height: 900 });
    await gotoReady(page, "/roadmap");
    const line = await boxOf(metaLine(page, "l2-6"));
    expect(Math.round(line.height)).toBe(19);
  });

  test("searching an id finds its row; a resource's id shows it with its task", async ({ page }) => {
    await gotoReady(page, "/roadmap");
    await search(page).fill("l2-6");
    await expect(page).toHaveURL(/\/roadmap\?q=l2-6$/);
    // Task rows only: Lab rows' ids start with "item-lb" (M18).
    const shownTasks = page.locator("li[id^='item-l']:not([id^='item-lb'])").filter({ visible: true });
    await expect(shownTasks).toHaveCount(1);
    await expect(page.locator("#item-l2-6")).toBeVisible();

    await search(page).fill("r1-1-3");
    await expect(page.locator("#item-l1-1")).toBeVisible();
    await expect(page.locator("#item-r1-1-3")).toBeVisible();
    await expect(page.locator("#item-r1-1-2")).toBeHidden();

    await gotoReady(page, "/courses?q=cr12");
    await expect(page.locator("#item-cr12")).toBeVisible();
    await expect(page.locator("#item-cr13")).toBeHidden();
  });

  test("at 320 px the meta lines wrap and the page never scrolls sideways", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 800 });
    await gotoReady(page, "/roadmap");
    await resourcesToggle(page, "l1-1").click();
    await expect(copyButton(page, "r1-1-3")).toBeVisible();
    await expectNoSidewaysScroll(page);
    // Every visible meta line stays inside its row.
    const overflowing = await page.locator("li[id^='item-'] > .item-text").evaluateAll((els) =>
      els.filter((el) => el.getBoundingClientRect().width > 0 && el.scrollWidth > el.clientWidth).map((el) => el.parentElement?.id),
    );
    expect(overflowing).toEqual([]);
    for (const path of ["/courses", "/reading", "/career"]) {
      await gotoReady(page, path);
      await expectNoSidewaysScroll(page);
    }
  });
});
