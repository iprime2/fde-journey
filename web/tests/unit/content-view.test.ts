// M6a front end (design spec 11): the words and arrangements of the admin Content pages, the "New"
// chip and the notifications page and badge (lib/content-view.ts), and the "New" flag on learner
// rows (lib/views.ts). Made-up titles and links only.
import { describe, expect, it } from "vitest";
import { LABS } from "@/content/labs";
import { trackerContent as c } from "@/content/tracker-data";
import { type DuplicateMatch, type PublishedContent, publishProblem } from "@/lib/content-items";
import {
  EMPTY_FORM,
  type ContentFormValues,
  badgeLabel,
  characterCount,
  contentWhere,
  duplicateSentence,
  fieldProblem,
  firstProblem,
  fixedTaskLabel,
  formInput,
  formProblems,
  hiddenLine,
  hideBody,
  hostOf,
  isNewOnDay,
  itemsShown,
  notificationDay,
  previewSub,
  problemsLine,
  publishBody,
  removedSentence,
  labTaskOf,
  resourceTaskOf,
  scalerModuleOf,
  sameValues,
  taskContextLine,
  taskNumber,
  weekLabel,
  weekOptions,
  withRemoved,
} from "@/lib/content-view";
import { bookMeta, mergeByWeek, paperMeta, readingView, roadmapView } from "@/lib/views";

const empty = new Map();

describe("the New chip (design spec 11.5)", () => {
  // Published at 09:00 IST on Sat 5 Dec 2026.
  const published = "2026-12-05T03:30:00.000Z";

  it("shows from the IST day of the first publish through the 13th day after it", () => {
    expect(isNewOnDay(published, "2026-12-05")).toBe(true);
    expect(isNewOnDay(published, "2026-12-18")).toBe(true);
    expect(isNewOnDay(published, "2026-12-19")).toBe(false);
    expect(isNewOnDay(published, "2026-12-04")).toBe(false);
  });

  it("counts IST days, not 24-hour periods", () => {
    // 23:50 IST on 4 Dec is still 4 Dec in India, although it is 18:20 UTC.
    const lateEvening = "2026-12-04T18:20:00.000Z";
    expect(isNewOnDay(lateEvening, "2026-12-17")).toBe(true);
    expect(isNewOnDay(lateEvening, "2026-12-18")).toBe(false);
    // 00:10 IST on 5 Dec is 18:40 UTC on 4 Dec.
    expect(isNewOnDay("2026-12-04T18:40:00.000Z", "2026-12-18")).toBe(true);
  });

  it("is never new without a valid publish time", () => {
    expect(isNewOnDay(null, "2026-12-05")).toBe(false);
    expect(isNewOnDay("", "2026-12-05")).toBe(false);
    expect(isNewOnDay("not a date", "2026-12-05")).toBe(false);
  });

  const added0 = (): PublishedContent => added;
  const added: PublishedContent = {
    papers: [{ id: "xp1", publishedAt: published, week: "2026-12-07", core: true, title: "Example Paper on Retrieval", url: "https://example.com/paper", by: "Example and Sample, 2024", why: "A made-up reason." }],
    books: [{ id: "xb1", publishedAt: "2026-11-01T03:30:00.000Z", core: false, title: "Example Book", url: "https://example.com/book", by: "", why: "Made up." }],
    resources: {
      "l2-1": [{ id: "xr2-1-1", taskId: "l2-1", publishedAt: published, title: "Example Guide", url: "https://example.com/guide", by: "Example Labs", type: "article", length: "20 min", level: "beginner", why: "Made up.", core: true }],
    },
    ids: ["xp1", "xb1", "xr2-1-1"],
  };

  it("marks admin rows on Reading and the Roadmap, and never code rows", () => {
    const reading = readingView(c, empty, "2026-12-06", added).flatMap((card) => card.rows);
    expect(reading.find((r) => r.id === "xp1")?.isNew).toBe(true);
    expect(reading.find((r) => r.id === "xb1")?.isNew).toBe(false);
    expect(reading.filter((r) => !r.id.startsWith("x")).every((r) => r.isNew === undefined)).toBe(true);
    // "by" left empty: the meta starts with Core or Optional, not " · ".
    expect(reading.find((r) => r.id === "xb1")?.meta).toBe("Optional");

    const task = roadmapView(c, empty, "2026-12-06", LABS, added).flatMap((card) => card.rows).find((r) => r.id === "l2-1");
    const rows = task?.resources?.rows ?? [];
    expect(rows.at(-1)).toMatchObject({ id: "xr2-1-1", isNew: true, index: `${rows.length}.`, core: true });
    expect(rows.slice(0, -1).every((r) => r.isNew === undefined)).toBe(true);
    // "New" isn't searchable (a common word, and the chip is temporary); "Core" is.
    expect(rows.at(-1)?.searchExtra).toBe("Core");
  });

  it("puts admin papers into their week, after that week's code papers", () => {
    const code = [
      { week: "2026-11-30", row: "pp1" },
      { week: "2026-12-07", row: "pp2" },
      { week: "2026-12-14", row: "pp3" },
      { week: "2026-12-14", row: "pp4" },
      { week: "2026-12-21", row: "pp5" },
      // Appended later, out of week order (as pp16 is in the content): its place is kept.
      { week: "2026-11-30", row: "pp6" },
    ];
    const added = [
      { week: "2026-11-23", row: "xp4" },
      { week: "2026-12-14", row: "xp1" },
      { week: "2026-12-14", row: "xp3" },
      { week: "2027-03-01", row: "xp2" },
    ];
    expect(mergeByWeek(code, added)).toEqual(["xp4", "pp1", "pp2", "pp3", "pp4", "xp1", "xp3", "pp5", "pp6", "xp2"]);
    expect(mergeByWeek(code, [])).toEqual(code.map((c) => c.row));
    const reading = readingView(c, empty, "2026-12-06", added0()).find((card) => card.key === "papers")!.rows.map((r) => r.id);
    const at = reading.indexOf("xp1");
    expect(reading[at - 1]).toBe("pp4");
    expect(reading[at - 2]).toBe("pp3");
  });

  it("shares the Reading meta builders with the Preview", () => {
    expect(paperMeta({ by: "Example and Sample, 2024", core: true, week: "2026-12-07" }, "2026-12-09")).toBe("Example and Sample, 2024 · Core · This week");
    expect(paperMeta({ by: "", core: false, week: "2026-12-07" }, "2026-12-20")).toBe("Optional");
    expect(bookMeta({ by: "Sam Example", core: false })).toBe("Sam Example · Optional");
  });
});

describe("notifications (design spec 11.6)", () => {
  it("badge figures: 1 to 9, then 9+, nothing at 0", () => {
    expect(badgeLabel(0)).toBeNull();
    expect(badgeLabel(-1)).toBeNull();
    expect(badgeLabel(1)).toBe("1");
    expect(badgeLabel(9)).toBe("9");
    expect(badgeLabel(10)).toBe("9+");
    expect(badgeLabel(20)).toBe("9+");
  });

  it("dates in IST days", () => {
    const today = "2026-12-05";
    expect(notificationDay("2026-12-05T03:30:00.000Z", today)).toBe("Today");
    // 23:00 IST on 4 Dec.
    expect(notificationDay("2026-12-04T17:30:00.000Z", today)).toBe("Yesterday");
    // 00:30 IST on 5 Dec is 19:00 UTC on 4 Dec: still today in India.
    expect(notificationDay("2026-12-04T19:00:00.000Z", today)).toBe("Today");
    expect(notificationDay("2026-12-03T06:00:00.000Z", today)).toBe("2 days ago");
    expect(notificationDay("2026-11-29T06:00:00.000Z", today)).toBe("6 days ago");
    expect(notificationDay("2026-11-28T06:00:00.000Z", today)).toBe("Sat 28 Nov");
    expect(notificationDay("2025-11-30T06:00:00.000Z", today)).toBe("Sun 30 Nov 2025");
  });

  it("links to a resource open its task's list first", () => {
    expect(resourceTaskOf("item-xr2-3-1")).toBe("l2-3");
    expect(resourceTaskOf("item-r1-2-13")).toBe("l1-2");
    expect(resourceTaskOf("item-xp3")).toBeNull();
    expect(resourceTaskOf("item-l2-3")).toBeNull();
    expect(resourceTaskOf("item-r0-1-1")).toBeNull();
  });

  it("links to a lab open its task's Labs group first (M20)", () => {
    expect(labTaskOf("item-lb2-5-1")).toBe("l2-5");
    expect(labTaskOf("item-lb10-12-3")).toBe("l10-12");
    // The retired two-part id, a task, a resource and malformed ids are not labs.
    for (const id of ["item-lb2-5", "item-l2-5", "item-r2-5-1", "item-lb0-1-1", "item-lb2-5-0", "lb2-5-1"]) expect(labTaskOf(id), id).toBeNull();
    // A lab is never taken for a resource.
    expect(resourceTaskOf("item-lb2-5-1")).toBeNull();
  });

  it("links to a Scaler class open its module first (M9)", () => {
    expect(scalerModuleOf("item-s3-2")).toBe(3);
    expect(scalerModuleOf("item-s14-10")).toBe(14);
    expect(scalerModuleOf("item-s0-1")).toBeNull();
    expect(scalerModuleOf("item-r1-2-3")).toBeNull();
    expect(scalerModuleOf("s3-2")).toBeNull();
  });
});

describe("in the person's time zone (M5c)", () => {
  // Published 1 Dec 2026, 20:00 UTC: 2 Dec in India and Tokyo, still 1 Dec in New York.
  const published = "2026-12-01T20:00:00.000Z";

  it("the New chip counts days in the zone", () => {
    // New for NEW_FOR_DAYS (14) days from the day it was published, in the person's zone.
    expect(isNewOnDay(published, "2026-12-15")).toBe(true);
    expect(isNewOnDay(published, "2026-12-15", "America/New_York")).toBe(false);
    expect(isNewOnDay(published, "2026-12-01", "America/New_York")).toBe(true);
    expect(isNewOnDay(published, "2026-12-01", "Asia/Tokyo")).toBe(false);
  });

  it("Notifications' Today and Yesterday count days in the zone", () => {
    expect(notificationDay(published, "2026-12-02")).toBe("Today");
    expect(notificationDay(published, "2026-12-02", "America/New_York")).toBe("Yesterday");
    expect(notificationDay(published, "2026-12-02", "Europe/London")).toBe("Yesterday");
    expect(notificationDay(published, "2026-12-02", "Asia/Tokyo")).toBe("Today");
  });
});

describe("the Content list (design spec 11.3)", () => {
  const task = { id: "l2-1", title: "Embeddings and vector databases", phase: 2, n: 1 };

  it("shows the link's host without www.", () => {
    expect(hostOf("https://www.example.com/a?b=1")).toBe("example.com");
    expect(hostOf("https://arxiv.org/abs/1")).toBe("arxiv.org");
    expect(hostOf("not a link")).toBe("");
  });

  it("says where an item belongs, without ids", () => {
    expect(contentWhere({ kind: "paper", week: "2026-12-07", taskId: null }, undefined)).toEqual({ main: "Week of 7 Dec", sub: "Reading" });
    expect(contentWhere({ kind: "book", week: null, taskId: null }, undefined)).toEqual({ main: "Books", sub: "Reading" });
    expect(contentWhere({ kind: "resource", week: null, taskId: "l2-1" }, task)).toEqual({ main: "Embeddings and vector databases", sub: "Roadmap · Phase 2, task 1" });
    expect(fixedTaskLabel(task)).toBe("Phase 2, task 1: Embeddings and vector databases");
    expect(taskNumber("l4-11")).toBe(11);
  });

  it("announces how many are shown", () => {
    expect(itemsShown(1, false)).toBe("1 item shown");
    expect(itemsShown(12, false)).toBe("12 items shown");
    expect(itemsShown(50, true)).toBe("50 or more items shown");
  });
});

describe("the add and edit form (design spec 11.4)", () => {
  const resource: ContentFormValues = {
    ...EMPTY_FORM,
    kind: "resource",
    taskId: "l2-1",
    title: "Example Guide to Evals",
    url: "https://example.com/guide",
    resourceType: "article",
    level: "beginner",
  };

  it("a draft needs the kind, its place, a title and a link (and type and level for resources)", () => {
    expect(formProblems(EMPTY_FORM, "draft")).toEqual({ kind: "Choose paper, book or learning resource.", title: "Add a title.", url: "Add the link." });
    expect(formProblems({ ...EMPTY_FORM, kind: "paper" }, "draft")).toMatchObject({ week: "Choose the Monday of the reading week." });
    expect(formProblems({ ...EMPTY_FORM, kind: "resource" }, "draft")).toMatchObject({
      taskId: "Choose the roadmap task it belongs to.",
      resourceType: "Choose the type: video, article, docs, course or interactive.",
      level: "Choose the level: beginner or intermediate.",
    });
    expect(formProblems(resource, "draft")).toEqual({});
  });

  it("says the same as the server when publishing finds something missing", () => {
    for (const kind of ["paper", "book", "resource"] as const) {
      const empty = { ...EMPTY_FORM, kind };
      const server = (d: { by: string; why: string; length: string }) => publishProblem({ kind, ...d })?.message;
      expect(fieldProblem("by", empty, { required: true, publish: true })).toBe(server({ by: "", why: "x", length: "x" }));
      expect(fieldProblem("why", empty, { required: true, publish: true })).toBe(server({ by: "x", why: "", length: "x" }));
    }
    expect(fieldProblem("length", { ...EMPTY_FORM, kind: "resource" }, { required: true, publish: true })).toBe(
      publishProblem({ kind: "resource", by: "x", why: "x", length: "" })?.message,
    );
  });

  it("publishing also needs By, the length (resources) and Why, in the words for the kind", () => {
    expect(formProblems(resource, "publish")).toEqual({
      by: "Add who made it.",
      length: "Add the length, such as 25 min.",
      why: "Add a sentence on why it's worth it.",
    });
    const paper: ContentFormValues = { ...EMPTY_FORM, kind: "paper", week: "2026-12-07", title: "T", url: "https://example.com/p" };
    expect(formProblems(paper, "publish").by).toBe("Add the authors and year.");
    expect(formProblems({ ...paper, kind: "book", week: "" }, "publish").by).toBe("Add the author or publisher.");
    // No length for papers and books.
    expect(formProblems(paper, "publish").length).toBeUndefined();
  });

  it("measures lengths as the server stores them and says how long the text is", () => {
    const long = { ...resource, title: "x".repeat(214), by: "b".repeat(131), why: "w".repeat(640), length: "l".repeat(41) };
    expect(fieldProblem("title", long, { required: false, publish: false })).toBe("Titles can be up to 200 characters. This has 214.");
    expect(fieldProblem("by", long, { required: false, publish: false })).toBe("“By” can be up to 120 characters. This has 131.");
    expect(fieldProblem("why", long, { required: false, publish: false })).toBe("“Why it's worth it” can be up to 600 characters. This has 640.");
    expect(fieldProblem("length", long, { required: false, publish: false })).toBe("The length can be up to 40 characters.");
    // Runs of spaces count once and the ends are trimmed, as the server does.
    expect(fieldProblem("title", { ...resource, title: `  ${"x".repeat(100)}     ${"y".repeat(99)}  ` }, { required: true, publish: false })).toBeNull();
    expect(characterCount("Made  up  reason ", 600)).toBe("14 of 600 characters");
    // Direction controls are dropped on save (lib/content-items.ts oneLine), so they don't count either.
    expect(fieldProblem("title", { ...resource, title: `${"x".repeat(200)}\u202e` }, { required: true, publish: false })).toBeNull();
    expect(characterCount("Made up\u2066 reason", 600)).toBe("14 of 600 characters");
  });

  it("checks links with the server's rules", () => {
    const at = (url: string) => fieldProblem("url", { ...resource, url }, { required: true, publish: false });
    expect(at("")).toBe("Add the link.");
    expect(at("http://example.com")).toBe("Use a link that starts with https://");
    expect(at("example.com")).toBe("Use a link that starts with https://");
    expect(at("https://user:secret@example.com")).toBe("Links can't include a user name or password.");
    expect(at(`https://example.com/${"a".repeat(2000)}`)).toBe("Links can be up to 2,000 characters.");
    expect(at("https://example.com/?utm_source=x")).toBeNull();
  });

  it("leaves empty fields alone on blur ('required' shows only on submit)", () => {
    for (const field of ["title", "url", "by", "length", "why"] as const) {
      expect(fieldProblem(field, { ...resource, [field]: "" }, { required: false, publish: false })).toBeNull();
    }
  });

  it("focuses the first problem in form order and counts them", () => {
    expect(firstProblem({ why: "x", url: "y" })).toBe("url");
    expect(firstProblem({})).toBeNull();
    expect(problemsLine(2, "publish")).toBe("Fix the 2 problems above, then publish again.");
    expect(problemsLine(1, "save")).toBe("Fix the 1 problem above, then save again.");
  });

  it("sends only the fields that belong to the kind", () => {
    expect(formInput({ ...resource, week: "2026-12-07" })).toEqual({
      kind: "resource",
      taskId: "l2-1",
      title: "Example Guide to Evals",
      url: "https://example.com/guide",
      by: "",
      core: false,
      why: "",
      resourceType: "article",
      length: "",
      level: "beginner",
    });
    const paper = formInput({ ...EMPTY_FORM, kind: "paper", week: "2026-12-07", taskId: "l2-1", resourceType: "video", title: "T", url: "https://example.com" });
    expect(paper).toEqual({ kind: "paper", week: "2026-12-07", title: "T", url: "https://example.com", by: "", core: false, why: "" });
    expect(sameValues(resource, { ...resource })).toBe(true);
    expect(sameValues(resource, { ...resource, core: true })).toBe(false);
  });

  it("lists every Monday from the roadmap's first week to 26 weeks after the later of this week and its last week", () => {
    const weeks = weekOptions({ firstDay: "2026-11-24", lastDay: "2027-02-15", todayIso: "2026-12-05", counts: { "2026-11-30": 3, "2026-12-07": 2, "2026-12-28": 1 } });
    expect(weeks[0]).toEqual({ value: "2026-11-23", label: "Mon 23 Nov 2026" });
    expect(weeks.find((w) => w.value === "2026-11-30")?.label).toBe("Mon 30 Nov 2026 · 3 papers · this week");
    expect(weeks.find((w) => w.value === "2026-12-07")?.label).toBe("Mon 7 Dec 2026 · 2 papers");
    expect(weeks.find((w) => w.value === "2026-12-28")?.label).toBe("Mon 28 Dec 2026 · 1 paper");
    expect(weeks.find((w) => w.value === "2027-02-15")?.label).toBe("Mon 15 Feb 2027");
    expect(weeks.at(-1)?.value).toBe("2027-08-16");
    expect(weeks).toHaveLength(39);
    // Later than the roadmap: 26 weeks after this week.
    expect(weekOptions({ firstDay: "2026-11-24", lastDay: "2027-02-15", todayIso: "2027-06-02", counts: {} }).at(-1)?.value).toBe("2027-11-29");
    // A saved week outside the range is kept as an extra option.
    const kept = weekOptions({ firstDay: "2026-11-24", lastDay: "2027-02-15", todayIso: "2026-12-05", counts: {}, keep: "2026-11-02" });
    expect(kept[0].value).toBe("2026-11-02");
  });

  it("says what the chosen task already has", () => {
    expect(taskContextLine({ resources: 11, core: 4, nextIndex: 12 })).toBe("This task has 11 learning resources, 4 of them core. This one becomes number 12.");
    expect(taskContextLine({ resources: 0, core: 0, nextIndex: 1 })).toBe("This task has no learning resources yet. This one starts its list.");
    expect(taskContextLine({ resources: 5, core: 0, nextIndex: 6 })).toBe("This task has 5 learning resources. This one becomes number 6.");
    expect(taskContextLine({ resources: 1, core: 1, nextIndex: 2 })).toBe("This task has 1 learning resource, and it's core. This one becomes number 2.");
  });

  it("words the duplicate-link warning with one match and where it lives", () => {
    const code: DuplicateMatch = {
      source: "code",
      id: "r2-1-1",
      title: "Example Docs",
      location: { label: "Phase 2 · Embeddings and vector databases", taskId: "l2-1", taskTitle: "Embeddings and vector databases" },
    };
    const paper: DuplicateMatch = { source: "code", id: "pp3", title: "Example Paper", location: { label: "Week of 7 Dec", week: "2026-12-07" } };
    const book: DuplicateMatch = { source: "code", id: "bk1", title: "Example Book", location: { label: "Books" } };
    const draft: DuplicateMatch = { source: "item", id: "xp2", title: "Example Draft", location: { label: "Draft" }, status: "draft" };
    expect(duplicateSentence([])).toBeNull();
    expect(duplicateSentence([code])).toBe("This link is already in the app: “Example Docs”, under “Embeddings and vector databases” on the Roadmap. You can still save it.");
    expect(duplicateSentence([paper])).toBe("This link is already in the app: “Example Paper”, on Reading, week of 7 Dec. You can still save it.");
    expect(duplicateSentence([book, draft])).toBe("This link is already in the app: “Example Book”, on Reading, in Books, and 1 more place. You can still save it.");
    expect(duplicateSentence([draft, book, paper])).toBe("This link is already in the app: “Example Draft”, in Content, as a draft, and 2 more places. You can still save it.");
  });

  it("words the preview, the dialogs and the results", () => {
    expect(previewSub("paper", null, null)).toBe("How it will look in Research papers, on Reading.");
    expect(previewSub("book", null, null)).toBe("How it will look in Books, on Reading.");
    expect(previewSub("resource", "Embeddings and vector databases", 12)).toBe("How it will look under “Embeddings and vector databases”, as learning resource 12.");
    // v0.9.1: the notification on a line of its own.
    expect(publishBody("paper", "Example Paper", null, true)).toEqual({
      lead: "Everyone sees it on Reading and gets this notification:",
      notification: "New reading: Example Paper",
      core: null,
    });
    expect(publishBody("resource", "Example Guide", "Embeddings and vector databases", true)).toEqual({
      lead: "Everyone sees it under “Embeddings and vector databases” on the Roadmap and gets this notification:",
      notification: "New resource for Embeddings and vector databases: Example Guide",
      core: "It's core, so it counts in that task's core resources.",
    });
    expect(publishBody("resource", "Example Guide", "Embeddings and vector databases", false).core).toBeNull();
    expect(hideBody("published")).toBe("It disappears for everyone. Saved progress is kept.");
    expect(hideBody("draft")).toBe("Learners can't see drafts, so nothing changes for them. You can unhide it later.");
    expect(hideBody("hidden")).toBe("Learners can't see drafts, so nothing changes for them. You can unhide it later.");
    expect(weekLabel("2026-12-07")).toBe("Mon 7 Dec 2026");
    expect(hiddenLine("2026-12-06T05:00:00.000Z")).toBe("Hidden on 6 Dec 2026. Unhide it to make it a draft again, then publish it when it's ready.");
    expect(removedSentence(["utm_source", "utm_medium", "utm_source"])).toBe("Removed tracking parts from the link: utm_source, utm_medium.");
    expect(removedSentence([])).toBeNull();
    expect(withRemoved("Changes saved. Everyone sees them now.", ["fbclid"])).toBe("Changes saved. Everyone sees them now. Removed tracking parts from the link: fbclid.");
  });
});
