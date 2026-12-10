// M6c (design spec 11.14; scope in docs/M6-DESIGN.md): learner suggestions. A made-up learner
// ("suggest", one per screen size and attempt, starting with none) sends, withdraws and reaches the
// limit; the made-up owner declines and accepts suggestions on the admin Suggestions view. Seeded
// suggestions (scripts/lib/e2e-data.mjs, e2eSuggesterSeed) carry the project and attempt in their
// titles and links ("desktop-0"), so the two screen sizes and a retry never meet each other's rows.
// Other tests add suggestions at the same time, so counts are matched by pattern, never assumed.
import type { Browser, BrowserContext, Locator, Page, TestInfo } from "@playwright/test";
import { trackerContent } from "../../content/tracker-data";
import { formatDate, istDate } from "../../lib/dates";
import { E2E_SUGGESTION_TASK, e2eTarget } from "../../scripts/lib/e2e-data.mjs";
import { SESSION_COOKIE, screenOf, signedSessionCookie } from "./auth";
import { AVATAR_ROUTE, TEST_AVATAR_PNG } from "./avatar";
import { expect, test } from "./fixtures";
import { expectNoSidewaysScroll, forProject, gotoReady, pageHeading } from "./helpers";

const tagOf = (testInfo: TestInfo) => `${screenOf(testInfo.project.name)}-${testInfo.retry}`;
const todayLabel = () => formatDate(istDate(Date.now()));
const taskTitle = (taskId: string) => {
  const [phase, task] = taskId.slice(1).split("-").map(Number);
  return trackerContent.phases.find((p) => p.n === phase)!.tasks[task - 1][0];
};

const LIMIT_TEXT = "You have 5 suggestions waiting, the most at one time. Withdraw one below, or wait until an admin looks at them.";
const SUGGEST_DESCRIPTION =
  "Suggest a paper, a book or a learning resource you found useful. An admin looks at each one and may add it for everyone. Only admins see what you send, with your name.";
const ADMIN_DESCRIPTION =
  "Papers, books and learning resources that learners suggested, with who sent them. Their progress, notes and email addresses are never shown here.";

/** The back link above the page header (the sidebar has links with the same names). */
const backLink = (page: Page, name: string) => page.getByRole("main").getByRole("link", { name, exact: true }).filter({ visible: true });
const formCard = (page: Page) => page.getByRole("region", { name: "New suggestion" });
const listCard = (page: Page) => page.getByRole("region", { name: "Your suggestions" });
const field = (scope: Page | Locator, name: string) => scope.getByRole("textbox", { name, exact: true });
const sendButton = (page: Page) => formCard(page).getByRole("button", { name: /^(Send suggestion|Sending…)/ });
const row = (page: Page, title: string) => listCard(page).getByRole("listitem").filter({ has: page.getByText(title, { exact: true }) });

async function fillSuggestion(page: Page, f: { kind?: "Paper" | "Book" | "Learning resource"; title: string; url: string; by?: string; why: string }) {
  const form = formCard(page);
  if (f.kind) await form.getByRole("radio", { name: f.kind }).check();
  await field(form, "Title").fill(f.title);
  await field(form, "Link").fill(f.url);
  if (f.by !== undefined) await field(form, "By (optional)").fill(f.by);
  await field(form, "Why it's worth it").fill(f.why);
}

async function sendOk(page: Page) {
  await sendButton(page).click();
  await expect(formCard(page).getByRole("status")).toHaveText(/^Thanks\. An admin will look at it\./);
}

/** A second browser signed in as the made-up owner (super admin, so content.manage). */
async function ownerContext(browser: Browser, baseURL: string | undefined): Promise<BrowserContext> {
  const owner = await browser.newContext();
  await owner.route(AVATAR_ROUTE, (route) => route.fulfill({ status: 200, contentType: "image/png", body: TEST_AVATAR_PNG }));
  await owner.addCookies([{ name: SESSION_COOKIE, value: signedSessionCookie(), url: baseURL ?? "", httpOnly: true, sameSite: "Lax" }]);
  return owner;
}

const adminCard = (page: Page, title: string) => page.getByRole("article", { name: title, exact: true });

async function decline(page: Page, title: string) {
  await adminCard(page, title).getByRole("button", { name: `Decline “${title}”` }).click();
  const dialog = page.getByRole("dialog", { name: `Decline “${title}”?` });
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: "Decline" }).click();
  await expect(dialog).toBeHidden();
}

test.describe("learner suggestions (/suggest)", () => {
  test.use({ as: "suggest" });

  test("send from Reading and a task, field errors, duplicates, withdraw, the limit, and what admins decided", async ({ page, browser, baseURL }, testInfo) => {
    test.slow();
    const tag = tagOf(testInfo);
    const taskId = forProject(testInfo, "l5-4", "l5-5");

    // ---- From Reading: the link inside the description.
    await gotoReady(page, "/reading");
    await page.getByRole("link", { name: "Suggest a paper or book" }).click();
    await expect(page).toHaveURL(/\/suggest$/);
    await expect(pageHeading(page)).toHaveText("Suggestions");
    await expect(page).toHaveTitle("Suggestions · FDE Journey");
    await expect(page.getByText(SUGGEST_DESCRIPTION)).toBeVisible();
    await expect(backLink(page, "Reading")).toHaveAttribute("href", "/reading");
    // Not in the menu: no navigation item is current.
    await expect(page.locator('nav [aria-current="page"]').filter({ visible: true })).toHaveCount(0);
    await expect(listCard(page).getByText("Nothing suggested yet.")).toBeVisible();
    await expect(formCard(page).getByRole("status")).toHaveText("");
    await expect(formCard(page).getByText(LIMIT_TEXT)).toHaveCount(0);
    await expect(formCard(page).getByRole("combobox", { name: "Roadmap task" })).toHaveCount(0);
    await expect(formCard(page).getByText("Who made it.", { exact: true })).toBeVisible();

    // ---- Send with nothing filled in: every problem, focus on the first.
    await sendButton(page).click();
    await expect(formCard(page).getByRole("alert")).toHaveText("Fix the 4 problems above, then send again.");
    await expect(formCard(page).getByRole("radio", { name: "Paper" })).toBeFocused();
    await expect(formCard(page).getByText("Choose paper, book or learning resource.")).toBeVisible();
    await expect(formCard(page).getByText("Add a title.")).toBeVisible();
    await expect(formCard(page).getByText("Add the link.")).toBeVisible();
    await expect(formCard(page).getByText("Add a sentence on why it's worth it.")).toBeVisible();

    // A learning resource needs its task; the task select shows only then.
    await formCard(page).getByRole("radio", { name: "Learning resource" }).check();
    await expect(formCard(page).getByText("Choose paper, book or learning resource.")).toHaveCount(0);
    await expect(formCard(page).getByRole("combobox", { name: "Roadmap task" })).toBeVisible();
    await formCard(page).getByRole("radio", { name: "Book" }).check();
    await expect(formCard(page).getByText("Author or publisher, for example “Sam Example”.")).toBeVisible();

    // Format rules on blur.
    await field(formCard(page), "Link").fill("http://example.com/book");
    await field(formCard(page), "Title").focus();
    await expect(formCard(page).getByText("Use a link that starts with https://")).toBeVisible();

    // ---- A link already in the app: the server names where it is.
    const [first] = trackerContent.resources["l1-1"].items;
    await fillSuggestion(page, { title: `Example Book ${tag}`, url: first.url, by: "Sam Example", why: "A made-up reason." });
    await sendButton(page).click();
    await expect(formCard(page).getByText(`This is already in the app: “${first.title}”, under “${taskTitle("l1-1")}” on the Roadmap.`)).toBeVisible();
    await expect(formCard(page).getByRole("alert")).toHaveText("Fix the 1 problem above, then send again.");
    await expect(field(formCard(page), "Link")).toBeFocused();

    // ---- Sent: the status line, the new row at the top, the form empties, focus stays on Send.
    const bookTitle = `Example Book ${tag}`;
    const bookUrl = `https://www.example.com/m6c/${tag}/book-1?utm_source=newsletter`;
    await field(formCard(page), "Link").fill(bookUrl);
    await expect(formCard(page).getByText("This is already in the app")).toHaveCount(0);
    await sendButton(page).click();
    await expect(formCard(page).getByRole("status")).toHaveText("Thanks. An admin will look at it. Removed tracking parts from the link: utm_source.");
    await expect(sendButton(page)).toBeFocused();
    await expect(field(formCard(page), "Title")).toHaveValue("");
    await expect(formCard(page).getByRole("radio", { name: "Book" })).not.toBeChecked();
    const bookRow = row(page, bookTitle);
    await expect(bookRow.getByText("Waiting", { exact: true })).toBeVisible();
    await expect(bookRow.getByText("Book", { exact: true })).toBeVisible();
    await expect(bookRow.getByText(`example.com · Sent ${todayLabel()}`)).toBeVisible();

    // The same link again, while it waits.
    await fillSuggestion(page, { kind: "Book", title: `Example Book again ${tag}`, url: `https://example.com/m6c/${tag}/book-1`, why: "Again." });
    await sendButton(page).click();
    await expect(formCard(page).getByText("You've already suggested this link, and it's still waiting.")).toBeVisible();
    await expect(formCard(page).getByRole("status")).toHaveText("");

    // ---- From a task's resource list: the task is preselected, the back link goes to the Roadmap.
    await gotoReady(page, "/roadmap");
    const task = page.locator(`#item-${taskId}`);
    const toggle = task.getByRole("button", { name: /^Learning resources/ });
    if ((await toggle.getAttribute("aria-expanded")) === "false") await toggle.click();
    const suggestLink = task.getByRole("link", { name: `Suggest a resource for this task, ${taskTitle(taskId)}` });
    await expect(suggestLink).toBeVisible();
    expect((await suggestLink.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    await suggestLink.click();
    await expect(page).toHaveURL(new RegExp(`/suggest\\?task=${taskId}$`));
    await expect(backLink(page, "Roadmap")).toHaveAttribute("href", `/roadmap#item-${taskId}`);
    await expect(formCard(page).getByRole("radio", { name: "Learning resource" })).toBeChecked();
    await expect(formCard(page).getByRole("combobox", { name: "Roadmap task" })).toHaveValue(taskId);
    // The earlier send's status went with the fresh form.
    await expect(formCard(page).getByRole("status")).toHaveText("");
    const guideTitle = `Example Guide ${tag}`;
    await fillSuggestion(page, { title: guideTitle, url: `https://example.com/m6c/${tag}/guide`, by: "Example Labs", why: "A short, clear made-up walkthrough." });
    await sendOk(page);
    await expect(formCard(page).getByRole("radio", { name: "Learning resource" })).toBeChecked();
    const guideRow = row(page, guideTitle);
    await expect(guideRow.getByText(`Learning resource for “${taskTitle(taskId)}”`)).toBeVisible();
    // Newest first.
    await expect(listCard(page).getByRole("listitem").first()).toContainText(guideTitle);

    // ---- Withdraw: one tap, the row stays as Withdrawn, focus to the next Withdraw below.
    await guideRow.getByRole("button", { name: `Withdraw “${guideTitle}”` }).click();
    await expect(listCard(page).getByRole("status")).toHaveText(`Withdrew “${guideTitle}”.`);
    await expect(guideRow.getByText("Withdrawn", { exact: true })).toBeVisible();
    await expect(guideRow.getByText("You withdrew it.")).toBeVisible();
    await expect(guideRow.getByRole("button")).toHaveCount(0);
    await expect(bookRow.getByRole("button", { name: `Withdraw “${bookTitle}”` })).toBeFocused();

    // ---- The limit: five waiting shows the line; a sixth is refused with the server's words.
    for (let i = 2; i <= 5; i++) {
      await fillSuggestion(page, { kind: "Paper", title: `Example Paper ${i} ${tag}`, url: `https://example.com/m6c/${tag}/paper-${i}`, why: "A made-up paper." });
      await sendOk(page);
    }
    const limitLine = formCard(page).locator("p:not([role=alert])", { hasText: LIMIT_TEXT });
    await expect(limitLine).toBeVisible();
    // The first thing in the form, and part of Send's description; Send stays enabled.
    await expect(sendButton(page)).toHaveAccessibleDescription(LIMIT_TEXT);
    await expect(sendButton(page)).toBeEnabled();
    await fillSuggestion(page, { kind: "Paper", title: `Example Paper 6 ${tag}`, url: `https://example.com/m6c/${tag}/paper-6`, why: "One too many." });
    await sendButton(page).click();
    await expect(formCard(page).getByRole("alert")).toHaveText(LIMIT_TEXT);
    await expect(field(formCard(page), "Title")).toHaveValue(`Example Paper 6 ${tag}`);
    await expect(sendButton(page)).toBeFocused();
    await expect(listCard(page).getByText(`Example Paper 6 ${tag}`)).toHaveCount(0);

    // Withdrawing one takes the limit line away.
    const paper5 = `Example Paper 5 ${tag}`;
    await row(page, paper5).getByRole("button", { name: `Withdraw “${paper5}”` }).click();
    await expect(listCard(page).getByRole("status")).toHaveText(`Withdrew “${paper5}”.`);
    // The limit line and the refused send's error both go.
    await expect(formCard(page).getByText(LIMIT_TEXT)).toHaveCount(0);

    // ---- An admin declines one and uses another as a draft; withdrawn ones aren't shown to admins.
    const declined = `Example Paper 4 ${tag}`;
    const owner = await ownerContext(browser, baseURL);
    try {
      const admin = await owner.newPage();
      await gotoReady(admin, "/admin/content/suggestions");
      await expect(adminCard(admin, guideTitle)).toHaveCount(0);
      await decline(admin, declined);
      await adminCard(admin, bookTitle).getByRole("link", { name: `Use as draft: “${bookTitle}”` }).click();
      await expect(admin).toHaveURL(/\/admin\/content\/new\?suggestion=/);
      await expect(field(admin, "Title")).toHaveValue(bookTitle);
      await admin.getByRole("button", { name: "Save draft" }).click();
      await expect(admin).toHaveURL(/\/admin\/content\/xb\d+$/);
    } finally {
      await owner.close();
    }
    await gotoReady(page, "/suggest");
    await expect(row(page, declined).getByText("Not added", { exact: true })).toBeVisible();
    await expect(row(page, declined).getByText(`An admin looked at it on ${todayLabel()} and didn't add it.`)).toBeVisible();
    await expect(row(page, bookTitle).getByText("Accepted", { exact: true })).toBeVisible();
    await expect(row(page, bookTitle).getByText(`Accepted on ${todayLabel()}. An admin is getting it ready.`)).toBeVisible();
  });
});

test.describe("learner suggestions: a lost connection", () => {
  test.use({ as: "suggest", allowedConsoleErrors: [/Failed to load resource/] });

  test("a failed Send keeps the typed values and says so in the card", async ({ page }, testInfo) => {
    const tag = tagOf(testInfo);
    await gotoReady(page, "/suggest");
    await fillSuggestion(page, { kind: "Book", title: `Example Offline Book ${tag}`, url: `https://example.com/m6c/${tag}/offline`, why: "A made-up reason." });
    await page.route("**/suggest", (route) => (route.request().method() === "POST" ? route.abort("failed") : route.continue()));
    await sendButton(page).click();
    await expect(formCard(page).getByRole("alert")).toHaveText("Couldn't send your suggestion. Check your connection and try again.");
    await expect(field(formCard(page), "Title")).toHaveValue(`Example Offline Book ${tag}`);
    await expect(sendButton(page)).toBeFocused();
  });
});

test.describe("admin Suggestions (the owner)", () => {
  test("the Content tab count, decline with a Dialog, use as a draft, and a suggestion that stops waiting", async ({ page, context }, testInfo) => {
    test.slow();
    const tag = tagOf(testInfo);
    const person = e2eTarget("suggester", screenOf(testInfo.project.name), testInfo.retry);
    const declineTitle = `Made-up paper to decline ${tag}`;
    const useTitle = `Made-up guide to use ${tag}`;
    const staleTitle = `Made-up book that goes stale ${tag}`;

    // ---- Getting there: the Content tab and the Suggestions link carry the waiting count.
    await gotoReady(page, "/admin/content");
    const tabs = page.getByRole("navigation", { name: "Admin pages" });
    await expect(tabs.getByRole("link", { name: /^Content ?, \d+ suggestions? waiting$/ })).toBeVisible();
    const link = page.getByRole("link", { name: /^Suggestions ?, \d+ waiting$/ });
    await expect(link).toBeVisible();
    await link.click();
    await expect(page).toHaveURL(/\/admin\/content\/suggestions$/);
    await expect(pageHeading(page)).toHaveText("Suggestions");
    await expect(page).toHaveTitle("Suggestions · Admin · FDE Journey");
    await expect(page.getByText(ADMIN_DESCRIPTION)).toBeVisible();
    await expect(tabs.getByRole("link", { name: /^Content/ })).toHaveAttribute("aria-current", "page");
    await expect(backLink(page, "All content")).toHaveAttribute("href", "/admin/content");
    await expect(page.getByRole("heading", { level: 2, name: /^Waiting \d+$/ })).toBeVisible();

    // ---- A waiting card: what the learner wrote, as text, the link in full with nofollow.
    const card = adminCard(page, declineTitle);
    await expect(card.getByText("Waiting", { exact: true })).toBeVisible();
    await expect(card.getByText("Paper", { exact: true })).toBeVisible();
    const url = card.getByRole("link", { name: `https://example.com/m6c/${tag}/decline (opens in a new tab)` });
    await expect(url).toHaveAttribute("rel", "noopener noreferrer nofollow");
    await expect(url).toHaveAttribute("dir", "ltr");
    await expect(card.getByText("Not given")).toBeVisible();
    await expect(card.getByText(person.name, { exact: true })).toBeVisible();
    await expect(card.getByRole("link", { name: `@${person.login} (GitHub profile, opens in a new tab)` })).toBeVisible();
    await expect(adminCard(page, useTitle).getByText(`Learning resource for Phase 5, task 2: ${taskTitle(E2E_SUGGESTION_TASK)}`)).toBeVisible();

    // ---- Decline: a destructive Dialog, focus on Cancel; Escape closes it.
    const declineButton = card.getByRole("button", { name: `Decline “${declineTitle}”` });
    await declineButton.click();
    const dialog = page.getByRole("dialog", { name: `Decline “${declineTitle}”?` });
    await expect(dialog).toContainText(`${person.name} will see it as “Not added” in their suggestions, with no reason given. This can't be undone.`);
    await expect(dialog.getByRole("button", { name: "Cancel" })).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(declineButton).toBeFocused();
    await declineButton.click();
    await dialog.getByRole("button", { name: "Decline" }).click();
    await expect(page.getByRole("status").filter({ hasText: `Declined “${declineTitle}”. ${person.name} sees it as Not added.` })).toBeVisible();
    // Focus to the next waiting card's "Use as draft" (or the previous one's).
    await expect(page.locator(":focus")).toHaveAttribute("data-use-draft", /.+/);
    const decidedCard = adminCard(page, declineTitle);
    await expect(decidedCard.getByText("Declined", { exact: true })).toBeVisible();
    await expect(decidedCard.getByText(`Declined ${todayLabel()} by Sam Example`)).toBeVisible();
    await expect(decidedCard.getByRole("button")).toHaveCount(0);

    // ---- A declined suggestion can't be used: the plain form, a warning, and "← Suggestions".
    const staleHref = (await adminCard(page, staleTitle).getByRole("link", { name: `Use as draft: “${staleTitle}”` }).getAttribute("href"))!;
    await gotoReady(page, `/admin/content/new?suggestion=00000000-0000-4000-8000-000000000000`);
    await expect(page.getByRole("status").filter({ hasText: "That suggestion isn't waiting any more, so nothing was filled in." })).toBeVisible();
    await expect(backLink(page, "Suggestions")).toHaveAttribute("href", "/admin/content/suggestions");
    await expect(field(page, "Title")).toHaveValue("");

    // ---- Use as draft: the prefilled add form; saving marks it accepted.
    await gotoReady(page, "/admin/content/suggestions");
    await adminCard(page, useTitle).getByRole("link", { name: `Use as draft: “${useTitle}”` }).click();
    await expect(page).toHaveURL(/\/admin\/content\/new\?suggestion=[0-9a-f-]+$/);
    await expect(pageHeading(page)).toHaveText("Add content");
    await expect(page.getByText("From a suggestion", { exact: true })).toBeVisible();
    await expect(page.getByText(new RegExp(`^${person.name} \\(@${person.login}\\) suggested this on \\d+ \\w+ \\d{4}\\. Their kind, task, title, link, by and reason are filled in below\\.`))).toBeVisible();
    await expect(page.getByRole("radio", { name: "Learning resource" })).toBeChecked();
    await expect(page.getByRole("combobox", { name: "Roadmap task" })).toHaveValue(E2E_SUGGESTION_TASK);
    await expect(field(page, "Title")).toHaveValue(useTitle);
    await expect(field(page, "Link")).toHaveValue(`https://example.com/m6c/${tag}/use`);
    await expect(field(page, "By")).toHaveValue("Example Labs");
    await expect(field(page, "Why it's worth it")).toHaveValue("A short, clear made-up walkthrough.");
    await expect(page.getByText("One or two sentences, shown under the title. This is the learner's note to admins: edit it into a line for everyone.")).toBeVisible();
    await expect(page.getByRole("radio", { name: "Optional", exact: true })).toBeChecked();
    await page.getByRole("combobox", { name: "Type" }).selectOption("article");
    await page.getByRole("combobox", { name: "Level" }).selectOption("beginner");
    await page.getByRole("button", { name: "Save draft" }).click();
    await expect(page).toHaveURL(new RegExp(`/admin/content/xr${E2E_SUGGESTION_TASK.slice(1)}-\\d+$`));
    await expect(page.getByRole("status").filter({ hasText: "Draft saved. Learners won't see it until you publish. The suggestion is marked accepted." })).toBeVisible();
    const itemPath = new URL(page.url()).pathname;
    await backLink(page, "All content").click();
    await page.getByRole("link", { name: /^Suggestions/ }).click();
    const accepted = adminCard(page, useTitle);
    await expect(accepted.getByText("Accepted", { exact: true })).toBeVisible();
    await expect(accepted.getByText(`Accepted ${todayLabel()} by Sam Example`)).toBeVisible();
    await expect(accepted.getByRole("link", { name: `Open the item made from “${useTitle}”` })).toHaveAttribute("href", itemPath);

    // ---- It stops waiting while its form is open: nothing is saved, the values stay.
    await gotoReady(page, staleHref);
    await expect(field(page, "Title")).toHaveValue(staleTitle);
    const other = await context.newPage();
    await gotoReady(other, "/admin/content/suggestions");
    await decline(other, staleTitle);
    await other.close();
    const save = page.getByRole("button", { name: "Save draft" });
    await save.click();
    await expect(page.getByRole("alert").filter({ hasText: "Nothing was saved: this suggestion isn't waiting any more." })).toHaveText(
      "Nothing was saved: this suggestion isn't waiting any more. Another admin may have used it, or the learner withdrew it. Check Suggestions before adding it.",
    );
    await expect(page).toHaveURL(/\/admin\/content\/new\?suggestion=/);
    await expect(field(page, "Title")).toHaveValue(staleTitle);
    await expect(save).toBeFocused();
  });
});

test.describe("suggestions at every width", () => {
  test.use({ as: "suggest" });

  test("/suggest never scrolls sideways from 320 to 1280 px", async ({ page }) => {
    await gotoReady(page, "/suggest?task=l5-4");
    for (const width of [320, 390, 768, 1024, 1280]) {
      await page.setViewportSize({ width, height: 900 });
      await expect(formCard(page)).toBeVisible();
      await expectNoSidewaysScroll(page);
    }
  });
});

test.describe("admin suggestions at every width", () => {
  test("/admin/content/suggestions and the add form from one never scroll sideways from 320 to 1280 px", async ({ page }) => {
    await gotoReady(page, "/admin/content/suggestions");
    for (const width of [320, 390, 768, 1024, 1280]) {
      await page.setViewportSize({ width, height: 900 });
      await expect(pageHeading(page)).toBeVisible();
      await expectNoSidewaysScroll(page);
    }
    // Other tests decline, use and withdraw suggestions at the same time (both screen sizes run at
    // once), so the first one listed can stop waiting before it's opened. The add page then says so
    // instead of filling in; open a fresh list and try again. One of the tries must fill in.
    const panel = page.getByText("From a suggestion", { exact: true });
    const missing = page.getByText("That suggestion isn't waiting any more, so nothing was filled in.", { exact: true });
    let listed = false;
    let opened = false;
    for (let attempt = 0; attempt < 3 && !opened; attempt++) {
      if (attempt > 0) await gotoReady(page, "/admin/content/suggestions");
      const use = page.locator("[data-use-draft]").first();
      listed = (await use.count()) > 0;
      if (!listed) break;
      await use.click();
      await expect(panel.or(missing)).toBeVisible();
      opened = await panel.isVisible();
    }
    if (listed) expect(opened, "a waiting suggestion fills in the add form").toBe(true);
    if (opened) {
      for (const width of [320, 390, 1280]) {
        await page.setViewportSize({ width, height: 900 });
        await expectNoSidewaysScroll(page);
      }
    }
  });
});
