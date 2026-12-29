// The app's sections (design spec 3.2): label, icon and count of each. Which show, and in what order
// and groups, is lib/nav.ts.
import type { SectionKey } from "@/lib/summary";
import {
  AwardIcon,
  BadgeCheckIcon,
  BellIcon,
  BookOpenIcon,
  BriefcaseIcon,
  CalendarCheckIcon,
  ChartColumnIcon,
  ClipboardListIcon,
  FolderGitIcon,
  GraduationCapIcon,
  HouseIcon,
  MapIcon,
  NotebookPenIcon,
  SettingsIcon,
  ShieldIcon,
} from "../icons";
import { isAdminPath } from "@/lib/admin-tabs";
import { INSIGHTS_HREF, type NavHref } from "@/lib/nav";

export type SectionHref = NavHref;

export interface Section {
  href: SectionHref;
  label: string;
  /** Bottom-bar label, when shorter. */
  shortLabel?: string;
  /**
   * Key for the count beside it; Home has none. Jobs (M8a) counts open applications, a single
   * number hidden at 0 (design spec 11.15.2), not a done-of-total. The learning log (M10) counts
   * topics due today, overdue included, the same way (design spec 13.2).
   */
  countKey?: SectionKey | "jobs" | "log";
  Icon: (p: { size?: number; className?: string }) => React.ReactNode;
}

export const SECTIONS: readonly Section[] = [
  { href: "/", label: "Home", Icon: HouseIcon },
  // M12 (design spec 15.2): right after Home; no count; never a phone bar cell (lib/nav.ts phoneSplit).
  { href: "/plan", label: "Plan", Icon: CalendarCheckIcon },
  // M10 (design spec 13.2): never a phone bar cell either.
  { href: "/log", label: "Log", countKey: "log", Icon: NotebookPenIcon },
  { href: "/roadmap", label: "Roadmap", countKey: "roadmap", Icon: MapIcon },
  { href: "/reading", label: "Reading", countKey: "reading", Icon: BookOpenIcon },
  { href: "/scaler", label: "Scaler course", shortLabel: "Scaler", countKey: "scaler", Icon: GraduationCapIcon },
  { href: "/certs", label: "Certifications", countKey: "certs", Icon: AwardIcon },
  { href: "/courses", label: "Courses", countKey: "courses", Icon: BadgeCheckIcon },
  { href: "/projects", label: "Projects", countKey: "projects", Icon: FolderGitIcon },
  { href: "/career", label: "Career", countKey: "career", Icon: BriefcaseIcon },
  { href: "/jobs", label: "Jobs", countKey: "jobs", Icon: ClipboardListIcon },
];

/** Whether `pathname` is the section at `href`. */
export const isCurrentSection = (pathname: string, href: string) =>
  href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);

/**
 * Insights (design spec 10.7): always shown, no count, and not a section, so it never takes a
 * bottom-bar cell. Its place in the menu is lib/nav.ts navGroups.
 */
export const INSIGHTS_ITEM = { label: "Insights", Icon: ChartColumnIcon } as const;

/**
 * The last group (design spec 3.5, 11.6 and 30.6): Notifications (with the unread badge) and Settings
 * for everyone, Admin for admins only.
 */
export const NOTIFICATIONS_HREF = "/notifications";
export const NOTIFICATIONS_ITEM = { label: "Notifications", Icon: BellIcon } as const;
export const SETTINGS_ITEM = { label: "Settings", Icon: SettingsIcon } as const;
export const ADMIN_ITEM = { label: "Admin", Icon: ShieldIcon } as const;
/** Links that aren't sections: Insights, Notifications, Settings and Admin. */
export type ExtraItem = "insights" | "notifications" | "settings" | "admin";

export const EXTRA_ITEMS: Record<ExtraItem, { label: string; Icon: Section["Icon"] }> = {
  insights: INSIGHTS_ITEM,
  notifications: NOTIFICATIONS_ITEM,
  settings: SETTINGS_ITEM,
  admin: ADMIN_ITEM,
};

const underPath = (pathname: string, base: string) => pathname === base || pathname.startsWith(`${base}/`);

const EXTRA_PATHS: Record<Exclude<ExtraItem, "admin">, string> = { insights: INSIGHTS_HREF, notifications: NOTIFICATIONS_HREF, settings: "/settings" };

/** Whether `pathname` belongs to Insights, Notifications, Settings or any admin page. */
export const isCurrentExtra = (pathname: string, item: ExtraItem) => (item === "admin" ? isAdminPath(pathname) : underPath(pathname, EXTRA_PATHS[item]));

export const sectionFor = (href: string) => SECTIONS.find((s) => s.href === href);
