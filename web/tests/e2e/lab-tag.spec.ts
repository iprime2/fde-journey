// M16: a "Lab" chip on roadmap tasks whose result runs (design spec 18). The chip sits on the row's
// chip line, after the tag and before the description; tasks that aren't labs have no chip line.
// Searching "lab" lists every lab task. Read-only: nothing here saves.
import { expect, test } from "./fixtures";
import { expectNoSidewaysScroll, gotoReady } from "./helpers";

const LAB_TITLES = {
  "l1-5": "Build a multi-provider LLM playground",
  "l1-7": "Structured-extraction test",
  "l3-7": "Portfolio v1: public deploy",
  "l8-3": "Publish reproducible benchmark results",
};
const LAB_COUNT = 27;

test.describe("lab tag on roadmap tasks", () => {
  test("a lab task shows the Lab chip after its tag; other tasks have none", async ({ page }) => {
    await gotoReady(page, "/roadmap");
    // The row's own text column: a task's resource list sits inside the row too.
    const text = (id: string) => page.locator(`#item-${id} > .item-text`);

    for (const [id, title] of Object.entries(LAB_TITLES)) {
      await expect(page.locator(`#item-${id}`).getByRole("checkbox", { name: `Mark done: ${title}`, exact: true })).toBeVisible();
      await expect(text(id).getByText("Lab", { exact: true }), id).toBeVisible();
    }
    for (const id of ["l1-1", "l2-6"]) await expect(text(id).getByText("Lab", { exact: true }), id).toHaveCount(0);

    // Order in the text column: title, tag, chip line, description (18.2), on a described lab.
    const order = await text("l1-7").evaluate((el) => {
      const kids = [...el.children].map((c) => c.textContent ?? "");
      return [
        kids.indexOf("Structured-extraction test"),
        kids.indexOf("Evaluation"),
        kids.indexOf("Lab"),
        kids.findIndex((t) => t.startsWith("Build a structured-extraction test")),
      ];
    });
    expect(order[0]).toBeGreaterThanOrEqual(0);
    for (let k = 1; k < order.length; k++) expect(order[k - 1], `order ${k}`).toBeLessThan(order[k]);
  });

  test("searching \"lab\" lists every lab task, and the page stays inside 320 px", async ({ page }) => {
    await gotoReady(page, "/roadmap");
    await page.getByRole("searchbox", { name: "Search this page" }).fill("lab");
    await expect(page).toHaveURL(/\/roadmap\?q=lab$/);
    const labRows = page.locator("li[id^='item-l']").filter({ has: page.locator(":scope > .item-text").getByText("Lab", { exact: true }) });
    await expect(labRows).toHaveCount(LAB_COUNT);
    for (const row of await labRows.all()) await expect(row).toBeVisible();
    // Search matches inside words too ("available", "labs"), so a few other tasks show; this one has no "lab" anywhere.
    await expect(page.getByRole("checkbox", { name: "Mark done: Embeddings and vector databases", exact: true })).toBeHidden();

    for (const width of [320, 1280]) {
      await page.setViewportSize({ width, height: 900 });
      await expectNoSidewaysScroll(page);
    }
  });
});
