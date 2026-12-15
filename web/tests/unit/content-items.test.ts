// Admin-added content (M6a): the pure rules in lib/content-items.ts. Ids, the link cleaner, field
// and publish checks, the duplicate check, the shapes the pages get, the pickers' counts, and the
// admin wording. Made-up titles and example.com links only.
import { describe, expect, it } from "vitest";
import { LABS } from "@/content/labs";
import { COURSES } from "@/content/courses";
import type { TrackerContent } from "@/content/types";
import { trackerContent } from "@/content/tracker-data";
import { AUDIT_ACTIONS, AUDIT_FILTERS, PERMISSIONS } from "@/lib/access-types";
import { PERMISSION_COPY, auditSentence, sentenceText } from "@/lib/admin-format";
import {
  type ContentItem,
  EMPTY_PUBLISHED,
  NEW_FOR_DAYS,
  changedFields,
  exportedItem,
  cleanUrl,
  codeLinks,
  contentIdPrefix,
  contentItemHref,
  findDuplicates,
  groupPublished,
  isMondayIso,
  itemDraft,
  itemLocation,
  linkKey,
  nextContentId,
  notificationPrefix,
  parseContentId,
  pickerData,
  placeLabel,
  publishProblem,
  roadmapTasks,
  taskTitle,
  validateDraft,
} from "@/lib/content-items";
import { CONTENT_LIMITS, isContentItemId } from "@/lib/content-types";
import { itemKind, listItems } from "@/lib/ids";

const TASK_IDS = new Set(roadmapTasks(trackerContent).map((t) => t.id));
const PAPER = { kind: "paper", week: "2026-12-07", title: "A made-up paper", url: "https://example.com/paper", by: "Example Author, 2026", why: "A made-up reason.", core: true };
const RESOURCE = {
  kind: "resource",
  taskId: "l1-1",
  title: "A made-up video",
  url: "https://example.com/video",
  by: "Example Channel",
  resourceType: "video",
  length: "20 min",
  level: "beginner",
  core: false,
  why: "A made-up reason.",
};

function item(over: Partial<ContentItem>): ContentItem {
  return {
    id: "xp1",
    kind: "paper",
    taskId: null,
    week: "2026-12-07",
    title: "A made-up paper",
    url: "https://example.com/paper",
    by: "Example Author",
    resourceType: null,
    length: "",
    level: null,
    core: false,
    why: "A made-up reason.",
    status: "published",
    createdBy: null,
    createdAt: "2026-12-01T00:00:00.000Z",
    updatedAt: "2026-12-01T00:00:00.000Z",
    publishedAt: "2026-12-01T00:00:00.000Z",
    ...over,
  };
}

describe("ids", () => {
  it("are xp{n}, xb{n} and xr{phase}-{task}-{n}, and never look like a code id", () => {
    for (const id of ["xp1", "xb12", "xr1-2-1", "xr10-3-27"]) expect(isContentItemId(id)).toBe(true);
    for (const id of ["xp0", "xp01", "xr1-2", "xr0-1-1", "xq1", "pp1", "r1-1-1", "x", "xp1 ", "XP1", "xp" + "9".repeat(70)]) expect(isContentItemId(id)).toBe(false);
    expect(isContentItemId(42)).toBe(false);
    // No code id starts with "x".
    for (const ref of listItems(trackerContent, COURSES, LABS)) expect(isContentItemId(ref.id)).toBe(false);
  });

  it("number papers and books on their own, and resources per task, starting at 1", () => {
    expect(contentIdPrefix("paper", null)).toBe("xp");
    expect(contentIdPrefix("book", null)).toBe("xb");
    expect(contentIdPrefix("resource", "l3-4")).toBe("xr3-4-");
    expect(() => contentIdPrefix("resource", null)).toThrow();
    expect(() => contentIdPrefix("resource", "p1-1")).toThrow();
    const taken = ["xp1", "xp2", "xb1", "xr1-1-1", "xr1-1-2", "xr1-10-5", "xr2-1-9"];
    expect(nextContentId("paper", null, taken)).toBe("xp3");
    expect(nextContentId("book", null, taken)).toBe("xb2");
    expect(nextContentId("resource", "l1-1", taken)).toBe("xr1-1-3");
    expect(nextContentId("resource", "l1-10", taken)).toBe("xr1-10-6");
    expect(nextContentId("resource", "l1-2", taken)).toBe("xr1-2-1");
    expect(nextContentId("paper", null, [])).toBe("xp1");
    // The highest number counts, so a gap is never filled (ids are never reused).
    expect(nextContentId("paper", null, ["xp5"])).toBe("xp6");
  });

  it("can be read back", () => {
    expect(parseContentId("xp7")).toEqual({ kind: "paper", taskId: null, n: 7 });
    expect(parseContentId("xb2")).toEqual({ kind: "book", taskId: null, n: 2 });
    expect(parseContentId("xr4-10-3")).toEqual({ kind: "resource", taskId: "l4-10", n: 3 });
    expect(parseContentId("pp1")).toBeNull();
  });

  it("count in Insights like code items: xr… as resources, xp… and xb… as reading", () => {
    expect(itemKind("xr1-1-1")).toBe("resources");
    expect(itemKind("xp3")).toBe("reading");
    expect(itemKind("xb1")).toBe("reading");
    expect(itemKind("xq1")).toBeNull();
    expect(itemKind("xr1-1")).toBeNull();
  });
});

describe("cleanUrl", () => {
  it("keeps https links and removes utm_*, fbclid, gclid and ref, keeping the rest exactly", () => {
    expect(cleanUrl(" https://example.com/a?id=7&utm_source=news&UTM_Medium=x&fbclid=abc&gclid=1&ref=hn&q=a%20b#part ")).toEqual({
      ok: true,
      url: "https://example.com/a?id=7&q=a%20b#part",
      removed: ["utm_source", "UTM_Medium", "fbclid", "gclid", "ref"],
    });
    expect(cleanUrl("https://example.com/a?utm_source=x")).toEqual({ ok: true, url: "https://example.com/a", removed: ["utm_source"] });
    expect(cleanUrl("https://example.com/a?utm%5Fsource=x&keep=1")).toEqual({ ok: true, url: "https://example.com/a?keep=1", removed: ["utm_source"] });
    // "referrer" and "reference" are not "ref".
    expect(cleanUrl("https://example.com/?reference=1")).toMatchObject({ ok: true, url: "https://example.com/?reference=1", removed: [] });
    expect(cleanUrl("HTTPS://Example.COM/Path")).toMatchObject({ ok: true, url: "https://example.com/Path" });
  });

  it("refuses anything that isn't an https web address", () => {
    for (const bad of ["http://example.com", "javascript:alert(1)", "ftp://example.com", "example.com", "https://", "https://exa mple.com", "https://user:pw@example.com/"]) {
      expect(cleanUrl(bad).ok).toBe(false);
    }
    expect(cleanUrl("")).toEqual({ ok: false, message: "Add the link." });
    expect(cleanUrl(null).ok).toBe(false);
    expect(cleanUrl(`https://example.com/${"a".repeat(CONTENT_LIMITS.url)}`)).toEqual({ ok: false, message: "Links can be up to 2,000 characters." });
  });
});

describe("validateDraft", () => {
  it("accepts a paper, a book and a resource, tidying text and the link", () => {
    const paper = validateDraft({ ...PAPER, title: "  A   made-up\npaper ", url: "https://example.com/paper?utm_campaign=x" }, TASK_IDS);
    expect(paper).toEqual({
      ok: true,
      removedParams: ["utm_campaign"],
      draft: { kind: "paper", taskId: null, week: "2026-12-07", title: "A made-up paper", url: "https://example.com/paper", by: "Example Author, 2026", resourceType: null, length: "", level: null, core: true, why: "A made-up reason." },
    });
    const book = validateDraft({ kind: "book", title: "A made-up book", url: "https://example.com/book", week: "2026-12-07", taskId: "l1-1", resourceType: "video" }, TASK_IDS);
    // Fields that don't belong to books are cleared; "by" and "why" may wait until publishing.
    expect(book).toMatchObject({ ok: true, draft: { kind: "book", week: null, taskId: null, resourceType: null, by: "", why: "", core: false } });
    expect(validateDraft(RESOURCE, TASK_IDS)).toMatchObject({ ok: true, draft: { kind: "resource", taskId: "l1-1", week: null, resourceType: "video", level: "beginner", length: "20 min" } });
  });

  it.each([
    ["no kind", { ...PAPER, kind: "video" }, "kind"],
    ["not an object", "paper", "kind"],
    ["a paper without a week", { ...PAPER, week: undefined }, "week"],
    ["a week that isn't a Monday", { ...PAPER, week: "2026-12-08" }, "week"],
    ["a week that isn't a date", { ...PAPER, week: "2026-02-30" }, "week"],
    ["a resource without a task", { ...RESOURCE, taskId: undefined }, "taskId"],
    ["a task the roadmap doesn't have", { ...RESOURCE, taskId: "l99-1" }, "taskId"],
    ["a resource without a type", { ...RESOURCE, resourceType: "podcast" }, "resourceType"],
    ["a resource without a level", { ...RESOURCE, level: "expert" }, "level"],
    ["an empty title", { ...PAPER, title: "   " }, "title"],
    ["a title over 200 characters", { ...PAPER, title: "a".repeat(201) }, "title"],
    ["an http link", { ...PAPER, url: "http://example.com" }, "url"],
    ["a by over 120 characters", { ...PAPER, by: "b".repeat(121) }, "by"],
    ["a why over 600 characters", { ...PAPER, why: "w".repeat(601) }, "why"],
    ["a length over 40 characters", { ...RESOURCE, length: "l".repeat(41) }, "length"],
    ["core that isn't true or false", { ...PAPER, core: "yes" }, "core"],
    ["a by that isn't text", { ...PAPER, by: 5 }, "by"],
  ])("refuses %s, naming the field", (_label, input, field) => {
    const result = validateDraft(input, TASK_IDS);
    expect(result).toMatchObject({ ok: false, field });
    if (!result.ok) expect(result.message.length).toBeGreaterThan(5);
  });

  it("accepts the limits exactly", () => {
    expect(validateDraft({ ...PAPER, title: "t".repeat(200), by: "b".repeat(120), why: "w".repeat(600) }, TASK_IDS).ok).toBe(true);
  });

  it("knows Mondays", () => {
    expect(isMondayIso("2026-12-07")).toBe(true);
    expect(isMondayIso("2026-12-06")).toBe(false);
    expect(isMondayIso("2026-12-7")).toBe(false);
    expect(isMondayIso(null)).toBe(false);
  });

  it("lists the fields an edit changed", () => {
    const before = itemDraft(item({}));
    expect(changedFields(before, before)).toEqual([]);
    expect(changedFields(before, { ...before, title: "New made-up title", core: true })).toEqual(["title", "core"]);
  });
});

describe("publishProblem: what publishing needs beyond a draft", () => {
  it("needs by and why, and the length for resources, in the design spec's words (11.4)", () => {
    expect(publishProblem({ kind: "paper", by: "Someone", why: "Because.", length: "" })).toBeNull();
    expect(publishProblem({ kind: "paper", by: " ", why: "Because.", length: "" })).toEqual({ field: "by", message: "Add the authors and year." });
    expect(publishProblem({ kind: "book", by: "", why: "Because.", length: "" })).toEqual({ field: "by", message: "Add the author or publisher." });
    expect(publishProblem({ kind: "resource", by: "", why: "Because.", length: "5 min" })).toEqual({ field: "by", message: "Add who made it." });
    expect(publishProblem({ kind: "book", by: "Someone", why: "", length: "" })).toEqual({ field: "why", message: "Add a sentence on why it's worth it." });
    expect(publishProblem({ kind: "resource", by: "Someone", why: "Because.", length: "" })).toEqual({ field: "length", message: "Add the length, such as 25 min." });
    expect(publishProblem({ kind: "resource", by: "Someone", why: "Because.", length: "5 min" })).toBeNull();
  });
});

describe("the duplicate check", () => {
  const code = codeLinks(trackerContent, COURSES);
  const firstPaper = trackerContent.papers[0];
  const firstBook = trackerContent.books[0];

  it("compares links on host, path and query, ignoring www, case, a trailing slash, tracking and #fragments", () => {
    expect(linkKey("https://www.Example.com/a/?utm_source=x#top")).toBe(linkKey("http://example.com/a"));
    expect(linkKey("https://example.com/a?id=1")).not.toBe(linkKey("https://example.com/a?id=2"));
    expect(linkKey("not a link")).toBeNull();
  });

  it("finds code content with its place, and live items (never hidden ones, never the item itself)", () => {
    const items = [
      { id: "xp1", title: "Draft twin", url: `${firstPaper.url}?utm_source=x`, kind: "paper" as const, taskId: null, week: "2026-12-07", status: "draft" as const },
      { id: "xr1-1-1", title: "Published twin", url: firstPaper.url, kind: "resource" as const, taskId: "l1-1", week: null, status: "published" as const },
      { id: "xb1", title: "Hidden twin", url: firstPaper.url, kind: "book" as const, taskId: null, week: null, status: "hidden" as const },
    ];
    const matches = findDuplicates(firstPaper.url, code, items, trackerContent, "xp9");
    expect(matches[0]).toEqual({ source: "code", id: "pp1", title: firstPaper.title, location: { label: expect.stringMatching(/^Week of /), week: firstPaper.week } });
    expect(matches.slice(1)).toEqual([
      { source: "item", id: "xp1", title: "Draft twin", status: "draft", location: { label: "Draft" } },
      {
        source: "item",
        id: "xr1-1-1",
        title: "Published twin",
        status: "published",
        location: { label: `Phase 1 · ${taskTitle(trackerContent, "l1-1")}`, taskId: "l1-1", taskTitle: taskTitle(trackerContent, "l1-1") },
      },
    ]);
    expect(findDuplicates(firstPaper.url, code, items, trackerContent, "xp1").map((m) => m.id)).not.toContain("xp1");
    expect(findDuplicates(firstBook.url, code, [], trackerContent)).toEqual([{ source: "code", id: "bk1", title: firstBook.title, location: { label: "Books" } }]);
    expect(findDuplicates("https://example.com/nothing-like-it", code, items, trackerContent)).toEqual([]);
  });

  it("gives code resources their task, and courses their page", () => {
    const [taskId, group] = Object.entries(trackerContent.resources)[0];
    const match = findDuplicates(group.items[0].url, code, [], trackerContent).find((m) => m.id === `r${taskId.slice(1)}-1`);
    expect(match?.location).toMatchObject({ taskId, taskTitle: taskTitle(trackerContent, taskId) });
    expect(findDuplicates(COURSES[0].url, code, [], trackerContent).find((m) => m.id === "cr1")?.location).toEqual({ label: "Courses & badges" });
  });

  it("places items: drafts as Draft, then where they show", () => {
    expect(itemLocation({ kind: "paper", taskId: null, week: "2026-12-07", status: "draft" }, trackerContent)).toEqual({ label: "Draft" });
    expect(itemLocation({ kind: "book", taskId: null, week: null, status: "published" }, trackerContent)).toEqual({ label: "Books" });
    expect(placeLabel({ kind: "paper", taskId: null, week: "2026-12-07" }, trackerContent)).toBe("Reading · Week of 7 Dec");
    expect(placeLabel({ kind: "book", taskId: null, week: null }, trackerContent)).toBe("Reading · Books");
    expect(placeLabel({ kind: "resource", taskId: "l1-1", week: null }, trackerContent)).toBe(`Phase 1 · ${taskTitle(trackerContent, "l1-1")}`);
  });
});

describe("what the pages get", () => {
  it("groups published items after the code items' order rules, leaving out drafts and hidden ones", () => {
    const grouped = groupPublished([
      item({ id: "xp2", week: "2026-12-14", publishedAt: "2026-12-01T00:00:00.000Z" }),
      item({ id: "xp1", week: "2026-12-07", publishedAt: "2026-12-03T00:00:00.000Z" }),
      item({ id: "xp3", status: "draft", publishedAt: null }),
      item({ id: "xb1", kind: "book", week: null }),
      item({ id: "xb2", kind: "book", week: null, status: "hidden" }),
      item({ id: "xr1-1-2", kind: "resource", week: null, taskId: "l1-1", resourceType: "docs", level: "intermediate", length: "1 h", core: true, publishedAt: "2026-12-02T00:00:00.000Z" }),
      item({ id: "xr1-1-1", kind: "resource", week: null, taskId: "l1-1", resourceType: "video", level: "beginner", length: "5 min", publishedAt: "2026-12-01T00:00:00.000Z" }),
    ]);
    expect(grouped.papers.map((p) => p.id)).toEqual(["xp1", "xp2"]);
    expect(grouped.papers[0]).toEqual({ id: "xp1", publishedAt: "2026-12-03T00:00:00.000Z", week: "2026-12-07", core: false, title: "A made-up paper", url: "https://example.com/paper", by: "Example Author", why: "A made-up reason." });
    expect(grouped.books.map((b) => b.id)).toEqual(["xb1"]);
    expect(grouped.resources["l1-1"].map((r) => r.id)).toEqual(["xr1-1-1", "xr1-1-2"]);
    expect(grouped.resources["l1-1"][1]).toMatchObject({ type: "docs", level: "intermediate", length: "1 h", core: true, taskId: "l1-1" });
    expect(grouped.ids.sort()).toEqual(["xb1", "xp1", "xp2", "xr1-1-1", "xr1-1-2"]);
    expect(groupPublished([])).toEqual(EMPTY_PUBLISHED);
  });

  it("keeps items new for 14 days (the front end's isNewOnDay counts them)", () => {
    expect(NEW_FOR_DAYS).toBe(14);
  });

  it("gives the Claude export public fields only, with the task or week where they belong", () => {
    const resource = item({ id: "xr1-1-1", kind: "resource", week: null, taskId: "l1-1", resourceType: "video", level: "beginner", length: "5 min", core: true, createdBy: "someone" });
    expect(exportedItem(resource)).toEqual({ id: "xr1-1-1", kind: "resource", title: "A made-up paper", url: "https://example.com/paper", by: "Example Author", core: true, taskId: "l1-1" });
    expect(exportedItem(item({}))).toEqual({ id: "xp1", kind: "paper", title: "A made-up paper", url: "https://example.com/paper", by: "Example Author", core: false, week: "2026-12-07" });
    expect(exportedItem(item({ id: "xb1", kind: "book", week: null }))).not.toHaveProperty("week");
  });

  it("words notifications and links them to the item's row", () => {
    expect(notificationPrefix("paper", null)).toBe("New reading: ");
    expect(notificationPrefix("book", null)).toBe("New reading: ");
    expect(notificationPrefix("resource", "Embeddings")).toBe("New resource for Embeddings: ");
    expect(contentItemHref({ id: "xp3", kind: "paper" })).toBe("/reading#item-xp3");
    expect(contentItemHref({ id: "xr1-2-1", kind: "resource" })).toBe("/roadmap#item-xr1-2-1");
  });
});

describe("the form's pickers", () => {
  it("count papers per week and, per task, resources, core ones and the next number; hidden items don't count", () => {
    const [taskId, group] = Object.entries((trackerContent as TrackerContent).resources)[0];
    const firstWeek = trackerContent.papers[0].week;
    const codePapers = trackerContent.papers.filter((p) => p.week === firstWeek).length;
    const data = pickerData(trackerContent, [
      { kind: "paper", taskId: null, week: firstWeek, status: "published", core: true },
      { kind: "paper", taskId: null, week: firstWeek, status: "draft", core: true },
      { kind: "paper", taskId: null, week: firstWeek, status: "hidden", core: true },
      { kind: "paper", taskId: null, week: "2030-01-07", status: "draft", core: false },
      { kind: "resource", taskId, week: null, status: "published", core: true },
      { kind: "resource", taskId, week: null, status: "draft", core: true },
      { kind: "resource", taskId, week: null, status: "hidden", core: true },
    ]);
    expect(data.weeks.find((w) => w.week === firstWeek)).toEqual({ week: firstWeek, papers: codePapers + 1, drafts: 1 });
    expect(data.weeks.at(-1)).toEqual({ week: "2030-01-07", papers: 0, drafts: 1 });
    const task = data.tasks.find((t) => t.id === taskId);
    const core = group.items.filter((r) => r.core).length;
    expect(task).toMatchObject({ resources: group.items.length + 1, core: core + 1, nextIndex: group.items.length + 2, drafts: 1 });
    expect(data.tasks).toHaveLength(roadmapTasks(trackerContent).length);
    expect(data.tasks[0]).toMatchObject({ id: "l1-1", phase: 1, label: `Phase 1 · ${trackerContent.phases[0].tasks[0][0]}` });
  });
});

describe("admin wording", () => {
  it("names the new permission", () => {
    expect(PERMISSIONS).toContain("content.manage");
    expect(PERMISSION_COPY["content.manage"]).toEqual({ label: "Manage content", description: "Add, edit, publish and hide reading and learning resources." });
  });

  it("has a sentence and a filter for every content action, never naming a person", () => {
    const actions = ["content_added", "content_updated", "content_published", "content_hidden", "content_unhidden"] as const;
    for (const a of actions) expect(AUDIT_ACTIONS).toContain(a);
    // M6c: the suggestion actions show under the same Content filter.
    expect(AUDIT_FILTERS.content).toEqual([...actions, "suggestion_accepted", "suggestion_declined"]);
    const details = { itemId: "xp1", kind: "paper", title: "A made-up paper" };
    const say = (action: (typeof actions)[number], d: Record<string, unknown> = details) => sentenceText(auditSentence({ action, target: null, targetDeleted: false, details: d }));
    expect(say("content_added")).toBe("Added the paper “A made-up paper” as a draft.");
    expect(say("content_updated")).toBe("Edited the paper “A made-up paper”.");
    expect(say("content_published")).toBe("Published the paper “A made-up paper”.");
    expect(say("content_hidden", { ...details, kind: "resource" })).toBe("Hid the learning resource “A made-up paper”.");
    expect(say("content_unhidden", { ...details, kind: "book" })).toBe("Unhid the book “A made-up paper”, back to a draft.");
    expect(say("content_published", {})).toBe("Published the item.");
  });
});
