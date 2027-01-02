// M16: a "Lab" chip on roadmap tasks whose result runs (design spec 18). The chip sits on the row's
// chip line, after the tag and before the description; tasks that aren't labs have no chip line.
// Searching "lab" lists every lab task. M16b (design spec 18.5): the "Labs only" page filter, kept
// in the URL as ?tag=lab. Read-only: nothing here saves.
import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import { boxOf, expectNoSidewaysScroll, gotoReady, isPhone } from "./helpers";

const LAB_TITLES = {
  "l1-5": "Build a multi-provider LLM playground",
  "l1-7": "Structured-extraction test",
  "l6-5": "Deploy NexusRAG or major components to AWS",
  "l8-3": "Publish reproducible benchmark results",
};
const LAB_COUNT = 40; // 41 in LAB_TASKS (five added in M29, six in M30, two in M39); l3-9 retired (M24)
const TASK_COUNT = 77; // 80 stored (M39: optional Phase 12's two; M38: l6-7; M36: l4-13; M29: l7-7, l7-8 and the optional phase's three, which show too; M30: Phase 10's six); l7-5 and l9-6 retired (M23), l3-9 (M24); l3-2 added (M25)
const FILTER_LABEL = "Filter by task type";
/** A task that isn't a lab, with no "lab" anywhere in its text. */
const NOT_A_LAB = "Embeddings and vector databases";

const taskFilter = (page: Page) => page.getByRole("combobox", { name: FILTER_LABEL });
/** Roadmap task rows: resource rows' ids start with "item-r" or "item-xr", Lab rows' with "item-lb" (M18). */
const TASK_ROWS = "li[id^='item-l']:not([id^='item-lb'])";
/** Shown roadmap task rows. */
const shownTasks = (page: Page) => page.locator(TASK_ROWS).filter({ visible: true });
/** The Lab chip in a row's own text column (a task's resource list sits inside the row too). */
const labChip = (page: Page) => page.locator(":scope > .item-text").getByText("Lab", { exact: true });
const tick = (page: Page, title: string) => page.getByRole("checkbox", { name: `Mark done: ${title}`, exact: true });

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

    // Order in the text column: title, tag, chip line, description (18.2), on a described lab. The
    // tag line starts with the id (M17, 19.2).
    const order = await text("l1-7").evaluate((el) => {
      const kids = [...el.children].map((c) => c.textContent ?? "");
      return [
        kids.indexOf("Structured-extraction test"),
        kids.indexOf("l1-7 · Evaluation"),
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
    const labRows = page.locator(TASK_ROWS).filter({ has: page.locator(":scope > .item-text").getByText("Lab", { exact: true }) });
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

test.describe("\"Labs only\" filter on the Roadmap", () => {
  test("shows just the 40 lab tasks, stays in the address through a reload, and combines with the status filter", async ({ page }) => {
    await gotoReady(page, "/roadmap");
    const filter = taskFilter(page);
    await expect(filter).toHaveValue("");
    await expect(filter.locator("option")).toHaveText(["All tasks", "Labs only"]);
    await expect(shownTasks(page)).toHaveCount(TASK_COUNT);

    await filter.selectOption({ label: "Labs only" });
    await expect(page).toHaveURL("/roadmap?tag=lab");
    await expect(shownTasks(page)).toHaveCount(LAB_COUNT);
    await expect(tick(page, NOT_A_LAB)).toBeHidden();
    for (const title of Object.values(LAB_TITLES)) await expect(tick(page, title)).toBeVisible();
    // Every shown task carries the Lab chip; the chip itself is unchanged.
    await expect(shownTasks(page).filter({ has: labChip(page) })).toHaveCount(LAB_COUNT);
    // Phase cards with no lab hide; Phase 8 shows only l8-3.
    const phase8 = page.locator("section", { has: page.getByRole("heading", { level: 2, name: /^Phase 8 · / }) });
    await expect(phase8.locator(TASK_ROWS).filter({ visible: true })).toHaveCount(1);
    await expect(phase8.locator("#item-l8-3")).toBeVisible();

    await page.reload();
    await page.waitForLoadState("networkidle");
    await expect(taskFilter(page)).toHaveValue("lab");
    await expect(shownTasks(page)).toHaveCount(LAB_COUNT);
    await expect(tick(page, NOT_A_LAB)).toBeHidden();

    // With "Not done": nothing is ticked in this read-only view, so still every lab.
    await page.getByRole("combobox", { name: "Show" }).selectOption({ label: "Not done" });
    await expect(page).toHaveURL("/roadmap?tag=lab&status=open");
    await expect(shownTasks(page)).toHaveCount(LAB_COUNT);

    await taskFilter(page).selectOption({ label: "All tasks" });
    await expect(page).toHaveURL("/roadmap?status=open");
    await expect(tick(page, NOT_A_LAB)).toBeVisible();
  });

  test("combines with search; \"Clear search and filter\" puts it back to All tasks", async ({ page }) => {
    await gotoReady(page, "/roadmap?tag=lab");
    const search = page.getByRole("searchbox", { name: "Search this page" });
    await search.fill("evaluation");
    await expect(page).toHaveURL("/roadmap?tag=lab&q=evaluation");
    await expect(tick(page, LAB_TITLES["l1-7"])).toBeVisible();
    // Only labs: no shown task lacks the chip.
    await expect(shownTasks(page).filter({ hasNot: labChip(page) })).toHaveCount(0);

    await search.fill("no roadmap task has this");
    await expect(page.getByText("Nothing matches this search or filter.")).toBeVisible();
    await expect(shownTasks(page)).toHaveCount(0);
    await page.getByRole("button", { name: "Clear search and filter" }).click();
    await expect(search).toBeFocused();
    await expect(search).toHaveValue("");
    await expect(taskFilter(page)).toHaveValue("");
    await expect(page).toHaveURL("/roadmap");
    await expect(shownTasks(page)).toHaveCount(TASK_COUNT);
    await expect(tick(page, NOT_A_LAB)).toBeVisible();
  });

  test("shares a row below 768 px (with Show at 320, with Collapse all at 390) and sits in the one row from 768 px", async ({ page }) => {
    // M22 (design spec 22.4): the filter no longer takes a full row of its own below 768 px; it grows
    // to fill a row it shares, so the sticky toolbar stays two rows tall at 390 px.
    test.skip(isPhone(test.info()), "sets its own screen sizes");
    for (const width of [320, 390, 768, 1280]) {
      await page.setViewportSize({ width, height: 900 });
      await gotoReady(page, "/roadmap?tag=lab");
      await expectNoSidewaysScroll(page);
      const search = await boxOf(page.getByRole("searchbox", { name: "Search this page" }));
      const status = await boxOf(page.getByRole("combobox", { name: "Show" }));
      const filter = await boxOf(taskFilter(page));
      const button = await boxOf(page.getByRole("button", { name: /^(Collapse|Expand) all phases$/ }));
      expect(filter.height, `${width} px`).toBeGreaterThanOrEqual(44);
      const rowEnd = Math.round(Math.max(search.x + search.width, status.x + status.width));
      if (width === 320) {
        // Search / Show and the filter / the button.
        expect(status.y, `${width} px`).toBeGreaterThan(search.y);
        expect(filter.y, `${width} px`).toBe(status.y);
        expect(Math.round(filter.x + filter.width), `${width} px`).toBe(Math.round(search.x + search.width));
        expect(button.y, `${width} px`).toBeGreaterThan(filter.y);
        expect(Math.round(button.x), `${width} px`).toBe(Math.round(search.x));
      } else if (width < 768) {
        // Search and Show / the filter (growing) and the button.
        expect(status.y, `${width} px`).toBe(search.y);
        expect(filter.y, `${width} px`).toBeGreaterThan(search.y);
        expect(button.y, `${width} px`).toBe(filter.y);
        expect(Math.round(filter.x), `${width} px`).toBe(Math.round(search.x));
        expect(Math.round(button.x + button.width), `${width} px`).toBe(rowEnd);
        expect(filter.width, `${width} px`).toBeGreaterThan(120);
      } else {
        expect(filter.y, `${width} px`).toBe(search.y);
        expect(filter.y, `${width} px`).toBe(status.y);
        expect(button.y, `${width} px`).toBe(search.y);
      }
    }
  });
});
