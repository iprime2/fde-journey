// /plan (M12, design spec 15.3): the person's weekly plan. The PageHeader renders at once; the
// person's settings (for the hidden-section banner), the week's view and the picker's items stream
// in behind one Suspense boundary. "Today" moves at the person's midnight through the app frame's
// MidnightRefresh; on Monday a page without ?week= moves to the new week (the server resolves it).
//
// The address holds only the week (?week=2026-12-14). Anything else is replaced, without a new
// history entry, by the week it opens (PlanView, lib/plan.ts resolveWeekParam).
import type { Metadata } from "next";
import { Suspense } from "react";
import { Banner } from "@/components/Banner";
import { hiddenSectionBanner } from "@/components/nav/navData";
import { NoticeProvider } from "@/components/notices";
import { PageHeader } from "@/components/PageHeader";
import { PlanView } from "@/components/plan/PlanView";
import { planResourceTicks } from "@/components/plan/softLock";
import { PlanSkeleton } from "@/components/Skeleton";
import { trackerContent } from "@/content/tracker-data";
import { getPublishedContent } from "@/lib/content";
import { getProgress, getStarted } from "@/lib/data";
import { isReadOnly } from "@/lib/mode";
import { getMyPlan, getMyPlanPicker } from "@/lib/my-plan";
import { PLAN_COPY } from "@/lib/plan-view";

export const metadata: Metadata = { title: PLAN_COPY.title };

export default function PlanPage({ searchParams }: PageProps<"/plan">) {
  return (
    <NoticeProvider>
      <PageHeader title={PLAN_COPY.title} description={PLAN_COPY.description} />
      <Suspense fallback={<PlanSkeleton />}>
        <PlanContent searchParams={searchParams} />
      </Suspense>
    </NoticeProvider>
  );
}

async function PlanContent({ searchParams }: Pick<PageProps<"/plan">, "searchParams">) {
  // Hidden by the person: the page works, with the info banner (design spec 15.2).
  const hidden = await hiddenSectionBanner("plan");
  const sp = await searchParams;
  const [{ view, canonical }, picker, readOnly, progress, started, added] = await Promise.all([
    getMyPlan(sp.week),
    getMyPlanPicker(sp.week),
    isReadOnly(),
    getProgress(),
    getStarted(),
    getPublishedContent(),
  ]);
  const entries = [...view.days.flatMap((d) => d.entries), ...view.anyDay];
  const resources = planResourceTicks(entries, trackerContent, progress, view.today, added, view.timeZone, started);
  return (
    <PlanView
      view={view}
      canonical={canonical}
      items={picker.items}
      readOnly={readOnly}
      resources={resources}
      hiddenBanner={
        hidden && (
          <Banner tone={hidden.tone} action={hidden.action}>
            {hidden.text}
          </Banner>
        )
      }
    />
  );
}
