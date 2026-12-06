// M6a (design spec 11; scope in docs/M6-DESIGN.md): admin-added content and in-app notifications.
// The made-up owner holds every permission, so it adds and publishes. Every title and link carries
// the project and attempt ("desktop-0"), so the two screen sizes (which run at the same time) and a
// retry never meet each other's items, and each test uses roadmap tasks no other test touches
// (l6-3 to l7-4). Published items stay for the rest of the run, so counts are read before and
// compared after, never assumed.
import type { Browser, Locator, Page, TestInfo } from "@playwright/test";
import { trackerContent } from "../../content/tracker-data";
import { SESSION_COOKIE, screenOf, signedSessionCookie } from "./auth";
import { AVATAR_ROUTE, TEST_AVATAR_PNG } from "./avatar";
import { expect, test } from "./fixtures";
import { expectNoSidewaysScroll, forProject, gotoReady, isPhone, pageHeading } from "./helpers";

const NOT_FOUND = "This page doesn't exist.";
/** The Content pages' description, instead of the admin privacy line (design spec 11.2, v0.9.1). */
const CONTENT_LINE = "Papers, books and learning resources added in the app. Learners' own notes and links are never shown here.";
/** The server's stale-tab message (lib/content-db.ts), shown above the buttons (design spec 11.4, v0.10.2). */
const CONFLICT_TEXT = "Someone changed this item after you opened it, so your edits weren't saved. Copy anything you need, then load their version.";
const PRIVACY_LINE = "Counts and dates only. Notes, links, Weekly notes and email addresses are never shown here.";

/** The Publish dialog's body: the lead, then the notification on its own line (design spec 11.4, v0.9.1). */
async function expectPublishBody(dialog: Locator, lead: string, notification: string, core: boolean) {
  const parts = dialog.locator("p");
  await expect(parts.nth(0)).toHaveText(lead);
  await expect(parts.nth(1)).toHaveText(notification);
  if (core) await expect(parts.nth(2)).toHaveText("It's core, so it counts in that task's core resources.");
  else await expect(parts).toHaveCount(2);
}

/** "desktop-0": this run's project and attempt, for unique titles and links. */
const tagOf = (testInfo: TestInfo) => `${screenOf(testInfo.project.name)}-${testInfo.retry}`;

const banner = (page: Page, text: string) => page.getByRole("status").filter({ hasText: text });
const field = (page: Page, name: string) => page.getByRole("textbox", { name, exact: true });
const taskTitle = (taskId: string) => {
  const [phase, task] = taskId.slice(1).split("-").map(Number);
  return trackerContent.phases.find((p) => p.n === phase)!.tasks[task - 1][0];
};

interface Fields {
  title: string;
  url: string;
  by: string;
  why: string;
}

async function fillDetails(page: Page, f: Fields) {
  await field(page, "Title").fill(f.title);
  await field(page, "Link").fill(f.url);
  await field(page, "By").fill(f.by);
  await field(page, "Why it's worth it").fill(f.why);
}

/** On /admin/content/new: a core learning resource under `taskId`. */
async function fillResource(page: Page, taskId: string, f: Fields) {
  await page.getByRole("radio", { name: "Learning resource" }).check();
  await page.getByRole("combobox", { name: "Roadmap task" }).selectOption(taskId);
  await fillDetails(page, f);
  await page.getByRole("combobox", { name: "Type" }).selectOption("article");
  await field(page, "Length").fill("20 min");
  await page.getByRole("combobox", { name: "Level" }).selectOption("beginner");
  await page.getByRole("radio", { name: "Core", exact: true }).check();
}

/** Publish (on the add or edit page), confirmed in its Dialog; returns the item's id. */
async function publish(page: Page, title: string): Promise<string> {
  await page.getByRole("button", { name: "Publish", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: `Publish “${title}”?` });
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: "Publish" }).click();
  await expect(banner(page, `Published. Everyone can see “${title}” now, and it's in their notifications.`)).toBeVisible();
  await expect(page).toHaveURL(/\/admin\/content\/x[a-z0-9-]+$/);
  return page.url().split("/").pop()!;
}

/**
 * Type into a field of an existing draft, Save draft, then wait for the form to show the save has
 * landed: "Save draft" is back (it reads "Saving…" meanwhile), enabled and not busy, and the field
 * holds what was saved. The form takes a fresh item's values when one arrives, so typing before
 * then could be overwritten: it also waits for the page's refresh after the save to finish (the
 * admin layout's own reads, such as the waiting-suggestions count, can make it land late).
 */
async function saveDraftWith(page: Page, name: string, value: string) {
  await field(page, name).fill(value);
  const save = page.getByRole("button", { name: "Save draft" });
  await save.click();
  await expect(save).toBeEnabled();
  await expect(save).not.toHaveAttribute("aria-busy");
  await page.waitForLoadState("networkidle");
  await expect(field(page, name)).toHaveValue(value);
}

/** On /admin/content/new: a book draft with everything publishing needs; returns its address. */
async function bookDraft(page: Page, title: string, url: string): Promise<string> {
  await gotoReady(page, "/admin/content/new");
  await page.getByRole("radio", { name: "Book" }).check();
  await fillDetails(page, { title, url, by: "Sam Example", why: "A made-up first reason." });
  await page.getByRole("button", { name: "Save draft" }).click();
  await expect(page).toHaveURL(/\/admin\/content\/xb\d+$/);
  await expect(banner(page, "Draft saved. Learners won't see it until you publish.")).toBeVisible();
  return page.url();
}

/** The task's resource list button and its counts: done, total, core done, core total. */
const listToggle = (page: Page, taskId: string) => page.locator(`#item-${taskId}`).getByRole("button", { name: /^Learning resources/ });
async function counts(toggle: Locator) {
  const shown = (await toggle.locator('[aria-hidden="true"]').allTextContents()).join(" ");
  const [done, total, coreDone, coreTotal] = [...shown.matchAll(/(\d+)\/(\d+)/g)].flatMap((m) => [Number(m[1]), Number(m[2])]);
  return { done, total, coreDone: coreDone ?? 0, coreTotal: coreTotal ?? 0 };
}
const listName = (c: { done: number; total: number; coreDone: number; coreTotal: number }) =>
  `Learning resources ${c.done} of ${c.total} done, ${c.coreDone} of ${c.coreTotal} core done`;

async function openList(toggle: Locator) {
  if ((await toggle.getAttribute("aria-expanded")) === "false") await toggle.click();
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
}

const newChip = (row: Locator) => row.getByText("New", { exact: true });

test.describe("admin content (the owner)", () => {
  test("a learning resource: draft, publish, then it shows under its task with the New chip and counts", async ({ page }, testInfo) => {
    const tag = tagOf(testInfo);
    const taskId = forProject(testInfo, "l6-3", "l6-4");
    const title = `Example Guide to Evals (${tag})`;
    await gotoReady(page, "/roadmap");
    const before = await counts(listToggle(page, taskId));

    // The Content tab, then "Add content".
    await gotoReady(page, "/admin/content");
    await expect(page).toHaveTitle("Content · Admin · FDE Journey");
    await expect(page.getByText(CONTENT_LINE).filter({ visible: true })).toBeVisible();
    await expect(page.getByText(PRIVACY_LINE).filter({ visible: true })).toHaveCount(0);
    await expect(page.getByRole("navigation", { name: "Admin pages" }).getByRole("link", { name: "Content" })).toHaveAttribute("aria-current", "page");
    await page.getByRole("link", { name: "Add content" }).click();
    await expect(pageHeading(page)).toHaveText("Add content");
    await expect(page).toHaveTitle("Add content · Admin · FDE Journey");
    await expect(page.getByText(CONTENT_LINE).filter({ visible: true })).toBeVisible();
    await expect(page.getByText("Choose a kind first.")).toBeVisible();
    await expect(page.getByText("Choose a kind to see a preview.")).toBeVisible();

    await fillResource(page, taskId, { title, url: `https://example.com/m6a/${tag}/guide?utm_source=newsletter`, by: "Example Labs", why: "A made-up guide to checking answers." });
    await expect(page.getByText(new RegExp(`^This task has ${before.total} learning resources, ${before.coreTotal} of them core\\. This one becomes number ${before.total + 1}\\.$`))).toBeVisible();
    await expect(page.getByText(`How it will look under “${taskTitle(taskId)}”, as learning resource ${before.total + 1}.`)).toBeVisible();

    // Save draft: the edit page, the banner (with the tracking part removed) and the cleaned link.
    await page.getByRole("button", { name: "Save draft" }).click();
    await expect(page).toHaveURL(new RegExp(`/admin/content/xr${taskId.slice(1)}-\\d+$`));
    await expect(banner(page, "Draft saved. Learners won't see it until you publish. Removed tracking parts from the link: utm_source.")).toBeVisible();
    await expect(pageHeading(page)).toHaveText("Edit content");
    await expect(pageHeading(page)).toBeFocused();
    await expect(page.getByText(CONTENT_LINE).filter({ visible: true })).toBeVisible();
    await expect(field(page, "Link")).toHaveValue(`https://example.com/m6a/${tag}/guide`);
    await expect(page.getByText("Kind and task can't change after the first save. To move it, hide it and add a new one.")).toBeVisible();
    const id = page.url().split("/").pop()!;

    // Publish asks first, with the exact notification text.
    await page.getByRole("button", { name: "Publish", exact: true }).click();
    const dialog = page.getByRole("dialog", { name: `Publish “${title}”?` });
    await expectPublishBody(
      dialog,
      `Everyone sees it under “${taskTitle(taskId)}” on the Roadmap and gets this notification:`,
      `New resource for ${taskTitle(taskId)}: ${title}`,
      true,
    );
    await expect(dialog.getByRole("button", { name: "Publish" })).toBeFocused();
    await dialog.getByRole("button", { name: "Publish" }).click();
    await expect(banner(page, `Published. Everyone can see “${title}” now, and it's in their notifications.`)).toBeVisible();
    await expect(pageHeading(page)).toBeFocused();
    await expect(page.getByRole("button", { name: "Save changes" })).toBeDisabled();

    // The notification links to the row, and opens the task's closed list first.
    await page.evaluate(() => localStorage.removeItem("fde-open-res"));
    await gotoReady(page, "/notifications");
    await page.getByRole("link", { name: `New resource for ${taskTitle(taskId)}: ${title}` }).click();
    await expect(page).toHaveURL(`/roadmap#item-${id}`);
    const toggle = listToggle(page, taskId);
    await expect(toggle).toHaveAttribute("aria-expanded", "true");
    const row = page.locator(`#item-${id}`);
    await expect(row).toBeInViewport();

    // Under its task, after the code resources, with "New" then "Core"; it counts in the bar and core count.
    const after = { ...before, total: before.total + 1, coreTotal: before.coreTotal + 1 };
    await expect(toggle).toHaveAccessibleName(listName(after));
    await expect(row).toContainText(`${before.total + 1}.`);
    await expect(row).toContainText("Example Labs · Article · 20 min · Beginner");
    await expect(row.locator("span.mt-1.flex-wrap > span")).toHaveText(["New", "Core"]);

    // Ticking it saves, hides the chip at once and counts; it survives a reload.
    const tick = row.getByRole("checkbox");
    await tick.click();
    await expect(newChip(row)).toHaveCount(0);
    await expect(toggle).toHaveAccessibleName(listName({ ...after, done: after.done + 1, coreDone: after.coreDone + 1 }));
    await page.waitForLoadState("networkidle");
    await page.reload();
    await page.waitForLoadState("networkidle");
    await expect(tick).toBeChecked();
    await expect(newChip(row)).toHaveCount(0);
    await expect(toggle).toHaveAccessibleName(listName({ ...after, done: after.done + 1, coreDone: after.coreDone + 1 }));
    // Unticked within its 14 days, the chip comes back.
    await tick.click();
    await expect(newChip(row)).toBeVisible();
    await page.waitForLoadState("networkidle");
  });

  test("a paper: published straight from the add page, it shows on Reading in its week", async ({ page }, testInfo) => {
    const tag = tagOf(testInfo);
    const title = `Example Paper on Retrieval (${tag})`;
    await gotoReady(page, "/admin/content/new");
    await page.getByRole("radio", { name: "Paper" }).check();
    const week = page.getByRole("combobox", { name: "Week" });
    await expect(week.locator("option", { hasText: /^Mon 14 Dec 2026 · \d+ papers?/ })).toHaveCount(1);
    await week.selectOption("2026-12-14");
    await fillDetails(page, { title, url: `https://example.com/m6a/${tag}/paper`, by: "Example and Sample, 2024", why: "A made-up paper about finding things." });
    await expect(page.getByText("How it will look in Research papers, on Reading.")).toBeVisible();

    await page.getByRole("button", { name: "Publish", exact: true }).click();
    const dialog = page.getByRole("dialog", { name: `Publish “${title}”?` });
    await expectPublishBody(dialog, "Everyone sees it on Reading and gets this notification:", `New reading: ${title}`, false);
    await dialog.getByRole("button", { name: "Publish" }).click();
    await expect(page).toHaveURL(/\/admin\/content\/xp\d+$/);
    await expect(banner(page, `Published. Everyone can see “${title}” now, and it's in their notifications.`)).toBeVisible();
    await expect(pageHeading(page)).toHaveText("Edit content");
    const id = page.url().split("/").pop()!;

    // On Reading, in its week: after a code paper of the same week, with the New chip.
    await gotoReady(page, "/reading");
    const row = page.locator(`#item-${id}`);
    await expect(row).toContainText(`Week of 14 Dec${title}`);
    await expect(row).toContainText("Example and Sample, 2024 · Optional");
    await expect(newChip(row)).toBeVisible();
    await expect(row.locator("xpath=preceding-sibling::li[1]")).toContainText("Week of 14 Dec");

    // The list shows it as published.
    await gotoReady(page, "/admin/content?kind=paper&status=published");
    await expect(page.getByRole("combobox", { name: "Show" })).toHaveValue("published");
    await expect(page.getByRole("combobox", { name: "Kind" })).toHaveValue("paper");
    await expect(page.getByRole("link", { name: title, exact: true }).filter({ visible: true })).toBeVisible();
  });

  test("hiding an item takes it away for learners and keeps saved progress; Unhide makes it a draft", async ({ page }, testInfo) => {
    const tag = tagOf(testInfo);
    const taskId = forProject(testInfo, "l7-3", "l7-4");
    const title = `Example Hidden Lab (${tag})`;
    await gotoReady(page, "/admin/content/new");
    await fillResource(page, taskId, { title, url: `https://example.com/m6a/${tag}/lab`, by: "Example Labs", why: "A made-up lab." });
    const id = await publish(page, title);

    // Ticked by the owner, so there is progress on it.
    await gotoReady(page, `/roadmap#item-${id}`);
    const toggle = listToggle(page, taskId);
    await openList(toggle);
    const withIt = await counts(toggle);
    await page.locator(`#item-${id}`).getByRole("checkbox").click();
    await expect(page.locator(`#item-${id}`).getByRole("checkbox")).toBeChecked();
    await page.waitForLoadState("networkidle");

    // Hide asks first (destructive: focus starts on Cancel).
    await gotoReady(page, `/admin/content/${id}`);
    await page.getByRole("button", { name: "Hide" }).click();
    const dialog = page.getByRole("dialog", { name: `Hide “${title}”?` });
    await expect(dialog).toContainText("It disappears for everyone. Saved progress is kept.");
    await expect(dialog.getByRole("button", { name: "Cancel" })).toBeFocused();
    await dialog.getByRole("button", { name: "Hide" }).click();
    await expect(banner(page, `“${title}” is hidden. Saved progress is kept.`)).toBeVisible();
    await expect(page.getByRole("button", { name: "Unhide" })).toBeFocused();
    await expect(page.getByText(/^Hidden on \d{1,2} [A-Z][a-z]{2} \d{4}\. Unhide it to make it a draft again/)).toBeVisible();
    await expect(field(page, "Title")).toHaveAttribute("readonly", "");

    // Gone for learners: no row, and the counts drop it. No error anywhere (the fixture checks).
    await gotoReady(page, "/roadmap");
    await expect(page.locator(`#item-${id}`)).toHaveCount(0);
    await expect(listToggle(page, taskId)).toHaveAccessibleName(listName({ total: withIt.total - 1, coreTotal: withIt.coreTotal - 1, done: withIt.done, coreDone: withIt.coreDone }));

    // Unhide: back to a draft, focus on Publish. Publishing again shows the saved tick.
    await gotoReady(page, `/admin/content/${id}`);
    await page.getByRole("button", { name: "Unhide" }).click();
    await expect(banner(page, `“${title}” is a draft again. Publish it when it's ready.`)).toBeVisible();
    await expect(page.getByRole("button", { name: "Publish", exact: true })).toBeFocused();
    await publish(page, title);
    await gotoReady(page, `/roadmap#item-${id}`);
    await expect(page.locator(`#item-${id}`).getByRole("checkbox")).toBeChecked();
    // Leave nothing ticked for a retry.
    await page.locator(`#item-${id}`).getByRole("checkbox").click();
    await page.waitForLoadState("networkidle");
  });

  test("hiding a draft: the draft wording, then the read-only page with its line first", async ({ page }, testInfo) => {
    const tag = tagOf(testInfo);
    const title = `Example Draft Paper (${tag})`;
    await gotoReady(page, "/admin/content/new");
    await page.getByRole("radio", { name: "Paper" }).check();
    await page.getByRole("combobox", { name: "Week" }).selectOption("2026-12-21");
    await field(page, "Title").fill(title);
    await field(page, "Link").fill(`https://example.com/m6a/${tag}/draft-paper`);
    await page.getByRole("button", { name: "Save draft" }).click();
    await expect(page).toHaveURL(/\/admin\/content\/xp\d+$/);

    await page.getByRole("button", { name: "Hide" }).click();
    const dialog = page.getByRole("dialog", { name: `Hide “${title}”?` });
    await expect(dialog).toContainText("Learners can't see drafts, so nothing changes for them. You can unhide it later.");
    await dialog.getByRole("button", { name: "Hide" }).click();
    await expect(banner(page, `“${title}” is hidden. Saved progress is kept.`)).toBeVisible();

    // The hidden line comes before the cards; the week is just the date; no character counter.
    const line = page.getByText(/^Hidden on \d{1,2} [A-Z][a-z]{2} \d{4}\. Unhide it to make it a draft again/);
    await expect(line).toBeVisible();
    const whatItIs = page.getByRole("heading", { name: "What it is" });
    expect((await line.boundingBox())!.y).toBeLessThan((await whatItIs.boundingBox())!.y);
    await expect(field(page, "Week")).toHaveValue("Mon 21 Dec 2026");
    await expect(field(page, "Week")).toHaveAttribute("readonly", "");
    await expect(page.getByText(/ of 600 characters$/).filter({ visible: true })).toHaveCount(0);
  });

  test("a form left open in another tab: saving after the item was hidden there shows the error banner", async ({ page, context }, testInfo) => {
    // The server refuses an edit to a hidden row ("not-found") before its stale-tab check, so a
    // hide in another tab shows the error banner, not the conflict line. (A guarded edit racing
    // another save inside the same moment answers "conflict"; unit tests cover that, as a test here
    // can't time it.)
    const tag = tagOf(testInfo);
    const title = `Example Raced Book (${tag})`;
    await gotoReady(page, "/admin/content/new");
    await page.getByRole("radio", { name: "Book" }).check();
    await field(page, "Title").fill(title);
    await field(page, "Link").fill(`https://example.com/m6a/${tag}/raced-book`);
    await page.getByRole("button", { name: "Save draft" }).click();
    await expect(page).toHaveURL(/\/admin\/content\/xb\d+$/);
    const url = page.url();

    // Tab B hides it.
    const other = await context.newPage();
    await gotoReady(other, url);
    await other.getByRole("button", { name: "Hide" }).click();
    await other.getByRole("dialog").getByRole("button", { name: "Hide" }).click();
    await expect(banner(other, `“${title}” is hidden. Saved progress is kept.`)).toBeVisible();
    await other.close();

    // Tab A still shows the draft: its save is refused, in the error banner, and the typed text stays.
    await field(page, "Why it's worth it").fill("A made-up reason from the first tab.");
    await page.getByRole("button", { name: "Save draft" }).click();
    await expect(page.getByRole("alert").filter({ hasText: "Hidden items can't be edited. Unhide it first." })).toBeVisible();
    await expect(field(page, "Why it's worth it")).toHaveValue("A made-up reason from the first tab.");
    await page.reload();
    await page.waitForLoadState("networkidle");
    await expect(page.getByRole("button", { name: "Unhide" })).toBeVisible();
    await expect(field(page, "Why it's worth it")).toHaveValue("");
  });

  test("a stale tab: its save is refused with the conflict message, the typed text stays, and Load their version shows the saved item", async ({ page, context }, testInfo) => {
    // Design spec 11.4 (v0.10.2), "Someone saved it in another tab". The form sends the item's
    // updatedAt with every edit; page B's copy is older than page A's save.
    const tag = tagOf(testInfo);
    const WHY = "Why it's worth it";
    const url = await bookDraft(page, `Example Stale Book (${tag})`, `https://example.com/m6a/${tag}/stale-book`);

    // Page B opens the same item before page A saves again.
    const other = await context.newPage();
    await gotoReady(other, url);
    await expect(field(other, WHY)).toHaveValue("A made-up first reason.");

    // Page A saves twice in a row: its own second save must not count as stale. Each save has
    // landed before the next step, and a refusal would show in the same update, so no message here
    // means neither save was refused. (The reload below shows both were written.)
    await saveDraftWith(page, WHY, "A made-up second reason from page A.");
    await saveDraftWith(page, WHY, "A made-up reason from page A.");
    await expect(page.getByText(CONFLICT_TEXT)).toHaveCount(0);
    await expect(banner(page, "Draft saved. Learners won't see it until you publish.")).toBeVisible();

    // Page B saves its own edit: refused, nothing saved, the typed text stays for copying.
    await field(other, WHY).fill("A made-up reason from page B.");
    const save = other.getByRole("button", { name: "Save draft" });
    await save.click();
    await expect(other.getByRole("alert").filter({ hasText: CONFLICT_TEXT })).toBeVisible();
    await expect(field(other, WHY)).toHaveValue("A made-up reason from page B.");
    const load = other.getByRole("button", { name: "Load their version" });
    await expect(load).toBeVisible();
    await page.reload();
    await page.waitForLoadState("networkidle");
    await expect(field(page, WHY)).toHaveValue("A made-up reason from page A.");

    // Load their version: page A's text, the result banner, focus on the h1, and the message goes.
    await load.click();
    await expect(field(other, WHY)).toHaveValue("A made-up reason from page A.");
    await expect(banner(other, "Loaded their version. Your edits were discarded.")).toBeVisible();
    await expect(pageHeading(other)).toBeFocused();
    await expect(other.getByText(CONFLICT_TEXT)).toHaveCount(0);
    await expect(load).toHaveCount(0);

    // Page B can save again now, without a conflict.
    await field(other, WHY).fill("A made-up reason from page B, after loading.");
    await save.click();
    await expect(banner(other, "Draft saved. Learners won't see it until you publish.")).toBeVisible();
    await expect(other.getByText(CONFLICT_TEXT)).toHaveCount(0);
    await other.close();
  });

  test("a stale tab: Publish with unsaved edits is refused with the conflict message, focus back on Publish", async ({ page, context }, testInfo) => {
    // Design spec 11.4 (v0.10.2): Publish on a draft with unsaved edits saves them first, so it is
    // guarded too. The draft has everything publishing needs, so only the stale copy stops it.
    const tag = tagOf(testInfo);
    const WHY = "Why it's worth it";
    const title = `Example Stale Publish Book (${tag})`;
    const url = await bookDraft(page, title, `https://example.com/m6a/${tag}/stale-publish-book`);

    const other = await context.newPage();
    await gotoReady(other, url);
    await expect(field(other, WHY)).toHaveValue("A made-up first reason.");
    await saveDraftWith(page, WHY, "A made-up reason from page A.");

    // Page B edits, presses Publish and confirms: the dialog closes, the message shows, focus is
    // back on Publish, and page B's text stays.
    await field(other, WHY).fill("A made-up reason from page B.");
    const publishButton = other.getByRole("button", { name: "Publish", exact: true });
    await publishButton.click();
    const dialog = other.getByRole("dialog", { name: `Publish “${title}”?` });
    await expect(dialog).toBeVisible();
    await dialog.getByRole("button", { name: "Publish" }).click();
    await expect(dialog).toHaveCount(0);
    await expect(other.getByRole("alert").filter({ hasText: CONFLICT_TEXT })).toBeVisible();
    await expect(publishButton).toBeFocused();
    await expect(field(other, WHY)).toHaveValue("A made-up reason from page B.");
    await expect(other.getByRole("button", { name: "Load their version" })).toBeVisible();

    // Nothing was saved or published: page A, reloaded, still has a draft with its own text.
    await page.reload();
    await page.waitForLoadState("networkidle");
    await expect(field(page, WHY)).toHaveValue("A made-up reason from page A.");
    await expect(page.getByRole("button", { name: "Publish", exact: true })).toBeVisible();
    await other.close();
  });

  test("a stale tab: a refresh while the conflict message shows keeps the typed text, and the next save is refused again", async ({ page, context }, testInfo) => {
    // Design spec 11.4 (v0.10.2): any refresh other than "Load their version" (here the midnight
    // refresh) updates status and buttons but keeps the typed values, the message and the old copy's
    // updatedAt, so the stale tab still can't overwrite the other tab's edit.
    const tag = tagOf(testInfo);
    const WHY = "Why it's worth it";
    const title = `Example Stale Refresh Book (${tag})`;
    const url = await bookDraft(page, title, `https://example.com/m6a/${tag}/stale-refresh-book`);

    const other = await context.newPage();
    await gotoReady(other, url);
    await expect(field(other, WHY)).toHaveValue("A made-up first reason.");
    await saveDraftWith(page, WHY, "A made-up reason from page A.");
    await field(other, WHY).fill("A made-up reason from page B.");
    await other.getByRole("button", { name: "Save draft" }).click();
    await expect(other.getByRole("alert").filter({ hasText: CONFLICT_TEXT })).toBeVisible();

    // Page A publishes (no unsaved edits, so not guarded). Then page B's day changes and the tab is
    // shown again, which refreshes its data (components/MidnightRefresh.tsx).
    await publish(page, title);
    await other.clock.setFixedTime(Date.now() + 2 * 24 * 60 * 60 * 1000);
    await other.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));

    // The fresh item arrived (status and buttons are a published item's); page B's text and the
    // message stay.
    const saveChanges = other.getByRole("button", { name: "Save changes" });
    await expect(saveChanges).toBeVisible();
    await expect(other.getByRole("button", { name: "Publish", exact: true })).toHaveCount(0);
    await expect(field(other, WHY)).toHaveValue("A made-up reason from page B.");
    await expect(other.getByRole("alert").filter({ hasText: CONFLICT_TEXT })).toBeVisible();

    // Saving again is still refused: once Save changes is back from its save, page A's text is intact.
    await expect(saveChanges).toBeEnabled();
    await saveChanges.click();
    await expect(saveChanges).toBeEnabled();
    await expect(saveChanges).not.toHaveAttribute("aria-busy");
    await expect(other.getByRole("alert").filter({ hasText: CONFLICT_TEXT })).toBeVisible();
    await expect(banner(other, "Changes saved. Everyone sees them now.")).toHaveCount(0);
    await page.reload();
    await page.waitForLoadState("networkidle");
    await expect(field(page, WHY)).toHaveValue("A made-up reason from page A.");

    // Load their version still works and brings page A's text.
    await other.getByRole("button", { name: "Load their version" }).click();
    await expect(field(other, WHY)).toHaveValue("A made-up reason from page A.");
    await expect(banner(other, "Loaded their version. Your edits were discarded.")).toBeVisible();
    await other.close();
  });

  test("a malformed address is not found", async ({ page }) => {
    await gotoReady(page, "/admin/content/%25");
    await expect(page.getByRole("heading", { name: NOT_FOUND })).toBeVisible();
  });

  test("a link already in the roadmap shows the duplicate warning, not an error", async ({ page }) => {
    const resource = trackerContent.resources["l1-1"].items[0];
    await gotoReady(page, "/admin/content/new");
    const link = field(page, "Link");
    await link.fill(`${resource.url}${resource.url.includes("?") ? "&" : "?"}utm_medium=email`);
    await link.press("Tab");
    const warning = page.getByText(`This link is already in the app: “${resource.title}”, under “${taskTitle("l1-1")}” on the Roadmap. You can still save it.`);
    await expect(warning).toBeVisible();
    await expect(link).not.toHaveAttribute("aria-invalid", "true");
    await expect(link).toHaveAccessibleDescription(/You can still save it\.$/);
    // It clears when the link changes.
    await link.fill("https://example.com/m6a/somewhere-else");
    await expect(warning).toHaveCount(0);
  });

  test("validation messages: required on submit, formats on blur, publish needs more", async ({ page }) => {
    await gotoReady(page, "/admin/content/new");
    await page.getByRole("button", { name: "Save draft" }).click();
    await expect(page.getByText("Choose paper, book or learning resource.")).toBeVisible();
    await expect(page.getByText("Add a title.")).toBeVisible();
    await expect(page.getByText("Add the link.")).toBeVisible();
    await expect(page.getByRole("alert").filter({ hasText: "Fix the 3 problems above, then save again." })).toBeVisible();
    await expect(page.getByRole("radio", { name: "Paper" })).toBeFocused();
    await expect(page).toHaveURL("/admin/content/new");

    await page.getByRole("radio", { name: "Paper" }).check();
    await field(page, "Title").fill("x".repeat(201));
    await field(page, "Title").press("Tab");
    await expect(page.getByText("Titles can be up to 200 characters. This has 201.")).toBeVisible();
    await expect(field(page, "Title")).toHaveAttribute("aria-invalid", "true");
    await field(page, "Link").fill("http://example.com/not-secure");
    await field(page, "Link").press("Tab");
    await expect(page.getByText("Use a link that starts with https://")).toBeVisible();
    await field(page, "Title").fill("Example Paper");
    await expect(page.getByText("Titles can be up to 200 characters.", { exact: false })).toHaveCount(0);
    await field(page, "Link").fill("https://example.com/m6a/validation");

    // Publish checks first and never opens the dialog while something's missing.
    await page.getByRole("button", { name: "Publish", exact: true }).click();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(page.getByText("Choose the Monday of the reading week.")).toBeVisible();
    await expect(page.getByText("Add the authors and year.")).toBeVisible();
    await expect(page.getByText("Add a sentence on why it's worth it.")).toBeVisible();
    await expect(page.getByRole("alert").filter({ hasText: "Fix the 3 problems above, then publish again." })).toBeVisible();
    await expect(page.getByRole("combobox", { name: "Week" })).toBeFocused();
    // Nothing was saved.
    await expect(page).toHaveURL("/admin/content/new");
  });

  test("no sideways scroll on the Content pages and Notifications at 320, 390 and 1280", async ({ page }) => {
    for (const width of [320, 390, 1280]) {
      await page.setViewportSize({ width, height: 900 });
      for (const path of ["/admin/content", "/admin/content/new", "/notifications"]) {
        await gotoReady(page, path);
        if (path.endsWith("/new")) {
          await page.getByRole("radio", { name: "Learning resource" }).check();
          await page.getByRole("combobox", { name: "Roadmap task" }).selectOption("l4-11");
        }
        await expectNoSidewaysScroll(page);
      }
    }
  });
});

test.describe("without content.manage", () => {
  test.use({ as: "admin" });

  test("there's no Content tab, and the Content pages are not found", async ({ page }) => {
    await gotoReady(page, "/admin");
    await expect(page.getByRole("navigation", { name: "Admin pages" }).getByRole("link")).toHaveText(["Overview", "Users", "Audit log"]);
    for (const path of ["/admin/content", "/admin/content/new", "/admin/content/xp1"]) {
      await gotoReady(page, path);
      await expect(page.getByRole("heading", { name: NOT_FOUND }), path).toBeVisible();
    }
  });
});

// ---- Notifications: a second made-up user sees the badge go up after the owner publishes.
// Each screen size uses its own user (desktop Riley, phone Ada), so one never clears the other's.

/** The owner, in a browser of their own, publishes a book. Returns its id. */
async function ownerPublishesBook(browser: Browser, baseURL: string | undefined, title: string, url: string): Promise<string> {
  const owner = await browser.newContext();
  try {
    await owner.route(AVATAR_ROUTE, (route) => route.fulfill({ status: 200, contentType: "image/png", body: TEST_AVATAR_PNG }));
    await owner.addCookies([{ name: SESSION_COOKIE, value: signedSessionCookie(), url: baseURL ?? "", httpOnly: true, sameSite: "Lax" }]);
    const admin = await owner.newPage();
    await gotoReady(admin, "/admin/content/new");
    await admin.getByRole("radio", { name: "Book" }).check();
    await expect(admin.getByText("Books show on Reading, after the existing books.")).toBeVisible();
    await fillDetails(admin, { title, url, by: "Sam Example", why: "A made-up book." });
    return await publish(admin, title);
  } finally {
    await owner.close();
  }
}

/** The real number in the hidden part of a name (", 3 new"), 0 without one. */
async function unreadIn(control: Locator): Promise<number> {
  const hidden = await control.locator(".sr-only").allTextContents();
  const m = /, (\d+) new/.exec(hidden.join(" "));
  return m ? Number(m[1]) : 0;
}

for (const screen of ["desktop", "phone"] as const) {
  test.describe(`notifications (${screen})`, () => {
    test.use({ as: screen === "desktop" ? "active" : "admin" });
    test.beforeEach(() => test.skip(isPhone(test.info()) !== (screen === "phone"), `${screen} only`));

    test("after a publish the badge goes up; the page lists it, clears the badge and links to the item", async ({ page, browser, baseURL }, testInfo) => {
      const tag = tagOf(testInfo);
      const title = `Example Book on Deployment (${tag})`;
      const nav = page.getByRole("navigation", { name: "Sections" });
      // Desktop: the sidebar link. Phone: the More button, and the row in its sheet.
      const control = screen === "desktop" ? nav.getByRole("link", { name: /^Notifications/ }) : nav.getByRole("button", { name: /^More/ });
      await gotoReady(page, "/");
      const before = await unreadIn(control);

      const id = await ownerPublishesBook(browser, baseURL, title, `https://example.com/m6a/${tag}/book`);

      await page.reload();
      await page.waitForLoadState("networkidle");
      await expect.poll(() => unreadIn(control)).toBeGreaterThan(before);
      const unread = await unreadIn(control);
      await expect(control).toHaveAccessibleName(screen === "desktop" ? `Notifications, ${unread} new` : `More, ${unread} new notifications`);
      await expect(control.locator("[data-unread-badge]")).toHaveText(unread > 9 ? "9+" : String(unread));

      if (screen === "desktop") {
        await control.click();
      } else {
        await control.click();
        const row = nav.getByRole("link", { name: `Notifications, ${unread} new` });
        await expect(row.locator("[data-unread-badge]")).toBeVisible();
        await row.click();
      }
      await expect(page).toHaveURL("/notifications");
      await expect(page).toHaveTitle("Notifications · FDE Journey");
      await expect(pageHeading(page)).toHaveText("Notifications");
      const item = page.getByRole("listitem").filter({ has: page.getByRole("link", { name: `New reading: ${title}` }) });
      await expect(item).toContainText("Today");
      await expect(newChip(item)).toBeVisible();
      // Opening the page clears the badge at once.
      await expect(control).toHaveAccessibleName(screen === "desktop" ? "Notifications" : "More");
      await expect(control.locator("[data-unread-badge]")).toHaveCount(0);

      // A visit with nothing unread makes no request (it has nothing to mark).
      await page.waitForLoadState("networkidle");
      await gotoReady(page, "/");
      const posts: string[] = [];
      page.on("request", (r) => {
        if (r.method() === "POST" && r.headers()["next-action"]) posts.push(r.url());
      });
      await gotoReady(page, "/notifications");
      await page.waitForTimeout(500);
      // Another screen size may publish meanwhile; then that one notice is new and marked.
      const fresh = await page.getByRole("main").getByText("New", { exact: true }).count();
      expect(posts, "Server Action requests on a visit with nothing unread").toHaveLength(fresh > 0 ? 1 : 0);
      const again = page.getByRole("listitem").filter({ has: page.getByRole("link", { name: `New reading: ${title}` }) });
      await expect(newChip(again)).toHaveCount(0);

      await again.getByRole("link").click();
      await expect(page).toHaveURL(`/reading#item-${id}`);
      await expect(page.locator(`#item-${id}`)).toBeInViewport();
      await expectNoSidewaysScroll(page);
    });
  });
}
