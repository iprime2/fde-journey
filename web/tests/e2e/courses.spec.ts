// Courses & badges (/courses): every course grouped by provider, its chips, ticks, notes, search,
// the badge and phase filter, the navigation item and the layout at phone and desktop width. M14:
// the Claude FDE path card, its row labels and the path filter, which lists the path in order.
// Tests that save use course ids no other test uses, different on desktop and phone (helpers.ts).
import type { Locator, Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import type { Request } from "@playwright/test";
import { msUntilNextIstMidnight } from "../../lib/dates";
import { EXAMPLE_NOTE, SAVE_FAILED_TEXT, WAITING_TEXT, announced, boxOf, expectNoSidewaysScroll, failSaves, forProject, gotoReady, isPhone, pageHeading, shownLine } from "./helpers";

// M23 added Microsoft, Google, MongoDB and NVIDIA (cr33 to cr41); M27 AWS and Databricks (cr42, cr43; cr44 is Google's); M37 three more from OpenAI Academy (cr45 to cr47).
const PROVIDER_CARDS = [
  "OpenAI developer tracks",
  "OpenAI Academy",
  "Anthropic Claude Academy",
  "Microsoft Applied Skills",
  "Google Skills",
  "MongoDB University",
  "NVIDIA Deep Learning Institute",
  "AWS microcredentials",
  "Databricks Academy",
];
const PATH_CARD = "Claude FDE path";
const FILTER_LABEL = "Filter by badge, top pick, path or phase";
/** The app's titles of the path's 11 courses, in path order (content/courses.ts, CLAUDE_FDE_PATH). */
const PATH_TITLES = [
  "AI capabilities and limitations",
  "AI Fluency for builders",
  "Claude Platform and Model Foundations",
  "Choosing a Claude model for work",
  "Claude Platform 101",
  "Claude Code 101",
  "Claude Code in action",
  "Introduction to Model Context Protocol",
  "Introduction to agent skills",
  "Delivery Methodology",
  "Driving enterprise adoption of Claude",
];
const TOP_PICK_LEAD = "Top pick for the FDE role:";

// These tests read inside the Claude FDE path card, which is closed on a first visit (M34).
test.use({ seedOpenPath: true });

/** A card's h2 text: since M34 the title follows the caret of its disclosure button. */
const cardHeadings = (...titles: string[]) => titles.map((t) => `›${t}`);

/** The value beside a header fact ("Done", "Badges earned"). */
const fact = (page: Page, label: string) => page.locator("header dl > div").filter({ has: page.locator("dt", { hasText: label }) }).locator("dd");

const card = (page: Page, title: string) => page.locator("section", { has: page.getByRole("heading", { level: 2, name: title, exact: true }) });

const ticks = (scope: Page | Locator) => scope.getByRole("checkbox", { name: /^Mark done: / });

/** "3 of 47" -> 3. */
const firstNumber = async (l: Locator) => Number((await l.textContent())?.split(" ")[0]);

test.describe("courses and badges", () => {
  test("lists all 47 courses, grouped by provider, with their chips and links", async ({ page }) => {
    await gotoReady(page, "/courses");
    await expect(pageHeading(page)).toHaveText("Courses & badges");
    await expect(page).toHaveTitle("Courses & badges · FDE Journey");
    await expect(page.getByRole("heading", { level: 2 })).toHaveText(cardHeadings(PATH_CARD, ...PROVIDER_CARDS));
    await expect(ticks(page)).toHaveCount(47);
    await expect(ticks(card(page, "OpenAI developer tracks"))).toHaveCount(3);
    await expect(ticks(card(page, "OpenAI Academy"))).toHaveCount(11);
    await expect(ticks(card(page, "Anthropic Claude Academy"))).toHaveCount(21);
    await expect(ticks(card(page, "Microsoft Applied Skills"))).toHaveCount(3);
    await expect(ticks(card(page, "Google Skills"))).toHaveCount(4);
    await expect(ticks(card(page, "MongoDB University"))).toHaveCount(2);
    await expect(ticks(card(page, "NVIDIA Deep Learning Institute"))).toHaveCount(1);
    await expect(ticks(card(page, "AWS microcredentials"))).toHaveCount(1);
    await expect(ticks(card(page, "Databricks Academy"))).toHaveCount(1);

    // Four header facts (Before applying from M21); the stated length says how many of the 47 courses give one.
    await expect(page.locator("header dl dt")).toHaveText(["Done", "Badges earned", "Before applying", "Stated length"]);
    await expect(fact(page, "Stated length")).toHaveText("67–72 h (30 of 47 courses)");

    // A course with a badge: the Badge tag (outlined, not a filled status chip), its place (from M23
    // its badge phase), length as meta, and a title link to a new tab.
    const api = page.locator("#item-cr12");
    const badge = api.getByText("Badge", { exact: true });
    await expect(badge).toBeVisible();
    await expect(badge).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
    await expect(api.getByText("Badges · 22–28 Feb", { exact: true })).toBeVisible();
    await expect(api.getByText("67 lessons · 9 h", { exact: true })).toBeVisible();
    const link = api.getByRole("link", { name: /^Building with the Claude API/ });
    await expect(link).toHaveAttribute("href", "https://academy.claude.com/courses/building-with-the-claude-api");
    await expect(link).toHaveAttribute("target", "_blank");

    // A course without a badge: only its phase chip, length and level as meta.
    const tracks = page.locator("#item-cr1");
    await expect(tracks.getByText("Badge", { exact: true })).toHaveCount(0);
    await expect(tracks.getByText("2–4 h · Intermediate", { exact: true })).toBeVisible();

    // A top pick says so in bold at the start of its why line; it is not a chip.
    const pick = page.locator("#item-cr25");
    const lead = pick.locator("b", { hasText: TOP_PICK_LEAD });
    await expect(lead).toBeVisible();
    await expect(lead).toHaveCSS("font-weight", "600");
    await expect(pick).toContainText(`${TOP_PICK_LEAD} it pairs with the AWS certifications.`);
    await expect(pick.getByText("Badges · 22–28 Feb", { exact: true })).toBeVisible();
    await expect(page.locator("b", { hasText: TOP_PICK_LEAD })).toHaveCount(6);
    await expect(page.getByText("Top pick", { exact: true })).toHaveCount(0);

    // The card sub lines say what each provider gives.
    await expect(card(page, "OpenAI Academy").getByText(/an official badge from Accredible, a service that issues digital certificates\. Only the three Foundations courses give a length\.$/)).toBeVisible();

    // The small print and its sources, labelled like the cards.
    await expect(page.getByText("Lengths and badges from the providers' pages, checked 26 Nov 2026.", { exact: false })).toBeVisible();
    await expect(page.getByRole("link", { name: /^OpenAI Academy/ })).toHaveAttribute("href", "https://academy.openai.com/pages/courses");
    await expect(page.getByRole("link", { name: /^Anthropic Claude Academy/ })).toHaveAttribute("href", "https://academy.claude.com/courses");
    await expect(
      page.getByText("Microsoft, Google, MongoDB and NVIDIA facts from their pages, checked 17 Dec 2026; AWS, Databricks and Prompt Design in Vertex AI checked 21 Dec 2026.", {
        exact: false,
      }),
    ).toBeVisible();
  });

  test("a tick saves, counts towards badges earned and survives a reload", async ({ page }, testInfo) => {
    // Both give a badge and neither is on the Claude FDE path, whose counts the path test reads.
    // No other test touches these ids. The phone's is cr23, not cr9: M27 made cr9 an optional badge
    // of Badges · OpenAI, whose optional count the phone's stages test reads at the same time.
    const item = forProject(
      testInfo,
      { id: "cr12", title: "Building with the Claude API", card: "Anthropic Claude Academy" },
      { id: "cr23", title: "Building effective human-agent teams (beta)", card: "Anthropic Claude Academy" },
    );
    await gotoReady(page, "/courses");
    const tick = page.getByRole("checkbox", { name: `Mark done: ${item.title}` });
    if (await tick.isChecked()) {
      // A retried run starts from an unticked box.
      await tick.click();
      await expect(tick).not.toBeChecked();
      await page.waitForLoadState("networkidle");
    }
    const doneBefore = await firstNumber(fact(page, "Done"));
    const badgesBefore = await firstNumber(fact(page, "Badges earned"));

    await tick.click();
    await expect(tick).toBeChecked();
    await expect.poll(() => firstNumber(fact(page, "Done"))).toBe(doneBefore + 1);
    await expect.poll(() => firstNumber(fact(page, "Badges earned"))).toBe(badgesBefore + 1);
    if (!isPhone(testInfo)) {
      const nav = page.getByRole("navigation", { name: "Sections" });
      await expect(nav.getByRole("link", { name: `Courses ${doneBefore + 1} of 47 done` })).toBeVisible();
    }

    await page.reload();
    await page.waitForLoadState("networkidle");
    await expect(tick).toBeChecked();
    await expect(fact(page, "Done")).toHaveText(`${doneBefore + 1} of 47`);

    await tick.click();
    await expect(tick).not.toBeChecked();
    await expect.poll(() => firstNumber(fact(page, "Done"))).toBe(doneBefore);
    await page.reload();
    await page.waitForLoadState("networkidle");
    await expect(tick).not.toBeChecked();
  });

  test("a note on a course saves and survives a reload", async ({ page }, testInfo) => {
    const item = forProject(testInfo, { id: "cr18", title: "Introduction to Model Context Protocol" }, { id: "cr19", title: "Model Context Protocol: Advanced topics" });
    await gotoReady(page, "/courses");
    const row = page.locator(`#item-${item.id}`);
    const note = row.getByRole("textbox", { name: `Note for ${item.title}` });
    const edit = row.getByRole("button", { name: /^(Add note|Edit note)$/ });
    await edit.click();
    await expect(note).toBeFocused();
    await expect(note).toHaveAttribute("placeholder", "What did you learn? Key points, questions… Put your badge link in the link field.");
    await note.fill("");
    await note.pressSequentially(EXAMPLE_NOTE);
    await expect(shownLine(row, "Saved")).toBeVisible();
    await expect(announced(row)).toHaveText("Saved");

    await page.reload();
    await page.waitForLoadState("networkidle");
    await expect(row.getByText(EXAMPLE_NOTE)).toBeVisible();
    await expect(row.getByRole("button", { name: "Edit note" })).toBeVisible();
  });

  test("search filters the courses and keeps the cards that match", async ({ page }) => {
    await gotoReady(page, "/courses");
    const search = page.getByRole("searchbox", { name: "Search this page" });
    await expect(search).toHaveAttribute("placeholder", "Search courses…");
    await search.fill("bedrock");
    await expect(ticks(page).filter({ visible: true })).toHaveCount(1);
    await expect(page.getByRole("checkbox", { name: "Mark done: Claude with Amazon Bedrock" })).toBeVisible();
    await expect(page.getByRole("heading", { level: 2, name: "OpenAI developer tracks" })).toBeHidden();
    await expect(page).toHaveURL("/courses?q=bedrock");

    // The provider, the chips, the full phase name and top picks are searchable too.
    await search.fill("openai academy");
    await expect(ticks(page).filter({ visible: true })).toHaveCount(11);
    // cr2, cr21 and cr22 (M27 put cr9 in Badges · OpenAI, so it shows that phase instead).
    await search.fill("agents and harnesses");
    await expect(ticks(page).filter({ visible: true })).toHaveCount(3);
    await search.fill("top pick");
    await expect(ticks(page).filter({ visible: true })).toHaveCount(6);

    await search.fill("no course has this");
    await expect(page.getByText("Nothing matches this search or filter.")).toBeVisible();
    await page.getByRole("button", { name: "Clear search and filter" }).click();
    await expect(search).toBeFocused();
    await expect(ticks(page).filter({ visible: true })).toHaveCount(47);
  });

  test("the badge, top pick and phase filter narrows the list and stays in the address", async ({ page }) => {
    await gotoReady(page, "/courses");
    const filter = page.getByRole("combobox", { name: FILTER_LABEL });
    await expect(filter).toHaveValue("");

    // Credentials and certificates (cr33 to cr36) count as badges too (M23), and M27's three and M37's three.
    await filter.selectOption({ label: "With a badge" });
    await expect(ticks(page).filter({ visible: true })).toHaveCount(37);
    await expect(page.locator("#item-cr21")).toBeHidden();
    await expect(page).toHaveURL("/courses?tag=badge");

    await page.reload();
    await page.waitForLoadState("networkidle");
    await expect(filter).toHaveValue("badge");
    await expect(ticks(page).filter({ visible: true })).toHaveCount(37);

    // A course in a badge phase is listed under it, not its roadmap phase (M23): Phase 7 keeps cr3 only.
    await filter.selectOption({ label: "Phase 7 · Evaluation" });
    await expect(ticks(page).filter({ visible: true })).toHaveCount(1);
    await expect(page.locator("#item-cr3")).toBeVisible();
    // Only the OpenAI developer tracks card has a match; the path card above the toolbar always shows.
    await expect(page.getByRole("heading", { level: 2 }).filter({ visible: true })).toHaveText(cardHeadings(PATH_CARD, "OpenAI developer tracks"));

    await filter.selectOption({ label: "Top picks" });
    await expect(ticks(page).filter({ visible: true })).toHaveCount(6);

    await filter.selectOption({ label: "All courses" });
    await expect(ticks(page).filter({ visible: true })).toHaveCount(47);
    await expect(page).toHaveURL("/courses");
  });

  test("fits the screen at 320, 390, 768 and 1280 px", async ({ page }) => {
    test.skip(isPhone(test.info()), "sets its own screen sizes");
    for (const width of [320, 390, 768, 1280]) {
      await page.setViewportSize({ width, height: 900 });
      await gotoReady(page, "/courses");
      await expectNoSidewaysScroll(page);
      // A long place chip stays inside its row.
      const chip = page.locator("#item-cr12").getByText("Badges · 22–28 Feb", { exact: true });
      const [chipBox, rowBox] = [await boxOf(chip), await boxOf(page.locator("#item-cr12"))];
      expect(chipBox.x + chipBox.width, `${width} px`).toBeLessThanOrEqual(rowBox.x + rowBox.width);
      // No chip wraps inside itself: every row chip is one line, as tall as the others.
      const heights = await page.locator('[id^="item-cr"] .item-text > span.flex-wrap > span').evaluateAll((els) => [...new Set(els.map((el) => Math.round(el.getBoundingClientRect().height)))]);
      expect(heights, `${width} px chip heights`).toHaveLength(1);

      // The toolbar (M34, design spec 29.5): the page filter shares a row with Show at 320 px and with
      // the master button at 390 px, below search; from 768 px everything is in the one row.
      const search = await boxOf(page.getByRole("searchbox", { name: "Search this page" }));
      const status = await boxOf(page.getByRole("combobox", { name: "Show" }));
      const filter = await boxOf(page.getByRole("combobox", { name: FILTER_LABEL }));
      const master = await boxOf(page.getByRole("button", { name: "Collapse all course groups" }));
      const rowEnd = search.x + (width === 390 ? status.x + status.width - search.x : search.width);
      if (width === 320) {
        expect(filter.y, `${width} px`).toBeGreaterThan(search.y);
        expect(filter.y, `${width} px`).toBe(status.y);
        expect(master.y, `${width} px`).toBeGreaterThan(filter.y);
        expect(Math.round(filter.x + filter.width), `${width} px`).toBe(Math.round(rowEnd));
      } else if (width === 390) {
        expect(status.y, `${width} px`).toBe(search.y);
        expect(filter.y, `${width} px`).toBeGreaterThan(search.y);
        expect(Math.round(filter.x), `${width} px`).toBe(Math.round(search.x));
        expect(master.y, `${width} px`).toBe(filter.y);
        expect(Math.round(master.x + master.width), `${width} px`).toBe(Math.round(rowEnd));
      } else {
        for (const [name, box] of Object.entries({ status, filter, master })) expect(box.y, `${width} px, ${name}`).toBe(search.y);
        expect(Math.round(filter.width), `${width} px`).toBe(width === 768 ? 220 : 260);
      }
    }
  });
});

/** The accessible names of the visible tick boxes, in page order. */
const shownTickNames = (page: Page) => ticks(page).filter({ visible: true }).evaluateAll((els) => els.map((el) => el.getAttribute("aria-label")));

/** The path card's count for one part ("Build", "Deliver") or, with no part, the whole path: "2 of 9 done" -> 2. */
async function pathCount(page: Page, part?: string): Promise<number> {
  const region = page.getByRole("region", { name: PATH_CARD, exact: true });
  // The card head (its first child) holds the whole path's count.
  const scope = part ? region.getByRole("listitem").filter({ has: page.getByText(part, { exact: true }) }) : region.locator(":scope > div").first();
  const text = await scope.locator(".sr-only").first().textContent();
  return Number(text?.trim().split(" ")[0]);
}

test.describe("Claude FDE path (M14)", () => {
  test("the path card counts a tick on a path course, by part, and links to the path page", async ({ page }, testInfo) => {
    // Desktop ticks a Deliver course, the phone a Build one, so the two projects never move the
    // same part's count. No other test ticks a path course.
    const item = forProject(
      testInfo,
      { id: "cr31", title: "Delivery Methodology", part: "Deliver", total: 2 },
      { id: "cr30", title: "Claude Platform and Model Foundations", part: "Build", total: 9 },
    );
    await gotoReady(page, "/courses");
    const region = page.getByRole("region", { name: PATH_CARD, exact: true });
    await expect(region).toBeVisible();
    await expect(region.getByText("Anthropic's learning path for Forward Deployed Engineers: 11 courses, about 9.5 h in all. A learning path, not a certification.", { exact: true })).toBeVisible();
    await expect(region.getByText("Deliver covers qualifying use cases, pilots, baselines and adoption.", { exact: true })).toBeVisible();
    await expect(region.getByText(/^Step 4, “Choosing the right Claude model”, is tracked by the tutorial “Choosing a Claude model for work”; the path may use a different version\.$/)).toBeVisible();
    const pathLink = region.getByRole("link", { name: /^Open the path page/ });
    await expect(pathLink).toHaveAttribute("href", "https://anthropic-partners.skilljar.com/path/claude-fde");
    await expect(pathLink).toHaveAttribute("target", "_blank");
    // The sentence after the link (the link also holds a hidden "(opens in a new tab)").
    const linkLine = region.locator("p").filter({ has: page.getByRole("link", { name: /^Open the path page/ }) });
    await expect(linkLine).toContainText(/^Open the path page ↗.*\(on Anthropic's Partner Academy; registration is for Claude Partner Network members\)\.$/);
    // Out of 11, split 9 and 2, each with a count screen readers hear in words.
    await expect(region.getByText(/^\d+ of 11 done$/)).toHaveCount(1);
    await expect(region.getByRole("listitem")).toHaveCount(2);
    await expect(region.getByRole("listitem").nth(0)).toContainText(/^Build\d+\/9\d+ of 9 done$/);
    await expect(region.getByRole("listitem").nth(1)).toContainText(/^Deliver\d+\/2\d+ of 2 done$/);

    const tick = page.getByRole("checkbox", { name: `Mark done: ${item.title}` });
    if (await tick.isChecked()) {
      // A retried run starts from an unticked box.
      await tick.click();
      await expect(tick).not.toBeChecked();
      await page.waitForLoadState("networkidle");
    }
    const before = await pathCount(page, item.part);
    await tick.click();
    await expect(tick).toBeChecked();
    await expect.poll(() => pathCount(page, item.part)).toBe(before + 1);
    // The whole is the sum of its parts.
    await expect.poll(async () => (await pathCount(page)) === (await pathCount(page, "Build")) + (await pathCount(page, "Deliver"))).toBe(true);

    await page.reload();
    await page.waitForLoadState("networkidle");
    await expect(tick).toBeChecked();
    expect(await pathCount(page, item.part)).toBe(before + 1);

    await tick.click();
    await expect(tick).not.toBeChecked();
    await expect.poll(() => pathCount(page, item.part)).toBe(before);
  });

  test("labels the 11 path courses, and the partner-only ones", async ({ page }) => {
    await gotoReady(page, "/courses");
    const labelled = page.locator('[id^="item-cr"]').filter({ has: page.getByText(PATH_CARD, { exact: true }) });
    await expect(labelled).toHaveCount(11);
    // A text label in the outlined tag style, not colour alone.
    const label = page.locator("#item-cr16").getByText(PATH_CARD, { exact: true });
    await expect(label).toBeVisible();
    await expect(label).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
    await expect(page.locator("#item-cr1").getByText(PATH_CARD, { exact: true })).toHaveCount(0);

    const partner = page.locator('[id^="item-cr"]').filter({ has: page.getByText("Partner Academy", { exact: true }) });
    await expect(partner).toHaveCount(2);
    await expect(page.locator("#item-cr30")).toContainText("Length: see the path page");
    await expect(page.locator("#item-cr31")).toContainText("About 40 min by third-party accounts; see the path page");
    await expect(page.locator("#item-cr32").getByRole("link", { name: /^Driving enterprise adoption of Claude/ })).toHaveAttribute(
      "href",
      "https://anthropic.skilljar.com/driving-enterprise-adoption-of-claude",
    );
    // None of the three new courses claims a badge.
    for (const id of ["cr30", "cr31", "cr32"]) await expect(page.locator(`#item-${id}`).getByText("Badge", { exact: true })).toHaveCount(0);
    // Step 4's row says the path may use another version.
    await expect(page.locator("#item-cr29")).toContainText("the path may use a different version");
  });

  test("the path filter lists the 11 in path order, from the select or the card's button, and stays in the address", async ({ page }, testInfo) => {
    await gotoReady(page, "/courses");
    const filter = page.getByRole("combobox", { name: FILTER_LABEL });
    await filter.selectOption({ label: "Claude FDE path, in order" });
    await expect(page).toHaveURL("/courses?tag=claude-fde");
    await expect(ticks(page).filter({ visible: true })).toHaveCount(11);
    await expect.poll(() => shownTickNames(page)).toEqual(PATH_TITLES.map((t) => `Mark done: ${t}`));
    // Said politely, besides the toolbar's count.
    await expect(page.getByRole("region", { name: PATH_CARD, exact: true }).getByRole("status")).toHaveText("Showing the Claude FDE path in order.");
    // The provider cards give way to one card in path order, under Build and Deliver.
    await expect(page.getByRole("heading", { level: 2 }).filter({ visible: true })).toHaveText(cardHeadings(PATH_CARD, "Claude FDE path, in order"));
    await expect(page.getByRole("heading", { level: 3 }).filter({ visible: true })).toHaveText(["Build · steps 1 to 9", "Deliver · steps 10 and 11"]);
    await expect(page.getByText("Build first, then Deliver. Use Show all courses to see every course by provider.", { exact: true })).toBeVisible();
    // The list counts its 11 courses: the Build and Deliver labels aren't list items.
    await expect(page.locator("ul:has(> #item-cr29)").getByRole("listitem")).toHaveCount(11);
    // Each course is on the page once, numbered.
    await expect(page.locator("#item-cr29")).toHaveCount(1);
    await expect(page.locator("#item-cr29 .item-text > .type-num")).toHaveText("4.");
    await expect(page.locator("#item-cr32 .item-text > .type-num")).toHaveText("11.");
    await expectNoSidewaysScroll(page);

    await page.reload();
    await page.waitForLoadState("networkidle");
    await expect(filter).toHaveValue("claude-fde");
    await expect.poll(() => shownTickNames(page)).toEqual(PATH_TITLES.map((t) => `Mark done: ${t}`));

    // Search still narrows inside the path view, keeping the order.
    const search = page.getByRole("searchbox", { name: "Search this page" });
    await search.fill("claude code");
    await expect.poll(() => shownTickNames(page)).toEqual(["Mark done: Claude Code 101", "Mark done: Claude Code in action"]);
    await expect(page.getByRole("heading", { level: 3 }).filter({ visible: true })).toHaveText(["Build · steps 1 to 9"]);
    await search.fill("");

    // The card's button turns it off and on again; focus stays on the button.
    const region = page.getByRole("region", { name: PATH_CARD, exact: true });
    await region.getByRole("button", { name: "Show all courses" }).click();
    await expect(page).toHaveURL("/courses");
    await expect(filter).toHaveValue("");
    await expect(ticks(page).filter({ visible: true })).toHaveCount(47);
    await expect(region.getByRole("status")).toHaveText("Showing all courses by provider.");
    // Back in list order, with no step numbers.
    await expect(page.locator("#item-cr29 .item-text > .type-num")).toHaveCount(0);
    const show = region.getByRole("button", { name: "Show the path in order" });
    await expect(show).toBeFocused();
    if (!isPhone(testInfo)) {
      await page.keyboard.press("Enter");
    } else {
      await show.click();
    }
    await expect(page).toHaveURL("/courses?tag=claude-fde");
    await expect(ticks(page).filter({ visible: true })).toHaveCount(11);
    await expect(filter).toHaveValue("claude-fde");
  });

  test("ticks, In progress and stars work on a path row in the path view", async ({ page }, testInfo) => {
    // Desktop and phone use different path courses; no other test touches them.
    const item = forProject(testInfo, { id: "cr32", title: "Driving enterprise adoption of Claude" }, { id: "cr29", title: "Choosing a Claude model for work" });
    await gotoReady(page, "/courses?tag=claude-fde");
    const row = page.locator(`#item-${item.id}`);
    const starButton = row.getByRole("button", { name: `Star: ${item.title}` });
    const started = row.getByRole("button", { name: `In progress: ${item.title}` });
    for (const control of [starButton, started]) {
      if ((await control.getAttribute("aria-pressed")) === "true") {
        await control.click();
        await expect(control).toHaveAttribute("aria-pressed", "false");
      }
    }
    await page.waitForLoadState("networkidle");
    await starButton.click();
    await expect(starButton).toHaveAttribute("aria-pressed", "true");
    await started.click();
    await expect(started).toHaveAttribute("aria-pressed", "true");
    await page.waitForLoadState("networkidle");

    // Saved for the row, whichever view shows it.
    await page.goto("/courses");
    await page.waitForLoadState("networkidle");
    await expect(page.locator(`#item-${item.id}`).getByRole("button", { name: `Star: ${item.title}` })).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator(`#item-${item.id}`).getByRole("button", { name: `In progress: ${item.title}` })).toHaveAttribute("aria-pressed", "true");

    // Clean up.
    await page.goto("/courses?tag=claude-fde");
    await page.waitForLoadState("networkidle");
    await row.getByRole("button", { name: `Star: ${item.title}` }).click();
    await expect(row.getByRole("button", { name: `Star: ${item.title}` })).toHaveAttribute("aria-pressed", "false");
    await row.getByRole("button", { name: `In progress: ${item.title}` }).click();
    await expect(row.getByRole("button", { name: `In progress: ${item.title}` })).toHaveAttribute("aria-pressed", "false");
    await page.waitForLoadState("networkidle");
  });

  test.describe("switching views keeps every row's state", () => {
    test.use({ allowedConsoleErrors: [/Failed to load resource: net::ERR_(FAILED|INTERNET_DISCONNECTED)/] });

    test("a note typed offline stays in its row through both switches, then saves", async ({ page, context }, testInfo) => {
      const item = forProject(testInfo, { id: "cr16", title: "Claude Code 101" }, { id: "cr20", title: "Claude Code in action" });
      const text = `Offline draft for ${item.id}, typed in the path view.`;
      await gotoReady(page, "/courses?tag=claude-fde");
      const filter = page.getByRole("combobox", { name: FILTER_LABEL });
      const row = page.locator(`#item-${item.id}`);
      const note = row.getByRole("textbox", { name: `Note for ${item.title}` });

      await context.setOffline(true);
      await row.getByRole("button", { name: /^(Add note|Edit note)$/ }).click();
      await note.fill(text);
      await expect(shownLine(row, WAITING_TEXT)).toBeVisible();

      // To all courses and back: the same row, the editor still open with the text, still waiting.
      await filter.selectOption({ label: "All courses" });
      await expect(ticks(page).filter({ visible: true })).toHaveCount(47);
      await expect(page.locator(`#item-${item.id}`)).toHaveCount(1);
      await expect(note).toHaveValue(text);
      await expect(shownLine(row, WAITING_TEXT)).toBeVisible();
      await filter.selectOption({ label: "Claude FDE path, in order" });
      await expect(ticks(page).filter({ visible: true })).toHaveCount(11);
      await expect(note).toHaveValue(text);
      await expect(shownLine(row, WAITING_TEXT)).toBeVisible();

      // Back online, it saves by itself.
      await context.setOffline(false);
      await expect(shownLine(row, WAITING_TEXT)).toHaveCount(0);
      await expect(announced(row)).toHaveText("Saved");
      await page.reload();
      await page.waitForLoadState("networkidle");
      await expect(row.getByText(text)).toBeVisible();

      // Clean up.
      await row.getByRole("button", { name: "Edit note" }).click();
      await note.fill("");
      await expect(announced(row)).toHaveText("Saved");
    });

    test("a failed tick keeps its Try again and the page's banner through both switches", async ({ page }, testInfo) => {
      // Nothing is saved here, so the path's counts don't move.
      // The empty-state test below relies on cr21 never being ticked: keep this tick failing.
      const item = forProject(testInfo, { id: "cr21", title: "Introduction to agent skills" }, { id: "cr28", title: "AI Fluency for builders" });
      await gotoReady(page, "/courses?tag=claude-fde");
      const filter = page.getByRole("combobox", { name: FILTER_LABEL });
      const row = page.locator(`#item-${item.id}`);
      const tick = row.getByRole("checkbox", { name: `Mark done: ${item.title}` });
      if (await tick.isChecked()) {
        // A retried run starts from an unticked box.
        await tick.click();
        await expect(tick).not.toBeChecked();
        await page.waitForLoadState("networkidle");
      }

      // Saves post to the page's address, which carries ?tag=.
      const restore = await failSaves(page, "/courses*");
      await tick.click();
      await expect(row.getByText("Couldn't save this tick.")).toBeVisible();
      await expect(page.getByRole("alert").filter({ hasText: SAVE_FAILED_TEXT })).toBeVisible();

      for (const label of ["All courses", "Claude FDE path, in order"]) {
        await filter.selectOption({ label });
        await expect(row.getByText("Couldn't save this tick.")).toBeVisible();
        await expect(row.getByRole("button", { name: "Try again" })).toBeVisible();
        await expect(page.getByRole("alert").filter({ hasText: SAVE_FAILED_TEXT })).toBeVisible();
      }
      await restore();
      await expect(tick).not.toBeChecked();
    });
  });

  test("an empty path view says so, and Clear goes back to every course with focus on search", async ({ page }) => {
    // cr21 is never ticked by any test, so a search for it under Done finds nothing.
    await gotoReady(page, "/courses?tag=claude-fde");
    const search = page.getByRole("searchbox", { name: "Search this page" });
    await search.fill("agent skills");
    await page.getByRole("combobox", { name: "Show" }).selectOption({ label: "Done" });
    await expect(page.getByText("Nothing matches this search or filter.")).toBeVisible();
    await expect(ticks(page).filter({ visible: true })).toHaveCount(0);
    await expect(page.getByRole("heading", { level: 3 }).filter({ visible: true })).toHaveCount(0);

    await page.getByRole("button", { name: "Clear search and filter" }).click();
    await expect(search).toBeFocused();
    await expect(page).toHaveURL("/courses");
    await expect(page.getByRole("heading", { level: 2 }).filter({ visible: true })).toHaveText(cardHeadings(PATH_CARD, ...PROVIDER_CARDS));
    await expect(ticks(page).filter({ visible: true })).toHaveCount(47);
  });

  test("a link to a path row lands on it in path order; each row is on the page once", async ({ page }) => {
    await gotoReady(page, "/courses?tag=claude-fde#item-cr32");
    const row = page.locator("#item-cr32");
    await expect(row).toHaveCount(1);
    await expect(row).toBeVisible();
    await expect(row).toBeInViewport();
    await expect(row.locator(".item-text > .type-num")).toHaveText("11.");
    // A row outside the path is there once too, hidden by the filter like any filtered-out row.
    await expect(page.locator("#item-cr12")).toHaveCount(1);
    await expect(page.locator("#item-cr12")).toBeHidden();
    const ids = await page.locator('[id^="item-cr"]').evaluateAll((els) => els.map((el) => el.id));
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).toHaveLength(47);
  });

  test("a quiet data refresh keeps the path view", async ({ page }) => {
    test.skip(msUntilNextIstMidnight(Date.now()) < 5 * 60_000, "too close to midnight in India for the clock jump");
    await page.clock.install();
    await gotoReady(page, "/courses?tag=claude-fde");
    await expect(ticks(page).filter({ visible: true })).toHaveCount(11);
    const isRefresh = (r: Request) => {
      const h = r.headers();
      return r.method() === "GET" && h["rsc"] === "1" && !h["next-router-prefetch"] && !h["next-router-segment-prefetch"] && new URL(r.url()).pathname === "/courses";
    };
    const refreshed = page.waitForRequest(isRefresh);
    // Coming back to the tab after 30 seconds refreshes the page's data (PageFreshness, M13).
    await page.clock.fastForward("00:31");
    await page.evaluate(() => {
      document.dispatchEvent(new Event("visibilitychange"));
      window.dispatchEvent(new Event("focus"));
    });
    await refreshed;
    await page.waitForLoadState("networkidle");
    await expect(page).toHaveURL("/courses?tag=claude-fde");
    await expect(page.getByRole("combobox", { name: FILTER_LABEL })).toHaveValue("claude-fde");
    await expect.poll(() => shownTickNames(page)).toEqual(PATH_TITLES.map((t) => `Mark done: ${t}`));
    await expect(page.getByRole("heading", { level: 3 }).filter({ visible: true })).toHaveText(["Build · steps 1 to 9", "Deliver · steps 10 and 11"]);
  });

  test("the path card fits the screen at 320, 390 and 1280 px", async ({ page }) => {
    test.skip(isPhone(test.info()), "sets its own screen sizes");
    for (const width of [320, 390, 1280]) {
      await page.setViewportSize({ width, height: 900 });
      await gotoReady(page, "/courses");
      await expectNoSidewaysScroll(page);
      const region = page.getByRole("region", { name: PATH_CARD, exact: true });
      const [cardBox, buttonBox] = [await boxOf(region), await boxOf(region.getByRole("button", { name: "Show the path in order" }))];
      expect(buttonBox.height, `${width} px`).toBeGreaterThanOrEqual(44);
      expect(buttonBox.x + buttonBox.width, `${width} px`).toBeLessThanOrEqual(cardBox.x + cardBox.width);
      // Build and Deliver side by side at every width, so the card stays short on a phone.
      const [build, deliver] = [await boxOf(region.getByRole("listitem").nth(0)), await boxOf(region.getByRole("listitem").nth(1))];
      expect(Math.round(build.y), `${width} px`).toBe(Math.round(deliver.y));
      expect(deliver.x + deliver.width, `${width} px`).toBeLessThanOrEqual(cardBox.x + cardBox.width);
    }
  });
});

test.describe("navigation to Courses", () => {
  test("is always in the menu and marks the page as current", async ({ page }, testInfo) => {
    await gotoReady(page, "/");
    const nav = page.getByRole("navigation", { name: "Sections" });
    if (isPhone(testInfo)) {
      // Owner: Home, Roadmap, Reading and Scaler in the bar; Courses in the More sheet.
      const more = nav.getByRole("button", { name: /^More(, |$)/ });
      await more.click();
      await nav.getByRole("link", { name: "Courses", exact: true }).click();
      await expect(page).toHaveURL("/courses");
      await expect(more).toHaveAttribute("aria-expanded", "false");
      await more.click();
      await expect(nav.getByRole("link", { name: "Courses", exact: true })).toHaveAttribute("aria-current", "page");
      await page.keyboard.press("Escape");
    } else {
      const link = nav.getByRole("link", { name: /^Courses \d+ of 47 done$/ });
      await expect(link).toHaveAttribute("href", "/courses");
      await link.click();
      await expect(page).toHaveURL("/courses");
      await expect(link).toHaveAttribute("aria-current", "page");
      await expect(pageHeading(page)).toBeFocused();
    }
    await expect(pageHeading(page)).toHaveText("Courses & badges");
  });

  test("has a tile on Home", async ({ page }) => {
    await gotoReady(page, "/");
    const tile = page.getByRole("region", { name: "Summary" }).getByRole("link", { name: /Courses done/ });
    await expect(tile).toHaveAttribute("href", "/courses");
    await expect(tile).toHaveAccessibleName(/^\d+ of 47 done, Courses done · \d+ badges? earned$/);
  });

  test("Home's seven tiles fill every row, with the bars lined up", async ({ page }) => {
    // The owner has every section on: seven tiles, so roadmap milestones spans two columns
    // (design spec 5, tile grid by count, v0.7). 2 columns on a phone, 4 from 768 px.
    await gotoReady(page, "/");
    const tiles = page.getByRole("region", { name: "Summary" }).getByRole("link");
    await expect(tiles).toHaveCount(7);
    const boxes = await Promise.all(Array.from({ length: 7 }, (_, i) => boxOf(tiles.nth(i))));
    const gap = boxes[2].x - (boxes[1].x + boxes[1].width);
    expect(Math.round(boxes[0].width)).toBe(Math.round(2 * boxes[1].width + gap));
    // Each row ends at the same right edge: no hole.
    const right = Math.max(...boxes.map((b) => Math.round(b.x + b.width)));
    const rows = new Map<number, number[]>();
    for (const b of boxes) rows.set(Math.round(b.y), [...(rows.get(Math.round(b.y)) ?? []), Math.round(b.x + b.width)]);
    for (const ends of rows.values()) expect(Math.max(...ends)).toBe(right);
    // The bars of the tiles in one row share a line, even when a label wraps.
    const bars = await Promise.all(Array.from({ length: 7 }, (_, i) => boxOf(tiles.nth(i).locator(".bg-line"))));
    const barRows = new Map<number, Set<number>>();
    boxes.forEach((b, i) => barRows.set(Math.round(b.y), (barRows.get(Math.round(b.y)) ?? new Set()).add(Math.round(bars[i].y))));
    for (const ys of barRows.values()) expect(ys.size).toBe(1);
  });
});
