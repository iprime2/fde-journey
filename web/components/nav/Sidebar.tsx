// Desktop sidebar, 1024 px and wider (design spec 3.2 and 3.5). Server Component. The visible
// sections and the Admin link depend on the user, so the links stream in; until then only Home
// and Roadmap (always visible) show.
import { Fragment, Suspense } from "react";
import { visibleHrefs } from "@/lib/nav";
import { AccountSkeleton, SidebarAccount } from "../account/Account";
import { BrandLockup } from "../Brand";
import { DaysLeft } from "../clock";
import { JobsNavPart } from "./JobsNavCount";
import { LogNavPart } from "./LogNavCount";
import { NavCount } from "./NavCount";
import { NavLink } from "./NavLink";
import { getNavData, getUnread } from "./navData";
import { INSIGHTS_HREF, NOTIFICATIONS_HREF, NOTIFICATIONS_ITEM, sectionFor } from "./sections";
import { UnreadBadge, UnreadLabel } from "./Unread";

/**
 * Home, Insights (always, right after Home; design spec 10.7), then the visible sections. When the
 * weekly plan shows, it comes between Home and Insights (design spec 15.2: Home, Plan, Insights, Log).
 */
function SectionLinks({ hrefs }: { hrefs: readonly string[] }) {
  const insightsAfter = hrefs.includes("/plan") ? "/plan" : "/";
  return (
    <ul className="grid gap-0.5">
      {hrefs.map((href) => {
        const section = sectionFor(href);
        const countKey = section?.countKey;
        return (
          <Fragment key={href}>
            <li>
              {countKey === "jobs" ? (
                // Open applications (design spec 11.15.2): "Jobs, 5 open", nothing at 0.
                <NavLink
                  href={href}
                  label={
                    <Suspense fallback={section!.label}>
                      <JobsNavPart part="label" label={section!.label} />
                    </Suspense>
                  }
                  count={
                    <Suspense fallback={null}>
                      <JobsNavPart part="count" label={section!.label} />
                    </Suspense>
                  }
                />
              ) : countKey === "log" ? (
                // Topics due today (design spec 13.2): "Log, 3 due", nothing at 0.
                <NavLink
                  href={href}
                  label={
                    <Suspense fallback={section!.label}>
                      <LogNavPart part="label" label={section!.label} />
                    </Suspense>
                  }
                  count={
                    <Suspense fallback={null}>
                      <LogNavPart part="count" label={section!.label} />
                    </Suspense>
                  }
                />
              ) : (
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
              )}
            </li>
            {href === insightsAfter && (
              <li>
                <NavLink href={INSIGHTS_HREF} item="insights" />
              </li>
            )}
          </Fragment>
        );
      })}
    </ul>
  );
}

async function UserLinks() {
  const { sections, adminHref } = await getNavData();
  return (
    <>
      <SectionLinks hrefs={visibleHrefs(sections)} />
      <ul className="mt-2 grid gap-0.5 border-t border-line pt-2">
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
    <div className="fixed inset-y-0 left-0 z-20 hidden w-[248px] flex-col border-r border-line bg-surface px-4 pt-6 pb-3 lg:flex">
      <BrandLockup size="sm" className="px-3" />
      {/* On short windows the links scroll, while the lockup and the foot stay put. The padding
          keeps focus rings inside the scrolling box. */}
      <nav aria-label="Sections" className="-mx-1 mt-5 min-h-0 overflow-y-auto px-1 py-1">
        <Suspense fallback={<SectionLinks hrefs={["/", "/roadmap"]} />}>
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
    </div>
  );
}
