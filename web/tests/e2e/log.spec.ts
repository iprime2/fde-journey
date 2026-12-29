// M10 (design spec 13; scope in docs/M10-DESIGN.md): the learning log. A made-up learner ("log",
// one per screen size and attempt, starting with an empty log and the Log switched off, as every new
// user) turns the section on, adds topics, records Good, Shaky and Missed revisions, resolves and
// reopens a weak area, edits the current focus, searches and filters, deletes a topic, hides the
// section again and makes a write-enabled export key. Serial, because the tests build on the same
// person's log. Made-up generic topics only.
import type { Locator, Page } from "@playwright/test";
import { addDays, formatDate, formatWeekdayDate, istDate } from "../../lib/dates";
import { expect, test } from "./fixtures";
import { expectNoSidewaysScroll, gotoReady, isPhone, pageHeading } from "./helpers";

const DESCRIPTION =
  "Topics you've learned and when to revise each one. Spaced revision: you revise a topic after 3 days, then 7, then 21, and a good result moves it to the next gap. Admins never see this.";
const EMPTY = "Nothing in your log yet. Add a topic you've just learned, and the app works out when to revise it: after 3 days, then 7, then 21.";
const HIDDEN = "You've hidden the learning log from your menu.";

/** The person's today (they keep the default zone, India's), "YYYY-MM-DD". */
const today = () => istDate(Date.now());
const daysAgo = (n: number) => addDays(today(), -n);
const inDays = (n: number) => formatWeekdayDate(addDays(today(), n));
/** The topic page's "Next revision" fact also shows the year when it isn't this year (TopicEditor). */
const inDaysFact = (n: number) => {
  const year = addDays(today(), n).slice(0, 4);
  return year === today().slice(0, 4) ? inDays(n) : `${inDays(n)} ${year}`;
};

const addButton = (page: Page) => page.getByRole("button", { name: "Add topic", exact: true });
const addForm = (page: Page) => page.getByRole("region", { name: "New topic" });
const dueCard = (page: Page) => page.getByRole("region", { name: "Due for revision" });
const topicsCard = (page: Page) => page.getByRole("region", { name: "Topics", exact: true });
const weakCard = (page: Page) => page.getByRole("region", { name: "Weak areas" });
const topicLink = (scope: Page | Locator, name: string) => scope.getByRole("link", { name, exact: true });
const recordButton = (page: Page, name: string) => page.getByRole("button", { name: `Record revision: ${name}`, exact: true });
const revisionDialog = (page: Page) => page.getByRole("dialog", { name: /^Record revision / });
const sectionLinks = (page: Page) => page.locator('nav[aria-label="Sections"] a[href="/log"]');
/** The desktop sidebar's Log link (the phone bar has no counts). */
const sidebarLog = (page: Page) => page.getByRole("navigation", { name: "Sections" }).getByRole("link", { name: /^Log(, \d+ due)?$/ });
const fact = (page: Page, label: string) =>
  page.locator("dl > div").filter({ has: page.locator("dt", { hasText: new RegExp(`^${label}$`) }) }).locator("dd").filter({ visible: true });

async function addTopic(page: Page, name: string, firstLearned?: string) {
  await addButton(page).click();
  const form = addForm(page);
  await form.getByRole("textbox", { name: "Topic", exact: true }).fill(name);
  if (firstLearned) await form.getByLabel("First learned", { exact: true }).fill(firstLearned);
  await form.getByRole("button", { name: "Save topic" }).click();
  await expect(page.getByRole("status").filter({ hasText: `Added ${name}.` })).toBeVisible();
  await expect(addButton(page)).toBeFocused();
}

async function record(page: Page, name: string, result: "Good" | "Shaky" | "Missed", opts: { weakArea?: boolean } = {}) {
  await recordButton(page, name).click();
  const dialog = revisionDialog(page);
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole("radio", { name: "Good" })).toBeFocused();
  await dialog.getByRole("radio", { name: result }).check();
  if (opts.weakArea) await dialog.getByRole("checkbox", { name: "Add as a weak area" }).check();
  await dialog.getByRole("button", { name: "Save revision" }).click();
  await expect(dialog).toBeHidden();
}

/** The Revise list in Home's Today card. */
const revise = (page: Page) => page.getByRole("region", { name: "Today", exact: true }).getByRole("list", { name: "Revise" });

test.describe("the learning log", () => {
  test.use({ as: "log" });
  test.describe.configure({ mode: "serial" });

  test("off for a new user: the page works with the hidden banner, and Settings turns it on", async ({ page }) => {
    await gotoReady(page, "/log");
    await expect(page).toHaveTitle("Learning log · FDE Journey");
    await expect(pageHeading(page)).toHaveText("Learning log");
    await expect(page.getByText(DESCRIPTION)).toBeVisible();
    const banner = page.getByRole("status").filter({ hasText: HIDDEN });
    await expect(banner).toBeVisible();
    await expect(sectionLinks(page)).toHaveCount(0);
    await expect(page.locator('nav[aria-label="Sections"] [aria-current="page"]')).toHaveCount(0);
    // Nothing yet: the empty state; the focus line still shows; no toolbar or cards.
    await expect(page.getByText(EMPTY)).toBeVisible();
    await expect(page.getByRole("button", { name: "Set a focus" })).toBeVisible();
    await expect(page.getByRole("searchbox", { name: "Search this page" })).toHaveCount(0);
    await expect(dueCard(page)).toHaveCount(0);

    await banner.getByRole("link", { name: "Turn it back on in Settings" }).click();
    await expect(page).toHaveURL("/settings");
    const log = page.getByRole("switch", { name: "Learning log" });
    await expect(log).not.toBeChecked();
    await expect(log).toHaveAccessibleDescription("Topics you've learned, when each one is due for revision, and your weak areas.");
    // After Jobs; the weekly plan's row is the last one (design spec 15.2).
    const rowNames = await page.locator("section", { has: page.getByRole("heading", { name: "Sections" }) }).locator("li .type-body-strong").allTextContents();
    expect(rowNames.slice(-3)).toEqual(["Jobs", "Learning log", "Weekly plan"]);
    await log.click();
    await expect(log).toBeChecked();
    await expect(sectionLinks(page)).not.toHaveCount(0);

    await gotoReady(page, "/log");
    await expect(page.getByText(HIDDEN)).toHaveCount(0);
    if (isPhone(test.info())) {
      // Never a bar cell: the More sheet's second row, after Insights.
      const more = page.getByRole("button", { name: /^More/ });
      await more.click();
      const rows = page.locator(`[id="${await more.getAttribute("aria-controls")}"] ul`).first().getByRole("link");
      await expect(rows.nth(0)).toHaveAccessibleName("Insights");
      await expect(rows.nth(1)).toHaveAccessibleName("Log");
      await expect(rows.nth(1)).toHaveAttribute("aria-current", "page");
      await page.keyboard.press("Escape");
    } else {
      // After Insights, current, and no count at 0.
      const names = await page.getByRole("navigation", { name: "Sections" }).getByRole("link").allTextContents();
      expect(names.slice(0, 3)).toEqual(["Home", "Insights", "Log"]);
      expect(names[3]).toMatch(/^Roadmap/);
      await expect(sidebarLog(page)).toHaveAccessibleName("Log");
      await expect(sidebarLog(page)).toHaveAttribute("aria-current", "page");
    }
    await expectNoSidewaysScroll(page);
  });

  test("add topics: checks, the result line, the linked item, a duplicate, the due count and Home's card", async ({ page }) => {
    await gotoReady(page, "/");
    // Nothing due: no Revise group on Home.
    await expect(revise(page)).toHaveCount(0);
    await expect(page.getByRole("region", { name: "Today", exact: true })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Revise" })).toHaveCount(0);

    await gotoReady(page, "/log");
    await addButton(page).click();
    const form = addForm(page);
    const name = form.getByRole("textbox", { name: "Topic", exact: true });
    await expect(name).toBeFocused();
    await expect(addButton(page)).toHaveCount(0);
    await expect(form.getByLabel("First learned", { exact: true })).toHaveValue(today());

    // Required only on save.
    await form.getByRole("button", { name: "Save topic" }).click();
    await expect(form.getByRole("alert")).toHaveText("Fix the 1 problem above, then save again.");
    await expect(form.getByText("Add the topic's name.")).toBeVisible();
    await expect(name).toBeFocused();
    await expect(name).toHaveAttribute("aria-invalid", "true");

    // A linked item: Section, then Item, then the link to it.
    await name.fill("Chunking strategies");
    await form.getByRole("combobox", { name: "Section" }).selectOption({ label: "Roadmap tasks" });
    const item = form.getByRole("combobox", { name: "Item" });
    await item.selectOption({ index: 1 });
    await expect(form.getByRole("link", { name: /^Open the linked item: / })).toHaveAttribute("href", /^\/roadmap#item-l\d+-\d+$/);
    await name.press("Enter");
    await expect(page.getByRole("status").filter({ hasText: `Added Chunking strategies. First revision: ${inDays(3)}.` })).toBeVisible();
    await expect(addButton(page)).toBeFocused();
    await expect(page.getByRole("link", { name: "Add details: Chunking strategies", exact: true })).toHaveAttribute("href", /^\/log\/[0-9a-f-]{36}$/);
    await expect(topicLink(topicsCard(page), "Chunking strategies")).toBeVisible();
    await expect(topicsCard(page).getByText(`Due ${inDays(3)}`)).toBeVisible();

    // Learned earlier: already due.
    await addButton(page).click();
    await addForm(page).getByRole("textbox", { name: "Topic", exact: true }).fill("Reranking");
    await addForm(page).getByLabel("First learned", { exact: true }).fill(daysAgo(5));
    await addForm(page).getByRole("button", { name: "Save topic" }).click();
    await expect(page.getByRole("status").filter({ hasText: "Added Reranking. It's due for revision today." })).toBeVisible();
    await expect(topicLink(dueCard(page), "Reranking")).toBeVisible();
    await expect(dueCard(page).getByText("Overdue by 2 days")).toBeVisible();

    // The same name, ignoring case: "Open it".
    await addButton(page).click();
    await addForm(page).getByRole("textbox", { name: "Topic", exact: true }).fill("chunking Strategies");
    await addForm(page).getByRole("button", { name: "Save topic" }).click();
    await expect(addForm(page).getByText("You already have a topic called “Chunking strategies”.")).toBeVisible();
    await expect(addForm(page).getByRole("link", { name: "Open Chunking strategies" })).toBeVisible();
    await addForm(page).getByRole("button", { name: "Cancel" }).click();
    await expect(addButton(page)).toBeFocused();

    await addTopic(page, "Embedding models", daysAgo(4));
    await addTopic(page, "Prompt caching", daysAgo(3));

    // The summary and the menu count.
    await expect(fact(page, "Due today")).toHaveText("3 (2 overdue)");
    await expect(fact(page, "Learned")).toHaveText("0");
    await expect(fact(page, "Open weak areas")).toHaveText("0");
    if (!isPhone(test.info())) await expect(sidebarLog(page)).toHaveAccessibleName("Log, 3 due");

    // Home: most overdue first, the link to the Due filter.
    await gotoReady(page, "/");
    const card = page.getByRole("region", { name: "Today", exact: true });
    await expect(revise(page).getByRole("listitem")).toHaveText([/^→Reranking\s*Overdue by 2 days$/, /^→Embedding models\s*Overdue by 1 day$/, /^→Prompt caching\s*Due today$/]);
    await expect(card.getByRole("link", { name: "Learning log, 3 due" })).toHaveAttribute("href", "/log?status=due");
    await expectNoSidewaysScroll(page);
  });

  test("record Good, Shaky and Missed: the due date moves, and Missed offers a weak area", async ({ page }) => {
    await gotoReady(page, "/log");
    // The Dialog shows what each result does; none is chosen.
    await recordButton(page, "Reranking").click();
    const dialog = revisionDialog(page);
    await expect(dialog).toHaveAccessibleName("Record revision Reranking · now on the 3-day stage");
    await expect(dialog.getByRole("radio", { name: "Good" })).toHaveAccessibleDescription(`Moves to the 7-day stage. Next revision: ${inDays(7)}.`);
    await expect(dialog.getByRole("radio", { name: "Shaky" })).toHaveAccessibleDescription(`Stays at the 3-day stage. Next revision: ${inDays(3)}.`);
    await expect(dialog.getByRole("radio", { name: "Missed" })).toHaveAccessibleDescription(`Stays at the 3-day stage. Next revision: ${inDays(3)}.`);
    // No result: refused.
    await dialog.getByRole("button", { name: "Save revision" }).click();
    await expect(dialog.getByText("Choose how it went.")).toBeVisible();
    await expect(dialog.getByRole("alert")).toHaveText("Fix the 1 problem above, then save again.");
    // A score needs both numbers.
    await dialog.getByRole("radio", { name: "Good" }).check();
    await dialog.getByRole("textbox", { name: "Right answers" }).fill("2");
    await dialog.getByRole("button", { name: "Save revision" }).click();
    await expect(dialog.getByText("Fill in both numbers, such as 2 of 3, or leave both empty.")).toBeVisible();
    await expect(dialog.getByRole("textbox", { name: "Out of" })).toBeFocused();
    await dialog.getByRole("textbox", { name: "Out of" }).fill("3");
    await dialog.getByRole("textbox", { name: "Note (optional)" }).fill("Mixed up the two reranker types");
    await dialog.getByRole("button", { name: "Save revision" }).click();
    await expect(dialog).toBeHidden();
    const line = dueCard(page).getByRole("status");
    await expect(line).toHaveText(`Recorded Good for Reranking. Next revision: ${inDays(7)}.`);
    // The row left Due for Topics, and focus moved to the next row's button.
    await expect(topicLink(topicsCard(page), "Reranking")).toBeVisible();
    await expect(recordButton(page, "Reranking")).toHaveCount(0);
    await expect(recordButton(page, "Embedding models")).toBeFocused();

    await record(page, "Embedding models", "Shaky");
    await expect(line).toHaveText(`Recorded Shaky for Embedding models. Next revision: ${inDays(3)}.`);

    // Missed: the weak area, filled in with the topic's name, saves with the revision.
    await recordButton(page, "Prompt caching").click();
    await expect(revisionDialog(page).getByRole("checkbox", { name: "Add as a weak area" })).toHaveCount(0);
    await revisionDialog(page).getByRole("radio", { name: "Missed" }).check();
    await revisionDialog(page).getByRole("checkbox", { name: "Add as a weak area" }).check();
    await expect(revisionDialog(page).getByRole("textbox", { name: "Weak area" })).toHaveValue("Prompt caching");
    await revisionDialog(page).getByRole("button", { name: "Save revision" }).click();
    await expect(line).toHaveText(`Recorded Missed for Prompt caching. Next revision: ${inDays(3)}. Added “Prompt caching” to your weak areas.`);
    await expect(dueCard(page).getByText(`Nothing due today. Next up: Chunking strategies, ${inDays(3)}.`)).toBeVisible();
    await expect(dueCard(page).getByRole("heading", { name: "Due for revision" })).toBeFocused();
    await expect(weakCard(page).getByRole("button", { name: "Resolve: Prompt caching" })).toBeVisible();
    // Tied to its topic: "Opened … · Topic: Prompt caching", a link.
    await expect(weakCard(page).getByRole("link", { name: "Prompt caching" })).toHaveAttribute("href", /^\/log\/[0-9a-f-]{36}$/);
    await expect(fact(page, "Due today")).toHaveText("0");
    await expect(fact(page, "Open weak areas")).toHaveText("1");
    if (!isPhone(test.info())) await expect(sidebarLog(page)).toHaveAccessibleName("Log");

    // The topic's page: the schedule and the history.
    await topicLink(topicsCard(page), "Reranking").click();
    await expect(page).toHaveTitle("Learning topic · FDE Journey");
    await expect(pageHeading(page)).toHaveText("Reranking");
    await expect(fact(page, "Stage")).toHaveText("7-day");
    await expect(fact(page, "Next revision")).toHaveText(inDaysFact(7));
    const history = page.getByRole("region", { name: "Revision history" }).getByRole("listitem");
    await expect(history).toHaveCount(1);
    await expect(history.first()).toContainText("Good · 2 of 3");
    await expect(history.first()).toContainText(formatDate(today()));
    await expect(history.first()).toContainText("Mixed up the two reranker types");

    // Home: nothing due, so no Revise group.
    await gotoReady(page, "/");
    await expect(revise(page)).toHaveCount(0);
    await expect(page.getByRole("region", { name: "Today", exact: true })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Revise" })).toHaveCount(0);
  });

  test("resolve and reopen a weak area", async ({ page }) => {
    await gotoReady(page, "/log");
    const card = weakCard(page);
    await card.getByRole("button", { name: "Resolve: Prompt caching" }).click();
    await expect(page.getByRole("status").filter({ hasText: "Resolved: Prompt caching" })).toBeAttached();
    await expect(card.getByText("No open weak areas.")).toBeVisible();
    await expect(card.getByRole("button", { name: "Add weak area" })).toBeFocused();
    const fold = card.getByRole("button", { name: "Resolved (1)" });
    await expect(fold).toHaveAttribute("aria-expanded", "false");
    await fold.click();
    await expect(card.getByText(`Opened ${formatDate(today()).slice(0, -5)} · Resolved ${formatDate(today()).slice(0, -5)}`)).toBeVisible();
    // After a reload too.
    await gotoReady(page, "/log");
    await expect(fact(page, "Open weak areas")).toHaveText("0");
    await weakCard(page).getByRole("button", { name: "Resolved (1)" }).click();
    await weakCard(page).getByRole("button", { name: "Reopen: Prompt caching" }).click();
    await expect(page.getByRole("status").filter({ hasText: "Reopened: Prompt caching" })).toBeAttached();
    await expect(weakCard(page).getByRole("button", { name: "Resolve: Prompt caching" })).toBeVisible();

    // Add one by hand.
    await weakCard(page).getByRole("button", { name: "Add weak area" }).click();
    await weakCard(page).getByRole("textbox", { name: "Weak area" }).fill("Mixing up recall and precision");
    await weakCard(page).getByRole("button", { name: "Save weak area" }).click();
    await expect(weakCard(page).getByRole("button", { name: "Resolve: Mixing up recall and precision" })).toBeVisible();
    await expect(fact(page, "Open weak areas")).toHaveText("2");
  });

  test("edit the current focus", async ({ page }) => {
    await gotoReady(page, "/log");
    await page.getByRole("button", { name: "Set a focus" }).click();
    const field = page.getByRole("textbox", { name: "Current focus (optional)" });
    await expect(field).toBeFocused();
    // Escape cancels.
    await field.fill("Something");
    await field.press("Escape");
    await expect(page.getByRole("button", { name: "Set a focus" })).toBeFocused();
    await page.getByRole("button", { name: "Set a focus" }).click();
    await field.fill("x".repeat(214));
    await field.press("Enter");
    await expect(page.getByText("The focus can be up to 200 characters. This has 214.")).toBeVisible();
    await field.fill("RAG evaluation this week");
    await field.press("Enter");
    await expect(page.getByText("RAG evaluation this week", { exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Edit current focus" })).toBeFocused();
    await expect(page.getByRole("status").filter({ hasText: "Current focus saved." })).toBeAttached();
    await gotoReady(page, "/log");
    await expect(page.getByText("RAG evaluation this week", { exact: true })).toBeVisible();
  });

  test("search and filter, in the address", async ({ page }) => {
    await gotoReady(page, "/log");
    const search = page.getByRole("searchbox", { name: "Search this page" });
    await search.fill("rerank");
    await expect(page.getByRole("status").filter({ hasText: /^1 topic shown$/ })).toBeAttached();
    await expect(topicLink(page, "Reranking")).toBeVisible();
    await expect(topicLink(page, "Embedding models")).toBeHidden();
    await expect(page).toHaveURL(/\/log\?q=rerank$/);

    await search.fill("");
    const show = page.getByRole("combobox", { name: "Show" });
    await show.selectOption({ label: "Weak area" });
    await expect(page).toHaveURL(/\/log\?status=weak$/);
    await expect(topicLink(topicsCard(page), "Prompt caching")).toBeVisible();
    await expect(topicLink(page, "Reranking")).toBeHidden();
    await expect(weakCard(page).getByRole("button", { name: "Resolve: Mixing up recall and precision" })).toBeVisible();

    await show.selectOption({ label: "Added by Claude" });
    await expect(page.getByText("Nothing added by Claude yet.")).toBeVisible();
    await show.selectOption({ label: "Due" });
    await expect(page.getByText("Nothing is due today.")).toBeVisible();

    // Home's link opens the Due filter.
    await gotoReady(page, "/log?status=learned");
    await expect(page.getByRole("combobox", { name: "Show" })).toHaveValue("learned");
    await expect(page.getByText("No learned topics yet. A topic is learned after a Good revision at the 21-day stage.")).toBeVisible();

    await gotoReady(page, "/log?q=nothing-like-this");
    await page.getByRole("button", { name: "Clear search and filter" }).click();
    await expect(page.getByRole("searchbox", { name: "Search this page" })).toBeFocused();
    await expect(page).toHaveURL(/\/log$/);
    await expectNoSidewaysScroll(page);
  });

  test("edit a topic, then delete it with the Dialog", async ({ page }) => {
    await gotoReady(page, "/log");
    await topicLink(page, "Embedding models").click();
    await expect(pageHeading(page)).toHaveText("Embedding models");
    await page.getByRole("combobox", { name: "Confidence (optional)" }).selectOption("4");
    await page.getByRole("textbox", { name: "Notes (optional)" }).fill("Compare two open models on the sample set.");
    await page.getByRole("button", { name: "Save changes" }).click();
    await expect(page.getByRole("status").filter({ hasText: /^Saved\.$/ })).toBeVisible();
    await expect(page.getByText("42 of 2,000 characters")).toBeVisible();
    // A next revision in the past is refused.
    await page.getByLabel("Next revision", { exact: true }).fill(daysAgo(1));
    await page.getByRole("button", { name: "Save changes" }).click();
    await expect(page.getByText("Choose today or a later date.")).toBeVisible();
    await page.getByLabel("Next revision", { exact: true }).fill(addDays(today(), 3));

    await page.getByRole("button", { name: "Delete topic" }).click();
    const dialog = page.getByRole("dialog", { name: "Delete Embedding models?" });
    await expect(dialog).toHaveAccessibleDescription("This deletes the topic and its 1 revision for good. It can't be undone.");
    await expect(dialog.getByRole("button", { name: "Cancel" })).toBeFocused();
    await dialog.getByRole("button", { name: "Delete" }).click();
    await expect(page).toHaveURL("/log");
    await expect(page.getByRole("status").filter({ hasText: "Deleted Embedding models." })).toBeVisible();
    await expect(topicLink(page, "Embedding models")).toHaveCount(0);
  });

  test("a write-enabled export key is made in Settings", async ({ page }) => {
    await gotoReady(page, "/settings");
    const box = page.getByRole("checkbox", { name: "Can add to my learning log" });
    await expect(box).not.toBeChecked();
    await expect(box).toHaveAccessibleDescription(
      "Lets Claude record topics, revision results and weak areas. It can't delete anything or change anything else. You can't turn this on later: make a new key instead.",
    );
    await box.check();
    await page.getByRole("button", { name: "Create a key" }).click();
    await expect(page.getByRole("textbox", { name: "Your new key" })).toBeFocused();
    await expect(page.getByText("This key can also add to your learning log.")).toBeVisible();
    // Off again after each key.
    await expect(box).not.toBeChecked();
    await expect(page.getByText("Can add to your learning log · Never used", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Done" }).click();
    await page.getByRole("button", { name: /^Revoke the key created / }).click();
    const dialog = page.getByRole("dialog", { name: "Revoke this key?" });
    await expect(dialog).toHaveAccessibleDescription(/can't read your data or add to your learning log any more\. This can't be undone\.$/);
    await dialog.getByRole("button", { name: "Revoke" }).click();
    await expect(page.getByText("No keys yet.")).toBeVisible();
  });

  test("hidden again: the banner on /log and the topic page, no menu link, no Home card", async ({ page }) => {
    // Make something due, so Home's card would show if the section were on.
    await gotoReady(page, "/log");
    await addTopic(page, "Eval metrics", daysAgo(3));
    await gotoReady(page, "/");
    await expect(revise(page)).toBeVisible();

    await gotoReady(page, "/settings");
    await page.getByRole("switch", { name: "Learning log" }).click();
    await expect(page.getByRole("switch", { name: "Learning log" })).not.toBeChecked();
    await expect(sectionLinks(page)).toHaveCount(0);
    await gotoReady(page, "/");
    await expect(revise(page)).toHaveCount(0);
    await gotoReady(page, "/log");
    await expect(page.getByRole("status").filter({ hasText: HIDDEN })).toBeVisible();
    // The page still works.
    await expect(topicLink(dueCard(page), "Eval metrics")).toBeVisible();
    await topicLink(dueCard(page), "Eval metrics").click();
    await expect(pageHeading(page)).toHaveText("Eval metrics");
    await expect(page.getByRole("status").filter({ hasText: HIDDEN })).toBeVisible();
  });

  test("no sideways scroll from 320 to 1280 px", async ({ page }) => {
    await gotoReady(page, "/log");
    const href = await topicLink(page, "Reranking").getAttribute("href");
    for (const width of [320, 390, 768, 1024, 1280]) {
      await page.setViewportSize({ width, height: 900 });
      await gotoReady(page, "/log");
      await expectNoSidewaysScroll(page);
      await gotoReady(page, href!);
      await expectNoSidewaysScroll(page);
      await page.getByRole("button", { name: "Record revision" }).click();
      await expect(revisionDialog(page)).toBeVisible();
      await expectNoSidewaysScroll(page);
      await revisionDialog(page).getByRole("button", { name: "Cancel" }).click();
    }
  });
});
