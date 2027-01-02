// M24 (design spec 24.2 and 24.3): projects follow the roadmap. `l3-9` is retired into `l6-5`: no
// row on the Roadmap, Phase 3 counts 8 tasks (M25 added l3-2), and `l6-5` shows the description, `l3-9`'s learning
// resources after its own and a third lab. Each project task's meta line names its phases, and
// search finds them. Read-only: nothing here saves.
import type { Page } from "@playwright/test";
import { ALL_PHASES, expect, test } from "./fixtures";
import { expectNoSidewaysScroll, gotoReady } from "./helpers";

const L65_DESCRIPTION =
  "Portfolio v1 by 31 Jan, in the first week of this phase: public HTTPS deploy of NexusRAG, README, 2-minute demo and real eval numbers";
const card = (page: Page, key: string) => page.locator(`section[data-phase="${key}"]`);
const head = (page: Page, key: string) => card(page, key).locator(".card-head button[aria-expanded]");
const headCount = (page: Page, key: string) => card(page, key).locator(".card-head .type-num > [aria-hidden='true']");
const openResources = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem("fde-open-res") ?? "[]") as string[]);

test.describe("l3-9 retired into l6-5 on the Roadmap", () => {
  test("Phase 3 has no l3-9 row and counts 8; l6-5 carries its text, its resources after its own and a third lab", async ({ page }) => {
    await gotoReady(page, "/roadmap");
    await expect(page.locator("#item-l3-9")).toHaveCount(0);
    for (const id of ["lb3-9-1", "lb3-9-2"]) await expect(page.locator(`#item-${id}`)).toHaveCount(0);
    await expect(headCount(page, "phase-3")).toHaveText(/^\d+\/8$/);

    const task = page.locator("#item-l6-5");
    await expect(task.getByRole("checkbox", { name: "Mark done: Deploy NexusRAG or major components to AWS", exact: true })).toBeVisible();
    await expect(task.getByText(L65_DESCRIPTION, { exact: true })).toBeVisible();

    // The learning resources: l6-5's own three, then l3-9's two, numbered on.
    const toggle = task.getByRole("button", { name: /^Learning resources/ });
    if ((await toggle.getAttribute("aria-expanded")) === "false") await toggle.click();
    await expect(toggle).toHaveAttribute("aria-expanded", "true");
    const ids = await task.locator("li[id^='item-r']").evaluateAll((els) => els.map((el) => el.id));
    expect(ids).toEqual(["item-r6-5-1", "item-r6-5-2", "item-r6-5-3", "item-r3-9-1", "item-r3-9-2"]);
    await expect(page.locator("#item-r3-9-1").getByText("4.", { exact: true })).toBeVisible();
    await expect(toggle).toHaveAccessibleName(/^Learning resources \d+ of 5 done, \d+ of 2 core done$/);

    // The Labs group: the third lab is appended.
    const labs = task.getByRole("button", { name: /^Labs for / });
    if ((await labs.getAttribute("aria-expanded")) === "false") await labs.click();
    await expect(page.locator("#item-lb6-5-3").getByText("NexusRAG README with a 2-minute demo and real eval numbers", { exact: true })).toBeVisible();

    for (const width of [320, 1280]) {
      await page.setViewportSize({ width, height: 900 });
      await expectNoSidewaysScroll(page);
    }
  });

  test.describe("deep links", () => {
    test.use({ seedOpenPhases: false });

    test("#item-r3-9-1 opens Phase 6 and l6-5's resource list; #item-l3-9 opens nothing", async ({ page }) => {
      // Every card stored closed; the current one was already opened by itself on this device.
      await page.addInitScript(
        ({ all }) => {
          try {
            localStorage.setItem("fde-open-phases", "[]");
            localStorage.setItem("fde-open-phases-auto", JSON.stringify(all));
            localStorage.setItem("fde-open-res", "[]");
          } catch {
            // No storage on about:blank.
          }
        },
        { all: ALL_PHASES },
      );
      await gotoReady(page, "/roadmap#item-r3-9-1");
      await expect(head(page, "phase-6")).toHaveAttribute("aria-expanded", "true");
      await expect(page.locator("#item-r3-9-1")).toBeInViewport();
      await expect.poll(() => openResources(page)).toContain("l6-5");
      expect(await openResources(page)).not.toContain("l3-9");

      await page.goto("about:blank");
      await gotoReady(page, "/roadmap#item-l3-9");
      await expect(head(page, "phase-3")).toHaveAttribute("aria-expanded", "false");
      await expect(head(page, "phase-6")).toHaveAttribute("aria-expanded", "false");
    });
  });
});

test.describe("phase tags on project tasks", () => {
  test("each task's meta line names its phases, search finds them, and the page stays inside 320 px", async ({ page }) => {
    await gotoReady(page, "/projects");
    const meta = (id: string) => page.locator(`#item-${id}`);
    await expect(meta("p1-1").getByText("Phase 2", { exact: true })).toBeVisible();
    await expect(meta("p1-3").getByText("Phases 3 and 7", { exact: true })).toBeVisible();
    await expect(meta("p1-5").getByText("Phases 3, 5 and 7", { exact: true })).toBeVisible();
    await expect(meta("p2-5").getByText("Phases 5 and 7", { exact: true })).toBeVisible();
    await expect(meta("p3-1").getByText("Phase 7", { exact: true })).toBeVisible();
    // M30 (design spec 27): Project 4, and the steps Phase 10 adds to Projects 1 and 2.
    for (const id of ["p1-7", "p1-8", "p2-8", "p4-1", "p4-6"]) await expect(meta(id).getByText("Phase 10", { exact: true }), id).toBeVisible();
    // M39 (design spec 31): the optional Projects 5 and 6 belong to Phase 12.
    for (const id of ["p5-1", "p6-6"]) await expect(meta(id).getByText("Phase 12", { exact: true }), id).toBeVisible();

    await page.getByRole("searchbox", { name: "Search this page" }).fill("Phases 3, 5 and 7");
    await expect(page.locator("li[id^='item-p']").filter({ visible: true })).toHaveCount(1);
    await expect(meta("p1-5")).toBeVisible();

    for (const width of [320, 1280]) {
      await page.setViewportSize({ width, height: 900 });
      await expectNoSidewaysScroll(page);
    }
  });
});

test.describe("optional projects (M39, design spec 31)", () => {
  test.use({ seedOpenCards: false });

  test("Projects 5 and 6 say Optional, stay closed on a first visit, and open to their note", async ({ page }) => {
    await gotoReady(page, "/projects");
    const note = "Optional, not counted in your project or roadmap progress. Applications and exams come first; do any step, any time, or skip it.";
    // One card is open, and it is a required project: not simply every card closed.
    const openHeads = page.locator('section[data-open-card] > .card-head h2 > button[aria-expanded="true"]');
    await expect(openHeads).toHaveCount(1);
    await expect(openHeads).toHaveText(/Project [1-4] —/);
    for (const key of ["proj-4", "proj-5"]) {
      const c = page.locator(`section[data-open-card="${key}"]`);
      const button = c.locator(":scope > .card-head h2 > button");
      await expect(button, key).toHaveAttribute("aria-expanded", "false");
      await expect(button, key).toHaveAccessibleDescription(/ Optional 0 of 6 done$/);
      await button.focus();
      await page.keyboard.press("Enter");
      await expect(c.getByText(note), key).toBeVisible();
    }
    await expect(page.locator("section[data-open-card='proj-0']").getByText("Optional", { exact: true })).toHaveCount(0);
    for (const width of [320, 390, 1280]) {
      await page.setViewportSize({ width, height: 900 });
      await expectNoSidewaysScroll(page);
    }
  });
});
