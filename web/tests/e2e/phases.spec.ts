// M22 (design spec 22): each Roadmap phase card opens and closes, remembered on the device under
// "fde-open-phases"; on a first visit only the current phase is open. "Collapse all" / "Expand all"
// changes the phases only, the search and filter toolbar is sticky, a search opens the phases with
// a match without storing anything, and deep links open their phase first, landing under the bar.
// M23: the same holds for all 18 cards of the timeline (ten required numbered phases, three certification
// and three badge phases, and the optional Phases 11 and 12, M30 and M39), keyed by their card key ("phase-3", "exam-aif-c01").
//
// These tests start with nothing stored (the shared fixture seeds all 18 cards open for every
// other spec). As the owner only the tick test saves: desktop l9-2, phone l9-5, which no other test
// ticks. The completion line's test (M28) finishes whole phases, so it runs as the spare "suggest"
// user, whose other tests (suggestions.spec.ts) save no ticks.
import type { Locator, Page, TestInfo } from "@playwright/test";
import { trackerContent } from "../../content/tracker-data";
import { dateIn } from "../../lib/dates";
import { DEFAULT_TIME_ZONE } from "../../lib/time-zone";
import { journeySpan } from "../../lib/timeline";
import { ALL_PHASES, TIMELINE, expect, test } from "./fixtures";
import { COMPLETION_LINE, expectNoSidewaysScroll, forProject, gotoReady, isPhone } from "./helpers";

test.use({ seedOpenPhases: false });

const KEY = "fde-open-phases";
const AUTO_KEY = "fde-open-phases-auto";
const INNER_KEYS = ["fde-open-res", "fde-open-labs"] as const;

const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const entryOf = (key: string) => TIMELINE.find((e) => e.key === key)!;
/** A card by its key ("phase-6", "badges-claude"), or a numbered phase by its number. */
const keyOf = (k: string | number) => (typeof k === "number" ? `phase-${k}` : k);
const card = (page: Page, k: string | number) => page.locator(`section[data-phase="${keyOf(k)}"]`);
const head = (page: Page, k: string | number) => page.getByRole("button", { name: new RegExp(`^${escape(entryOf(keyOf(k)).label)}`) });
/** The card holding a row, and its head. */
const cardWith = (page: Page, id: string) => page.locator("section[data-phase]", { has: page.locator(`#${id}`) });
const master = (page: Page) => page.getByRole("button", { name: /^(Collapse|Expand) all phases$/ });
/** The page's toolbar: since M34 other pages, which Next keeps mounted but hidden, have one too. */
const bar = (page: Page) => page.locator("[data-sticky-toolbar]").filter({ visible: true });
const search = (page: Page) => page.getByRole("searchbox", { name: "Search this page" });
const stored = (page: Page, key = KEY) => page.evaluate((k) => localStorage.getItem(k), key);
/** The card with the "This phase" chip: the one open on a first visit. */
async function currentPhase(page: Page): Promise<string> {
  const current = page.locator("section[data-phase]").filter({ has: page.getByText("This phase", { exact: true }) });
  await expect(current).toHaveCount(1);
  return (await current.getAttribute("data-phase"))!;
}

async function expectOpen(page: Page, open: readonly (string | number)[]) {
  const keys = open.map(keyOf);
  for (const k of ALL_PHASES) await expect(head(page, k), k).toHaveAttribute("aria-expanded", String(keys.includes(k)));
}

/** Home's phase panel, named by the current timeline entry's label (M23). */
const HOME_PANEL = /^(Phase \d+|Certification|Badges) · /;

const top = (l: Locator) => l.evaluate((el) => el.getBoundingClientRect().top);
const barBottom = (page: Page) => bar(page).evaluate((el) => el.getBoundingClientRect().bottom);
const scrollY = (page: Page) => page.evaluate(() => window.scrollY);

/**
 * Whether a gap is the 8 px that scroll-padding leaves. The browser scrolls in whole pixels and rows
 * sit at fractions of one, so a row rests up to a pixel to either side.
 */
const isEightPx = (gap: number) => Math.abs(gap - 8) < 1;

/**
 * The row is on screen 8 px under the sticky bar's bottom edge (its scroll-margin-top, design spec
 * 22.4), or, when the page is too short to scroll that far, lower down with the page at its end.
 */
async function expectLandedUnderBar(page: Page, id: string) {
  const row = page.locator(`#${id}`).filter({ visible: true });
  await expect(row).toBeInViewport();
  await expect
    .poll(async () => {
      const gap = (await top(row)) - (await barBottom(page));
      const atEnd = await page.evaluate(() => Math.ceil(window.scrollY + window.innerHeight) >= document.documentElement.scrollHeight);
      return isEightPx(gap) || (atEnd && gap > 8) ? "under the bar" : `gap ${gap}`;
    })
    .toBe("under the bar");
}

test.describe("collapsible phases", () => {
  test("first visit: only the current phase is open; all 18 heads show their title, dates, chip and count in timeline order", async ({ page }) => {
    await gotoReady(page, "/roadmap");
    const current = await currentPhase(page);
    await expectOpen(page, [current]);
    await expect(page.locator("section[data-phase]")).toHaveCount(18);
    expect(await page.locator("section[data-phase]").evaluateAll((els) => els.map((el) => el.getAttribute("data-phase")))).toEqual(ALL_PHASES);
    for (const e of TIMELINE) {
      const c = card(page, e.key);
      await expect(c.getByRole("heading", { level: 2 })).toHaveAccessibleName(e.label);
      await expect(c.locator(".type-num").first()).toBeVisible();
      await expect(c.getByText(e.isOptional ? /^(Complete|Optional)$/ : /^(Complete|This phase|Behind|Upcoming|Passed)$/).first()).toBeVisible();
      await expect(c.locator(".sr-only", { hasText: new RegExp(`^\\d+ of ${e.counted.length} done$`) }).first()).toBeAttached();
      await expect(page.locator(`#item-${e.counted[0]}`)).toBeVisible({ visible: e.key === current });
    }
    // Described by its dates and progress, so tabbing through closed heads tells them.
    await expect(head(page, 1)).toHaveAccessibleDescription(/^\d+ \w+ – \d+ \w+ \d{4} (Complete|This phase|Behind|Upcoming) \d+ of 7 done$/);
    // Nothing stored until the person acts; the current phase is remembered as already opened.
    expect(await stored(page)).toBeNull();
    await expect.poll(() => stored(page, AUTO_KEY)).toBe(JSON.stringify([current]));
  });

  test("a head opens with Enter and closes with Space, shows the focus ring and survives a reload", async ({ page }) => {
    await gotoReady(page, "/roadmap");
    const current = await currentPhase(page);
    // Tab from the master button reaches Phase 1's head next (closed unless it is the current phase).
    await master(page).focus();
    await page.keyboard.press("Tab");
    await expect(head(page, 1)).toBeFocused();
    const n = current === "phase-1" ? 2 : 1;
    if (n === 2) await head(page, 2).focus();
    await expect(head(page, n)).toHaveAttribute("aria-expanded", "false");
    await expect(card(page, n).locator(".card-head")).toHaveCSS("outline-style", "solid");

    await page.keyboard.press("Enter");
    await expect(head(page, n)).toHaveAttribute("aria-expanded", "true");
    await expect(page.locator(`#item-l${n}-1`)).toBeVisible();
    await expect.poll(() => stored(page)).toBe(JSON.stringify([current, `phase-${n}`]));
    await page.keyboard.press("Space");
    await expect(head(page, n)).toHaveAttribute("aria-expanded", "false");
    await expect(page.locator(`#item-l${n}-1`)).toBeHidden();
    await page.keyboard.press("Enter");
    await expect(head(page, n)).toBeFocused();

    await page.reload();
    await page.waitForLoadState("networkidle");
    await expectOpen(page, [current, n]);
  });

  test("Collapse all and Expand all change every phase, are remembered and leave the inner groups alone", async ({ page }) => {
    await gotoReady(page, "/roadmap");
    const inner = { "fde-open-res": '["l1-1"]', "fde-open-labs": '["l2-8"]' };
    await page.evaluate((values) => {
      for (const [k, v] of Object.entries(values)) localStorage.setItem(k, v);
    }, inner);
    await page.reload();
    await page.waitForLoadState("networkidle");

    await expect(master(page)).toHaveAccessibleName("Collapse all phases");
    await master(page).click();
    await expectOpen(page, []);
    await expect(master(page)).toHaveAccessibleName("Expand all phases");
    await expect(master(page)).toBeFocused();
    await expect(page.getByRole("status").filter({ hasText: "All phases collapsed." })).toHaveText("All phases collapsed.");
    expect(await stored(page)).toBe("[]");
    await page.reload();
    await page.waitForLoadState("networkidle");
    await expectOpen(page, []);

    await master(page).click();
    await expectOpen(page, ALL_PHASES);
    await expect(master(page)).toHaveAccessibleName("Collapse all phases");
    await expect(page.getByRole("status").filter({ hasText: "All phases expanded." })).toHaveText("All phases expanded.");
    expect(await stored(page)).toBe(JSON.stringify(ALL_PHASES));
    for (const k of INNER_KEYS) expect(await stored(page, k), k).toBe(inner[k]);
    // The M21 groups' key is gone (M23): nothing writes it.
    expect(await stored(page, "fde-open-phase-extras")).toBeNull();
  });

  test("Collapse all and Expand all keep the card being read just under the bar", async ({ page }) => {
    // Desktop at 1280×600, so 15 closed cards still scroll (from 1024 px wide it is never "short").
    if (!isPhone(test.info())) await page.setViewportSize({ width: 1280, height: 600 });
    await gotoReady(page, "/roadmap");
    await master(page).click(); // collapse
    await master(page).click(); // expand
    await expectOpen(page, ALL_PHASES);

    // Scrolled into Phase 5: its head is partly under the bar, so it is the card being read.
    const phase5 = card(page, 5);
    await phase5.evaluate((el) => el.scrollIntoView({ block: "start" }));
    await page.evaluate(() => window.scrollBy(0, 48));
    await master(page).click();
    await expectOpen(page, []);
    await expect(master(page)).toBeInViewport();
    // Just under the bar, or as near as the now shorter page allows (scrolled to its end).
    await expect
      .poll(async () => {
        const gap = (await top(phase5)) - (await barBottom(page));
        const atEnd = await page.evaluate(() => Math.ceil(window.scrollY + window.innerHeight) >= document.documentElement.scrollHeight);
        return isEightPx(gap) || (atEnd && gap >= 0);
      })
      .toBe(true);

    // Expand all from the end of the list: the first card whose bottom is below the bar stays put,
    // 8 px under it, while every card above it opens.
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    const anchor = await page.evaluate(() => {
      const barEl = document.querySelector("[data-sticky-toolbar]")!;
      const b = barEl.getBoundingClientRect().bottom;
      const list = barEl.parentElement!.querySelector("[data-phase-list]")!;
      if (list.getBoundingClientRect().top >= b) return null;
      return [...list.querySelectorAll<HTMLElement>("[data-phase]")].find((el) => el.getBoundingClientRect().bottom > b)?.dataset.phase ?? null;
    });
    expect(anchor).not.toBeNull();
    const anchorCard = page.locator(`section[data-phase="${anchor}"]`);
    await master(page).click();
    await expectOpen(page, ALL_PHASES);
    await expect.poll(async () => isEightPx((await top(anchorCard)) - (await barBottom(page)))).toBe(true);
  });

  test("a search opens only the phases with a match, without storing; clearing closes them again", async ({ page }) => {
    await gotoReady(page, "/roadmap");
    const current = await currentPhase(page);
    const other = current === "phase-6" ? 5 : 6;
    await search(page).fill(`l${other}-1`);
    await expect(head(page, other)).toHaveAttribute("aria-expanded", "true");
    await expect(page.locator(`#item-l${other}-1`)).toBeVisible();
    expect(await stored(page)).toBeNull();
    await search(page).fill("");
    await expect(head(page, other)).toHaveAttribute("aria-expanded", "false");
    await expectOpen(page, [current]);

    // "Not done" alone opens none.
    const show = page.getByRole("combobox", { name: "Show" });
    await show.selectOption("open");
    await expect(page).toHaveURL(/status=open/);
    await expectOpen(page, [current]);
    await show.selectOption("all");

    // "Labs only" opens every phase with a Lab task (the others hide).
    const labPhases = [...new Set(trackerContent.labTasks.map((id) => Number(/^l(\d+)-/.exec(id)![1])))];
    // A stage has no Lab task, so none shows.
    await page.getByRole("combobox", { name: "Filter by task type" }).selectOption("lab");
    for (const n of labPhases) await expect(head(page, n)).toHaveAttribute("aria-expanded", "true");
    for (const e of TIMELINE.filter((x) => x.kind !== "phase")) await expect(card(page, e.key)).toBeHidden();
    expect(await stored(page)).toBeNull();
    await page.getByRole("combobox", { name: "Filter by task type" }).selectOption("");

    // Collapse all under a search closes the phases it opened until the search changes.
    await search(page).fill(`l${other}-1`);
    await expect(head(page, other)).toHaveAttribute("aria-expanded", "true");
    await master(page).click();
    await expect(head(page, other)).toHaveAttribute("aria-expanded", "false");
    expect(await stored(page)).toBe("[]");
    await search(page).fill(`l${other}-2`);
    await expect(head(page, other)).toHaveAttribute("aria-expanded", "true");
    await search(page).fill("");
    await expectOpen(page, []);
  });

  test("with no phase shown the master button is disabled and reads Expand all", async ({ page }) => {
    await gotoReady(page, "/roadmap?q=nothing-matches-this");
    await expect(page.getByText("Nothing matches this search or filter.")).toBeVisible();
    await expect(master(page)).toBeDisabled();
    await expect(master(page)).toHaveAccessibleName("Expand all phases");
  });
});

test.describe("deep links open the phase first", () => {
  const cases: { id: string; phase: string; inner?: { key: string; value: string } }[] = [
    { id: "item-l6-1", phase: "phase-6" },
    { id: "item-r1-1-1", phase: "phase-1", inner: { key: "fde-open-res", value: "l1-1" } },
    { id: "item-lb2-8-1", phase: "phase-2", inner: { key: "fde-open-labs", value: "l2-8" } },
    // M23: a step and a badge open their certification or badge phase; l7-5's resources live under AIP-C01's step 1.
    { id: "item-c1-4", phase: "exam-aif-c01" },
    { id: "item-cr17", phase: "badges-claude" },
    { id: "item-r7-5-1", phase: "exam-aip-c01", inner: { key: "fde-open-res", value: "l7-5" } },
  ];

  for (const c of cases) {
    test(`#${c.id} on a full load opens ${c.phase}, stores it, and lands under the bar`, async ({ page }) => {
      // Phase stored closed, with another phase open that must stay so.
      // The current phase was already opened by itself on this device, so only the link opens a phase.
      await page.addInitScript(
        ({ key, autoKey, all }) => {
          if (localStorage.getItem(key) === null) localStorage.setItem(key, '["phase-9"]');
          localStorage.setItem(autoKey, JSON.stringify(all));
        },
        { key: KEY, autoKey: AUTO_KEY, all: ALL_PHASES },
      );
      await gotoReady(page, `/roadmap#${c.id}`);
      await expect(head(page, c.phase)).toHaveAttribute("aria-expanded", "true");
      await expect.poll(async () => JSON.parse((await stored(page)) ?? "[]")).toEqual(["phase-9", c.phase]);
      if (c.inner) await expect.poll(async () => JSON.parse((await stored(page, c.inner!.key)) ?? "[]")).toContain(c.inner.value);
      await expectLandedUnderBar(page, c.id);
    });
  }

  test("after a client navigation from Home's Up next, with /certs and /courses kept in the background", async ({ page }) => {
    await gotoReady(page, "/roadmap");
    await master(page).click(); // everything closed and stored
    await expectOpen(page, []);

    await gotoReady(page, "/");
    const next = page.getByRole("list", { name: "Up next this phase" }).getByRole("link").first();
    const href = (await next.getAttribute("href"))!;
    const target = href.split("#")[1];
    await next.click();
    await expect(page).toHaveURL(new RegExp(`/roadmap#${target}$`));
    const phase = (await cardWith(page, target).getAttribute("data-phase"))!;
    await expect(head(page, phase)).toHaveAttribute("aria-expanded", "true");
    await expectLandedUnderBar(page, target);

    // Both pages hold their own rows while hidden: #item-c1-1 to #item-c1-7 on /certs, #item-cr25 on /courses.
    await page.evaluate((key) => localStorage.setItem(key, "[]"), KEY);
    await gotoReady(page, "/certs");
    const push = (h: string) => page.evaluate((x) => (window as unknown as { next: { router: { push(h: string): void } } }).next.router.push(x), h);
    await push("/courses");
    await expect(page.getByRole("heading", { level: 1, name: "Courses & badges" })).toBeVisible();
    await page.waitForLoadState("networkidle");
    await push("/roadmap#item-cr25");
    await expect(page.getByRole("heading", { level: 1, name: "Roadmap" })).toBeVisible();
    await expect(head(page, "badges-claude")).toHaveAttribute("aria-expanded", "true");
    await expectLandedUnderBar(page, "item-cr25");
  });

  test("with the Roadmap kept hidden in the background, Home's Up next still opens the phase and stores it", async ({ page }) => {
    // A full load of the Roadmap, then client navigations only: Cache Components keeps the Roadmap
    // mounted but hidden while Home shows, and shows the same instance again for the link.
    await gotoReady(page, "/roadmap");
    await master(page).click();
    await expectOpen(page, []);
    expect(await stored(page)).toBe("[]");
    await page.getByRole("navigation", { name: "Sections" }).getByRole("link", { name: "Home", exact: true }).filter({ visible: true }).click();
    await expect(page).toHaveURL("/");
    const next = page.getByRole("list", { name: "Up next this phase" }).getByRole("link").first();
    const href = (await next.getAttribute("href"))!;
    const target = href.split("#")[1];
    await next.click();
    await expect(page).toHaveURL(new RegExp(`/roadmap#${target}$`));
    const phase = (await cardWith(page, target).filter({ visible: true }).getAttribute("data-phase"))!;
    await expect(head(page, phase)).toHaveAttribute("aria-expanded", "true");
    await expect.poll(() => stored(page)).toBe(JSON.stringify([phase]));
    await expectLandedUnderBar(page, target);
  });

  for (const c of [
    { id: "item-r1-1-1", res: ["l3-2", "l1-1"], labs: ["l2-5"] },
    { id: "item-lb2-8-1", res: ["l3-2"], labs: ["l2-5", "l2-8"] },
  ]) {
    test(`#${c.id} on a full load keeps the resource lists and Labs groups already stored`, async ({ page }) => {
      // On a full load the reveal runs while the stored lists haven't rendered yet: the new list is
      // built from storage itself, so nothing already stored is dropped.
      await page.addInitScript(() => {
        if (localStorage.getItem("fde-open-res") === null) localStorage.setItem("fde-open-res", '["l3-2"]');
        if (localStorage.getItem("fde-open-labs") === null) localStorage.setItem("fde-open-labs", '["l2-5"]');
      });
      await gotoReady(page, `/roadmap#${c.id}`);
      await expectLandedUnderBar(page, c.id);
      await expect.poll(async () => JSON.parse((await stored(page, "fde-open-res"))!)).toEqual(c.res);
      await expect.poll(async () => JSON.parse((await stored(page, "fde-open-labs"))!)).toEqual(c.labs);
    });
  }
});

test.describe("ticks", () => {
  // Phase 9's tasks without learning resources (no soft-lock question): l9-2 on desktop, l9-5 on phone.
  const PHASE9 = trackerContent.phases.find((p) => p.n === 9)!;
  const taskOf = (testInfo: TestInfo) => {
    const j = forProject(testInfo, 1, 4);
    return { id: `l9-${j + 1}`, title: PHASE9.tasks[j][0] };
  };

  async function tickWithoutMoving(page: Page, title: string) {
    const box = page.getByRole("checkbox", { name: `Mark done: ${title}`, exact: true });
    await box.evaluate((el) => el.scrollIntoView({ block: "center" }));
    const before = await page.evaluate(() => window.scrollY);
    for (const checked of [true, false]) {
      const saved = page.waitForResponse((r) => r.request().method() === "POST" && !!r.request().headers()["next-action"]);
      await box.click();
      await expect(box).toBeChecked({ checked });
      expect((await saved).ok()).toBe(true);
      await page.waitForLoadState("networkidle");
      await page.waitForTimeout(400);
      await expect(head(page, 9)).toHaveAttribute("aria-expanded", "true");
      expect(Math.abs((await page.evaluate(() => window.scrollY)) - before)).toBeLessThanOrEqual(2);
    }
  }

  test("a tick inside an open phase neither closes it nor scrolls, also on an address with a #target", async ({ page }, testInfo) => {
    const t = taskOf(testInfo);
    await gotoReady(page, "/roadmap");
    await head(page, 9).click();
    await expect(head(page, 9)).toHaveAttribute("aria-expanded", "true");
    await tickWithoutMoving(page, t.title);

    // The M21 rule: after arriving at #item-l9-3, a tick never pulls the page back to it.
    await gotoReady(page, "/roadmap#item-l9-3");
    await expect(page.locator("#item-l9-3")).toBeInViewport();
    await tickWithoutMoving(page, t.title);
  });
});

test.describe("the completion line (M28)", () => {
  test.use({ as: "suggest", seedOpenPhases: true });

  const line = (page: Page, key: string) => card(page, key).locator(".card-head").getByText(COMPLETION_LINE);

  /** Sets an item's own tick (past the soft lock's question) and waits for the save. */
  async function setTick(page: Page, id: string, checked: boolean) {
    const box = page.locator(`#item-${id}`).filter({ visible: true }).locator(":scope > .tick-cell").getByRole("checkbox");
    if ((await box.isChecked()) === checked) return;
    const saved = page.waitForResponse((r) => r.request().method() === "POST" && !!r.request().headers()["next-action"]);
    await box.click();
    const anyway = page.getByRole("dialog").getByRole("button", { name: "Mark done anyway" });
    await expect(async () => {
      if (await anyway.isVisible()) await anyway.click();
      await expect(box).toBeChecked({ checked, timeout: 500 });
    }).toPass();
    expect((await saved).ok()).toBe(true);
    await page.waitForLoadState("networkidle");
  }

  test("a finished phase shows when it was completed, under its dates; unticking a task removes it; Home says the same", async ({ page }) => {
    test.setTimeout(90_000);
    const tasks = entryOf("phase-9").counted;
    await gotoReady(page, "/roadmap");
    for (const id of tasks.slice(0, -1)) await setTick(page, id, true);
    await expect(line(page, "phase-9")).toHaveCount(0);
    await setTick(page, tasks[tasks.length - 1], true);
    await expect(line(page, "phase-9")).toHaveText(/^Completed /);
    await expect(head(page, 9)).toHaveAccessibleDescription(new RegExp(`^\\d+ \\w+ – \\d+ \\w+ \\d{4}\\s?\\. Completed .+ (on time|early|late) Complete ${tasks.length} of ${tasks.length} done$`));

    // The same head open and closed, and no sideways scroll on the narrowest phone.
    const size = page.viewportSize()!;
    await page.setViewportSize({ width: 320, height: 800 });
    const cardHead = card(page, 9).locator(".card-head");
    const height = () => cardHead.evaluate((el) => el.getBoundingClientRect().height);
    const opened = await height();
    await expectNoSidewaysScroll(page);
    await head(page, 9).click();
    await expect(head(page, 9)).toHaveAttribute("aria-expanded", "false");
    expect(await height()).toBe(opened);
    await head(page, 9).click();
    await page.setViewportSize(size);

    await setTick(page, tasks[0], false);
    await expect(line(page, "phase-9")).toHaveCount(0);

    // Home: whichever entry it shows today, once finished, says what its Roadmap card says.
    await gotoReady(page, "/");
    const panel = page.getByRole("region", { name: HOME_PANEL });
    await expect(panel.getByText(COMPLETION_LINE)).toHaveCount(0);
    const label = await panel.getByRole("heading", { level: 2 }).innerText();
    const shown = TIMELINE.find((e) => e.label === label)!;
    await gotoReady(page, "/roadmap");
    for (const id of shown.kind === "cert" ? shown.counted.slice(-1) : shown.counted) await setTick(page, id, true);
    await expect(line(page, shown.key)).toBeVisible();
    const text = await line(page, shown.key).innerText();
    await page.setViewportSize({ width: 320, height: 800 });
    await gotoReady(page, "/");
    const heading = panel.getByRole("heading", { level: 2 });
    if (dateIn(Date.now(), DEFAULT_TIME_ZONE) <= journeySpan(TIMELINE).end) {
      await expect(heading).toHaveText(label);
      await expect(panel.getByText(COMPLETION_LINE)).toHaveText(text);
    } else {
      // After the roadmap's last day Home moves on to the first entry still open.
      await expect(heading).not.toHaveText(label);
      await expect(panel.getByText(COMPLETION_LINE)).toHaveCount(0);
    }
    await expectNoSidewaysScroll(page);
  });
});

test.describe("the optional Phase 11 (M29, design spec 26; renumbered in M30)", () => {
  test("comes after the required ones, closed, and says Optional; its card has suggested dates, the note, three tasks and the exam line", async ({ page }) => {
    await gotoReady(page, "/roadmap");
    const c = card(page, 11);
    await expect(page.locator("section[data-phase]").nth(-2)).toHaveAttribute("data-phase", "phase-11");
    await expect(head(page, 11)).toHaveAttribute("aria-expanded", "false");
    await expect(head(page, 11)).toHaveAccessibleDescription(/^Suggested: 15 Jul – 11 Aug 2027 Optional 0 of 3 done$/);

    await head(page, 11).focus();
    await page.keyboard.press("Enter");
    await expect(c.getByText("Optional, not counted in your roadmap progress. Applications and exams come first; do any part, any time, or skip it.")).toBeVisible();
    for (const id of entryOf("phase-11").counted) await expect(c.locator(`#item-${id} > .tick-cell`).getByRole("checkbox")).toBeEnabled();
    const exam = c.getByRole("link", { name: "Exam: Databricks Certified Generative AI Engineer Associate. Its steps are on Certifications." });
    for (const width of [320, 390, 1280]) {
      await page.setViewportSize({ width, height: 900 });
      await expect(exam).toBeVisible();
      expect((await exam.boundingBox())!.height).toBeGreaterThanOrEqual(44);
      await expectNoSidewaysScroll(page);
    }
    await exam.click();
    await expect(page).toHaveURL("/certs#item-c8-1");
    await expect(page.locator("#item-c8-1").filter({ visible: true })).toBeInViewport();
  });

  test("opens from a link to its task, and Home says nothing about it while required work is open", async ({ page }) => {
    await gotoReady(page, "/roadmap#item-l11-1");
    await expect(head(page, 11)).toHaveAttribute("aria-expanded", "true");
    const row = page.locator("#item-l11-1").filter({ visible: true });
    await expect(row).toBeInViewport();
    // Below the bar; the exact 8 px gap is the phases' own test (here it rounds to 8 or 9).
    await expect.poll(async () => (await top(row)) >= (await barBottom(page))).toBe(true);
    await gotoReady(page, "/");
    await expect(page.getByRole("region", { name: HOME_PANEL })).toBeVisible();
    await expect(page.getByText("Optional next:")).toHaveCount(0);
  });
});

test.describe("the optional Phase 12 (M39, design spec 31)", () => {
  test("is last, closed and says Optional; its card has suggested dates, the note, two Lab tasks and no sideways scroll", async ({ page }) => {
    await gotoReady(page, "/roadmap");
    const c = card(page, 12);
    await expect(page.locator("section[data-phase]").last()).toHaveAttribute("data-phase", "phase-12");
    await expect(head(page, 12)).toHaveAttribute("aria-expanded", "false");
    await expect(head(page, 12)).toHaveAccessibleDescription(/^Suggested: 12 Aug – 8 Sep 2027 Optional 0 of 2 done$/);

    await head(page, 12).focus();
    await page.keyboard.press("Enter");
    await expect(c.getByText("Optional, not counted in your roadmap progress. Applications and exams come first; do any part, any time, or skip it.")).toBeVisible();
    for (const id of entryOf("phase-12").counted) {
      await expect(c.locator(`#item-${id} > .tick-cell`).getByRole("checkbox")).toBeEnabled();
      await expect(c.locator(`#item-${id}`).getByText("Lab", { exact: true })).toBeVisible();
    }
    await expect(c.getByRole("link", { name: /^Exam: / })).toHaveCount(0);
    for (const width of [320, 390, 1280]) {
      await page.setViewportSize({ width, height: 900 });
      await expectNoSidewaysScroll(page);
    }
  });
});

test.describe("the sticky toolbar", () => {
  test("stays at the top over the cards while scrolling, opaque, and focus never hides under it", async ({ page }) => {
    await gotoReady(page, "/roadmap");
    await master(page).click();
    await master(page).click();
    await expectOpen(page, ALL_PHASES);
    for (const scheme of ["light", "dark"] as const) {
      await page.emulateMedia({ colorScheme: scheme });
      await card(page, 9).evaluate((el) => el.scrollIntoView({ block: "start" }));
      await expect.poll(() => bar(page).evaluate((el) => el.getBoundingClientRect().top)).toBe(0);
      for (const control of [search(page), page.getByRole("combobox", { name: "Show" }), page.getByRole("combobox", { name: "Filter by task type" }), master(page)]) {
        await expect(control).toBeInViewport();
      }
      const [barColour, pageColour] = await page.evaluate(() => [
        getComputedStyle(document.querySelector("[data-sticky-toolbar]")!).backgroundColor,
        getComputedStyle(document.body).backgroundColor,
      ]);
      expect(barColour).toBe(pageColour);
      expect(barColour).not.toMatch(/rgba\(.*, 0\)|transparent/);
    }
    // Height as designed: two rows on phones (113 px), one row on desktop (69 px).
    expect(Math.round((await bar(page).boundingBox())!.height)).toBe(isPhone(test.info()) ? 113 : 69);

    // Shift+Tab up through Phase 9's rows: whatever has focus is never under the bar, and when the
    // page has to scroll for it, it lands at least 8 px under the bar (exactly 8 for a control that
    // was partly hidden; Chrome centres one that was wholly out of view).
    await page.getByRole("checkbox", { name: /^Mark done: / }).filter({ visible: true }).last().focus();
    let scrolled = 0;
    for (let i = 0; i < 40; i++) {
      const before = await scrollY(page);
      await page.keyboard.press("Shift+Tab");
      const inBar = await page.evaluate(() => !!document.activeElement?.closest("[data-sticky-toolbar]"));
      if (inBar) break;
      const gap = Math.round((await page.evaluate(() => document.activeElement!.getBoundingClientRect().top)) - (await barBottom(page)));
      expect(gap).toBeGreaterThanOrEqual(0);
      if ((await scrollY(page)) !== before) {
        scrolled++;
        const what = await page.evaluate(() => `${document.activeElement!.tagName} ${document.activeElement!.getAttribute("type") ?? ""} ${document.activeElement!.getAttribute("aria-label") ?? document.activeElement!.textContent?.slice(0, 40)}`);
        expect(gap, what).toBeGreaterThanOrEqual(8);
      }
    }
    expect(scrolled).toBeGreaterThan(0);
  });

  test("focusing the bar's controls while scrolled deep doesn't move the page", async ({ page }) => {
    await gotoReady(page, "/roadmap");
    await card(page, 9).evaluate((el) => el.scrollIntoView({ block: "start" }));
    const y = await scrollY(page);
    expect(y).toBeGreaterThan(1000);
    // A click into the search field, and Playwright's click (which scrolls its target "into view"
    // first) on Show: the bar's controls are never counted as hidden under html's scroll-padding-top.
    const searchBox = (await search(page).boundingBox())!;
    await page.mouse.click(searchBox.x + 40, searchBox.y + searchBox.height / 2);
    await expect(search(page)).toBeFocused();
    expect(await scrollY(page)).toBe(y);
    await page.getByRole("combobox", { name: "Show" }).click();
    await page.keyboard.press("Escape");
    expect(await scrollY(page)).toBe(y);
    // Keyboard: Tab on from Show through the tag filter to the master button, and Shift+Tab back.
    await expect(page.getByRole("combobox", { name: "Show" })).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(page.getByRole("combobox", { name: "Filter by task type" })).toBeFocused();
    expect(await scrollY(page)).toBe(y);
    await page.keyboard.press("Tab");
    await expect(master(page)).toBeFocused();
    expect(await scrollY(page)).toBe(y);
    await page.keyboard.press("Shift+Tab");
    await page.keyboard.press("Shift+Tab");
    await expect(page.getByRole("combobox", { name: "Show" })).toBeFocused();
    expect(await scrollY(page)).toBe(y);
    await master(page).focus();
    await expect(master(page)).toBeFocused();
    expect(await scrollY(page)).toBe(y);
    // Not checked: Shift+Tab or focus() into the search field. Chrome reveals a text field's caret
    // ignoring scroll-margin, so with the padding it scrolls the page up (a known limitation; the
    // padding is kept because it is what keeps the rows' own text fields clear of the bar, below).
  });

  test("Shift+Tab into a row's note field leaves it in full view under the bar", async ({ page }) => {
    await gotoReady(page, "/roadmap");
    await head(page, 9).click();
    // Phase 10 open too, so the page is long enough to scroll the field under the bar at any width.
    // Not covered: a field only a few pixels under the bar. Chrome reveals the caret, not the box, so
    // its top edge can stay hidden (known since before M39, cosmetic).
    await head(page, 10).click();
    const row = page.locator("#item-l9-2");
    await row.getByRole("button", { name: /^Add note/ }).click();
    const note = row.locator("textarea");
    await expect(note).toBeVisible();
    // The note field 30 px from the top of the window, under the bar; focus the control after it.
    await note.evaluate((el) => window.scrollBy(0, el.getBoundingClientRect().top - 30));
    expect(Math.round(await top(note))).toBe(30);
    await page.evaluate(() => {
      const focusable = [...document.querySelectorAll<HTMLElement>("a, button, input, select, textarea")].filter((e) => e.getClientRects().length > 0 && !e.hasAttribute("disabled"));
      const field = document.querySelector<HTMLElement>("#item-l9-2 textarea")!;
      focusable[focusable.indexOf(field) + 1].focus({ preventScroll: true });
    });
    await page.keyboard.press("Shift+Tab");
    await expect(note).toBeFocused();
    expect(Math.round((await top(note)) - (await barBottom(page)))).toBeGreaterThanOrEqual(8);
  });

  test("is two rows at 700 px too, and a deep link lands 8 px under it", async ({ page }) => {
    // Between about 617 and 767 px all four controls would fit one row; search and Show fill the
    // first row there, so the bar is as tall as its skeleton and its scroll room assume.
    await page.setViewportSize({ width: 700, height: 900 });
    await gotoReady(page, "/roadmap#item-l6-1");
    await expect(head(page, 6)).toHaveAttribute("aria-expanded", "true");
    expect(Math.round((await bar(page).boundingBox())!.height)).toBe(113);
    const searchBox = (await search(page).boundingBox())!;
    const filterBox = (await page.getByRole("combobox", { name: "Filter by task type" }).boundingBox())!;
    expect(filterBox.y).toBeGreaterThan(searchBox.y);
    await expectLandedUnderBar(page, "item-l6-1");
    await expect.poll(async () => isEightPx((await top(page.locator("#item-l6-1"))) - (await barBottom(page)))).toBe(true);
  });

  for (const viewport of [
    { width: 320, height: 568 },
    { width: 844, height: 390 },
  ]) {
    test(`isn't sticky at ${viewport.width}×${viewport.height}`, async ({ page }) => {
      await page.setViewportSize(viewport);
      await gotoReady(page, "/roadmap");
      await master(page).click();
      await master(page).click();
      await card(page, 9).evaluate((el) => el.scrollIntoView({ block: "start" }));
      await expect(bar(page)).not.toBeInViewport();
      await expectNoSidewaysScroll(page);
    });
  }
});

test.describe("hydration", () => {
  // A hydration mismatch fails every test without any check here: the shared fixture fails a test on
  // any console.error or page error, which is how production React reports one (minified error #418).
  // This also catches a development-style warning, and checks what the person sees.
  for (const value of ['["phase-1","phase-9"]', "[]"]) {
    test(`a full load with ${value} stored logs no hydration warning, opens exactly those, and keeps the button's width`, async ({ page }) => {
      const warnings: string[] = [];
      page.on("console", (m) => {
        if (/hydrat|#418/i.test(m.text())) warnings.push(m.text());
      });
      await page.addInitScript(
        ({ key, v, autoKey, all }) => {
          localStorage.setItem(key, v);
          // The current phase was already opened by itself on this device (22.3), so it isn't added.
          localStorage.setItem(autoKey, JSON.stringify(all));
          // The button's width the first time it is in the document (before React hydrates it).
          const w = window as unknown as { m22Width?: number };
          new MutationObserver((_, observer) => {
            const b = [...document.querySelectorAll("[data-sticky-toolbar] button")].pop();
            if (b && b.getBoundingClientRect().width > 0) {
              w.m22Width = b.getBoundingClientRect().width;
              observer.disconnect();
            }
          }).observe(document, { childList: true, subtree: true });
        },
        { key: KEY, v: value, autoKey: AUTO_KEY, all: ALL_PHASES },
      );
      await gotoReady(page, "/roadmap");
      await expectOpen(page, value === "[]" ? [] : [1, 9]);
      await expect(master(page)).toHaveAccessibleName(value === "[]" ? "Expand all phases" : "Collapse all phases");
      const first = await page.evaluate(() => (window as unknown as { m22Width?: number }).m22Width);
      expect(first).toBeGreaterThan(0);
      expect(Math.abs((await master(page).evaluate((b) => b.getBoundingClientRect().width)) - first!)).toBeLessThan(0.5);
      expect(warnings).toEqual([]);
    });
  }
});

test("screens: no sideways scroll at 320, 390 and 1280, light and dark", async ({ page }) => {
  for (const width of [320, 390, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    for (const scheme of ["light", "dark"] as const) {
      await page.emulateMedia({ colorScheme: scheme });
      await gotoReady(page, "/roadmap");
      await expectNoSidewaysScroll(page);
      await master(page).click();
      await expectNoSidewaysScroll(page);
      await master(page).click();
    }
  }
});
