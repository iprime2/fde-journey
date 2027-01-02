// Labs (M19, design spec 20): every roadmap task tagged Lab (`labTasks`, the tracker's LAB_TASKS)
// has one or more hands-on labs, each its own item with its own tick, so a learner records what
// they built apart from the task's own tick. This content lives only in the app: the tracker
// artifact never has these rows.
//
// Ids are `lb{phase}-{task}-{n}` (lib/ids.ts, labId: the first lab of "l2-5" is "lb2-5-1"), n being
// the lab's 1-based place in its task's list. Like every list here, these are append-only: add a
// lab at the end of its task's list, never reorder or delete one, or saved progress moves to
// another lab. Keys are task ids: every Lab task has at least one lab and every key is a Lab task;
// titles are non-empty and unique (a unit test checks all of it). Links must be https.
import type { Labs } from "./types";

export const LABS: Labs = {
  "l1-5": [
    { title: "Call two providers through LiteLLM with one function" },
    { title: "Add a third provider (OpenRouter or Gemini) and compare answers on 5 prompts" },
  ],
  "l1-6": [{ title: "Count tokens and cost per call for two model tiers" }, { title: "Measure the saving from prompt caching on a repeated long prompt" }],
  "l1-7": [{ title: "Extract JSON with a schema from 30 examples" }, { title: "Score accuracy against the expected outputs and list the failures" }],
  "l2-5": [
    {
      title: "Lab 01: RAG with Qdrant, answered by Claude or DeepSeek",
      url: "https://github.com/iprime2/ai-engineering-labs/tree/main/labs/01-rag-deepseek-qdrant",
    },
    { title: "Lab 02: Question answering with LangChain and Qdrant, compared with Lab 01" },
    { title: "Serve retrieval over the FAA documents through FastAPI" },
  ],
  "l2-7": [{ title: "Write 50+ FAA questions with expected answers and source sections" }, { title: "Score retrieval hit rate on the FAA question set as the baseline" }],
  "l2-8": [{ title: "Trace the retrieval prototype in Langfuse" }, { title: "First Ragas run: faithfulness, answer relevancy and context precision" }],
  "l3-1": [{ title: "Upload endpoint with JWT authentication" }, { title: "Rate-limit the upload and query routes" }],
  "l3-2": [{ title: "Embed chunks in batches within the provider's input limits" }, { title: "Retry rate-limited calls with backoff and jitter, tested with a fake provider" }],
  "l3-3": [{ title: "Documents in PostgreSQL, chunks in Qdrant with a tenant payload" }, { title: "Filtered search that never returns another tenant's chunks" }],
  "l3-4": [{ title: "Cited answers: each claim points to a retrieved chunk" }, { title: "Stream NexusRAG's cited answer to the client" }],
  "l3-5": [
    { title: "Run the eval set from one command with a pass threshold" },
    { title: "Run the NexusRAG eval set in GitHub Actions on every pull request" },
    { title: "Cancel an outdated document, run the evaluation again and compare it with the baseline" },
    { title: "Score the same search results by page and by sentence, and explain every question where they differ" },
  ],
  "l3-6": [{ title: "Move ingestion to a Celery worker with Redis" }, { title: "Make a failed Celery ingestion task retry and succeed" }],
  "l3-9": [{ title: "Public HTTPS URL for NexusRAG (the AWS deploy of l6-5)" }, { title: "README with a 2-minute demo and real eval numbers" }],
  "l4-6": [{ title: "Call a model from Python with the Foundry SDK" }, { title: "Build and run an Azure AI agent with one tool" }],
  "l4-7": [{ title: "Scope each tool's permissions and validate its inputs and outputs" }, { title: "Attack the agent with 10 injection prompts and log what got through" }],
  "l4-9": [{ title: "Write 10 agent tasks with expected outcomes" }, { title: "Run the 10 agent tasks and save a tool-call log per task" }],
  "l4-10": [{ title: "Messages API call with one tool in the Python SDK" }, { title: "Small agent with the Claude Agent SDK" }],
  "l4-11": [{ title: "Rebuild the Claude agent with the OpenAI Agents SDK" }, { title: "Run the same agent task with the Codex SDK and compare" }],
  "l4-12": [{ title: "Run an open-weight model with Ollama or vLLM" }, { title: "Swap the local model into NexusRAG and compare quality, speed and cost" }],
  "l5-1": [{ title: "Query Prometheus metrics from the agent (PromQL)" }, { title: "Query logs from the agent (LogQL)" }],
  "l5-2": [{ title: "Investigate a staged incident and name the root cause" }, { title: "Write a postmortem from the agent's findings" }],
  "l5-3": [{ title: "Require human approval before any action" }, { title: "Audit log of every tool call and approval" }],
  "l5-4": [{ title: "Check recovery against an SLO after a fix" }, { title: "Score the agent on 5 staged incidents" }],
  "l5-6": [{ title: "Post an incident summary to Slack after approval" }, { title: "File an incident ticket as a GitHub issue after approval" }],
  "l6-5": [
    { title: "Push the NexusRAG image to Amazon ECR" },
    { title: "Run the NexusRAG image on Amazon ECS behind HTTPS" },
    // M24 (design spec 24.2): l3-9 is retired into l6-5; its labs (lb3-9-1, lb3-9-2) stay, hidden with it.
    { title: "NexusRAG README with a 2-minute demo and real eval numbers" },
  ],
  "l7-3": [{ title: "Load-test the query API with k6 and record p50 and p95" }, { title: "Fail a dependency and check the system degrades gracefully" }],
  "l7-4": [{ title: "Research agent with search and fetch tools" }, { title: "Multi-agent research agent, compared with the single-agent version" }],
  "l7-7": [{ title: "Rebuild one NexusRAG prompt step in DSPy and optimize it" }, { title: "Compare the DSPy and hand-written prompts on held-out questions" }],
  "l7-8": [{ title: "Read-only SQL tool that refuses any write" }, { title: "Score text-to-SQL by comparing query results on 20 questions" }],
  "l8-3": [{ title: "Benchmark script anyone can rerun with one command" }, { title: "Report the benchmark results with confidence intervals" }],
  "l10-1": [{ title: "Write the legacy module's business rules in plain English, each linked to its code" }, { title: "Check the drafted rules against real runs of the legacy app" }],
  "l10-2": [{ title: "Replay 500 transactions through the old and new modules" }, { title: "Block the build when any replayed result differs" }],
  "l10-3": [{ title: "Filter chunks by role before the vector search" }, { title: "Run 30+ access questions with deliberate leak attempts" }],
  "l10-4": [{ title: "Route easy and hard questions to different models" }, { title: "Compare cost, speed and quality before and after routing" }],
  "l10-5": [{ title: "Serve the SRE agent's tools from an MCP server" }, { title: "Show that a write waits for approval and a runaway loop stops" }],
  "l10-6": [{ title: "Add prompt-injection cases to the eval set and gate pull requests on it" }, { title: "Write a one-page postmortem of a regression the evals caught" }],
  "l11-1": [{ title: "Clean a dataset with pandas and train a scikit-learn baseline" }, { title: "Train a small PyTorch classifier and compare it with the baseline" }],
  "l11-2": [
    { title: "Fine-tune a small open model with LoRA" },
    { title: "Compare the LoRA model with prompting on the same test set" },
    { title: "Replace one paid API call with the small model and compare quality on evals" },
  ],
  "l11-3": [{ title: "Load and chunk documents with Spark on Databricks Free Edition" }, { title: "Track the Databricks RAG runs in MLflow" }],
  "l12-1": [{ title: "Run a coding agent in a Docker sandbox on one ticket" }, { title: "Show that a failing check or missing approval blocks the merge" }],
  "l12-2": [{ title: "Hold a short spoken interview with LiveKit Agents" }, { title: "Show that a saved weak spot changes the next session's questions" }],
};
