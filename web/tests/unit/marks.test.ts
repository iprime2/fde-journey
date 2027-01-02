// Stars and In progress on the read side (M9, design spec 12): the row and filter fields, the
// certification chip, Home's "Up next" flag, the Starred card (12.11) and the Insights In progress
// card (12.8). Pure functions over the real content and made-up progress.
import { describe, expect, it } from "vitest";
import { certStepIds } from "@/lib/timeline";
import { LABS } from "@/content/labs";
import { COURSES } from "@/content/courses";
import { trackerContent as c } from "@/content/tracker-data";
import { OWNER_SECTIONS, type SectionChoices } from "@/lib/access-types";
import type { PublishedContent } from "@/lib/content-items";
import { bookId, careerId, certTaskId, certsInDisplayOrder, courseId, paperId, phaseTaskId, projectTaskId, resourceId, scalerClassId } from "@/lib/ids";
import {
  GROUP_LABELS,
  IN_PROGRESS_CAP,
  MARK_GROUPS,
  type MarkableItem,
  STALE_DAYS,
  STARRED_CAP,
  daysSince,
  inProgressGroups,
  listMarkableItems,
  startedAge,
  starredCard,
} from "@/lib/marks";
import { type ProgressMap, type ProgressRecord, isInProgress, isStarred } from "@/lib/progress";
import { dashboardModel } from "@/lib/summary";
import { certsView, filterEntries, journalEntry, roadmapView } from "@/lib/views";
import { DEFAULT_TIME_ZONE } from "@/lib/time-zone";
import { startedOf } from "./support/started";

/** The two cards, with what is In progress worked out from the same progress, as the pages do. */
const stars = (items: readonly MarkableItem[], progress: ProgressMap, ...rest: [inToday?: ReadonlySet<string>, cap?: number]) => starredCard(items, progress, startedOf(progress, ADDED), ...rest);
const groupsOf = (items: readonly MarkableItem[], progress: ProgressMap, ...rest: [nowMs: number, zone?: string, cap?: number]) => inProgressGroups(items, startedOf(progress, ADDED), ...rest);

const rec = (patch: Partial<ProgressRecord>): ProgressRecord => ({ done: false, note: "", link: "", doneAt: null, updatedAt: null, starredAt: null, startedAt: null, ...patch });
const map = (entries: Record<string, Partial<ProgressRecord>>): ProgressMap => new Map(Object.entries(entries).map(([id, p]) => [id, rec(p)]));
const at = (day: string, time = "08:00:00") => `${day}T${time}.000Z`;

/** Made-up published admin items: one paper, one book, one resource under l1-1. */
const ADDED: PublishedContent = {
  papers: [{ id: "xp1", publishedAt: at("2026-12-01"), week: "2099-01-05", core: false, title: "A made-up admin paper", url: "https://example.com/xp1", by: "", why: "" }],
  books: [{ id: "xb1", publishedAt: at("2026-12-01"), core: false, title: "A made-up admin book", url: "https://example.com/xb1", by: "", why: "" }],
  resources: {
    "l1-1": [{ id: "xr1-1-1", taskId: "l1-1", publishedAt: at("2026-12-01"), title: "A made-up admin resource", url: "https://example.com/xr", by: "", type: "article", length: "", level: "beginner", why: "" }],
  },
  ids: ["xp1", "xb1", "xr1-1-1"],
};
const NEW_USER: SectionChoices = { roadmap: true, reading: true, scaler: false, certs: true, projects: false, career: false, jobs: false, log: false, plan: false };

describe("isStarred and isInProgress", () => {
  it("read the saved times; a done record is never In progress", () => {
    expect(isStarred(undefined)).toBe(false);
    expect(isStarred(rec({ starredAt: at("2026-12-01") }))).toBe(true);
    expect(isInProgress(undefined)).toBe(false);
    expect(isInProgress(rec({ startedAt: at("2026-12-01") }))).toBe(true);
    expect(isInProgress(rec({ startedAt: at("2026-12-01"), done: true }))).toBe(false);
  });
});

describe("rows and filter entries", () => {
  it("carry starred and inProgress from the saved progress, for tasks and their resources", () => {
    const progress = map({
      "l1-1": { starredAt: at("2026-12-01") },
      [resourceId("l1-1", 0)]: { startedAt: at("2026-12-01"), starredAt: at("2026-12-02") },
      "l1-2": { done: true, starredAt: at("2026-12-01") },
    });
    const cards = roadmapView(c, progress, "2026-12-05", LABS);
    const rows = cards[0].rows;
    expect(rows[0]).toMatchObject({ id: "l1-1", starred: true, inProgress: true, ownStarted: false, fromChildren: true });
    expect(rows[0].resources!.rows[0]).toMatchObject({ starred: true, inProgress: true });
    expect(rows[1]).toMatchObject({ id: "l1-2", done: true, starred: true, inProgress: false });
    expect(rows[2]).toMatchObject({ starred: false, inProgress: false });
    const entries = filterEntries(cards);
    expect(entries.find((e) => e.id === "l1-1")).toMatchObject({ starred: true, inProgress: true });
    expect(entries.find((e) => e.id === resourceId("l1-1", 0))).toMatchObject({ starred: true, inProgress: true, parent: "l1-1" });
    expect(journalEntry("x")).toMatchObject({ starred: false, inProgress: false });
  });
});

describe("certification chip (12.6)", () => {
  const first = certsInDisplayOrder(c)[0];
  // Display order (M23): the exam is the last step, and ticking it is what "Passed" means.
  const steps = certStepIds(first.cert, first.index, c.retired);
  const chipOf = (progress: ProgressMap) => certsView(c, progress, startedOf(progress))[0].chip;

  it("is the priority with nothing started, In progress once a step is in progress or done, Passed once the exam step is ticked (M23)", () => {
    expect(chipOf(map({}))).toEqual({ label: first.cert.priority, variant: "neutral" });
    expect(chipOf(map({ [steps[0]]: { startedAt: at("2026-12-01") } }))).toEqual({ label: "In progress", variant: "neutral" });
    expect(chipOf(map({ [steps[0]]: { done: true } }))).toEqual({ label: "In progress", variant: "neutral" });
    // A star alone doesn't start it.
    expect(chipOf(map({ [steps[0]]: { starredAt: at("2026-12-01") } }))).toEqual({ label: first.cert.priority, variant: "neutral" });
    expect(chipOf(map({ [steps.at(-1)!]: { done: true }, [steps[0]]: { startedAt: at("2026-12-01") } }))).toEqual({ label: "Passed", variant: "ok" });
    // The old last step (c1-7, a mock) is not the exam any more: ticking it alone is In progress.
    expect(steps.at(-1)).toBe("c1-3");
    expect(chipOf(map({ "c1-7": { done: true } }))).toEqual({ label: "In progress", variant: "neutral" });
  });
});

describe("Home's Up next (12.11)", () => {
  it("flags a task that is In progress, without changing the order", () => {
    const m = dashboardModel(c, map({ [phaseTaskId(2, 1)]: { startedAt: at("2026-12-01") } }), "2026-12-05", DEFAULT_TIME_ZONE);
    expect(m.now.open.slice(0, 3).map((t) => [t.id, t.inProgress])).toEqual([
      ["l2-1", false],
      ["l2-2", true],
      ["l2-3", false],
    ]);
    // Someone who only marked things In progress isn't on a first visit (M40); a star alone changes nothing.
    expect(m.hasProgress).toBe(true);
    expect(dashboardModel(c, map({ "l2-1": { starredAt: at("2026-12-01") } }), "2026-12-05", DEFAULT_TIME_ZONE).hasProgress).toBe(false);
  });
});

describe("listMarkableItems", () => {
  const all = listMarkableItems(c, COURSES, OWNER_SECTIONS, LABS, ADDED);
  const byId = new Map(all.map((i) => [i.id, i]));

  it("lists every item once, the weekly notes never", () => {
    const ids = all.map((i) => i.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).not.toContain("journal");
    expect(ids).toContain(courseId(COURSES.length - 1));
    for (const id of ADDED.ids) expect(ids).toContain(id);
  });

  it("gives each kind its page, group, place lines and link", () => {
    const cert = certsInDisplayOrder(c)[0];
    const project = c.projects[0];
    const scalerModule = c.scaler[0];
    expect(byId.get("l2-1")).toEqual({ id: "l2-1", title: c.phases[1].tasks[0][0], page: "roadmap", group: "tasks", homePlace: "Roadmap · Phase 2", insightsPlace: "Phase 2", href: "/roadmap#item-l2-1" });
    expect(byId.get(resourceId("l1-1", 0))).toMatchObject({ page: "roadmap", group: "resources", homePlace: "Roadmap · Phase 1 · learning resource", insightsPlace: `Phase 1 · ${c.phases[0].tasks[0][0]}` });
    expect(byId.get("xr1-1-1")).toMatchObject({ group: "resources", homePlace: "Roadmap · Phase 1 · learning resource", href: "/roadmap#item-xr1-1-1" });
    expect(byId.get(paperId(0))).toMatchObject({ page: "reading", group: "reading", homePlace: "Reading · Paper", insightsPlace: "Paper", href: `/reading#item-${paperId(0)}` });
    expect(byId.get(bookId(0))).toMatchObject({ homePlace: "Reading · Book", insightsPlace: "Book" });
    expect(byId.get("xb1")).toMatchObject({ homePlace: "Reading · Book", insightsPlace: "Book" });
    expect(byId.get(scalerClassId(scalerModule.n, 0))).toMatchObject({ page: "scaler", group: "scaler", homePlace: `Scaler course · Module ${scalerModule.n}`, insightsPlace: `Module ${scalerModule.n}` });
    expect(byId.get(certTaskId(cert.index, 0))).toMatchObject({ page: "certs", group: "certs", homePlace: `Certifications · ${cert.cert.name}`, insightsPlace: cert.cert.name });
    expect(byId.get(courseId(0))).toMatchObject({ page: "courses", group: "courses", title: COURSES[0].title, homePlace: "Courses & badges", insightsPlace: "", href: `/courses#item-${courseId(0)}` });
    expect(byId.get(projectTaskId(0, 0))).toMatchObject({ page: "projects", group: "projects", homePlace: `Projects · ${project.name}`, insightsPlace: project.name });
    expect(byId.get(careerId(0))).toMatchObject({ page: "career", group: "career", title: c.career[0].title, homePlace: "Career", insightsPlace: "" });
  });

  it("puts a task's resources right after it, and admin papers in their week", () => {
    const ids = all.map((i) => i.id);
    const task = ids.indexOf("l1-1");
    const resources = c.resources["l1-1"]?.items.length ?? 0;
    expect(ids.slice(task + 1, task + 2 + resources)).toEqual([...Array.from({ length: resources }, (_, k) => resourceId("l1-1", k)), "xr1-1-1"]);
    // Week 2099: after every code paper, before the first book.
    expect(ids[ids.indexOf(bookId(0)) - 1]).toBe("xp1");
  });

  it("leaves out hidden sections (Scaler while locked or off) but always keeps Roadmap and Courses & badges", () => {
    const pages = new Set(listMarkableItems(c, COURSES, NEW_USER, LABS, ADDED).map((i) => i.page));
    expect([...pages]).toEqual(["roadmap", "reading", "certs", "courses"]);
    const minimal = new Set(listMarkableItems(c, COURSES, { ...NEW_USER, reading: false, certs: false }, LABS).map((i) => i.page));
    expect([...minimal]).toEqual(["roadmap", "courses"]);
  });

  it("names a retired task's learning resources by the certification phase that shows them, and leaves them out with Certifications off (M23)", () => {
    const AIP = "Certification · AWS Generative AI Developer Professional (AIP-C01)";
    const withL75: PublishedContent = {
      ...ADDED,
      resources: {
        ...ADDED.resources,
        "l7-5": [{ id: "xr7-5-1", taskId: "l7-5", publishedAt: at("2026-12-01"), title: "A made-up admin resource on a retired task", url: "https://example.com/xr75", by: "", type: "article", length: "", level: "beginner", why: "" }],
      },
      ids: [...ADDED.ids, "xr7-5-1"],
    };
    const on = new Map(listMarkableItems(c, COURSES, OWNER_SECTIONS, LABS, withL75).map((i) => [i.id, i]));
    for (const id of ["r7-5-1", "r7-5-2", "xr7-5-1"]) {
      expect(on.get(id), id).toMatchObject({ page: "roadmap", group: "resources", homePlace: `Roadmap · ${AIP} · learning resource`, insightsPlace: AIP, href: `/roadmap#item-${id}` });
    }
    // The retired tasks themselves are never offered.
    expect(on.has("l7-5")).toBe(false);
    expect(on.has("l9-6")).toBe(false);
    // Other tasks' resources keep their phase.
    expect(on.get("r7-4-1")).toMatchObject({ homePlace: "Roadmap · Phase 7 · learning resource" });

    const off = new Set(listMarkableItems(c, COURSES, { ...OWNER_SECTIONS, certs: false }, LABS, withL75).map((i) => i.id));
    for (const id of ["r7-5-1", "r7-5-2", "xr7-5-1", "l7-5"]) expect(off.has(id), id).toBe(false);
    expect(off.has("r7-4-1")).toBe(true);
  });

  it("knows only published admin items (those passed in)", () => {
    expect(listMarkableItems(c, COURSES, OWNER_SECTIONS, LABS).some((i) => i.id.startsWith("x"))).toBe(false);
  });
});

describe("starredCard (Home, 12.11)", () => {
  const items = listMarkableItems(c, COURSES, OWNER_SECTIONS, LABS, ADDED);

  it("is null when nothing shown is starred", () => {
    expect(stars(items, map({}))).toBeNull();
    expect(stars(items, map({ "l1-1": { startedAt: at("2026-12-01") } }))).toBeNull();
    // Starred only in a hidden section, or on an id the content doesn't know (a draft admin item).
    const hiddenScaler = listMarkableItems(c, COURSES, NEW_USER, LABS);
    expect(stars(hiddenScaler, map({ [scalerClassId(1, 0)]: { starredAt: at("2026-12-01") }, xp9: { starredAt: at("2026-12-01") } }))).toBeNull();
  });

  it("lists open items first, then done ones, each newest star first; ties keep content order; place lines say the state", () => {
    const card = stars(
      items,
      map({
        "l2-1": { starredAt: at("2026-12-01"), startedAt: at("2026-12-01") },
        [paperId(0)]: { starredAt: at("2026-12-03") },
        [careerId(0)]: { starredAt: at("2026-12-04"), done: true },
        [courseId(0)]: { starredAt: at("2026-12-02") },
        "l1-1": { starredAt: at("2026-12-02") },
        "l2-2": { starredAt: at("2026-12-05"), done: true },
      }),
    )!;
    expect(card.entries.map((e) => [e.id, e.place])).toEqual([
      [paperId(0), "Reading · Paper"],
      ["l1-1", "Roadmap · Phase 1"],
      [courseId(0), "Courses & badges"],
      ["l2-1", "Roadmap · Phase 2 · In progress"],
      ["l2-2", "Roadmap · Phase 2 · Done"],
      [careerId(0), "Career · Done"],
    ]);
    expect(card.entries[3]).toMatchObject({ done: false, inProgress: true, starredAt: at("2026-12-01"), href: "/roadmap#item-l2-1" });
    expect(card).toMatchObject({ total: 6, done: 2 });
  });

  it("caps the entries and counts every starred item per page in navigation order", () => {
    const starred: Record<string, Partial<ProgressRecord>> = {};
    for (let j = 0; j < 9; j++) starred[phaseTaskId(1 + Math.floor(j / 5), j % 5)] = { starredAt: at("2026-12-01", `0${j}:00:00`) };
    for (let i = 0; i < 5; i++) starred[bookId(i)] = { starredAt: at("2026-11-01"), done: i === 0 };
    starred[careerId(1)] = { starredAt: at("2026-11-01") };
    const card = stars(items, map(starred))!;
    expect(card.entries).toHaveLength(STARRED_CAP);
    expect(card.total).toBe(15);
    expect(card.done).toBe(1);
    expect(card.pages).toEqual([
      { page: "roadmap", label: "Roadmap", count: 9, href: "/roadmap?status=starred" },
      { page: "reading", label: "Reading", count: 5, href: "/reading?status=starred" },
      { page: "career", label: "Career", count: 1, href: "/career?status=starred" },
    ]);
    // The newest stars come first among the open ones.
    expect(card.entries[0].id).toBe(phaseTaskId(2, 3));
  });

  it("leaves out what Today lists, still counts it, and is null when Today lists them all (30.2)", () => {
    const starred = map({ "l2-1": { starredAt: at("2026-12-02") }, "l2-2": { starredAt: at("2026-12-01"), done: true } });
    const card = stars(items, starred, new Set(["l2-1", "l9-1"]))!;
    expect(card.entries.map((e) => e.id)).toEqual(["l2-2"]);
    expect(card).toMatchObject({ total: 2, done: 1, pages: [{ page: "roadmap", count: 2 }] });
    expect(stars(items, starred, new Set(["l2-1", "l2-2"]))).toBeNull();
  });

  it("fills the places of what Today lists with the next starred items", () => {
    const starred = Object.fromEntries(Array.from({ length: 10 }, (_, j) => [paperId(j), { starredAt: at("2026-12-01", `0${j}:00:00`) }]));
    const card = stars(items, map(starred), new Set([paperId(9), paperId(8)]))!;
    expect(card.entries.map((e) => e.id)).toEqual([7, 6, 5, 4, 3, 2, 1, 0].map(paperId));
    expect(card.total).toBe(10);
  });
});

describe("inProgressGroups (Insights, 12.8)", () => {
  const items = listMarkableItems(c, COURSES, OWNER_SECTIONS, LABS, ADDED);
  // 12:00 on 20 Dec in India (06:30 UTC).
  const NOW = Date.parse("2026-12-20T06:30:00.000Z");

  it("is empty when nothing shown is In progress; done items and stars never count", () => {
    expect(groupsOf(items, map({}), NOW)).toEqual([]);
    expect(groupsOf(items, map({ "l1-1": { starredAt: at("2026-12-01") }, "l1-2": { done: true, startedAt: at("2026-12-01") } }), NOW)).toEqual([]);
  });

  it("groups in the card's order, oldest first, capped with a 'more' line, ages in the person's zone", () => {
    const groups = groupsOf(
      items,
      map({
        "l2-1": { startedAt: at("2026-12-19") },
        "l2-2": { startedAt: at("2026-12-01") },
        "l2-3": { startedAt: at("2026-12-20", "05:00:00") },
        "l2-4": { startedAt: at("2026-12-20", "05:00:00") },
        "l3-1": { startedAt: at("2026-12-06") },
        [courseId(2)]: { startedAt: at("2026-12-07") },
        [resourceId("l1-1", 0)]: { startedAt: at("2026-12-20", "06:00:00") },
        [careerId(0)]: { startedAt: at("2026-12-25") },
      }),
      NOW,
      "Asia/Kolkata",
    );
    expect(groups.map((g) => g.group)).toEqual(["courses", "tasks", "resources", "career"]);
    const tasks = groups[1];
    // Six: the five marked, and l1-1 through its resource (M40).
    expect(tasks).toMatchObject({ label: "Roadmap tasks", total: 6, more: 3, moreHref: "/roadmap?status=in-progress", moreText: "3 more on Roadmap", moreName: "3 more on Roadmap, in progress" });
    expect(tasks.entries.map((e) => [e.id, e.days, e.stale, e.age])).toEqual([
      ["l2-2", 19, true, "started 19 days ago"],
      ["l3-1", 14, true, "started 14 days ago"],
      ["l2-1", 1, false, "started yesterday"],
    ]);
    expect(tasks.entries[0]).toMatchObject({ insightsPlace: "Phase 2", href: "/roadmap#item-l2-2", since: at("2026-12-01") });
    expect(groups[0]).toMatchObject({ label: "Courses & badges", total: 1, more: 0, moreText: "0 more on Courses & badges" });
    expect(groups[2]).toMatchObject({ label: "Learning resources", moreHref: "/roadmap?status=in-progress" });
    // A start in the future (a device clock ahead) reads as today.
    expect(groups[3].entries[0]).toMatchObject({ days: 0, age: "started today", stale: false });
  });

  it("lists a task started only through its resources, in words of its own and never stale (M40)", () => {
    const groups = groupsOf(
      items,
      map({
        [resourceId("l1-1", 0)]: { done: true, doneAt: at("2026-12-01") },
        [resourceId("l1-2", 0)]: { done: true, doneAt: at("2026-12-19") },
        [resourceId("l1-3", 0)]: { done: true, doneAt: at("2026-12-20", "05:00:00") },
        [resourceId("l1-4", 0)]: { done: true },
        "l1-5": { startedAt: at("2026-12-02") },
        [resourceId("l1-5", 0)]: { done: true, doneAt: at("2026-12-18") },
        "l1-6": { startedAt: at("2026-12-20", "05:00:00") },
        [resourceId("l1-6", 0)]: { done: true, doneAt: at("2026-11-30") },
      }),
      NOW,
      "Asia/Kolkata",
      10,
    );
    expect(groups.map((g) => g.group)).toEqual(["tasks"]);
    expect(groups[0].entries.map((e) => [e.id, e.days, e.stale, e.age])).toEqual([
      // Marked today with an older resource: placed by the older date, aged from the mark, so not stale.
      ["l1-6", 0, false, "started today"],
      ["l1-1", 19, false, "first activity 19 days ago"],
      // Marked by the person too: their word, and it can go stale.
      ["l1-5", 18, true, "started 18 days ago"],
      ["l1-2", 1, false, "first activity yesterday"],
      ["l1-3", 0, false, "first activity today"],
      // Only undated ticks: no age, last.
      ["l1-4", null, false, ""],
    ]);
    // The cap and its "more" line count them like any other.
    const capped = groupsOf(items, map(Object.fromEntries([1, 2, 3, 4].map((n) => [`r2-${n}-1`, { done: true, doneAt: at(`2026-12-0${n}`) }]))), NOW);
    expect(capped[0]).toMatchObject({ total: 4, more: 1, moreHref: "/roadmap?status=in-progress" });
  });

  it("keeps content order for equal start times", () => {
    const groups = groupsOf(items, map({ "l2-4": { startedAt: at("2026-12-20") }, "l2-3": { startedAt: at("2026-12-20") } }), NOW);
    expect(groups[0].entries.map((e) => e.id)).toEqual(["l2-3", "l2-4"]);
  });

  it("leaves out hidden sections", () => {
    const shown = listMarkableItems(c, COURSES, NEW_USER, LABS);
    const groups = groupsOf(shown, map({ [scalerClassId(1, 0)]: { startedAt: at("2026-12-01") }, [projectTaskId(0, 0)]: { startedAt: at("2026-12-01") }, "l1-1": { startedAt: at("2026-12-01") } }), NOW);
    expect(groups.map((g) => g.group)).toEqual(["tasks"]);
  });

  it("has a label for every group and the cap and threshold the spec gives", () => {
    expect(MARK_GROUPS.map((g) => GROUP_LABELS[g])).toEqual(["Courses & badges", "Certifications", "Roadmap tasks", "Learning resources", "Scaler classes", "Reading", "Projects", "Career"]);
    expect([IN_PROGRESS_CAP, STALE_DAYS, STARRED_CAP]).toEqual([3, 14, 8]);
  });
});

describe("startedAge and daysSince", () => {
  it("words the age", () => {
    expect([startedAge(-2), startedAge(0), startedAge(1), startedAge(2), startedAge(12)]).toEqual(["started today", "started today", "started yesterday", "started 2 days ago", "started 12 days ago"]);
  });

  it("counts calendar days in the zone, not 24-hour blocks", () => {
    // 23:00 on 1 Dec in India to 01:00 on 2 Dec in India: 1 day.
    expect(daysSince("2026-12-01T17:30:00.000Z", Date.parse("2026-12-01T19:30:00.000Z"), "Asia/Kolkata")).toBe(1);
    // The same instants in London are both on 1 Dec.
    expect(daysSince("2026-12-01T17:30:00.000Z", Date.parse("2026-12-01T19:30:00.000Z"), "Europe/London")).toBe(0);
    expect(daysSince("not a date", Date.parse("2026-12-01T19:30:00.000Z"))).toBe(0);
  });
});
