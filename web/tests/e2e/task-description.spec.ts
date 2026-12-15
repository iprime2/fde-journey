// M15: short roadmap task titles with descriptions (design spec 17). A described task shows its
// short title, then the tag, then the description in full; the tick box keeps the short title as
// its name and is described by the description (then the core hint). The Roadmap search matches
// words that are only in a description. Read-only: nothing here saves.
import { expect, test } from "./fixtures";
import { expectNoSidewaysScroll, gotoReady } from "./helpers";

const L2_6_DESCRIPTION =
  "Write the NexusRAG one-page design doc: start with a use-case qualification check (clear user and pain, data available, cost of a wrong answer, measurable success), then the customer scenario, FAA dataset, success metrics, and a short pilot plan (baseline, success criteria, smallest useful deployment, risks and permissions, onboarding). Rehearse it as a mock discovery call";

test.describe("roadmap task descriptions", () => {
  test("a described task shows the short title, the tag and the description, and its tick box is described by it", async ({ page }) => {
    await gotoReady(page, "/roadmap");
    const row = page.locator("#item-l2-6");
    const box = row.getByRole("checkbox", { name: "Mark done: NexusRAG one-page design doc", exact: true });
    await expect(box).toBeVisible();
    await expect(row.getByText("FDE craft", { exact: true })).toBeVisible();

    const description = row.getByText(L2_6_DESCRIPTION, { exact: true });
    await expect(description).toBeVisible();
    // Not hidden from screen readers: it is content (17.5).
    await expect(description).not.toHaveAttribute("aria-hidden", "true");
    // The description first, then the core hint while it shows, in the order they are on screen.
    const descriptionId = await description.getAttribute("id");
    expect(descriptionId).toBeTruthy();
    const describedBy = (await box.getAttribute("aria-describedby"))?.split(" ") ?? [];
    expect(describedBy[0]).toBe(descriptionId);
    await expect(box).toHaveAccessibleDescription(new RegExp(`^${L2_6_DESCRIPTION.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}( Finish the core resources first \\(\\d+ of \\d+ done\\))?$`));

    // Order in the text column: title, tag, description (17.2). The tag line starts with the id (M17, 19.2).
    const order = await row.locator(":scope > .item-text").evaluate((el) => {
      const kids = [...el.children].map((c) => c.textContent ?? "");
      return [kids.findIndex((t) => t === "NexusRAG one-page design doc"), kids.findIndex((t) => t === "l2-6 · FDE craft"), kids.findIndex((t) => t.startsWith("Write the NexusRAG"))];
    });
    expect(order[0]).toBeGreaterThanOrEqual(0);
    expect(order[0]).toBeLessThan(order[1]);
    expect(order[1]).toBeLessThan(order[2]);

    // Other controls carry the short title, never the description.
    await expect(row.getByRole("button", { name: /^(Add|Edit) note/ }).first()).not.toHaveAccessibleName(/qualification/);
  });

  test("a task without a description is unchanged: no description line, the box not described by one", async ({ page }) => {
    await gotoReady(page, "/roadmap");
    const row = page.locator("#item-l2-5");
    await expect(row.locator(".task-description")).toHaveCount(0);
    const box = row.getByRole("checkbox", { name: "Mark done: Build the NexusRAG retrieval prototype", exact: true });
    await expect(box).toBeVisible();
    await expect(box).not.toHaveAccessibleDescription(/Write the|qualification/);
  });

  test("search finds a task by a word only in its description, and the row stays readable at 320", async ({ page }) => {
    await gotoReady(page, "/roadmap");
    await page.getByRole("searchbox", { name: "Search this page" }).fill("qualification");
    await expect(page).toHaveURL(/\/roadmap\?q=qualification$/);
    await expect(page.getByRole("checkbox", { name: "Mark done: NexusRAG one-page design doc", exact: true })).toBeVisible();
    await expect(page.locator("#item-l2-6").getByText(L2_6_DESCRIPTION, { exact: true })).toBeVisible();
    await expect(page.getByRole("checkbox", { name: "Mark done: Embeddings and vector databases" })).toBeHidden();
    await expect(page.getByRole("status").filter({ hasText: /^\d+ items? shown$/ })).toHaveText("1 item shown");

    for (const width of [320, 1280]) {
      await page.setViewportSize({ width, height: 900 });
      await expectNoSidewaysScroll(page);
    }
  });
});
