// The welcome tour's steps (M11, design spec 14.3): the final copy, with the per-person parts of
// steps 4 and 6. Pure, safe to import anywhere, client components included. The dialog is
// components/tour/TourDialog.tsx; whether it opens is lib/tour.ts (tourView).
import type { SectionChoices, SwitchableSection } from "./access-types";
import { SECTION_LABELS, sectionOfHref, visibleHrefs } from "./nav";

/** What the steps need to know about the person (a part of TourView). */
export interface TourContent {
  /** As shown in the menu; a locked Scaler is already off here. */
  sections: SectionChoices;
  /** Step 6: the learning log sentence. */
  logOn: boolean;
  /** Step 6: the Claude export keys wording (the owner, or an unrevoked key). */
  canExport: boolean;
}

/** Each step's icon, drawn by the dialog (design spec 14.3: the menu's own icons, and the brand mark). */
export type TourIcon = "logo" | "house" | "check" | "map" | "chart" | "settings";

export interface TourLink {
  /** The visible words; the accessible name adds ", ends the tour" (TOUR_COPY.showMeSuffix). */
  label: string;
  href: string;
}

export interface TourStep {
  key: string;
  icon: TourIcon;
  heading: string;
  /** One paragraph: two to four sentences, plain text. */
  body: string;
  showMe: TourLink | null;
}

export const TOUR_COPY = {
  skip: "Skip tour",
  back: "Back",
  next: "Next",
  done: "Done",
  showMeSuffix: ", ends the tour",
  /** The first-visit banner's sentence before its button (14.5). */
  firstVisitLead: "Not sure where to start?",
  takeTour: "Take the tour",
  /** The one-time banner for existing users (14.6). */
  newBanner: "New: a short tour of the app.",
  noThanks: "No thanks",
  noThanksAnnouncement: "Dismissed. You can take the tour any time from Settings, under Help.",
  /** Settings, the Help card (14.7). */
  helpTitle: "Help",
  helpText: "A one-minute tour of what's where in the app.",
  helpButton: "Take the welcome tour again",
} as const;

/** The Settings Sections card's anchor, the target of step 4's "Show me in Settings" (14.4). */
export const SECTIONS_ANCHOR = "sections";

/** "Step 2 of 6" (the visible counter); the heading's hidden prefix adds ": ". */
export const stepCounter = (index: number, total: number) => `Step ${index + 1} of ${total}`;

/** "A", "A and B", "A, B and C". */
export function andList(items: readonly string[]): string {
  if (items.length <= 1) return items.join("");
  return `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
}

/**
 * The off sections' short names, as the first-visit sentence says them (lib/nav.ts SHORT_LABELS),
 * in the same order: the menu's order with the learning log, then the weekly plan (M12), last.
 */
const OFF_LABELS: Record<SwitchableSection, string> = {
  reading: "Reading",
  scaler: "Scaler",
  certs: "Certifications",
  projects: "Projects",
  career: "Career",
  jobs: "Jobs",
  log: "the learning log",
  plan: "the weekly plan",
};
const OFF_ORDER: readonly SwitchableSection[] = ["reading", "scaler", "certs", "projects", "career", "jobs", "log", "plan"];

/** Step 4's visible list: the nav labels in menu order, without Log and Plan (each has its own sentence in step 6; design spec 15.11). */
export function visibleSectionLabels(sections: SectionChoices): string[] {
  return visibleHrefs(sections)
    .filter((href) => href !== "/" && href !== "/log" && href !== "/plan")
    .map((href) => (href === "/courses" ? "Courses" : SECTION_LABELS[sectionOfHref(href) ?? "roadmap"]));
}

/** Step 4's off list, in short names. */
export function offSectionLabels(sections: SectionChoices): string[] {
  return OFF_ORDER.filter((s) => !sections[s]).map((s) => OFF_LABELS[s]);
}

/** "Projects, Career and Jobs are off. You can turn them on in Settings." or null when nothing is off. */
export function offSentence(sections: SectionChoices): string | null {
  const off = offSectionLabels(sections);
  if (off.length === 0) return null;
  const list = andList(off);
  const one = off.length === 1;
  return `${list.charAt(0).toUpperCase()}${list.slice(1)} ${one ? "is" : "are"} off. You can turn ${one ? "it" : "them"} on in Settings.`;
}

/** The six steps, for everyone (design spec 14.1); only the text of steps 4 and 6 changes per person. */
export function tourSteps(content: TourContent): TourStep[] {
  const off = offSentence(content.sections);
  const settingsSentence = content.canExport
    ? "In Settings you choose your sections, weekly goal and time zone, manage your Claude export keys, and can download or delete your data."
    : "In Settings you choose your sections, weekly goal and time zone, and can download or delete your data.";
  return [
    {
      key: "welcome",
      icon: "logo",
      heading: "Welcome to FDE Journey",
      body: "This is your study plan for becoming an AI engineer and forward deployed engineer, and the place to track it. What you write here is private: admins see only counts and dates. The tour takes about a minute.",
      showMe: null,
    },
    {
      key: "home",
      icon: "house",
      heading: "Home shows where you are",
      body: "Today is at the top: your next tasks, then anything you've planned or need to revise. Your progress, the current phase and what you've starred are below. Start here each time you sit down to study.",
      showMe: null,
    },
    {
      key: "tick",
      icon: "check",
      heading: "Tick, note, star",
      body: "Tick an item when you finish it. Any item can hold a note and a link, such as your write-up or your code. Star what matters most, and mark what you're working on as In progress.",
      showMe: null,
    },
    {
      key: "sections",
      icon: "map",
      heading: "Your sections",
      body: [
        `Each section in your menu is a list to work through: ${andList(visibleSectionLabels(content.sections))}.`,
        "On a phone, the first few are in the bar at the bottom and the rest are under More.",
        off,
      ]
        .filter(Boolean)
        .join(" "),
      showMe: off ? { label: "Show me in Settings", href: `/settings#${SECTIONS_ANCHOR}` } : null,
    },
    {
      key: "progress",
      icon: "chart",
      heading: "See your progress",
      body: "Insights shows your week, your streak and how far each phase has got, and you can set a weekly goal from there. On a phone, it's under More.",
      showMe: { label: "Show me Insights", href: "/insights" },
    },
    {
      key: "settings",
      icon: "settings",
      heading: "Notifications and Settings",
      body: [
        "Notifications tell you when new reading or learning resources are added.",
        settingsSentence,
        content.logOn ? "Log, in your menu, shows which topics to revise each day." : null,
        // M12 (design spec 15.2): with the Weekly plan section on, one more sentence after the log's.
        content.sections.plan ? "Plan, in your menu, holds what you mean to do this week." : null,
      ]
        .filter(Boolean)
        .join(" "),
      showMe: null,
    },
  ];
}

/**
 * "Closed during this visit" (design spec 14.2): set in sessionStorage on every close, so a failed
 * "seen" save can't reopen the tour on the next client navigation back to Home. Storage can be
 * missing or throw (a private window, storage turned off): then the in-memory flag alone holds,
 * for as long as the tab keeps the app loaded.
 */
export const TOUR_CLOSED_KEY = "fdej:tour-closed";

export interface TourGuardStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export function createTourGuard(storage: () => TourGuardStorage | null) {
  let closed = false;
  return {
    /** The tour was closed in this visit (this tab), however. */
    wasClosed(): boolean {
      if (closed) return true;
      try {
        return storage()?.getItem(TOUR_CLOSED_KEY) === "1";
      } catch {
        return false;
      }
    },
    markClosed(): void {
      closed = true;
      try {
        storage()?.setItem(TOUR_CLOSED_KEY, "1");
      } catch {
        // The in-memory flag still holds.
      }
    },
    /**
     * Forget the close: on sign-out, so the next person to sign in on this tab still gets their
     * tour. Sign-out moves to /login without a page load, so the in-memory flag goes too.
     */
    reset(): void {
      closed = false;
      try {
        storage()?.removeItem(TOUR_CLOSED_KEY);
      } catch {
        // Nothing stored to forget.
      }
    },
  };
}
