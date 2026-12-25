// Parts (M31, design spec 28): a large roadmap task's ordered parts, shown in its row as "Parts (3,
// in order)", closed by default. This content lives only in the app: the tracker artifact never
// has it.
//
// Keyed by task id (never a retired task). Parts are text, not items: no ids, ticks or counts.
// `labs` and `resources` are the 1-based numbers in the task's own lists (content/labs.ts and the
// tracker's resources), so 3 under "l3-5" is lb3-5-3 or r3-5-3. When a task here gains a lab or a
// resource, add its number to a part: each must be in exactly one (a unit test checks it).
import type { TaskPart } from "./types";

export const PARTS: Readonly<Record<string, readonly TaskPart[]>> = {
  "l3-5": [
    { title: "Part 1: Evaluation baseline (measure)", labs: [1, 2], resources: [1, 2] },
    {
      title: "Part 2: Outdated documents in RAG: cancel and restore (fix what you found)",
      why: "Old and new revisions of a document have almost the same text, so similarity search can't tell them apart and answers may cite a cancelled rule.",
      learn: [
        "Why neither the search score nor a prompt can reliably keep out a cancelled document",
        "Document status as metadata, set by a person",
        'Filtering before the search versus after it, and why "after" leaves too few results',
        "Safe order with two data stores: hide first, show last; commands that can be repeated after a failure",
        "Proving a fix with a before-and-after evaluation",
      ],
      labs: [3],
      resources: [3, 4],
    },
    {
      title: "Part 3: Can you trust your score? Recall by page versus by sentence (check the score)",
      why: 'A page is split into several passages. Search can return the right page but the wrong passage, so the score says "found" while the model never sees the answer.',
      learn: [
        "What recall@k and MRR (mean reciprocal rank) really measure",
        "Page-level versus passage-level relevance",
        "Matching a quote to extracted PDF text despite line breaks and spacing",
        "Checking that a metric still agrees with what users experience",
        "Fixing the metric before tuning settings such as top k or chunk size",
      ],
      labs: [4],
      resources: [5, 6],
    },
  ],
};
