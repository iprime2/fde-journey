// M18 (design spec 20): every Lab-tagged roadmap task shows its own Lab row under its learning
// resources, with its own tick, note, In progress and star. Ticking it never ticks the task. The
// row's link shows only where content/labs.ts gives one (l2-5). Desktop ticks lb2-5 and phone
// ticks lb5-2, because both projects share one database and run at the same time; no other test
// ticks these or their tasks' resources.
import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import { expectNoSidewaysScroll, forProject, gotoReady } from "./helpers";

const L25_LAB = "Lab 01: RAG with Qdrant, answered by Claude or DeepSeek";
const L25_URL = "https://github.com/iprime2/ai-engineering-labs/tree/main/labs/01-rag-deepseek-qdrant";
const L28_TASK = "Add Langfuse tracing and a first RAGAS run to the retrieval prototype";
const L52_TASK = "Incident investigation and root-cause analysis";

const labRow = (page: Page, taskId: string) => page.locator(`#item-lb${taskId.slice(1)}`);
/** The task's own tick box (not a resource's, not its Lab row's). */
const taskTick = (page: Page, taskId: string) => page.locator(`#item-${taskId} > .tick-cell`).getByRole("checkbox");
const labTick = (page: Page, name: string) => page.getByRole("checkbox", { name: `Mark done: ${name}`, exact: true });

test.describe("Lab row on a Lab task", () => {
  test("shows under the resources with the list closed, with its id, and a link only where the content has one", async ({ page }) => {
    await gotoReady(page, "/roadmap");
    const l25 = labRow(page, "l2-5");
    await expect(l25).toBeVisible();
    await expect(page.locator("#item-l2-5").getByRole("button", { name: /^Learning resources/ })).toHaveAttribute("aria-expanded", "false");
    // The list is named after its task; the link opens in a new tab.
    await expect(page.getByRole("list", { name: "Lab for Build the NexusRAG retrieval prototype" })).toBeVisible();
    const link = l25.getByRole("link", { name: new RegExp(`^${L25_LAB}`) });
    await expect(link).toHaveAttribute("href", L25_URL);
    await expect(link).toHaveAttribute("target", "_blank");
    await expect(l25.getByRole("button", { name: "Copy item id lb2-5" })).toBeVisible();
    await expect(l25).toContainText("Done when it's built and runs");

    // A default Lab row: "Hands-on lab", no link; its controls carry the task's title.
    const l28 = labRow(page, "l2-8");
    await expect(l28.getByText("Hands-on lab", { exact: true })).toBeVisible();
    await expect(l28.getByRole("link")).toHaveCount(0);
    await expect(labTick(page, `Hands-on lab for ${L28_TASK}`)).toBeVisible();
    await expect(l28.getByRole("button", { name: `Star: Hands-on lab for ${L28_TASK}` })).toBeVisible();

    // A task that isn't a lab has no Lab row.
    await expect(page.locator("#item-lb2-6")).toHaveCount(0);
    await expectNoSidewaysScroll(page);
  });

  test("ticking the Lab row leaves the task unticked, and survives a reload", async ({ page }, testInfo) => {
    const { taskId, name } = forProject(testInfo, { taskId: "l2-5", name: L25_LAB }, { taskId: "l5-2", name: `Hands-on lab for ${L52_TASK}` });
    await gotoReady(page, "/roadmap");
    const tick = labTick(page, name);
    // Whatever an earlier (retried) run left.
    if (await tick.isChecked()) {
      await tick.click();
      await expect(tick).not.toBeChecked();
      await page.waitForLoadState("networkidle");
    }
    const taskBefore = await taskTick(page, taskId).isChecked();
    const resources = page.locator(`#item-${taskId}`).getByRole("button", { name: /^Learning resources/ });
    const resourcesBefore = (await resources.textContent()) ?? "";

    await tick.click();
    await expect(tick).toBeChecked();
    await expect(taskTick(page, taskId)).toBeChecked({ checked: taskBefore });
    // No soft-lock question: that is for the task's own tick only.
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await page.waitForLoadState("networkidle");

    await page.reload();
    await page.waitForLoadState("networkidle");
    await expect(labTick(page, name)).toBeChecked();
    await expect(taskTick(page, taskId)).toBeChecked({ checked: taskBefore });
    // The resource count and bar don't move.
    await expect(resources).toHaveText(resourcesBefore);
    if (taskId === "l2-5") await expect(labRow(page, taskId).getByRole("link", { name: new RegExp(`^${L25_LAB}`) })).toHaveAttribute("href", L25_URL);

    // Searching its id finds it with its task; the task's list stays closed.
    await page.getByRole("searchbox", { name: "Search this page" }).fill(`lb${taskId.slice(1)}`);
    await expect(labRow(page, taskId)).toBeVisible();
    await expect(page.locator(`#item-${taskId}`)).toBeVisible();
    await expect(page.locator("#item-l1-1")).toBeHidden();

    // Leave it as found.
    await page.getByRole("searchbox", { name: "Search this page" }).fill("");
    await labTick(page, name).click();
    await expect(labTick(page, name)).not.toBeChecked();
    await page.waitForLoadState("networkidle");
  });
});
