// M34 (design spec 29.8 and 29.10): the cards of Certifications, Courses & badges, Projects and
// Reading open and close like the Roadmap's phases, Scaler joins the same provider, and a card that
// lists rows has a coloured head. One card is open on a first visit; "Collapse all" / "Expand all"
// sits in a sticky toolbar; a search opens cards without storing; a deep link opens its card first; a
// closed card says when something inside isn't saved.
//
// Nothing here saves: every save is cut or refused, or waits offline. Items (other specs touch none of
// them): desktop c9-1, l10-1, s3-1 and cr42; phone c10-1, l10-2, s3-2 and cr43. Any tick another spec
// makes at the same time can change which card is open on a first visit, so those tests are @fresh.
import type { Locator, Page } from "@playwright/test";
import { trackerContent } from "../../content/tracker-data";
import { CARD_PAGES, type CardPage } from "../../lib/open-state";
import { ALL_CARDS, ALL_PHASES, expect, test } from "./fixtures";
import { SAVE_FAILED_TEXT, WAITING_TEXT, expectNoSidewaysScroll, failSaves, forProject, gotoReady, isPhone, shownLine } from "./helpers";

test.use({ seedOpenPhases: false, seedOpenCards: false });

const MODULES = trackerContent.scaler.map((m) => `mod-${m.n}`);
const KEYS: Record<CardPage, readonly string[]> = { roadmap: ALL_PHASES, scaler: MODULES, ...ALL_CARDS };
const PAGES = Object.keys(KEYS) as CardPage[];
/** The four pages whose cards couldn't close before M34. */
const NEW_PAGES = Object.keys(ALL_CARDS) as (keyof typeof ALL_CARDS)[];
const UNSAVED = "Something here isn't saved. Open to see it.";
const PATH = "Claude FDE path";

const card = (page: Page, key: string) => page.locator(`section[data-open-card="${key}"]`).filter({ visible: true });
const cardWith = (page: Page, id: string) => page.locator("section[data-open-card]").filter({ has: page.locator(`#item-${id}`) });
const headOf = (c: Locator) => c.locator(":scope > .card-head");
const button = (c: Locator) => headOf(c).locator("h2 > button");
const bodyOf = (c: Locator) => c.locator(":scope > .card-head + div");
const master = (page: Page) => page.getByRole("button", { name: /^(Collapse|Expand) all / }).filter({ visible: true });
const bar = (page: Page) => page.locator("[data-sticky-toolbar]").filter({ visible: true });
const search = (page: Page) => page.getByRole("searchbox", { name: "Search this page" });
const show = (page: Page) => page.getByRole("combobox", { name: "Show" });
const stored = (page: Page, key: string) => page.evaluate((k) => localStorage.getItem(k), key);
const storedValue = (name: CardPage, keys: readonly string[]) => JSON.stringify(name === "scaler" ? keys.map((k) => Number(k.slice(4))) : keys);
const reload = async (page: Page) => {
  await page.reload();
  await page.waitForLoadState("networkidle");
};
const push = (page: Page, href: string) =>
  page.evaluate((h) => (window as unknown as { next: { router: { push(h: string): void } } }).next.router.push(h), href);

/** The keys of the open cards, in page order. */
const openKeys = (page: Page) =>
  page.locator("section[data-open-card]").evaluateAll((els) =>
    els.filter((el) => el.querySelector(":scope > .card-head h2 > button")?.getAttribute("aria-expanded") === "true").map((el) => el.getAttribute("data-open-card")),
  );

/** Start a page with these cards stored open; the Roadmap's current phase counts as already opened by itself. */
async function openWith(page: Page, name: CardPage, keys: readonly string[], path = `/${name}`) {
  await page.addInitScript(
    ({ key, value, auto, phases }) => {
      try {
        if (localStorage.getItem(key) === null) localStorage.setItem(key, value);
        localStorage.setItem(auto, phases);
      } catch {
        // No storage on about:blank.
      }
    },
    { key: CARD_PAGES[name].storageKey, value: storedValue(name, keys), auto: "fde-open-phases-auto", phases: JSON.stringify(ALL_PHASES) },
  );
  await gotoReady(page, path);
}

/** A colour token as the browser computes it on this page. */
const token = (page: Page, name: string) =>
  page.evaluate((n) => {
    const probe = document.createElement("div");
    probe.style.background = `var(--${n})`;
    document.body.append(probe);
    const colour = getComputedStyle(probe).backgroundColor;
    probe.remove();
    return colour;
  }, name);
const background = (l: Locator) => l.evaluate((el) => getComputedStyle(el).backgroundColor);

/** The row is on screen, 8 px under the bar, or lower with the page at its end. */
async function expectLandedUnderBar(page: Page, id: string) {
  const row = page.locator(`#item-${id}`).filter({ visible: true });
  await expect(row).toBeInViewport();
  await expect
    .poll(async () => {
      const [top, bottom] = [await row.evaluate((el) => el.getBoundingClientRect().top), await bar(page).evaluate((el) => el.getBoundingClientRect().bottom)];
      const atEnd = await page.evaluate(() => Math.ceil(window.scrollY + window.innerHeight) >= document.documentElement.scrollHeight);
      const gap = Math.round(top - bottom);
      return (gap >= 7 && gap <= 9) || (atEnd && gap > 8) ? "under the bar" : `gap ${gap}`;
    })
    .toBe("under the bar");
}

test.describe("first visit", { tag: "@fresh" }, () => {
  for (const name of [...NEW_PAGES, "scaler"] as const) {
    test(`/${name}: only the first card is open, and nothing is stored`, async ({ page }) => {
      await gotoReady(page, `/${name}`);
      await expect.poll(() => openKeys(page)).toEqual([KEYS[name][0]].map((k) => (name === "certs" ? expect.stringMatching(/^cert-\d+$/) : k)));
      // Certifications are listed by rank, so its first card isn't cert-0: it is the first on the page.
      const first = page.locator("section[data-open-card]").first();
      await expect(button(first)).toHaveAttribute("aria-expanded", "true");
      expect(await stored(page, CARD_PAGES[name].storageKey)).toBeNull();
      await expectNoSidewaysScroll(page);
    });
  }

  test("the Claude FDE path card is closed", async ({ page }) => {
    await gotoReady(page, "/courses");
    await expect(page.getByRole("button", { name: PATH, exact: true })).toHaveAttribute("aria-expanded", "false");
    expect(await stored(page, "fde-open-path")).toBeNull();
  });
});

test.describe("open and close", () => {
  for (const name of PAGES) {
    test(`/${name}: a head toggles by click, Enter and Space, says its count, and is remembered`, async ({ page }) => {
      await openWith(page, name, []);
      const c = page.locator("section[data-open-card]").nth(1);
      const key = (await c.getAttribute("data-open-card"))!;
      const b = button(c);
      await expect(b).toHaveAttribute("aria-expanded", "false");
      await expect(b).toHaveAccessibleDescription(/\d+ of \d+ done$/);
      await expect(page.getByRole("region", { name: (await b.innerText()).replace(/^›\s*/, ""), exact: true })).toHaveCount(1);
      expect((await headOf(c).boundingBox())!.height).toBeGreaterThanOrEqual(56);

      // Near the head's right end, far from the title: the whole head is the target.
      await headOf(c).scrollIntoViewIfNeeded();
      const box = (await headOf(c).boundingBox())!;
      await page.mouse.click(box.x + box.width - 6, box.y + 8);
      await expect(b).toHaveAttribute("aria-expanded", "true");
      await expect(bodyOf(c)).toBeVisible();
      expect((await headOf(c).boundingBox())!.height).toBe(box.height);
      await b.focus();
      await page.keyboard.press("Enter");
      await expect(b).toHaveAttribute("aria-expanded", "false");
      await expect(bodyOf(c)).toBeHidden();
      await page.keyboard.press("Space");
      await expect(b).toHaveAttribute("aria-expanded", "true");
      await expect(b).toBeFocused();
      await expect(headOf(c)).toHaveCSS("outline-style", "solid");

      expect(await stored(page, CARD_PAGES[name].storageKey)).toBe(storedValue(name, [key]));
      await reload(page);
      await expect.poll(() => openKeys(page)).toEqual([key]);
    });

    test(`/${name}: Collapse all and Expand all reach every card, say so once, and are remembered`, async ({ page }) => {
      const { noun, storageKey } = CARD_PAGES[name];
      const keys = KEYS[name];
      await openWith(page, name, [keys[0]]);
      if (name === "courses") await page.getByRole("button", { name: PATH, exact: true }).click();
      await expect(master(page)).toHaveAccessibleName(`Collapse all ${noun}`);
      await master(page).click();
      await expect.poll(() => openKeys(page)).toEqual([]);
      await expect(master(page)).toHaveAccessibleName(`Expand all ${noun}`);
      await expect(master(page)).toBeFocused();
      await expect(page.getByRole("status").filter({ hasText: `All ${noun} collapsed.` })).toHaveCount(1);
      expect(await stored(page, storageKey)).toBe("[]");
      await reload(page);
      await expect.poll(() => openKeys(page)).toEqual([]);

      await master(page).click();
      await expect.poll(async () => (await openKeys(page)).length).toBe(keys.length);
      await expect(page.getByRole("status").filter({ hasText: `All ${noun} expanded.` })).toHaveCount(1);
      // Every card, in the order the page lists them.
      const order = await page.locator("section[data-open-card]").evaluateAll((els) => els.map((el) => el.getAttribute("data-open-card")!));
      expect([...order].sort()).toEqual([...keys].sort());
      expect(await stored(page, storageKey)).toBe(storedValue(name, order));
      // The path card sits above the toolbar: neither click changed it.
      if (name === "courses") await expect(page.getByRole("button", { name: PATH, exact: true })).toHaveAttribute("aria-expanded", "true");
    });
  }

  test("Collapse all keeps the card being read just under the bar", async ({ page }) => {
    await openWith(page, "certs", KEYS.certs);
    const c = page.locator("section[data-open-card]").nth(3);
    await c.evaluate((el) => el.scrollIntoView({ block: "start" }));
    await page.evaluate(() => window.scrollBy(0, 60));
    await master(page).click();
    await expect.poll(() => openKeys(page)).toEqual([]);
    await expect
      .poll(async () => {
        // Whole-pixel scrolling leaves the card up to a pixel to either side of 8.
        const gap = (await c.evaluate((el) => el.getBoundingClientRect().top)) - (await bar(page).evaluate((el) => el.getBoundingClientRect().bottom));
        const atEnd = await page.evaluate(() => Math.ceil(window.scrollY + window.innerHeight) >= document.documentElement.scrollHeight);
        return Math.abs(gap - 8) < 1 || (atEnd && gap >= 0);
      })
      .toBe(true);
  });

  test("closed cards hold back their description and Roadmap link; open ones show both, and the link opens its phase", async ({ page }) => {
    await openWith(page, "certs", []);
    const link = page.getByRole("link", { name: /^See it on the Roadmap/ });
    await expect(link).toHaveCount(0);
    const c = card(page, "cert-0");
    const desc = trackerContent.certs[0].desc;
    await expect(c.getByText(desc, { exact: true })).toBeHidden();
    await button(c).click();
    await expect(c.getByText(desc, { exact: true })).toBeVisible();
    const own = c.getByRole("link", { name: /^See it on the Roadmap/ });
    expect((await own.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    await own.click();
    await expect(page).toHaveURL(/\/roadmap#item-c1-1$/);
    await expect(button(card(page, "exam-aif-c01"))).toHaveAttribute("aria-expanded", "true");

    await openWith(page, "projects", []);
    const project = trackerContent.projects[0];
    await expect(card(page, "proj-0").getByText(project.subtitle, { exact: true })).toBeVisible();
    await expect(card(page, "proj-0").getByText(project.desc, { exact: true })).toBeHidden();
  });
});

test.describe("filters and deep links", () => {
  test("a search opens the matching card without storing; Not done alone opens none on the new pages and all on Scaler", async ({ page }) => {
    await openWith(page, "certs", []);
    await search(page).fill("c7-1");
    await expect(page.locator("#item-c7-1")).toBeVisible();
    await expect.poll(() => openKeys(page)).toEqual(["cert-6"]);
    expect(await stored(page, "fde-open-certs")).toBe("[]");
    await search(page).fill("");
    await expect.poll(() => openKeys(page)).toEqual([]);

    for (const name of [...NEW_PAGES, "scaler"] as const) {
      await openWith(page, name, []);
      await show(page).selectOption("open");
      await expect(page).toHaveURL(/status=open/);
      if (name === "scaler") await expect.poll(async () => (await openKeys(page)).length).toBe(MODULES.length);
      else await expect.poll(() => openKeys(page), name).toEqual([]);
      expect(await stored(page, CARD_PAGES[name].storageKey)).toBe("[]");
    }
  });

  test("with nothing to show the master button is disabled", async ({ page }) => {
    await openWith(page, "projects", [], "/projects?q=nothing-matches-this");
    await expect(page.getByText("Nothing matches this search or filter.")).toBeVisible();
    await expect(master(page)).toBeDisabled();
    await expect(master(page)).toHaveAccessibleName("Expand all projects");
  });

  test("after a full load at one row's address, a link to another row on the page opens that one's card", async ({ page }) => {
    // Next joins the two hashes (#item-c1-1#item-c7-4) when the first was in a full load's address.
    await openWith(page, "certs", [], "/certs#item-c1-1");
    await expect(button(card(page, "cert-0"))).toHaveAttribute("aria-expanded", "true");
    await push(page, "/");
    await expect(page.getByRole("heading", { level: 1, name: "FDE Journey" })).toBeVisible();
    await push(page, "/certs#item-c7-4");
    await expect(button(card(page, "cert-6"))).toHaveAttribute("aria-expanded", "true");
    await expectLandedUnderBar(page, "c7-4");
  });

  for (const [name, id, key] of [
    ["certs", "c7-4", "cert-6"],
    ["courses", "cr40", null],
    ["projects", "p4-3", "proj-3"],
    ["reading", "bk2", "books"],
    ["scaler", "s5-2", "mod-5"],
  ] as const) {
    test(`/${name}#item-${id} opens its closed card, lands under the bar, and opens it again when the link is followed again`, async ({ page }) => {
      await openWith(page, name, [], `/${name}#item-${id}`);
      const c = cardWith(page, id).filter({ visible: true });
      await expect(button(c)).toHaveAttribute("aria-expanded", "true");
      const opened = (await c.getAttribute("data-open-card"))!;
      if (key) expect(opened).toBe(key);
      await expect.poll(() => stored(page, CARD_PAGES[name].storageKey)).toBe(storedValue(name, [opened]));
      await expectLandedUnderBar(page, id);

      // Closed, then the same address from Home: the page was kept mounted, and opens it again.
      await button(c).click();
      await expect(page.locator(`#item-${id}`)).toBeHidden();
      await push(page, "/");
      await expect(page).toHaveURL("/");
      await expect(page.getByRole("heading", { level: 1, name: "FDE Journey" })).toBeVisible();
      await push(page, `/${name}#item-${id}`);
      await expect(button(cardWith(page, id).filter({ visible: true }))).toHaveAttribute("aria-expanded", "true");
      await expectLandedUnderBar(page, id);
    });
  }
});

/** Go to Career by its sidebar link (on phones, in the More sheet). */
async function toCareer(page: Page) {
  const nav = page.getByRole("navigation", { name: "Sections" });
  if (isPhone(test.info())) await nav.getByRole("button", { name: /^More(, |$)/ }).click();
  await nav.getByRole("link", { name: /^Career\b/ }).filter({ visible: true }).click();
  await expect(page).toHaveURL("/career");
  await expect(page.locator("h1").filter({ visible: true })).toHaveText("Career");
}

test.describe("Back and Forward", () => {
  for (const [name, id, key] of [
    ["roadmap", "l6-1", "phase-6"],
    ["certs", "c7-4", "cert-6"],
  ] as const) {
    test(`/${name}#item-${id}: Back leaves a card closed by hand closed; following the link again opens it`, async ({ page }) => {
      const storageKey = CARD_PAGES[name].storageKey;
      const address = `/${name}#item-${id}`;
      const other = KEYS[name][0];
      await openWith(page, name, [other], address);
      const c = card(page, key);
      await expect(button(c)).toHaveAttribute("aria-expanded", "true");
      await expectLandedUnderBar(page, id);
      await button(c).press("Enter");
      await expect(button(c)).toHaveAttribute("aria-expanded", "false");
      const closed = storedValue(name, [other]);
      expect(await stored(page, storageKey)).toBe(closed);
      await page.evaluate(() => window.scrollTo(0, 0));

      /** Closed, stored as it was and not scrolled, also after the second in which a target is looked for. */
      const expectLeftAlone = async () => {
        await expect(page).toHaveURL(address);
        await expect(button(c)).toBeVisible();
        await page.waitForTimeout(1200);
        await expect(button(c)).toHaveAttribute("aria-expanded", "false");
        expect(await stored(page, storageKey)).toBe(closed);
        expect(await page.evaluate(() => window.scrollY)).toBe(0);
      };
      await toCareer(page);
      await page.goBack();
      await expectLeftAlone();
      await page.goForward();
      await expect(page).toHaveURL("/career");
      await page.goBack();
      await expectLeftAlone();

      // The same link again, from another page: a new visit, so the card opens.
      await toCareer(page);
      await push(page, address);
      await expect(button(c)).toHaveAttribute("aria-expanded", "true");
      await expectLandedUnderBar(page, id);
    });
  }

  test("Back leaves the card closed after enough other pages that Next dropped this one", async ({ page }) => {
    await openWith(page, "certs", ["cert-0"], "/certs#item-c7-4");
    const c = card(page, "cert-6");
    await expect(button(c)).toHaveAttribute("aria-expanded", "true");
    await button(c).press("Enter");
    const others = ["/career", "/insights", "/log", "/jobs", "/settings"];
    for (const path of others) {
      await push(page, path);
      await expect(page).toHaveURL(path);
      await expect(page.locator("h1").filter({ visible: true })).toBeVisible();
      await page.waitForLoadState("networkidle");
    }
    for (const path of [...others.slice(0, -1).reverse(), "/certs#item-c7-4"]) {
      await page.goBack();
      await expect(page).toHaveURL(path);
      // Let each page finish: React (19.3) can throw when a page is dropped while still streaming.
      await expect(page.locator("h1").filter({ visible: true })).toBeVisible();
      await page.waitForLoadState("networkidle");
      await page.waitForTimeout(300);
    }
    await expect(button(c)).toBeVisible();
    await page.waitForTimeout(1200);
    await expect(button(c)).toHaveAttribute("aria-expanded", "false");
    expect(await stored(page, CARD_PAGES.certs.storageKey)).toBe(storedValue("certs", ["cert-0"]));
  });
});

test.describe("something inside isn't saved", () => {
  test.use({ allowedConsoleErrors: [/Failed to load resource: net::ERR_(FAILED|INTERNET_DISCONNECTED)/] });

  const line = (c: Locator) => headOf(c).getByText(UNSAVED, { exact: true });

  /** Closed: the head shows the line and the button is described by it. Open: neither. */
  async function expectSaysSo(c: Locator) {
    await expect(line(c)).toBeHidden();
    await expect(button(c)).not.toHaveAccessibleDescription(/isn't saved/);
    await button(c).click();
    await expect(line(c)).toBeVisible();
    await expect(button(c)).toHaveAccessibleDescription(new RegExp(`${UNSAVED.replace(/\./g, "\\.")}$`));
    await button(c).click();
    await expect(line(c)).toBeHidden();
  }

  test("a draft survives closing the card; a failed, a refused and a waiting note each show in the closed head", async ({ page, context }, testInfo) => {
    const id = forProject(testInfo, "c9-1", "c10-1");
    await openWith(page, "certs", [`cert-${Number(id.slice(1).split("-")[0]) - 1}`]);
    const row = page.locator(`#item-${id}`);
    const c = cardWith(page, id);
    const note = row.getByRole("textbox", { name: /^Note for / });
    const link = row.getByRole("textbox", { name: /^Link for / });
    const restore = await failSaves(page, "/certs");
    await row.getByRole("button", { name: "Add note" }).click();
    await note.fill("A made-up draft that never saves.");
    // Closed at once, before any save: the text is there when the card opens again.
    await button(c).click();
    await expect(row).toBeHidden();
    await button(c).click();
    await expect(note).toHaveValue("A made-up draft that never saves.");

    // Failed.
    await expect(shownLine(row, "Not saved.")).toBeVisible();
    await expect(page.getByRole("alert").filter({ hasText: SAVE_FAILED_TEXT })).toBeVisible();
    await expectSaysSo(c);

    // Refused: the link breaks the rule. The note goes back to empty, so only the link is left.
    await note.fill("");
    await link.fill("http://example.com/not-https");
    await link.blur();
    await expect(row.locator("p", { hasText: "https://" }).filter({ visible: true }).first()).toBeVisible();
    await expect(shownLine(row, "Not saved.")).toHaveCount(0);
    await expectSaysSo(c);
    await link.fill("");
    await link.blur();
    await button(c).click();
    await expect(line(c)).toBeHidden();
    await button(c).click();

    // Waiting for the connection.
    await context.setOffline(true);
    await note.fill("Another made-up draft.");
    await expect(shownLine(row, WAITING_TEXT)).toBeVisible();
    await expectSaysSo(c);
    await expect(note).toHaveValue("Another made-up draft.");
    await note.fill("");
    await context.setOffline(false);
    await restore();
  });

  for (const [name, desktop, phone] of [
    ["roadmap", "l10-1", "l10-2"],
    ["scaler", "s3-1", "s3-2"],
    ["courses", "cr42", "cr43"],
  ] as const) {
    test(`/${name}: a failed star shows in the closed head too`, async ({ page }, testInfo) => {
      const id = forProject(testInfo, desktop, phone);
      await openWith(page, name, KEYS[name]);
      await failSaves(page, `/${name}`);
      const row = page.locator(`#item-${id}`);
      await row.getByRole("button", { name: /^Star: / }).first().click();
      await expect(row.getByText("Couldn't save this star.")).toBeVisible();
      await expectSaysSo(cardWith(page, id));
    });
  }
});

test.describe("the Claude FDE path on Courses & badges", () => {
  const filter = (page: Page) => page.getByRole("combobox", { name: "Filter by badge, top pick, path or phase" });

  test("the path card is remembered by itself, and says the view changed while it is closed", async ({ page }) => {
    await openWith(page, "courses", []);
    const b = page.getByRole("button", { name: PATH, exact: true });
    const region = page.getByRole("region", { name: PATH, exact: true });
    await expect(b).toHaveAttribute("aria-expanded", "false");
    await filter(page).selectOption("claude-fde");
    await expect(region.getByRole("status")).toHaveText("Showing the Claude FDE path in order.");
    await filter(page).selectOption("");
    await b.click();
    await expect(region.getByRole("button", { name: "Show the path in order" })).toBeVisible();
    expect(await stored(page, "fde-open-path")).toBe('["path"]');
    expect(await stored(page, "fde-open-courses")).toBe("[]");
    // Its own button changes the filter: the card, and focus, stay.
    await region.getByRole("button", { name: "Show the path in order" }).click();
    await expect(region.getByRole("button", { name: "Show all courses" })).toBeFocused();
    await reload(page);
    await expect(b).toHaveAttribute("aria-expanded", "true");
  });

  test("the Anthropic card is one card whose head follows the path order, closed or open", async ({ page }) => {
    await openWith(page, "courses", []);
    const c = page.locator('section[data-open-card="anthropic"]');
    const b = button(c);
    // The button itself must survive the switches, and keep focus.
    await b.evaluate((el) => Object.assign(el, { m34: true }));
    const same = () => b.evaluate((el) => (el as unknown as { m34?: boolean }).m34 === true);
    const count = headOf(c).locator(".type-num > [aria-hidden='true']");
    const check = async (order: boolean, open: boolean) => {
      await expect(c).toHaveCount(1);
      await expect(b).toHaveAccessibleName(order ? "Claude FDE path, in order" : "Anthropic Claude Academy");
      await expect(count).toHaveText(order ? /^\d+\/11$/ : /^\d+\/21$/);
      await expect(b).toHaveAttribute("aria-expanded", String(open));
      await expect(c.getByText(/^Build first, then Deliver\./)).toBeVisible({ visible: order && open });
      await expect(c.getByText(/^Most courses give their lessons and length/)).toBeVisible({ visible: !order && open });
      const ids = await page.locator('[id^="item-cr"]').evaluateAll((els) => els.map((el) => el.id));
      expect(new Set(ids).size).toBe(ids.length);
      expect(await same()).toBe(true);
    };
    await check(false, false);
    // The filter opens it, as any filter does, and storage doesn't change.
    await filter(page).selectOption("claude-fde");
    await check(true, true);
    await filter(page).selectOption("");
    await check(false, false);
    expect(await stored(page, "fde-open-courses")).toBe("[]");
    await b.click();
    await check(false, true);
    await b.focus();
    // Changed without moving focus, as from another control's handler.
    await filter(page).evaluate((el: HTMLSelectElement) => {
      el.value = "claude-fde";
      el.dispatchEvent(new Event("change", { bubbles: true }));
    });
    await check(true, true);
    await expect(b).toBeFocused();
  });
});

test.describe("look and layout", () => {
  test("a toned head has the head colour, open and closed; its chip and bar track are surface", async ({ page }) => {
    for (const scheme of ["light", "dark"] as const) {
      await page.emulateMedia({ colorScheme: scheme });
      for (const name of PAGES) {
        await openWith(page, name, [KEYS[name][0]]);
        const [head, surface] = [await token(page, "head"), await token(page, "surface")];
        expect(head).toBe(scheme === "light" ? "rgb(223, 235, 230)" : "rgb(29, 55, 47)");
        const open = card(page, KEYS[name][0]);
        await expect(button(open)).toHaveAttribute("aria-expanded", "true");
        const closed = page.locator("section[data-open-card]").filter({ has: page.locator('h2 > button[aria-expanded="false"]') }).first();
        for (const c of [open, closed]) {
          expect(await background(headOf(c)), `${name} ${scheme} head`).toBe(head);
          expect(await background(c), `${name} ${scheme} card`).toBe(surface);
          expect(await background(headOf(c).locator("span.w-16")), `${name} ${scheme} bar track`).toBe(surface);
        }
        await expect(headOf(open)).toHaveCSS("border-bottom-left-radius", "0px");
        await expect(headOf(closed)).toHaveCSS("border-bottom-left-radius", "11px");
      }
      // A neutral chip ("Upcoming", an untouched project's).
      await openWith(page, "projects", []);
      const chip = headOf(card(page, "proj-3")).locator("span.type-label");
      expect(await background(chip)).toBe(await token(page, "surface"));
    }
  });

  test("Certifications: one column, and every title ends at least 16 px before its buttons", async ({ page }) => {
    test.skip(isPhone(test.info()), "sets its own screen sizes");
    await openWith(page, "certs", KEYS.certs);
    for (const width of [1280, 1900]) {
      await page.setViewportSize({ width, height: 900 });
      const { lefts, gaps } = await page.evaluate(() => {
        const cards = [...document.querySelectorAll("section[data-open-card]")];
        const rows = [...document.querySelectorAll('section[data-open-card] li[id^="item-c"]')];
        return {
          lefts: [...new Set(cards.map((c) => c.getBoundingClientRect().left))],
          gaps: rows.map((r) => {
            const title = Math.max(...[...r.querySelector(".item-title")!.getClientRects()].map((b) => b.right));
            return r.querySelector(".action-cell > button")!.getBoundingClientRect().left - title;
          }),
        };
      });
      expect(lefts, `${width} px`).toHaveLength(1);
      expect(Math.min(...gaps), `${width} px`).toBeGreaterThanOrEqual(16);
    }
  });

  test("the toolbar has the designed rows and height at every width, sticks from 390 px, and nothing scrolls sideways", async ({ page }) => {
    test.skip(isPhone(test.info()), "sets its own screen sizes");
    test.setTimeout(120_000);
    for (const name of PAGES) {
      await openWith(page, name, KEYS[name]);
      const three = name === "roadmap" || name === "courses";
      const tag = page.getByRole("combobox").nth(1);
      for (const width of [320, 390, 768, 1280, 1900]) {
        const at = `${name} at ${width}`;
        await page.setViewportSize({ width, height: 900 });
        await page.evaluate(() => window.scrollTo(0, 0));
        const controls = [search(page), show(page), ...(three ? [tag] : []), master(page)];
        const tops: number[] = [];
        for (const control of controls) tops.push(Math.round((await control.boundingBox())!.y));
        const rows = [...new Set(tops)].map((y) => tops.filter((t) => t === y).length);
        const expected = width >= 768 ? [controls.length] : !three ? [1, 2] : width === 320 ? [1, 2, 1] : [2, 2];
        expect(rows, at).toEqual(expected);
        if (width >= 390) expect(Math.round((await bar(page).boundingBox())!.height), at).toBe(width === 390 ? 113 : width === 768 ? 61 : 69);
        await expectNoSidewaysScroll(page);
        await page.evaluate(() => window.scrollTo(0, 2000));
        await expect.poll(async () => (await bar(page).evaluate((el) => el.getBoundingClientRect().top)) === 0, at).toBe(width >= 390);
      }
    }
  });

  test("Shift+Tab up a long open card never leaves focus under the bar", async ({ page }) => {
    await openWith(page, "certs", KEYS.certs);
    await page.getByRole("checkbox", { name: /^Mark done: / }).last().focus();
    const hidden: string[] = [];
    const y = await page.evaluate(() => window.scrollY);
    for (let i = 0; i < 50; i++) {
      await page.keyboard.press("Shift+Tab");
      const under = await page.evaluate(() => {
        const el = document.activeElement!;
        const b = [...document.querySelectorAll("[data-sticky-toolbar]")].find((x) => x.getClientRects().length > 0)!;
        return !b.contains(el) && el.getBoundingClientRect().top < b.getBoundingClientRect().bottom ? (el.getAttribute("aria-label") ?? el.textContent) : null;
      });
      if (under) hidden.push(under);
    }
    expect(hidden).toEqual([]);
    expect(await page.evaluate(() => window.scrollY)).toBeLessThan(y);
  });

  test("all 15 sidebar links fit at 1280 by 900", async ({ page }) => {
    test.skip(isPhone(test.info()), "desktop only");
    await gotoReady(page, "/certs");
    const nav = page.getByRole("navigation", { name: "Sections" });
    const links = nav.getByRole("link");
    await expect(links).toHaveCount(15);
    // The longest countdown (three digits) too: when it wrapped, the last link was cut off.
    const countdown = page.locator("[data-days-left]");
    await countdown.evaluate((el) => (el.textContent = "Readiness review · 102 days left"));
    expect(await countdown.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(0);
    expect(await nav.evaluate((el) => el.scrollHeight - el.clientHeight)).toBeLessThanOrEqual(0);
    await expect(nav.getByRole("link", { name: "Admin" })).toBeInViewport({ ratio: 1 });
    // 40 px with a mouse (design spec 30.6); a touch screen keeps 44 (tests/e2e/today.spec.ts).
    for (const l of await links.all()) expect((await l.boundingBox())!.height).toBeGreaterThanOrEqual(40);
  });

  test("a page without the bar keeps no scroll room for one, also after a visit to a page with it", async ({ page }) => {
    const room = () => page.evaluate(() => getComputedStyle(document.documentElement).scrollPaddingTop);
    await gotoReady(page, "/career");
    const before = await room();
    await push(page, "/certs");
    await expect(bar(page)).toBeVisible();
    expect(await room()).toBe(isPhone(test.info()) ? "121px" : "77px");
    await toCareer(page);
    expect(await room()).toBe(before);
    await page.goBack();
    await expect(bar(page)).toBeVisible();
    expect(await room()).toBe(isPhone(test.info()) ? "121px" : "77px");
  });

  test("Career keeps its cards open, with the head colour and no master button", async ({ page }) => {
    await gotoReady(page, "/career");
    const head = await token(page, "head");
    for (const name of ["Career milestones", "Weekly notes"]) {
      const c = page.getByRole("region", { name, exact: true });
      expect(await background(c.locator(":scope > div").first())).toBe(head);
      await expect(c.getByRole("heading", { level: 2 }).getByRole("button")).toHaveCount(0);
    }
    await expect(page.getByRole("button", { name: /^(Collapse|Expand) all/ })).toHaveCount(0);
  });
});
