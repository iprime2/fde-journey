// Courses & badges (web/docs/COURSES.md): the content matches the approved plan, the ids are
// `cr{n}`, saving accepts them, and the page's helpers and tag filter work. Progress is made up.
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  CLAUDE_FDE_PATH,
  COURSES,
  COURSE_GROUPS,
  COURSE_PHASE_NAMES,
  COURSE_PHASE_SHORT_NAMES,
  COURSE_SOURCES,
  COURSES_DISCLAIMER,
  COURSES_M23_DISCLAIMER,
  COURSES_PATH_DISCLAIMER,
} from "@/content/courses";
import { STAGES } from "@/content/stages";
import { beforeApplyingIds } from "@/lib/timeline";
import { COURSES_DESCRIPTION, SEARCH_PLACEHOLDERS } from "@/content/page-copy";
import { trackerContent as c } from "@/content/tracker-data";
import type { Course } from "@/content/types";
import {
  EMPTY_FILTER,
  type FilterEntry,
  computeVisibility,
  filterFromParams,
  filterFromRecord,
  filterKey,
  filterSearch,
  isFilterActive,
  matchesEntry,
} from "@/lib/filter";
import { courseId, listCourseItems } from "@/lib/ids";
import type { ProgressMap, ProgressRecord } from "@/lib/progress";
import { ITEM_IDS, NOTE_IDS, noteIdSchema, parseField, tickableIdSchema } from "@/lib/validation";
import {
  BADGE_CHIP,
  BEFORE_APPLYING_CHIP,
  PARTNER_CHIP,
  TOP_PICK_LEAD,
  courseFacts,
  courseMeta,
  coursePathOrder,
  courseTagOptions,
  coursesView,
  filterEntries,
  formatHours,
  knownHours,
  pathChip,
  pathHostCard,
  pathNotes,
  pathProgress,
  pathSteps,
  phaseLabel,
  rowSearchText,
  statedLength,
  stepRange,
} from "@/lib/views";

const PHASES = { full: COURSE_PHASE_NAMES, short: COURSE_PHASE_SHORT_NAMES };

const rec = (patch: Partial<ProgressRecord>): ProgressRecord => ({ done: false, note: "", link: "", doneAt: null, updatedAt: null, starredAt: null, startedAt: null, ...patch });
const done = (...ids: string[]): ProgressMap => new Map(ids.map((id) => [id, rec({ done: true })]));
const empty: ProgressMap = new Map();

/** The plan's table, parsed: | id | Provider | [Title](url) (Level) | Length | Badge | Phase | */
function planRows() {
  const md = readFileSync(path.join(process.cwd(), "docs", "COURSES.md"), "utf8");
  return md
    .split("\n")
    .filter((line) => /^\| cr\d+ \|/.test(line))
    .map((line) => {
      const [id, provider, course, length, badge, phase] = line.split("|").slice(1, -1).map((cell) => cell.trim());
      const m = course.match(/^\[(.+)\]\((https:[^)]+)\)(?: \((Beginner|Intermediate|Advanced)\))?$/);
      if (!m) throw new Error(`Unreadable course cell: ${course}`);
      const [phaseNumber, ...phaseWords] = phase.split(" ");
      return {
        id,
        provider,
        title: m[1],
        url: m[2],
        level: m[3],
        length: length === "—" ? "" : length,
        badge: badge === "✓",
        phase: Number(phaseNumber),
        phaseName: phaseWords.join(" "),
      };
    });
}

describe("course content", () => {
  const plan = planRows();

  it("copies the approved plan's table exactly, in its order", () => {
    expect(plan).toHaveLength(47);
    expect(COURSES).toHaveLength(plan.length);
    COURSES.forEach((course, i) => {
      const row = plan[i];
      expect(courseId(i)).toBe(row.id);
      expect(
        { provider: course.provider, title: course.title, url: course.url, length: course.length, level: course.level, badge: course.badge, phase: course.phase },
        row.id,
      ).toEqual({ provider: row.provider, title: row.title, url: row.url, length: row.length, level: row.level, badge: row.badge, phase: row.phase });
    });
  });

  it("places each course in a real roadmap phase, under the plan's name for it", () => {
    for (const row of plan) {
      const phase = c.phases.find((p) => p.n === row.phase);
      expect(phase, row.id).toBeDefined();
      expect(COURSE_PHASE_NAMES[row.phase], row.id).toBe(row.phaseName);
      // The plan shortens some titles ("Project 2" for "Project 2 — AI SRE Agent").
      expect(phase!.title.startsWith(row.phaseName), row.id).toBe(true);
    }
  });

  it("marks the mentor's six top picks, and only those", () => {
    const picks = COURSES.flatMap((course, i) => (course.topPick ? [courseId(i)] : []));
    expect(new Set(picks)).toEqual(new Set(["cr4", "cr27", "cr5", "cr26", "cr25", "cr28"]));
  });

  it("derives the badges to earn before applying from the badge phases' core lists: 17, all badges, as COURSES.md lists them (M23)", () => {
    const flagged = beforeApplyingIds(STAGES);
    expect(flagged).toEqual(["cr28", "cr17", "cr18", "cr20", "cr26", "cr27", "cr25", "cr4", "cr5", "cr6", "cr7", "cr8", "cr34", "cr35", "cr37", "cr40", "cr41"]);
    for (const id of flagged) expect(COURSES[Number(id.slice(2)) - 1].badge, id).toBe(true);
    // "Before applying: cr4, cr5, …." under the plan's "Before applying" heading.
    const md = readFileSync(path.join(process.cwd(), "docs", "COURSES.md"), "utf8");
    expect(md).toMatch(/^## Before applying\b/m);
    const listed = /^Before applying: (cr\d+(?:, cr\d+)*)\.$/m.exec(md)?.[1].split(", ");
    expect(listed).toEqual(flagged);
  });

  it("gives each top pick the reason in the plan's list, word for word", () => {
    // "- cr5 and cr26: evals, the tests …." under "Mentor's top picks".
    const md = readFileSync(path.join(process.cwd(), "docs", "COURSES.md"), "utf8");
    const reasons = new Map<string, string>();
    for (const m of md.matchAll(/^- (cr\d+(?: and cr\d+)*): (.+)\.$/gm)) {
      for (const id of m[1].split(" and ")) reasons.set(id, m[2]);
    }
    expect(reasons.size).toBe(6);
    COURSES.forEach((course, i) => {
      if (course.topPick) expect(course.topPick, courseId(i)).toBe(reasons.get(courseId(i)));
    });
  });

  it("has a short name for every phase with a course, at most 24 characters as a chip", () => {
    for (const course of COURSES) {
      const label = phaseLabel(COURSE_PHASE_SHORT_NAMES, course.phase);
      expect(COURSE_PHASE_SHORT_NAMES[course.phase], course.title).toBeDefined();
      // The narrowest text column (320 px) fits about 24 characters of chip text.
      expect(label.length, label).toBeLessThanOrEqual(24);
      // A short name starts the plan's full name, so search on the full name still finds it.
      expect(COURSE_PHASE_NAMES[course.phase].startsWith(COURSE_PHASE_SHORT_NAMES[course.phase]), label).toBe(true);
    }
  });

  it("labels the sources with the card titles", () => {
    expect(COURSE_SOURCES.map((s) => s.label)).toEqual(COURSE_GROUPS.map((g) => g.title));
  });

  it("has https links only", () => {
    for (const course of COURSES) expect(course.url.startsWith("https://"), course.title).toBe(true);
  });

  it("puts every course in exactly one provider card", () => {
    for (const course of COURSES) expect(COURSE_GROUPS.filter((g) => g.provider === course.provider), course.title).toHaveLength(1);
    expect(new Set(COURSE_GROUPS.map((g) => g.key)).size).toBe(COURSE_GROUPS.length);
  });

  it("says the counts the page header and copy repeat", () => {
    expect(COURSES_DESCRIPTION.startsWith(`${COURSES.length} courses`)).toBe(true);
    expect(COURSES_DESCRIPTION).toBe(
      "47 courses from OpenAI, Anthropic, Microsoft, Google, MongoDB, NVIDIA, AWS and Databricks. A course in a badge phase shows it; the rest show the roadmap phase where they fit. Tracked on their own, apart from task progress.",
    );
    expect(COURSES_DISCLAIMER).toContain("checked 26 Nov 2026");
    expect(COURSES_M23_DISCLAIMER).toBe(
      "Microsoft, Google, MongoDB and NVIDIA facts from their pages, checked 17 Dec 2026; AWS, Databricks and Prompt Design in Vertex AI checked 21 Dec 2026.",
    );
    // Fits beside the status filter at 390 px (design spec 4, Toolbar): about 16 characters.
    expect(SEARCH_PLACEHOLDERS.courses.length).toBeLessThanOrEqual(16);
  });
});

/**
 * The titles of cr1 to cr29, frozen as they were before M14. Saved progress is keyed by position,
 * so a reorder or rename of an existing course must fail here even when courses.ts and COURSES.md
 * were changed together. Only append to COURSES; never edit this list.
 */
const FROZEN_TITLES: readonly string[] = Object.freeze([
  "AI app development: concept to production",
  "Building agents",
  "Model optimization",
  "Scope AI Solutions",
  "Evaluate AI Applications",
  "Design and Build Agentic Systems",
  "Build with Retrieval-Augmented Generation",
  "Optimize AI Application Performance",
  "Get Started with Codex",
  "Extend Codex Workflows",
  "Scale Codex Across Governed Teams and Systems",
  "Building with the Claude API",
  "Claude Platform 101",
  "AI Fluency: Framework and foundations",
  "AI capabilities and limitations",
  "Claude Code 101",
  "Tool use with the Messages API",
  "Introduction to Model Context Protocol",
  "Model Context Protocol: Advanced topics",
  "Claude Code in action",
  "Introduction to agent skills",
  "Introduction to subagents",
  "Building effective human-agent teams (beta)",
  "The AI-native SDLC playbook",
  "Claude with Amazon Bedrock",
  "Introduction to evals",
  "Deploying Claude Enterprise with confidence",
  "AI Fluency for builders",
  "Choosing a Claude model for work",
]);

describe("course ids", () => {
  it("keep cr1 to cr29 on the same courses, in the same order (frozen list)", () => {
    expect(FROZEN_TITLES).toHaveLength(29);
    expect(COURSES.slice(0, 29).map((c) => c.title)).toEqual([...FROZEN_TITLES]);
  });

  const items = listCourseItems(COURSES);

  it("are cr1 to cr47, unique, with the course titles", () => {
    expect(items.map((i) => i.id)).toEqual(Array.from({ length: 47 }, (_, n) => `cr${n + 1}`));
    for (const item of items) expect(item.id).toMatch(/^cr[1-9]\d*$/);
    expect(new Set(items.map((i) => i.id)).size).toBe(items.length);
    expect(items[3]).toEqual({ id: "cr4", title: "Scope AI Solutions", group: "course" });
    // Appended for the Claude FDE path (M14); every earlier id keeps its course.
    expect(items[28]).toEqual({ id: "cr29", title: "Choosing a Claude model for work", group: "course" });
    expect(items.slice(29, 32).map((i) => [i.id, i.title])).toEqual([
      ["cr30", "Claude Platform and Model Foundations"],
      ["cr31", "Delivery Methodology"],
      ["cr32", "Driving enterprise adoption of Claude"],
    ]);
    // Appended for the badge phases (M23).
    expect(items.slice(32, 41).map((i) => [i.id, i.title])).toEqual([
      ["cr33", "Building RAG Agents With LLMs"],
      ["cr34", "Develop an agent with integrated tools"],
      ["cr35", "Integrate model context protocol tools with agents in Microsoft Foundry"],
      ["cr36", "Develop a Generative AI Chat App Using the Microsoft Foundry SDK"],
      ["cr37", "Engineer AI Agents with Agent Development Kit (ADK)"],
      ["cr38", "Inspect Rich Documents with Gemini Multimodality and Multimodal RAG"],
      ["cr39", "Deploy an Agent with Agent Development Kit"],
      ["cr40", "Building RAG Apps Using MongoDB"],
      ["cr41", "Building AI Agents with MongoDB"],
    ]);
    // Appended as optional badges (M27).
    expect(items.slice(41, 44).map((i) => [i.id, i.title])).toEqual([
      ["cr42", "AWS Agentic AI Demonstrated"],
      ["cr43", "AI Agent Fundamentals"],
      ["cr44", "Prompt Design in Vertex AI"],
    ]);
    // OpenAI Academy's Foundations courses, optional (M37).
    expect(items.slice(44).map((i) => [i.id, i.title])).toEqual([
      ["cr45", "AI Foundations"],
      ["cr46", "Applied AI Foundations"],
      ["cr47", "Agents and Workflows"],
    ]);
  });

  it("can be ticked, noted and linked", () => {
    expect(ITEM_IDS.has("cr1")).toBe(true);
    expect(ITEM_IDS.has("cr27")).toBe(true);
    expect(NOTE_IDS.has("cr12")).toBe(true);
    expect(parseField(tickableIdSchema, "cr1", "itemId")).toEqual({ ok: true, value: "cr1" });
    expect(parseField(tickableIdSchema, "cr27", "itemId")).toEqual({ ok: true, value: "cr27" });
    expect(parseField(noteIdSchema, "cr5", "itemId")).toEqual({ ok: true, value: "cr5" });
    for (const id of ["cr30", "cr31", "cr32"]) {
      expect(ITEM_IDS.has(id), id).toBe(true);
      expect(parseField(tickableIdSchema, id, "itemId")).toEqual({ ok: true, value: id });
    }
  });

  it("are refused when they don't exist or are malformed", () => {
    for (const bad of ["cr0", "cr48", "cr", "cr01", "CR1", "cr1 ", " cr1", "cr-1", "cr1.5", "crx", 1, null]) {
      const result = parseField(tickableIdSchema, bad, "itemId");
      expect(result.ok, String(bad)).toBe(false);
    }
  });
});

describe("Courses page model", () => {
  const cards = coursesView(COURSES, COURSE_GROUPS, PHASES, empty, null, STAGES);
  const rows = cards.flatMap((card) => card.rows);
  const rowOf = (id: string) => rows.find((r) => r.id === id)!;

  it("groups the courses by provider, keeping each course's id; four provider cards after Anthropic (M23), then two more (M27)", () => {
    expect(cards.map((card) => card.title)).toEqual([
      "OpenAI developer tracks",
      "OpenAI Academy",
      "Anthropic Claude Academy",
      "Microsoft Applied Skills",
      "Google Skills",
      "MongoDB University",
      "NVIDIA Deep Learning Institute",
      "AWS microcredentials",
      "Databricks Academy",
    ]);
    expect(cards.map((card) => card.rows.length)).toEqual([3, 11, 21, 3, 4, 2, 1, 1, 1]);
    expect(cards[1].rows[0].id).toBe("cr4");
    expect(cards[2].rows.at(-1)?.id).toBe("cr32");
    expect(cards.slice(3).map((card) => card.rows.map((r) => r.id))).toEqual([
      ["cr34", "cr35", "cr36"],
      ["cr37", "cr38", "cr39", "cr44"],
      ["cr40", "cr41"],
      ["cr33"],
      ["cr42"],
      ["cr43"],
    ]);
    expect(rows).toHaveLength(47);
  });

  it("shows length and level as meta, and nothing when the provider gives neither", () => {
    expect(rowOf("cr1").meta).toBe("2–4 h · Intermediate");
    expect(rowOf("cr12").meta).toBe("67 lessons · 9 h");
    expect(rowOf("cr4").meta).toBeUndefined();
    expect(courseMeta({ ...COURSES[0], length: "", level: undefined })).toBe("");
    // A price or a cost note comes last (M23).
    expect(rowOf("cr33").meta).toBe("Self-paced · 8 h · $90");
    expect(rowOf("cr37").meta).toBe("1 h 45 min · Uses Google Skills credits");
    expect(rowOf("cr39").meta).toBe("Challenge lab in the path “Deploy Production Ready Agents”; see the path page · Uses Google Skills credits");
    expect(rowOf("cr40").meta).toBe("Length: check the course page");
    // M37's three.
    expect(["cr45", "cr46", "cr47"].map((id) => rowOf(id).meta)).toEqual(["70 min · Beginner", "80 min · Intermediate", "90 min · Intermediate"]);
    // M27's three.
    expect(rowOf("cr42").meta).toBe("Timed hands-on lab assessment; see the badge page");
    expect(rowOf("cr43").meta).toBe("20-question quiz");
    expect(rowOf("cr44").meta).toBe("Course and challenge lab; see the course page for its length · Uses Google Skills credits");
  });

  it("adds the chips: the award as an outlined tag, Before applying, then the badge phase or the roadmap phase (M23)", () => {
    expect(BADGE_CHIP).toEqual({ label: "Badge", variant: "tag" });
    expect(BEFORE_APPLYING_CHIP).toEqual({ label: "Before applying", variant: "tag" });
    expect(rowOf("cr4").chips).toEqual([BADGE_CHIP, BEFORE_APPLYING_CHIP, { label: "Badges · 22–25 Mar", variant: "neutral" }]);
    expect(rowOf("cr25").chips?.map((x) => x.label)).toEqual(["Badge", "Before applying", "Badges · 22–28 Feb"]);
    // An optional badge has no "Optional" chip on this page: its price or cost note says why.
    expect(rowOf("cr12").chips?.map((x) => x.label)).toEqual(["Badge", "Badges · 22–28 Feb"]);
    expect(rowOf("cr5").chips?.at(-1)?.label).toBe("Badges · 22–25 Mar");
    // The provider's own word replaces "Badge" (Microsoft "Credential", NVIDIA "Certificate").
    expect(rowOf("cr33").chips?.map((x) => x.label)).toEqual(["Certificate", "Badges · 22–25 Mar"]);
    expect(rowOf("cr34").chips?.map((x) => x.label)).toEqual(["Credential", "Before applying", "Badges · 29 Apr – 5 May"]);
    expect(rowOf("cr35").chips?.[0]).toEqual({ label: "Credential", variant: "tag" });
    expect(rowOf("cr36").chips?.map((x) => x.label)).toEqual(["Credential", "Badges · 29 Apr – 5 May"]);
    expect(rowOf("cr37").chips?.map((x) => x.label)).toEqual(["Badge", "Before applying", "Badges · 29 Apr – 5 May"]);
    // An optional badge of a badge phase shows that phase too (M27: cr9 to cr11, cr14, cr42 to cr44; M37: cr45 to cr47).
    expect(rowOf("cr45").chips?.map((x) => x.label)).toEqual(["Badge", "Badges · 22–25 Mar"]);
    expect(rowOf("cr9").chips?.map((x) => x.label)).toEqual(["Badge", "Badges · 22–25 Mar"]);
    expect(rowOf("cr14").chips?.map((x) => x.label)).toEqual(["Badge", "Badges · 22–28 Feb"]);
    expect(rowOf("cr42").chips?.map((x) => x.label)).toEqual(["Badge", "Badges · 29 Apr – 5 May"]);
    expect(rowOf("cr43").chips?.map((x) => x.label)).toEqual(["Badge", "Badges · 29 Apr – 5 May"]);
    expect(rowOf("cr44").chips?.map((x) => x.label)).toEqual(["Badge", "Badges · 29 Apr – 5 May"]);
    // A course on no badge phase keeps its roadmap phase.
    expect(rowOf("cr23").chips?.map((x) => x.label)).toEqual(["Badge", "Phase 5 · Project 2"]);
    // No chip wraps at 320 px (about 24 characters).
    for (const r of rows) for (const chip of r.chips ?? []) expect(chip.label.length, chip.label).toBeLessThanOrEqual(24);
    expect(rowOf("cr1").chips).toEqual([{ label: "Phase 1 · Foundations", variant: "neutral" }]);
    expect(rowOf("cr21").chips?.map((x) => x.label)).toEqual(["Phase 4 · Agents"]);
    // No chip says "Top pick", and no chip uses a status style that means done or current.
    for (const r of rows) for (const chip of r.chips ?? []) expect(["tag", "neutral"]).toContain(chip.variant);
    expect(rows.flatMap((r) => r.chips ?? []).some((chip) => chip.label === "Top pick")).toBe(false);
    expect(phaseLabel(COURSE_PHASE_NAMES, 3)).toBe("Phase 3");
  });

  it("starts a top pick's why line with the bold lead-in, links the title and offers a note", () => {
    expect(TOP_PICK_LEAD).toBe("Top pick for the FDE role:");
    expect(rowOf("cr25")).toMatchObject({ whyLead: TOP_PICK_LEAD, why: "it pairs with the AWS certifications." });
    expect(rowOf("cr4").why).toBe("scoping a customer's problem into a solution plan.");
    expect(rowOf("cr5").why).toBe("evals, the tests that show whether an AI app's answers are good enough.");
    expect(rowOf("cr27").why).toBe("rolling Claude out at a customer.");
    expect(rowOf("cr1").why).toBeUndefined();
    expect(rowOf("cr1").whyLead).toBeUndefined();
    expect(rowOf("cr1").url).toBe(COURSES[0].url);
    expect(rowOf("cr1").notePlaceholder).toBe("What did you learn? Key points, questions… Put your badge link in the link field.");
  });

  it("makes the provider, the chips, the full phase name and top picks searchable", () => {
    expect(rowSearchText(rowOf("cr12"))).toContain("anthropic");
    expect(rowSearchText(rowOf("cr12"))).toContain("badge");
    expect(rowSearchText(rowOf("cr25"))).toContain("top pick");
    expect(rowSearchText(rowOf("cr25"))).toContain("badges · claude academy");
    expect(rowSearchText(rowOf("cr21"))).toContain("agents and harnesses");
    expect(rowSearchText(rowOf("cr9"))).toContain("badges · openai");
    // "Badge" still finds a credential or certificate (M23).
    expect(rowSearchText(rowOf("cr34"))).toContain("badge");
    expect(rowSearchText(rowOf("cr33"))).toContain("$90");
  });

  it("counts done per card", () => {
    const withDone = coursesView(COURSES, COURSE_GROUPS, PHASES, done("cr1", "cr13", "cr14", "cr40"), null, STAGES);
    expect(withDone.map((card) => card.done)).toEqual([1, 0, 2, 0, 0, 1, 0, 0, 0]);
  });
});

describe("course facts", () => {
  it("counts done courses and badges earned (done and awarding a badge)", () => {
    expect(courseFacts(COURSES, empty, STAGES)).toEqual({ total: 47, done: 0, badges: 37, badgesEarned: 0, beforeApplying: 17, beforeApplyingDone: 0 });
    // cr1 gives no badge; cr4 and cr12 do. A note alone is not done.
    const progress: ProgressMap = new Map([
      ["cr1", rec({ done: true })],
      ["cr4", rec({ done: true })],
      ["cr12", rec({ done: true })],
      ["cr13", rec({ note: "Halfway through." })],
    ]);
    // cr4 is a core badge of a badge phase, so one of the 17 to earn before applying (M23); cr12 is optional.
    expect(courseFacts(COURSES, progress, STAGES)).toEqual({ total: 47, done: 3, badges: 37, badgesEarned: 2, beforeApplying: 17, beforeApplyingDone: 1 });
  });

  it("adds up the stated hours, ranges and minutes included", () => {
    const made = (length: string): Course => ({ provider: "Anthropic", title: "Made up", url: "https://example.com/", length, badge: false, phase: 1 });
    expect(knownHours([made("2–4 h"), made("5 lessons · 45 min"), made("12 lessons · 1.5 h"), made("")])).toEqual({ low: 4.25, high: 6.25, courses: 3 });
    // Every "N h" and "N min" part adds up (M23): "1 h 45 min" is 1.75 h, not 1 h.
    expect(knownHours([made("1 h 45 min")]).low).toBeCloseTo(1.75);
    expect(knownHours([made("Study 58 min + 53 min · lab assessment 45 min")]).low).toBeCloseTo(2.6);
    expect(knownHours([made("Study 58 min + 53 min · lab assessment 45 min")]).high).toBeCloseTo(2.6);
    // The courses before M23 give the same totals as before.
    const before = knownHours(COURSES.slice(0, 32));
    expect(before.courses).toBe(21);
    expect(before.low).toBeCloseTo(47 + 7 / 60);
    expect(before.high).toBeCloseTo(52 + 7 / 60);
    const hours = knownHours(COURSES);
    expect(hours.courses).toBe(30);
    expect(hours.low).toBeCloseTo(47 + 7 / 60 + 15.45 + 4);
    expect(hours.high).toBeCloseTo(52 + 7 / 60 + 15.45 + 4);
    expect(formatHours(knownHours(COURSES))).toBe("67–72 h");
    expect(formatHours({ low: 40, high: 40 })).toBe("40 h");
    // The header fact: the total, and how many of all the courses state a length.
    // The three path courses (M14) state no length: their notes never count, the 40 min included.
    // Nor do M27's three: two give only a note, and "20-question quiz" is no length in time.
    expect(statedLength(knownHours(COURSES), COURSES.length)).toBe("67–72 h (30 of 47 courses)");
  });
});

describe("tag filter (badges, top picks, phases)", () => {
  const options = courseTagOptions(COURSES, COURSE_PHASE_SHORT_NAMES, null, STAGES);
  const tags = options.map((o) => o.value).filter(Boolean);

  it("offers everything, badges, top picks, before applying, the phases that still hold a course, then the badge phases (M23)", () => {
    expect(options.slice(0, 4)).toEqual([
      { value: "", label: "All courses" },
      { value: "badge", label: "With a badge" },
      { value: "top-pick", label: "Top picks" },
      { value: "before-applying", label: "Before applying" },
    ]);
    expect(options.slice(4).map((o) => o.value)).toEqual([
      "phase-1",
      "phase-4",
      "phase-5",
      "phase-7",
      "phase-8",
      "stage-badges-claude",
      "stage-badges-openai",
      "stage-badges-msft-google-mongodb",
    ]);
    // Badge phases by name; their dates are on the chips.
    expect(options.slice(4).map((o) => o.label)).toEqual([
      "Phase 1 · Foundations",
      "Phase 4 · Agents",
      "Phase 5 · Project 2",
      "Phase 7 · Evaluation",
      "Phase 8 · Portfolio",
      "Badges · Claude Academy",
      "Badges · OpenAI",
      "Badges · Microsoft, Google and more",
    ]);
  });

  it("reads ?tag= only when the page offers it", () => {
    expect(filterFromRecord({ tag: "badge" }, tags)).toEqual({ q: "", status: "all", tag: "badge" });
    expect(filterFromRecord({ tag: "nonsense" }, tags)).toEqual(EMPTY_FILTER);
    // Pages without a tag filter ignore it.
    expect(filterFromRecord({ tag: "badge" })).toEqual(EMPTY_FILTER);
    expect(filterFromParams(new URLSearchParams("q=evals&tag=phase-7"), tags)).toEqual({ q: "evals", status: "all", tag: "phase-7" });
  });

  it("writes it to the URL, counts it as a filter and keys it", () => {
    expect(filterSearch({ q: "", status: "all", tag: "badge" }, "")).toBe("?tag=badge");
    expect(filterSearch(EMPTY_FILTER, "?tag=badge&q=x")).toBe("");
    expect(isFilterActive({ q: "", status: "all", tag: "badge" })).toBe(true);
    expect(isFilterActive({ q: "", status: "all", tag: "" })).toBe(false);
    expect(filterKey({ q: "", status: "all", tag: "badge" })).not.toBe(filterKey(EMPTY_FILTER));
    expect(filterKey({ q: "a", status: "all" })).toBe(filterKey({ q: "a", status: "all", tag: "" }));
  });

  it("shows only the matching rows and cards", () => {
    const entries = filterEntries(coursesView(COURSES, COURSE_GROUPS, PHASES, done("cr5"), null, STAGES));
    const shown = (tag: string, status: "all" | "done" = "all") => [...computeVisibility(entries, { q: "", status, tag }).items];
    expect(shown("badge")).toHaveLength(37);
    expect(new Set(shown("top-pick"))).toEqual(new Set(["cr4", "cr5", "cr25", "cr26", "cr27", "cr28"]));
    expect(new Set(shown("before-applying"))).toEqual(new Set(beforeApplyingIds(STAGES)));
    // A course in a badge phase is listed under it, no longer under its roadmap phase (M23).
    expect(new Set(shown("phase-7"))).toEqual(new Set(["cr3"]));
    expect(new Set(shown("stage-badges-openai"))).toEqual(new Set(["cr4", "cr5", "cr6", "cr7", "cr8", "cr33", "cr9", "cr10", "cr11", "cr45", "cr46", "cr47"]));
    expect(shown("stage-badges-openai", "done")).toEqual(["cr5"]);
    expect(new Set(shown("stage-badges-claude"))).toEqual(new Set(["cr28", "cr17", "cr18", "cr20", "cr26", "cr27", "cr25", "cr12", "cr19", "cr14"]));
    expect(new Set(shown("stage-badges-msft-google-mongodb"))).toEqual(
      new Set(["cr34", "cr35", "cr37", "cr40", "cr41", "cr36", "cr38", "cr39", "cr42", "cr43", "cr44"]),
    );
    expect(computeVisibility(entries, { q: "", status: "all", tag: "stage-badges-claude" }).sections).toEqual(new Set(["anthropic"]));
    // Rows without tags (every other page) never match a tag.
    const plain: FilterEntry = { id: "l1-1", text: "python", done: false, noted: false, starred: false, inProgress: false, section: "phase-1" };
    expect(matchesEntry(plain, { q: "", status: "all", tag: "badge" })).toBe(false);
    expect(matchesEntry(plain, EMPTY_FILTER)).toBe(true);
  });
});

describe("Claude FDE path (M14)", () => {
  const steps = CLAUDE_FDE_PATH.parts.flatMap((p) => p.steps);
  const titleOf = (id: string) => COURSES[Number(id.slice(2)) - 1]?.title;

  /** COURSES.md, "Claude FDE path": | Step | Part | Title on the path | Course | */
  function pathRows() {
    const md = readFileSync(path.join(process.cwd(), "docs", "COURSES.md"), "utf8");
    return md
      .split("\n")
      .filter((line) => /^\| \d+ \| (Build|Deliver) \|/.test(line))
      .map((line) => {
        const [step, part, pathTitle, id] = line.split("|").slice(1, -1).map((cell) => cell.trim());
        return { step: Number(step), part, pathTitle, id };
      });
  }

  it("maps the path to exactly 11 distinct, valid course ids, in path order: 9 Build, then 2 Deliver", () => {
    expect(CLAUDE_FDE_PATH.parts.map((p) => [p.key, p.title, p.steps.length])).toEqual([
      ["build", "Build", 9],
      ["deliver", "Deliver", 2],
    ]);
    expect(steps.map((s) => s.id)).toEqual(["cr15", "cr28", "cr30", "cr29", "cr13", "cr16", "cr20", "cr18", "cr21", "cr31", "cr32"]);
    expect(new Set(steps.map((s) => s.id)).size).toBe(11);
    for (const s of steps) {
      expect(parseField(tickableIdSchema, s.id, "itemId"), s.id).toEqual({ ok: true, value: s.id });
      expect(titleOf(s.id), s.id).toBeDefined();
    }
  });

  it("matches the plan's path table, step by step", () => {
    const rows = pathRows();
    expect(rows).toHaveLength(11);
    let n = 0;
    for (const part of CLAUDE_FDE_PATH.parts) {
      for (const step of part.steps) {
        expect(rows[n], step.id).toEqual({ step: n + 1, part: part.title, pathTitle: step.pathTitle, id: step.id });
        n += 1;
      }
    }
  });

  it("tracks each step with the course of the same title, except step 4, which says so", () => {
    for (const s of steps) {
      if (s.id === "cr29") continue;
      expect(titleOf(s.id).toLowerCase(), s.id).toBe(s.pathTitle.toLowerCase());
      expect(s.note, s.id).toBeUndefined();
    }
    const four = steps[3];
    expect(four).toMatchObject({ id: "cr29", pathTitle: "Choosing the right Claude model" });
    expect(four.note).toContain("may use a different version");
    expect(pathNotes(CLAUDE_FDE_PATH)).toEqual([
      "Step 4, “Choosing the right Claude model”, is tracked by the tutorial “Choosing a Claude model for work”; the path may use a different version.",
    ]);
    // A step note is the row's why line, so it can't be a top pick's (that line is taken).
    for (const s of steps) if (s.note) expect(COURSES[Number(s.id.slice(2)) - 1].topPick, s.id).toBeUndefined();
  });

  it("links to the official path page and numbers the steps 1 to 11", () => {
    expect(CLAUDE_FDE_PATH.url).toBe("https://anthropic-partners.skilljar.com/path/claude-fde");
    expect(CLAUDE_FDE_PATH.name).toBe("Claude FDE path");
    const numbered = pathSteps(CLAUDE_FDE_PATH);
    expect([...numbered.entries()].map(([id, v]) => [id, v.n, v.part])).toEqual(steps.map((s, i) => [s.id, i + 1, i < 9 ? "build" : "deliver"]));
  });

  it("appends the three new courses with only confirmed facts", () => {
    const [foundations, delivery, adoption] = COURSES.slice(29);
    expect(foundations).toEqual({
      provider: "Anthropic",
      title: "Claude Platform and Model Foundations",
      url: "https://anthropic-partners.skilljar.com/path/claude-fde/claude-platform-model-foundations",
      length: "",
      lengthNote: "Length: see the path page",
      access: "partner",
      badge: false,
      phase: 1,
    });
    expect(delivery).toEqual({
      provider: "Anthropic",
      title: "Delivery Methodology",
      url: CLAUDE_FDE_PATH.url,
      length: "",
      lengthNote: "About 40 min by third-party accounts; see the path page",
      access: "partner",
      badge: false,
      phase: 8,
    });
    expect(adoption).toEqual({
      provider: "Anthropic",
      title: "Driving enterprise adoption of Claude",
      url: "https://anthropic.skilljar.com/driving-enterprise-adoption-of-claude",
      length: "",
      lengthNote: "Length: see the course page",
      badge: false,
      phase: 8,
    });
    // Deliver sits with cr27 (Deploying Claude Enterprise), Foundations with cr13 (Claude Platform 101).
    expect(delivery.phase).toBe(COURSES[26].phase);
    expect(adoption.phase).toBe(COURSES[26].phase);
    expect(foundations.phase).toBe(COURSES[12].phase);
    // Only the partner courses are marked partner; no earlier course changes.
    expect(COURSES.flatMap((c, i) => (c.access === "partner" ? [courseId(i)] : []))).toEqual(["cr30", "cr31"]);
    expect(COURSES.slice(0, 29).some((c) => c.lengthNote !== undefined)).toBe(false);
    expect(COURSES_PATH_DISCLAIMER).toContain("11 Dec 2026");
  });

  it("labels the path's rows, and partner courses, with outlined tags; others carry neither", () => {
    const cards = coursesView(COURSES, COURSE_GROUPS, PHASES, empty, CLAUDE_FDE_PATH);
    const rows = cards.flatMap((card) => card.rows);
    const rowOf = (id: string) => rows.find((r) => r.id === id)!;
    const ids = new Set(steps.map((s) => s.id));
    expect(pathChip(CLAUDE_FDE_PATH)).toEqual({ label: "Claude FDE path", variant: "tag" });
    expect(PARTNER_CHIP).toEqual({ label: "Partner Academy", variant: "tag" });
    for (const r of rows) {
      const labels = r.chips?.map((x) => x.label) ?? [];
      expect(labels.includes("Claude FDE path"), r.id).toBe(ids.has(r.id));
      expect(r.tags?.includes("claude-fde"), r.id).toBe(ids.has(r.id));
    }
    expect(rowOf("cr13").chips?.map((x) => x.label)).toEqual(["Badge", "Claude FDE path", "Phase 1 · Foundations"]);
    expect(rowOf("cr30").chips?.map((x) => x.label)).toEqual(["Partner Academy", "Claude FDE path", "Phase 1 · Foundations"]);
    expect(rowOf("cr31").chips?.map((x) => x.label)).toEqual(["Partner Academy", "Claude FDE path", "Phase 8 · Portfolio"]);
    expect(rowOf("cr32").chips?.map((x) => x.label)).toEqual(["Claude FDE path", "Phase 8 · Portfolio"]);
    // Unconfirmed lengths show their note; no chip or line claims a badge for the new courses.
    expect(rowOf("cr30").meta).toBe("Length: see the path page");
    expect(rowOf("cr31").meta).toBe("About 40 min by third-party accounts; see the path page");
    expect(courseMeta(COURSES[31])).toBe("Length: see the course page");
    // The row of step 4 says the path may use another version; top picks keep their line.
    expect(rowOf("cr29").why).toBe(steps[3].note);
    expect(rowOf("cr29").whyLead).toBeUndefined();
    expect(rowOf("cr28").whyLead).toBe(TOP_PICK_LEAD);
    // Searchable by the label, the full name and "partner".
    expect(rowSearchText(rowOf("cr16"))).toContain("claude fde path");
    expect(rowSearchText(rowOf("cr16"))).toContain("forward deployed engineer");
    expect(rowSearchText(rowOf("cr30"))).toContain("partner academy");
    // No chip in a status style.
    for (const r of rows) for (const chip of r.chips ?? []) expect(["tag", "neutral"]).toContain(chip.variant);
  });

  it("orders the path as two parts, and numbers each path row for the path view only", () => {
    expect(coursePathOrder(CLAUDE_FDE_PATH)).toEqual([
      { key: "build", title: "Build", range: "Steps 1 to 9", ids: steps.slice(0, 9).map((s) => s.id) },
      { key: "deliver", title: "Deliver", range: "Steps 10 and 11", ids: ["cr31", "cr32"] },
    ]);
    const cards = coursesView(COURSES, COURSE_GROUPS, PHASES, empty, CLAUDE_FDE_PATH);
    const rows = cards.flatMap((c) => c.rows);
    // The step number shows only under the path filter; the row has no index of its own.
    expect(steps.map((s) => rows.find((r) => r.id === s.id)?.tagIndex)).toEqual(steps.map((_, i) => ({ tag: "claude-fde", index: `${i + 1}.` })));
    for (const r of rows) expect(r.index, r.id).toBeUndefined();
    expect(rows.filter((r) => r.tagIndex)).toHaveLength(11);
    // Search doesn't match a step number.
    expect(rowSearchText(rows.find((r) => r.id === "cr29")!)).not.toMatch(/\b4\./);
    // Without the path, nothing changes on the rows.
    expect(coursesView(COURSES, COURSE_GROUPS, PHASES, empty).flatMap((c) => c.rows).some((r) => r.tagIndex)).toBe(false);
  });

  it("keeps every path row in one card (the Anthropic one), so each row is mounted once", () => {
    const cards = coursesView(COURSES, COURSE_GROUPS, PHASES, empty, CLAUDE_FDE_PATH);
    expect(pathHostCard(cards, CLAUDE_FDE_PATH)?.key).toBe("anthropic");
    expect(pathHostCard(cards.slice(0, 2), CLAUDE_FDE_PATH)).toBeUndefined();
  });

  it("words the step range, and gives a part with no steps no range", () => {
    expect(stepRange([1, 2, 3, 4, 5, 6, 7, 8, 9])).toBe("Steps 1 to 9");
    expect(stepRange([10, 11])).toBe("Steps 10 and 11");
    expect(stepRange([3])).toBe("Step 3");
    expect(stepRange([])).toBe("");
    const withEmpty = { ...CLAUDE_FDE_PATH, parts: [...CLAUDE_FDE_PATH.parts, { key: "deliver" as const, title: "Later", steps: [] }] };
    expect(coursePathOrder(withEmpty).at(-1)).toEqual({ key: "deliver", title: "Later", range: "", ids: [] });
  });

  it("counts progress out of 11, split into Build and Deliver", () => {
    expect(pathProgress(CLAUDE_FDE_PATH, empty)).toEqual({
      done: 0,
      total: 11,
      parts: [
        { key: "build", title: "Build", done: 0, total: 9 },
        { key: "deliver", title: "Deliver", done: 0, total: 2 },
      ],
    });
    // A course outside the path doesn't count, and a note alone isn't done.
    const progress: ProgressMap = new Map([
      ["cr13", rec({ done: true })],
      ["cr29", rec({ done: true })],
      ["cr32", rec({ done: true })],
      ["cr1", rec({ done: true })],
      ["cr16", rec({ note: "Halfway." })],
    ]);
    expect(pathProgress(CLAUDE_FDE_PATH, progress)).toMatchObject({ done: 3, total: 11, parts: [{ done: 2, total: 9 }, { done: 1, total: 2 }] });
  });

  it("offers the path in the page filter, after top picks and before applying, and filters to exactly its 11", () => {
    const options = courseTagOptions(COURSES, COURSE_PHASE_SHORT_NAMES, CLAUDE_FDE_PATH);
    expect(options[4]).toEqual({ value: "claude-fde", label: "Claude FDE path, in order" });
    expect(options.slice(5).map((o) => o.value)).toEqual(["phase-1", "phase-2", "phase-4", "phase-5", "phase-6", "phase-7", "phase-8"]);
    const tags = options.map((o) => o.value).filter(Boolean);
    expect(filterFromRecord({ tag: "claude-fde" }, tags)).toEqual({ q: "", status: "all", tag: "claude-fde" });
    const entries = filterEntries(coursesView(COURSES, COURSE_GROUPS, PHASES, done("cr20"), CLAUDE_FDE_PATH));
    expect(new Set(computeVisibility(entries, { q: "", status: "all", tag: "claude-fde" }).items)).toEqual(new Set(steps.map((s) => s.id)));
    expect([...computeVisibility(entries, { q: "", status: "done", tag: "claude-fde" }).items]).toEqual(["cr20"]);
  });
});
