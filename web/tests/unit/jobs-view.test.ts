// M8a front-end helpers (design spec 11.15): the Jobs page's words, the due wording, search and the
// stage filter, held placement, and the forms' checks. Made-up companies and people only.
import { describe, expect, it } from "vitest";
import { JOB_MESSAGES, type JobApplication, type JobListItem } from "@/lib/jobs";
import {
  ADD_FIELDS,
  EDIT_FIELDS,
  EMPTY_ADD,
  JOBS_COPY,
  appliedSetText,
  applicationsWord,
  closedTitle,
  deletedText,
  dueLine,
  dueSummary,
  editInput,
  firstJobProblem,
  fixProblemsLine,
  focusAfterRemoval,
  historyRows,
  isFormField,
  isJobsFilterActive,
  jobDate,
  jobFieldProblem,
  jobName,
  jobProblems,
  jobShown,
  jobsFilterFromParams,
  jobsFilterFromRecord,
  jobsFilterSearch,
  jobsNavCount,
  listOf,
  matchesSearch,
  movesLine,
  notesCount,
  placeRows,
  postingHost,
  sameEditValues,
  savedText,
  shownLine,
  stageFailedText,
  stageSavedText,
  toEditValues,
} from "@/lib/jobs-view";

const row = (id: string, over: Partial<JobListItem> = {}): JobListItem => ({
  id,
  company: "Example Corp",
  role: "AI Engineer",
  url: "",
  source: null,
  status: "interested",
  appliedOn: null,
  nextStep: "",
  nextStepDue: null,
  createdAt: "2026-12-01T05:10:00.000Z",
  updatedAt: "2026-12-01T05:10:00.000Z",
  ...over,
});

const app = (over: Partial<JobApplication> = {}): JobApplication => ({ ...row("a"), contact: "", notes: "", history: [], ...over });

describe("names and counts (11.15.2, 11.15.3)", () => {
  it("names an application as role at company", () => {
    expect(jobName({ role: "AI Engineer", company: "Example Corp" })).toBe("AI Engineer at Example Corp");
  });

  it("shows the menu count only above 0", () => {
    expect(jobsNavCount(5)).toBe(5);
    expect(jobsNavCount(0)).toBeNull();
    expect(jobsNavCount(null)).toBeNull();
    expect(jobsNavCount(undefined)).toBeNull();
    expect(jobsNavCount(Number.NaN)).toBeNull();
  });

  it("words the summary's due line, with the overdue part", () => {
    expect(dueSummary(3, 0)).toBe("3 next steps due this week");
    expect(dueSummary(1, 0)).toBe("1 next step due this week");
    expect(dueSummary(0, 0)).toBe("Nothing due this week.");
    expect(dueSummary(3, 1)).toBe("3 next steps due this week · 1 overdue");
    expect(dueSummary(1, 2)).toBe("1 next step due this week · 2 overdue");
    // A step due last Friday, read on Monday.
    expect(dueSummary(0, 2)).toBe("Nothing due this week · 2 overdue");
  });

  it("words the live region, the Open count and the fold", () => {
    expect(shownLine(4)).toBe("4 applications shown");
    expect(shownLine(1)).toBe("1 application shown");
    expect(applicationsWord(11)).toBe("11 applications");
    expect(applicationsWord(1)).toBe("1 application");
    expect(closedTitle(4)).toBe("Closed (4)");
  });
});

describe("the due wording on rows (11.15.4)", () => {
  const today = "2026-12-09"; // a Wednesday
  it("says overdue in danger, by calendar days", () => {
    expect(dueLine(today, "2026-12-08")).toEqual({ text: "Overdue by 1 day", tone: "danger" });
    expect(dueLine(today, "2026-11-27")).toEqual({ text: "Overdue by 12 days", tone: "danger" });
  });

  it("says today and tomorrow in ink", () => {
    expect(dueLine(today, "2026-12-09")).toEqual({ text: "Due today", tone: "strong" });
    expect(dueLine(today, "2026-12-10")).toEqual({ text: "Due tomorrow", tone: "strong" });
  });

  it("gives later dates with the weekday, and the year only when it differs", () => {
    expect(dueLine(today, "2026-12-18")).toEqual({ text: "Due Fri 18 Dec", tone: "muted" });
    expect(dueLine(today, "2027-01-04")).toEqual({ text: "Due Mon 4 Jan 2027", tone: "muted" });
  });
});

describe("stage lines (11.15.5)", () => {
  it("announces, fails and moves in the spec's words", () => {
    expect(stageSavedText("screening", "AI Engineer at Example Corp")).toBe("Stage saved: Screening, AI Engineer at Example Corp.");
    expect(stageFailedText("applied")).toBe("Couldn't save the stage. It's still Applied.");
    expect(stageFailedText("no_reply")).toBe("Couldn't save the stage. It's still No reply.");
    expect(movesLine("closed")).toBe("Moves to Closed the next time you open Jobs.");
    expect(movesLine("open")).toBe("Moves to Open the next time you open Jobs.");
    expect(appliedSetText("2026-12-09")).toBe("Saved. The date you applied is set to 9 Dec 2026.");
  });

  it("tells which list a stage belongs to", () => {
    expect(listOf("offer")).toBe("open");
    expect(listOf("withdrawn")).toBe("closed");
    expect(listOf("no_reply")).toBe("closed");
  });
});

describe("results (11.15.4, 11.15.6)", () => {
  it("says what was saved or deleted", () => {
    expect(savedText()).toBe("Saved.");
    expect(savedText(["utm_source", "utm_source"])).toBe("Saved. Removed tracking parts from the link: utm_source.");
    expect(deletedText("AI Engineer at Example Corp")).toBe("Deleted AI Engineer at Example Corp.");
    expect(fixProblemsLine(2)).toBe("Fix the 2 problems above, then save again.");
    expect(fixProblemsLine(1)).toBe("Fix the 1 problem above, then save again.");
  });

  it("has the limit line and error in the spec's words", () => {
    expect(JOBS_COPY.limitLine).toBe("You have 300 applications, the most you can keep. Delete one you no longer need to add another.");
    expect(JOB_MESSAGES.limit).toBe("You have 300 applications, the most you can keep. Delete one you no longer need, then add this one.");
  });
});

describe("posting links and dates", () => {
  it("shows the host without www, and nothing for a link that isn't https", () => {
    expect(postingHost("https://www.jobs.example.com/123?ref=x")).toBe("jobs.example.com");
    expect(postingHost("https://careers.sample.org/role")).toBe("careers.sample.org");
    expect(postingHost("")).toBe("");
    expect(postingHost("http://jobs.example.com/1")).toBe("");
    expect(postingHost("not a link")).toBe("");
  });

  it("gives dates in the person's time zone", () => {
    // 20:00 UTC on 8 Dec is already 9 Dec in India, still 8 Dec in London.
    expect(jobDate("2026-12-08T20:00:00.000Z", "Asia/Kolkata")).toBe("9 Dec 2026");
    expect(jobDate("2026-12-08T20:00:00.000Z", "Europe/London")).toBe("8 Dec 2026");
  });

  it("lists the stage history with each date, oldest first", () => {
    const rows = historyRows(
      [
        { from: null, to: "interested", at: "2026-12-01T05:10:00.000Z" },
        { from: "interested", to: "applied", at: "2026-12-02T04:00:00.000Z" },
        { from: "applied", to: "no_reply", at: "2026-12-06T09:00:00.000Z" },
      ],
      "Asia/Kolkata",
    );
    expect(rows).toEqual([
      { stage: "Interested", date: "1 Dec 2026" },
      { stage: "Applied", date: "2 Dec 2026" },
      { stage: "No reply", date: "6 Dec 2026" },
    ]);
  });

  it("counts notes as they are saved", () => {
    expect(notesCount("  Asked about evals.\r\n")).toBe("18 of 4,000 characters");
    expect(notesCount("x".repeat(4120))).toBe("4,120 of 4,000 characters");
  });
});

describe("search and the stage filter (11.15.3)", () => {
  it("reads and writes ?q= and ?stage=, ignoring unknown stages", () => {
    expect(jobsFilterFromRecord({ q: "example", stage: "screening" })).toEqual({ q: "example", stage: "screening" });
    expect(jobsFilterFromRecord({ q: ["a", "b"], stage: "bogus" })).toEqual({ q: "a", stage: "all" });
    expect(jobsFilterFromParams(new URLSearchParams("stage=no_reply"))).toEqual({ q: "", stage: "no_reply" });
    expect(jobsFilterSearch({ q: "lab", stage: "offer" }, "")).toBe("?q=lab&stage=offer");
    expect(jobsFilterSearch({ q: "", stage: "all" }, "?q=lab&stage=offer&x=1")).toBe("?x=1");
    expect(isJobsFilterActive({ q: "  ", stage: "all" })).toBe(false);
    expect(isJobsFilterActive({ q: "", stage: "applied" })).toBe(true);
  });

  it("matches company, role and next step only, ignoring case", () => {
    const j = row("a", { company: "Sample Labs", role: "Forward Deployed Engineer", nextStep: "Prep system design", url: "https://jobs.example.com/x" });
    expect(matchesSearch(j, "sample")).toBe(true);
    expect(matchesSearch(j, "FORWARD")).toBe(true);
    expect(matchesSearch(j, "system design")).toBe(true);
    expect(matchesSearch(j, "jobs.example")).toBe(false);
    expect(matchesSearch(j, "  ")).toBe(true);
  });

  it("keeps a held row through the stage filter, not through the search", () => {
    const j = row("a", { status: "screening" });
    expect(jobShown(j, { q: "", stage: "applied" })).toBe(false);
    expect(jobShown(j, { q: "", stage: "applied" }, true)).toBe(true);
    expect(jobShown(j, { q: "nothing like it", stage: "all" }, true)).toBe(false);
  });
});

describe("held placement (11.15.5)", () => {
  const a = row("a");
  const b = row("b");
  const c = row("c");
  const d = row("d", { status: "rejected" });

  it("keeps the server's order when nothing is held", () => {
    expect(placeRows({ open: [a, b, c], closed: [d] }, new Map())).toEqual({ open: [a, b, c], closed: [d] });
  });

  it("keeps a row whose stage closed it where it was in Open", () => {
    const bClosed = { ...b, status: "rejected" as const };
    const placed = placeRows({ open: [a, c], closed: [bClosed, d] }, new Map([["b", { list: "open" as const, index: 1 }]]));
    expect(placed.open.map((j) => j.id)).toEqual(["a", "b", "c"]);
    expect(placed.closed.map((j) => j.id)).toEqual(["d"]);
    expect(placed.open[1].status).toBe("rejected");
  });

  it("keeps a row's place when the server moved it within the list, and drops deleted ones", () => {
    const placed = placeRows({ open: [c, a, b], closed: [] }, new Map([["c", { list: "open" as const, index: 2 }], ["gone", { list: "open" as const, index: 0 }]]));
    expect(placed.open.map((j) => j.id)).toEqual(["a", "b", "c"]);
  });

  it("moves focus to the next row, else the previous one, else nowhere", () => {
    expect(focusAfterRemoval(["a", "b", "c"], "b")).toBe("c");
    expect(focusAfterRemoval(["a", "b", "c"], "c")).toBe("b");
    expect(focusAfterRemoval(["a"], "a")).toBeNull();
    expect(focusAfterRemoval(["a"], "x")).toBeNull();
  });
});

describe("the forms' checks (11.15.4, 11.15.6)", () => {
  it("asks for company and role only on save", () => {
    expect(jobFieldProblem("company", EMPTY_ADD, { required: false })).toBeNull();
    expect(jobProblems(EMPTY_ADD, ADD_FIELDS)).toEqual({ company: "Add the company.", role: "Add the role." });
    expect(firstJobProblem(jobProblems(EMPTY_ADD, ADD_FIELDS), ADD_FIELDS)).toBe("company");
  });

  it("checks lengths with the count, as the server words it", () => {
    expect(jobFieldProblem("company", { company: "x".repeat(131) }, { required: false })).toBe("Company names can be up to 120 characters. This has 131.");
    expect(jobFieldProblem("role", { role: "x".repeat(131) }, { required: false })).toBe("Roles can be up to 120 characters. This has 131.");
    expect(jobFieldProblem("contact", { contact: "x".repeat(214) }, { required: false })).toBe("The contact can be up to 200 characters. This has 214.");
    expect(jobFieldProblem("nextStep", { nextStep: "x".repeat(214) }, { required: false })).toBe("The next step can be up to 200 characters. This has 214.");
    expect(jobFieldProblem("notes", { notes: "x".repeat(4120) }, { required: false })).toBe("Notes can be up to 4,000 characters. This has 4,120.");
  });

  it("checks the link like the server", () => {
    expect(jobFieldProblem("url", { url: "" }, { required: true })).toBeNull();
    expect(jobFieldProblem("url", { url: "http://jobs.example.com" }, { required: false })).toBe(JOB_MESSAGES.url);
    expect(jobFieldProblem("url", { url: "https://pat:secret@jobs.example.com" }, { required: false })).toBe(JOB_MESSAGES.urlCredentials);
    expect(jobFieldProblem("url", { url: "https://jobs.example.com/123?utm_source=x" }, { required: false })).toBeNull();
  });

  it("asks for a next step with a due date, on save only", () => {
    const v = { nextStep: "", nextStepDue: "2026-12-11" };
    expect(jobFieldProblem("nextStepDue", v, { required: false })).toBeNull();
    expect(jobFieldProblem("nextStepDue", v, { required: true })).toBe("Add the next step, or clear its due date.");
    expect(jobFieldProblem("nextStepDue", { ...v, nextStep: "Send take-home" }, { required: true })).toBeNull();
    expect(jobFieldProblem("appliedOn", { appliedOn: "1999-12-31" }, { required: false })).toBe("Use a real date between 2000 and 2100.");
  });

  it("turns an application into form values and back", () => {
    const j = app({ source: "referral", appliedOn: "2026-12-02", nextStep: "Send take-home", nextStepDue: "2026-12-11", contact: "Pat Example", notes: "Asked about evals." });
    const v = toEditValues(j);
    expect(v).toMatchObject({ source: "referral", appliedOn: "2026-12-02", nextStepDue: "2026-12-11", contact: "Pat Example" });
    expect(editInput(v)).toEqual({
      company: "Example Corp",
      role: "AI Engineer",
      url: "",
      source: "referral",
      appliedOn: "2026-12-02",
      contact: "Pat Example",
      nextStep: "Send take-home",
      nextStepDue: "2026-12-11",
      notes: "Asked about evals.",
    });
    expect(editInput(toEditValues(app()))).toMatchObject({ source: null, appliedOn: null, nextStepDue: null });
    expect(sameEditValues(v, { ...v })).toBe(true);
    expect(sameEditValues(v, { ...v, notes: "changed" })).toBe(false);
  });

  it("knows the forms' fields, in their order", () => {
    expect(EDIT_FIELDS[0]).toBe("nextStep");
    expect(isFormField("company", ADD_FIELDS)).toBe(true);
    expect(isFormField("notes", ADD_FIELDS)).toBe(false);
    expect(isFormField(undefined, EDIT_FIELDS)).toBe(false);
  });
});
