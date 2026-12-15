// Lab rows (M18, design spec 20): every roadmap task tagged Lab (`labTasks`, the tracker's
// LAB_TASKS) gets one extra item, its hands-on lab, so a learner can record that they built it
// apart from the task's own tick. This content lives only in the app: the tracker artifact never
// has these rows.
//
// Ids are `lb{phase}-{task}` from the task's id (lib/ids.ts, labId: "l2-5" gives "lb2-5"), so they
// never move. Keys here are task ids and must be in `labTasks` (a unit test checks it). A task with
// no entry shows the default row: "Hands-on lab", no link, no note.
import type { LabOverride } from "./types";

export const LABS: Readonly<Record<string, LabOverride>> = {
  "l2-5": {
    title: "Lab 01: RAG with Qdrant, answered by Claude or DeepSeek",
    url: "https://github.com/iprime2/ai-engineering-labs/tree/main/labs/01-rag-deepseek-qdrant",
  },
};
