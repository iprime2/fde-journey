// Shapes of the public roadmap content. Personal progress never lives here; it is stored
// per item id (see lib/ids.ts) in the database from milestone M2.

/**
 * A roadmap task: [title, tag, description?]. The title is short (at most 80 characters, a test
 * enforces it) and names the task; a longer instruction goes in the optional description, which the
 * roadmap row shows under the tag line (M15, design spec 17).
 */
export type PhaseTask = [title: string, tag: string, description?: string];

export interface Phase {
  n: number;
  title: string;
  /** ISO date, inclusive. */
  start: string;
  /** ISO date, inclusive. */
  end: string;
  /**
   * Optional (M29, design spec 26): shown last and tickable, never counted in a total or a date, and
   * never the current phase. Absent on a required phase.
   */
  optional?: boolean;
  tasks: PhaseTask[];
}

export interface Cert {
  name: string;
  /** Display order only. Ids follow the array position, never the rank. */
  rank?: number;
  priority: string;
  date: string;
  desc: string;
  status: string;
  tasks: string[];
  /**
   * The steps' display order (M23, design spec 23.3): 1-based task numbers (an id's last part) in
   * step order. Old ids keep their array place and new steps are appended, so the two differ. Every
   * task number is either here or retired (TrackerContent.retired), exactly once. "Passed" means
   * the last step in this order (the exam). Absent: array order.
   */
  order?: number[];
}

export interface Project {
  name: string;
  subtitle: string;
  /** Optional (M39, design spec 31): shown and tickable, never counted in a total. Absent on a required project. */
  optional?: boolean;
  desc: string;
  tasks: string[];
  /**
   * The roadmap phases each task belongs to (M24, design spec 24.3), one non-empty list per task, in
   * task order: `[[2],[3],[3,7]]`. Shown in the task row's meta line ("Phases 3 and 7").
   */
  phases: number[][];
}

export interface CareerItem {
  title: string;
  date: string;
  desc: string;
}

export interface ScalerModule {
  n: number;
  title: string;
  sub: string;
  months: number;
  kind: "core" | "elective";
  classes: string[];
}

export type ResourceType = "video" | "article" | "docs" | "course" | "interactive";

export interface Resource {
  title: string;
  url: string;
  by: string;
  type: ResourceType;
  length: string;
  level: "beginner" | "intermediate";
  why: string;
  /** Essential for the task: shown with a "Core" chip and counted in the list's core count. */
  core?: boolean;
}

export interface ResourceGroup {
  /** Short "start here" advice for the task. */
  start: string;
  items: Resource[];
}

export interface Paper {
  /** ISO date of the Monday of the reading week. */
  week: string;
  core: boolean;
  title: string;
  url: string;
  by: string;
  why: string;
}

export interface Book {
  core: boolean;
  title: string;
  by: string;
  url: string;
  why: string;
}

export interface TrackerContent {
  phases: Phase[];
  certs: Cert[];
  projects: Project[];
  career: CareerItem[];
  scaler: ScalerModule[];
  /** Keyed by roadmap task id, e.g. "l1-1". */
  resources: Record<string, ResourceGroup>;
  papers: Paper[];
  books: Book[];
  /**
   * Roadmap task ids ("l1-5") whose result is something that runs (code, an experiment, an eval
   * run, a deployment): their rows show a "Lab" chip (M16, design spec 18). Ids only; order is
   * roadmap order, and a task's id never changes.
   */
  labTasks: string[];
  /**
   * Retired item ids (M23, design spec 23.2; the tracker's RETIRED_IDS): kept in every id list, so
   * saved progress keeps its id, but never shown, counted or offered in a picker. Append only.
   */
  retired: string[];
}

/**
 * One hands-on lab of a Lab task (M19, design spec 20, content/labs.ts): its title and, when there
 * is one, an https link to the lab itself. Content only: never the learner's own notes.
 */
export interface Lab {
  title: string;
  url?: string;
}

/**
 * Every Lab task's labs, by task id, in list order (content/labs.ts LABS). A lab's id comes from its
 * place in its task's list (`lb{phase}-{task}-{n}`), so lists are append-only. Functions that list
 * items take them as an argument and the app passes LABS, as it passes COURSES: lib/ids.ts can't
 * import content at runtime.
 */
export type Labs = Readonly<Record<string, readonly Lab[]>>;

/**
 * One ordered part of a large roadmap task (M31, design spec 28, content/parts.ts). Text only: a
 * part has no id, tick or count.
 */
export interface TaskPart {
  title: string;
  /** One or two sentences: the problem the part solves. */
  why?: string;
  /** What to learn, one short line each. */
  learn?: string[];
  /** The task's labs in this part, by number (the last part of their ids: 3 is "lb3-5-3"). */
  labs: number[];
  /** The task's learning resources in this part, by number (3 is "r3-5-3"). */
  resources: number[];
}

/** Who runs a course (web/docs/COURSES.md). */
export type CourseProvider = "OpenAI" | "OpenAI Academy" | "Anthropic" | "Microsoft" | "Google" | "MongoDB" | "NVIDIA" | "AWS" | "Databricks";

export type CourseLevel = "Beginner" | "Intermediate" | "Advanced";

/**
 * A vendor course on the Courses & badges page. Its id is `cr{n}` from its position in the list
 * (lib/ids.ts, courseId): append only, never reorder or delete.
 */
export interface Course {
  provider: CourseProvider;
  title: string;
  url: string;
  /**
   * As the provider states it ("2–4 h", "67 lessons · 9 h"). Empty when the provider gives none or
   * it isn't confirmed; only this field counts towards the page's "Stated length".
   */
  length: string;
  /**
   * Shown as the meta line when `length` is empty because it isn't confirmed (M14): "Length: see
   * the path page". Never counted as a stated length.
   */
  lengthNote?: string;
  /**
   * "partner": on Anthropic's Partner Academy, where registration is for Claude Partner Network
   * members (M14). The row shows a "Partner Academy" tag. Absent for public courses.
   */
  access?: "partner";
  /** Only where the provider gives one. */
  level?: CourseLevel;
  /**
   * The provider says it awards a badge for completing it. False also when a badge isn't
   * confirmed, so the row never claims one; it never shows "no badge" either.
   */
  badge: boolean;
  /** Roadmap phase where it fits (any Phase.n). */
  phase: number;
  /**
   * One of the mentor's top picks for the FDE role: why, as one lower-case clause without the
   * full stop ("it pairs with the AWS certifications"). The plan's list (COURSES.md) uses the same words.
   */
  topPick?: string;
  /**
   * The price as the provider states it ("$90", M23, design spec 23.6), shown in the meta line. Only
   * where stated. A course with a price is always optional in its badge phase (a unit test checks).
   */
  price?: string;
  /** A cost that isn't a price ("Uses Google Skills credits"), shown in the meta line (M23). */
  costNote?: string;
  /**
   * What the provider calls the award (M23): the chip on Courses & badges shows this word instead
   * of "Badge" (Microsoft "Credential", NVIDIA "Certificate"). Only on `badge: true` courses.
   */
  award?: "Credential" | "Certificate";
}
