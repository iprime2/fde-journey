// Desktop sidebar, 1024 px and wider (design spec 3.2, 3.5 and 30.6). Server Component. The links are
// in groups (lib/nav.ts navGroups), then Notifications, Settings and Admin. The visible sections and
// the Admin link depend on the user, so the links stream in; until then only Home and Roadmap show.
import { Suspense } from "react";
import { INSIGHTS_HREF, type MenuHref, type NavGroup, navGroups } from "@/lib/nav";
import { AccountSkeleton, SidebarAccount } from "../account/Account";
import { BrandLockup } from "../Brand";
import { DaysLeft } from "../clock";
import { cn } from "../cn";
import { JobsNavPart } from "./JobsNavCount";
import { LogNavPart } from "./LogNavCount";
import { NavCount } from "./NavCount";
import { NavGroupList } from "./NavGroupList";
import { NavLink } from "./NavLink";
import { getNavData, getUnread } from "./navData";
import { NOTIFICATIONS_HREF, NOTIFICATIONS_ITEM, sectionFor } from "./sections";
import { UnreadBadge, UnreadLabel } from "./Unread";

const LINKS = "grid gap-0.5";

/** A section's link. The two single counts change the link's name too: "Jobs, 5 open", "Log, 3 due" (nothing at 0). */
function SectionLink({ href }: { href: MenuHref }) {
  if (href === INSIGHTS_HREF) return <NavLink href={href} item="insights" />;
  const section = sectionFor(href);
  if (!section) return null;
  const { label, countKey } = section;
  if (countKey === "jobs" || countKey === "log") {
    // Open applications (design spec 11.15.2) or topics due today (13.2).
    const Part = countKey === "jobs" ? JobsNavPart : LogNavPart;
    return (
      <NavLink
        href={href}
        label={
          <Suspense fallback={label}>
            <Part part="label" label={label} />
          </Suspense>
        }
        count={
          <Suspense fallback={null}>
            <Part part="count" label={label} />
          </Suspense>
        }
      />
    );
  }
  return (
    <NavLink
      href={href}
      count={
        countKey && (
          <Suspense fallback={null}>
            <NavCount section={countKey} />
          </Suspense>
        )
      }
    />
  );
}

function SectionGroups({ groups }: { groups: readonly NavGroup[] }) {
  return groups.map((g) => (
    <NavGroupList key={g.name} name={g.name} labelled={g.labelled} className={LINKS}>
      {g.hrefs.map((href) => (
        <li key={href}>
          <SectionLink href={href} />
        </li>
      ))}
    </NavGroupList>
  ));
}

/** While the person's sections stream in: Home, and Roadmap under its label. */
const LOADING: readonly NavGroup[] = [
  { name: "Daily", labelled: false, hrefs: ["/"] },
  { name: "Learn", labelled: true, hrefs: ["/roadmap"] },
];

async function UserLinks() {
  const { sections, adminHref } = await getNavData();
  return (
    <>
      <SectionGroups groups={navGroups(sections)} />
      <ul aria-label="App" className={cn(LINKS, "mt-2 border-t border-line pt-2")}>
        <li>
          {/* Design spec 11.6: the badge sits where section counts sit; the name is "Notifications, 3 new". */}
          <NavLink
            href={NOTIFICATIONS_HREF}
            item="notifications"
            label={
              <Suspense fallback={NOTIFICATIONS_ITEM.label}>
                <UnreadPart part="label" />
              </Suspense>
            }
            count={
              <Suspense fallback={null}>
                <UnreadPart part="badge" />
              </Suspense>
            }
          />
        </li>
        <li>
          <NavLink href="/settings" item="settings" />
        </li>
        {adminHref && (
          <li>
            <NavLink href={adminHref} item="admin" />
          </li>
        )}
      </ul>
    </>
  );
}

/** The unread count streams in on its own, so a slow read never holds up the links. */
async function UnreadPart({ part }: { part: "label" | "badge" }) {
  const state = await getUnread();
  return part === "label" ? <UnreadLabel label={NOTIFICATIONS_ITEM.label} state={state} /> : <UnreadBadge state={state} />;
}

export function Sidebar() {
  return (
    // The app's banner landmark, so the wordmark and the countdown are inside one (design spec 30.9).
    <header className="fixed inset-y-0 left-0 z-20 hidden w-[248px] flex-col border-r border-line bg-surface px-4 pt-6 pb-3 lg:flex">
      <BrandLockup size="sm" className="px-3" />
      {/* On short windows the links scroll, while the lockup and the foot stay put. The padding
          keeps focus rings inside the scrolling box. */}
      <nav aria-label="Sections" className="-mx-1 mt-5 min-h-0 overflow-y-auto px-1 py-1">
        <Suspense fallback={<SectionGroups groups={LOADING} />}>
          <UserLinks />
        </Suspense>
      </nav>
      {/* minmax(0, 1fr): lets a long name truncate instead of widening the sidebar. */}
      <div className="mt-auto grid grid-cols-[minmax(0,1fr)] pt-2">
        {/* Always one line: a second one takes the room the last link needs at 900 px (design spec 29.6). */}
        <p data-days-left="" className="type-small pl-3 whitespace-nowrap text-muted">
          Readiness review · <DaysLeft />
        </p>
        <div className="mt-2 border-t border-line pt-2">
          <Suspense fallback={<AccountSkeleton />}>
            <SidebarAccount />
          </Suspense>
        </div>
      </div>
    </header>
  );
}
