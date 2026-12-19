// Learner suggestions (M6c, design spec 11.14): what the /suggest page, the admin Suggestions view,
// the Content tab count and the add form from a suggestion say and show. Made-up data only.
import { describe, expect, it } from "vitest";
import {
  SUGGEST_COPY,
  adminKindLine,
  adminSuggestionChip,
  atSuggestionLimit,
  declineBody,
  declinedBanner,
  decidedLine,
  emptySuggestValues,
  firstSuggestProblem,
  focusAfterDecline,
  focusAfterWithdraw,
  fromSuggestionText,
  isSuggestField,
  myKindLine,
  outcomeOf,
  sendProblemsLine,
  sentLine,
  suggestBackLink,
  suggestByHint,
  suggestFieldProblem,
  suggestInput,
  suggestProblems,
  suggestTaskHref,
  suggestionChip,
  suggestionCountShown,
  tabCountWords,
  waitingCount,
} from "@/lib/suggest-view";
import { formatIstDate } from "@/lib/admin-format";
import type { MySuggestion } from "@/lib/suggestions";

const valid = { kind: "book" as const, taskId: "", title: "Example Book", url: "https://example.com/book", by: "", why: "A clear made-up reason." };

function mine(over: Partial<MySuggestion> = {}): MySuggestion {
  return {
    id: "00000000-0000-4000-8000-000000000001",
    kind: "paper",
    taskId: null,
    taskTitle: null,
    title: "Example Paper",
    url: "https://www.example.com/paper?id=1",
    by: "",
    why: "Made up.",
    status: "waiting",
    createdAt: "2026-12-04T08:35:00.000Z",
    decidedAt: null,
    item: null,
    ...over,
  };
}

describe("the Suggest form's field checks", () => {
  it("asks for what's missing only on Send, in the server's words", () => {
    const empty = emptySuggestValues(null);
    expect(suggestProblems(empty)).toEqual({
      kind: "Choose paper, book or learning resource.",
      title: "Add a title.",
      url: "Add the link.",
      why: "Add a sentence on why it's worth it.",
    });
    for (const field of ["kind", "title", "url", "why"] as const) expect(suggestFieldProblem(field, empty, { required: false })).toBeNull();
    expect(suggestProblems(valid)).toEqual({});
  });

  it("needs a task only for a learning resource", () => {
    expect(suggestFieldProblem("taskId", { ...valid, kind: "resource" }, { required: true })).toBe("Choose the roadmap task it helps with.");
    expect(suggestFieldProblem("taskId", { ...valid, kind: "resource", taskId: "l2-3" }, { required: true })).toBeNull();
    expect(suggestFieldProblem("taskId", valid, { required: true })).toBeNull();
  });

  it("says how long text is over its limit, also on blur", () => {
    expect(suggestFieldProblem("title", { ...valid, title: "x".repeat(214) }, { required: false })).toBe("Titles can be up to 200 characters. This has 214.");
    expect(suggestFieldProblem("by", { ...valid, by: "x".repeat(131) }, { required: false })).toBe("“By” can be up to 120 characters. This has 131.");
    expect(suggestFieldProblem("why", { ...valid, why: "x".repeat(640) }, { required: false })).toBe("“Why it's worth it” can be up to 600 characters. This has 640.");
    // Measured as the server stores it: one line, spaces squashed.
    expect(suggestFieldProblem("title", { ...valid, title: `  ${"x".repeat(200)}  ` }, { required: true })).toBeNull();
  });

  it("checks links as the server does", () => {
    expect(suggestFieldProblem("url", { ...valid, url: "http://example.com" }, { required: false })).toBe("Use a link that starts with https://");
    expect(suggestFieldProblem("url", { ...valid, url: "https://user:pw@example.com" }, { required: false })).toBe("Links can't include a user name or password.");
    expect(suggestFieldProblem("url", { ...valid, url: `https://example.com/${"a".repeat(2000)}` }, { required: false })).toBe("Links can be up to 2,000 characters.");
    expect(suggestFieldProblem("url", { ...valid, url: "https://example.com/?utm_source=x" }, { required: false })).toBeNull();
  });

  it("focuses the first problem in form order and counts them", () => {
    expect(firstSuggestProblem({ why: "a", url: "b" })).toBe("url");
    expect(firstSuggestProblem({})).toBeNull();
    expect(sendProblemsLine(1)).toBe("Fix the 1 problem above, then send again.");
    expect(sendProblemsLine(2)).toBe("Fix the 2 problems above, then send again.");
    expect(isSuggestField("url")).toBe(true);
    expect(isSuggestField("week")).toBe(false);
    expect(isSuggestField(undefined)).toBe(false);
  });

  it("preselects the task from the address, and sends the task only for resources", () => {
    expect(emptySuggestValues("l2-3")).toMatchObject({ kind: "resource", taskId: "l2-3" });
    expect(emptySuggestValues(null)).toMatchObject({ kind: "", taskId: "" });
    expect(suggestInput({ ...valid, taskId: "l2-3" }).taskId).toBeNull();
    expect(suggestInput({ ...valid, kind: "resource", taskId: "l2-3" }).taskId).toBe("l2-3");
  });

  it("words the By hint by kind", () => {
    expect(suggestByHint("")).toBe("Who made it.");
    expect(suggestByHint("paper")).toBe("Authors and year, for example “Example and Sample, 2024”.");
    expect(suggestByHint("book")).toBe("Author or publisher, for example “Sam Example”.");
    expect(suggestByHint("resource")).toBe("Who made it, for example “Example Labs”.");
  });
});

describe("Your suggestions", () => {
  it("shows the limit line at 5 waiting", () => {
    const four = Array.from({ length: 4 }, () => mine());
    expect(waitingCount(four)).toBe(4);
    expect(atSuggestionLimit(four)).toBe(false);
    expect(atSuggestionLimit([...four, mine()])).toBe(true);
    expect(atSuggestionLimit([...four, mine({ status: "withdrawn" })])).toBe(false);
    expect(SUGGEST_COPY.limit).toBe("You have 5 suggestions waiting, the most at one time. Withdraw one below, or wait until an admin looks at them.");
  });

  it("chips: Waiting warn, Accepted ok, Not added and Withdrawn neutral", () => {
    expect(suggestionChip("waiting")).toEqual({ label: "Waiting", variant: "warn" });
    expect(suggestionChip("accepted")).toEqual({ label: "Accepted", variant: "ok" });
    expect(suggestionChip("declined")).toEqual({ label: "Not added", variant: "neutral" });
    expect(suggestionChip("withdrawn")).toEqual({ label: "Withdrawn", variant: "neutral" });
  });

  it("kind and sent lines, the date in the person's time zone", () => {
    expect(myKindLine(mine())).toBe("Paper");
    expect(myKindLine(mine({ kind: "book" }))).toBe("Book");
    expect(myKindLine(mine({ kind: "resource", taskId: "l2-3", taskTitle: "Example task" }))).toBe("Learning resource for “Example task”");
    expect(sentLine(mine())).toBe("example.com · Sent 4 Dec 2026");
    // 23:30 UTC on 4 Dec is already 5 Dec in IST, still 4 Dec in New York.
    const late = mine({ createdAt: "2026-12-04T23:30:00.000Z" });
    expect(sentLine(late)).toBe("example.com · Sent 5 Dec 2026");
    expect(sentLine(late, "America/New_York")).toBe("example.com · Sent 4 Dec 2026");
  });

  it("outcome lines by status", () => {
    const decidedAt = "2026-12-03T06:00:00.000Z";
    expect(outcomeOf(mine())).toBeNull();
    expect(outcomeOf(mine({ status: "withdrawn" }))).toEqual({ text: "You withdrew it.", link: null });
    expect(outcomeOf(mine({ status: "declined", decidedAt }))).toEqual({ text: "An admin looked at it on 3 Dec 2026 and didn't add it.", link: null });
    expect(outcomeOf(mine({ status: "accepted", decidedAt, item: { status: "published", href: "/reading#item-xp3", place: "Reading" } }))).toEqual({
      text: "Accepted on 3 Dec 2026.",
      link: { href: "/reading#item-xp3", label: "See it on Reading", place: "Reading" },
    });
    expect(outcomeOf(mine({ status: "accepted", decidedAt, item: { status: "published", href: "/roadmap#item-xr2-3-1", place: "the Roadmap" } }))?.link).toEqual({
      href: "/roadmap#item-xr2-3-1",
      label: "See it on the Roadmap",
      place: "the Roadmap",
    });
    expect(outcomeOf(mine({ status: "accepted", decidedAt, item: { status: "draft", href: null, place: null } }))?.text).toBe(
      "Accepted on 3 Dec 2026. An admin is getting it ready.",
    );
    expect(outcomeOf(mine({ status: "accepted", decidedAt, item: { status: "hidden", href: null, place: null } }))?.text).toBe(
      "Accepted on 3 Dec 2026. It isn't in the app at the moment.",
    );
    expect(outcomeOf(mine({ status: "accepted", decidedAt, item: null }))?.text).toBe("Accepted on 3 Dec 2026. It isn't in the app at the moment.");
  });

  it("focus after Withdraw: the next Withdraw below, else above, else the heading", () => {
    const ids = ["a", "b", "c", "d"];
    expect(focusAfterWithdraw(ids, new Set(["a", "c", "d"]), "b")).toBe("c");
    expect(focusAfterWithdraw(ids, new Set(["a"]), "c")).toBe("a");
    expect(focusAfterWithdraw(ids, new Set(), "a")).toBeNull();
    expect(focusAfterWithdraw(ids, new Set(["b"]), "z")).toBeNull();
  });

  it("back link and the task link", () => {
    expect(suggestBackLink("l2-3")).toEqual({ href: "/roadmap#item-l2-3", label: "Roadmap" });
    expect(suggestBackLink(null)).toEqual({ href: "/reading", label: "Reading" });
    expect(suggestTaskHref("l2-3")).toBe("/suggest?task=l2-3");
  });
});

describe("admin Suggestions", () => {
  it("the Content tab count shows only above 0", () => {
    expect(suggestionCountShown(0)).toBe(false);
    expect(suggestionCountShown(null)).toBe(false);
    expect(suggestionCountShown(Number.NaN)).toBe(false);
    expect(suggestionCountShown(3)).toBe(true);
    expect(tabCountWords(1)).toBe(", 1 suggestion waiting");
    expect(tabCountWords(3)).toBe(", 3 suggestions waiting");
  });

  it("chips say Declined for admins", () => {
    expect(adminSuggestionChip("waiting")).toEqual({ label: "Waiting", variant: "warn" });
    expect(adminSuggestionChip("accepted")).toEqual({ label: "Accepted", variant: "ok" });
    expect(adminSuggestionChip("declined")).toEqual({ label: "Declined", variant: "neutral" });
  });

  it("kind lines name the phase and task", () => {
    expect(adminKindLine("paper", null)).toBe("Paper");
    expect(adminKindLine("book", null)).toBe("Book");
    expect(adminKindLine("resource", { phase: 2, n: 3, title: "Example task" })).toBe("Learning resource for Phase 2, task 3: Example task");
  });

  it("decided lines, with a deleted admin", () => {
    const person = { id: "u", name: "Alex Example", githubLogin: "alex-example", initials: "AE", avatar: null };
    const at = "2026-12-05T10:00:00.000Z";
    expect(decidedLine({ status: "waiting", decidedAt: null, decidedBy: null }, formatIstDate)).toBeNull();
    expect(decidedLine({ status: "accepted", decidedAt: at, decidedBy: person }, formatIstDate)).toBe("Accepted 5 Dec 2026 by Alex Example");
    expect(decidedLine({ status: "declined", decidedAt: at, decidedBy: null }, formatIstDate)).toBe("Declined 5 Dec 2026 by a deleted account");
  });

  it("Decline dialog and banner", () => {
    expect(declineBody("Sam Example")).toBe("Sam Example will see it as “Not added” in their suggestions, with no reason given. This can't be undone.");
    expect(declinedBanner("Example Guide", "Sam Example")).toBe("Declined “Example Guide”. Sam Example sees it as Not added.");
  });

  it("focus after Decline: the next, else the previous, else the heading", () => {
    expect(focusAfterDecline(["a", "b", "c"], "b")).toBe("c");
    expect(focusAfterDecline(["a", "b", "c"], "c")).toBe("b");
    expect(focusAfterDecline(["a"], "a")).toBeNull();
  });

  it("the add form's From a suggestion panel", () => {
    expect(fromSuggestionText("Sam Example", "sam-example", "4 Dec 2026")).toBe(
      "Sam Example (@sam-example) suggested this on 4 Dec 2026. Their kind, task, title, link, by and reason are filled in below. Check them, then set the rest. Saving marks the suggestion accepted.",
    );
    expect(fromSuggestionText("Sam Example", null, "4 Dec 2026")).toMatch(/^Sam Example suggested this on 4 Dec 2026\./);
  });
});

describe("the learner's task picker (server)", async () => {
  const { roadmapTaskParam, suggestTaskGroups } = await import("@/lib/content-tasks");
  const { trackerContent } = await import("@/content/tracker-data");

  it("groups every roadmap task by phase, with no counts, retired tasks left out (M23; l3-7, M24)", () => {
    const groups = suggestTaskGroups();
    expect(groups.map((g) => g.label)).toEqual(trackerContent.phases.map((p) => `Phase ${p.n} · ${p.title}`));
    const all = groups.flatMap((g) => g.tasks);
    expect(all).toHaveLength(trackerContent.phases.reduce((n, p) => n + p.tasks.length, 0) - 3);
    expect(all.map((t) => t.id)).not.toContain("l7-5");
    expect(all.map((t) => t.id)).not.toContain("l9-6");
    expect(all.map((t) => t.id)).not.toContain("l3-7");
    expect(all[0]).toEqual({ id: "l1-1", label: `1.1 · ${trackerContent.phases[0].tasks[0][0]}` });
  });

  it("drops a suggestion's retired task (made before M23) so the admin form asks for one", async () => {
    const { offeredTaskId } = await import("@/lib/content-view");
    const groups = suggestTaskGroups();
    expect(offeredTaskId("l7-5", groups)).toBe("");
    expect(offeredTaskId("l9-6", groups)).toBe("");
    expect(offeredTaskId("l7-4", groups)).toBe("l7-4");
    expect(offeredTaskId(null, groups)).toBe("");
    expect(offeredTaskId("l99-1", groups)).toBe("");
  });

  it("accepts only a real task from the address", () => {
    expect(roadmapTaskParam("l1-1")).toBe("l1-1");
    expect(roadmapTaskParam(["l1-2", "l1-3"])).toBe("l1-2");
    for (const bad of ["l99-1", "x", "", undefined, null, 3, "l7-5", "l9-6"]) expect(roadmapTaskParam(bad)).toBeNull();
  });
});
