// Responsive rules from design spec 3.4: gutters, the certification column and the text measure.
import { expect, test } from "./fixtures";
import { expectNoSidewaysScroll, gotoReady, isPhone, pageHeading } from "./helpers";

test.describe("responsive rules", () => {
  // One run is enough: these set their own sizes.
  test.beforeEach(() => test.skip(isPhone(test.info()), "sets its own screen sizes"));

  test("side gutters are 16 px on phones and 24 px from 768 px", async ({ page }) => {
    for (const [width, gutter] of [
      [390, "16px"],
      [768, "24px"],
    ] as const) {
      await page.setViewportSize({ width, height: 900 });
      await gotoReady(page, "/roadmap");
      await expect(page.locator("main#main")).toHaveCSS("padding-left", gutter);
      await expect(page.locator("main#main")).toHaveCSS("padding-right", gutter);
      await expectNoSidewaysScroll(page);
    }
  });

  test("certification cards are one column at every width", async ({ page }) => {
    const headings = page.getByRole("heading", { level: 2 });
    // One column since M34 (design spec 29.4), two from 1280 px before.
    for (const width of [768, 1024, 1280, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await gotoReady(page, "/certs");
      const [first, second] = [await headings.nth(0).boundingBox(), await headings.nth(1).boundingBox()];
      expect(second!.y, `${width} px`).toBeGreaterThan(first!.y + first!.height);
      expect(second!.x, `${width} px`).toBe(first!.x);
      await expectNoSidewaysScroll(page);
    }
  });

  test("descriptions are capped at 44em, not ch", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await gotoReady(page, "/roadmap");
    const description = pageHeading(page).locator("xpath=following-sibling::p").first();
    // 13 px text: 44em = 572 px (about 90 characters; design spec 29.6).
    await expect(description).toHaveCSS("max-width", "572px");
  });
});
