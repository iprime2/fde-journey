// M18 and M19 (design spec 20): every Lab-tagged roadmap task shows a Labs group under its learning
// resources, "Labs a/b" over one row per lab, each with its own tick, note, In progress and star.
// Ticking a lab never ticks the task. A lab's link shows only where content/labs.ts gives one
// (l2-5's first lab). M20: the group is a disclosure, closed by default and remembered per task on
// the device ("fde-open-labs"); a search matching a lab opens it, and so does a link to a lab's row. Desktop ticks l2-8's labs and phone l5-2's, because both projects share one
// database and run at the same time; the failed-save test uses l3-3 and l4-9 (it saves nothing, but
// tests in a file run in parallel). No other test ticks these labs or these tasks.
import type { Page, Response } from "@playwright/test";
import { expect, test } from "./fixtures";
import { expectNoSidewaysScroll, failSaves, forProject, gotoReady } from "./helpers";

const L25_TASK = "Build the NexusRAG retrieval prototype";
const L25_LAB1 = "Lab 01: RAG with Qdrant, answered by Claude or DeepSeek";
const L25_URL = "https://github.com/iprime2/ai-engineering-labs/tree/main/labs/01-rag-deepseek-qdrant";

interface LabTask {
  taskId: string;
  task: string;
  labs: [string, string];
}
const L28: LabTask = {
  taskId: "l2-8",
  task: "Add Langfuse tracing and a first RAGAS run to the retrieval prototype",
  labs: ["Trace the retrieval prototype in Langfuse", "First Ragas run: faithfulness, answer relevancy and context precision"],
};
const L52: LabTask = {
  taskId: "l5-2",
  task: "Incident investigation and root-cause analysis",
  labs: ["Investigate a staged incident and name the root cause", "Write a postmortem from the agent's findings"],
};

const labRow = (page: Page, taskId: string, n: number) => page.locator(`#item-lb${taskId.slice(1)}-${n}`);
/** The task's own tick box (not a resource's, not a lab's). */
const taskTick = (page: Page, taskId: string) => page.locator(`#item-${taskId} > .tick-cell`).getByRole("checkbox");
const labTick = (page: Page, name: string) => page.getByRole("checkbox", { name: `Mark done: ${name}`, exact: true });
/** The Labs group's list, named "Labs for {task title} 1 of 2 done". */
const labList = (page: Page, task: string) => page.getByRole("list", { name: new RegExp(`^Labs for ${task} \\d+ of \\d+ done$`) });
/** The group's disclosure button, named as its list is (M20). */
const labsToggle = (page: Page, taskId: string) => page.locator(`#item-${taskId}`).getByRole("button", { name: /^Labs for / });
/** The group's visible count, "1/2" (the words "1 of 2 done" are for screen readers); shown with the group closed. */
const labCount = (page: Page, taskId: string) => labsToggle(page, taskId).locator(".type-num > [aria-hidden='true']");
const storedOpenLabs = (page: Page) => page.evaluate(() => localStorage.getItem("fde-open-labs"));

/** Opens the task's Labs group if it is closed (closed by default, M20). */
async function openLabs(page: Page, taskId: string) {
  const toggle = labsToggle(page, taskId);
  if ((await toggle.getAttribute("aria-expanded")) === "false") await toggle.click();
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
}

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

/** Unticks whichever of these labs are ticked, and waits until each save has answered. */
async function untickLabs(page: Page, names: readonly string[]) {
  const ticked: string[] = [];
  for (const name of names) if (await labTick(page, name).isChecked()) ticked.push(name);
  if (ticked.length === 0) return;
  const answered = savesAnswered(page, ticked.length);
  for (const name of ticked) {
    await labTick(page, name).click();
    await expect(labTick(page, name)).not.toBeChecked();
  }
  expect(await answered).toEqual(ticked.map(() => true));
}

test.describe("Labs group on a Lab task", () => {
  test("shows under the resources with the list closed, one row per lab with its id, and a link only where the content has one", async ({ page }) => {
    await gotoReady(page, "/roadmap");
    await expect(page.locator("#item-l2-5").getByRole("button", { name: /^Learning resources/ })).toHaveAttribute("aria-expanded", "false");
    await openLabs(page, "l2-5");
    await openLabs(page, "l2-8");
    // Named after its task, with the count; three rows, each with its own id.
    const l25 = labList(page, L25_TASK);
    await expect(l25).toBeVisible();
    await expect(l25.getByRole("listitem")).toHaveCount(3);
    await expect(labCount(page, "l2-5")).toHaveText(/^\d\/3$/);
    for (const n of [1, 2, 3]) await expect(labRow(page, "l2-5", n).getByRole("button", { name: `Copy item id lb2-5-${n}` })).toBeVisible();
    // The first lab's link opens in a new tab; the others have none.
    const link = labRow(page, "l2-5", 1).getByRole("link", { name: new RegExp(`^${L25_LAB1}`) });
    await expect(link).toHaveAttribute("href", L25_URL);
    await expect(link).toHaveAttribute("target", "_blank");
    for (const n of [2, 3]) await expect(labRow(page, "l2-5", n).getByRole("link")).toHaveCount(0);

    // The controls carry the lab's own title.
    await expect(labTick(page, L28.labs[1])).toBeVisible();
    await expect(labRow(page, "l2-8", 2).getByRole("button", { name: `Star: ${L28.labs[1]}` })).toBeVisible();

    // A task that isn't a lab has no Labs group, and the retired one-lab id (M18) is gone.
    await expect(page.locator("#item-l2-6").getByRole("list", { name: /^Labs for / })).toHaveCount(0);
    await expect(page.locator("#item-lb2-5")).toHaveCount(0);
    await expectNoSidewaysScroll(page);
  });

  test("ticking a lab moves its count, leaves the task and the other lab unticked, and survives a reload", async ({ page }, testInfo) => {
    const t = forProject(testInfo, L28, L52);
    const [first, second] = t.labs;
    await gotoReady(page, "/roadmap");
    await openLabs(page, t.taskId);
    // Whatever an earlier (retried) run left.
    await untickLabs(page, t.labs);
    await expect(labCount(page, t.taskId)).toHaveText("0/2");
    const taskBefore = await taskTick(page, t.taskId).isChecked();
    const resources = page.locator(`#item-${t.taskId}`).getByRole("button", { name: /^Learning resources/ });
    const resourcesBefore = (await resources.textContent()) ?? "";

    const answered = savesAnswered(page, 1);
    await labTick(page, first).click();
    await expect(labTick(page, first)).toBeChecked();
    await expect(labCount(page, t.taskId)).toHaveText("1/2");
    await expect(labList(page, t.task)).toHaveAccessibleName(`Labs for ${t.task} 1 of 2 done`);
    await expect(labTick(page, second)).not.toBeChecked();
    await expect(taskTick(page, t.taskId)).toBeChecked({ checked: taskBefore });
    // No soft-lock question: that is for the task's own tick only.
    await expect(page.getByRole("dialog")).toHaveCount(0);
    // The resource count and bar don't move, before the reload either.
    await expect(resources).toHaveText(resourcesBefore);
    expect(await answered).toEqual([true]);

    await page.reload();
    await page.waitForLoadState("networkidle");
    // Still open: remembered on the device.
    await expect(labsToggle(page, t.taskId)).toHaveAttribute("aria-expanded", "true");
    await expect(labTick(page, first)).toBeChecked();
    await expect(labTick(page, second)).not.toBeChecked();
    await expect(labCount(page, t.taskId)).toHaveText("1/2");
    await expect(taskTick(page, t.taskId)).toBeChecked({ checked: taskBefore });
    // The resource count and bar don't move.
    await expect(resources).toHaveText(resourcesBefore);

    // Searching a lab's id finds it with its task, not its sibling; the task's list stays closed.
    const search = page.getByRole("searchbox", { name: "Search this page" });
    await search.fill(`lb${t.taskId.slice(1)}-1`);
    await expect(labRow(page, t.taskId, 1)).toBeVisible();
    await expect(labRow(page, t.taskId, 2)).toBeHidden();
    await expect(page.locator(`#item-${t.taskId}`)).toBeVisible();
    await expect(page.locator("#item-l1-1")).toBeHidden();
    await expect(resources).toHaveAttribute("aria-expanded", "false");
    await search.fill("");

    // Both ticked: under "Not done" the task (not ticked) still shows, and its whole Labs group hides.
    if (!taskBefore) {
      const both = savesAnswered(page, 1);
      await labTick(page, second).click();
      await expect(labCount(page, t.taskId)).toHaveText("2/2");
      expect(await both).toEqual([true]);
      // Both ticked: the check mark follows the count.
      await expect(labsToggle(page, t.taskId).locator("svg")).toBeVisible();
      await page.getByRole("combobox", { name: "Show" }).selectOption({ label: "Not done" });
      await expect(taskTick(page, t.taskId)).toBeVisible();
      await expect(labList(page, t.task)).toBeHidden();
      // The whole group hides, its button too.
      await expect(labsToggle(page, t.taskId)).toBeHidden();
      await page.getByRole("combobox", { name: "Show" }).selectOption({ label: "All items" });
      await expect(labList(page, t.task)).toBeVisible();
    }

    // Leave it as found.
    await untickLabs(page, t.labs);
    await expect(labCount(page, t.taskId)).toHaveText("0/2");
  });
});

test.describe("Labs group as a disclosure (M20)", () => {
  // Read-only: nothing here saves. Each test starts with nothing stored on the device.
  test("is closed by default, opens on click and from the keyboard, and stays open after a reload", async ({ page }) => {
    await gotoReady(page, "/roadmap");
    const toggle = labsToggle(page, "l2-5");
    const row = labRow(page, "l2-5", 2);
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    await expect(toggle).toHaveAccessibleName(new RegExp(`^Labs for ${L25_TASK} \\d of 3 done$`));
    await expect(labCount(page, "l2-5")).toHaveText(/^\d\/3$/);
    await expect(row).toBeHidden();
    // Every other group is closed too, and its own resource list is untouched.
    await expect(labsToggle(page, "l2-8")).toHaveAttribute("aria-expanded", "false");
    await expect(page.locator("#item-l2-5").getByRole("button", { name: /^Learning resources/ })).toHaveAttribute("aria-expanded", "false");
    // A 44 px target, like the Learning resources button.
    expect((await toggle.boundingBox())!.height).toBeGreaterThanOrEqual(44);

    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-expanded", "true");
    await expect(row).toBeVisible();
    await expect(labList(page, L25_TASK)).toBeVisible();
    await expect.poll(() => storedOpenLabs(page)).toBe('["l2-5"]');
    // Its own key: the resource lists' key is left alone.
    expect(await page.evaluate(() => localStorage.getItem("fde-open-res"))).toBeNull();

    await page.reload();
    await page.waitForLoadState("networkidle");
    await expect(labsToggle(page, "l2-5")).toHaveAttribute("aria-expanded", "true");
    await expect(row).toBeVisible();

    // The keyboard closes it again, and focus stays on the button.
    await labsToggle(page, "l2-5").focus();
    await page.keyboard.press("Enter");
    await expect(labsToggle(page, "l2-5")).toHaveAttribute("aria-expanded", "false");
    await expect(row).toBeHidden();
    await expect(labsToggle(page, "l2-5")).toBeFocused();
    await expect.poll(() => storedOpenLabs(page)).toBe("[]");
    await expectNoSidewaysScroll(page);
  });

  test("opens while a search matches a lab, without opening the resource list, and closes when it is cleared", async ({ page }) => {
    await gotoReady(page, "/roadmap");
    const search = page.getByRole("searchbox", { name: "Search this page" });
    await search.fill("compared with lab 01");
    await expect(labsToggle(page, "l2-5")).toHaveAttribute("aria-expanded", "true");
    await expect(labRow(page, "l2-5", 2)).toBeVisible();
    await expect(labRow(page, "l2-5", 1)).toBeHidden();
    await expect(page.locator("#item-l2-5").getByRole("button", { name: /^Learning resources/ })).toHaveAttribute("aria-expanded", "false");
    // A search is not a choice: nothing is stored, and clearing it closes the group again.
    expect(await storedOpenLabs(page)).toBeNull();
    await search.fill("");
    await expect(labsToggle(page, "l2-5")).toHaveAttribute("aria-expanded", "false");

    // A search that finds the task but none of its labs (its id: "lb2-5-1" doesn't contain "l2-5")
    // hides the whole group, its button too.
    await search.fill("l2-5");
    await expect(page.locator("#item-l2-5")).toBeVisible();
    await expect(labsToggle(page, "l2-5")).toBeHidden();
    // The task's title is in each lab's search text, so it finds all three, with the group open.
    await search.fill(L25_TASK.toLowerCase());
    await expect(labsToggle(page, "l2-5")).toHaveAttribute("aria-expanded", "true");
    for (const n of [1, 2, 3]) await expect(labRow(page, "l2-5", n)).toBeVisible();
  });

  test("\"Labs only\" opens every group, as it opens their resource lists", async ({ page }) => {
    await gotoReady(page, "/roadmap?tag=lab");
    await expect(labsToggle(page, "l2-5")).toHaveAttribute("aria-expanded", "true");
    await expect(labRow(page, "l2-5", 1)).toBeVisible();
    // The person can still close it while the filter is on.
    await labsToggle(page, "l2-5").click();
    await expect(labsToggle(page, "l2-5")).toHaveAttribute("aria-expanded", "false");
    await expect(labRow(page, "l2-5", 1)).toBeHidden();
  });

  test("\"Not done\" alone leaves the groups closed; a search on top opens a matching one", async ({ page }) => {
    await gotoReady(page, "/roadmap?status=open");
    await expect(labsToggle(page, "l2-5")).toHaveAttribute("aria-expanded", "false");
    await expect(labRow(page, "l2-5", 1)).toBeHidden();
    await gotoReady(page, "/roadmap?status=open&q=lb2-5-2");
    await expect(labsToggle(page, "l2-5")).toHaveAttribute("aria-expanded", "true");
    await expect(labRow(page, "l2-5", 2)).toBeVisible();
  });

  test("a link to a lab's row opens its group, stores it as open and shows the row", async ({ page }) => {
    await gotoReady(page, "/roadmap#item-lb2-5-3");
    await expect(labsToggle(page, "l2-5")).toHaveAttribute("aria-expanded", "true");
    await expect(labRow(page, "l2-5", 3)).toBeVisible();
    await expect(labRow(page, "l2-5", 3)).toBeInViewport();
    await expect.poll(() => storedOpenLabs(page)).toBe('["l2-5"]');
    // The other groups stay closed.
    await expect(labsToggle(page, "l2-8")).toHaveAttribute("aria-expanded", "false");
  });
});

test.describe("Labs group, when a save fails", () => {
  // The test cuts the save request, so the browser logs the failed request on purpose.
  test.use({ allowedConsoleErrors: [/Failed to load resource: net::ERR_FAILED/] });

  test("the box and the count go back", async ({ page }, testInfo) => {
    const t = forProject(
      testInfo,
      { taskId: "l3-3", lab: "Documents in PostgreSQL, chunks in Qdrant with a tenant payload" },
      { taskId: "l4-9", lab: "Write 10 agent tasks with expected outcomes" },
    );
    await gotoReady(page, "/roadmap");
    await openLabs(page, t.taskId);
    await expect(labCount(page, t.taskId)).toHaveText("0/2");

    const restore = await failSaves(page, "/roadmap");
    await labTick(page, t.lab).click();
    await expect(labRow(page, t.taskId, 1).getByText("Couldn't save this tick.")).toBeVisible();
    await expect(labTick(page, t.lab)).not.toBeChecked();
    await expect(labCount(page, t.taskId)).toHaveText("0/2");
    await restore();
  });
});
