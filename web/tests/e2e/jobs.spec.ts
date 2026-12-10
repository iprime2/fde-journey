// M8a (design spec 11.15; scope in docs/M8-DESIGN.md): job applications. A made-up job seeker
// ("jobs", one per screen size and attempt, starting with none and with Jobs switched off, as every
// new user) turns the section on, adds, edits, changes stages and deletes; a second tab changes an
// application under the edit form; another made-up user can't open it; the exports and the privacy
// page name it. Serial, because the tests build on the same person's list. Made-up companies only.
import type { Locator, Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import { formatDate, istDate } from "../../lib/dates";
import { e2eSpareUser } from "../../scripts/lib/e2e-data.mjs";
import { SESSION_COOKIE, screenOf, signedSessionCookie, userSessionToken } from "./auth";
import { AVATAR_ROUTE, TEST_AVATAR_PNG } from "./avatar";
import { expect, test } from "./fixtures";
import { SIGNED_OUT_TEXT, expectNoSidewaysScroll, failSaves, gotoReady, isPhone, pageHeading, replaceSessionCookie, shownLine } from "./helpers";

const DESCRIPTION = "The roles you're applying for: where each one stands and what to do next. Admins never see these.";
const EMPTY = "No applications yet. Add a role you're applying for, then keep its stage and next step up to date here.";
const HIDDEN = "You've hidden Jobs from your menu.";
const CONFLICT =
  "This application was changed in another tab or on another device after you opened it, so your edits weren't saved. Copy anything you need, then load the saved version.";
const NOT_FOUND = "This page doesn't exist.";

/** The person's today (they keep the default zone, India's), "YYYY-MM-DD". */
const today = () => istDate(Date.now());

const addButton = (page: Page) => page.getByRole("button", { name: "Add application", exact: true });
const addForm = (page: Page) => page.getByRole("region", { name: "New application" });
const openCard = (page: Page) => page.getByRole("region", { name: "Open", exact: true });
const closedFold = (page: Page) => page.getByRole("button", { name: /^Closed \(\d+\)$/ });
const rowLink = (scope: Page | Locator, company: string, role: string) => scope.getByRole("link", { name: `${company}, ${role}`, exact: true });
const row = (page: Page, company: string, role: string) => page.getByRole("listitem").filter({ has: rowLink(page, company, role) });
const rowStage = (page: Page, company: string, role: string) => page.getByRole("combobox", { name: `Stage, ${role} at ${company}`, exact: true });
const announced = (page: Page, text: string) => page.getByRole("status").filter({ hasText: text });
/** The desktop sidebar's Jobs link (the phone bar has no counts). */
const sidebarJobs = (page: Page) => page.getByRole("navigation", { name: "Sections" }).getByRole("link", { name: /^Jobs(, \d+ open)?$/ });
/** The Stage card on an application's page. */
const stageCard = (page: Page) => page.getByRole("region", { name: "Stage", exact: true });
const stageSaved = (page: Page) => stageCard(page).getByRole("status").filter({ hasText: /^Saved\.$/ });
const history = (page: Page) => page.getByRole("region", { name: "Stage history" }).getByRole("listitem");
const historyText = (...stages: string[]) => stages.map((stage) => `${stage}, ${formatDate(today())}`);
const textField = (scope: Page | Locator, name: string) => scope.getByRole("textbox", { name, exact: true });
const dateField = (page: Page, label: string) => page.getByLabel(label, { exact: true });

async function addApplication(page: Page, f: { company: string; role: string; url?: string; stage?: string }) {
  await addButton(page).click();
  const form = addForm(page);
  await textField(form, "Company").fill(f.company);
  await textField(form, "Role").fill(f.role);
  if (f.url) await textField(form, "Link to the posting (optional)").fill(f.url);
  if (f.stage) await form.getByRole("combobox", { name: "Stage" }).selectOption({ label: f.stage });
  await form.getByRole("button", { name: "Save application" }).click();
  await expect(page.getByRole("status").filter({ hasText: `Added ${f.role} at ${f.company}.` })).toBeVisible();
  await expect(addButton(page)).toBeFocused();
}

/** The id of an application, from its row's link. */
async function idOf(page: Page, company: string, role: string): Promise<string> {
  const href = await rowLink(page, company, role).getAttribute("href");
  return href!.replace("/jobs/", "");
}

test.describe("job applications", () => {
  test.use({ as: "jobs" });
  test.describe.configure({ mode: "serial" });

  test("off for a new user: the page works with the hidden banner, and Settings turns it on", async ({ page }) => {
    await gotoReady(page, "/jobs");
    await expect(page).toHaveTitle("Jobs · FDE Journey");
    await expect(pageHeading(page)).toHaveText("Jobs");
    await expect(page.getByText(DESCRIPTION)).toBeVisible();
    const banner = page.getByRole("status").filter({ hasText: HIDDEN });
    await expect(banner).toBeVisible();
    await expect(page.locator('nav[aria-label="Sections"] a[href="/jobs"]')).toHaveCount(0);
    await expect(page.locator('nav[aria-label="Sections"] [aria-current="page"]')).toHaveCount(0);
    // Nothing yet: the empty state under the button; no summary, toolbar or cards.
    await expect(page.getByText(EMPTY).filter({ visible: true })).toBeVisible();
    await expect(page.getByRole("searchbox", { name: "Search this page" })).toHaveCount(0);
    await expect(openCard(page)).toHaveCount(0);
    await expect(addButton(page)).toBeEnabled();

    await banner.getByRole("link", { name: "Turn it back on in Settings" }).click();
    await expect(page).toHaveURL("/settings");
    const jobs = page.getByRole("switch", { name: "Jobs" });
    await expect(jobs).not.toBeChecked();
    await expect(jobs).toHaveAccessibleDescription("Job applications: where each one stands and the next step.");
    // After Career; the learning log's and the weekly plan's rows come last (design spec 13.2 and 15.2).
    const rowNames = await page.locator("section", { has: page.getByRole("heading", { name: "Sections" }) }).locator("li .type-body-strong").allTextContents();
    expect(rowNames.slice(-4)).toEqual(["Career", "Jobs", "Learning log", "Weekly plan"]);
    await jobs.click();
    await expect(jobs).toBeChecked();
    await expect(page.locator('nav[aria-label="Sections"] a[href="/jobs"]')).not.toHaveCount(0);

    await gotoReady(page, "/jobs");
    await expect(page.getByText(HIDDEN)).toHaveCount(0);
    if (!isPhone(test.info())) {
      // Current, and no count at 0.
      await expect(sidebarJobs(page)).toHaveAccessibleName("Jobs");
      await expect(sidebarJobs(page)).toHaveAttribute("aria-current", "page");
    }
    await expectNoSidewaysScroll(page);
  });

  test("add an application: checks, the result line, the new row and the menu count", async ({ page }) => {
    await gotoReady(page, "/jobs");
    await addButton(page).click();
    const form = addForm(page);
    await expect(form.getByRole("heading", { name: "New application" })).toBeVisible();
    // Focus moves into the form, and the button goes: one "Add application" at a time.
    await expect(textField(form, "Company")).toBeFocused();
    await expect(addButton(page)).toHaveCount(0);
    await expect(form.getByRole("combobox", { name: "Stage" })).toHaveValue("interested");

    // Required only on save; focus on the first problem.
    await form.getByRole("button", { name: "Save application" }).click();
    await expect(form.getByRole("alert")).toHaveText("Fix the 2 problems above, then save again.");
    await expect(form.getByText("Add the company.")).toBeVisible();
    await expect(form.getByText("Add the role.")).toBeVisible();
    await expect(textField(form, "Company")).toBeFocused();
    await expect(textField(form, "Company")).toHaveAttribute("aria-invalid", "true");

    // A link that isn't https, on blur.
    await textField(form, "Link to the posting (optional)").fill("http://jobs.example.com/123");
    await textField(form, "Role").focus();
    await expect(form.getByText("Use a link that starts with https://")).toBeVisible();

    // Cancel empties the form and returns focus to the button.
    await form.getByRole("button", { name: "Cancel" }).click();
    await expect(addForm(page)).toHaveCount(0);
    await expect(addButton(page)).toBeFocused();

    await addButton(page).click();
    await textField(addForm(page), "Company").fill("Example Corp");
    await textField(addForm(page), "Role").fill("AI Engineer");
    await textField(addForm(page), "Link to the posting (optional)").fill("https://www.jobs.example.com/123?utm_source=newsletter");
    // Enter in a text field saves.
    await textField(addForm(page), "Role").press("Enter");
    await expect(page.getByRole("status").filter({ hasText: "Added AI Engineer at Example Corp. Removed tracking parts from the link: utm_source." })).toBeVisible();
    await expect(addButton(page)).toBeFocused();
    await expect(addForm(page)).toHaveCount(0);
    const details = page.getByRole("link", { name: "Add details: AI Engineer at Example Corp", exact: true });
    await expect(details).toHaveAttribute("href", /^\/jobs\/[0-9a-f-]{36}$/);

    // The row: who, no next step, the stage select and the posting link.
    const r = row(page, "Example Corp", "AI Engineer");
    await expect(r).toBeVisible();
    await expect(r.getByText("No next step yet")).toBeVisible();
    await expect(rowStage(page, "Example Corp", "AI Engineer")).toHaveValue("interested");
    const posting = r.getByRole("link", { name: "jobs.example.com, posting for AI Engineer at Example Corp (opens in a new tab)", exact: true });
    await expect(posting).toHaveAttribute("href", "https://www.jobs.example.com/123");
    await expect(posting).toHaveAttribute("target", "_blank");
    await expect(posting).toHaveAttribute("rel", "noopener noreferrer");

    // The summary and the toolbar now show.
    await expect(page.getByText("Nothing due this week.", { exact: true })).toBeVisible();
    const fact = (label: string) => page.locator("dl > div").filter({ has: page.locator("dt", { hasText: new RegExp(`^${label}$`) }) }).locator("dd").filter({ visible: true });
    await expect(fact("Interested")).toHaveText("1");
    await expect(fact("Offer")).toHaveText("0");
    await expect(page.getByRole("searchbox", { name: "Search this page" })).toBeVisible();
    await expect(openCard(page).getByRole("heading", { name: "Open" })).toBeVisible();

    await addApplication(page, { company: "Sample Labs", role: "Forward Deployed Engineer", stage: "Applied" });
    await expect(fact("Applied")).toHaveText("1");
    if (!isPhone(test.info())) await expect(sidebarJobs(page)).toHaveAccessibleName("Jobs, 2 open");
    await expectNoSidewaysScroll(page);
  });

  test("change the stage on a row: it saves, holds its place, and fills in the date applied", async ({ page }) => {
    await gotoReady(page, "/jobs");
    const stage = rowStage(page, "Example Corp", "AI Engineer");
    await stage.selectOption("applied");
    await expect(announced(page, "Stage saved: Applied, AI Engineer at Example Corp.")).toBeAttached();
    await expect(page.locator("dl > div").filter({ hasText: /^Applied/ }).locator("dd").filter({ visible: true })).toHaveText("2");

    // Closing it: the row stays in Open for this visit, and says where it goes.
    await stage.selectOption("rejected");
    await expect(announced(page, "Stage saved: Rejected, AI Engineer at Example Corp.")).toBeAttached();
    await expect(openCard(page).getByText("Moves to Closed the next time you open Jobs.")).toBeVisible();
    await expect(openCard(page).getByRole("link", { name: "Example Corp, AI Engineer" })).toBeVisible();
    if (!isPhone(test.info())) await expect(sidebarJobs(page)).toHaveAccessibleName("Jobs, 1 open");

    // Next visit: in the fold, closed on every visit.
    await gotoReady(page, "/jobs");
    await expect(closedFold(page)).toHaveAccessibleName("Closed (1)");
    await expect(closedFold(page)).toHaveAttribute("aria-expanded", "false");
    await expect(rowLink(page, "Example Corp", "AI Engineer")).toBeHidden();
    await closedFold(page).click();
    await expect(closedFold(page)).toHaveAttribute("aria-expanded", "true");
    await expect(rowStage(page, "Example Corp", "AI Engineer")).toHaveValue("rejected");
    // Closed rows have no next-step part.
    await expect(row(page, "Example Corp", "AI Engineer").getByText("No next step yet")).toHaveCount(0);

    // Its page: Applied on was filled in with today, and the history has every move.
    await rowLink(page, "Example Corp", "AI Engineer").click();
    await expect(pageHeading(page)).toHaveText("AI Engineer at Example Corp");
    await expect(dateField(page, "Applied on (optional)")).toHaveValue(today());
    await expect(history(page)).toHaveText(historyText("Interested", "Applied", "Rejected"));
  });

  test("the application's page: next step, due date, stage, then the list's due wording, search and filter", async ({ page }) => {
    await gotoReady(page, "/jobs");
    await rowLink(page, "Sample Labs", "Forward Deployed Engineer").click();
    await expect(page).toHaveURL(/\/jobs\/[0-9a-f-]{36}$/);
    // The title never names the company or role.
    await expect(page).toHaveTitle("Job application · FDE Journey");
    await expect(pageHeading(page)).toHaveText("Forward Deployed Engineer at Sample Labs");
    await expect(pageHeading(page)).toBeFocused();
    await expect(page.getByRole("main").getByRole("link", { name: "Jobs", exact: true })).toHaveAttribute("href", "/jobs");
    for (const name of ["Stage", "Next step", "Details", "Stage history", "Delete application"]) {
      await expect(page.getByRole("heading", { level: 2, name, exact: true })).toBeVisible();
    }
    // Applied when added: the date applied is already today.
    await expect(dateField(page, "Applied on (optional)")).toHaveValue(today());

    // A due date needs a next step (on save), focus on the date.
    const due = dateField(page, "Next step due (optional)");
    await due.fill(today());
    const save = page.getByRole("button", { name: "Save changes" });
    await save.click();
    await expect(page.getByText("Add the next step, or clear its due date.")).toBeVisible();
    await expect(page.getByRole("alert").filter({ hasText: "Fix the 1 problem above, then save again." })).toBeVisible();
    await expect(due).toBeFocused();

    await textField(page, "Next step (optional)").fill("Send take-home");
    await expect(page.getByText("Add the next step, or clear its due date.")).toHaveCount(0);
    await textField(page, "Contact (optional)").fill("Pat Example");
    await page.getByRole("textbox", { name: "Notes (optional)" }).fill("Asked about evals.");
    await expect(page.getByText("18 of 4,000 characters")).toBeVisible();
    await page.getByRole("combobox", { name: "Where you found it (optional)" }).selectOption({ label: "Referral" });
    await save.click();
    await expect(page.getByRole("status").filter({ hasText: /^Saved\.$/ })).toBeVisible();
    await expect(save).toBeFocused();

    // The stage card saves at once; Interviewing keeps the date applied as it was.
    const stage = page.getByRole("combobox", { name: "Stage", exact: true });
    await expect(stage).toHaveAccessibleDescription("Saves as soon as you choose. The first move to Applied or later fills in the date you applied.");
    await stage.selectOption("interviewing");
    await expect(stageSaved(page)).toBeAttached();
    // Added at Applied, then Interviewing.
    await expect(history(page)).toHaveText(historyText("Applied", "Interviewing"));
    // Its own stage change doesn't make the form stale: a second save works.
    await textField(page, "Next step (optional)").fill("Send take-home today");
    await save.click();
    await expect(page.getByRole("status").filter({ hasText: /^Saved\.$/ }).last()).toBeVisible();
    await expect(page.getByText(CONFLICT)).toHaveCount(0);

    // Back on the list: the next step, "Due today", and the summary counts it.
    await page.getByRole("main").getByRole("link", { name: "Jobs", exact: true }).click();
    await expect(pageHeading(page)).toHaveText("Jobs");
    const r = row(page, "Sample Labs", "Forward Deployed Engineer");
    await expect(r.getByText("Send take-home today")).toBeVisible();
    await expect(r.getByText("Due today", { exact: true })).toBeVisible();
    await expect(page.getByText("1 next step due this week", { exact: true })).toBeVisible();

    // Search: company, role and next step; the address keeps it.
    const search = page.getByRole("searchbox", { name: "Search this page" });
    await search.fill("take-home");
    await expect(announced(page, "1 application shown")).toBeAttached();
    await expect(page).toHaveURL(/\?q=take-home$/);
    await expect(rowLink(page, "Sample Labs", "Forward Deployed Engineer")).toBeVisible();
    await search.fill("");
    // A closed stage: the Open card goes and the fold opens on its match.
    await page.getByRole("combobox", { name: "Stage", exact: true }).selectOption("rejected");
    await expect(page).toHaveURL(/\?stage=rejected$/);
    await expect(openCard(page)).toBeHidden();
    await expect(closedFold(page)).toHaveAttribute("aria-expanded", "true");
    await expect(rowLink(page, "Example Corp", "AI Engineer")).toBeVisible();
    // Nothing matches: the empty state clears both, and focus goes to the search.
    await search.fill("no such company");
    await expect(page.getByText("Nothing matches this search or filter.").filter({ visible: true })).toBeVisible();
    await page.getByRole("button", { name: "Clear search and filter" }).click();
    await expect(search).toBeFocused();
    await expect(page).toHaveURL(/\/jobs$/);
    await expect(rowLink(page, "Sample Labs", "Forward Deployed Engineer")).toBeVisible();
  });

  test("changed in another tab: Save changes is refused, the typing stays, and the saved version loads", async ({ page, context }) => {
    await gotoReady(page, "/jobs");
    const id = await idOf(page, "Sample Labs", "Forward Deployed Engineer");
    await gotoReady(page, `/jobs/${id}`);
    const other = await context.newPage();
    await gotoReady(other, `/jobs/${id}`);
    await textField(other, "Next step (optional)").fill("Prep system design round");
    await other.getByRole("button", { name: "Save changes" }).click();
    await expect(other.getByRole("status").filter({ hasText: /^Saved\.$/ })).toBeVisible();
    await other.close();

    await textField(page, "Contact (optional)").fill("Pat B. Example");
    const save = page.getByRole("button", { name: "Save changes" });
    await save.click();
    await expect(page.getByRole("alert").filter({ hasText: CONFLICT })).toBeVisible();
    await expect(textField(page, "Contact (optional)")).toHaveValue("Pat B. Example");
    await expect(save).toBeFocused();
    const load = page.getByRole("button", { name: "Load the saved version" });
    await expect(load).toHaveAccessibleDescription(CONFLICT);
    // Saving again gets the same answer.
    await save.click();
    await expect(page.getByRole("alert").filter({ hasText: CONFLICT })).toBeVisible();

    await load.click();
    await expect(page.getByRole("status").filter({ hasText: "Loaded the saved version. Your edits were discarded." })).toBeVisible();
    await expect(textField(page, "Next step (optional)")).toHaveValue("Prep system design round");
    await expect(textField(page, "Contact (optional)")).toHaveValue("Pat Example");
    await expect(pageHeading(page)).toBeFocused();
    await expect(page.getByText(CONFLICT)).toHaveCount(0);
    // Now current: saving works.
    await textField(page, "Contact (optional)").fill("Pat C. Example");
    await save.click();
    await expect(page.getByRole("status").filter({ hasText: /^Saved\.$/ })).toBeVisible();
  });

  test("offline and signed out mid-visit: the stage reads but can't change", async ({ page, context, baseURL }) => {
    await gotoReady(page, "/jobs");
    const stage = rowStage(page, "Sample Labs", "Forward Deployed Engineer");
    await expect(stage).toBeEnabled();
    await context.setOffline(true);
    await expect(page.getByText("You're offline.", { exact: false }).filter({ visible: true })).toBeVisible();
    await expect(stage).toBeDisabled();
    await expect(stage).toHaveValue("interviewing");
    // The add form still opens and its fields work, but it can't save.
    await addButton(page).click();
    await textField(addForm(page), "Company").fill("Demo Systems");
    await expect(addForm(page).getByRole("button", { name: "Save application" })).toBeDisabled();
    await addForm(page).getByRole("button", { name: "Cancel" }).click();
    await context.setOffline(false);
    await expect(stage).toBeEnabled();

    await replaceSessionCookie(page, baseURL);
    await stage.selectOption("offer");
    await expect(page.getByRole("alert").filter({ hasText: SIGNED_OUT_TEXT })).toBeVisible();
    // Back to the saved stage, and every write control is off.
    await expect(stage).toHaveValue("interviewing");
    await expect(stage).toBeDisabled();
  });

  test("Download my data and the privacy page include job applications", async ({ page }, testInfo) => {
    await gotoReady(page, "/settings");
    await expect(page.getByText(/the devices you get notifications on, your suggestions, your job applications, your learning log and your weekly plan\. It comes as a JSON file/)).toBeVisible();
    const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Download my data" }).click()]);
    const data = JSON.parse(readFileSync(await download.path(), "utf8")) as {
      profile: { githubLogin: string };
      jobs: { company: string; role: string; status: string; contact: string; history: { from: string | null; to: string }[]; id?: string }[];
    };
    expect(data.profile.githubLogin).toBe(e2eSpareUser("jobs", screenOf(testInfo.project.name), testInfo.retry).login);
    const sample = data.jobs.find((j) => j.company === "Sample Labs")!;
    expect(sample).toMatchObject({ role: "Forward Deployed Engineer", status: "interviewing", contact: "Pat C. Example" });
    expect(sample.history.map((h) => h.to)).toEqual(["applied", "interviewing"]);
    expect(sample).not.toHaveProperty("id");
    expect(data.jobs.find((j) => j.company === "Example Corp")?.status).toBe("rejected");

    await gotoReady(page, "/privacy");
    await expect(page.getByText(/^Job applications, if you use Jobs: the company, role, posting link, where you found it, stage/)).toBeVisible();
    await expect(page.getByText(/it's deleted with the application\.$/)).toBeVisible();
    await expect(page.getByText(/and they don't read your notes, links, Weekly notes, job applications, learning log or weekly plan\.$/)).toBeVisible();
    await expect(page.getByText(/time zone, job applications \(without their contact line\) and, while they're on, your learning log and weekly plan, until you revoke the key in Settings\./)).toBeVisible();
    // Search text kept in the address (?q=) reaches the host's request logs on a reload.
    await expect(page.getByText(/These logs record page addresses, which can include what you typed in a search box\./)).toBeVisible();
  });

  test("stage saves under pressure: arrow keys, a change while one is saving, and Save at once", async ({ page }) => {
    await gotoReady(page, "/jobs");
    await addApplication(page, { company: "Demo Systems", role: "Solutions Engineer" });
    const id = await idOf(page, "Demo Systems", "Solutions Engineer");
    await gotoReady(page, `/jobs/${id}`);
    const stage = stageCard(page).getByRole("combobox", { name: "Stage", exact: true });
    const save = page.getByRole("button", { name: "Save changes" });
    await expect(history(page)).toHaveText(historyText("Interested"));

    // Stepping with the arrow keys saves only where it stops: one row in the history.
    await stage.focus();
    for (let i = 0; i < 3; i++) await page.keyboard.press("ArrowDown");
    await expect(stage).toHaveValue("interviewing");
    // The first move past Interested fills in the date applied.
    await expect(stageCard(page).getByRole("status")).toHaveText(`Saved. The date you applied is set to ${formatDate(today())}.`);
    await expect(history(page)).toHaveText(historyText("Interested", "Interviewing"));

    // A change made while a save runs goes when it returns, and the form stays current.
    let release!: () => void;
    const held = new Promise<void>((resolve) => (release = resolve));
    const sent: string[] = [];
    await page.route(`**/jobs/${id}`, async (route) => {
      const request = route.request();
      if (request.method() === "POST" && request.headers()["next-action"]) {
        sent.push(request.postData() ?? "");
        if (sent.length === 1) await held;
      }
      await route.fallback();
    });
    await stage.selectOption("screening");
    await expect.poll(() => sent.length).toBe(1);
    await stage.selectOption("offer");
    // Past the 500 ms wait: still one save, the first is held.
    await page.waitForTimeout(800);
    expect(sent).toHaveLength(1);
    release();
    await expect(history(page)).toHaveText(historyText("Interested", "Interviewing", "Screening", "Offer"));
    await page.unroute(`**/jobs/${id}`);
    const formStatus = page.locator("form").getByRole("status");
    await textField(page, "Next step (optional)").fill("Read the offer letter");
    await save.click();
    await expect(formStatus).toHaveText("Saved.");
    await expect(page.getByText(CONFLICT)).toHaveCount(0);

    // A stage chosen just before "Save changes": the stage save goes first, then the form; no conflict.
    await expect(formStatus).toBeEmpty(); // the last "Saved." has cleared
    await textField(page, "Next step (optional)").fill("Reply to the offer");
    await stage.selectOption("interviewing");
    await save.click();
    await expect(formStatus).toHaveText("Saved.");
    await expect(page.getByText(CONFLICT)).toHaveCount(0);
    await expect(history(page)).toHaveText(historyText("Interested", "Interviewing", "Screening", "Offer", "Interviewing"));
    await gotoReady(page, `/jobs/${id}`);
    await expect(stage).toHaveValue("interviewing");
    await expect(textField(page, "Next step (optional)")).toHaveValue("Reply to the offer");
  });

  test.describe("when a stage save fails", () => {
    test.use({ allowedConsoleErrors: [/Failed to load resource: net::ERR_FAILED/] });

    test("the select goes back to the saved stage, and Try again saves it", async ({ page }) => {
      await gotoReady(page, "/jobs");
      const id = await idOf(page, "Demo Systems", "Solutions Engineer");
      await gotoReady(page, `/jobs/${id}`);
      const stage = stageCard(page).getByRole("combobox", { name: "Stage", exact: true });
      const restore = await failSaves(page, `/jobs/${id}`);
      await stage.selectOption("offer");
      await expect(shownLine(stageCard(page), "Couldn't save the stage. It's still Interviewing.")).toBeVisible();
      await expect(stage).toHaveValue("interviewing");
      await restore();
      await stageCard(page).getByRole("button", { name: "Try again" }).click();
      await expect(stage).toHaveValue("offer");
      await expect(stageSaved(page)).toBeAttached();
      await expect(shownLine(stageCard(page), "Couldn't save the stage. It's still Interviewing.")).toHaveCount(0);
      await expect(history(page)).toHaveText(historyText("Interested", "Interviewing", "Screening", "Offer", "Interviewing", "Offer"));
    });
  });

  test("a row whose application was deleted in another tab says so", async ({ page, context }) => {
    await gotoReady(page, "/jobs");
    const id = await idOf(page, "Demo Systems", "Solutions Engineer");
    const other = await context.newPage();
    await gotoReady(other, `/jobs/${id}`);
    await other.getByRole("button", { name: "Delete application" }).click();
    await other.getByRole("dialog").getByRole("button", { name: "Delete", exact: true }).click();
    await expect(other).toHaveURL("/jobs");
    await other.close();

    const stage = rowStage(page, "Demo Systems", "Solutions Engineer");
    await stage.selectOption("applied");
    await expect(row(page, "Demo Systems", "Solutions Engineer").getByText("This application was deleted in another tab or on another device.")).toBeVisible();
    await expect(stage).toBeDisabled();
    await expect(stage).toHaveValue("offer");
  });

  test("another person can't open someone's application", async ({ page, browser, baseURL }, testInfo) => {
    await gotoReady(page, "/jobs");
    const id = await idOf(page, "Sample Labs", "Forward Deployed Engineer");
    const riley = await browser.newContext();
    await riley.route(AVATAR_ROUTE, (route) => route.fulfill({ status: 200, contentType: "image/png", body: TEST_AVATAR_PNG }));
    const token = userSessionToken("active", testInfo.project.name, testInfo.retry);
    await riley.addCookies([{ name: SESSION_COOKIE, value: signedSessionCookie(token), url: baseURL ?? "", httpOnly: true, sameSite: "Lax" }]);
    const other = await riley.newPage();
    await other.goto(`/jobs/${id}`);
    await expect(other.getByRole("heading", { level: 1, name: NOT_FOUND })).toBeVisible();
    expect(await other.content()).not.toContain("Sample Labs");
    // And it's not on their list either.
    await other.goto("/jobs");
    await expect(other.getByRole("heading", { level: 1, name: "Jobs" })).toBeVisible();
    await expect(other.getByText("Sample Labs")).toHaveCount(0);
    // A malformed id is just as missing.
    await gotoReady(page, "/jobs/not-a-real-id");
    await expect(page.getByRole("heading", { level: 1, name: NOT_FOUND })).toBeVisible();
    await riley.close();
  });

  test("delete asks first, then goes to the list with the result", async ({ page }) => {
    await gotoReady(page, "/jobs");
    const id = await idOf(page, "Sample Labs", "Forward Deployed Engineer");
    await rowLink(page, "Sample Labs", "Forward Deployed Engineer").click();
    await expect(pageHeading(page)).toHaveText("Forward Deployed Engineer at Sample Labs");
    const remove = page.getByRole("button", { name: "Delete application" });
    await expect(page.getByText("Deletes this application, its notes and its stage history for good. It can't be undone.")).toBeVisible();

    await remove.click();
    const dialog = page.getByRole("dialog", { name: "Delete Forward Deployed Engineer at Sample Labs?" });
    await expect(dialog).toBeVisible();
    await expect(dialog).toHaveAccessibleDescription("This deletes the application, its notes and its stage history for good. It can't be undone.");
    await expect(dialog.getByRole("button", { name: "Cancel" })).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(remove).toBeFocused();

    // The deleted application never shows as "not found" on the way to the list.
    await page.evaluate((text) => {
      const w = window as unknown as { sawNotFound: boolean };
      w.sawNotFound = false;
      new MutationObserver(() => {
        if ([...document.querySelectorAll("h1")].some((h) => h.textContent?.includes(text) && h.getClientRects().length > 0)) w.sawNotFound = true;
      }).observe(document.body, { childList: true, subtree: true, characterData: true });
    }, NOT_FOUND);
    await remove.click();
    await dialog.getByRole("button", { name: "Delete", exact: true }).click();
    await expect(page).toHaveURL("/jobs");
    await expect(page.getByRole("status").filter({ hasText: "Deleted Forward Deployed Engineer at Sample Labs." })).toBeVisible();
    await expect(pageHeading(page)).toHaveText("Jobs");
    await expect(pageHeading(page)).toBeFocused();
    await expect(rowLink(page, "Sample Labs", "Forward Deployed Engineer")).toHaveCount(0);
    expect(await page.evaluate(() => (window as unknown as { sawNotFound: boolean }).sawNotFound)).toBe(false);
    // Gone for good.
    await gotoReady(page, `/jobs/${id}`);
    await expect(page.getByRole("heading", { level: 1, name: NOT_FOUND })).toBeVisible();
  });

  test("fits 320 px wide, with no sideways scrolling", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 700 });
    await gotoReady(page, "/jobs");
    await addApplication(page, {
      company: "Example Corporation With A Very Long Name Indeed",
      role: "Forward Deployed Engineer, Applied AI and Customer Solutions",
      url: "https://careers.an-unusually-long-host-name.example.com/roles/123",
    });
    await expectNoSidewaysScroll(page);
    await closedFold(page).click();
    await expectNoSidewaysScroll(page);
    await rowLink(page, "Example Corporation With A Very Long Name Indeed", "Forward Deployed Engineer, Applied AI and Customer Solutions").click();
    await expect(pageHeading(page)).toBeVisible();
    await expectNoSidewaysScroll(page);
  });
});

test.describe("job applications for someone not let in", () => {
  test.use({ as: "waitlisted" });

  test("a waitlisted person is sent to the waitlist, never to Jobs", async ({ page }) => {
    await page.goto("/jobs");
    await expect(page).toHaveURL("/waitlist");
  });
});
