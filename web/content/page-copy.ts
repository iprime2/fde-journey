// Page descriptions from the design spec (section 5). Hand-written: a unit test checks that the
// counts they mention still match the content.

export const ROADMAP_DESCRIPTION =
  "Nine phases from 24 Nov 2026 to 30 Apr 2027. A phase's count covers its tasks only: learning resources, labs, certifications and badges are counted on their own.";

export const READING_DESCRIPTION = "One core paper a week, plus books. Tracked separately from roadmap progress.";

export const SCALER_DESCRIPTION = "14 modules: 10 core and 4 electives.";

export const CERTS_DESCRIPTION =
  "In the order to take them. A certification counts as passed when its last step is ticked.";

export const COURSES_DESCRIPTION =
  "32 courses from OpenAI and Anthropic, each placed in the roadmap phase where it fits. Tracked separately from roadmap progress.";

export const PROJECTS_DESCRIPTION = "Three portfolio projects. A project is complete when every step is ticked.";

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
