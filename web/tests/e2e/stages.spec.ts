// M23 (design spec 23): certification and badge phases on the Roadmap. Six unnumbered cards sit
// between and after the numbered phases, in date order, opened and closed like them
// ("fde-open-phases"). A certification phase shows its certification's steps in order (the same
// `c…` ids and ticks as Certifications), a badge phase its core badges, counted, and its optional
// ones, listed after them and never counted (the same `cr…` ids and ticks as Courses & badges).
// Retired ids (l7-5, l9-6, c3-2, c3-4, c7-2) are kept but never shown.
//
// Saves use ids no other test ticks, different on desktop and phone (they share one database and run
// at the same time): desktop c1-4 and c1-3 (AIF-C01), cr17 and cr19 (Claude Academy); phone c7-5 and
// c7-4 (SAA-C03), cr6 and cr33 (OpenAI). The failed-save test saves nothing (cr27, cr8). The
// completion line's test (M28) finishes whole phases, so it runs as the spare "pushfull" user, whose
// other test (push.spec.ts) reads only its devices on Settings.
import type { Locator, Page } from "@playwright/test";
import { ALL_PHASES, TIMELINE, expect, test } from "./fixtures";
import { COMPLETION_LINE, expectNoSidewaysScroll, failSaves, forProject, gotoReady, holdSaves } from "./helpers";

const KEY = "fde-open-phases";

const card = (page: Page, key: string) => page.locator(`section[data-phase="${key}"]`);
const label = (key: string) => TIMELINE.find((e) => e.key === key)!.label;
const head = (page: Page, key: string) => card(page, key).locator(".card-head button[aria-expanded]");
/** A card head's visible "x/y". */
const headCount = (page: Page, key: string) => card(page, key).locator(".card-head .type-num > [aria-hidden='true']");
/** The optional block's visible "x/y". */
const optionalCount = (page: Page, key: string) =>
  card(page, key)
    .getByRole("heading", { level: 3, name: /^Optional, not counted in / })
    .locator("xpath=..")
    .locator(".type-num > [aria-hidden='true']");
const headChip = (page: Page, key: string) =>
  card(page, key)
    .locator(".card-head")
    .getByText(/^(Complete|This phase|Behind|Upcoming|Passed)$/);
const box = (scope: Page | Locator, id: string) =>
  scope
    .locator(`#item-${id}`)
    .filter({ visible: true })
    .getByRole("checkbox", { name: /^Mark done: / });
const stored = (page: Page) => page.evaluate((k) => localStorage.getItem(k), KEY);

async function open(page: Page, key: string) {
  const h = head(page, key);
  if ((await h.getAttribute("aria-expanded")) === "false") await h.click();
  await expect(h).toHaveAttribute("aria-expanded", "true");
}

/** Sets a tick to `checked` if it isn't already, and waits for the save to answer. */
async function setTick(page: Page, b: Locator, checked: boolean) {
  if ((await b.isChecked()) === checked) return;
  const saved = page.waitForResponse((r) => r.request().method() === "POST" && !!r.request().headers()["next-action"]);
  await b.click();
  await expect(b).toBeChecked({ checked });
  expect((await saved).ok()).toBe(true);
}

/** "3/7" -> [3, 7]. */
const fraction = async (l: Locator) => (await l.innerText()).split("/").map(Number) as [number, number];

test.describe("certification and badge phases on the Roadmap", () => {
  test("18 heads in timeline order, with the stages' labels and counts; retired tasks never shown", async ({ page }) => {
    await gotoReady(page, "/roadmap");
    const keys = await page.locator("section[data-phase]").evaluateAll((els) => els.map((el) => el.getAttribute("data-phase")));
    expect(keys).toEqual(ALL_PHASES);
    expect(keys).toEqual([
      "phase-1",
      "phase-2",
      "phase-3",
      "phase-4",
      "phase-5",
      "phase-6",
      "exam-aif-c01",
      "badges-claude",
      "phase-7",
      "badges-openai",
      "phase-8",
      "exam-saa-c03",
      "badges-msft-google-mongodb",
      "phase-9",
      "exam-aip-c01",
      "phase-10",
      "phase-11",
      "phase-12",
    ]);
    // Every stage is an h2, so heading navigation lists all 18.
    await expect(page.locator("section[data-phase] h2")).toHaveCount(18);
    for (const [key, total] of [
      ["exam-aif-c01", 7],
      ["badges-claude", 7],
      ["badges-openai", 5],
      ["exam-saa-c03", 7],
      ["badges-msft-google-mongodb", 5],
      ["exam-aip-c01", 7],
      ["phase-7", 7],
      ["phase-9", 5],
      ["phase-10", 6],
      ["phase-11", 3],
      ["phase-12", 2],
    ] as const) {
      await expect(card(page, key).getByRole("heading", { level: 2 })).toHaveAccessibleName(label(key));
      await expect(headCount(page, key)).toHaveText(new RegExp(`^\\d+/${total}$`));
    }
    await expect(card(page, "exam-aif-c01").getByRole("heading", { level: 2 })).toHaveAccessibleName("Certification · AWS AI Practitioner (AIF-C01)");
    await expect(card(page, "badges-claude").getByRole("heading", { level: 2 })).toHaveAccessibleName("Badges · Claude Academy");
    // Retired: no l7-5 or l9-6 row on the Roadmap.
    for (const id of ["l7-5", "l9-6", "c3-2", "c3-4", "c7-2"]) await expect(page.locator(`#item-${id}`)).toHaveCount(0);
    await expectNoSidewaysScroll(page);
  });

  test("a certification phase opens with the keyboard and lists its seven steps in order, with its facts and note", async ({ page }) => {
    await gotoReady(page, "/roadmap");
    await page.evaluate((k) => localStorage.setItem(k, "[]"), KEY);
    await page.reload();
    await page.waitForLoadState("networkidle");
    const h = head(page, "exam-aif-c01");
    await expect(h).toHaveAttribute("aria-expanded", "false");
    await h.focus();
    await page.keyboard.press("Enter");
    await expect(h).toHaveAttribute("aria-expanded", "true");
    await expect.poll(() => stored(page)).toBe('["exam-aif-c01"]');
    const c = card(page, "exam-aif-c01");
    const rows = c.locator("li[id^='item-c']");
    expect(await rows.evaluateAll((els) => els.map((el) => el.id))).toEqual(["item-c1-1", "item-c1-4", "item-c1-2", "item-c1-5", "item-c1-6", "item-c1-7", "item-c1-3"]);
    for (let i = 0; i < 7; i++) await expect(rows.nth(i).locator(".item-text > .type-num").first()).toHaveText(`${i + 1}.`);
    await expect(
      c.getByText("65 questions · 90 min · pass mark 700 · $100", {
        exact: true,
      }),
    ).toBeVisible();
    await expect(c.getByText(/^Only Mock 1 is official: /)).toBeVisible();
    await expect(box(c, "c1-6")).toHaveAccessibleName("Mark done: Mock 2, from another practice source");
    // AIP-C01's step 1 carries l7-5's learning resources.
    await open(page, "exam-aip-c01");
    await expect(card(page, "exam-aip-c01").locator("#item-c3-6")).toBeVisible();
    await expectNoSidewaysScroll(page);
  });

  test("a step ticked on the Roadmap shows on Certifications and back; the exam step alone makes it Passed", async ({ page }) => {
    const t = forProject(test.info(), { key: "exam-aif-c01", step: "c1-4", exam: "c1-3" }, { key: "exam-saa-c03", step: "c7-5", exam: "c7-4" });
    await gotoReady(page, "/roadmap");
    await open(page, t.key);
    const c = card(page, t.key);
    // Whatever an earlier (retried) run left.
    await setTick(page, box(c, t.step), false);
    await setTick(page, box(c, t.exam), false);
    const [done, total] = await fraction(headCount(page, t.key));
    expect(total).toBe(7);

    await setTick(page, box(c, t.step), true);
    await expect(headCount(page, t.key)).toHaveText(`${done + 1}/7`);

    await gotoReady(page, "/certs");
    const onCerts = box(page, t.step);
    await expect(onCerts).toBeChecked();
    await setTick(page, onCerts, false);
    await gotoReady(page, "/roadmap");
    await expect(box(card(page, t.key), t.step)).not.toBeChecked();
    await expect(headCount(page, t.key)).toHaveText(`${done}/7`);

    // The exam step alone: Passed.
    await setTick(page, box(card(page, t.key), t.exam), true);
    await expect(headChip(page, t.key)).toHaveText("Passed");
    await gotoReady(page, "/certs");
    await expect(
      page
        .locator("section", { has: page.locator(`#item-${t.exam}`) })
        .getByText("Passed", { exact: true })
        .first(),
    ).toBeVisible();
    await setTick(page, box(page, t.exam), false);
  });

  test("a badge phase counts its core badges only; the optional block counts on its own; ticks show on Courses & badges", async ({ page }) => {
    const t = forProject(
      test.info(),
      {
        key: "badges-claude",
        core: "cr17",
        optional: "cr19",
        optionalTotal: 3,
      },
      // M27 added optional badges: cr14 to Claude Academy, cr9 to cr11 to OpenAI; M37 cr45 to cr47 to OpenAI.
      { key: "badges-openai", core: "cr6", optional: "cr33", optionalTotal: 7 },
    );
    await gotoReady(page, "/roadmap");
    await open(page, t.key);
    const c = card(page, t.key);
    await setTick(page, box(c, t.core), false);
    await setTick(page, box(c, t.optional), false);
    const [done, total] = await fraction(headCount(page, t.key));
    const [optionalDone] = await fraction(optionalCount(page, t.key));

    await setTick(page, box(c, t.core), true);
    await expect(headCount(page, t.key)).toHaveText(`${done + 1}/${total}`);
    await setTick(page, box(c, t.optional), true);
    // The head doesn't move; the optional block's count does.
    await expect(headCount(page, t.key)).toHaveText(`${done + 1}/${total}`);
    await expect(optionalCount(page, t.key)).toHaveText(`${optionalDone + 1}/${t.optionalTotal}`);
    await expect(c.locator(`#item-${t.optional}`).getByText("Optional", { exact: true })).toBeVisible();

    await gotoReady(page, "/courses");
    await expect(box(page, t.core)).toBeChecked();
    await expect(box(page, t.optional)).toBeChecked();
    await setTick(page, box(page, t.core), false);
    await setTick(page, box(page, t.optional), false);
    await gotoReady(page, "/roadmap");
    await expect(box(card(page, t.key), t.core)).not.toBeChecked();
    await expect(headCount(page, t.key)).toHaveText(`${done}/${total}`);
  });

  test.describe("when a save fails", () => {
    test.use({
      allowedConsoleErrors: [/Failed to load resource: net::ERR_FAILED/],
    });

    test("the box goes back, the head's count reverts and the row shows its failure line", async ({ page }) => {
      const t = forProject(test.info(), { key: "badges-claude", id: "cr27" }, { key: "badges-openai", id: "cr8" });
      await gotoReady(page, "/roadmap");
      await open(page, t.key);
      const b = box(card(page, t.key), t.id);
      await expect(b).not.toBeChecked();
      const before = await headCount(page, t.key).innerText();
      const restore = await failSaves(page, "/roadmap");
      await b.click();
      await expect(page.locator(`#item-${t.id}`).getByText("Couldn't save this tick.")).toBeVisible();
      await expect(b).not.toBeChecked();
      await expect(headCount(page, t.key)).toHaveText(before);
      await restore();
    });
  });

  test.describe("the completion line (M28)", () => {
    test.use({ as: "pushfull", allowedConsoleErrors: [/Failed to load resource: net::ERR_FAILED/] });

    const line = (page: Page, key: string) => card(page, key).locator(".card-head").getByText(COMPLETION_LINE);

    test("a finished badge phase shows it once saved; an untick hides it at once; a failed save brings it back", async ({ page }) => {
      const key = "badges-openai";
      const { counted, optional } = TIMELINE.find((e) => e.key === key)!;
      await gotoReady(page, "/roadmap");
      await open(page, key);
      const c = card(page, key);
      for (const id of counted.slice(1)) await setTick(page, box(c, id), true);
      await setTick(page, box(c, counted[0]), false);
      await expect(line(page, key)).toHaveCount(0);

      // The finishing tick: the chip moves at once, the date only with the saved answer.
      let release = await holdSaves(page, "/roadmap");
      await box(c, counted[0]).click();
      await expect(headChip(page, key)).toHaveText("Complete");
      await expect(line(page, key)).toHaveCount(0);
      await release("continue");
      await expect(line(page, key)).toHaveText(/^Completed /);
      await page.waitForLoadState("networkidle");
      const text = await line(page, key).innerText();

      // An optional badge doesn't touch it.
      await setTick(page, box(c, optional![0]), true);
      await expect(line(page, key)).toHaveText(text);
      await page.waitForLoadState("networkidle");

      // An untick hides it at once; the save fails, and the whole head is as it was.
      const before = await c.locator(".card-head").innerText();
      release = await holdSaves(page, "/roadmap");
      await box(c, counted[0]).click();
      await expect(line(page, key)).toHaveCount(0);
      await expect(headChip(page, key)).not.toHaveText("Complete");
      await release("fail");
      await expect(page.locator(`#item-${counted[0]}`).getByText("Couldn't save this tick.")).toBeVisible();
      await expect(box(c, counted[0])).toBeChecked();
      await expect(line(page, key)).toHaveText(text);
      expect(await c.locator(".card-head").innerText()).toBe(before);

      // Unticked and ticked again before the first save answers: complete again, but the old date
      // stays away until the new one is saved.
      release = await holdSaves(page, "/roadmap");
      await box(c, counted[0]).click();
      await expect(box(c, counted[0])).not.toBeChecked();
      await box(c, counted[0]).click();
      await expect(headChip(page, key)).toHaveText("Complete");
      await expect(line(page, key)).toHaveCount(0);
      await release("continue");
      await expect(line(page, key)).toHaveText(/^Completed /);
      await page.waitForLoadState("networkidle");
      await expect(box(c, counted[0])).toBeChecked();

      // An untick that saves: gone, and still gone after a reload.
      await setTick(page, box(c, counted[0]), false);
      await expect(line(page, key)).toHaveCount(0);
      await page.waitForLoadState("networkidle");
      await page.reload();
      await expect(headCount(page, key)).toHaveText(`${counted.length - 1}/${counted.length}`);
      await expect(line(page, key)).toHaveCount(0);
    });

    test("a certification phase says Exam ticked from the exam step alone, and fits at 320 px", async ({ page }) => {
      const key = "exam-aip-c01";
      const steps = TIMELINE.find((e) => e.key === key)!.counted;
      const exam = steps[steps.length - 1];
      await page.setViewportSize({ width: 320, height: 800 });
      await gotoReady(page, "/roadmap");
      await open(page, key);
      const c = card(page, key);
      await setTick(page, box(c, exam), false);
      await setTick(page, box(c, exam), true);
      await expect(headChip(page, key)).toHaveText("Passed");
      await expect(line(page, key)).toHaveText(/^Exam ticked /);
      await expect(head(page, key)).toHaveAccessibleDescription(new RegExp(` \\d{4}\\s?\\. Exam ticked .+ (on time|early|late) Passed 1 of ${steps.length} done$`));
      await expectNoSidewaysScroll(page);
      // A prep step ticked after the exam leaves it alone.
      const text = await line(page, key).innerText();
      await setTick(page, box(c, steps[1]), true);
      await expect(line(page, key)).toHaveText(text);
      await setTick(page, box(c, exam), false);
      await expect(line(page, key)).toHaveCount(0);
      await setTick(page, box(c, steps[1]), false);
    });
  });

  test('filters: a search opens only the cards with a match, without storing; "Not done" alone opens none; "Labs only" hides every stage', async ({ page }) => {
    await gotoReady(page, "/roadmap");
    await page.evaluate((k) => localStorage.setItem(k, "[]"), KEY);
    await page.reload();
    await page.waitForLoadState("networkidle");
    const search = page.getByRole("searchbox", { name: "Search this page" });
    await search.fill("AIF-C01");
    await expect(head(page, "exam-aif-c01")).toHaveAttribute("aria-expanded", "true");
    // Phase 9 shows too, by l9-4 alone (its description names AIF-C01); no other stage shows.
    await expect(card(page, "phase-9").locator("#item-l9-4")).toBeVisible();
    for (const key of ["badges-claude", "badges-openai", "exam-saa-c03", "badges-msft-google-mongodb", "exam-aip-c01", "phase-6"]) await expect(card(page, key)).toBeHidden();
    expect(await stored(page)).toBe("[]");
    await search.fill("");
    await expect(head(page, "exam-aif-c01")).toHaveAttribute("aria-expanded", "false");

    const show = page.getByRole("combobox", { name: "Show", exact: true });
    await show.selectOption({ label: "Not done" });
    for (const key of ALL_PHASES) await expect(head(page, key)).toHaveAttribute("aria-expanded", "false");
    await show.selectOption({ label: "All items" });

    await page.getByRole("combobox", { name: "Filter by task type" }).selectOption({ label: "Labs only" });
    for (const e of TIMELINE.filter((x) => x.kind !== "phase")) await expect(card(page, e.key)).toBeHidden();
    expect(await stored(page)).toBe("[]");
  });

  test("deep links: #item-r7-5-1 opens AIP-C01 and step 1's resource list; #item-l7-5 opens nothing and logs no error", async ({ page }) => {
    // Every full load starts with every card closed; the current one was already opened by itself on this device.
    await page.addInitScript(
      ({ k, all }) => {
        try {
          localStorage.setItem(k, "[]");
          localStorage.setItem(`${k}-auto`, JSON.stringify(all));
        } catch {
          // No storage on about:blank.
        }
      },
      { k: KEY, all: ALL_PHASES },
    );
    await gotoReady(page, "/roadmap#item-r7-5-1");
    await expect(head(page, "exam-aip-c01")).toHaveAttribute("aria-expanded", "true");
    await expect(page.locator("#item-r7-5-1")).toBeInViewport();
    await expect.poll(async () => JSON.parse((await page.evaluate(() => localStorage.getItem("fde-open-res"))) ?? "[]")).toContain("l7-5");

    // A full load (not a same-document hash change).
    await page.goto("about:blank");
    await gotoReady(page, "/roadmap#item-l7-5");
    for (const key of ALL_PHASES) await expect(head(page, key)).toHaveAttribute("aria-expanded", "false");
    expect(await stored(page)).toBe("[]");
  });

  test.describe("deep links to a step and a badge", () => {
    test.use({ seedOpenPhases: false });
    for (const c of [
      { id: "c1-4", key: "exam-aif-c01" },
      { id: "cr17", key: "badges-claude" },
    ]) {
      test(`deep link #item-${c.id}: on a full load and after a client navigation with /certs and /courses kept in the background, it opens ${c.key}`, async ({ page }) => {
        // Every card stored closed; the current one was already opened by itself on this device.
        await page.addInitScript(
          ({ k, all }) => {
            try {
              if (localStorage.getItem(k) === null) localStorage.setItem(k, "[]");
              localStorage.setItem(`${k}-auto`, JSON.stringify(all));
            } catch {
              // No storage on about:blank.
            }
          },
          { k: KEY, all: ALL_PHASES },
        );
        // A full load.
        await gotoReady(page, `/roadmap#item-${c.id}`);
        await expect(head(page, c.key)).toHaveAttribute("aria-expanded", "true");
        await expect(card(page, c.key).locator(`#item-${c.id}`)).toBeInViewport();
        await expect.poll(async () => JSON.parse((await stored(page)) ?? "[]")).toEqual([c.key]);

        // Closed again, then a client navigation: /certs and /courses stay mounted, hidden, each with
        // its own #item-c1-4 or #item-cr17.
        await head(page, c.key).click();
        await expect(head(page, c.key)).toHaveAttribute("aria-expanded", "false");
        await expect.poll(() => stored(page)).toBe("[]");
        await gotoReady(page, "/certs");
        const push = (href: string) =>
          page.evaluate(
            (h) =>
              (
                window as unknown as {
                  next: { router: { push(h: string): void } };
                }
              ).next.router.push(h),
            href,
          );
        await push("/courses");
        await expect(page.getByRole("heading", { level: 1, name: "Courses & badges" })).toBeVisible();
        await page.waitForLoadState("networkidle");
        await push(`/roadmap#item-${c.id}`);
        await expect(page.getByRole("heading", { level: 1, name: "Roadmap" })).toBeVisible();
        await expect(head(page, c.key)).toHaveAttribute("aria-expanded", "true");
        await expect(card(page, c.key).locator(`#item-${c.id}`)).toBeInViewport();
        await expect.poll(async () => JSON.parse((await stored(page)) ?? "[]")).toEqual([c.key]);
      });
    }
  });

  test("Expand all stores the 18 keys; Collapse all stores []; the resource and Labs keys don't change", async ({ page }) => {
    await gotoReady(page, "/roadmap");
    await page.evaluate(() => {
      localStorage.setItem("fde-open-res", '["l1-1"]');
      localStorage.setItem("fde-open-labs", '["l2-8"]');
    });
    await page.reload();
    await page.waitForLoadState("networkidle");
    const master = page.getByRole("button", {
      name: /^(Collapse|Expand) all phases$/,
    });
    if ((await master.innerText()).startsWith("Collapse")) await master.click();
    await expect.poll(() => stored(page)).toBe("[]");
    await master.click();
    await expect.poll(() => stored(page)).toBe(JSON.stringify(ALL_PHASES));
    expect(JSON.parse((await stored(page))!)).toHaveLength(18);
    await master.click();
    await expect.poll(() => stored(page)).toBe("[]");
    expect(await page.evaluate(() => [localStorage.getItem("fde-open-res"), localStorage.getItem("fde-open-labs")])).toEqual(['["l1-1"]', '["l2-8"]']);
  });

  test("screens at 320, 390 and 1280, light and dark: no sideways scroll; the longest head keeps (AIP-C01) whole", async ({ page }) => {
    for (const width of [320, 390, 1280]) {
      await page.setViewportSize({ width, height: 900 });
      for (const scheme of ["light", "dark"] as const) {
        await page.emulateMedia({ colorScheme: scheme });
        await gotoReady(page, "/roadmap");
        await expectNoSidewaysScroll(page);
        const title = card(page, "exam-aip-c01").getByRole("heading", {
          level: 2,
        });
        await expect(title).toHaveAccessibleName("Certification · AWS Generative AI Developer Professional (AIP-C01)");
        // The code is on one line: one box for "(AIP-C01)".
        const lines = await title.evaluate((h) => {
          const walker = document.createTreeWalker(h, NodeFilter.SHOW_TEXT);
          for (let n = walker.nextNode(); n; n = walker.nextNode()) {
            const i = n.textContent!.indexOf("(AIP-C01)");
            if (i < 0) continue;
            const range = document.createRange();
            range.setStart(n, i);
            range.setEnd(n, i + "(AIP-C01)".length);
            return new Set([...range.getClientRects()].map((r) => Math.round(r.top))).size;
          }
          return -1;
        });
        expect(lines).toBe(1);
      }
    }
  });
});

test.describe("Certifications", () => {
  test("retired steps are gone, the AWS cards count seven, and See it on the Roadmap opens the phase at step 1", async ({ page }) => {
    await gotoReady(page, "/certs");
    for (const id of ["c3-2", "c3-4", "c7-2"]) await expect(page.locator(`#item-${id}`)).toHaveCount(0);
    for (const code of ["AIF-C01", "SAA-C03", "AIP-C01"]) {
      const c = page.locator("section", {
        has: page.getByRole("heading", {
          level: 2,
          name: new RegExp(`\\(${code}\\)$`),
        }),
      });
      // The head's Count is the card's first.
      await expect(c.locator(".type-num > [aria-hidden='true']").first()).toHaveText(/^\d+\/7$/);
    }
    await page.evaluate((k) => localStorage.setItem(k, "[]"), KEY);
    const link = page.getByRole("link", {
      name: "See it on the Roadmap (8 Feb – 21 Feb 2027)",
    });
    await expect(link).toHaveAttribute("href", "/roadmap#item-c1-1");
    await link.click();
    await expect(page).toHaveURL("/roadmap#item-c1-1");
    await expect(head(page, "exam-aif-c01")).toHaveAttribute("aria-expanded", "true");
    await expect(page.locator("#item-c1-1").filter({ visible: true })).toBeInViewport();
  });
});

test.describe("Courses & badges", () => {
  test("the four new cards, cr33's price, cr25's badge-phase chip, and that phase's filter survives a reload", async ({ page }) => {
    await gotoReady(page, "/courses");
    for (const name of ["Microsoft Applied Skills", "Google Skills", "MongoDB University", "NVIDIA Deep Learning Institute"]) {
      await expect(page.getByRole("heading", { level: 2, name })).toBeVisible();
    }
    await expect(page.locator("#item-cr33")).toContainText("$90");
    await expect(page.locator("#item-cr33").getByText("Certificate", { exact: true })).toBeVisible();
    await expect(page.locator("#item-cr34").getByText("Credential", { exact: true })).toBeVisible();
    await expect(page.locator("#item-cr37")).toContainText("Uses Google Skills credits");
    await expect(page.locator("#item-cr25").getByText("Badges · 22–28 Feb", { exact: true })).toBeVisible();
    await expect(page.locator("#item-cr25").getByText("Before applying", { exact: true })).toBeVisible();
    await expect(page.locator("#item-cr12").getByText("Before applying", { exact: true })).toHaveCount(0);

    await page
      .getByRole("combobox", {
        name: "Filter by badge, top pick, path or phase",
      })
      .selectOption({ label: "Badges · Claude Academy" });
    await expect(page).toHaveURL("/courses?tag=stage-badges-claude");
    const shown = () => page.getByRole("checkbox", { name: /^Mark done: / }).filter({ visible: true });
    const claude = ["cr28", "cr17", "cr18", "cr20", "cr26", "cr27", "cr25", "cr12", "cr19", "cr14"];
    await expect(shown()).toHaveCount(claude.length);
    await page.reload();
    await page.waitForLoadState("networkidle");
    await expect(shown()).toHaveCount(claude.length);
    for (const id of claude) await expect(page.locator(`#item-${id}`)).toBeVisible();
    await expectNoSidewaysScroll(page);
  });

  test("Before applying reads 0 of 17 for a new user @fresh", async ({ page }) => {
    await gotoReady(page, "/courses");
    await expect(page.locator("header dl dt")).toHaveText(["Done", "Badges earned", "Before applying", "Stated length"]);
    await expect(page.locator("header dl > div", { hasText: "Before applying" }).locator("dd")).toHaveText("0 of 17");
  });
});
