// M15: short roadmap task titles with descriptions (PLAN M15, design spec 17). The 14 long titles
// became short ones; their old text moved, word for word, into the description. Ids, order and
// counts never change, so saved progress stays on the same tasks.
import { describe, expect, it } from "vitest";
import { LABS } from "@/content/labs";
import { trackerContent as c } from "@/content/tracker-data";
import { phaseTaskDescriptions, phaseTaskId } from "@/lib/ids";
import { roadmapView, rowSearchText } from "@/lib/views";

const tasks = c.phases.flatMap((p) => p.tasks.map((t, j) => ({ id: phaseTaskId(p.n, j), title: t[0], tag: t[1], description: t[2] })));

/** The approved short titles (PLAN M15) and each task's text before M15, pinned word for word. */
const DESCRIBED: Record<string, { title: string; description: string }> = {
  "l1-6": { title: "Token counting and cost per call", description: "Count tokens and cost per call; compare model tiers and prompt caching on one task" },
  "l1-7": { title: "Structured-extraction test", description: "Build a structured-extraction test: 30 examples with expected outputs and an accuracy score" },
  "l2-6": {
    title: "NexusRAG one-page design doc",
    description:
      "Write the NexusRAG one-page design doc: start with a use-case qualification check (clear user and pain, data available, cost of a wrong answer, measurable success), then the customer scenario, FAA dataset, success metrics, and a short pilot plan (baseline, success criteria, smallest useful deployment, risks and permissions, onboarding). Rehearse it as a mock discovery call",
  },
  "l3-8": {
    title: "NexusRAG handover doc and demo script",
    description: "Handover doc with a short adoption plan (who uses it, how they learn it, feedback loop, usage metric) and 5-minute demo script for NexusRAG",
  },
  "l3-9": { title: "Portfolio v1: public deploy", description: "Portfolio v1 by 17 Jan: public HTTPS deploy (the same AWS deploy as l6-5), README, 2-minute demo and real eval numbers" },
  "l4-7": {
    title: "Prompt-injection and permission basics",
    description: "Prompt-injection and permission basics: scope each tool, validate inputs and outputs, test with attack prompts",
  },
  "l4-9": { title: "Agent test suite", description: "Build a small agent test suite: 10 tasks with expected outcomes and a tool-call log" },
  "l4-10": {
    title: "Claude SDKs: Messages API and Agent SDK",
    description: "Claude SDKs: the Python SDK for the Messages API, then the Claude Agent SDK. Build a small agent with tools",
  },
  "l4-11": { title: "OpenAI SDKs: Agents SDK and Codex SDK", description: "OpenAI SDKs: the Agents SDK and the Codex SDK. Rebuild the same agent and compare the two" },
  "l4-12": {
    title: "Run an open-weight model locally",
    description:
      "Run an open-weight model locally (Ollama or vLLM), swap it into NexusRAG behind the same interface, then compare answer quality, speed and cost with the hosted model",
  },
  "l5-5": {
    title: "AI SRE agent: design and handover docs",
    description: "Design doc first, then handover doc with a short adoption plan and 5-minute demo script for the AI SRE agent",
  },
  "l5-6": { title: "Ticketing or Slack connector", description: "Integrate a ticketing or Slack connector: file a ticket or post an incident summary after human approval" },
  "l6-6": { title: "Customer security note for AWS", description: "Write the one-page customer security note for the AWS deployment: data flow, IAM scope, logging, PII" },
  "l7-6": {
    title: "AI Research Agent: design and handover docs",
    description: "Design doc first, then handover doc with a short adoption plan and 5-minute demo script for the AI Research Agent",
  },
};

/** Descriptions added after M15 to tasks outside Phase 9, word for word (M24, design spec 24.2: l6-5 takes l3-9's work). */
const LATER_DESCRIBED: Record<string, string> = {
  "l3-2": "Embeddings in production: what an embedding is, embedding models and dimensions, and the cost per token; batching texts within the provider's input limits; HTTP 429 rate limits and transient errors with retries (exponential backoff and jitter, a retry cap, timeouts); idempotency (the same chunk embedded twice gives the same stored result) and a deterministic fake provider for tests. Target: Sat 26 Dec 2026",
  // M31 (design spec 28): the task's three parts are in content/parts.ts.
  "l3-5": "Three required parts, in order: measure, fix what you found, check the score.",
  "l6-5": "Portfolio v1 by 31 Jan, in the first week of this phase: public HTTPS deploy of NexusRAG, README, 2-minute demo and real eval numbers",
  // M30 (design spec 27).
  "l10-1":
    "Pick an open-source app with a SQL database, an open licence and one module that calculates something, such as prices or fees. Use an LLM to draft its business rules in plain English, then check each rule against the code",
  "l10-2":
    "Save the old module's output for 500 generated transactions, rewrite the module, replay them all in CI and fail the build on any difference, rounding included. Finish with a design doc, a handover doc and a 5-minute demo script",
  "l10-3":
    "Give each document the roles allowed to read it and filter on them before the vector search, on the server. Test with 30+ questions that include deliberate leak attempts",
  "l10-4":
    "Send easy questions to a cheaper model and hard ones to a stronger one, reuse answers to near-identical questions within the same tenant and role only, and hide personal data in prompts and logs. Report before-and-after numbers from the eval set",
  "l10-5":
    "Offer narrow, typed tools through an MCP server: reads run on their own, every write waits for human approval, each call is logged and the run stops at a fixed number of steps",
  "l10-6":
    "Grow the eval set to 50+ cases, including prompt injection, and block the merge when quality drops or answers slow down past a set limit. Write one page on a regression it caught: what broke, why, and the fix",
  // M29 (design spec 26; l11-* were l10-* until M30).
  "l7-7":
    "Needs the NexusRAG eval set (l2-7) first: rebuild one step in DSPy (a library that tunes prompts from examples and a score), optimize it on part of the set, then compare it with the hand-written prompt on the rest. If the phase runs late, move this one first",
  "l7-8": "Turn questions into SQL with read-only database access, and score it by comparing query results with the expected ones",
  "l11-1": "Clean a dataset, train a simple model and write a basic PyTorch training loop",
  // M39 adds distillation.
  "l11-2":
    "Fine-tune with LoRA (training a small add-on, not the whole model) and compare it with prompting on the same test set. Then try distillation (teaching a small model from a larger one's answers): replace one paid API call with the small model and use evals to show whether quality holds. Check the provider's terms before training on its outputs",
  "l11-3": "Prepare documents with Spark, answer questions over them and track the runs in MLflow",
  // M39 (design spec 31): optional Phase 12.
  "l12-1":
    "Give agents one small ticket in a Docker sandbox. They write tests and code, a second agent reviews, and GitHub Actions runs the checks. A person approves the merge",
  "l12-2": "Hold a mock interview by voice, score each answer against a written guide and save weak spots so the next session returns to them",
  // M36: the free route to the Google Cloud Professional Agentic Architect exam.
  "l4-13":
    "Free route to the Google Cloud Professional Agentic Architect exam, run by Hack2skill with Google Cloud. Register for Cohort 2 by 15 January 2027, complete your Google Developer Profile, join GEAR, finish the learning path below and pass the 20-minute test on cloud, Python and agents. The six-week course and the exam are on the Certifications page",
  // M38: Google and Kaggle's free evaluation course.
  "l6-7":
    "Free online course from Google and Kaggle: build a complete eval (a repeatable test) for an AI agent, one step a day. Register on Kaggle now and verify your phone number before 25 January. Plan 3 to 4 hours a day: 2 to 3 for the whitepaper and codelab, plus a 45 to 60 minute livestream, which is recorded",
};

describe("roadmap task titles (M15)", () => {
  it("are at most 80 characters; instructions go in the description", () => {
    const long = tasks.filter((t) => t.title.length > 80).map((t) => `${t.id} (${t.title.length})`);
    expect(long).toEqual([]);
  });

  it("keep every task id and the count per phase (80 tasks, Phase 9 appended in M21, Phase 10 in M30, before the optional phase; l4-13 in M36; l6-7 in M38; Phase 12 in M39)", () => {
    expect(c.phases.map((p) => p.tasks.length)).toEqual([7, 8, 9, 13, 6, 7, 8, 5, 6, 6, 3, 2]);
    expect(tasks).toHaveLength(80);
    expect(tasks.map((t) => t.id)).toEqual(c.phases.flatMap((p) => p.tasks.map((_, j) => `l${p.n}-${j + 1}`)));
  });

  it("give exactly the 14 tasks their approved short title and their old text, word for word, as the description", () => {
    // Phase 9's three described tasks (M21) are pinned with the rest of Phase 9 below.
    // l6-5's (M24) is pinned on its own: its title stays, its description is new text.
    const described = tasks.filter((t) => t.description !== undefined && !t.id.startsWith("l9-") && !(t.id in LATER_DESCRIBED));
    expect(described.map((t) => t.id)).toEqual(Object.keys(DESCRIBED));
    for (const t of described) expect({ title: t.title, description: t.description }, t.id).toEqual(DESCRIBED[t.id]);
  });

  it("have no empty descriptions; every other task is a plain [title, tag]", () => {
    for (const p of c.phases) for (const t of p.tasks) expect(t.length === 2 || (t.length === 3 && t[2]!.trim() !== ""), t[0]).toBe(true);
  });

  it("give l6-5 its M24 description and keep its title (design spec 24.2)", () => {
    const t = tasks.find((x) => x.id === "l6-5")!;
    expect([t.title, t.description]).toEqual(["Deploy NexusRAG or major components to AWS", LATER_DESCRIBED["l6-5"]]);
  });

  it("list the descriptions by task id (the Claude export reads this)", () => {
    const phase9 = PHASE_9.flatMap(([id, , , description]) => (description ? [[id, description]] : []));
    expect(Object.fromEntries(phaseTaskDescriptions(c))).toEqual({
      ...Object.fromEntries(Object.entries(DESCRIBED).map(([id, d]) => [id, d.description])),
      ...LATER_DESCRIBED,
      ...Object.fromEntries(phase9),
    });
  });
});

/** Phase 9 (M21, design spec 21.2; l9-4 reworded and l9-6 retired in M23, 23.2; l9-4 re-dated in M24, 24.1), word for word: [id, title, tag, description?]. */
const PHASE_9: [string, string, string, string?][] = [
  ["l9-1", "Classic system design: scaling, caching, queues, databases and consistency", "System design"],
  [
    "l9-2",
    "AI system design: RAG and agents at scale, evals, monitoring, cost and latency",
    "System design",
    "Go deeper than l8-4: design RAG and agent systems end to end, with evals, monitoring, cost and latency budgets",
  ],
  ["l9-3", "Timed system design mock interviews with written feedback", "System design · Interviews"],
  ["l9-4", "Wave 1 applications: a short targeted list", "Job search", "A short targeted list once AIF-C01 and SAA-C03 are passed and the core badges are earned (from early May)"],
  ["l9-5", "Add each new certification and badge to your CV, LinkedIn and portfolio", "Career"],
  ["l9-6", "Wave 2: the full application push", "Job search", "The full push once AIP-C01 is passed (mid-June)"],
];

describe("Phase 9 and the l8-5 retitle (M21; retitled and re-dated in M23)", () => {
  it("appends Phase 9 after Phase 8 with its title, dates and six stored tasks, word for word", () => {
    const p9 = c.phases[8];
    expect({ n: p9.n, title: p9.title, start: p9.start, end: p9.end }).toEqual({
      n: 9,
      title: "System design and applications",
      start: "2027-05-06",
      end: "2027-05-19",
    });
    expect(tasks.filter((t) => t.id.startsWith("l9-")).map((t) => [t.id, t.title, t.tag, ...(t.description ? [t.description] : [])])).toEqual(PHASE_9);
    // The longest title is l9-2, at 78 characters.
    expect(Math.max(...PHASE_9.map(([, title]) => title.length))).toBe(78);
  });

  it("retitles l8-5 to the application kit, keeping its id and tag", () => {
    expect(c.phases[7].tasks[4]).toEqual(["Prepare the application kit: target list, CV, LinkedIn and cover note", "Job search"]);
  });

  it("puts the phases in date order: each starts the day after the one before ends, no overlap", () => {
    c.phases.forEach((p, i) => {
      expect(p.n, p.title).toBe(i + 1);
      expect(p.start <= p.end, p.title).toBe(true);
      if (i > 0) expect(p.start > c.phases[i - 1].end, p.title).toBe(true);
    });
  });
});

describe("the roadmap view with descriptions", () => {
  const rows = roadmapView(c, new Map(), "2026-12-14", LABS).flatMap((card) => card.rows);
  const row = (id: string) => rows.find((r) => r.id === id)!;

  it("shows the short title, the tag and the description", () => {
    expect(row("l2-6")).toMatchObject({ title: "NexusRAG one-page design doc", meta: "FDE craft", description: DESCRIBED["l2-6"].description });
  });

  it("gives tasks without a description no description field", () => {
    expect("description" in row("l2-5")).toBe(false);
  });

  it("lets search find a task by words only in its description", () => {
    expect(rowSearchText(row("l2-6"))).toContain("qualification");
    expect(rowSearchText(row("l4-12"))).toContain("ollama");
    expect(rows.filter((r) => rowSearchText(r).includes("qualification")).map((r) => r.id)).toEqual(["l2-6"]);
  });
});
