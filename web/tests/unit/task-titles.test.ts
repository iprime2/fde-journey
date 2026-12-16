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
  "l3-7": { title: "Portfolio v1: public deploy", description: "Portfolio v1 by 17 Jan: public HTTPS deploy (the same AWS deploy as l6-5), README, 2-minute demo and real eval numbers" },
  "l3-8": {
    title: "NexusRAG handover doc and demo script",
    description: "Handover doc with a short adoption plan (who uses it, how they learn it, feedback loop, usage metric) and 5-minute demo script for NexusRAG",
  },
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

describe("roadmap task titles (M15)", () => {
  it("are at most 80 characters; instructions go in the description", () => {
    const long = tasks.filter((t) => t.title.length > 80).map((t) => `${t.id} (${t.title.length})`);
    expect(long).toEqual([]);
  });

  it("keep every task id and the count per phase (58 tasks)", () => {
    expect(c.phases.map((p) => p.tasks.length)).toEqual([7, 8, 8, 12, 6, 6, 6, 5]);
    expect(tasks).toHaveLength(58);
    expect(tasks.map((t) => t.id)).toEqual(c.phases.flatMap((p) => p.tasks.map((_, j) => `l${p.n}-${j + 1}`)));
  });

  it("give exactly the 14 tasks their approved short title and their old text, word for word, as the description", () => {
    const described = tasks.filter((t) => t.description !== undefined);
    expect(described.map((t) => t.id)).toEqual(Object.keys(DESCRIBED));
    for (const t of described) expect({ title: t.title, description: t.description }, t.id).toEqual(DESCRIBED[t.id]);
  });

  it("have no empty descriptions; every other task is a plain [title, tag]", () => {
    for (const p of c.phases) for (const t of p.tasks) expect(t.length === 2 || (t.length === 3 && t[2]!.trim() !== ""), t[0]).toBe(true);
  });

  it("list the descriptions by task id (the Claude export reads this)", () => {
    expect(Object.fromEntries(phaseTaskDescriptions(c))).toEqual(Object.fromEntries(Object.entries(DESCRIBED).map(([id, d]) => [id, d.description])));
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
