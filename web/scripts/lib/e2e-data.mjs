// Made-up data for the end-to-end seed (scripts/e2e-seed.mjs), shared with the tests that check it
// (tests/e2e/isolation.spec.ts). Nothing here is real.

/** A second user, never the owner. Can't sign in while sign-in is owner-only (M4a). */
export const E2E_OTHER_USER = "e2e-other";
export const E2E_OTHER_GITHUB_ID = "900000000002";
/** Text that must never appear on the owner's pages. */
export const E2E_OTHER_NOTE = "Other user's made-up note, never shown to the owner.";
export const E2E_OTHER_LINK = "https://example.com/other-user";
/**
 * One done item per section, so every section's done count would show a leak. The course, cr4,
 * gives a badge, so a leak would also show in "Badges earned". No e2e test ticks cr4 for the owner.
 */
export const E2E_OTHER_DONE = ["l1-1", "r1-1-1", "pp1", "bk1", "s1-1", "c1-1", "p1-1", "k1", "cr4"];

/**
 * Runs of one test (the first plus retries) that each get their own spare session or spare user.
 * CI retries once; locally there are none. tests/e2e/auth.ts uses the same number.
 */
export const E2E_ATTEMPTS = 3;
export const E2E_SCREENS = ["desktop", "phone"];

/**
 * Spare users that tests change for good (Settings, deleting the account, leaving the waitlist,
 * being let in): one per screen size (the desktop and phone runs of a test happen at the same time)
 * AND per attempt, so a retry never finds its user already changed or deleted. Attempt 0 keeps the
 * base name; a retry's user gets a middle initial, "Sky B. Settings" with login "sky-b-settings", so
 * no name or username contains another (tests find people by name, and searches match parts of
 * names).
 */
const SPARE_USER_BASES = {
  settings: { status: "active", desktop: ["Sky Settings", "sky-settings"], phone: ["Sol Settings", "sol-settings"] },
  deleter: { status: "active", desktop: ["Dee Deleting", "dee-deleting"], phone: ["Dov Deleting", "dov-deleting"] },
  leaver: { status: "waitlisted", desktop: ["Lee Leaving", "lee-leaving"], phone: ["Lou Leaving", "lou-leaving"] },
  // Waitlisted, then let in by the owner during the test (tests/e2e/landing.spec.ts).
  joiner: { status: "waitlisted", desktop: ["Jun Joining", "jun-joining"], phone: ["Jem Joining", "jem-joining"] },
  // M5a: a few weeks of made-up history for the Insights tests (E2E_INSIGHTS_HISTORY). Sessions only
  // in the "desktop" and "phone" projects (tests/e2e/auth.ts), which keeps the seed under its limit.
  insights: { status: "active", desktop: ["Ivy Insights", "ivy-insights"], phone: ["Ike Insights", "ike-insights"] },
  // M5b: the same made-up history as "insights", for the weekly goal tests (tests/e2e/weekly-goal.spec.ts).
  // Sessions only in the "desktop" and "phone" projects, like "insights".
  goal: { status: "active", desktop: ["Gia Goal", "gia-goal"], phone: ["Gus Goal", "gus-goal"] },
  // M6b: notifications on this device (tests/e2e/push.spec.ts). "push" starts with no devices;
  // "pushfull" starts with E2E_PUSH_DEVICE_LABELS.length devices, the most allowed (10).
  push: { status: "active", desktop: ["Pia Pushing", "pia-pushing"], phone: ["Pax Pushing", "pax-pushing"] },
  pushfull: { status: "active", desktop: ["Fay Full", "fay-full"], phone: ["Fen Full", "fen-full"] },
  // M5c: chooses a time zone (tests/e2e/time-zone.spec.ts). No history, so no other test's numbers move.
  zone: { status: "active", desktop: ["Zia Zone", "zia-zone"], phone: ["Zed Zone", "zed-zone"] },
  // M6c: learner suggestions (tests/e2e/suggestions.spec.ts). Starts with none; the test sends,
  // withdraws and reaches the limit of 5, and the owner decides some of them.
  suggest: { status: "active", desktop: ["Sia Suggesting", "sia-suggesting"], phone: ["Suki Suggesting", "suki-suggesting"] },
  // M8a: job applications (tests/e2e/jobs.spec.ts). Starts with none and Jobs switched off (the
  // new-user sections); the test turns it on, adds, edits, changes stages and deletes.
  jobs: { status: "active", desktop: ["Jo Jobseeker", "jo-jobseeker"], phone: ["Jay Jobseeker", "jay-jobseeker"] },
  // M9: stars and In progress (tests/e2e/stars.spec.ts). Starts with nothing saved and the new-user
  // sections (Roadmap, Reading, Certifications, Courses), so Home's Starred card and Insights' In
  // progress card show only what the test marks.
  stars: { status: "active", desktop: ["Tess Starring", "tess-starring"], phone: ["Theo Starring", "theo-starring"] },
  // M10: the learning log (tests/e2e/log.spec.ts). Starts with an empty log and the new-user
  // sections (the Log switched off); the test turns it on, adds topics, records revisions and deletes.
  log: { status: "active", desktop: ["Lia Logging", "lia-logging"], phone: ["Lev Logging", "lev-logging"] },
  // M11: the welcome tour (tests/e2e/tour.spec.ts). "tour" is new (`newUser`: no user_tour row), so
  // the tour opens on their first Home visit. "tourbanner" and "tournothanks" had an account before
  // M11 (a user_tour row marked seen, as migration 0012 makes, banner not dismissed) and one done
  // item, so Home shows the one-time "New" banner, not the first-visit banner. Every other made-up
  // person is seeded as having seen the tour and dismissed that banner (scripts/e2e-seed.mjs).
  // M12: the weekly plan (tests/e2e/plan.spec.ts). Each starts with last week's made-up entries
  // (E2E_PLAN_LAST_WEEK), so the carry-over banner asks: "plan" answers Not now, "carry" uses
  // Choose…, "carryall" Move them. "plan" has the new-user sections (Plan off) and one item In
  // progress; the other two have Plan on.
  plan: { status: "active", desktop: ["Pam Planning", "pam-planning"], phone: ["Pip Planning", "pip-planning"] },
  carry: { status: "active", desktop: ["Cal Carrying", "cal-carrying"], phone: ["Cy Carrying", "cy-carrying"] },
  carryall: { status: "active", desktop: ["Ada Moving", "ada-moving"], phone: ["Abe Moving", "abe-moving"] },
  tour: { status: "active", newUser: true, desktop: ["Tom Touring", "tom-touring"], phone: ["Tia Touring", "tia-touring"] },
  tourbanner: { status: "active", desktop: ["Ben Bannered", "ben-bannered"], phone: ["Bo Bannered", "bo-bannered"] },
  tournothanks: { status: "active", desktop: ["Nia Declining", "nia-declining"], phone: ["Ned Declining", "ned-declining"] },
  // M12 (last, so the generated GitHub ids of the roles above don't move): "carryplanned" (Plan on,
  // last week's entries) plans last week's item this week before choosing, so the Choose Dialog
  // lists it disabled; then a task removed in another tab is ticked.
  carryplanned: { status: "active", desktop: ["Pia Replanning", "pia-replanning"], phone: ["Pax Replanning", "pax-replanning"] },
  // M13: cross-device freshness (tests/e2e/freshness.spec.ts), last for the same reason. Signed in
  // in two browsers at once: one ticks and changes Settings, the other shows it on return. Starts
  // with nothing saved and the new-user sections.
  refresh: { status: "active", desktop: ["Rhea Refreshing", "rhea-refreshing"], phone: ["Ross Refreshing", "ross-refreshing"] },
  // M35: Home's Today card (tests/e2e/today.spec.ts), last for the same reason. Every section on, three
  // entries planned for today and three topics due (E2E_TODAY_*), in a time zone where today has a
  // class whenever there is one (e2eTodayZones).
  today: { status: "active", desktop: ["Uma Todaying", "uma-todaying"], phone: ["Udo Todaying", "udo-todaying"] },
};
export const E2E_SPARE_ROLES = Object.keys(SPARE_USER_BASES);

/**
 * Made-up people that admin tests act on (no sessions): let in, removed from the waitlist,
 * suspended and reactivated. Per screen size and attempt, like the spare users. They joined the
 * waitlist after Wren Waiting, so Wren stays first in line.
 */
const TARGET_BASES = {
  letin: { status: "waitlisted", desktop: ["Lana Letin", "lana-letin"], phone: ["Leo Letin", "leo-letin"] },
  remove: { status: "waitlisted", desktop: ["Rae Remove", "rae-remove"], phone: ["Rex Remove", "rex-remove"] },
  suspend: { status: "active", desktop: ["Sue Spare", "sue-spare"], phone: ["Stu Spare", "stu-spare"] },
  // M6c: the owner declines one of their waiting suggestions and uses the other as a draft
  // (tests/e2e/suggestions.spec.ts; e2eSuggesterSeed).
  suggester: { status: "active", desktop: ["Mo Suggests", "mo-suggests"], phone: ["Mae Suggests", "mae-suggests"] },
};

/** Made-up GitHub ids for generated people: 9000000001xx, never the owner's or Alex's. */
let nextGithubId = 900000000100;
function generate(bases, prefix) {
  const out = {};
  for (const [role, base] of Object.entries(bases)) {
    for (const screen of E2E_SCREENS) {
      for (let attempt = 0; attempt < E2E_ATTEMPTS; attempt++) {
        const [name, login] = base[screen];
        const [first, ...rest] = name.split(" ");
        const [loginFirst, ...loginRest] = login.split("-");
        const initial = String.fromCharCode(65 + attempt); // attempt 1: "B", attempt 2: "C"
        out[`${role}-${screen}-${attempt}`] = {
          id: `e2e-${prefix}${role}-${screen[0]}-${attempt}`,
          name: attempt === 0 ? name : `${first} ${initial}. ${rest.join(" ")}`,
          githubId: String(nextGithubId++),
          login: attempt === 0 ? login : `${loginFirst}-${initial.toLowerCase()}-${loginRest.join("-")}`,
          status: base.status,
          permissions: [],
          newUser: base.newUser === true,
        };
      }
    }
  }
  return out;
}

/**
 * M4b: made-up users in every state, for the waitlist, suspension, admin and export flows. Each has
 * its own sessions (tests/e2e/auth.ts, userSessionToken), so tests can act as any of them.
 */
export const E2E_USERS = {
  active: { id: "e2e-active", name: "Riley Active", githubId: "900000000003", login: "riley-active", status: "active", permissions: [] },
  waitlisted: { id: "e2e-waitlisted", name: "Wren Waiting", githubId: "900000000004", login: "wren-waiting", status: "waitlisted", permissions: [] },
  suspended: { id: "e2e-suspended", name: "Sid Suspended", githubId: "900000000005", login: "sid-suspended", status: "suspended", permissions: [] },
  admin: { id: "e2e-admin", name: "Ada Admin", githubId: "900000000006", login: "ada-admin", status: "active", permissions: ["metrics.view", "users.view", "audit.view"] },
  ...generate(SPARE_USER_BASES, ""),
};

export const E2E_TARGETS = generate(TARGET_BASES, "target-");

/** M11: spare users whose Home shows the one-time "New: a short tour" banner (one done item each). */
export const E2E_TOUR_BANNER_ROLES = ["tourbanner", "tournothanks"];
/** The done item they start with. */
export const E2E_TOUR_BANNER_DONE = "l1-1";

/** The spare user for a role, screen ("desktop" or "phone") and attempt. */
export const e2eSpareUser = (role, screen, attempt) => E2E_USERS[`${role}-${screen}-${attempt}`];
/** The admin tests' target for a role ("letin", "remove", "suspend"), screen and attempt. */
export const e2eTarget = (role, screen, attempt) => E2E_TARGETS[`${role}-${screen}-${attempt}`];

/**
 * Two made-up active people who share one GitHub username (one "renamed" and hasn't signed in
 * since), for the Admins chooser. No sessions; tests only look and choose, never make them admins.
 */
export const E2E_SHARED_LOGIN = "pat-example";
export const E2E_SHARED_LOGIN_PEOPLE = [
  { id: "e2e-shared-1", name: "Pat Example", githubId: "900000000031", login: E2E_SHARED_LOGIN, status: "active", permissions: [] },
  { id: "e2e-shared-2", name: "Pat Example", githubId: "900000000032", login: E2E_SHARED_LOGIN, status: "active", permissions: [] },
];

/** A made-up Scaler access code for the test database (the seed stores only its hash). */
export const E2E_SCALER_CODE = "MADE-UP-CODE-2026";
/** The active user's saved progress: what their export key returns. */
export const E2E_ACTIVE_DONE = ["l1-1", "pp1"];
export const E2E_ACTIVE_NOTE = "Riley's made-up note, readable only with Riley's export key.";

/**
 * M5a: the Insights users' made-up history (each spare "insights" and "goal" user gets the same). Completions
 * sit on the Monday (00:05 IST) of the week `weeksAgo` before this one, so the week they land in
 * never depends on the day the tests run. The user keeps the new-user sections (Projects and Career
 * off, Scaler locked), so `p1-1` is saved but never counted. Weeks 0 to 2 make the current streak 3,
 * weeks 4 to 7 the longest, 4.
 */
export const E2E_INSIGHTS_DONE = [
  { itemId: "l1-1", weeksAgo: 0 },
  { itemId: "r1-1-1", weeksAgo: 0 },
  { itemId: "cr1", weeksAgo: 0 },
  { itemId: "p1-1", weeksAgo: 0 },
  { itemId: "l1-2", weeksAgo: 1 },
  { itemId: "pp1", weeksAgo: 1 },
  { itemId: "c1-1", weeksAgo: 1 },
  { itemId: "l1-3", weeksAgo: 2 },
  { itemId: "r1-1-2", weeksAgo: 2 },
  { itemId: "bk1", weeksAgo: 4 },
  { itemId: "cr2", weeksAgo: 5 },
  { itemId: "l1-4", weeksAgo: 5 },
  { itemId: "c1-2", weeksAgo: 6 },
  { itemId: "r1-1-3", weeksAgo: 7 },
];
/** Ids in that history whose section the Insights users don't show (Projects is off for new users). */
export const E2E_INSIGHTS_HIDDEN = ["p1-1"];
/** The Reading items in that history (the test that switches Reading off). */
export const E2E_INSIGHTS_READING = ["pp1", "bk1"];

/**
 * What the Insights page shows for that history when the run is `shiftWeeks` weeks after the
 * seed's week (0 normally; 1 when the seed ran just before Monday 00:00 IST and the tests after),
 * leaving out `hidden` ids: this week, last week, streaks and the 12-week total.
 */
export function e2eInsightsExpected(shiftWeeks, hidden = E2E_INSIGHTS_HIDDEN) {
  const weeks = E2E_INSIGHTS_DONE.filter((d) => !hidden.includes(d.itemId)).map((d) => d.weeksAgo + shiftWeeks);
  const has = new Set(weeks);
  let current = 0;
  for (let w = has.has(0) ? 0 : 1; has.has(w); w++) current++;
  let longest = 0;
  let run = 0;
  for (let w = Math.max(...weeks); w >= 0; w--) {
    run = has.has(w) ? run + 1 : 0;
    longest = Math.max(longest, run);
  }
  return {
    thisWeek: weeks.filter((w) => w === 0).length,
    lastWeek: weeks.filter((w) => w === 1).length,
    currentStreak: current,
    longestStreak: longest,
    total: weeks.filter((w) => w < 12).length,
  };
}

/**
 * The file where the seed records its own clock for the Insights history, next to the test database
 * folder (`{PGLITE_DIR}-insights.json`, inside web/.data/, which git ignores): the seed's IST Monday
 * and IST date. Tests compare it with their own week, so a seed just before Monday 00:00 IST and a
 * run just after still expect the right numbers.
 */
export const e2eInsightsSeedFile = (dataDir) => `${dataDir}-insights.json`;
/**
 * Saves made "now", at seed time: a note saved twice (autosave) and a link on l1-1, and l1-5 ticked
 * then unticked (it counts as activity, never as done).
 */
export const E2E_INSIGHTS_EVENTS_NOW = [
  { itemId: "l1-1", kind: "note" },
  { itemId: "l1-1", kind: "note" },
  { itemId: "l1-1", kind: "link" },
  { itemId: "l1-5", kind: "done" },
  { itemId: "l1-5", kind: "undone" },
];
/** The first IST day with save history (lib/insights.ts EVENT_HISTORY_START): no events before it. */
export const E2E_EVENT_HISTORY_START = "2026-11-26";

const IST_OFFSET_MS = (5 * 60 + 30) * 60_000;
const DAY_MS = 86_400_000;

/** The instant `weeksAgo` weeks before this IST week's Monday, at 00:05 IST. */
export function e2eIstMonday(nowMs, weeksAgo) {
  const shifted = new Date(nowMs + IST_OFFSET_MS);
  const sinceMonday = (shifted.getUTCDay() + 6) % 7;
  const mondayUtcMidnight = Date.UTC(shifted.getUTCFullYear(), shifted.getUTCMonth(), shifted.getUTCDate()) - sinceMonday * DAY_MS;
  return new Date(mondayUtcMidnight - weeksAgo * 7 * DAY_MS - IST_OFFSET_MS + 5 * 60_000);
}

/** The IST date ("YYYY-MM-DD") of an instant. */
export const e2eIstDate = (date) => new Date(date.getTime() + IST_OFFSET_MS).toISOString().slice(0, 10);

/**
 * M6b: the made-up devices every spare "pushfull" user starts with, newest first (each a day older
 * than the one before). Ten, the most one person may have, so turning notifications on is refused
 * until one is removed. Endpoints are on the real push service's host (the server only accepts
 * those) but are made up, and the keys are made-up bytes in the right format: nothing is ever sent.
 */
export const E2E_PUSH_DEVICE_LABELS = [
  "Chrome on Mac",
  "Safari on iPhone",
  "Firefox on Windows",
  "Edge on Windows",
  "Chrome on Android",
  "Home Screen app on iPad",
  "Samsung Internet on Android",
  "Firefox on Linux",
  "Chrome on ChromeOS",
  "Opera on Windows",
];

/** M6c: the roadmap task the seeded learning resource suggestions are for. No other e2e test uses it. */
export const E2E_SUGGESTION_TASK = "l5-2";

/**
 * M6c: the waiting suggestions the seed gives each "suggester" target, by `tag`: a paper the owner
 * declines (sent first), a learning resource the owner uses as a draft, a book that stops waiting
 * while its draft form is open (sent last), and a paper only the width check opens as a draft and
 * never saves, so it is always waiting when that test looks for it.
 */
export function e2eSuggesterSeed(tag) {
  return [
    {
      kind: "paper",
      taskId: null,
      title: `Made-up paper to decline ${tag}`,
      url: `https://example.com/m6c/${tag}/decline`,
      by: "",
      why: "A made-up reason to read it.",
      status: "waiting",
      hoursAgo: 3,
    },
    {
      kind: "resource",
      taskId: E2E_SUGGESTION_TASK,
      title: `Made-up guide to use ${tag}`,
      url: `https://example.com/m6c/${tag}/use`,
      by: "Example Labs",
      why: "A short, clear made-up walkthrough.",
      status: "waiting",
      hoursAgo: 2,
    },
    {
      kind: "book",
      taskId: null,
      title: `Made-up book that goes stale ${tag}`,
      url: `https://example.com/m6c/${tag}/stale`,
      by: "Sam Example",
      why: "A made-up book.",
      status: "waiting",
      hoursAgo: 1,
    },
    {
      kind: "paper",
      taskId: null,
      title: `Made-up paper for the width check ${tag}`,
      url: `https://example.com/m6c/${tag}/widths`,
      by: "",
      why: "A made-up paper to fill the add form with.",
      status: "waiting",
      hoursAgo: 4,
    },
  ];
}

/** M12: the item the "plan" users start with In progress (an empty week's suggestion, design spec 15.9). */
export const E2E_PLAN_STARTED = "l1-2";
/** M12: the roles whose users start with last week's entries (E2E_PLAN_LAST_WEEK). */
export const E2E_PLAN_ROLES = ["plan", "carry", "carryall", "carryplanned"];
/** M12: of those, the roles that start with the Plan section on. */
export const E2E_PLAN_ON_ROLES = ["carry", "carryall", "carryplanned"];
/**
 * M12: last week's made-up entries for the carry-over users, in the plan's order: three unfinished
 * (two tasks and an item) and one ticked task, which never moves.
 */
export const E2E_PLAN_LAST_WEEK = [
  { title: "Rewatch CMU lecture 3", itemId: null, day: 2, note: "Made-up note: the overlap part first.", done: false },
  { title: null, itemId: "l1-3", day: 4, note: null, done: false },
  { title: "Read the reranking notes", itemId: null, day: null, note: null, done: false },
  { title: "Sketch the chunking demo", itemId: null, day: 1, note: null, done: true },
];

/** M35: today's planned tasks for the "today" users, in the plan's order, and one for any day. */
export const E2E_TODAY_TASKS = ["Rewatch lecture 3", "Write up the chunking notes", "Try the made-up quiz"];
export const E2E_TODAY_ANY_DAY = "Tidy the made-up notes";
/** M35: their topics, by days overdue. */
export const E2E_TODAY_TOPICS = [
  { name: "Reranking", overdue: 2 },
  { name: "Embedding models", overdue: 1 },
  { name: "Prompt caching", overdue: 0 },
];

/** The date ("YYYY-MM-DD") in a time zone, from the runtime's own zone data. */
export const e2eDateIn = (zone, ms) => new Intl.DateTimeFormat("en-CA", { timeZone: zone, year: "numeric", month: "2-digit", day: "2-digit" }).format(ms);

/** India first, then zones all round the world. */
const TODAY_ZONES = [
  "Asia/Kolkata",
  "Pacific/Pago_Pago",
  "Pacific/Honolulu",
  "America/Los_Angeles",
  "America/Chicago",
  "America/New_York",
  "America/Sao_Paulo",
  "Atlantic/Azores",
  "Europe/Paris",
  "Asia/Dubai",
  "Asia/Bangkok",
  "Asia/Tokyo",
  "Pacific/Noumea",
  "Pacific/Auckland",
  "Pacific/Kiritimati",
];

/**
 * M35: the server's clock is real, so the tests can't choose the day; they choose the zone. A Scaler
 * class starts at 03:30 UTC on Monday, Wednesday and Friday. `classZone`: a zone where today has one,
 * with its start, or null: about a fifth of the week, 27 hours from Saturday 02:00 UTC and 3 hours
 * from 02:00 UTC on Tuesday and Thursday (no zone's day has one, or that day is about to end).
 * `freeZone`: a zone where today has none and none from yesterday runs on. Both at least an hour from
 * their midnight, so "today" doesn't change under the tests.
 */
export function e2eTodayZones(nowMs) {
  const classes = [];
  const utcMidnight = Math.floor(nowMs / DAY_MS) * DAY_MS;
  for (let d = -3; d <= 3; d++) {
    const day = utcMidnight + d * DAY_MS;
    if ([1, 3, 5].includes(new Date(day).getUTCDay())) classes.push(day + 3.5 * 60 * 60_000);
  }
  const settled = TODAY_ZONES.filter((z) => e2eDateIn(z, nowMs) === e2eDateIn(z, nowMs + 60 * 60_000));
  const classIn = (zone) => classes.find((start) => e2eDateIn(zone, start) === e2eDateIn(zone, nowMs));
  const running = classes.some((start) => start <= nowMs + 60 * 60_000 && nowMs < start + 2.5 * 60 * 60_000);
  const classZone = settled.find((z) => classIn(z) !== undefined) ?? null;
  return {
    classZone,
    classStartMs: classZone && classIn(classZone),
    freeZone: running ? null : (settled.find((z) => classIn(z) === undefined) ?? null),
  };
}

/** The file where the seed records what e2eTodayZones gave, as e2eInsightsSeedFile does its clock. */
export const e2eTodaySeedFile = (dataDir) => `${dataDir}-today.json`;
