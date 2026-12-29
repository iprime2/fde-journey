// Home's Today card (M35, design spec 30): which class is today's in India and New York, across
// midnight and the week's edge; "on now" and "ended" to the minute; which groups and foot line show;
// a failed read is never shown as nothing; and an item appears once on Home. Made-up data.
import { describe, expect, it } from "vitest";
import { classStateText } from "@/lib/dates";
import type { StarredCard } from "@/lib/marks";
import type { RevisionDue } from "@/lib/my-log";
import type { PlanEntryView, PlanTodayCard } from "@/lib/plan";
import type { NowModel } from "@/lib/summary";
import { type TodayInput, classToday, panelNextClass, todayModel } from "@/lib/today-card";

const IST = "Asia/Kolkata";
const NY = "America/New_York"; // UTC-5 in December: 09:00 IST is 22:30 the evening before.
const ms = (iso: string) => Date.parse(iso);

const task = (id: string) => ({ id, title: `Task ${id}`, inProgress: false });
const NEXT_CLASS = { id: "s1-4", title: "A made-up class" };
const now = (over: { open?: string[]; done?: number; total?: number; next?: NowModel["module"]["nextClass"] } = {}): NowModel => {
  const open = (over.open ?? ["l3-1", "l3-2", "l3-3", "l3-4", "l3-5"]).map(task);
  return {
    phase: { key: "phase-3", kind: "phase", label: "Phase 3", range: "", chip: { label: "This phase", variant: "now" }, done: over.done ?? 0, total: over.total ?? open.length } as NowModel["phase"],
    open,
    module: { n: 1, title: "Module", sub: "Sub", nextClass: over.next === undefined ? NEXT_CLASS : over.next, done: 3, total: 15 },
  };
};
const entry = (id: string, itemId: string | null = null, done = false) => ({ id, itemId, done }) as PlanEntryView;
const plan = (today: PlanEntryView[], over: Partial<PlanTodayCard> = {}): TodayInput["plan"] => ({
  ok: true,
  value: { week: "2026-12-28", done: 1, planned: 5, today, empty: false, ...over },
});
const due: RevisionDue = { today: "2026-12-30", topics: [{ id: "t1" }] as RevisionDue["topics"], total: 4 };
const OFF = { ok: true, value: null } as const;
const FAILED = { ok: false } as const;

/** Wednesday 30 Dec 2026, 08:00 IST: a class day, an hour before it starts. */
const CLASS_DAY = ms("2026-12-30T02:30:00Z");
/** Tuesday 29 Dec 2026, 08:00 IST: no class. */
const FREE_DAY = ms("2026-12-29T02:30:00Z");
const model = (over: Partial<TodayInput> = {}) => todayModel({ nowMs: CLASS_DAY, timeZone: IST, scaler: true, now: now(), plan: OFF, revision: OFF, firstVisit: false, ...over });

describe("today's class", () => {
  it("in India: the whole of a class day, midnight to midnight, and no other day", () => {
    expect(classToday(ms("2026-12-29T18:29:00Z"), IST)).toBeNull(); // Tue 23:59
    expect(classToday(ms("2026-12-29T18:30:00Z"), IST)).toMatchObject({ date: "2026-12-30", text: "09:00 to 11:30 IST", detail: null }); // Wed 00:00
    expect(classToday(ms("2026-12-30T18:29:00Z"), IST)).toMatchObject({ date: "2026-12-30" }); // Wed 23:59, hours after it ended
    expect(classToday(ms("2026-12-30T18:30:00Z"), IST)).toBeNull(); // Thu 00:00
  });

  it("in India across the week's edge: none on Sunday, Monday's from Monday 00:00", () => {
    expect(classToday(ms("2026-12-27T18:29:00Z"), IST)).toBeNull();
    expect(classToday(ms("2026-12-27T18:30:00Z"), IST)).toMatchObject({ date: "2026-12-28" });
  });

  it("in New York: it sits on the evening before, with India's time under it", () => {
    // Wednesday 09:00 IST is Tuesday 22:30 in New York.
    expect(classToday(ms("2026-12-29T17:00:00Z"), NY)).toMatchObject({ date: "2026-12-29", text: "22:30 to 01:00 next day", detail: "09:00 to 11:30 IST" });
    // Monday 00:00 to 23:59 there has none, once Sunday's has ended.
    expect(classToday(ms("2026-12-28T17:00:00Z"), NY)).toBeNull();
  });

  it("in New York: one that began before midnight is today's until its end minute, then not", () => {
    expect(classToday(ms("2026-12-30T04:59:00Z"), NY)).toMatchObject({ date: "2026-12-29" }); // Tue 23:59
    expect(classToday(ms("2026-12-30T05:00:00Z"), NY)).toMatchObject({ date: "2026-12-29" }); // Wed 00:00, on now
    expect(classToday(ms("2026-12-30T05:59:59Z"), NY)).toMatchObject({ date: "2026-12-29" });
    expect(classToday(ms("2026-12-30T06:00:00Z"), NY)).toBeNull(); // 01:00, ended
  });

  it("in New York across the Sunday to Monday edge: Sunday's class is last week's row, and still today's while it runs", () => {
    expect(classToday(ms("2026-12-28T04:00:00Z"), NY)).toMatchObject({ date: "2026-12-27" }); // Sun 23:00
    expect(classToday(ms("2026-12-28T05:30:00Z"), NY)).toMatchObject({ date: "2026-12-27", key: "class-2026-12-28" }); // Mon 00:30
    expect(classToday(ms("2026-12-28T06:00:00Z"), NY)).toBeNull();
  });

  it("words a class that began yesterday as such on the new day's card", () => {
    const at = (iso: string) => model({ nowMs: ms(iso), timeZone: NY }).scalerClass;
    expect(at("2026-12-30T04:59:00Z")?.text).toBe("22:30 to 01:00 next day"); // Tue 23:59
    expect(at("2026-12-30T05:30:00Z")).toMatchObject({ text: "Since 22:30 yesterday, until 01:00", row: { detail: "09:00 to 11:30 IST" } }); // Wed 00:30
    expect(model().scalerClass?.text).toBe("09:00 to 11:30 IST");
  });

  it("says on now from the start minute and ended at the end minute exactly", () => {
    const c = { startMs: ms("2026-12-30T03:30:00Z"), endMs: ms("2026-12-30T06:00:00Z") };
    expect(classStateText(c.startMs - 60_000, c)).toBe("");
    expect(classStateText(c.startMs, c)).toBe(" · on now");
    expect(classStateText(c.endMs - 60_000, c)).toBe(" · on now");
    expect(classStateText(c.endMs, c)).toBe(" · ended");
  });

  it("names the next class to tick, unless it's planned for today or none is left", () => {
    expect(model().scalerClass?.next).toEqual(NEXT_CLASS);
    expect(model({ plan: plan([entry("e1", "s1-4")]) }).scalerClass).toMatchObject({ next: null });
    expect(model({ now: now({ next: null }) }).scalerClass).toMatchObject({ next: null });
    expect(model({ scaler: false }).scalerClass).toBeNull();
    expect(model({ nowMs: FREE_DAY }).scalerClass).toBeNull();
  });
});

describe("up next", () => {
  it("lists the first three open tasks, after taking out what is planned for today", () => {
    expect(model().upNext).toMatchObject({ line: null, optionalNext: null });
    expect(model().upNext.items.map((t) => t.id)).toEqual(["l3-1", "l3-2", "l3-3"]);
    const planned = model({ plan: plan([entry("e1", "l3-1"), entry("e2"), entry("e3", "l3-3")]) }).upNext;
    expect(planned.items.map((t) => t.id)).toEqual(["l3-2", "l3-4", "l3-5"]);
  });

  it("says the rest is planned when tasks are open, and all done only when they are", () => {
    const allPlanned = model({ now: now({ open: ["l3-1"], done: 4, total: 5 }), plan: plan([entry("e1", "l3-1")]) }).upNext;
    expect(allPlanned).toMatchObject({ items: [], line: "The rest of this phase is in today's plan." });
    const finished = model({ now: { ...now({ open: [], done: 5, total: 5 }), optionalNext: { label: "Phase 11", open: ["l11-1", "l11-2"] } } }).upNext;
    expect(finished).toMatchObject({ items: [], line: "All tasks in this phase are done.", optionalNext: { id: "l11-1", label: "Phase 11" } });
  });

  it("links Optional next to the first open optional task that isn't planned, lists it, and drops it when none is left", () => {
    const finished = { ...now({ open: [], done: 5, total: 5 }), optionalNext: { label: "Phase 11", open: ["l11-1", "l11-2"] } };
    const one = model({ now: finished, plan: plan([entry("e1", "l11-1")]) });
    expect(one.upNext.optionalNext).toEqual({ id: "l11-2", label: "Phase 11" });
    expect(one.listed.has("l11-1") && one.listed.has("l11-2")).toBe(true);
    expect(model({ now: finished, plan: plan([entry("e1", "l11-1"), entry("e2", "l11-2")]) }).upNext).toMatchObject({ optionalNext: null, line: "All tasks in this phase are done." });
  });
});

describe("planned, revise and the foot line", () => {
  const groups = (m: ReturnType<typeof model>) => ({ planned: m.planned !== null, revise: m.revise !== null, foot: m.foot?.kind ?? null });

  it("shows neither, and no foot line, while the plan and the log are off", () => {
    expect(groups(model())).toEqual({ planned: false, revise: false, foot: null });
  });

  it("keeps every entry in the order it gets, done ones in place", () => {
    const today = [entry("e1", null, true), entry("e2"), entry("e3", null, true), entry("e4"), entry("e5")];
    const m = model({ plan: plan(today), revision: { ok: true, value: due } });
    expect(m.planned).toMatchObject({ failed: false, today, done: 1, planned: 5, week: "2026-12-28" });
    expect(m.revise).toEqual({ failed: false, ...due });
    expect(m.foot).toBeNull();
  });

  it("says nothing is planned today when the week has entries, and offers to plan an empty week except on a first visit", () => {
    expect(model({ plan: plan([]) }).foot).toEqual({ kind: "nothing-today", done: 1, planned: 5 });
    const empty = plan([], { empty: true, done: 0, planned: 0 });
    expect(model({ plan: empty }).foot).toEqual({ kind: "plan-your-week" });
    expect(model({ plan: empty, firstVisit: true }).foot).toBeNull();
    expect(groups(model({ plan: empty }))).toEqual({ planned: false, revise: false, foot: "plan-your-week" });
  });

  it("a failed read shows its group as failed, never as nothing, and leaves the rest alone", () => {
    const m = model({ plan: FAILED, revision: { ok: true, value: due } });
    expect(m.planned).toEqual({ failed: true });
    expect(m.foot).toBeNull();
    expect(m.revise).toMatchObject({ failed: false });
    expect(m.upNext.items).toHaveLength(3);
    expect(model({ revision: FAILED }).revise).toEqual({ failed: true });
    expect(model({ revision: FAILED, plan: plan([]) }).foot?.kind).toBe("nothing-today");
  });
});

describe("nothing appears twice on Home", () => {
  it("lists what Today shows: planned items, the tasks up next and the class", () => {
    const m = model({ plan: plan([entry("e1", "l3-1"), entry("e2", "pp1"), entry("e3")]) });
    expect([...m.listed].sort()).toEqual(["l3-1", "l3-2", "l3-3", "l3-4", "pp1", "s1-4"]);
  });

  it("the phase panel names the next class only when Today and Starred don't", () => {
    const starred = { entries: [{ id: "s1-4" }] } as StarredCard;
    const free = model({ nowMs: FREE_DAY });
    expect(panelNextClass(model(), now(), null)).toBeNull(); // a class day
    expect(panelNextClass(free, now(), null)).toEqual({ title: NEXT_CLASS.title });
    expect(panelNextClass(free, now(), starred)).toEqual({ title: null });
    expect(panelNextClass(model({ nowMs: FREE_DAY, plan: plan([entry("e1", "s1-4")]) }), now(), null)).toEqual({ title: null });
    expect(panelNextClass(free, now({ next: null }), null)).toEqual({ title: null });
  });

  it("dates the card in the person's zone", () => {
    expect(model().date).toBe("2026-12-30");
    expect(model({ timeZone: NY }).date).toBe("2026-12-29");
  });
});
