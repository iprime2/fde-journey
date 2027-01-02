// M17 (design spec 19): every row shows its id, and search matches it. The ids themselves are
// unchanged (ids.test.ts guards them); here: the id is in each row's search text, an id search
// finds its row, and the copy text matches the spec.
import { describe, expect, it } from "vitest";
import { LABS } from "@/content/labs";
import { COURSES, COURSE_GROUPS, COURSE_PHASE_NAMES, COURSE_PHASE_SHORT_NAMES } from "@/content/courses";
import { STAGES } from "@/content/stages";
import { trackerContent as c } from "@/content/tracker-data";
import { COPY_ID_TEXT, COPY_ID_MS } from "@/components/row/CopyId";
import type { PublishedContent } from "@/lib/content-items";
import { EMPTY_FILTER, computeVisibility } from "@/lib/filter";
import { JOURNAL_ID, listItems } from "@/lib/ids";
import type { ProgressMap } from "@/lib/progress";
import {
  type CardModel,
  type RowModel,
  careerView,
  certsView,
  coursesView,
  filterEntries,
  projectsView,
  readingView,
  roadmapView,
  rowSearchText,
  scalerView,
} from "@/lib/views";
import { startedOf } from "./support/started";

const TODAY = "2026-11-25";
const empty: ProgressMap = new Map();
const at = (day: string) => `${day}T08:00:00.000Z`;

/** Made-up published admin items: one paper, one book, one resource under l1-1. */
const ADDED: PublishedContent = {
  papers: [{ id: "xp1", publishedAt: at("2026-11-20"), week: "2099-01-05", core: false, title: "A made-up admin paper", url: "https://example.com/xp1", by: "", why: "" }],
  books: [{ id: "xb1", publishedAt: at("2026-11-20"), core: false, title: "A made-up admin book", url: "https://example.com/xb1", by: "", why: "" }],
  resources: {
    "l1-1": [{ id: "xr1-1-1", taskId: "l1-1", publishedAt: at("2026-11-20"), title: "A made-up admin resource", url: "https://example.com/xr", by: "", type: "article", length: "", level: "beginner", why: "" }],
  },
  ids: ["xp1", "xb1", "xr1-1-1"],
};

const roadmap = roadmapView(c, empty, TODAY, LABS, ADDED);
/** The Roadmap with its certification and badge stages (M23): l7-5's resources live under AIP-C01 step 1. */
const roadmapWithStages = roadmapView(c, empty, TODAY, LABS, ADDED, undefined, { stages: STAGES, courses: COURSES, certs: true });
const reading = readingView(c, empty, TODAY, ADDED);
const courses = coursesView(COURSES, COURSE_GROUPS, { full: COURSE_PHASE_NAMES, short: COURSE_PHASE_SHORT_NAMES }, empty);
const pages: Record<string, CardModel[]> = {
  roadmap,
  roadmapWithStages,
  reading,
  scaler: scalerView(c, empty),
  certs: certsView(c, empty, startedOf(empty)),
  projects: projectsView(c, empty),
  career: [careerView(c, empty).milestones],
  courses,
};

/** Every row on the section pages, learning resources and labs (M18, M19) included. */
const allRows: RowModel[] = Object.values(pages).flatMap((cards) =>
  cards.flatMap((card) => card.rows.flatMap((r) => [r, ...(r.resources?.rows ?? []), ...(r.labs ?? [])])),
);
const rowOf = (id: string) => {
  const r = allRows.find((x) => x.id === id);
  if (!r) throw new Error(`no row ${id}`);
  return r;
};
const matches = (cards: CardModel[], q: string) => computeVisibility(filterEntries(cards), { ...EMPTY_FILTER, q });

describe("search text holds the row's id", () => {
  it("for a roadmap task, a learning resource, a course, a paper and a book", () => {
    expect(rowSearchText(rowOf("l2-6"))).toContain("l2-6");
    expect(rowSearchText(rowOf("r1-1-3"))).toContain("r1-1-3");
    expect(rowSearchText(rowOf("cr12"))).toContain("cr12");
    expect(rowSearchText(rowOf("pp1"))).toContain("pp1");
    expect(rowSearchText(rowOf("bk1"))).toContain("bk1");
  });

  it("for a Scaler class, a certification step, a project step and a career milestone", () => {
    expect(rowSearchText(rowOf("s1-1"))).toContain("s1-1");
    expect(rowSearchText(rowOf("c1-1"))).toContain("c1-1");
    expect(rowSearchText(rowOf("p1-1"))).toContain("p1-1");
    expect(rowSearchText(rowOf("k1"))).toContain("k1");
  });

  it("for admin-added resources, papers and books", () => {
    expect(rowSearchText(rowOf("xr1-1-1"))).toContain("xr1-1-1");
    expect(rowSearchText(rowOf("xp1"))).toContain("xp1");
    expect(rowSearchText(rowOf("xb1"))).toContain("xb1");
  });

  it("for every row on every section page, and the rows are exactly the items but the retired ones (M23)", () => {
    for (const r of allRows) expect(rowSearchText(r), r.id).toContain(r.id);
    const ids = allRows.map((r) => r.id).filter((id) => !ADDED.ids.includes(id));
    // A retired task's labs hide with it (M24: lb3-9-1, lb3-9-2).
    const labOfRetired = (id: string) => /^lb\d+-\d+-\d+$/.test(id) && c.retired.includes(`l${id.slice(2).split("-").slice(0, 2).join("-")}`);
    const shown = listItems(c, COURSES, LABS)
      .map((i) => i.id)
      .filter((id) => id !== JOURNAL_ID && !c.retired.includes(id) && !labOfRetired(id));
    expect(new Set(ids)).toEqual(new Set(shown));
    for (const id of c.retired) expect(ids).not.toContain(id);
  });

  it("is still lower case, with the title after the id", () => {
    const text = rowSearchText(rowOf("l2-6"));
    expect(text).toBe(text.toLowerCase());
    expect(text.startsWith("l2-6 ")).toBe(true);
    expect(text).toContain(rowOf("l2-6").title.toLowerCase());
  });
});

describe("searching an id", () => {
  it('"l2-6" on the Roadmap finds that task and nothing else', () => {
    const v = matches(roadmap, "l2-6");
    expect([...v.items]).toEqual(["l2-6"]);
    expect([...v.sections]).toEqual(["phase-2"]);
  });

  it("ignores case and surrounding spaces, as any search does", () => {
    expect([...matches(roadmap, "  L2-6 ").items]).toEqual(["l2-6"]);
  });

  it('a resource id ("r1-1-3") shows that resource with its task, and opens its list', () => {
    const v = matches(roadmap, "r1-1-3");
    expect(new Set(v.items)).toEqual(new Set(["l1-1", "r1-1-3"]));
    expect([...v.openParents]).toEqual(["l1-1"]);
  });

  it('a lab\'s id ("lb2-5-2") shows it with its task and opens its Labs group, not the task\'s list (M19, M20)', () => {
    expect(rowSearchText(rowOf("lb2-5-2"))).toContain("lb2-5-2");
    const v = matches(roadmap, "lb2-5-2");
    expect(new Set(v.items)).toEqual(new Set(["l2-5", "lb2-5-2"]));
    expect(v.openParents.size).toBe(0);
    expect([...v.openLabParents]).toEqual(["l2-5"]);
    // A substring, as any search: "lb2-5" finds all three of the task's labs.
    expect(new Set(matches(roadmap, "lb2-5").items)).toEqual(new Set(["l2-5", "lb2-5-1", "lb2-5-2", "lb2-5-3"]));
  });

  it("an admin-added resource's id finds it under its task", () => {
    const v = matches(roadmap, "xr1-1-1");
    expect(new Set(v.items)).toEqual(new Set(["l1-1", "xr1-1-1"]));
  });

  it('"l4-1" also finds l4-10 to l4-13: search is a substring match (19.4, accepted)', () => {
    const tasks = [...matches(roadmap, "l4-1").items].filter((id) => id.startsWith("l"));
    expect(tasks).toEqual(["l4-1", "l4-10", "l4-11", "l4-12", "l4-13"]);
  });

  it("finds a course, a paper and a book on their pages", () => {
    expect(matches(courses, "cr12").items.has("cr12")).toBe(true);
    expect(matches(reading, "pp1").items.has("pp1")).toBe(true);
    expect(matches(reading, "bk1").items.has("bk1")).toBe(true);
    expect(matches(reading, "xp1").items.has("xp1")).toBe(true);
  });
});

describe("the copy button's text (design spec 19.5)", () => {
  it("names the id, says Copied or Couldn't copy, and announces with the id", () => {
    expect(COPY_ID_TEXT.name("l2-6")).toBe("Copy item id l2-6");
    expect(COPY_ID_TEXT.copied).toBe("Copied");
    expect(COPY_ID_TEXT.failed).toBe("Couldn't copy");
    expect(COPY_ID_TEXT.announceCopied("l2-6")).toBe("Copied l2-6");
    expect(COPY_ID_TEXT.announceFailed("l2-6")).toBe("Couldn't copy l2-6");
    expect(COPY_ID_MS).toBe(2000);
  });
});
