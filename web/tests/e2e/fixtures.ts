import { expect, test as base } from "@playwright/test";
import { type E2eSession, type PerProjectUser, SESSION_COOKIE, type SharedUser, PER_PROJECT_USERS, signedSessionCookie, spareSessionToken, spareUserFor, userSessionToken } from "./auth";
import { AVATAR_ROUTE, TEST_AVATAR_PNG } from "./avatar";
import { COURSES, COURSE_GROUPS } from "../../content/courses";
import { STAGES } from "../../content/stages";
import { trackerContent } from "../../content/tracker-data";
import { CARD_PAGES, OPEN_PATH_KEY, OPEN_PHASES_KEY, PATH_MEMBER } from "../../lib/open-state";
import { roadmapTimeline } from "../../lib/timeline";

/** The Roadmap's whole timeline (M23): the ten required numbered phases, the six stages and the optional Phases 11 and 12 (M30, M39), in date order. */
export const TIMELINE = roadmapTimeline(trackerContent, STAGES, COURSES);

/** Every Roadmap card's key, in timeline order (M22; with the certification and badge phases from M23). */
export const ALL_PHASES = TIMELINE.map((e) => e.key);

/** Every card's key on the four pages whose cards open and close since M34 (design spec 29.10). */
export const ALL_CARDS = {
  certs: trackerContent.certs.map((_, i) => `cert-${i}`),
  courses: COURSE_GROUPS.map((g) => g.key),
  projects: trackerContent.projects.map((_, i) => `proj-${i}`),
  reading: ["papers", "books"],
} as const;

/** What `seedOpenCards` stores: every card open on those pages. */
const OPEN_CARDS_SEED = Object.entries(ALL_CARDS).map(([page, keys]) => ({ key: CARD_PAGES[page as keyof typeof ALL_CARDS].storageKey, value: JSON.stringify(keys) }));

/**
 * Every e2e test runs signed in as the (made-up) owner unless it opts out with
 * `test.use({ signedIn: false })`. They share one session; a test that ends its session (signs
 * out) uses a spare one of its own: `test.use({ session: "sign-out" })` (see tests/e2e/auth.ts).
 *
 * Every e2e test fails if the page throws or logs a console error, so hydration
 * mismatches and runtime errors cannot pass silently.
 *
 * No test reaches GitHub's avatar host: every request to it gets a made-up solid-colour PNG
 * (tests/e2e/avatar.ts). A test can override that with its own `page.route(AVATAR_ROUTE, …)`.
 *
 * One exception: a 404 for the page document itself (a test that visits a missing
 * address on purpose). A 404 for any asset (script, style, image, font) still fails.
 *
 * Roadmap phases (M22): on a first visit only the current phase is open. So that tests which tick
 * rows in any phase keep testing what they test, every test starts with all 18 cards stored as
 * open (`fde-open-phases`, set whenever nothing is stored, so a test's own changes survive its
 * reloads). The M22 specs opt out with `test.use({ seedOpenPhases: false })`.
 *
 * Certifications, Courses & badges, Projects and Reading (M34) the same way, with one card open on a
 * first visit: `seedOpenCards`, on by default. The Claude FDE path card starts closed; the specs that
 * read inside it ask for `seedOpenPath: true`. Scaler is never seeded: its specs always met its
 * first-visit state.
 */
export const test = base.extend<{
  signedIn: boolean;
  session: E2eSession;
  /** Who is signed in: the owner (default) or one of M4b's made-up users (tests/e2e/auth.ts). */
  as: "owner" | SharedUser | PerProjectUser;
  allowedConsoleErrors: RegExp[];
  seedOpenPhases: boolean;
  seedOpenCards: boolean;
  seedOpenPath: boolean;
  openCardsSeed: void;
  ownerSession: void;
  avatarRoute: void;
  failOnPageErrors: void;
}>({
  signedIn: [true, { option: true }],
  session: ["shared", { option: true }],
  as: ["owner", { option: true }],
  /**
   * Console errors a test causes on purpose, for example the browser's "Failed to load resource"
   * when the test cuts a save request. Opt in per test with `test.use({ allowedConsoleErrors: [...] })`.
   */
  allowedConsoleErrors: [[], { option: true }],
  seedOpenPhases: [true, { option: true }],
  seedOpenCards: [true, { option: true }],
  seedOpenPath: [false, { option: true }],
  openCardsSeed: [
    async ({ context, seedOpenPhases, seedOpenCards, seedOpenPath }, use) => {
      const seeds = [
        ...(seedOpenPhases ? [{ key: OPEN_PHASES_KEY, value: JSON.stringify(ALL_PHASES) }] : []),
        ...(seedOpenCards ? OPEN_CARDS_SEED : []),
        ...(seedOpenPath ? [{ key: OPEN_PATH_KEY, value: JSON.stringify([PATH_MEMBER]) }] : []),
      ];
      if (seeds.length > 0) {
        await context.addInitScript((items) => {
          try {
            for (const { key, value } of items) if (window.localStorage.getItem(key) === null) window.localStorage.setItem(key, value);
          } catch {
            // No storage on this document (about:blank): nothing to seed.
          }
        }, seeds);
      }
      await use();
    },
    { auto: true },
  ],
  ownerSession: [
    async ({ context, signedIn, session, as, baseURL }, use, testInfo) => {
      if (signedIn) {
        const token =
          as !== "owner"
            ? userSessionToken(
                (PER_PROJECT_USERS as readonly string[]).includes(as) ? spareUserFor(as as PerProjectUser, testInfo.project.name, testInfo.retry) : (as as SharedUser),
                testInfo.project.name,
                testInfo.retry,
              )
            : session === "shared"
              ? undefined
              : spareSessionToken(session, testInfo.project.name, testInfo.retry);
        await context.addCookies([
          { name: SESSION_COOKIE, value: signedSessionCookie(token), url: baseURL ?? "", httpOnly: true, sameSite: "Lax" },
        ]);
      }
      await use();
    },
    { auto: true },
  ],
  avatarRoute: [
    async ({ context }, use) => {
      await context.route(AVATAR_ROUTE, (route) =>
        route.fulfill({ status: 200, contentType: "image/png", body: TEST_AVATAR_PNG }),
      );
      await use();
    },
    { auto: true },
  ],
  failOnPageErrors: [
    async ({ page, allowedConsoleErrors }, use) => {
      const errors: string[] = [];
      const missingDocuments = new Set<string>();
      page.on("response", (r) => {
        if (r.status() === 404 && r.request().resourceType() === "document") missingDocuments.add(r.url());
      });
      page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
      page.on("console", (m) => {
        if (m.type() !== "error") return;
        const expected404 = m.text().includes("status of 404") && missingDocuments.has(m.location().url);
        const allowed = allowedConsoleErrors.some((pattern) => pattern.test(m.text()));
        if (!expected404 && !allowed) errors.push(`console.error: ${m.text()} (${m.location().url})`);
      });
      await use();
      expect(errors, "page errors or console errors during the test").toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };
