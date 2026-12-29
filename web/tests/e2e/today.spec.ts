// M35 (design spec 30): Home's Today card, the wider pages and the grouped menu.
//
// The Today tests run as the made-up "today" user (scripts/lib/e2e-data.mjs), one per screen size and
// attempt: every section on, three tasks planned for today, one for any day, three topics due. The
// server's clock is real, so the seed picks a time zone where today has a Scaler class. About a fifth
// of the week no zone does (e2eTodayZones), and the class test is skipped then; tests/unit/
// class-state.test.ts and today-card.test.ts cover the same rules and never skip. Serial, because the
// tests build on the same person's plan and settings.
//
// The layout tests read the owner's pages without saving.
import { readFileSync } from "node:fs";
import path from "node:path";
import type { Locator, Page } from "@playwright/test";
import { E2E_TODAY_TASKS, E2E_TODAY_TOPICS, e2eTodaySeedFile } from "../../scripts/lib/e2e-data.mjs";
import { expect, test } from "./fixtures";
import { boxOf, expectNoSidewaysScroll, failSaves, forProject, gotoReady, isPhone } from "./helpers";

const PANEL = /^(Phase \d+|Certification|Badges) · /;
const today = (page: Page) => page.getByRole("region", { name: "Today", exact: true });
const list = (page: Page, name: string) => today(page).getByRole("list", { name, exact: true });
const groups = (page: Page) => today(page).getByRole("heading", { level: 3 });
const menu = (page: Page) => page.getByRole("navigation", { name: "Sections" });
/** The addresses of the links on screen in `scope`, in order. */
const hrefs = (scope: Locator) => scope.getByRole("link").filter({ visible: true }).evaluateAll((els) => els.map((e) => e.getAttribute("href")));
const bottom = async (l: Locator) => {
  const b = await boxOf(l);
  return b.y + b.height;
};

function seedZones(): { classZone: string | null; classStartMs: number | null; freeZone: string | null } {
  const root = path.dirname(test.info().config.configFile ?? path.join(process.cwd(), "playwright.config.ts"));
  return JSON.parse(readFileSync(e2eTodaySeedFile(path.join(root, ".data", "pglite-e2e")), "utf8"));
}

test.describe("Home's Today card", () => {
  test.use({ as: "today" });
  test.describe.configure({ mode: "serial" });

  test("a full day: every group in order, the next task on the first screen, and Today before the tiles", async ({ page }) => {
    const hasClass = seedZones().classZone !== null;
    await gotoReady(page, "/");
    await expect(groups(page)).toHaveText([...(hasClass ? ["Scaler class"] : []), "Up next this phase", "Planned", "Revise"]);
    await expect(page.getByRole("heading", { level: 2 }).first()).toHaveText("Today");
    await expect(list(page, "Planned").getByRole("checkbox")).toHaveCount(3);
    await expect(list(page, "Revise").getByRole("link")).toHaveText(E2E_TODAY_TOPICS.map((t) => new RegExp(`^→${t.name}`)));
    await expect(today(page).getByRole("link", { name: "Weekly plan, 0 of 4 done this week" })).toHaveText("Weekly plan 0/4");
    await expect(today(page).getByRole("link", { name: "Learning log, 3 due" })).toHaveText("Learning log 3");
    await expect(today(page).getByText("Nothing planned for today.")).toHaveCount(0);
    // The class is in Today or in the panel, never both.
    await expect(page.getByRole("region", { name: PANEL }).getByText(/^Next class: /)).toHaveCount(hasClass ? 0 : 1);

    const tiles = page.getByRole("region", { name: "Summary" });
    const comesFirst = () => today(page).evaluate((a) => Boolean(a.compareDocumentPosition(document.querySelector('section[aria-label="Summary"]')!) & Node.DOCUMENT_POSITION_FOLLOWING));
    for (const [width, height] of [[320, 700], [390, 844], [390, 664], [768, 1024], [1280, 900], [1900, 1000]]) {
      await page.setViewportSize({ width, height });
      const at = `${width}×${height}`;
      expect(await comesFirst(), at).toBe(true);
      expect(await bottom(today(page)), at).toBeLessThan((await boxOf(tiles)).y);
      await expectNoSidewaysScroll(page);
      // The same three tasks at every width.
      await expect(list(page, "Up next this phase").getByRole("link").filter({ visible: true })).toHaveCount(3);
      const upNext = await boxOf(list(page, "Up next this phase"));
      const planned = await boxOf(list(page, "Planned"));
      if (width >= 768) {
        // Two columns: the class and the tasks on the left.
        expect(planned.x, at).toBeGreaterThanOrEqual(upNext.x + upNext.width);
      } else {
        // One column; the first task is above the bottom bar, unscrolled.
        expect(planned.y, at).toBeGreaterThan(upNext.y);
        if (width === 390) {
          const bar = page.locator('nav[aria-label="Sections"] > ul').filter({ visible: true });
          expect(await page.evaluate(() => window.scrollY)).toBe(0);
          expect(await bottom(list(page, "Up next this phase").getByRole("link").first()), at).toBeLessThanOrEqual((await boxOf(bar)).y);
        }
      }
    }
  });

  test("the class says on now and ended by the browser's clock, without a reload", async ({ page }) => {
    const { classStartMs } = seedZones();
    test.skip(classStartMs === null, "no time zone has a Scaler class today");
    const row = list(page, "Scaler class");
    await page.clock.install({ time: classStartMs! - 30_000 });
    await gotoReady(page, "/");
    await expect(row.getByText(/\d\d:\d\d to \d\d:\d\d/).first()).toBeVisible();
    await expect(row).not.toContainText(/on now|ended/);
    await expect(row.getByText(/^Next to tick: /).getByRole("link")).toHaveAttribute("href", /^\/scaler#item-s\d+-\d+$/);
    await page.evaluate(() => ((window as unknown as { sameLoad: boolean }).sameLoad = true));
    await page.clock.fastForward("00:31");
    await expect(row).toContainText(" · on now");
    await page.clock.fastForward("02:29:00");
    await expect(row).toContainText(" · on now");
    await page.clock.fastForward("01:00");
    await expect(row).toContainText(" · ended");
    expect(await page.evaluate(() => (window as unknown as { sameLoad?: boolean }).sameLoad)).toBe(true);
  });

  test.describe("ticking", () => {
    // The test cuts a save request, so the browser logs the failed request on purpose.
    test.use({ allowedConsoleErrors: [/Failed to load resource: net::ERR_FAILED/] });

    test("a tick saves and leaves its row where it was, focused; a failed one offers Try again", async ({ page }) => {
      await gotoReady(page, "/");
      const boxes = list(page, "Planned").getByRole("checkbox");
      const names = E2E_TODAY_TASKS.map((t) => `Mark done: ${t}`);
      const order = () => boxes.evaluateAll((els) => els.map((e) => (e as HTMLInputElement).getAttribute("aria-label") ?? (e as HTMLInputElement).labels?.[0]?.textContent));
      const before = await order();
      await boxes.nth(0).focus();
      await page.keyboard.press("Space");
      await expect(today(page).getByRole("link", { name: "Weekly plan, 1 of 4 done this week" })).toBeVisible();
      expect(await order()).toEqual(before);
      await expect(boxes).toHaveCount(3);
      await expect(boxes.nth(0)).toHaveAccessibleName(names[0]);
      await expect(boxes.nth(0)).toBeChecked();
      await expect(boxes.nth(0)).toBeFocused();
      await page.reload();
      await expect(boxes.nth(0)).toBeChecked();
      await expect(boxes.nth(1)).toHaveAccessibleName(names[1]);
      await page.waitForLoadState("networkidle");

      const restore = await failSaves(page, "/");
      await boxes.nth(1).click();
      await expect(list(page, "Planned").getByText("Couldn't save this tick.")).toBeVisible();
      await expect(boxes.nth(1)).not.toBeChecked();
      await restore();
      await list(page, "Planned").getByRole("button", { name: "Try again" }).click();
      await expect(boxes.nth(1)).toBeChecked();
      await expect(today(page).getByRole("link", { name: "Weekly plan, 2 of 4 done this week" })).toBeVisible();
      await expect(list(page, "Planned").getByText("Couldn't save this tick.")).toHaveCount(0);
    });
  });

  test("a task that is next, starred and planned for today shows once on Home", async ({ page }) => {
    await gotoReady(page, "/");
    const first = page.getByRole("list", { name: "Up next this phase" }).getByRole("link").first();
    const href = (await first.getAttribute("href"))!;
    const title = (await first.innerText()).replace(/^→\s*/, "").trim();
    const everywhere = page.locator("main").getByRole("link", { name: title });

    await gotoReady(page, "/roadmap");
    await page.locator(href.slice(href.indexOf("#"))).getByRole("button", { name: `Star: ${title}`, exact: true }).click();
    await page.waitForLoadState("networkidle");
    // Starred and next: in Today, so Starred, with nothing else in it, isn't there.
    await gotoReady(page, "/");
    await expect(everywhere).toHaveCount(1);
    await expect(page.getByRole("region", { name: "Starred" })).toHaveCount(0);

    await gotoReady(page, "/plan");
    await page.getByRole("button", { name: "Plan something", exact: true }).click();
    const dialog = page.getByRole("dialog", { name: "Plan something" });
    const dayOf = dialog.getByRole("combobox", { name: "Day" });
    const heading = (await page.locator('h3[aria-current="date"]').innerText()).trim();
    const options = await dayOf.locator("option").allTextContents();
    await dayOf.selectOption({ label: options.find((o) => heading.includes(o) || o.includes(heading) || o.startsWith(heading.split(" ")[0]))! });
    await dialog.getByRole("searchbox", { name: "Search items" }).fill(title);
    await dialog.getByRole("button", { name: `Add: ${title}`, exact: true }).click();
    await expect(dialog.getByText("Added", { exact: true })).toBeVisible();

    await gotoReady(page, "/");
    await expect(list(page, "Planned").getByRole("link", { name: title })).toBeVisible();
    await expect(everywhere).toHaveCount(1);
    await expect(page.getByRole("region", { name: "Starred" })).toHaveCount(0);
  });

  test("a day without a class has its next one in the phase panel", async ({ page }) => {
    const { freeZone } = seedZones();
    test.skip(freeZone === null, "a class is on somewhere in every zone right now");
    await gotoReady(page, "/settings");
    const zone = page.getByRole("region", { name: "Time zone" });
    if ((await zone.getByRole("combobox", { name: "Time zone" }).inputValue()) !== freeZone) {
      await zone.getByRole("combobox", { name: "Time zone" }).selectOption(freeZone!);
      await zone.getByRole("button", { name: "Save time zone" }).click();
      await expect(zone.getByRole("status")).toContainText(/saved/i);
    }
    await gotoReady(page, "/");
    await expect(groups(page).filter({ hasText: "Scaler class" })).toHaveCount(0);
    await expect(page.getByRole("region", { name: PANEL }).getByText(/^Next class: .*09:00 IST/)).toBeVisible();
  });

  test("sections off: their groups go, and no group of the menu is left with only a label", async ({ page }) => {
    const openMenu = async () => {
      if (isPhone(test.info())) await menu(page).getByRole("button", { name: /^More/ }).click();
    };
    const labels = menu(page).locator("p.type-label").filter({ visible: true });
    await gotoReady(page, "/settings");
    await openMenu();
    await expect(labels).toHaveText(["Learn", "Get hired"]);
    if (isPhone(test.info())) await page.keyboard.press("Escape");
    for (const name of ["Projects", "Career", "Jobs", "Scaler course", "Learning log", "Weekly plan"]) {
      const s = page.getByRole("switch", { name, exact: true });
      // The switch moves before its save has answered; leaving earlier can show the old menu.
      const saved = page.waitForResponse((r) => r.request().method() === "POST" && !!r.request().headers()["next-action"]);
      await s.click();
      expect((await saved).ok()).toBe(true);
      await expect(s).not.toBeChecked();
    }
    await gotoReady(page, "/");
    await openMenu();
    await expect(labels).toHaveText(["Learn"]);
    // The phone's sheet comes before its bar in the page.
    expect(await hrefs(menu(page))).toEqual(
      forProject(
        test.info(),
        ["/", "/insights", "/roadmap", "/reading", "/certs", "/courses", "/notifications", "/settings"],
        ["/insights", "/courses", "/notifications", "/settings", "/", "/roadmap", "/reading", "/certs"],
      ),
    );
    if (isPhone(test.info())) await page.keyboard.press("Escape");

    await expect(groups(page)).toHaveText(["Up next this phase"]);
    await expect(today(page).getByRole("link")).toHaveCount(3);
    await expect(today(page).getByText(/Nothing planned|Plan your week|Couldn't load/)).toHaveCount(0);
    // Without Scaler the panel has one part.
    await expect(page.getByRole("region", { name: PANEL }).getByText(/Scaler · Module|Next class/)).toHaveCount(0);
    await expectNoSidewaysScroll(page);
  });
});

test.describe("wider pages (30.5)", () => {
  test.beforeEach(() => test.skip(isPhone(test.info()), "sets its own widths, desktop only"));
  const frame = (page: Page) => page.locator("main > div").filter({ visible: true }).first();

  test("960 px up to 1535, 1200 from 1536, the same on every page; forms keep 640", async ({ page }) => {
    for (const p of ["/", "/roadmap", "/insights", "/plan", "/settings"]) {
      await page.setViewportSize({ width: 1280, height: 900 });
      await gotoReady(page, p);
      for (const [width, expected] of [[1280, 960], [1535, 960], [1536, 1200], [1900, 1200]]) {
        await page.setViewportSize({ width, height: 900 });
        expect((await boxOf(frame(page))).width, `${p} at ${width}`).toBe(expected);
        await expectNoSidewaysScroll(page);
        if (p === "/settings") expect((await boxOf(page.getByRole("region", { name: "Sections" }))).width, `Settings at ${width}`).toBe(640);
      }
    }
  });

  test("at 1900 the seven tiles share a row, and so do the two Insights charts; not at 1280", async ({ page }) => {
    const tops = async (ls: Locator) => new Set(await ls.evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().top)))).size;
    await page.setViewportSize({ width: 1900, height: 1000 });
    await gotoReady(page, "/");
    const tiles = page.getByRole("region", { name: "Summary" }).getByRole("listitem");
    await expect(tiles).toHaveCount(7);
    expect(await tops(tiles)).toBe(1);
    await page.setViewportSize({ width: 1280, height: 900 });
    expect(await tops(tiles)).toBe(2);

    await gotoReady(page, "/insights");
    const charts = page.getByRole("region", { name: /^(Done per week|Active days)$/ });
    await expect(charts).toHaveCount(2);
    expect(await tops(charts)).toBe(2);
    await page.setViewportSize({ width: 1900, height: 1000 });
    expect(await tops(charts)).toBe(1);
  });

  test("pointing at a learning resource tints its row and not its task's", async ({ page }) => {
    await gotoReady(page, "/roadmap");
    const task = page.locator("#item-l1-1");
    const resource = page.locator("#item-r1-1-1");
    const show = task.getByRole("button", { name: /Learning resources/ }).first();
    if ((await show.getAttribute("aria-expanded")) !== "true") await show.click();
    await expect(resource).toBeVisible();
    const background = (l: Locator) => l.evaluate((el) => getComputedStyle(el).backgroundColor);
    const hover = await page.evaluate(() => {
      const probe = document.body.appendChild(Object.assign(document.createElement("i"), { style: "background: var(--hover)" }));
      const colour = getComputedStyle(probe).backgroundColor;
      probe.remove();
      return colour;
    });
    await resource.locator(".item-title").hover();
    expect(await background(resource)).toBe(hover);
    expect(await background(task)).not.toBe(hover);
    await task.locator(":scope > .item-text > .item-title").hover();
    expect(await background(task)).toBe(hover);
    expect(await background(resource)).not.toBe(hover);
  });
});

test.describe("the grouped menu (30.6)", () => {
  test("the owner's groups, named lists and target sizes", async ({ page }) => {
    const phone = isPhone(test.info());
    await gotoReady(page, "/");
    const nav = menu(page);
    if (phone) await nav.getByRole("button", { name: /^More/ }).click();
    const inGroup = (group: string) => hrefs(nav.getByRole("list", { name: group, exact: true }));
    expect(await inGroup("Daily")).toEqual([...(phone ? [] : ["/"]), "/plan", "/insights", "/log"]);
    expect(await inGroup("Learn")).toEqual([...(phone ? [] : ["/roadmap", "/reading", "/scaler"]), "/certs", "/courses"]);
    expect(await inGroup("Get hired")).toEqual(["/projects", "/career", "/jobs"]);
    expect(await inGroup("App")).toEqual(["/notifications", "/settings", expect.stringMatching(/^\/admin/)]);
    // The labels aren't headings: they come before the page's h1.
    await expect(nav.getByRole("heading")).toHaveCount(0);
    if (!phone) {
      // The wordmark and the countdown sit in the page's banner landmark.
      const banner = page.getByRole("banner").filter({ has: nav });
      await expect(banner.getByText("FDE Journey", { exact: true })).toBeVisible();
      await expect(banner.locator("[data-days-left]")).toBeVisible();
      return;
    }
    for (const l of await nav.getByRole("link").filter({ visible: true }).all()) expect((await boxOf(l)).height).toBeGreaterThanOrEqual(48);
    await page.keyboard.press("Escape");
    // A touch screen as wide as the sidebar keeps 44 px links.
    await page.setViewportSize({ width: 1280, height: 900 });
    for (const l of await nav.getByRole("link").filter({ visible: true }).all()) expect((await boxOf(l)).height).toBeGreaterThanOrEqual(44);
  });
});
