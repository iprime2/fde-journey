// Page descriptions from the design spec (section 5). Hand-written: a unit test checks that the
// counts they mention still match the content.

export const ROADMAP_DESCRIPTION =
  "Ten numbered phases, three certification phases and three badge phases, from 24 Nov 2026 to 14 Jul 2027, then optional Phases 11 and 12. A phase's count covers its tasks, steps or core badges; learning resources, labs and optional badges are counted on their own. A task is In progress once you start or finish one of its resources or labs. You tick the task yourself.";

/** The note on an optional phase's card (M29, design spec 26). The tracker page has the same words. */
export const OPTIONAL_PHASE_NOTE =
  "Optional, not counted in your roadmap progress. Applications and exams come first; do any part, any time, or skip it.";

/** The note on an optional project's card (M39, design spec 31). The tracker page has the same words. */
export const OPTIONAL_PROJECT_NOTE =
  "Optional, not counted in your project or roadmap progress. Applications and exams come first; do any step, any time, or skip it.";

/** The certification a numbered phase leads to: phase number → its CERTS index (M29, design spec 26). */
export const PHASE_EXAM: Readonly<Record<number, number>> = { 11: 7 };

export const READING_DESCRIPTION = "One core paper a week, plus books. Tracked separately from roadmap progress.";

export const SCALER_DESCRIPTION = "14 modules: 10 core and 4 electives.";

export const CERTS_DESCRIPTION =
  "In the order to take them. A certification counts as passed when its last step is ticked.";

export const COURSES_DESCRIPTION =
  "47 courses from OpenAI, Anthropic, Microsoft, Google, MongoDB, NVIDIA, AWS and Databricks. A course in a badge phase shows it; the rest show the roadmap phase where they fit. Tracked on their own, apart from task progress.";

export const PROJECTS_DESCRIPTION =
  "Four portfolio projects, plus two optional ones that are never counted. A project is complete when every step is ticked.";

/** Short, so they fit beside the status filter at 390 px. Search still matches titles, meta,
 * why lines, resource titles, notes and links. */
export const SEARCH_PLACEHOLDERS = {
  roadmap: "Search tasks…",
  reading: "Search papers…",
  scaler: "Search classes…",
  certs: "Search steps…",
  projects: "Search steps…",
  career: "Search milestones…",
  courses: "Search courses…",
} as const;

/** The Roadmap page filter's hidden label (design spec 18.4); its options are ROADMAP_TAG_OPTIONS in lib/views.ts. */
export const ROADMAP_FILTER_LABEL = "Filter by task type";
