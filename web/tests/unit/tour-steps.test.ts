// The welcome tour's steps and the "closed in this visit" guard (M11, design spec 14.2 and 14.3).
import { describe, expect, it } from "vitest";
import { DEFAULT_SECTIONS, OWNER_SECTIONS, type SectionChoices } from "@/lib/access-types";
import { FIRST_VISIT_BANNER, READ_ONLY_BANNER, TOUR_BANNER, pageBanners } from "@/lib/banners";
import {
  SECTIONS_ANCHOR,
  TOUR_CLOSED_KEY,
  andList,
  createTourGuard,
  offSectionLabels,
  offSentence,
  stepCounter,
  tourSteps,
  visibleSectionLabels,
} from "@/lib/tour-steps";

const base = { logOn: false, canExport: false };
const step = (sections: SectionChoices, extra: Partial<typeof base> = {}) => tourSteps({ sections, ...base, ...extra });

describe("tour steps (design spec 14.3)", () => {
  it("are the same six for everyone, in order", () => {
    for (const sections of [DEFAULT_SECTIONS, OWNER_SECTIONS]) {
      for (const logOn of [false, true]) {
        for (const canExport of [false, true]) {
          const steps = tourSteps({ sections, logOn, canExport });
          expect(steps.map((s) => s.heading)).toEqual([
            "Welcome to FDE Journey",
            "Home shows where you are",
            "Tick, note, star",
            "Your sections",
            "See your progress",
            "Notifications and Settings",
          ]);
          expect(steps.map((s) => s.icon)).toEqual(["logo", "house", "check", "map", "chart", "settings"]);
        }
      }
    }
  });

  it("step 1 says admins see only counts and dates", () => {
    expect(step(DEFAULT_SECTIONS)[0].body).toBe(
      "This is your study plan for becoming an AI engineer and forward deployed engineer, and the place to track it. What you write here is private: admins see only counts and dates. The tour takes about a minute.",
    );
  });

  it("step 4 for a new user: the four default sections, the off sentence and Show me in Settings", () => {
    const s4 = step(DEFAULT_SECTIONS)[3];
    expect(s4.body).toBe(
      "Each section in your menu is a list to work through: Roadmap, Reading, Certifications and Courses. On a phone, the first few are in the bar at the bottom and the rest are under More. Scaler, Projects, Career, Jobs, the learning log and the weekly plan are off. You can turn them on in Settings.",
    );
    expect(s4.showMe).toEqual({ label: "Show me in Settings", href: `/settings#${SECTIONS_ANCHOR}` });
    expect(SECTIONS_ANCHOR).toBe("sections");
  });

  it("step 4 with everything on: every section but Log, no off sentence, no Show me", () => {
    const s4 = step(OWNER_SECTIONS)[3];
    expect(s4.body).toBe(
      "Each section in your menu is a list to work through: Roadmap, Reading, Scaler course, Certifications, Courses, Projects, Career and Jobs. On a phone, the first few are in the bar at the bottom and the rest are under More.",
    );
    expect(s4.showMe).toBeNull();
  });

  it("step 4 with only the learning log off: singular, capitalised", () => {
    const sections = { ...OWNER_SECTIONS, log: false };
    expect(offSentence(sections)).toBe("The learning log is off. You can turn it on in Settings.");
    expect(step(sections)[3].showMe).not.toBeNull();
  });

  it("step 4 treats a locked Scaler as off (sections.scaler is false then)", () => {
    const sections = { ...OWNER_SECTIONS, scaler: false };
    expect(visibleSectionLabels(sections)).not.toContain("Scaler course");
    expect(offSentence(sections)).toBe("Scaler is off. You can turn it on in Settings.");
  });

  it("lists off sections in the first-visit order, with 'and'", () => {
    expect(offSectionLabels({ ...OWNER_SECTIONS, reading: false, jobs: false })).toEqual(["Reading", "Jobs"]);
    expect(offSentence({ ...OWNER_SECTIONS, reading: false, jobs: false })).toBe("Reading and Jobs are off. You can turn them on in Settings.");
    expect(offSentence(OWNER_SECTIONS)).toBeNull();
  });

  it("step 5 links to Insights", () => {
    expect(step(DEFAULT_SECTIONS)[4].showMe).toEqual({ label: "Show me Insights", href: "/insights" });
  });

  it("step 6: base text, the export keys wording, and the log sentence", () => {
    expect(step(DEFAULT_SECTIONS)[5].body).toBe(
      "Notifications tell you when new reading or learning resources are added. In Settings you choose your sections, weekly goal and time zone, and can download or delete your data.",
    );
    expect(step(DEFAULT_SECTIONS, { canExport: true })[5].body).toBe(
      "Notifications tell you when new reading or learning resources are added. In Settings you choose your sections, weekly goal and time zone, manage your Claude export keys, and can download or delete your data.",
    );
    expect(step(DEFAULT_SECTIONS, { logOn: true })[5].body).toBe(
      "Notifications tell you when new reading or learning resources are added. In Settings you choose your sections, weekly goal and time zone, and can download or delete your data. Log, in your menu, shows which topics to revise each day.",
    );
    // M12 (design spec 15.2): the weekly plan's sentence comes after the log's.
    expect(step({ ...DEFAULT_SECTIONS, log: true, plan: true }, { logOn: true })[5].body).toMatch(
      /Log, in your menu, shows which topics to revise each day\. Plan, in your menu, holds what you mean to do this week\.$/,
    );
    // Step 4 leaves Plan out of its list, as it leaves out Log.
    expect(step({ ...DEFAULT_SECTIONS, plan: true })[3].body).not.toMatch(/Plan|weekly plan/);
  });

  it("only steps 4 and 5 have Show me links", () => {
    expect(step(DEFAULT_SECTIONS).map((s) => s.showMe !== null)).toEqual([false, false, false, true, true, false]);
  });

  it("the counter counts from 1", () => {
    expect(stepCounter(0, 6)).toBe("Step 1 of 6");
    expect(stepCounter(5, 6)).toBe("Step 6 of 6");
  });

  it("andList joins with commas and 'and'", () => {
    expect(andList([])).toBe("");
    expect(andList(["A"])).toBe("A");
    expect(andList(["A", "B"])).toBe("A and B");
    expect(andList(["A", "B", "C"])).toBe("A, B and C");
  });
});

describe("the tour's 'closed in this visit' guard (design spec 14.2)", () => {
  const memoryStorage = () => {
    const map = new Map<string, string>();
    return { getItem: (k: string) => map.get(k) ?? null, setItem: (k: string, v: string) => void map.set(k, v), removeItem: (k: string) => void map.delete(k), map };
  };

  it("starts open, and stays closed once closed", () => {
    const storage = memoryStorage();
    const guard = createTourGuard(() => storage);
    expect(guard.wasClosed()).toBe(false);
    guard.markClosed();
    expect(guard.wasClosed()).toBe(true);
    expect(storage.map.get(TOUR_CLOSED_KEY)).toBe("1");
  });

  it("reads a close from earlier in this tab (a new guard, the same storage)", () => {
    const storage = memoryStorage();
    createTourGuard(() => storage).markClosed();
    expect(createTourGuard(() => storage).wasClosed()).toBe(true);
  });

  it("holds in memory when storage is missing or throws", () => {
    const missing = createTourGuard(() => null);
    expect(missing.wasClosed()).toBe(false);
    missing.markClosed();
    expect(missing.wasClosed()).toBe(true);
    const throwing = createTourGuard(() => ({
      getItem: () => {
        throw new Error("blocked");
      },
      setItem: () => {
        throw new Error("blocked");
      },
      removeItem: () => {
        throw new Error("blocked");
      },
    }));
    expect(throwing.wasClosed()).toBe(false);
    throwing.markClosed();
    expect(throwing.wasClosed()).toBe(true);
    throwing.reset();
    expect(throwing.wasClosed()).toBe(false);
  });

  it("reset (on sign-out) forgets the close, in memory and in storage", () => {
    const storage = memoryStorage();
    const guard = createTourGuard(() => storage);
    guard.markClosed();
    guard.reset();
    expect(guard.wasClosed()).toBe(false);
    expect(storage.map.has(TOUR_CLOSED_KEY)).toBe(false);
    expect(createTourGuard(() => storage).wasClosed()).toBe(false);
  });
});

describe("Home's tour banners (design spec 14.5, 14.6)", () => {
  it("the first-visit banner carries Take the tour", () => {
    expect(FIRST_VISIT_BANNER.tour).toBe("take");
  });

  it("the one-time banner shows on Home with progress, when the tour view asks for it", () => {
    expect(pageBanners({ readOnly: false, isHome: true, hasProgress: true, tourBanner: true })).toEqual([TOUR_BANNER]);
    expect(pageBanners({ readOnly: false, isHome: true, hasProgress: true, tourBanner: false })).toEqual([]);
    expect(pageBanners({ readOnly: false, isHome: true, hasProgress: true })).toEqual([]);
  });

  it("waits while the first-visit banner shows", () => {
    expect(pageBanners({ readOnly: false, isHome: true, hasProgress: false, tourBanner: true })).toEqual([FIRST_VISIT_BANNER]);
  });

  it("never shows off Home or read-only", () => {
    expect(pageBanners({ readOnly: false, isHome: false, hasProgress: true, tourBanner: true })).toEqual([]);
    expect(pageBanners({ readOnly: true, isHome: true, hasProgress: true, tourBanner: true })).toEqual([READ_ONLY_BANNER]);
  });
});
