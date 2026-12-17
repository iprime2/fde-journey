// M21 (design spec 21): each roadmap phase ends with a "Certifications & badges" group, closed by
// default and remembered per phase on the device ("fde-open-phase-extras"). Its rows are the same
// items as on Certifications and Courses & badges (same ids), so one tick shows on both pages, and
// they never count in the phase card's count. Courses & badges marks the nine badges to earn
// before applying, with a fact and a filter.
//
// Saves use ids no other test ticks, different on desktop and phone (they share one database and
// run at the same time): desktop c1-1 and cr25 (Phase 6), phone c3-4 (Phase 9) and cr26 (Phase 7);
// the failed-save test saves nothing (cr17, cr27). The scroll tests tick and untick Phase 9's tasks:
// desktop l9-4 and l9-3, phone l9-6 and l9-1.
import type { Locator, Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import { expectNoSidewaysScroll, failSaves, forProject, gotoReady, isPhone } from "./helpers";

const GROUP_KEY = "fde-open-phase-extras";
const AIF = "AWS Certified AI Practitioner (AIF-C01)";
const SAA = "AWS Solutions Architect – Associate (SAA-C03)";
const AIP = "AWS Certified Generative AI Developer – Professional (AIP-C01)";

/** The phase card (its h2 "Phase {n} · …"). */
const phaseCard = (page: Page, n: number) =>
  page.locator("section", {
    has: page.getByRole("heading", {
      level: 2,
      name: new RegExp(`^Phase ${n} · `),
    }),
  });
/** The group's disclosure, named "Certifications & badges for Phase {n}, x of y done". */
const groupToggle = (page: Page, n: number) =>
  phaseCard(page, n).getByRole("button", {
    name: new RegExp(`^Certifications & badges for Phase ${n}\\b`),
  });
/** The group's visible "x/y". */
const groupCount = (page: Page, n: number) => groupToggle(page, n).locator(".type-num > [aria-hidden='true']");
/** The phase card's own count, read as "x of {tasks} done" (tasks only). */
const cardCount = (page: Page, n: number, tasks: number) =>
  phaseCard(page, n)
    .locator(".sr-only", { hasText: new RegExp(`^\\d+ of ${tasks} done$`) })
    .first();
const tick = (scope: Page | Locator, title: string) => scope.getByRole("checkbox", { name: `Mark done: ${title}`, exact: true });
const stored = (page: Page) => page.evaluate((key) => localStorage.getItem(key), GROUP_KEY);

/**
 * From now on, records every scrollIntoView call with its argument. ScrollToHash always passes
 * `{ block: "start" }`; Next's router calls it with none when a refreshed page segment remounts on an
 * address with a #target (its own behaviour, not this app's).
 */
async function countScrolls(page: Page) {
  await page.evaluate(() => {
    const w = window as unknown as { m21Scrolls?: string[] };
    if (w.m21Scrolls) {
      w.m21Scrolls.length = 0;
      return;
    }
    w.m21Scrolls = [];
    const original = Element.prototype.scrollIntoView;
    Element.prototype.scrollIntoView = function (this: Element, arg?: boolean | ScrollIntoViewOptions) {
      w.m21Scrolls!.push(`${this.id || this.tagName} ${JSON.stringify(arg ?? null)}`);
      return original.call(this, arg);
    };
  });
}
/** ScrollToHash's scrolls since countScrolls. */
const scrollsSince = (page: Page) =>
  page.evaluate(() => (window as unknown as { m21Scrolls: string[] }).m21Scrolls.filter((call) => call.endsWith(' {"block":"start"}')));

async function openGroup(page: Page, n: number) {
  const toggle = groupToggle(page, n);
  if ((await toggle.getAttribute("aria-expanded")) === "false") await toggle.click();
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
}

/** Sets a tick to `checked` if it isn't already, and waits for the save to answer. */
async function setTick(page: Page, box: Locator, checked: boolean) {
  if ((await box.isChecked()) === checked) return;
  const saved = page.waitForResponse((r) => r.request().method() === "POST" && !!r.request().headers()["next-action"]);
  await box.click();
  await expect(box).toBeChecked({ checked });
  expect((await saved).ok()).toBe(true);
}

test.describe("Certifications & badges in a phase card", () => {
  test("Phase 6's group is closed at first, opens with the keyboard and is remembered", async ({ page }) => {
    await gotoReady(page, "/roadmap");
    const toggle = groupToggle(page, 6);
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    await expect(toggle).toContainText("Certifications & badges");
    await expect(page.getByRole("list", { name: AIF })).toBeHidden();
    // No group in Phase 3 (nothing to hold).
    await expect(
      phaseCard(page, 3).getByRole("button", {
        name: /^Certifications & badges/,
      }),
    ).toHaveCount(0);

    await toggle.focus();
    await page.keyboard.press("Enter");
    await expect(toggle).toHaveAttribute("aria-expanded", "true");
    const card = phaseCard(page, 6);
    await expect(card.getByRole("heading", { level: 3, name: AIF })).toBeVisible();
    await expect(card.getByRole("list", { name: AIF }).getByRole("listitem")).toHaveCount(3);
    // The prep lines, SAA-C03 then AIP-C01, each a link to its first step on /certs.
    const prep = card.getByRole("link", {
      name: /^AWS .*\((SAA-C03|AIP-C01)\)$/,
    });
    await expect(prep).toHaveText([SAA, AIP]);
    await expect(prep.first()).toHaveAttribute("href", "/certs#item-c7-1");
    await expect(card.getByText("By 15 March 2027 (Phase 9), then wave 1 of applications", { exact: true })).toBeVisible();
    // The badge, marked Before applying.
    const badges = card.getByRole("list", { name: "Badges" });
    await expect(badges.locator("#item-cr25")).toBeVisible();
    await expect(badges.locator("#item-cr25").getByText("Before applying", { exact: true })).toBeVisible();
    await expect(card.getByText("Before applying: earn these before you apply for jobs. The rest are optional.")).toBeVisible();
    await expect.poll(() => stored(page)).toBe('["phase-6"]');
    await expectNoSidewaysScroll(page);

    await page.reload();
    await page.waitForLoadState("networkidle");
    await expect(groupToggle(page, 6)).toHaveAttribute("aria-expanded", "true");
    await groupToggle(page, 6).click();
    await expect(groupToggle(page, 6)).toHaveAttribute("aria-expanded", "false");
    await page.reload();
    await page.waitForLoadState("networkidle");
    await expect(groupToggle(page, 6)).toHaveAttribute("aria-expanded", "false");
    expect(await stored(page)).toBe("[]");
  });

  test("Phase 9 shows its six tasks and its group (SAA-C03, then AIP-C01); Phase 8 sums up the nine badges", async ({ page }) => {
    await gotoReady(page, "/roadmap");
    const p9 = phaseCard(page, 9);
    // The name, not the text: from M22 the heading also holds the disclosure's caret (aria-hidden).
    await expect(p9.getByRole("heading", { level: 2 })).toHaveAccessibleName("Phase 9 · Certifications, system design and applications");
    // The task list sits in the phase disclosure's body (M22).
    await expect(p9.locator(":scope > div > ul > li")).toHaveCount(6);
    await expect(p9.locator("#item-l9-4")).toContainText("Wave 1 applications: a short targeted list");
    await openGroup(page, 9);
    await expect(p9.getByRole("heading", { level: 3 })).toHaveText([SAA, AIP]);
    await expect(groupCount(page, 9)).toHaveText(/^\d\/9$/);

    await openGroup(page, 8);
    const p8 = phaseCard(page, 8);
    await expect(p8.getByText(/^Badges to earn before applying: \d of 9 · See them on Courses & badges$/)).toBeVisible();
    await expect(p8.getByRole("link", { name: "See them on Courses & badges" })).toHaveAttribute("href", "/courses?tag=before-applying");
    await expectNoSidewaysScroll(page);
  });

  test("a tick in the group shows on Certifications and Courses & badges, and back; the phase count doesn't move", async ({ page }, testInfo) => {
    const t = forProject(
      testInfo,
      {
        phase: 6,
        tasks: 6,
        step: { id: "c1-1", title: "Review official exam guide and domains" },
        badge: { phase: 6, id: "cr25", title: "Claude with Amazon Bedrock" },
      },
      {
        phase: 9,
        tasks: 6,
        step: {
          id: "c3-4",
          title: "Book only when ready; apply 50% benefit if valid",
        },
        badge: { phase: 7, id: "cr26", title: "Introduction to evals" },
      },
    );
    await gotoReady(page, "/roadmap");
    await openGroup(page, t.phase);
    if (t.badge.phase !== t.phase) await openGroup(page, t.badge.phase);
    const stepBox = tick(phaseCard(page, t.phase), t.step.title);
    const badgeBox = tick(phaseCard(page, t.badge.phase), t.badge.title);
    // Whatever an earlier (retried) run left.
    await setTick(page, stepBox, false);
    await setTick(page, badgeBox, false);
    const before = await groupCount(page, t.phase).innerText();
    const cardBefore = await cardCount(page, t.phase, t.tasks).innerText();

    await setTick(page, stepBox, true);
    // The group's count moves at once; the card's (tasks only) doesn't.
    const [done, total] = before.split("/").map(Number);
    await expect(groupCount(page, t.phase)).toHaveText(`${done + 1}/${total}`);
    await expect(cardCount(page, t.phase, t.tasks)).toHaveText(cardBefore);
    await setTick(page, badgeBox, true);

    await gotoReady(page, "/certs");
    const onCerts = tick(page, t.step.title);
    await expect(onCerts).toBeChecked();
    await setTick(page, onCerts, false);

    await gotoReady(page, "/courses");
    const onCourses = tick(page, t.badge.title);
    await expect(onCourses).toBeChecked();
    await setTick(page, onCourses, false);

    await gotoReady(page, "/roadmap");
    await expect(tick(phaseCard(page, t.phase), t.step.title)).not.toBeChecked();
    await expect(tick(phaseCard(page, t.badge.phase), t.badge.title)).not.toBeChecked();
    await expect(groupCount(page, t.phase)).toHaveText(before);
  });

  test.describe("when a save fails", () => {
    test.use({
      allowedConsoleErrors: [/Failed to load resource: net::ERR_FAILED/],
    });

    test("a failed save puts the box back, reverts the group's count and shows the row's failure line", async ({ page }, testInfo) => {
      const t = forProject(
        testInfo,
        { phase: 4, id: "cr17", title: "Tool use with the Messages API" },
        {
          phase: 8,
          id: "cr27",
          title: "Deploying Claude Enterprise with confidence",
        },
      );
      await gotoReady(page, "/roadmap");
      await openGroup(page, t.phase);
      const box = tick(phaseCard(page, t.phase), t.title);
      await expect(box).not.toBeChecked();
      const before = await groupCount(page, t.phase).innerText();
      const restore = await failSaves(page, "/roadmap");
      await box.click();
      await expect(page.locator(`#item-${t.id}`).getByText("Couldn't save this tick.")).toBeVisible();
      await expect(box).not.toBeChecked();
      await expect(groupCount(page, t.phase)).toHaveText(before);
      await restore();
    });
  });

  test('a search opens only the matching group; "Not done" alone opens none; "Labs only" hides them all', async ({ page }) => {
    await gotoReady(page, "/roadmap");
    const search = page.getByRole("searchbox", { name: "Search this page" });
    await search.fill("AIF-C01");
    await expect(groupToggle(page, 6)).toHaveAttribute("aria-expanded", "true");
    const card = phaseCard(page, 6);
    await expect(card.getByRole("list", { name: AIF })).toBeVisible();
    await expect(card.getByRole("list", { name: "Badges" })).toBeHidden();
    // Phase 9 shows by its task l9-4 (its description names AIF-C01); none of its group's rows
    // match, so its group hides, button and box.
    await expect(phaseCard(page, 9)).toBeVisible();
    await expect(groupToggle(page, 9)).toBeHidden();
    for (const n of [1, 2, 4, 5, 7, 8]) await expect(phaseCard(page, n)).toBeHidden();

    await search.fill("");
    await expect(groupToggle(page, 6)).toHaveAttribute("aria-expanded", "false");

    const status = page.getByRole("combobox", { name: "Show", exact: true });
    await status.selectOption({ label: "Not done" });
    for (const n of [1, 2, 4, 5, 6, 7, 8, 9]) await expect(groupToggle(page, n)).toHaveAttribute("aria-expanded", "false");
    await status.selectOption({ label: "All items" });

    await page.getByRole("combobox", { name: "Filter by task type" }).selectOption({ label: "Labs only" });
    await expect(page.getByRole("button", { name: /^Certifications & badges/ }).filter({ visible: true })).toHaveCount(0);
    await expect(phaseCard(page, 9)).toBeHidden();
  });

  test("a link to a row in a group opens it and scrolls there, also with /certs and /courses kept in the background", async ({ page }) => {
    await gotoReady(page, "/roadmap#item-c1-2");
    await expect(groupToggle(page, 6)).toHaveAttribute("aria-expanded", "true");
    await expect(page.locator("#item-c1-2")).toBeInViewport();
    await expect.poll(() => stored(page)).toBe('["phase-6"]');

    // Visit /certs and /courses first, then arrive by a client navigation: both pages stay mounted,
    // hidden, holding their own #item-c1-2 and #item-cr25.
    await page.evaluate((key) => localStorage.setItem(key, "[]"), GROUP_KEY);
    await gotoReady(page, "/certs");
    const push = (href: string) => page.evaluate((h) => (window as unknown as { next: { router: { push(h: string): void } } }).next.router.push(h), href);
    await push("/courses");
    await expect(page.getByRole("heading", { level: 1, name: "Courses & badges" })).toBeVisible();
    await page.waitForLoadState("networkidle");
    await push("/roadmap#item-cr25");
    await expect(page.getByRole("heading", { level: 1, name: "Roadmap" })).toBeVisible();
    await expect(groupToggle(page, 6)).toHaveAttribute("aria-expanded", "true");
    await expect(page.locator("#item-cr25").filter({ visible: true })).toBeInViewport();
  });

  test("a tick after arriving at an address with a #target doesn't scroll back to it", async ({ page }, testInfo) => {
    // Every tick refreshes the page's payload (and the Roadmap's map of group rows with it); the
    // scroll to the #target must happen once per address, never again after a tick (M21 review).
    const t = forProject(testInfo, { id: "l9-4", title: "Wave 1 applications: a short targeted list" }, { id: "l9-6", title: "Wave 2: the full application push" });
    await gotoReady(page, "/roadmap");
    // The skip link puts #main in the address.
    const skip = page.getByRole("link", { name: "Skip to content" });
    await skip.focus();
    await skip.press("Enter");
    await expect(page).toHaveURL(/\/roadmap#main$/);
    const box = tick(page, t.title);
    await box.scrollIntoViewIfNeeded();
    await setTick(page, box, false);
    const before = await page.evaluate(() => window.scrollY);
    expect(before).toBeGreaterThan(1000);
    await countScrolls(page);
    await setTick(page, box, true);
    await page.waitForLoadState("networkidle");
    await page.waitForTimeout(500);
    expect(Math.abs((await page.evaluate(() => window.scrollY)) - before)).toBeLessThan(2);
    await setTick(page, box, false);
    await page.waitForLoadState("networkidle");
    await page.waitForTimeout(500);
    expect(Math.abs((await page.evaluate(() => window.scrollY)) - before)).toBeLessThan(2);
    expect(await scrollsSince(page)).toEqual([]);
  });

  test("a deep link to a group row acts once: a search and a tick later never re-open the group or scroll back to it", async ({ page }, testInfo) => {
    // The reviewer's case: arrive at a #target, change the address with a search, then tick. The tick
    // refreshes the payload; ScrollToHash used to act again on it, re-opening the group and scrolling.
    const t = forProject(testInfo, { id: "l9-3", title: "Timed system design mock interviews with written feedback" }, { id: "l9-1", title: "Classic system design: scaling, caching, queues, databases and consistency" });
    await gotoReady(page, "/roadmap#item-c7-2");
    await expect(groupToggle(page, 9)).toHaveAttribute("aria-expanded", "true");
    await expect(page.locator("#item-c7-2")).toBeInViewport();
    await groupToggle(page, 9).click();
    await expect(groupToggle(page, 9)).toHaveAttribute("aria-expanded", "false");
    expect(await stored(page)).toBe("[]");

    await page.getByRole("searchbox", { name: "Search this page" }).fill("system design");
    await expect(page).toHaveURL(/\/roadmap\?q=system\+design#item-c7-2$/);
    const box = tick(page, t.title);
    await setTick(page, box, false);
    await countScrolls(page);
    await setTick(page, box, true);
    await page.waitForLoadState("networkidle");
    await page.waitForTimeout(500);
    // Revealing the group again would have stored it as open (its rows don't match the search, so it is hidden meanwhile).
    expect(await stored(page)).toBe("[]");
    expect(await scrollsSince(page)).toEqual([]);
    await setTick(page, box, false);
    await page.getByRole("searchbox", { name: "Search this page" }).fill("");
    await expect(groupToggle(page, 9)).toHaveAttribute("aria-expanded", "false");
  });

  test("Phase 6's prep line goes to /certs and scrolls to SAA-C03's first step", async ({ page }) => {
    await gotoReady(page, "/roadmap");
    await openGroup(page, 6);
    await phaseCard(page, 6).getByRole("link", { name: SAA }).click();
    await expect(page).toHaveURL("/certs#item-c7-1");
    await expect(page.locator("#item-c7-1").filter({ visible: true })).toBeInViewport();
  });

  test("screens: the open group fits at 320 px too, with no sideways scroll", async ({ page }) => {
    if (isPhone(test.info())) await page.setViewportSize({ width: 320, height: 720 });
    await gotoReady(page, "/roadmap");
    for (const n of [6, 9]) await openGroup(page, n);
    await expectNoSidewaysScroll(page);
  });
});

test.describe("Before applying on Courses & badges", () => {
  test("the fact reads 0 of 9 for a new user @fresh", async ({ page }) => {
    await gotoReady(page, "/courses");
    await expect(page.locator("header dl dt")).toHaveText(["Done", "Badges earned", "Before applying", "Stated length"]);
    await expect(page.locator("header dl > div", { hasText: "Before applying" }).locator("dd")).toHaveText("0 of 9");
  });

  test("cr25 shows the chip after Badge, and ?tag=before-applying lists exactly the nine and survives a reload", async ({ page }) => {
    await gotoReady(page, "/courses");
    await expect(page.locator("#item-cr25").getByText("Before applying", { exact: true })).toBeVisible();
    await expect(page.locator("#item-cr12").getByText("Before applying", { exact: true })).toHaveCount(0);
    await expect(page.getByText("Optional", { exact: true })).toHaveCount(0);

    await page
      .getByRole("combobox", {
        name: "Filter by badge, top pick, path or phase",
      })
      .selectOption({ label: "Before applying" });
    await expect(page).toHaveURL("/courses?tag=before-applying");
    const shown = () => page.getByRole("checkbox", { name: /^Mark done: / }).filter({ visible: true });
    await expect(shown()).toHaveCount(9);
    await page.reload();
    await page.waitForLoadState("networkidle");
    await expect(shown()).toHaveCount(9);
    for (const id of ["cr4", "cr5", "cr17", "cr18", "cr20", "cr25", "cr26", "cr27", "cr28"]) await expect(page.locator(`#item-${id}`)).toBeVisible();
  });
});
