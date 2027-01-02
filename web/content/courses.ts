// Courses & badges: vendor courses from OpenAI, Anthropic, Microsoft, Google, MongoDB and NVIDIA,
// each placed in the roadmap phase where it fits; a course in a badge phase (content/stages.ts,
// M23) shows that phase instead. Copied from the approved content plan, web/docs/COURSES.md (2026-11-26); a unit
// test checks this list against the plan's table. This content lives only in the app (the old
// tracker artifact never had it).
//
// Ids are `cr{n}` from the position in COURSES (lib/ids.ts, courseId). Append only: never reorder
// or delete, or saved progress would move to another course.
import type { Course, CourseProvider } from "./types";

export const COURSES: readonly Course[] = [
  // cr1
  {
    provider: "OpenAI",
    title: "AI app development: concept to production",
    url: "https://developers.openai.com/tracks/ai-application-development",
    length: "2–4 h",
    level: "Intermediate",
    badge: false,
    phase: 1,
  },
  // cr2
  {
    provider: "OpenAI",
    title: "Building agents",
    url: "https://developers.openai.com/tracks/building-agents",
    length: "1–3 h",
    level: "Beginner",
    badge: false,
    phase: 4,
  },
  // cr3
  {
    provider: "OpenAI",
    title: "Model optimization",
    url: "https://developers.openai.com/tracks/model-optimization",
    length: "1–2 h",
    level: "Advanced",
    badge: false,
    phase: 7,
  },
  // cr4
  {
    provider: "OpenAI Academy",
    title: "Scope AI Solutions",
    url: "https://academy.openai.com/public/courses/scope-ai-solutions-kjplw",
    length: "",
    badge: true,
    phase: 8,
    topPick: "scoping a customer's problem into a solution plan",
  },
  // cr5
  {
    provider: "OpenAI Academy",
    title: "Evaluate AI Applications",
    url: "https://academy.openai.com/public/courses/evaluate-ai-applications-pxds7",
    length: "",
    badge: true,
    phase: 7,
    topPick: "evals, the tests that show whether an AI app's answers are good enough",
  },
  // cr6
  {
    provider: "OpenAI Academy",
    title: "Design and Build Agentic Systems",
    url: "https://academy.openai.com/public/courses/design-and-build-agentic-systems-k5uke",
    length: "",
    badge: true,
    phase: 4,
  },
  // cr7
  {
    provider: "OpenAI Academy",
    title: "Build with Retrieval-Augmented Generation",
    url: "https://academy.openai.com/public/courses/build-with-retrieval-augmented-generation-2v6xg",
    length: "",
    badge: true,
    phase: 2,
  },
  // cr8
  {
    provider: "OpenAI Academy",
    title: "Optimize AI Application Performance",
    url: "https://academy.openai.com/public/courses/optimize-ai-application-performance-1k50h",
    length: "",
    badge: true,
    phase: 7,
  },
  // cr9
  {
    provider: "OpenAI Academy",
    title: "Get Started with Codex",
    url: "https://academy.openai.com/public/courses/get-started-with-codex-jkhsq",
    length: "",
    badge: true,
    phase: 4,
  },
  // cr10
  {
    provider: "OpenAI Academy",
    title: "Extend Codex Workflows",
    url: "https://academy.openai.com/public/courses/extend-codex-workflows-4e61p",
    length: "",
    badge: true,
    phase: 5,
  },
  // cr11
  {
    provider: "OpenAI Academy",
    title: "Scale Codex Across Governed Teams and Systems",
    url: "https://academy.openai.com/public/courses/scale-codex-across-teams-and-systems-jr83a",
    length: "",
    badge: true,
    phase: 5,
  },
  // cr12
  {
    provider: "Anthropic",
    title: "Building with the Claude API",
    url: "https://academy.claude.com/courses/building-with-the-claude-api",
    length: "67 lessons · 9 h",
    badge: true,
    phase: 1,
  },
  // cr13
  {
    provider: "Anthropic",
    title: "Claude Platform 101",
    url: "https://academy.claude.com/courses/claude-platform-101",
    length: "13 lessons · 1.5 h",
    badge: true,
    phase: 1,
  },
  // cr14
  {
    provider: "Anthropic",
    title: "AI Fluency: Framework and foundations",
    url: "https://academy.claude.com/courses/ai-fluency-framework-foundations",
    length: "14 lessons · 4 h",
    badge: true,
    phase: 1,
  },
  // cr15
  {
    provider: "Anthropic",
    title: "AI capabilities and limitations",
    url: "https://academy.claude.com/courses/ai-capabilities-and-limitations",
    length: "13 lessons · 3.5 h",
    badge: true,
    phase: 1,
  },
  // cr16
  {
    provider: "Anthropic",
    title: "Claude Code 101",
    url: "https://academy.claude.com/courses/claude-code-101",
    length: "12 lessons · 1.5 h",
    badge: true,
    phase: 1,
  },
  // cr17
  {
    provider: "Anthropic",
    title: "Tool use with the Messages API",
    url: "https://academy.claude.com/courses/tool-use-with-the-messages-api",
    length: "9 lessons · 1.5 h",
    badge: true,
    phase: 4,
  },
  // cr18
  {
    provider: "Anthropic",
    title: "Introduction to Model Context Protocol",
    url: "https://academy.claude.com/courses/introduction-to-model-context-protocol",
    length: "10 lessons · 1 h",
    badge: true,
    phase: 4,
  },
  // cr19
  {
    provider: "Anthropic",
    title: "Model Context Protocol: Advanced topics",
    url: "https://academy.claude.com/courses/model-context-protocol-advanced-topics",
    length: "11 lessons · 1.5 h",
    badge: true,
    phase: 4,
  },
  // cr20
  {
    provider: "Anthropic",
    title: "Claude Code in action",
    url: "https://academy.claude.com/courses/claude-code-in-action",
    length: "9 lessons · 1 h",
    badge: true,
    phase: 4,
  },
  // cr21
  {
    provider: "Anthropic",
    title: "Introduction to agent skills",
    url: "https://academy.claude.com/courses/introduction-to-agent-skills",
    length: "6 lessons · 1 h",
    badge: false,
    phase: 4,
  },
  // cr22
  {
    provider: "Anthropic",
    title: "Introduction to subagents",
    url: "https://academy.claude.com/courses/introduction-to-subagents",
    length: "4 lessons · 45 min",
    badge: false,
    phase: 4,
  },
  // cr23
  {
    provider: "Anthropic",
    title: "Building effective human-agent teams (beta)",
    url: "https://academy.claude.com/courses/building-effective-human-agent-teams",
    length: "5 lessons · 45 min",
    badge: true,
    phase: 5,
  },
  // cr24
  {
    provider: "Anthropic",
    title: "The AI-native SDLC playbook",
    url: "https://academy.claude.com/courses/ai-native-sdlc-playbook",
    length: "14 lessons · 1.5 h",
    badge: false,
    phase: 5,
  },
  // cr25
  {
    provider: "Anthropic",
    title: "Claude with Amazon Bedrock",
    url: "https://academy.claude.com/courses/claude-with-amazon-bedrock",
    length: "65 lessons · 8 h",
    badge: true,
    phase: 6,
    topPick: "it pairs with the AWS certifications",
  },
  // cr26
  {
    provider: "Anthropic",
    title: "Introduction to evals",
    url: "https://academy.claude.com/courses/introduction-to-evals",
    length: "4 lessons · 1 h",
    badge: true,
    phase: 7,
    topPick: "evals, the tests that show whether an AI app's answers are good enough",
  },
  // cr27
  {
    provider: "Anthropic",
    title: "Deploying Claude Enterprise with confidence",
    url: "https://academy.claude.com/courses/deploying-claude-enterprise-with-confidence",
    length: "14 lessons · 2.5 h",
    badge: true,
    phase: 8,
    topPick: "rolling Claude out at a customer",
  },
  // cr28
  {
    provider: "Anthropic",
    title: "AI Fluency for builders",
    url: "https://academy.claude.com/courses/ai-fluency-for-builders",
    length: "9 lessons · 3 h",
    badge: true,
    phase: 1,
    topPick: "breaking a customer problem into parts and writing acceptance tests before any code",
  },
  // cr29
  {
    provider: "Anthropic",
    title: "Choosing a Claude model for work",
    url: "https://academy.claude.com/tutorials/choosing-a-claude-model-for-work",
    length: "Tutorial · 7 min",
    badge: false,
    phase: 1,
  },
  // cr30 (M14, 2026-12-11): Claude FDE path, Build. Length and badge not confirmed.
  {
    provider: "Anthropic",
    title: "Claude Platform and Model Foundations",
    url: "https://anthropic-partners.skilljar.com/path/claude-fde/claude-platform-model-foundations",
    length: "",
    lengthNote: "Length: see the path page",
    access: "partner",
    badge: false,
    phase: 1,
  },
  // cr31 (M14): Claude FDE path, Deliver. Its own link isn't confirmed, so the path page. The
  // 40 minutes come from third-party sources, not Anthropic: a note, never a stated length.
  {
    provider: "Anthropic",
    title: "Delivery Methodology",
    url: "https://anthropic-partners.skilljar.com/path/claude-fde",
    length: "",
    lengthNote: "About 40 min by third-party accounts; see the path page",
    access: "partner",
    badge: false,
    phase: 8,
  },
  // cr32 (M14): Claude FDE path, Deliver; linked to its public version. Length and badge not confirmed.
  {
    provider: "Anthropic",
    title: "Driving enterprise adoption of Claude",
    url: "https://anthropic.skilljar.com/driving-enterprise-adoption-of-claude",
    length: "",
    lengthNote: "Length: see the course page",
    badge: false,
    phase: 8,
  },
  // cr33 (M23, 2026-12-17): NVIDIA Deep Learning Institute. Paid, so optional in its badge phase.
  {
    provider: "NVIDIA",
    title: "Building RAG Agents With LLMs",
    url: "https://courses.nvidia.com/courses/course-v1:DLI+S-FX-15+V1/",
    length: "Self-paced · 8 h",
    price: "$90",
    badge: true,
    award: "Certificate",
    phase: 2,
  },
  // cr34 (M23): Microsoft Applied Skills. The credential pages state no price.
  {
    provider: "Microsoft",
    title: "Develop an agent with integrated tools",
    url: "https://learn.microsoft.com/en-us/credentials/applied-skills/develop-an-agent-with-integrated-tools/",
    length: "Study 58 min + 53 min · lab assessment 45 min",
    badge: true,
    award: "Credential",
    phase: 4,
  },
  // cr35 (M23)
  {
    provider: "Microsoft",
    title: "Integrate model context protocol tools with agents in Microsoft Foundry",
    url: "https://learn.microsoft.com/en-us/credentials/applied-skills/integrate-model-context-protocol-tools-with-agents-in-microsoft-foundry/",
    length: "Study 51 min · lab assessment 45 min",
    badge: true,
    award: "Credential",
    phase: 4,
  },
  // cr36 (M23)
  {
    provider: "Microsoft",
    title: "Develop a Generative AI Chat App Using the Microsoft Foundry SDK",
    url: "https://learn.microsoft.com/en-us/credentials/applied-skills/build-a-generative-ai-chat-app/",
    length: "Lab assessment 45 min",
    badge: true,
    award: "Credential",
    phase: 1,
  },
  // cr37 (M23): Google Skills. Labs use credits.
  {
    provider: "Google",
    title: "Engineer AI Agents with Agent Development Kit (ADK)",
    url: "https://www.skills.google/course_templates/1596",
    length: "1 h 45 min",
    costNote: "Uses Google Skills credits",
    badge: true,
    phase: 4,
  },
  // cr38 (M23)
  {
    provider: "Google",
    title: "Inspect Rich Documents with Gemini Multimodality and Multimodal RAG",
    url: "https://www.skills.google/course_templates/981",
    length: "45 min",
    costNote: "Uses Google Skills credits",
    badge: true,
    phase: 2,
  },
  // cr39 (M23): a challenge lab inside a path, so the path page.
  {
    provider: "Google",
    title: "Deploy an Agent with Agent Development Kit",
    url: "https://www.skills.google/paths/3802",
    length: "",
    lengthNote: "Challenge lab in the path “Deploy Production Ready Agents”; see the path page",
    costNote: "Uses Google Skills credits",
    badge: true,
    phase: 6,
  },
  // cr40 (M23): MongoDB University. Free.
  {
    provider: "MongoDB",
    title: "Building RAG Apps Using MongoDB",
    url: "https://learn.mongodb.com/courses/rag-with-mongodb",
    length: "",
    lengthNote: "Length: check the course page",
    badge: true,
    phase: 2,
  },
  // cr41 (M23): its own address isn't known yet, so the MongoDB University catalogue (owner's
  // decision 2026-12-17, design spec 23.16), never a guessed slug.
  {
    provider: "MongoDB",
    title: "Building AI Agents with MongoDB",
    url: "https://learn.mongodb.com/",
    length: "",
    lengthNote: "Length: check the course page",
    badge: true,
    phase: 4,
  },
  // cr42 (M27, 2026-12-21): AWS microcredential, free since 23 Apr 2026 (no Skill Builder subscription).
  {
    provider: "AWS",
    title: "AWS Agentic AI Demonstrated",
    url: "https://www.credly.com/org/amazon-web-services/badge/aws-agentic-ai-demonstrated",
    length: "",
    lengthNote: "Timed hands-on lab assessment; see the badge page",
    badge: true,
    phase: 6,
  },
  // cr43 (M27): Databricks accreditation, a 20-question quiz after the free course.
  {
    provider: "Databricks",
    title: "AI Agent Fundamentals",
    url: "https://www.databricks.com/training/catalog/ai-agent-fundamentals-accreditation-4503",
    length: "20-question quiz",
    badge: true,
    phase: 4,
  },
  // cr44 (M27): Google Skills skill badge. Its pages give two lengths, so none here.
  {
    provider: "Google",
    title: "Prompt Design in Vertex AI",
    url: "https://www.cloudskillsboost.google/course_templates/976",
    length: "",
    lengthNote: "Course and challenge lab; see the course page for its length",
    costNote: "Uses Google Skills credits",
    badge: true,
    phase: 1,
  },
  // cr45 (M37): OpenAI Academy's three Foundations courses, optional.
  {
    provider: "OpenAI Academy",
    title: "AI Foundations",
    url: "https://academy.openai.com/public/courses/ai-foundations-dnq5w",
    length: "70 min",
    level: "Beginner",
    badge: true,
    phase: 1,
  },
  // cr46 (M37).
  {
    provider: "OpenAI Academy",
    title: "Applied AI Foundations",
    url: "https://academy.openai.com/public/courses/applied-ai-foundations-szsmv",
    length: "80 min",
    level: "Intermediate",
    badge: true,
    phase: 1,
  },
  // cr47 (M37).
  {
    provider: "OpenAI Academy",
    title: "Agents and Workflows",
    url: "https://academy.openai.com/public/courses/agents-and-workflows-y0qoc",
    length: "90 min",
    level: "Intermediate",
    badge: true,
    phase: 4,
  },
];

/** One course of the Claude FDE path: the app's course, and the path's own name for it. */
export interface PathStep {
  /** A course id from COURSES (`cr{n}`). */
  id: string;
  /** The title the path gives it; the app's title can differ in case or, for one, in wording. */
  pathTitle: string;
  /** The row's why line, when the app's course may not be the path's own. */
  note?: string;
  /** The same caveat on the path card, naming both titles. */
  cardNote?: string;
}

export interface PathPart {
  key: "build" | "deliver";
  title: string;
  steps: readonly PathStep[];
}

export interface ClaudePath {
  /** Short name: the row label, the filter option and the card title. */
  name: string;
  fullName: string;
  url: string;
  checked: string;
  tag: string;
  parts: readonly PathPart[];
}

/**
 * Anthropic's "Claude Forward Deployed Engineer path" (M14, PLAN.md; COURSES.md, "Claude FDE path").
 * Facts from web search on 2026-12-11: the path page itself couldn't be opened, so nothing here
 * goes beyond what the search results said. Steps in path order: Build (1 to 9), then Deliver.
 */
export const CLAUDE_FDE_PATH: ClaudePath = {
  name: "Claude FDE path",
  fullName: "Claude Forward Deployed Engineer path",
  url: "https://anthropic-partners.skilljar.com/path/claude-fde",
  /** ISO date the facts were gathered. */
  checked: "2026-12-11",
  /** The tag filter's value and the rows' tag (lib/views.ts). */
  tag: "claude-fde",
  parts: [
    {
      key: "build",
      title: "Build",
      steps: [
        { id: "cr15", pathTitle: "AI Capabilities and Limitations" },
        { id: "cr28", pathTitle: "AI Fluency for Builders" },
        { id: "cr30", pathTitle: "Claude Platform and Model Foundations" },
        {
          id: "cr29",
          pathTitle: "Choosing the right Claude model",
          note: "In the path as “Choosing the right Claude model”. This Academy tutorial stands in for it; the path may use a different version.",
          cardNote:
            "Step 4, “Choosing the right Claude model”, is tracked by the tutorial “Choosing a Claude model for work”; the path may use a different version.",
        },
        { id: "cr13", pathTitle: "Claude Platform 101" },
        { id: "cr16", pathTitle: "Claude Code 101" },
        { id: "cr20", pathTitle: "Claude Code in action" },
        { id: "cr18", pathTitle: "Introduction to Model Context Protocol" },
        { id: "cr21", pathTitle: "Introduction to agent skills" },
      ],
    },
    {
      key: "deliver",
      title: "Deliver",
      steps: [
        { id: "cr31", pathTitle: "Delivery Methodology" },
        { id: "cr32", pathTitle: "Driving enterprise adoption of Claude" },
      ],
    },
  ],
};

/**
 * Phase names as the plan's table gives them. Some are shorter than the roadmap's titles ("Project
 * 2" for "Project 2 — AI SRE Agent"). Search matches these full names.
 */
export const COURSE_PHASE_NAMES: Readonly<Record<number, string>> = {
  1: "Foundations",
  2: "RAG and retrieval",
  4: "Agents and harnesses",
  5: "Project 2",
  6: "AWS cloud and deployment",
  7: "Evaluation",
  8: "Portfolio and career",
};

/**
 * Short phase names for the phase chips and the filter options (design spec 5, /courses, v0.7):
 * the same words in both, so a chip can be matched to its option, and short enough that no chip
 * wraps at 320 px ("Phase 1 · Foundations" is the longest).
 */
export const COURSE_PHASE_SHORT_NAMES: Readonly<Record<number, string>> = {
  1: "Foundations",
  2: "RAG",
  4: "Agents",
  5: "Project 2",
  6: "AWS",
  7: "Evaluation",
  8: "Portfolio",
};

/** The page's cards, one per provider, in this order. */
export interface CourseGroup {
  provider: CourseProvider;
  /** Filter section key. */
  key: string;
  title: string;
  sub: string;
}

export const COURSE_GROUPS: readonly CourseGroup[] = [
  {
    provider: "OpenAI",
    key: "openai",
    title: "OpenAI developer tracks",
    sub: "Self-paced tracks on OpenAI's developer site, each with a length and a level. No badge.",
  },
  {
    provider: "OpenAI Academy",
    key: "openai-academy",
    title: "OpenAI Academy",
    sub: "Every course ends with an assessment and an official badge from Accredible, a service that issues digital certificates. Only the three Foundations courses give a length.",
  },
  {
    provider: "Anthropic",
    key: "anthropic",
    title: "Anthropic Claude Academy",
    sub: "Most courses give their lessons and length, and most award a completion badge, marked Badge. Partner Academy marks a course on Anthropic's partner site, where registration is for Claude Partner Network members.",
  },
  {
    provider: "Microsoft",
    key: "microsoft",
    title: "Microsoft Applied Skills",
    sub: "Each credential is a 45-minute interactive lab assessment, with a 72-hour wait before another attempt. Microsoft Learn modules prepare you for it. The credential pages state no price.",
  },
  {
    provider: "Google",
    key: "google",
    title: "Google Skills",
    sub: "Skill badges from hands-on labs. Labs use credits; the free plan's monthly credits may not cover all four, and per-lab costs aren't published.",
  },
  {
    provider: "MongoDB",
    key: "mongodb",
    title: "MongoDB University",
    sub: "Free courses with badges on Credly, a service that issues digital badges. Lengths aren't shown here: check each course page.",
  },
  {
    provider: "NVIDIA",
    key: "nvidia",
    title: "NVIDIA Deep Learning Institute",
    sub: "Self-paced paid courses with a certificate.",
  },
  {
    provider: "AWS",
    key: "aws",
    title: "AWS microcredentials",
    sub: "Hands-on lab assessments in a live AWS account, timed and without hints. Free since April 2026, with no Skill Builder subscription.",
  },
  {
    provider: "Databricks",
    key: "databricks",
    title: "Databricks Academy",
    sub: "Free accreditations: a short course, then a quiz that awards a badge.",
  },
];

/** Where the lengths and badges come from (the plan's sources, read on COURSES_CHECKED). Labels match the card titles. */
export const COURSE_SOURCES = [
  {
    label: "OpenAI developer tracks",
    url: "https://developers.openai.com/learn",
    note: "The learn page and its three track pages: length and level are given; no badge is mentioned.",
  },
  {
    label: "OpenAI Academy",
    url: "https://academy.openai.com/pages/courses",
    note: "“Every course includes an assessment, with official badges issued through Accredible.”",
  },
  {
    label: "Anthropic Claude Academy",
    url: "https://academy.claude.com/courses",
    note: "“Completion badge” is listed per course where it applies.",
  },
  // M23 (2026-12-17): only addresses the design spec gives (23.6); the course pages stand for their provider.
  {
    label: "Microsoft Applied Skills",
    url: "https://learn.microsoft.com/en-us/credentials/applied-skills/develop-an-agent-with-integrated-tools/",
    note: "The credential pages: a 45-minute lab assessment, a 72-hour wait before another attempt, and no stated price.",
  },
  {
    label: "Google Skills",
    url: "https://www.skills.google/course_templates/1596",
    note: "The course and path pages: skill badges from labs that use credits.",
  },
  {
    label: "MongoDB University",
    url: "https://learn.mongodb.com/",
    note: "The catalogue and course pages: free courses with badges on Credly.",
  },
  {
    label: "NVIDIA Deep Learning Institute",
    url: "https://courses.nvidia.com/courses/course-v1:DLI+S-FX-15+V1/",
    note: "The course page: self-paced, 8 h, $90, with a certificate.",
  },
  {
    label: "AWS microcredentials",
    url: "https://aws.amazon.com/blogs/training-and-certification/microcredentials-from-aws-are-now-free-heres-why-that-matters/",
    note: "AWS's announcement of 23 Apr 2026: microcredentials are free, with no Skill Builder subscription; Agentic AI Demonstrated tests AI agents built with Amazon Bedrock.",
  },
  {
    label: "Databricks Academy",
    url: "https://www.databricks.com/training/catalog/ai-agent-fundamentals-accreditation-4503",
    note: "The accreditation page: a 20-question quiz on AI agent fundamentals.",
  },
] as const;

/** ISO date the providers' pages were read. */
export const COURSES_CHECKED = "2026-11-26";

/** Small print under the list: recheck before relying on the lengths and badges. */
export const COURSES_DISCLAIMER =
  "Lengths and badges from the providers' pages, checked 26 Nov 2026. Providers change their catalogues, so check before relying on them.";

/** Small print for the four providers added in M23 (cr33 to cr41). */
export const COURSES_M23_DISCLAIMER = "Microsoft, Google, MongoDB and NVIDIA facts from their pages, checked 17 Dec 2026; AWS, Databricks and Prompt Design in Vertex AI checked 21 Dec 2026.";

/** Small print for the three path courses added in M14 (cr30 to cr32), whose pages couldn't be read. */
export const COURSES_PATH_DISCLAIMER =
  "The Claude FDE path and its three newest courses come from search results of 11 Dec 2026, as the path page couldn't be opened. Where a length or badge isn't confirmed, the row doesn't give one.";
