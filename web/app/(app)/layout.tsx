// Frame for every signed-in page: sidebar on desktop, bottom bar on phones (design spec 3).
// The save status (signed out while using, failed saves, offline) is shared by every page.
import { Suspense } from "react";
import { AccountSkeleton, SheetAccount } from "@/components/account/Account";
import { MidnightRefresh } from "@/components/MidnightRefresh";
import { BottomBar } from "@/components/nav/BottomBar";
import { getNavData, getUnread, mySettings } from "@/components/nav/navData";
import { RouteFocus } from "@/components/nav/RouteFocus";
import { Sidebar } from "@/components/nav/Sidebar";
import { PageFreshness } from "@/components/PageFreshness";
import { CopyIdAnnouncer } from "@/components/row/CopyId";
import { SaveStatusProvider } from "@/components/save/SaveStatusProvider";
import { SessionKeeper } from "@/components/SessionKeeper";
import { UserTimeZone } from "@/components/UserTimeZone";
import { getMyDueTopicCount } from "@/lib/my-log";
import { phoneSplit } from "@/lib/nav";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <SaveStatusProvider>
      {/* The one polite live region for copied item ids (M17, design spec 19.3). */}
      <CopyIdAnnouncer>
        <a
          href="#main"
          className="sr-only z-50 rounded-md border border-line-strong bg-surface type-body-strong text-accent shadow-overlay focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:inline-flex focus:min-h-11 focus:items-center focus:px-4 focus:py-2.5"
        >
          Skip to content
        </a>
        <Sidebar />
        <main
          id="main"
          className="pt-[max(24px,env(safe-area-inset-top))] pr-[max(16px,env(safe-area-inset-right))] pb-[calc(24px+64px+env(safe-area-inset-bottom))] pl-[max(16px,env(safe-area-inset-left))] short:pb-[calc(24px+48px+env(safe-area-inset-bottom))] md:pr-[max(24px,env(safe-area-inset-right))] md:pl-[max(24px,env(safe-area-inset-left))] lg:ml-[248px] lg:px-8 lg:pt-10 lg:pb-16"
        >
          {/* One width for every page, so headings never jump sideways (design spec 30.5). */}
          <div className="mx-auto grid w-full max-w-[960px] gap-5 lg:gap-6 2xl:max-w-[1200px]">{children}</div>
        </main>
        {/* The user's sections decide the cells, so the bar streams in (design spec 3.5). */}
        <Suspense fallback={<BottomBar nav={null} account={<SheetAccountSlot />} />}>
          <UserBottomBar />
        </Suspense>
        <RouteFocus />
        <SessionKeeper />
        <MidnightRefresh />
        {/* Reloads the page's data when the person comes back to the tab, and once a minute (M13). */}
        <PageFreshness />
        <Suspense fallback={null}>
          <SavedTimeZone />
        </Suspense>
      </CopyIdAnnouncer>
    </SaveStatusProvider>
  );
}

function SheetAccountSlot() {
  return (
    <Suspense fallback={<AccountSkeleton tall />}>
      <SheetAccount />
    </Suspense>
  );
}

/** The person's zone, for the browser's countdowns and the midnight refresh (M5c). */
async function SavedTimeZone() {
  return <UserTimeZone zone={(await mySettings()).timeZone} />;
}

async function UserBottomBar() {
  // The unread badge on More (design spec 11.6) and the Log row's due count (13.2) come with the
  // sections: one cached query each. The count is null (none shown) when it can't be read.
  const [{ sections, adminHref }, unread, logDue] = await Promise.all([getNavData(), getUnread(), getMyDueTopicCount()]);
  return <BottomBar nav={{ ...phoneSplit(sections), adminHref, unread, logDue }} account={<SheetAccountSlot />} />;
}
