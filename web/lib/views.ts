// What each section page shows, built from the content files and saved progress. Pure functions:
// rendering (components) and search (lib/filter.ts) both read these models, so a row's search
// text always matches what the row shows. Every id comes from lib/ids.ts.
import type { ClaudePath, CourseGroup, PathStep } from "@/content/courses";
import { OPTIONAL_PHASE_NOTE, OPTIONAL_PROJECT_NOTE, PHASE_EXAM } from "@/content/page-copy";
import { PARTS } from "@/content/parts";
import { TASK_RESOURCES_FROM } from "@/content/resources-from";
import { type BadgeStage, type CertStage, type Stage, stageLabel } from "@/content/stages";
import type { Book, Cert, Course, Labs, Paper, Phase, Resource, TrackerContent } from "@/content/types";
import { type AddedResource, EMPTY_PUBLISHED, type PublishedContent } from "@/lib/content-items";
import { isNewOnDay, resourceTaskOf } from "@/lib/content-view";
import { DEFAULT_TIME_ZONE, type TimeZone } from "@/lib/time-zone";
import { formatDayMonth, formatRange, formatShortRange, isInWeek } from "@/lib/dates";
import type { FilterEntry, TagOption } from "@/lib/filter";
import {
  JOURNAL_ID,
  bookId,
  careerId,
  certsInDisplayOrder,
  courseId,
  labId,
  paperId,
  phaseTaskId,
  projectTaskId,
  resourceId,
  scalerClassId,
} from "@/lib/ids";
import { isHttpsUrl } from "@/lib/notes";
import { type ProgressMap, isStarred } from "@/lib/progress";
import { type StartedItems, ownStart, startedItems } from "@/lib/started";
import { type ChipState, OPTIONAL_CHIP, certChip, moduleChip, pickCurrentModule, pickCurrentPhase, projectChip } from "@/lib/status";
import { badgeStageOf, beforeApplyingIds, certStepIds, entryComplete, isRetired, roadmapTimeline, savedCompletionText, timelineChip } from "@/lib/timeline";

/** One of a task's ordered parts (M31, design spec 28), its lab and resource numbers resolved. Plain text: never a row. */
export interface PartModel {
  title: string;
  why?: string;
  learn?: readonly string[];
  labs: { id: string; title: string }[];
  resources: { id: string; title: string }[];
}

export interface RowModel {
  id: string;
  title: string;
  /** Only set for https links. */
  url?: string;
  /** "M1·01", "1.", "Week of 30 Nov". */
  index?: string;
  /**
   * An index shown only while the page's tag filter is `tag` (a Claude FDE path course's step
   * number, "4.", M14). Search doesn't read it.
   */
  tagIndex?: { tag: string; index: string };
  meta?: string;
  why?: string;
  /** A roadmap task's description (M15, design spec 17.2): shown in full under the tag line, and it describes the tick box. */
  description?: string;
  /** Bold start of the why line, in `ink` ("Top pick for the FDE role:"; design spec 5, /courses). */
  whyLead?: string;
  done: boolean;
  note: string;
  link: string;
  /** Saved as starred (M9, design spec 12.3). */
  starred: boolean;
  /** In progress as saved (M9, 12.4; M40, 32.1): its own mark, or its resources or labs; never true on a done row. */
  inProgress: boolean;
  /** Its own mark is set (the toggle's state). `inProgress` without it comes from its resources or labs. */
  ownStarted: boolean;
  /** Something under it is done or In progress (M40, design spec 32.2): the row says so in words instead of a toggle. Set on a done row too, for when it is unticked. */
  fromChildren?: boolean;
  /** Text search matches without showing it (a task's resource titles and authors). */
  searchExtra?: string;
  /** Hint in the empty note field (the tracker's wording for each kind of item). */
  notePlaceholder: string;
  resources?: ResourceGroupModel;
  /** A Lab-tagged task's labs (M19, design spec 20), shown as the Labs group under its learning resources. */
  labs?: RowModel[];
  /** A large task's ordered parts (M31, content/parts.ts), shown above its learning resources. */
  parts?: PartModel[];
  /** A learning resource marked core in the content (it shows CORE_CHIP). */
  core?: boolean;
  /** Chips after the meta and why lines (Courses & badges: Badge, then the phase; resources: Core). */
  chips?: ChipState[];
  /** What the page's tag filter matches (lib/filter.ts). */
  tags?: string[];
  /**
   * Admin-added items only (M6a): the first publish, ISO, never reset. The "New" chip shows for
   * NEW_FOR_DAYS days from it, in the person's time zone (isNew, lib/content-view.ts isNewOnDay).
   */
  publishedAt?: string;
  /**
   * Admin-added items only: first published within the last 14 IST days (design spec 11.5). The row
   * shows the "New" chip while this is true and the person hasn't ticked the item.
   */
  isNew?: boolean;
}

export interface ResourceGroupModel {
  taskId: string;
  start: string;
  rows: RowModel[];
  done: number;
}

export interface CardModel {
  /** Section key for filtering, e.g. "phase-1", "mod-3", "cert-6", "exam-aif-c01". */
  key: string;
  /**
   * A certification or badge phase on the Roadmap (M23, design spec 23.5): its description and its
   * optional badges (never counted in `done` or `rows`). Absent on a numbered phase.
   */
  stage?: StageModel;
  title: string;
  sub?: string;
  /** The sub line is a date range: set in the number face. */
  subIsDate?: boolean;
  /** A finished Roadmap card's second line (M28, design spec 25): "Completed 10 Dec 2026 · 5 days early". */
  completion?: string;
  desc?: string;
  /** An optional project (M39, design spec 31): its note follows the description, and it never opens by itself until it is started. */
  note?: string;
  isOptional?: boolean;
  /** The Roadmap card's last line (M29, design spec 26): the exam a phase leads to, a link to its steps on Certifications. */
  exam?: { text: string; href: string };
  chip?: ChipState;
  done: number;
  rows: RowModel[];
}

export interface ModuleCardModel extends CardModel {
  n: number;
  kind: "core" | "elective";
  isCurrent: boolean;
}

/** Note field hints, as in the tracker. */
export const NOTE_PLACEHOLDERS = {
  task: "What did you build or learn? Key takeaways, questions, links…",
  resource: "What did you learn from this? Key points, questions…",
  scalerClass: "What did you build in this class? Project, assignment, key takeaways…",
  paper: "Your takeaway in one or two lines, and one question it raised…",
  book: "Chapters read, key ideas, what you will use…",
  course: "What did you learn? Key points, questions… Put your badge link in the link field.",
  lab: "What did you build? What worked, what broke… Put your repo link in the link field.",
} as const;

function row(
  progress: ProgressMap,
  id: string,
  fields: Omit<RowModel, "id" | "done" | "note" | "link" | "starred" | "inProgress" | "ownStarted" | "fromChildren" | "notePlaceholder"> & { notePlaceholder?: string },
  /** For a row with resources or labs under it: every item's state (lib/started.ts). Without it, the row's own mark. */
  started?: StartedItems,
): RowModel {
  const p = progress.get(id);
  const state = started ? started.get(id) : ownStart(p);
  const url = fields.url && isHttpsUrl(fields.url) ? fields.url : undefined;
  return {
    id,
    ...fields,
    url,
    notePlaceholder: fields.notePlaceholder ?? NOTE_PLACEHOLDERS.task,
    done: p?.done === true,
    note: p?.note ?? "",
    link: p?.link ?? "",
    starred: isStarred(p),
    inProgress: state !== undefined,
    ownStarted: state?.own === true,
    ...(state?.fromChildren || started?.onceUnticked.has(id) ? { fromChildren: true } : {}),
  };
}

const doneIn = (rows: readonly RowModel[]) => rows.filter((r) => r.done).length;

/** One learning resource as the resource list's counts and bar track it. */
export interface ResourceTick {
  id: string;
  done: boolean;
  /** Marked core in the content: counted in the list's core count too. */
  core: boolean;
  /** In progress (M40): with `done`, what puts its task In progress. Left out when it isn't. */
  started?: boolean;
}

/** What a row reports to the group or task above it: its tick, or its In progress mark. */
export interface TickChange {
  done?: boolean;
  started?: boolean;
}

/** The task's resources for its counts and bar: saved state from the server, in list order. */
export const resourceTicks = (group: ResourceGroupModel): ResourceTick[] =>
  childTicks(group.rows);

/** The same for any rows under a task: its resources or its labs (M40). */
export const childTicks = (rows: readonly Pick<RowModel, "id" | "done" | "core" | "inProgress">[]): ResourceTick[] =>
  rows.map((r) => ({ id: r.id, done: r.done, core: r.core === true, ...(r.inProgress ? { started: true } : {}) }));

/**
 * The list with one resource ticked or unticked, or its In progress set or cleared (the optimistic
 * change while its save runs). Ticking clears In progress, as the save does. An id that isn't in
 * the list changes nothing: a task's own tick never reaches its resources' progress.
 */
export function withResourceTick(list: readonly ResourceTick[], change: { id: string } & TickChange): ResourceTick[] {
  return list.map((r) => {
    if (r.id !== change.id) return r;
    const { started, ...rest } = { ...r, done: change.done ?? r.done };
    return !rest.done && (change.started ?? started) ? { ...rest, started: true } : rest;
  });
}

export interface ResourceProgress {
  done: number;
  total: number;
  /** The bar's fill, for all resources (core or not). */
  percent: number;
  /** Core resources done and in all; `coreTotal` 0 means the list shows no core count. */
  coreDone: number;
  coreTotal: number;
}

/**
 * Done, total and the bar's fill for a task's resources, plus the core count. The fill is not
 * rounded, so the bar is full only when every resource is done; no resources gives 0.
 */
export function resourceProgress(list: readonly ResourceTick[]): ResourceProgress {
  const done = list.filter((r) => r.done).length;
  const core = list.filter((r) => r.core);
  return {
    done,
    total: list.length,
    percent: list.length > 0 ? (done / list.length) * 100 : 0,
    coreDone: core.filter((r) => r.done).length,
    coreTotal: core.length,
  };
}

/**
 * The resource-list bar's state, shown by its colour (design spec 20.6): nothing ticked; some ticked
 * with core resources still open; every core resource ticked with others left ("core-done", only
 * for a task with core resources); every resource ticked. Admin-added resources count as they do in
 * the bar. The count text and the button's description say the same, so colour is never alone.
 */
export type ResourceBarState = "empty" | "in-progress" | "core-done" | "complete";

export function resourceBarState(p: Pick<ResourceProgress, "done" | "total" | "coreDone" | "coreTotal">): ResourceBarState {
  if (p.total <= 0 || p.done <= 0) return "empty";
  if (p.done >= p.total) return "complete";
  if (p.coreTotal > 0 && p.coreDone >= p.coreTotal) return "core-done";
  return "in-progress";
}

/** The button's description for each state (design spec 20.6): what the colour means, in words. */
export const RESOURCE_BAR_TEXT: Record<ResourceBarState, string> = {
  empty: "Not started",
  "in-progress": "In progress",
  "core-done": "Core resources done, others left",
  complete: "All resources done",
};

export const TYPE_LABEL: Record<Resource["type"], string> = {
  video: "Video",
  article: "Article",
  docs: "Docs",
  course: "Course",
  interactive: "Interactive",
};

/** "by · type · length · level", skipping empty parts (the tracker's format). */
export function resourceMeta(r: Resource): string {
  const level = r.level ? r.level[0].toUpperCase() + r.level.slice(1) : "";
  return [r.by, TYPE_LABEL[r.type] ?? r.type, r.length, level].filter(Boolean).join(" · ");
}

/** A learning resource that is essential for its task: an attribute, so an outlined tag (v0.8.2). */
export const CORE_CHIP: ChipState = { label: "Core", variant: "tag" };

/**
 * A roadmap task whose result runs (code, an experiment, an eval run, a deployment; the tracker's
 * LAB_TASKS): an attribute of the task, so an outlined tag like Core (M16, design spec 18.2).
 */
export const LAB_CHIP: ChipState = { label: "Lab", variant: "tag" };

/**
 * The tag a lab task and its learning resources carry, for the Roadmap's "Labs only" page filter
 * (`?tag=lab`, M16b, design spec 18.5). Filter-only: nothing renders it.
 */
export const LAB_TAG = "lab";

/**
 * A Lab-tagged task's labs (M19, design spec 20), in content order. Each one's tick, note, star and
 * In progress are its own; its title is its name everywhere (titles are unique, a unit test checks).
 */
function labRows(progress: ProgressMap, taskId: string, taskTitle: string, labs: Labs): RowModel[] {
  return (labs[taskId] ?? []).map((lab, i) =>
    row(progress, labId(taskId, i), {
      title: lab.title,
      ...(lab.url ? { url: lab.url } : {}),
      notePlaceholder: NOTE_PLACEHOLDERS.lab,
      // Under "Labs only" it shows with its task; searching the task's title finds it too.
      tags: [LAB_TAG],
      searchExtra: taskTitle,
    }),
  );
}

/** The Roadmap's page filter: everything, or the lab tasks only (design spec 18.4). */
export const ROADMAP_TAG_OPTIONS: readonly TagOption[] = [
  { value: "", label: "All tasks" },
  { value: LAB_TAG, label: "Labs only" },
];

// ---- Certifications: shared by their page (certsView) and the Roadmap's certification phases (M23)

/**
 * A certification's chip from its step rows in display order: its priority, "In progress" once any
 * step is ticked or In progress, "Passed" once the last step (the exam, design spec 23.3) is ticked.
 */
export const certChipOf = (cert: Pick<Cert, "priority">, rows: readonly RowModel[]): ChipState =>
  certChip(cert.priority, rows[rows.length - 1]?.done === true, rows.some((r) => r.done || r.inProgress));

/** A certification's sub line, "{date} · {status}". */
export const certSub = (cert: Pick<Cert, "date" | "status">) => `${cert.date} · ${cert.status}`;

// ---- Certification and badge phases on the Roadmap (M23, design spec 23.5)

export { OPTIONAL_CHIP };
/** The optional block's heading in a badge phase. */
export const OPTIONAL_HEADING = "Optional, not counted";
/** The line under a stage's note, saying where else its rows show. */
export const STAGE_SAME_LINE = {
  cert: "The same steps as on Certifications: a tick shows on both pages.",
  badges: "The same badges as on Courses & badges: a tick shows on both pages.",
} as const;

/** What a certification or badge phase's card holds besides its counted rows. */
export interface StageModel {
  kind: "cert" | "badges";
  /** "Certification · AWS AI Practitioner (AIF-C01)": the hidden end of the optional block's h3. */
  label: string;
  /** ISO dates, inclusive: the head's chip follows the live count. */
  start: string;
  end: string;
  /** A certification phase: "65 questions · 90 min · pass mark 700 · $100". */
  facts?: string;
  note: string;
  same: string;
  /** A certification phase: the exam step's id (the last row). "Passed" once it is ticked. */
  passId?: string;
  /** A badge phase's optional badges, in list order: never counted. */
  optional: RowModel[];
}

/** What the Roadmap needs besides the tracker content for its certification and badge phases. */
export interface StagesInput {
  stages: readonly Stage[];
  courses: readonly Course[];
  /** The person's Certifications section is on: certification phases show. */
  certs: boolean;
}

/** A badge's meta: "{provider} · {length or length note} · {price or cost note}" (the id comes first on the row). */
export const badgeMeta = (course: Course) =>
  [course.provider, course.length || course.lengthNote, course.price || course.costNote].filter(Boolean).join(" · ");

/**
 * A learning resource listed under a task other than its own (M24: `r3-9-1` under `l6-5`), by its
 * id: the task whose list holds it. A step's list keeps its retired task's id (`l7-5`, M23), so
 * its resources are left out. ScrollToHash opens this list for a deep link (design spec 24.2).
 */
export function movedResourceIndex(cards: readonly CardModel[]): Record<string, string> {
  return Object.fromEntries(
    cards.flatMap((card) =>
      card.rows.flatMap((r) => {
        const list = r.resources;
        return list ? list.rows.flatMap((x) => (resourceTaskOf(`item-${x.id}`) === list.taskId ? [] : [[x.id, list.taskId]])) : [];
      }),
    ),
  );
}

/**
 * Item id → the Roadmap card that holds its row, for the rows a numbered phase doesn't place by its
 * own id: certification steps, badges and the learning resources under a step ("c1-4" →
 * "exam-aif-c01", "r7-5-1" → "exam-aip-c01"), and a retired task's resources under another task
 * (M24: "r3-9-1" → "phase-6"). ScrollToHash reads it first (design spec 23.8).
 */
export function stageRowIndex(cards: readonly CardModel[]): Record<string, string> {
  const moved = movedResourceIndex(cards);
  return Object.fromEntries(
    cards.flatMap((card) =>
      card.stage
        ? [...card.rows, ...card.stage.optional].flatMap((r) => [[r.id, card.key], ...(r.resources?.rows.map((x) => [x.id, card.key]) ?? [])])
        : card.rows.flatMap((r) => r.resources?.rows.flatMap((x) => (moved[x.id] ? [[x.id, card.key]] : [])) ?? []),
    ),
  );
}

/**
 * Item id → the card that holds its row, on a page whose cards open and close (M34, design spec
 * 29.10): every row, published admin items (`xp1`, `xb1`) included. ScrollToHash opens the card
 * before it scrolls. The Roadmap uses stageRowIndex: most of its rows name their phase in their id.
 */
export const cardRowIndex = (cards: readonly CardModel[]): Record<string, string> =>
  Object.fromEntries(cards.flatMap((card) => card.rows.map((r) => [r.id, card.key])));

/** Every row ticked. */
const allTicked = (card: CardModel) => card.done >= card.rows.length;

/** Nothing ticked or marked In progress. */
const untouched = (card: CardModel) => card.done === 0 && !card.rows.some((r) => r.inProgress);

/** A certification is finished once passed (its last step, the exam), even with other steps unticked. */
export const certFinished = (card: CardModel) => allTicked(card) || card.rows[card.rows.length - 1].done;

/**
 * The card open on a first visit: where to continue (M34, design spec 29.10). The first unfinished
 * card with a row marked In progress, else the first partly done, else the first unfinished; none
 * once every card is finished. An untouched optional project (M39) is never picked. For Certifications, Courses & badges and Projects.
 */
export function defaultOpenCard(cards: readonly CardModel[], finished: (card: CardModel) => boolean = allTicked): string[] {
  const open = cards.filter((card) => !finished(card) && !(card.isOptional && untouched(card)));
  const pick = open.find((card) => card.rows.some((r) => r.inProgress)) ?? open.find((card) => card.done > 0) ?? open[0];
  return pick ? [pick.key] : [];
}

/** Reading's (M34): Research papers, then Books once the papers are finished, whatever is started in Books. */
export function defaultOpenReading(cards: readonly CardModel[]): string[] {
  const next = cards.find((card) => !allTicked(card));
  return next ? [next.key] : [];
}

/** Scaler's (M34): the current module, or none once every class is done. */
export const defaultOpenModule = (cards: readonly ModuleCardModel[]): string[] =>
  cards.filter((card) => card.isCurrent && !allTicked(card)).map((card) => card.key);

/** One numbered phase's task rows (retired tasks left out), with their resources and labs. */
function taskRows(c: TrackerContent, phase: Phase, progress: ProgressMap, todayIso: string, labs: Labs, added: PublishedContent, zone: TimeZone, started: StartedItems): RowModel[] {
  const labTasks = new Set(c.labTasks);
  return phase.tasks.flatMap(([title, tag, description], j) => {
    const id = phaseTaskId(phase.n, j);
    if (isRetired(c, id)) return [];
    const lab = labTasks.has(id);
    // A lab's resources carry its tag too, so a search under "Labs only" still finds the task
    // through one of them (computeVisibility shows the parent of a matching resource).
    const labTags = lab ? { tags: [LAB_TAG] } : {};
    // A retired task's resources can follow the task's own (M24, design spec 24.2: l3-9's under l6-5).
    const { rows: resourceRows, searchExtra: resourceSearch, start } = resourceGroup(c, id, progress, todayIso, added, zone, labTags, TASK_RESOURCES_FROM[id]);
    const parts = taskParts(c, id, labs);
    // The Lab chip is searchable, as Core is on resources: searching "lab" lists every lab. So are
    // the parts' own words; their labs and resources are found through their own rows.
    const searchExtra = [
      ...resourceSearch,
      ...(lab ? [LAB_CHIP.label] : []),
      ...(parts?.flatMap((p) => [p.title, p.why ?? "", ...(p.learn ?? [])]) ?? []),
    ]
      .filter(Boolean)
      .join(" ");
    return [
      row(progress, id, {
        title,
        meta: tag,
        ...(lab ? { chips: [LAB_CHIP] } : {}),
        ...labTags,
        ...(description ? { description } : {}),
        searchExtra: searchExtra || undefined,
        // A task with only admin resources has no "start here" advice: `start` is "".
        resources: resourceRows.length > 0 ? { taskId: id, start, rows: resourceRows, done: doneIn(resourceRows) } : undefined,
        // Not counted in the card's done count: only tasks are (M18).
        ...(lab && labs[id]?.length ? { labs: labRows(progress, id, title, labs) } : {}),
        ...(parts ? { parts } : {}),
      }, started),
    ];
  });
}

/** A task's parts (content/parts.ts), each lab and resource number resolved to its id and title. */
function taskParts(c: TrackerContent, taskId: string, labs: Labs): PartModel[] | undefined {
  const pick = (numbers: readonly number[], list: readonly { title: string }[] | undefined, idOf: (taskId: string, k: number) => string) =>
    numbers.flatMap((n) => {
      const item = list?.[n - 1];
      return item ? [{ id: idOf(taskId, n - 1), title: item.title }] : [];
    });
  return PARTS[taskId]?.map((p) => ({
    title: p.title,
    ...(p.why ? { why: p.why } : {}),
    ...(p.learn?.length ? { learn: p.learn } : {}),
    labs: pick(p.labs, labs[taskId], labId),
    resources: pick(p.resources, c.resources[taskId]?.items, resourceId),
  }));
}

/**
 * A roadmap task's learning resources as rows (code ones, then published admin ones), and their
 * search words. `from` (M24, content/resources-from.ts) names a retired task whose resources follow
 * them in the same list, numbered on, with their own ids; the "start here" advice stays the task's.
 */
function resourceGroup(
  c: TrackerContent,
  taskId: string,
  progress: ProgressMap,
  todayIso: string,
  added: PublishedContent,
  zone: TimeZone,
  tags: { tags?: string[] },
  from?: string,
): { rows: RowModel[]; searchExtra: string[]; start: string } {
  const group = c.resources[taskId];
  const listOf = (id: string): { id: string; r: Resource; publishedAt?: string }[] => {
    const extra: readonly AddedResource[] = added.resources[id] ?? [];
    return [
      ...(c.resources[id]?.items.map((r, k) => ({ id: resourceId(id, k), r })) ?? []),
      ...extra.map((r) => ({ id: r.id, r, publishedAt: r.publishedAt })),
    ];
  };
  const all = [...listOf(taskId), ...(from ? listOf(from) : [])];
  const rows = all.map(({ id: rid, r, publishedAt }, k) =>
    row(progress, rid, {
      title: r.title,
      url: r.url,
      index: `${k + 1}.`,
      meta: resourceMeta(r),
      why: r.why,
      notePlaceholder: NOTE_PLACEHOLDERS.resource,
      // The chip is searchable too, as on Courses & badges.
      ...(r.core ? { core: true, chips: [CORE_CHIP], searchExtra: CORE_CHIP.label } : {}),
      ...(publishedAt ? { publishedAt, isNew: isNewOnDay(publishedAt, todayIso, zone) } : {}),
      ...tags,
    }),
  );
  return { rows, searchExtra: all.map(({ r }) => `${r.title} ${r.by}`), start: group?.start ?? "" };
}

/** A certification phase's card: its seven steps in order; step 1 carries a retired task's resources (AIP-C01). */
function certStageCard(
  c: TrackerContent,
  stage: CertStage,
  progress: ProgressMap,
  todayIso: string,
  added: PublishedContent,
  zone: TimeZone,
  started: StartedItems,
): CardModel {
  const cert = c.certs[stage.cert];
  const label = stageLabel(stage);
  const ids = certStepIds(cert, stage.cert, c.retired);
  const rows = ids.map((id, k) => {
    const title = cert.tasks[Number(id.split("-")[1]) - 1];
    const res = k === 0 && stage.resourcesFrom ? resourceGroup(c, stage.resourcesFrom, progress, todayIso, added, zone, {}) : null;
    return row(progress, id, {
      title,
      index: `${k + 1}.`,
      // Searching the certification's name, its date text or the phase's label finds its steps.
      searchExtra: [cert.name, cert.date, label, ...(res?.searchExtra ?? [])].join(" "),
      ...(res && res.rows.length > 0 ? { resources: { taskId: stage.resourcesFrom!, start: res.start, rows: res.rows, done: doneIn(res.rows) } } : {}),
    }, started);
  });
  const done = doneIn(rows);
  const passed = rows.at(-1)?.done === true;
  return {
    key: stage.key,
    title: label,
    sub: formatRange(stage.start, stage.end),
    subIsDate: true,
    chip: timelineChip({ kind: "cert", start: stage.start, end: stage.end }, todayIso, done, rows.length, passed),
    done,
    rows,
    stage: {
      kind: "cert",
      label,
      start: stage.start,
      end: stage.end,
      facts: stage.facts,
      note: stage.note,
      same: STAGE_SAME_LINE.cert,
      passId: ids.at(-1),
      optional: [],
    },
  };
}

/** A badge phase's card: its core badges, counted, then its optional ones, never counted. */
function badgeStageCard(stage: BadgeStage, courses: readonly Course[], progress: ProgressMap, todayIso: string): CardModel {
  const label = stageLabel(stage);
  const badgeRow = (id: string, optional: boolean) => {
    const course = courses[Number(id.slice(2)) - 1];
    if (!course) return [];
    return [
      row(progress, id, {
        title: course.title,
        url: course.url,
        meta: badgeMeta(course) || undefined,
        // Core is the default, so it needs no mark; an optional row says so on its own.
        ...(optional ? { chips: [OPTIONAL_CHIP] } : {}),
        searchExtra: [BADGE_CHIP.label, ...(optional ? [OPTIONAL_CHIP.label] : []), label].join(" "),
        notePlaceholder: NOTE_PLACEHOLDERS.course,
      }),
    ];
  };
  const rows = stage.core.flatMap((id) => badgeRow(id, false));
  const optional = stage.optional.flatMap((id) => badgeRow(id, true));
  const done = doneIn(rows);
  return {
    key: stage.key,
    title: label,
    sub: formatRange(stage.start, stage.end),
    subIsDate: true,
    chip: timelineChip({ kind: "badges", start: stage.start, end: stage.end }, todayIso, done, rows.length, false),
    done,
    rows,
    stage: { kind: "badges", label, start: stage.start, end: stage.end, note: stage.note, same: STAGE_SAME_LINE.badges, optional },
  };
}

/** The exam a numbered phase leads to (content/page-copy.ts PHASE_EXAM), linked to its first step on Certifications. */
function phaseExam(c: TrackerContent, n: number): CardModel["exam"] {
  const index = PHASE_EXAM[n];
  if (index === undefined) return undefined;
  return { text: `Exam: ${c.certs[index].name}. Its steps are on Certifications.`, href: `/certs#item-${certStepIds(c.certs[index], index, c.retired)[0]}` };
}

/**
 * The roadmap's cards. `added` (M6a: published admin items, lib/content.ts getPublishedContent) puts
 * admin resources under their task after the code resources, numbered on from them; they count in
 * the task's bar and core count like the code ones, so the soft lock includes them. `labs` (the
 * Roadmap passes content/labs.ts LABS, M19) gives each Lab task its Labs group; `{}` gives none.
 * `stages` (M23, design spec 23.4) adds the certification and badge phases in date order; null
 * gives the numbered phases only. Retired tasks are never shown (23.2). A finished card carries its
 * completion line (M28, section 25), its days in `zone`. `started` is what is In progress (M40);
 * left out, it is worked out from the same content and progress.
 */
export function roadmapView(
  c: TrackerContent,
  progress: ProgressMap,
  todayIso: string,
  labs: Labs,
  added: PublishedContent = EMPTY_PUBLISHED,
  zone: TimeZone = DEFAULT_TIME_ZONE,
  stages: StagesInput | null = null,
  started: StartedItems = startedItems(c, labs, stages?.stages ?? [], added, progress),
): CardModel[] {
  const phaseCards = c.phases.map((phase): CardModel => {
    const rows = taskRows(c, phase, progress, todayIso, labs, added, zone, started);
    const done = doneIn(rows);
    const range = formatRange(phase.start, phase.end);
    const exam = stages?.certs ? phaseExam(c, phase.n) : undefined;
    return {
      key: `phase-${phase.n}`,
      title: `Phase ${phase.n} · ${phase.title}`,
      sub: phase.optional ? `Suggested: ${range}` : range,
      subIsDate: true,
      ...(phase.optional ? { desc: OPTIONAL_PHASE_NOTE } : {}),
      ...(exam ? { exam } : {}),
      chip: timelineChip({ kind: "phase", start: phase.start, end: phase.end, isOptional: phase.optional }, todayIso, done, rows.length, false),
      done,
      rows,
    };
  });
  const byKey = new Map(phaseCards.map((card) => [card.key, card]));
  for (const stage of stages?.stages ?? []) {
    if (stage.kind === "cert" && !stages?.certs) continue;
    byKey.set(stage.key, stage.kind === "cert" ? certStageCard(c, stage, progress, todayIso, added, zone, started) : badgeStageCard(stage, stages?.courses ?? [], progress, todayIso));
  }
  // In timeline order: the same order Home and Insights pick the current phase from.
  return roadmapTimeline(c, stages?.stages ?? [], stages?.courses ?? [], { certs: stages?.certs ?? false }).flatMap((entry) => {
    const card = byKey.get(entry.key);
    if (!card) return [];
    const completion = savedCompletionText(entry, progress, zone, todayIso);
    return [completion ? { ...card, completion } : card];
  });
}

/**
 * The cards open on a first visit to the Roadmap (M22, design spec 22.3; M23, 23.8): the current
 * timeline entry only, picked as Home's phase panel picks it (lib/summary.ts), from the person's
 * today. Computed on the server, so the server and the first browser render agree.
 */
export function defaultOpenPhases(c: TrackerContent, progress: ProgressMap, todayIso: string, stages: StagesInput): string[] {
  const timeline = roadmapTimeline(c, stages.stages, stages.courses, { certs: stages.certs });
  const isDone = (id: string) => progress.get(id)?.done === true;
  return [pickCurrentPhase(timeline, todayIso, (entry) => entryComplete(entry, isDone)).key];
}

export const PAPERS_SUB =
  "One core paper a week, plus an optional second if you have time. Use the three-pass method from week 1 and write a one-line takeaway in each note.";
export const BOOKS_SUB =
  "Core books first, in this order. Books are paid, so check a library or an O'Reilly subscription first.";

/** A paper's meta line: "{by} · Core" or "· Optional", plus " · This week" during its week. Admin items may leave "by" empty. */
export const paperMeta = (p: Pick<Paper, "by" | "core" | "week">, todayIso: string) =>
  [p.by, p.core ? "Core" : "Optional", isInWeek(todayIso, p.week) ? "This week" : ""].filter(Boolean).join(" · ");

/** A book's meta line: "{by} · Core" or "· Optional". */
export const bookMeta = (b: Pick<Book, "by" | "core">) => [b.by, b.core ? "Core" : "Optional"].filter(Boolean).join(" · ");

/**
 * Admin papers go into their week (design spec 11.5): each one right before the first code paper
 * of a later week, so it follows the code papers of its own week; after them all when no code paper
 * is later. Code papers keep their list order (their ids come from it); `added` is in week order,
 * then first publish (lib/content-items.ts groupPublished).
 */
export function mergeByWeek<R>(code: readonly { week: string; row: R }[], added: readonly { week: string; row: R }[]): R[] {
  const out: R[] = [];
  let next = 0;
  for (const c of code) {
    while (next < added.length && added[next].week < c.week) out.push(added[next++].row);
    out.push(c.row);
  }
  while (next < added.length) out.push(added[next++].row);
  return out;
}

/** Reading's cards. `added` (M6a) puts published admin papers into their week, and books after the code ones. */
export function readingView(c: TrackerContent, progress: ProgressMap, todayIso: string, added: PublishedContent = EMPTY_PUBLISHED, zone: TimeZone = DEFAULT_TIME_ZONE): CardModel[] {
  const addedFields = (publishedAt?: string) => (publishedAt ? { publishedAt, isNew: isNewOnDay(publishedAt, todayIso, zone) } : {});
  const paperRow = (id: string, p: Paper & { publishedAt?: string }) =>
    row(progress, id, {
      ...addedFields(p.publishedAt),
      title: p.title,
      url: p.url,
      index: `Week of ${formatDayMonth(p.week)}`,
      meta: paperMeta(p, todayIso),
      why: p.why,
      notePlaceholder: NOTE_PLACEHOLDERS.paper,
    });
  const bookRow = (id: string, b: Book & { publishedAt?: string }) =>
    row(progress, id, {
      ...addedFields(b.publishedAt),
      title: b.title,
      url: b.url,
      meta: bookMeta(b),
      why: b.why,
      notePlaceholder: NOTE_PLACEHOLDERS.book,
    });
  const papers = mergeByWeek(
    c.papers.map((p, i) => ({ week: p.week, row: paperRow(paperId(i), p) })),
    added.papers.map((p) => ({ week: p.week, row: paperRow(p.id, p) })),
  );
  const books = [...c.books.map((b, i) => bookRow(bookId(i), b)), ...added.books.map((b) => bookRow(b.id, b))];
  return [
    { key: "papers", title: "Research papers", desc: PAPERS_SUB, done: doneIn(papers), rows: papers },
    { key: "books", title: "Books", desc: BOOKS_SUB, done: doneIn(books), rows: books },
  ];
}

const classIds = (m: TrackerContent["scaler"][number]) => m.classes.map((_, j) => scalerClassId(m.n, j));

export function currentModuleNumber(c: TrackerContent, progress: ProgressMap): number {
  return pickCurrentModule(c.scaler, (m) => classIds(m).every((id) => progress.get(id)?.done === true)).n;
}

export function scalerView(c: TrackerContent, progress: ProgressMap): ModuleCardModel[] {
  const current = currentModuleNumber(c, progress);
  return c.scaler.map((m) => {
    const rows = m.classes.map((title, j) =>
      row(progress, scalerClassId(m.n, j), {
        title,
        index: `M${m.n}·${String(j + 1).padStart(2, "0")}`,
        notePlaceholder: NOTE_PLACEHOLDERS.scalerClass,
      }),
    );
    const done = doneIn(rows);
    return {
      key: `mod-${m.n}`,
      n: m.n,
      kind: m.kind,
      isCurrent: m.n === current,
      title: `Module ${m.n} · ${m.title}`,
      sub: `${m.sub} · ${m.months} mo · ${m.classes.length} classes`,
      chip: moduleChip(done, rows.length, m.n === current),
      done,
      rows,
    };
  });
}

/** A certification card's link to its certification phase on the Roadmap (M23, design spec 23.9). */
export interface CertRoadmapLink {
  href: string;
  text: string;
}

/**
 * In display order (rank). Ids and section keys keep the array position. Steps in their display
 * order (`Cert.order`, M23), numbered "1." on; retired steps are left out. With `stages`, a
 * certification that has a certification phase links to it. `started` (lib/started.ts) says what is
 * In progress: a first step that carries learning resources on the Roadmap (AIP-C01) reads the same here.
 */
export function certsView(c: TrackerContent, progress: ProgressMap, started: StartedItems, stages: readonly Stage[] = []): (CardModel & { roadmap?: CertRoadmapLink })[] {
  return certsInDisplayOrder(c).map(({ cert, index }) => {
    const rows = certStepIds(cert, index, c.retired).map((id, k) =>
      row(progress, id, { title: cert.tasks[Number(id.split("-")[1]) - 1], index: `${k + 1}.` }, started),
    );
    const stage = stages.find((s): s is CertStage => s.kind === "cert" && s.cert === index);
    return {
      key: `cert-${index}`,
      title: cert.name,
      sub: certSub(cert),
      desc: cert.desc,
      chip: certChipOf(cert, rows),
      done: doneIn(rows),
      rows,
      ...(stage && rows.length > 0 ? { roadmap: { href: `/roadmap#item-${rows[0].id}`, text: `See it on the Roadmap (${formatRange(stage.start, stage.end)})` } } : {}),
    };
  });
}

/**
 * A project task's roadmap phases for its meta line (M24, design spec 24.3): "Phase 3",
 * "Phases 3 and 7", "Phases 3, 5 and 7". Empty for no phases.
 */
export function projectPhasesText(phases: readonly number[] | undefined): string {
  if (!phases || phases.length === 0) return "";
  if (phases.length === 1) return `Phase ${phases[0]}`;
  return `Phases ${phases.slice(0, -1).join(", ")} and ${phases.at(-1)}`;
}

export function projectsView(c: TrackerContent, progress: ProgressMap): CardModel[] {
  return c.projects.map((p, i) => {
    // The meta line names the phases the task belongs to, after the id; search reads it too.
    const rows = p.tasks.map((title, j) => row(progress, projectTaskId(i, j), { title, meta: projectPhasesText(p.phases[j]) || undefined }));
    const done = doneIn(rows);
    return {
      key: `proj-${i}`,
      title: p.name,
      sub: p.subtitle,
      desc: p.desc,
      ...(p.optional ? { note: OPTIONAL_PROJECT_NOTE, isOptional: true } : {}),
      chip: projectChip(done, rows.length, p.optional),
      done,
      rows,
    };
  });
}

// ---- Courses & badges

/** An attribute, not a status, so an outlined tag (design spec 4, StatusChip, v0.7). */
export const BADGE_CHIP: ChipState = { label: "Badge", variant: "tag" };
/** The why line of a top pick starts with this, in bold. "Top pick" is no longer a chip. */
export const TOP_PICK_LEAD = "Top pick for the FDE role:";

/** Phase names by number (content/courses.ts, COURSE_PHASE_NAMES). */
export type PhaseNames = Readonly<Record<number, string>>;

/** "Phase 4 · Agents and harnesses"; "Phase 4" if the name is missing. */
export function phaseLabel(names: PhaseNames, n: number): string {
  return names[n] ? `Phase ${n} · ${names[n]}` : `Phase ${n}`;
}

/**
 * "2–4 h · Intermediate", "67 lessons · 9 h", "Self-paced · 8 h · $90", or "" when the provider gives
 * nothing. A course whose length isn't confirmed shows its note instead ("Length: see the path page",
 * M14); a price or cost note comes last (M23).
 */
export const courseMeta = (course: Course) =>
  [course.length || course.lengthNote, course.level, course.price || course.costNote].filter(Boolean).join(" · ");

/** Tag filter values on Courses & badges. */
export const BADGE_TAG = "badge";
export const TOP_PICK_TAG = "top-pick";
/** The badges to earn before applying (M21; derived from the badge phases since M23): `?tag=before-applying`. */
export const BEFORE_APPLYING_TAG = "before-applying";
export const phaseTag = (n: number) => `phase-${n}`;
/** A badge phase on Courses & badges' filter (M23, design spec 23.9): `?tag=stage-badges-claude`. */
export const stageTag = (key: string) => `stage-${key}`;

/** A core badge of a badge phase (M23, design spec 23.6): an attribute, so an outlined tag. */
export const BEFORE_APPLYING_CHIP: ChipState = { label: "Before applying", variant: "tag" };

/** A course on Anthropic's Partner Academy (M14): an attribute, so an outlined tag. */
export const PARTNER_CHIP: ChipState = { label: "Partner Academy", variant: "tag" };

/** The row label of a Claude FDE path course (M14): an attribute, so an outlined tag. */
export const pathChip = (path: Pick<ClaudePath, "name">): ChipState => ({ label: path.name, variant: "tag" });

/** The award chip: "Badge", or the provider's own word for it ("Credential", "Certificate", M23). */
export const awardChip = (course: Pick<Course, "award">): ChipState => (course.award ? { label: course.award, variant: "tag" } : BADGE_CHIP);

/** "Badges · 4–10 Mar": a badge phase's place chip on Courses & badges, short so no chip wraps at 320 px. */
export const stagePlaceLabel = (stage: Pick<BadgeStage, "start" | "end">) => `Badges · ${formatShortRange(stage.start, stage.end)}`;

/** Full phase names (search) and short ones (chips and filter options). */
export interface CoursePhaseNames {
  full: PhaseNames;
  short: PhaseNames;
}

/** Where each path course sits: its step (with the path's name for it) and its number, 1 to 11. */
export function pathSteps(path: ClaudePath): Map<string, { step: PathStep; n: number; part: string }> {
  const out = new Map<string, { step: PathStep; n: number; part: string }>();
  let n = 0;
  for (const part of path.parts) for (const step of part.steps) out.set(step.id, { step, n: ++n, part: part.key });
  return out;
}

/**
 * One course's row: chips Badge (or the provider's word, M23), Before applying (a core badge of a
 * badge phase), Partner Academy, the path label, then the place: its badge phase with its dates, or
 * the roadmap phase where it fits. All searchable, with the provider and the full place name. A
 * path course whose step has a note (cr29) shows it as the why line, and carries its step number,
 * shown only while the path filter is on.
 */
function courseRow(
  course: Course,
  i: number,
  phaseNames: CoursePhaseNames,
  progress: ProgressMap,
  path: ClaudePath | null,
  steps: ReturnType<typeof pathSteps>,
  stages: readonly Stage[],
  beforeApplying: ReadonlySet<string>,
): RowModel {
  const id = courseId(i);
  const inPath = path ? steps.get(id) : undefined;
  const stage = badgeStageOf(stages, id);
  const before = beforeApplying.has(id);
  const award = course.badge ? awardChip(course) : null;
  const chips: ChipState[] = [
    ...(award ? [award] : []),
    ...(before ? [BEFORE_APPLYING_CHIP] : []),
    ...(course.access === "partner" ? [PARTNER_CHIP] : []),
    ...(path && inPath ? [pathChip(path)] : []),
    { label: stage ? stagePlaceLabel(stage) : phaseLabel(phaseNames.short, course.phase), variant: "neutral" },
  ];
  const why = course.topPick
    ? { whyLead: TOP_PICK_LEAD, why: `${course.topPick}.` }
    : inPath?.step.note
      ? { why: inPath.step.note }
      : {};
  return row(progress, id, {
    title: course.title,
    url: course.url,
    ...(path && inPath ? { tagIndex: { tag: path.tag, index: `${inPath.n}.` } } : {}),
    meta: courseMeta(course) || undefined,
    ...why,
    searchExtra: [
      course.provider,
      ...chips.map((c) => c.label),
      // "Badge" still finds a course whose chip says "Credential" or "Certificate".
      ...(award && award !== BADGE_CHIP ? [BADGE_CHIP.label] : []),
      stage ? stageLabel(stage) : phaseLabel(phaseNames.full, course.phase),
      ...(path && inPath ? [path.fullName] : []),
    ].join(" "),
    notePlaceholder: NOTE_PLACEHOLDERS.course,
    chips,
    tags: [
      ...(course.badge ? [BADGE_TAG] : []),
      ...(course.topPick ? [TOP_PICK_TAG] : []),
      ...(before ? [BEFORE_APPLYING_TAG] : []),
      ...(path && inPath ? [path.tag] : []),
      stage ? stageTag(stage.key) : phaseTag(course.phase),
    ],
  });
}

/**
 * One card per provider, in COURSE_GROUPS order; rows keep their list position for the id. The
 * chips, the provider and the full place name are searchable too. With `path` (M14), its courses
 * carry its label, tag and step number. `stages` (M23) places each course of a badge phase there.
 */
export function coursesView(
  courses: readonly Course[],
  groups: readonly CourseGroup[],
  phaseNames: CoursePhaseNames,
  progress: ProgressMap,
  path: ClaudePath | null = null,
  stages: readonly Stage[] = [],
): CardModel[] {
  const steps: ReturnType<typeof pathSteps> = path ? pathSteps(path) : new Map();
  const before = new Set(beforeApplyingIds(stages));
  return groups.map((g) => {
    const rows = courses.flatMap((course, i) => (course.provider === g.provider ? [courseRow(course, i, phaseNames, progress, path, steps, stages, before)] : []));
    return { key: g.key, title: g.title, desc: g.sub, done: doneIn(rows), rows };
  });
}

/** One part of the path, as the path order lists it: its course ids in path order. */
export interface PathPartOrder {
  key: string;
  title: string;
  /** "Steps 1 to 9", "Steps 10 and 11", "Step 3"; "" for a part with no steps. */
  range: string;
  ids: string[];
}

/** "Steps 1 to 9", "Steps 10 and 11", "Step 3", or "" when there are none. Numbers in path order. */
export function stepRange(numbers: readonly number[]): string {
  if (numbers.length === 0) return "";
  const first = numbers[0];
  const last = numbers[numbers.length - 1];
  return first === last ? `Step ${first}` : last === first + 1 ? `Steps ${first} and ${last}` : `Steps ${first} to ${last}`;
}

/**
 * The path's parts in path order (M14). While the path filter is on, the card that holds the
 * path's rows puts them in this order, under the parts' labels; the rows themselves never move
 * to another card, so each stays mounted once (its typed text and save state with it).
 */
export function coursePathOrder(path: ClaudePath): PathPartOrder[] {
  const steps = pathSteps(path);
  return path.parts.map((part) => ({
    key: part.key,
    title: part.title,
    range: stepRange(part.steps.map((s) => steps.get(s.id)!.n)),
    ids: part.steps.map((s) => s.id),
  }));
}

/** The card that holds every one of the path's rows (the Anthropic card), or undefined if none does. */
export function pathHostCard(cards: readonly CardModel[], path: ClaudePath): CardModel | undefined {
  const ids = path.parts.flatMap((p) => p.steps.map((s) => s.id));
  return cards.find((card) => ids.every((id) => card.rows.some((r) => r.id === id)));
}

/** The path card's lines for steps whose course may not be the path's own (cr29), in path order. */
export const pathNotes = (path: ClaudePath): string[] => path.parts.flatMap((part) => part.steps.flatMap((s) => (s.cardNote ? [s.cardNote] : [])));

export interface PathProgress {
  done: number;
  total: number;
  parts: { key: string; title: string; done: number; total: number }[];
}

/** Ticks on the path's courses: in all, and per part (the path card, M14). */
export function pathProgress(path: ClaudePath, progress: ProgressMap): PathProgress {
  const parts = path.parts.map((part) => ({
    key: part.key,
    title: part.title,
    done: part.steps.filter((s) => progress.get(s.id)?.done === true).length,
    total: part.steps.length,
  }));
  return { done: parts.reduce((n, p) => n + p.done, 0), total: parts.reduce((n, p) => n + p.total, 0), parts };
}

/**
 * The tag filter's choices: everything, badges, top picks, the badges to earn before applying,
 * the path (when given), then each numbered phase that still holds a course outside the badge
 * phases, then the badge phases (M23): "Badges · Claude Academy". No dates (the chips carry them), so the
 * longest option ("Badges · Microsoft, Google and more") keeps the toolbar on one row from md.
 */
export function courseTagOptions(
  courses: readonly Course[],
  shortPhaseNames: PhaseNames,
  path: Pick<ClaudePath, "name" | "tag"> | null = null,
  stages: readonly Stage[] = [],
): TagOption[] {
  const used = [...new Set(courses.flatMap((c, i) => (badgeStageOf(stages, courseId(i)) ? [] : [c.phase])))].sort((a, b) => a - b);
  const badgePhases = stages.filter((s): s is BadgeStage => s.kind === "badges");
  return [
    { value: "", label: "All courses" },
    { value: BADGE_TAG, label: "With a badge" },
    { value: TOP_PICK_TAG, label: "Top picks" },
    { value: BEFORE_APPLYING_TAG, label: "Before applying" },
    ...(path ? [{ value: path.tag, label: `${path.name}, in order` }] : []),
    ...used.map((n) => ({ value: phaseTag(n), label: phaseLabel(shortPhaseNames, n) })),
    ...badgePhases.map((s) => ({ value: stageTag(s.key), label: `Badges · ${s.title}` })),
  ];
}

export interface CourseFacts {
  total: number;
  done: number;
  /** Courses that award a badge (a credential or certificate too). */
  badges: number;
  /** Done courses that award a badge. */
  badgesEarned: number;
  /** The badges to earn before applying (every core badge of a badge phase, M23), and how many are done. */
  beforeApplying: number;
  beforeApplyingDone: number;
}

export function courseFacts(courses: readonly Course[], progress: ProgressMap, stages: readonly Stage[] = []): CourseFacts {
  const isDoneAt = (i: number) => progress.get(courseId(i))?.done === true;
  const before = new Set(beforeApplyingIds(stages));
  const beforeAt = courses.flatMap((_, i) => (before.has(courseId(i)) ? [i] : []));
  return {
    total: courses.length,
    done: courses.filter((_, i) => isDoneAt(i)).length,
    badges: courses.filter((c) => c.badge).length,
    badgesEarned: courses.filter((c, i) => c.badge && isDoneAt(i)).length,
    beforeApplying: beforeAt.length,
    beforeApplyingDone: beforeAt.filter(isDoneAt).length,
  };
}

/** "8 h" and "2–4 h" parts, or "45 min" and "58–60 min" ones, anywhere in a length. */
const HOURS_PART = /(\d+(?:\.\d+)?)(?:–(\d+(?:\.\d+)?))? h\b/g;
const MINUTES_PART = /(\d+)(?:–(\d+))? min\b/g;

/**
 * Hours in the lengths the providers state ("2–4 h", "67 lessons · 9 h", "4 lessons · 45 min",
 * "1 h 45 min", "Study 58 min + 53 min · lab assessment 45 min"): every "N h" and "N min" part
 * added up (M23), a range keeping its low and high; the totals, and how many courses state one.
 * Courses with no length are left out.
 */
export function knownHours(courses: readonly Course[]): { low: number; high: number; courses: number } {
  let low = 0;
  let high = 0;
  let counted = 0;
  for (const c of courses) {
    let found = false;
    for (const m of c.length.matchAll(HOURS_PART)) {
      low += Number(m[1]);
      high += Number(m[2] ?? m[1]);
      found = true;
    }
    for (const m of c.length.matchAll(MINUTES_PART)) {
      low += Number(m[1]) / 60;
      high += Number(m[2] ?? m[1]) / 60;
      found = true;
    }
    if (found) counted += 1;
  }
  return { low, high, courses: counted };
}

/** "44–49 h", or "40 h" when the totals match. Rounded to the nearest hour. */
export function formatHours({ low, high }: { low: number; high: number }): string {
  const lo = Math.round(low);
  const hi = Math.round(high);
  return lo === hi ? `${lo} h` : `${lo}–${hi} h`;
}

/** The "Stated length" fact: "44–49 h (19 of 27 courses)", the total for the courses that give one. */
export function statedLength(hours: { low: number; high: number; courses: number }, total: number): string {
  return `${formatHours(hours)} (${hours.courses} of ${total} courses)`;
}

/** The Career card's sub line; the tracker's renderCareer says the same (design spec 21.2). */
export const CAREER_SUB = "Apply in two waves: a short list after AIF-C01 and SAA-C03, the full push after AIP-C01.";
export const JOURNAL_SUB = "Blockers, next actions, exam dates, weekly reflections.";

export function careerView(c: TrackerContent, progress: ProgressMap): { milestones: CardModel; journalNote: string } {
  const rows = c.career.map((k, i) => row(progress, careerId(i), { title: k.title, meta: `${k.date} · ${k.desc}` }));
  return {
    milestones: { key: "career", title: "Career milestones", sub: CAREER_SUB, done: doneIn(rows), rows },
    journalNote: progress.get(JOURNAL_ID)?.note ?? "",
  };
}

/** Lower-case search text for a row: what it shows (its id first, M17), plus its note and link. */
export const rowSearchText = (r: RowModel) =>
  [r.id, r.index, r.title, r.meta, r.whyLead, r.why, r.description, r.searchExtra, r.note, r.link].filter(Boolean).join(" ").toLowerCase();

const entry = (r: RowModel, section: string, group?: string, parent?: string, lab = false): FilterEntry => ({
  id: r.id,
  text: rowSearchText(r),
  done: r.done,
  noted: r.note !== "" || r.link !== "",
  starred: r.starred,
  inProgress: r.inProgress,
  section,
  ...(group ? { group } : {}),
  ...(parent ? { parent } : {}),
  ...(lab ? { lab: true } : {}),
  ...(r.tags ? { tags: r.tags } : {}),
});

/**
 * Search entries for every row (its learning resources and its labs too) on the given cards, and a
 * badge phase's optional badges (M23): plain rows of their card.
 */
export function filterEntries(cards: ReadonlyArray<CardModel & { kind?: string }>): FilterEntry[] {
  return cards.flatMap((card) => [
    ...card.rows.flatMap((r) => [
      entry(r, card.key, card.kind),
      ...(r.resources?.rows.map((child) => entry(child, card.key, card.kind, r.id)) ?? []),
      // Its labs sit in the task's Labs group, not inside its resource list: a match keeps the task
      // shown and opens the Labs group, never the resource list (M19, M20).
      ...(r.labs?.map((child) => entry(child, card.key, card.kind, r.id, true)) ?? []),
    ]),
    ...(card.stage?.optional.map((r) => entry(r, card.key, card.kind)) ?? []),
  ]);
}

/** The weekly-notes entry: matches "weekly notes" and its own text. */
export const journalEntry = (note: string): FilterEntry => ({
  id: JOURNAL_ID,
  text: `weekly notes journal ${note}`.toLowerCase(),
  done: false,
  noted: note !== "",
  starred: false,
  inProgress: false,
  section: "journal",
  journal: true,
});
