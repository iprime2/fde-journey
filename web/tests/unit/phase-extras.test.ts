// M21 (design spec 21): certifications and badges in the roadmap phases. Each phase card ends with
// a "Certifications & badges" group holding the certifications whose exam is in that phase (their
// steps, same ids as on /certs), a "Prepare here for …" line per certification prepared there, and
// the phase's badge courses (same ids as on /courses). None of it counts toward the phase.
import { describe, expect, it } from "vitest";
import { COURSES } from "@/content/courses";
import { LABS } from "@/content/labs";
import { trackerContent as c } from "@/content/tracker-data";
import { targetDateOf } from "@/lib/insights";
import { type FilterState, computeVisibility } from "@/lib/filter";
import { EMPTY_RECORD, type ProgressMap } from "@/lib/progress";
import {
  BADGES_LINE,
  BEFORE_APPLYING_CHIP,
  type CardModel,
  OPTIONAL_CHIP,
  extrasRows,
  filterEntries,
  phaseExtrasIndex,
  roadmapView,
  rowSearchText,
} from "@/lib/views";

const TODAY = "2026-12-16";
const ON = { courses: COURSES, certs: true };
const done = (...ids: string[]): ProgressMap => new Map(ids.map((id) => [id, { ...EMPTY_RECORD, done: true, doneAt: "2026-12-10T10:00:00.000Z" }]));
const cardsWith = (progress: ProgressMap = new Map(), input: { courses: typeof COURSES; certs: boolean } | null = ON) =>
  roadmapView(c, progress, TODAY, LABS, undefined, undefined, input);
const cards = cardsWith();
const phase = (n: number, list: CardModel[] = cards) => list.find((card) => card.key === `phase-${n}`)!;
const code = (name: string) => /\(([A-Z0-9-]+)\)$/.exec(name)?.[1] ?? name;

describe("certification exam and prep phases (content)", () => {
  const phases = new Set(c.phases.map((p) => p.n));

  it("name existing phases; every prep phase comes before the exam phase and is never it", () => {
    for (const cert of c.certs) {
      if (cert.phase !== undefined) expect(phases.has(cert.phase), cert.name).toBe(true);
      for (const p of cert.prep ?? []) {
        expect(phases.has(p), cert.name).toBe(true);
        expect(cert.phase, cert.name).toBeDefined();
        expect(p, cert.name).toBeLessThan(cert.phase!);
      }
    }
  });

  it("are exactly those of design spec 21.2", () => {
    const placed = Object.fromEntries(c.certs.filter((x) => x.phase !== undefined).map((x) => [code(x.name), { phase: x.phase, prep: x.prep ?? [] }]));
    expect(placed).toEqual({
      "AIF-C01": { phase: 6, prep: [] },
      "SAA-C03": { phase: 9, prep: [6] },
      "AIP-C01": { phase: 9, prep: [6, 7] },
    });
    expect(c.certs.filter((x) => x.phase === undefined).map((x) => code(x.name))).toEqual([
      "CCAR-F",
      "AI-103",
      "NCA-GENL",
      "Google Cloud Generative AI Leader",
    ]);
    expect(c.certs.every((x) => x.phase !== undefined || x.prep === undefined)).toBe(true);
  });

  it("AIF-C01's deadline is the last day of its exam phase, Phase 6 (owner's choice 2026-12-16)", () => {
    const aif = c.certs.find((x) => code(x.name) === "AIF-C01")!;
    expect(aif.date).toBe("By 26 January 2027 (end of the AWS phase)");
    expect(targetDateOf(aif.date)).toBe(c.phases.find((p) => p.n === aif.phase)!.end);
  });
});

describe("the group in each phase card (roadmapView)", () => {
  it("never changes a card's done count, rows or chip", () => {
    const progress = done("c1-1", "c1-2", "cr25", "c7-1", "l6-1");
    const plain = cardsWith(progress, null);
    const withGroups = cardsWith(progress);
    expect(withGroups.map((x) => [x.key, x.done, x.rows.length, x.chip])).toEqual(plain.map((x) => [x.key, x.done, x.rows.length, x.chip]));
    expect(phase(6, withGroups).done).toBe(1);
    expect(plain.some((x) => x.extras)).toBe(false);
  });

  it("holds exactly what design spec 21.3 lists, in that order", () => {
    const holds = (n: number) => {
      const x = phase(n).extras;
      if (!x) return null;
      return {
        certs: x.certs.map((b) => [code(b.name), b.rows.map((r) => r.id)]),
        prep: x.prep.map((l) => code(l.name)),
        badges: x.badges.map((r) => `${r.id} ${r.chips?.[0].label}`),
        summary: x.summary !== undefined,
      };
    };
    const ba = (id: string) => `${id} Before applying`;
    const opt = (id: string) => `${id} Optional`;
    expect(holds(1)).toEqual({ certs: [], prep: [], badges: [ba("cr28"), ...["cr12", "cr13", "cr14", "cr15", "cr16"].map(opt)], summary: false });
    expect(holds(2)).toEqual({ certs: [], prep: [], badges: [opt("cr7")], summary: false });
    expect(holds(3)).toBeNull();
    expect(holds(4)).toEqual({ certs: [], prep: [], badges: [ba("cr17"), ba("cr18"), ba("cr20"), opt("cr6"), opt("cr9"), opt("cr19")], summary: false });
    expect(holds(5)).toEqual({ certs: [], prep: [], badges: ["cr10", "cr11", "cr23"].map(opt), summary: false });
    expect(holds(6)).toEqual({ certs: [["AIF-C01", ["c1-1", "c1-2", "c1-3"]]], prep: ["SAA-C03", "AIP-C01"], badges: [ba("cr25")], summary: false });
    expect(holds(7)).toEqual({ certs: [], prep: ["AIP-C01"], badges: [ba("cr5"), ba("cr26"), opt("cr8")], summary: false });
    expect(holds(8)).toEqual({ certs: [], prep: [], badges: [ba("cr4"), ba("cr27")], summary: true });
    expect(holds(9)).toEqual({
      certs: [
        ["SAA-C03", ["c7-1", "c7-2", "c7-3", "c7-4"]],
        ["AIP-C01", ["c3-1", "c3-2", "c3-3", "c3-4", "c3-5"]],
      ],
      prep: [],
      badges: [],
      summary: false,
    });
  });

  it("gives a certification block the Certifications card's head, and badges their chip and meta", () => {
    const x = phase(6).extras!;
    expect(x.member).toBe("phase-6");
    expect(x.phaseName).toBe("Phase 6");
    expect(x.certs[0]).toMatchObject({
      name: "AWS Certified AI Practitioner (AIF-C01)",
      sub: "By 26 January 2027 (end of the AWS phase) · Target exam",
      chip: { label: "First" },
    });
    expect(x.certs[0].rows[0]).toMatchObject({ id: "c1-1", title: "Review official exam guide and domains" });
    expect(x.certs[0].rows[0].meta).toBeUndefined(); // the meta line holds just the id
    expect(x.prep[0]).toEqual({
      key: "cert-6",
      name: "AWS Solutions Architect – Associate (SAA-C03)",
      href: "/certs#item-c7-1",
      date: "By 15 March 2027 (Phase 9), then wave 1 of applications",
    });
    const cr25 = x.badges[0];
    expect(cr25).toMatchObject({ id: "cr25", title: "Claude with Amazon Bedrock", meta: "Anthropic · 65 lessons · 8 h", chips: [BEFORE_APPLYING_CHIP] });
    expect(cr25.url).toMatch(/^https:/);
    expect(cr25.why).toBeUndefined(); // no top-pick line in the group
    expect(x.anyBeforeApplying).toBe(true);
    expect(phase(5).extras!.anyBeforeApplying).toBe(false);
    expect(phase(5).extras!.badges[0].chips).toEqual([OPTIONAL_CHIP]);
    expect(BADGES_LINE).toBe("Before applying: earn these before you apply for jobs. The rest are optional.");
  });

  it("follows ticks: a certification's chip turns Passed with its last step; Phase 8 counts all nine", () => {
    expect(phase(8).extras!.summary).toEqual({ done: 0, total: 9 });
    const later = cardsWith(done("c1-1", "c1-2", "c1-3", "cr25", "cr28", "cr4"));
    expect(phase(6, later).extras!.certs[0].chip.label).toBe("Passed");
    expect(phase(8, later).extras!.summary).toEqual({ done: 3, total: 9 });
  });

  it("with Certifications off, shows no certification block or prep line anywhere, and Phase 9 has no group", () => {
    const off = cardsWith(new Map(), { courses: COURSES, certs: false });
    for (const card of off) {
      expect(card.extras?.certs ?? [], card.key).toEqual([]);
      expect(card.extras?.prep ?? [], card.key).toEqual([]);
    }
    expect(phase(9, off).extras).toBeUndefined();
    expect(phase(6, off).extras!.badges.map((r) => r.id)).toEqual(["cr25"]);
  });

  it("never shows an id twice on the Roadmap (tasks, resources, labs, group rows)", () => {
    const ids = cards.flatMap((card) => [
      ...card.rows.flatMap((r) => [r.id, ...(r.resources?.rows.map((x) => x.id) ?? []), ...(r.labs?.map((x) => x.id) ?? [])]),
      ...(card.extras ? extrasRows(card.extras).map((r) => r.id) : []),
    ]);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("makes a step findable by its certification's name and date, and a badge by \"Badge\" and its provider", () => {
    const step = phase(9).extras!.certs[0].rows[3];
    expect(step.id).toBe("c7-4");
    expect(rowSearchText(step)).toContain("saa-c03");
    expect(rowSearchText(step)).toContain("by 15 march 2027");
    const badge = phase(4).extras!.badges[0];
    expect(rowSearchText(badge)).toContain("badge");
    expect(rowSearchText(badge)).toContain("anthropic");
    expect(rowSearchText(badge)).toContain("before applying");
  });
});

describe("filtering the group (filterEntries, computeVisibility)", () => {
  const entries = (progress: ProgressMap = new Map()) => filterEntries(cardsWith(progress));
  const vis = (s: Partial<FilterState>, progress?: ProgressMap) => computeVisibility(entries(progress), { q: "", status: "all", ...s });

  it("files group rows under the card with their group, never under a task", () => {
    const e = entries().find((x) => x.id === "c1-2")!;
    expect(e).toMatchObject({ section: "phase-6", extraFor: "phase-6" });
    expect(e.parent).toBeUndefined();
    expect(entries().filter((x) => x.extraFor).every((x) => !x.parent && !x.tags)).toBe(true);
  });

  it("a group-row match opens only its group and keeps its card", () => {
    const v = vis({ q: "AIF-C01" });
    expect([...v.openExtras]).toEqual(["phase-6"]);
    // l9-4's description names AIF-C01 too: Phase 9 shows by that task, and its group stays closed.
    expect([...v.sections]).toEqual(["phase-6", "phase-9"]);
    expect([...v.items].sort()).toEqual(["c1-1", "c1-2", "c1-3", "l9-4"]);
    expect(v.openParents.size + v.openLabParents.size).toBe(0);
  });

  it("a task's match never opens a group, and a group match keeps no task shown", () => {
    const v = vis({ q: "Amazon Bedrock and foundation models" });
    expect(v.items.has("l6-1")).toBe(true);
    expect(v.openExtras.size).toBe(0);
    const w = vis({ q: "Claude with Amazon Bedrock" });
    expect(w.openExtras.has("phase-6")).toBe(true);
    expect([...w.items].filter((id) => id.startsWith("l"))).toEqual([]);
  });

  it("\"Not done\" alone opens no group; with a search it does; \"Done\" alone opens a group with a done row", () => {
    expect(vis({ status: "open" }).openExtras.size).toBe(0);
    expect(vis({ status: "open", q: "evals" }).openExtras.has("phase-7")).toBe(true);
    const d = vis({ status: "done" }, done("cr25"));
    expect([...d.openExtras]).toEqual(["phase-6"]);
    expect(vis({ status: "starred" }).openExtras.size).toBe(0);
  });

  it("\"Labs only\" leaves no group row", () => {
    const v = vis({ tag: "lab" });
    const groupIds = new Set(entries().filter((x) => x.extraFor).map((x) => x.id));
    expect([...v.items].filter((id) => groupIds.has(id))).toEqual([]);
    expect(v.openExtras.size).toBe(0);
    expect(v.sections.has("phase-9")).toBe(false);
  });
});

describe("deep links to a group row (phaseExtrasIndex, what ScrollToHash reads)", () => {
  const index = phaseExtrasIndex(cards);
  const of = (id: string) => index[id] ?? null;

  it("maps a step to its exam phase and a badge to its phase", () => {
    expect(of("c1-2")).toBe("phase-6");
    expect(of("c7-1")).toBe("phase-9");
    expect(of("c3-5")).toBe("phase-9");
    expect(of("cr25")).toBe("phase-6");
    expect(of("cr17")).toBe("phase-4");
  });

  it("has nothing for a course with no badge, a certification with no exam phase, or any other id", () => {
    expect(of("cr1")).toBeNull();
    expect(of("c5-1")).toBeNull(); // NCA-GENL
    expect(of("c2-1")).toBeNull();
    expect(of("c1-9")).toBeNull();
    expect(of("cr99")).toBeNull();
    expect(of("l6-1")).toBeNull();
    expect(of("item-c1-2")).toBeNull();
  });

  it("lists every row the Roadmap shows in a group, each under the card that holds it", () => {
    // 22 badges, AIF-C01's 3 steps, SAA-C03's 4 and AIP-C01's 5.
    expect(Object.keys(index)).toHaveLength(22 + 3 + 4 + 5);
    for (const card of cards) for (const r of card.extras ? extrasRows(card.extras) : []) expect(index[r.id], r.id).toBe(card.key);
    // A certification step's group is its exam phase; a badge's is its course's phase.
    for (const [id, member] of Object.entries(index)) {
      const cert = /^c(\d+)-\d+$/.exec(id);
      const phase = cert ? c.certs[Number(cert[1]) - 1].phase : COURSES[Number(id.slice(2)) - 1].phase;
      expect(member, id).toBe(`phase-${phase}`);
    }
  });

  it("has no certification steps while the Certifications section is off", () => {
    const off = phaseExtrasIndex(cardsWith(new Map(), { courses: COURSES, certs: false }));
    expect(Object.keys(off).filter((id) => id.startsWith("c") && !id.startsWith("cr"))).toEqual([]);
    expect(off.cr25).toBe("phase-6");
  });
});
