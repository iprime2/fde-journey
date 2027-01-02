// M34 (design spec 29.10): the cards of Certifications, Courses & badges, Projects and Reading open
// and close like the Roadmap's phases, and Scaler's modules join them. Which card is open on a first
// visit, how each page stores its cards, and which card a deep link opens.
import { describe, expect, it } from "vitest";
import { COURSES, COURSE_GROUPS, COURSE_PHASE_NAMES, COURSE_PHASE_SHORT_NAMES } from "@/content/courses";
import { trackerContent as c } from "@/content/tracker-data";
import { computeVisibility } from "@/lib/filter";
import { CARD_PAGES, MODULE_CODEC, OPEN_MODULES_KEY, OPEN_PATH_KEY, OPEN_PHASES_AUTO_KEY, OPEN_PHASES_KEY, parseStoredList } from "@/lib/open-state";
import { EMPTY_RECORD, type ProgressMap } from "@/lib/progress";
import {
  type CardModel,
  cardRowIndex,
  certFinished,
  certsView,
  coursesView,
  defaultOpenCard,
  defaultOpenModule,
  defaultOpenReading,
  filterEntries,
  projectsView,
  readingView,
  scalerView,
} from "@/lib/views";
import { startedOf } from "./support/started";

const TODAY = "2026-12-29";
const AT = "2026-12-10T10:00:00.000Z";
const done = (...ids: string[]): ProgressMap => new Map(ids.map((id) => [id, { ...EMPTY_RECORD, done: true, doneAt: AT }]));
const started = (...ids: string[]): ProgressMap => new Map(ids.map((id) => [id, { ...EMPTY_RECORD, startedAt: AT }]));
const both = (...maps: ProgressMap[]): ProgressMap => new Map(maps.flatMap((m) => [...m]));
const certs = (p: ProgressMap = new Map()) => certsView(c, p, startedOf(p));
const projects = (p: ProgressMap = new Map()) => projectsView(c, p);
const courses = (p: ProgressMap = new Map()) => coursesView(COURSES, COURSE_GROUPS, { full: COURSE_PHASE_NAMES, short: COURSE_PHASE_SHORT_NAMES }, p);
const reading = (p: ProgressMap = new Map()) => readingView(c, p, TODAY);
const ids = (cards: readonly CardModel[]) => cards.flatMap((card) => card.rows.map((r) => r.id));
const rowsOf = (cards: readonly CardModel[], i: number) => cards[i].rows.map((r) => r.id);

describe("the card open on a first visit", () => {
  const CASES = [
    ["Certifications", certs, (p: ProgressMap) => defaultOpenCard(certs(p), certFinished)],
    ["Projects", projects, (p: ProgressMap) => defaultOpenCard(projects(p))],
    ["Courses & badges", courses, (p: ProgressMap) => defaultOpenCard(courses(p))],
  ] as const;

  for (const [name, view, open] of CASES) {
    describe(name, () => {
      const cards = view();

      it("untouched: the first card", () => {
        expect(open(new Map())).toEqual([cards[0].key]);
      });

      it("partly done: the first card with a tick, before an untouched one", () => {
        expect(open(done(rowsOf(cards, 2)[0], rowsOf(cards, 1)[0]))).toEqual([cards[1].key]);
      });

      it("in progress wins over partly done", () => {
        expect(open(both(done(rowsOf(cards, 0)[0]), started(rowsOf(cards, 2)[1])))).toEqual([cards[2].key]);
      });

      it("a finished card is passed over", () => {
        expect(open(done(...rowsOf(cards, 0)))).toEqual([cards[1].key]);
      });

      it("everything finished: all closed", () => {
        expect(open(done(...ids(cards)))).toEqual([]);
      });
    });
  }

  it("a passed certification is finished with steps unticked, even one marked In progress", () => {
    const [first] = certs();
    const exam = first.rows[first.rows.length - 1].id;
    expect(defaultOpenCard(certs(done(exam)), certFinished)).toEqual([certs()[1].key]);
    expect(defaultOpenCard(certs(both(done(exam), started(first.rows[0].id))), certFinished)).toEqual([certs()[1].key]);
    expect(defaultOpenCard(certs(done(...certs().map((x) => x.rows[x.rows.length - 1].id))), certFinished)).toEqual([]);
  });

  it("Reading: Research papers until they are finished, then Books, then none", () => {
    const [papers, books] = reading();
    expect(defaultOpenReading(reading())).toEqual(["papers"]);
    expect(defaultOpenReading(reading(started(books.rows[0].id)))).toEqual(["papers"]);
    expect(defaultOpenReading(reading(done(...papers.rows.map((r) => r.id))))).toEqual(["books"]);
    expect(defaultOpenReading(reading(done(...ids([papers, books]))))).toEqual([]);
  });

  it("Scaler: the current module, or none once every class is done", () => {
    const cards = scalerView(c, new Map());
    expect(defaultOpenModule(cards)).toEqual(["mod-1"]);
    expect(defaultOpenModule(scalerView(c, done(...rowsOf(cards, 0))))).toEqual(["mod-2"]);
    expect(defaultOpenModule(scalerView(c, done(...ids(cards))))).toEqual([]);
  });
});

describe("how each page stores its cards (CARD_PAGES)", () => {
  it("has a key and a noun of its own; the older keys keep their names", () => {
    const pages = Object.values(CARD_PAGES);
    expect(CARD_PAGES.roadmap.storageKey).toBe(OPEN_PHASES_KEY);
    expect(CARD_PAGES.scaler.storageKey).toBe(OPEN_MODULES_KEY);
    expect(pages.map((p) => p.storageKey)).toEqual(["fde-open-phases", "fde-open-modules", "fde-open-certs", "fde-open-courses", "fde-open-projects", "fde-open-reading"]);
    expect(pages.map((p) => p.noun)).toEqual(["phases", "modules", "certifications", "course groups", "projects", "reading lists"]);
    expect(OPEN_PATH_KEY).toBe("fde-open-path");
  });

  it("only the Roadmap opens a card by itself, and only Scaler opens cards under Not done", () => {
    expect(Object.entries(CARD_PAGES).flatMap(([k, p]) => (p.autoKey ? [[k, p.autoKey]] : []))).toEqual([["roadmap", OPEN_PHASES_AUTO_KEY]]);
    expect(Object.entries(CARD_PAGES).flatMap(([k, p]) => (p.notDoneOpens ? [k] : []))).toEqual(["scaler"]);
  });

  it("Scaler's stored value stays an array of module numbers", () => {
    expect(MODULE_CODEC.decode(parseStoredList("[1,3]")!)).toEqual(["mod-1", "mod-3"]);
    expect(MODULE_CODEC.encode(["mod-1", "mod-14"])).toEqual([1, 14]);
    expect(MODULE_CODEC.decode(["x", "-1", "2"])).toEqual(["mod-2"]);
    expect(MODULE_CODEC.encode(["phase-1", "mod-2"])).toEqual([2]);
  });
});

describe("the card a row sits in (cardRowIndex)", () => {
  it("covers every row of every page", () => {
    for (const cards of [certs(), projects(), courses(), reading(), scalerView(c, new Map())]) {
      const index = cardRowIndex(cards);
      expect(Object.keys(index)).toHaveLength(ids(cards).length);
      for (const card of cards) for (const r of card.rows) expect(index[r.id], r.id).toBe(card.key);
    }
  });

  it("covers published admin papers and books", () => {
    const row = { title: "A made-up item", url: "https://example.com/x", by: "Example", why: "", core: false, publishedAt: AT };
    const added = { papers: [{ ...row, id: "xp1", week: "2026-12-28" }], books: [{ ...row, id: "xb1" }], resources: {} } as unknown as Parameters<typeof readingView>[3];
    const index = cardRowIndex(readingView(c, new Map(), TODAY, added));
    expect(index).toMatchObject({ xp1: "papers", xb1: "books", pp1: "papers", bk1: "books" });
  });
});

describe("filters on the new pages", () => {
  const opened = (cards: readonly CardModel[], s: { q?: string; status?: "all" | "open"; tag?: string }) =>
    [...computeVisibility(filterEntries(cards), { q: "", status: "all", ...s }).openSections];

  it("a search or tag opens the cards with a match; Not done alone opens none", () => {
    expect(opened(certs(), { q: "c1-4" })).toHaveLength(1);
    expect(opened(courses(), { tag: "top-pick" }).length).toBeGreaterThan(0);
    for (const cards of [certs(), projects(), courses(), reading()]) expect(opened(cards, { status: "open" })).toEqual([]);
  });
});
