// Home when the weekly plan or the learning log can't be read (design spec 30.9): the group says so and
// the rest of the page still shows. The page itself is rendered, with made-up reads, so taking the
// guard out of app/(app)/page.tsx fails here. TodayCard's failed groups are checked on their own too.
import { beforeEach, describe, expect, it, vi } from "vitest";

const reads = vi.hoisted(() => ({ progress: vi.fn(), settings: vi.fn(), plan: vi.fn(), revision: vi.fn() }));
vi.mock("@/lib/data", async () => ({ getProgress: reads.progress, getStarted: async () => (await import("./support/started")).startedOf(await reads.progress()) }));
vi.mock("@/lib/mode", () => ({ isReadOnly: async () => false }));
vi.mock("@/lib/content", async () => ({ getPublishedContent: async () => (await import("@/lib/content-items")).EMPTY_PUBLISHED }));
vi.mock("@/lib/settings", () => ({ getMyTour: async () => ({ showTourBanner: false }) }));
vi.mock("@/lib/today", () => ({ getNowMs: async () => Date.parse("2026-12-30T02:30:00Z") }));
vi.mock("@/lib/my-plan", () => ({ getMyPlanToday: reads.plan }));
vi.mock("@/lib/my-log", () => ({ getMyRevisionDue: reads.revision }));
vi.mock("@/components/nav/navData", () => ({ mySettings: reads.settings }));
// Client parts that need the app around them (the router, the save status, Server Actions).
vi.mock("@/components/tour/HomeTour", () => ({ HomeTour: ({ children }: { children: unknown }) => children }));
vi.mock("@/components/BannerArea", () => ({ BannerArea: ({ banners }: { banners: unknown }) => JSON.stringify(banners) }));
// Counted: the page works out what is In progress once.
vi.mock("@/lib/started", async (original) => {
  const real = await original<typeof import("@/lib/started")>();
  return { ...real, startedItems: vi.fn(real.startedItems) };
});
vi.mock("@/app/actions/plan", () => ({ togglePlanTask: vi.fn() }));
vi.mock("@/app/actions/progress", () => ({}));
vi.mock("next/navigation", async (original) => ({ ...(await original<typeof import("next/navigation")>()), useRouter: () => ({ refresh: vi.fn() }) }));

import { type ReactElement, createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import HomePage from "@/app/(app)/page";
import { TodayCard } from "@/components/TodayCard";
import type { TodayModel } from "@/lib/today-card";
import { ALL_SECTIONS } from "@/lib/nav";
import { startedItems } from "@/lib/started";

const PLAN_FAILED = "Couldn&#x27;t load today&#x27;s plan. Refresh to try again.";
const LOG_FAILED = "Couldn&#x27;t load your revision topics. Refresh to try again.";
const PLAN = { week: "2026-12-28", done: 1, planned: 5, today: [], empty: false };
const DUE = { today: "2026-12-30", total: 1, topics: [{ id: "t1", name: "Reranking", nextRevision: "2026-12-30", learnedOn: null }] };

/** The page's content, past its Suspense boundary, as HTML. */
async function home(): Promise<string> {
  const page = HomePage() as ReactElement<{ children: ReactElement<{ children: ReactElement }>[] }>;
  const content = page.props.children.map((c) => c.props.children).find((c) => typeof c?.type === "function")!;
  return renderToStaticMarkup(await (content.type as () => Promise<ReactElement>)());
}

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  reads.progress.mockResolvedValue(new Map([["l1-1", { done: true, note: "", link: "", doneAt: "2026-12-01T00:00:00Z" }]]));
  reads.settings.mockResolvedValue({ sections: ALL_SECTIONS, scalerUnlocked: true, timeZone: "Asia/Kolkata", weeklyGoal: null });
  reads.plan.mockResolvedValue(PLAN);
  reads.revision.mockResolvedValue(DUE);
});

describe("Home", () => {
  it("shows the groups when both reads work", async () => {
    const html = await home();
    expect(html).toContain("Nothing planned for today.");
    expect(html).toContain("Reranking");
    expect(html).not.toContain("Couldn&#x27;t load");
  });

  it("holds back \"Plan your week\" while the first-visit banner shows, until something is saved or In progress", async () => {
    reads.plan.mockResolvedValue({ ...PLAN, done: 0, planned: 0, empty: true });
    const record = { done: false, note: "", link: "", doneAt: null, updatedAt: null, starredAt: null, startedAt: null };
    for (const progress of [new Map(), new Map([["l1-1", { ...record, starredAt: "2026-12-01T00:00:00Z" }]])]) {
      reads.progress.mockResolvedValue(progress);
      const html = await home();
      expect(html).toContain("Nothing ticked yet.");
      expect(html).not.toContain("Plan your week");
    }
    reads.progress.mockResolvedValue(new Map([["l1-1", { ...record, startedAt: "2026-12-01T00:00:00Z" }]]));
    const html = await home();
    expect(html).not.toContain("Nothing ticked yet.");
    expect(html).toContain("Plan your week");
  });

  it("works out what is In progress once, a roadmap task planned for today included", async () => {
    const entry = { id: "e1", kind: "item", itemId: "l1-2", title: "A made-up task", place: "Roadmap · Phase 1", href: "/roadmap#item-l1-2", day: 3, note: "", done: false, state: "open" };
    reads.plan.mockResolvedValue({ ...PLAN, today: [entry] });
    vi.mocked(startedItems).mockClear();
    await home();
    expect(startedItems).toHaveBeenCalledTimes(1);
  });

  it("keeps the tiles and the other groups when the plan can't be read, and never says nothing is planned", async () => {
    reads.plan.mockRejectedValue(new Error("made-up failure"));
    const html = await home();
    expect(html).toContain(PLAN_FAILED);
    expect(html).not.toContain(LOG_FAILED);
    expect(html).not.toContain("Nothing planned for today.");
    for (const shown of ["roadmap milestones", "Up next this phase", "Reranking", "Scaler · Module"]) expect(html).toContain(shown);
    expect(JSON.stringify(vi.mocked(console.error).mock.calls)).toContain("Home: the weekly plan failed");
    expect(JSON.stringify(vi.mocked(console.error).mock.calls)).not.toContain("made-up failure");
  });

  it("the same for the learning log", async () => {
    reads.revision.mockRejectedValue(new Error("made-up failure"));
    const html = await home();
    expect(html).toContain(LOG_FAILED);
    expect(html).not.toContain(PLAN_FAILED);
    for (const shown of ["roadmap milestones", "Up next this phase", "Nothing planned for today."]) expect(html).toContain(shown);
  });

  it("still fails as a whole when progress or settings can't be read", async () => {
    reads.progress.mockRejectedValue(new Error("no progress"));
    await expect(home()).rejects.toThrow("no progress");
    reads.progress.mockResolvedValue(new Map());
    reads.settings.mockRejectedValue(new Error("no settings"));
    await expect(home()).rejects.toThrow("no settings");
  });
});

describe("TodayCard with a failed group", () => {
  const model = (over: Partial<TodayModel>): TodayModel => ({
    date: "2026-12-30",
    scalerClass: null,
    upNext: { items: [{ id: "l3-1", title: "A made-up task", inProgress: false }], line: null, optionalNext: null },
    planned: null,
    revise: null,
    foot: null,
    listed: new Set(),
    ...over,
  });
  const render = (over: Partial<TodayModel>) => renderToStaticMarkup(createElement(TodayCard, { today: model(over), readOnly: false, resources: {} }));
  const link = (html: string, href: string) => html.match(new RegExp(`<a[^>]*href="${href.replace("?", "\\?")}"[^>]*>([^<]*)</a>`))?.[1];

  it("Planned: the message, its link without a count, no list and no foot line", () => {
    const html = render({ planned: { failed: true } });
    expect(html).toContain(PLAN_FAILED);
    expect(link(html, "/plan")).toBe("Weekly plan");
    expect(html.match(/href="\/plan"/g)).toHaveLength(1);
    expect(html).toContain('aria-label="Weekly plan"');
    expect(html).not.toMatch(/Nothing planned|Plan your week|checkbox/);
    expect(html).toContain("A made-up task");
  });

  it("Revise: the message and its link without a count", () => {
    const html = render({ revise: { failed: true } });
    expect(html).toContain(LOG_FAILED);
    expect(link(html, "/log?status=due")).toBe("Learning log");
    expect(html).not.toMatch(/\d due|>Planned</);
    expect(html).toContain("A made-up task");
  });
});
