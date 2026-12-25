// M31 (design spec 28): a large roadmap task shows its ordered parts (content/parts.ts), closed on
// every load, above its learning resources. Text only. Read-only: nothing here saves.
import { expect, test } from "./fixtures";
import { boxOf, expectNoSidewaysScroll, gotoReady } from "./helpers";

const TITLES = [
  "Part 1: Evaluation baseline (measure)",
  "Part 2: Outdated documents in RAG: cancel and restore (fix what you found)",
  "Part 3: Can you trust your score? Recall by page versus by sentence (check the score)",
];

test("only l3-5 has Parts: closed first, opened from the keyboard, three parts in order", async ({ page }) => {
  await gotoReady(page, "/roadmap");
  const all = page.locator("details").filter({ has: page.locator("summary", { hasText: /^›?\s*Parts \(/ }) });
  await expect(all).toHaveCount(1);
  const parts = page.locator("#item-l3-5 > details");
  await expect(parts).toHaveCount(1);
  const summary = parts.locator("summary");
  const list = parts.locator("ol");
  await expect(summary).toBeVisible();
  await expect(list).toBeHidden();
  await expect(summary).toHaveAccessibleName("Parts (3, in order) for Run the evaluation set automatically on every change (small CI check)");
  expect((await boxOf(summary)).height).toBeGreaterThanOrEqual(44);

  // Above Learning resources, starting at the same left edge, and not overlapping it.
  const resources = page.locator("#item-l3-5").getByRole("button", { name: /^Learning resources/ });
  const [s, r] = [await boxOf(summary), await boxOf(resources)];
  expect(Math.abs(s.x - r.x)).toBeLessThanOrEqual(1);
  expect(s.y + s.height).toBeLessThanOrEqual(r.y + 0.5);

  // The keyboard reaches it just before Learning resources, with the focus ring.
  await resources.focus();
  await page.keyboard.press("Shift+Tab");
  await expect(summary).toBeFocused();
  expect(await summary.evaluate((el) => getComputedStyle(el).outlineStyle)).toBe("solid");
  await page.keyboard.press("Enter");
  await expect(list).toBeVisible();

  const items = list.locator(":scope > li");
  await expect(items).toHaveCount(3);
  for (const [i, title] of TITLES.entries()) await expect(items.nth(i).locator("p").first()).toHaveText(title);
  await expect(items.nth(0).locator("ul")).toHaveCount(0);
  await expect(items.nth(0).getByText("Why:")).toHaveCount(0);
  for (const i of [1, 2]) await expect(items.nth(i).locator("ul > li")).toHaveCount(5);
  await expect(items.nth(1).getByText("lb3-5-3 · Cancel an outdated document, run the evaluation again and compare it with the baseline", { exact: true })).toBeVisible();
  await expect(items.nth(2).getByText("r3-5-6 · Context Precision", { exact: true })).toBeVisible();
  // Text only: nothing to tick or follow.
  await expect(list.locator("input, a, button")).toHaveCount(0);
  await expectNoSidewaysScroll(page);

  await page.keyboard.press("Enter");
  await expect(list).toBeHidden();
});
