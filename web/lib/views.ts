// What each section page shows, built from the content files and saved progress. Pure functions:
// rendering (components) and search (lib/filter.ts) both read these models, so a row's search
// text always matches what the row shows. Every id comes from lib/ids.ts.
import type { ClaudePath, CourseGroup, PathStep } from "@/content/courses";
import type { Book, Cert, Course, Labs, Paper, Resource, TrackerContent } from "@/content/types";
import { type AddedResource, EMPTY_PUBLISHED, type PublishedContent } from "@/lib/content-items";
import { isNewOnDay } from "@/lib/content-view";
import { DEFAULT_TIME_ZONE, type TimeZone } from "@/lib/time-zone";
import { formatDayMonth, formatRange, isInWeek } from "@/lib/dates";
import type { FilterEntry, TagOption } from "@/lib/filter";
import {
  JOURNAL_ID,
  bookId,
  careerId,
  certTaskId,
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
import { type ProgressMap, isInProgress, isStarred } from "@/lib/progress";
import { type ChipState, certChip, moduleChip, phaseChip, pickCurrentModule, pickCurrentPhase, projectChip } from "@/lib/status";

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
  /** Saved as In progress (M9, 12.4); never true on a done row, whose toggle is hidden. */
  inProgress: boolean;
  /** Text search matches without showing it (a task's resource titles and authors). */
  searchExtra?: string;
  /** Hint in the empty note field (the tracker's wording for each kind of item). */
  notePlaceholder: string;
  resources?: ResourceGroupModel;
  /** A Lab-tagged task's labs (M19, design spec 20), shown as the Labs group under its learning resources. */
  labs?: RowModel[];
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
  /** Section key for filtering, e.g. "phase-1", "mod-3", "cert-6". */
  key: string;
  /**
   * A roadmap phase's "Certifications & badges" group (M21, design spec 21.3): never counted in
   * `done` or `rows`. Absent when the phase has nothing to put in it.
   */
  extras?: PhaseExtrasModel;
  title: string;
  sub?: string;
  /** The sub line is a date range: set in the number face. */
  subIsDate?: boolean;
  desc?: string;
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
  fields: Omit<RowModel, "id" | "done" | "note" | "link" | "starred" | "inProgress" | "notePlaceholder"> & { notePlaceholder?: string },
): RowModel {
  const p = progress.get(id);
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
    inProgress: isInProgress(p),
  };
}

const doneIn = (rows: readonly RowModel[]) => rows.filter((r) => r.done).length;

/** One learning resource as the resource list's counts and bar track it. */
export interface ResourceTick {
  id: string;
  done: boolean;
  /** Marked core in the content: counted in the list's core count too. */
  core: boolean;
}

/** The task's resources for its counts and bar: saved state from the server, in list order. */
export const resourceTicks = (group: ResourceGroupModel): ResourceTick[] =>
  group.rows.map((r) => ({ id: r.id, done: r.done, core: r.core === true }));

/**
 * The list with one resource ticked or unticked (the optimistic change while its save runs). An id
 * that isn't in the list changes nothing: a task's own tick never reaches its resources' progress.
 */
export function withResourceTick(list: readonly ResourceTick[], change: { id: string; done: boolean }): ResourceTick[] {
  if (!list.some((r) => r.id === change.id)) return [...list];
  return list.map((r) => (r.id === change.id ? { ...r, done: change.done } : r));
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

// ---- Certifications: shared by their page (certsView) and a phase's group (M21)

/**
 * A certification's chip from its step rows: its priority, "In progress" once any step is ticked or
 * In progress, "Passed" once the last step is ticked (lib/status.ts certChip).
 */
export const certChipOf = (cert: Pick<Cert, "priority">, rows: readonly RowModel[]): ChipState =>
  certChip(cert.priority, rows[rows.length - 1]?.done === true, rows.some((r) => r.done || r.inProgress));

/** A certification's sub line, "{date} · {status}", the same on its card and in a phase's group. */
export const certSub = (cert: Pick<Cert, "date" | "status">) => `${cert.date} · ${cert.status}`;

// ---- A phase's "Certifications & badges" group (M21, design spec 21.3)

/** A badge to earn before applying for jobs (`Course.beforeApplying`): an attribute, so an outlined tag. */
export const BEFORE_APPLYING_CHIP: ChipState = { label: "Before applying", variant: "tag" };
/** Every other badge in a phase's group. Only in the group: on Courses & badges it would add nothing. */
export const OPTIONAL_CHIP: ChipState = { label: "Optional", variant: "tag" };
/** The badges block's line, shown when at least one badge in it is Before applying. */
export const BADGES_LINE = "Before applying: earn these before you apply for jobs. The rest are optional.";
/** The phase whose group ends with "Badges to earn before applying: x of 9": it holds the apply step (l8-5). */
export const BEFORE_APPLYING_SUMMARY_PHASE = 8;

/** A certification whose exam is in the phase: its steps as rows, with the Certifications card's head. */
export interface ExtrasCertBlock {
  /** The certification's section key on /certs ("cert-0"). */
  key: string;
  name: string;
  /** "{date} · {status}", the Certifications card's sub line word for word. */
  sub: string;
  chip: ChipState;
  rows: RowModel[];
}

/** "Prepare here for {name}": a link to the certification's first step on /certs, and its date text. */
export interface ExtrasPrepLine {
  key: string;
  name: string;
  href: string;
  date: string;
}

export interface PhaseExtrasModel {
  /** The phase card's key ("phase-6"): the group's remembered-open member and filter flag. */
  member: string;
  /** "Phase 6", for the button's accessible name. */
  phaseName: string;
  certs: ExtrasCertBlock[];
  prep: ExtrasPrepLine[];
  /** Before applying first, then Optional, each in list (id) order. */
  badges: RowModel[];
  /** At least one badge here is Before applying: the badges block shows BADGES_LINE. */
  anyBeforeApplying: boolean;
  /** Phase 8 only: the Before applying badges done, wherever they sit, out of all of them. */
  summary?: { done: number; total: number };
}

/** What the group needs besides the roadmap content: the courses, and whether Certifications is on. */
export interface PhaseExtrasInput {
  courses: readonly Course[];
  /** The person's Certifications section is on: certification blocks and prep lines show. */
  certs: boolean;
}

/** Every row in the group, certification steps first, then badges. */
export const extrasRows = (x: PhaseExtrasModel): RowModel[] => [...x.certs.flatMap((b) => b.rows), ...x.badges];

/** A badge's meta in the group: "{provider} · {length or length note} · {level}" (the id comes first on the row). */
const badgeMeta = (course: Course) => [course.provider, course.length || course.lengthNote, course.level].filter(Boolean).join(" · ");

/** The group for phase `n`, or undefined when it would be empty (design spec 21.3: never an empty disclosure). */
function phaseExtras(c: TrackerContent, n: number, progress: ProgressMap, input: PhaseExtrasInput): PhaseExtrasModel | undefined {
  const ranked = input.certs ? certsInDisplayOrder(c) : [];
  const certs = ranked
    .filter(({ cert }) => cert.phase === n)
    .map(({ cert, index }): ExtrasCertBlock => {
      const rows = cert.tasks.map((title, j) =>
        // Searching the certification's name or date text ("AIF-C01", "Pass exam SAA") finds its steps.
        row(progress, certTaskId(index, j), { title, searchExtra: `${cert.name} ${cert.date}` }),
      );
      return {
        key: `cert-${index}`,
        name: cert.name,
        sub: certSub(cert),
        chip: certChipOf(cert, rows),
        rows,
      };
    });
  const prep = ranked
    .filter(({ cert }) => cert.prep?.includes(n))
    .map(({ cert, index }) => ({ key: `cert-${index}`, name: cert.name, href: `/certs#item-${certTaskId(index, 0)}`, date: cert.date }));
  const placed = input.courses.flatMap((course, i) => (course.badge && course.phase === n ? [{ course, i }] : []));
  const badges = [...placed.filter((b) => b.course.beforeApplying), ...placed.filter((b) => !b.course.beforeApplying)].map(({ course, i }) => {
    const chip = course.beforeApplying ? BEFORE_APPLYING_CHIP : OPTIONAL_CHIP;
    return row(progress, courseId(i), {
      title: course.title,
      url: course.url,
      meta: badgeMeta(course) || undefined,
      chips: [chip],
      searchExtra: [BADGE_CHIP.label, chip.label].join(" "),
      notePlaceholder: NOTE_PLACEHOLDERS.course,
    });
  });
  if (certs.length === 0 && prep.length === 0 && badges.length === 0) return undefined;
  const beforeApplying = input.courses.flatMap((course, i) => (course.beforeApplying ? [courseId(i)] : []));
  return {
    member: `phase-${n}`,
    phaseName: `Phase ${n}`,
    certs,
    prep,
    badges,
    anyBeforeApplying: placed.some((b) => b.course.beforeApplying),
    ...(n === BEFORE_APPLYING_SUMMARY_PHASE
      ? { summary: { done: beforeApplying.filter((id) => progress.get(id)?.done === true).length, total: beforeApplying.length } }
      : {}),
  };
}

/**
 * Where a link to a row in a group must open it: item id → the group's member ("c1-2" → "phase-6"),
 * for every row the Roadmap shows in a group (ScrollToHash).
 */
export function phaseExtrasIndex(cards: readonly CardModel[]): Record<string, string> {
  return Object.fromEntries(cards.flatMap((card) => (card.extras ? extrasRows(card.extras).map((r) => [r.id, card.extras!.member]) : [])));
}

/**
 * The roadmap's cards. `added` (M6a: published admin items, lib/content.ts getPublishedContent) puts
 * admin resources under their task after the code resources, numbered on from them; they count in
 * the task's bar and core count like the code ones, so the soft lock includes them. `labs` (the
 * Roadmap passes content/labs.ts LABS, M19) gives each Lab task its Labs group; `{}` gives none.
 * `extras` (M21) gives each phase its "Certifications & badges" group; null gives none.
 */
export function roadmapView(
  c: TrackerContent,
  progress: ProgressMap,
  todayIso: string,
  labs: Labs,
  added: PublishedContent = EMPTY_PUBLISHED,
  zone: TimeZone = DEFAULT_TIME_ZONE,
  extras: PhaseExtrasInput | null = null,
): CardModel[] {
  const labTasks = new Set(c.labTasks);
  return c.phases.map((phase) => {
    const rows = phase.tasks.map(([title, tag, description], j) => {
      const id = phaseTaskId(phase.n, j);
      const group = c.resources[id];
      const extra: readonly AddedResource[] = added.resources[id] ?? [];
      const all: { id: string; r: Resource; publishedAt?: string }[] = [
        ...(group?.items.map((r, k) => ({ id: resourceId(id, k), r })) ?? []),
        ...extra.map((r) => ({ id: r.id, r, publishedAt: r.publishedAt })),
      ];
      const lab = labTasks.has(id);
      // A lab's resources carry its tag too, so a search under "Labs only" still finds the task
      // through one of them (computeVisibility shows the parent of a matching resource).
      const labTags = lab ? { tags: [LAB_TAG] } : {};
      const resourceRows = all.map(({ id: rid, r, publishedAt }, k) =>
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
          ...labTags,
        }),
      );
      // The Lab chip is searchable, as Core is on resources: searching "lab" lists every lab.
      const searchExtra = [...all.map(({ r }) => `${r.title} ${r.by}`), ...(lab ? [LAB_CHIP.label] : [])].join(" ");
      return row(progress, id, {
        title,
        meta: tag,
        ...(lab ? { chips: [LAB_CHIP] } : {}),
        ...labTags,
        ...(description ? { description } : {}),
        searchExtra: searchExtra || undefined,
        // A task with only admin resources has no "start here" advice: `start` is "".
        resources: all.length > 0 ? { taskId: id, start: group?.start ?? "", rows: resourceRows, done: doneIn(resourceRows) } : undefined,
        // Not counted in the card's done count: only tasks are (M18).
        ...(lab && labs[id]?.length ? { labs: labRows(progress, id, title, labs) } : {}),
      });
    });
    const done = doneIn(rows);
    // Not counted in the card's done count or its chip: only tasks are (M21, as for labs).
    const group = extras ? phaseExtras(c, phase.n, progress, extras) : undefined;
    return {
      key: `phase-${phase.n}`,
      title: `Phase ${phase.n} · ${phase.title}`,
      sub: formatRange(phase.start, phase.end),
      subIsDate: true,
      chip: phaseChip(phase, todayIso, done, rows.length),
      done,
      rows,
      ...(group ? { extras: group } : {}),
    };
  });
}

/**
 * The phase cards open on a first visit to the Roadmap (M22, design spec 22.3; owner's decision
 * 2026-12-17): the current phase only, picked as Home's phase panel picks it (lib/summary.ts), from
 * the person's today. Computed on the server, so the server and the first browser render agree.
 */
export function defaultOpenPhases(c: TrackerContent, progress: ProgressMap, todayIso: string): string[] {
  const isComplete = (p: TrackerContent["phases"][number]) => p.tasks.every((_, j) => progress.get(phaseTaskId(p.n, j))?.done === true);
  return [`phase-${pickCurrentPhase(c.phases, todayIso, isComplete).n}`];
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
    { key: "papers", title: "Research papers", sub: PAPERS_SUB, done: doneIn(papers), rows: papers },
    { key: "books", title: "Books", sub: BOOKS_SUB, done: doneIn(books), rows: books },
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

/** In display order (rank). Ids and section keys keep the array position. */
export function certsView(c: TrackerContent, progress: ProgressMap): CardModel[] {
  return certsInDisplayOrder(c).map(({ cert, index }) => {
    const rows = cert.tasks.map((title, j) => row(progress, certTaskId(index, j), { title }));
    return {
      key: `cert-${index}`,
      title: cert.name,
      sub: certSub(cert),
      desc: cert.desc,
      chip: certChipOf(cert, rows),
      done: doneIn(rows),
      rows,
    };
  });
}

export function projectsView(c: TrackerContent, progress: ProgressMap): CardModel[] {
  return c.projects.map((p, i) => {
    const rows = p.tasks.map((title, j) => row(progress, projectTaskId(i, j), { title }));
    const done = doneIn(rows);
    return { key: `proj-${i}`, title: p.name, sub: p.subtitle, desc: p.desc, chip: projectChip(done, rows.length), done, rows };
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
 * "2–4 h · Intermediate", "67 lessons · 9 h", or "" when the provider gives neither. A course whose
 * length isn't confirmed shows its note instead ("Length: see the path page", M14).
 */
export const courseMeta = (course: Course) => [course.length || course.lengthNote, course.level].filter(Boolean).join(" · ");

/** Tag filter values on Courses & badges. */
export const BADGE_TAG = "badge";
export const TOP_PICK_TAG = "top-pick";
/** The badges to earn before applying (M21, design spec 21.5): `?tag=before-applying`. */
export const BEFORE_APPLYING_TAG = "before-applying";
export const phaseTag = (n: number) => `phase-${n}`;

/** A course on Anthropic's Partner Academy (M14): an attribute, so an outlined tag. */
export const PARTNER_CHIP: ChipState = { label: "Partner Academy", variant: "tag" };

/** The row label of a Claude FDE path course (M14): an attribute, so an outlined tag. */
export const pathChip = (path: Pick<ClaudePath, "name">): ChipState => ({ label: path.name, variant: "tag" });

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
 * One course's row: chips Badge, Before applying (M21), Partner Academy, the path label, then the phase; all of them
 * searchable, with the provider and the full phase name. A path course whose step has a note (cr29)
 * shows it as the why line, and carries its step number, shown only while the path filter is on.
 */
function courseRow(
  course: Course,
  i: number,
  phaseNames: CoursePhaseNames,
  progress: ProgressMap,
  path: ClaudePath | null,
  steps: ReturnType<typeof pathSteps>,
): RowModel {
  const id = courseId(i);
  const inPath = path ? steps.get(id) : undefined;
  const chips: ChipState[] = [
    ...(course.badge ? [BADGE_CHIP] : []),
    ...(course.beforeApplying ? [BEFORE_APPLYING_CHIP] : []),
    ...(course.access === "partner" ? [PARTNER_CHIP] : []),
    ...(path && inPath ? [pathChip(path)] : []),
    { label: phaseLabel(phaseNames.short, course.phase), variant: "neutral" },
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
    searchExtra: [course.provider, ...chips.map((c) => c.label), phaseLabel(phaseNames.full, course.phase), ...(path && inPath ? [path.fullName] : [])].join(" "),
    notePlaceholder: NOTE_PLACEHOLDERS.course,
    chips,
    tags: [
      ...(course.badge ? [BADGE_TAG] : []),
      ...(course.topPick ? [TOP_PICK_TAG] : []),
      ...(course.beforeApplying ? [BEFORE_APPLYING_TAG] : []),
      ...(path && inPath ? [path.tag] : []),
      phaseTag(course.phase),
    ],
  });
}

/**
 * One card per provider, in COURSE_GROUPS order; rows keep their list position for the id. The
 * chips, the provider and the full phase name are searchable too. With `path` (M14), its courses
 * carry its label, tag and step number.
 */
export function coursesView(
  courses: readonly Course[],
  groups: readonly CourseGroup[],
  phaseNames: CoursePhaseNames,
  progress: ProgressMap,
  path: ClaudePath | null = null,
): CardModel[] {
  const steps: ReturnType<typeof pathSteps> = path ? pathSteps(path) : new Map();
  return groups.map((g) => {
    const rows = courses.flatMap((course, i) => (course.provider === g.provider ? [courseRow(course, i, phaseNames, progress, path, steps)] : []));
    return { key: g.key, title: g.title, sub: g.sub, done: doneIn(rows), rows };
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
 * The tag filter's choices: everything, badges, top picks, the badges to earn before applying (M21),
 * the path (when given), then each phase that has a course.
 */
export function courseTagOptions(courses: readonly Course[], shortPhaseNames: PhaseNames, path: Pick<ClaudePath, "name" | "tag"> | null = null): TagOption[] {
  const used = [...new Set(courses.map((c) => c.phase))].sort((a, b) => a - b);
  return [
    { value: "", label: "All courses" },
    { value: BADGE_TAG, label: "With a badge" },
    { value: TOP_PICK_TAG, label: "Top picks" },
    { value: BEFORE_APPLYING_TAG, label: "Before applying" },
    ...(path ? [{ value: path.tag, label: `${path.name}, in order` }] : []),
    ...used.map((n) => ({ value: phaseTag(n), label: phaseLabel(shortPhaseNames, n) })),
  ];
}

export interface CourseFacts {
  total: number;
  done: number;
  /** Courses that award a badge. */
  badges: number;
  /** Done courses that award a badge. */
  badgesEarned: number;
  /** Courses marked Before applying (M21), and how many of them are done. */
  beforeApplying: number;
  beforeApplyingDone: number;
}

export function courseFacts(courses: readonly Course[], progress: ProgressMap): CourseFacts {
  const isDoneAt = (i: number) => progress.get(courseId(i))?.done === true;
  return {
    total: courses.length,
    done: courses.filter((_, i) => isDoneAt(i)).length,
    badges: courses.filter((c) => c.badge).length,
    badgesEarned: courses.filter((c, i) => c.badge && isDoneAt(i)).length,
    beforeApplying: courses.filter((c) => c.beforeApplying).length,
    beforeApplyingDone: courses.filter((c, i) => c.beforeApplying && isDoneAt(i)).length,
  };
}

/**
 * Hours in the lengths the providers state ("2–4 h", "67 lessons · 9 h", "4 lessons · 45 min"):
 * the low and high totals, and how many courses state one. Courses with no length are left out.
 */
export function knownHours(courses: readonly Course[]): { low: number; high: number; courses: number } {
  let low = 0;
  let high = 0;
  let counted = 0;
  for (const c of courses) {
    const hours = c.length.match(/(\d+(?:\.\d+)?)(?:–(\d+(?:\.\d+)?))? h\b/);
    const minutes = c.length.match(/(\d+) min\b/);
    if (hours) {
      low += Number(hours[1]);
      high += Number(hours[2] ?? hours[1]);
    } else if (minutes) {
      low += Number(minutes[1]) / 60;
      high += Number(minutes[1]) / 60;
    } else continue;
    counted += 1;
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

const entry = (r: RowModel, section: string, group?: string, parent?: string, lab = false, extraFor?: string): FilterEntry => ({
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
  ...(extraFor ? { extraFor } : {}),
  ...(r.tags ? { tags: r.tags } : {}),
});

/**
 * Search entries for every row (its learning resources and its labs too) on the given cards, and
 * the rows of a phase's "Certifications & badges" group (M21): those keep the card shown and open
 * the group, never a task (no `parent`).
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
    ...(card.extras ? extrasRows(card.extras).map((r) => entry(r, card.key, card.kind, undefined, false, card.extras!.member)) : []),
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
