// Insights (M5a; design spec 10, scope in docs/M5-DESIGN.md): how the signed-in user's learning is
// going, week by week. Read-only. The header renders at once; everything below it waits for one
// data load (getInsights), so it sits in one Suspense boundary with one skeleton. Errors fall to
// the route group's error card.
import type { Metadata } from "next";
import { Suspense } from "react";
import { ActivityCard, AtAGlance, CertsCard, InProgressCard, MonthCard, PhaseCard, WeeklyCard } from "@/components/insights/cards";
import { PageBanners } from "@/components/PageBanners";
import { type Fact, Facts, PageHeader } from "@/components/PageHeader";
import { InsightsSkeleton } from "@/components/Skeleton";
import { mySettings } from "@/components/nav/navData";
import { dateIn, weekStartOf } from "@/lib/dates";
import { COURSES } from "@/content/courses";
import { LABS } from "@/content/labs";
import { trackerContent } from "@/content/tracker-data";
import { getPublishedContent } from "@/lib/content";
import { getInsights, getStarted } from "@/lib/data";
import { weekRangeText } from "@/lib/insights-view";
import { inProgressGroups, listMarkableItems } from "@/lib/marks";
import { zoneName } from "@/lib/time-zone";
import { getNowMs } from "@/lib/today";

export const metadata: Metadata = { title: "Insights" };


export default function InsightsPage() {
  return (
    <>
      <PageHeader
        title="Insights"
        description={
          // The zone's name streams in with the person's settings (design spec 10.11.3).
          <>
            How your learning is going, week by week. Weeks run Monday to Sunday in your time zone
            <Suspense fallback=".">
              <ZoneSentenceEnd />
            </Suspense>
          </>
        }
        factsSlot={
          // The week depends on today, so it streams in ("–" until then), like Home's facts.
          <Suspense fallback={<Facts facts={weekFact(null)} />}>
            <WeekFact />
          </Suspense>
        }
      />
      <PageBanners />
      <Suspense fallback={<InsightsSkeleton />}>
        <InsightsContent />
      </Suspense>
    </>
  );
}

const weekFact = (weekStart: string | null): Fact[] => [{ label: "This week", value: weekStart ? weekRangeText(weekStart) : "–" }];

async function ZoneSentenceEnd() {
  return <>, {zoneName((await mySettings()).timeZone)}.</>;
}

async function WeekFact() {
  // The request's one clock reading, the same one getInsights uses, in the person's time zone.
  const [nowMs, settings] = await Promise.all([getNowMs(), mySettings()]);
  return <Facts facts={weekFact(weekStartOf(dateIn(nowMs, settings.timeZone)))} />;
}

async function InsightsContent() {
  // data.settings are the settings the numbers were computed with (the navigation's per-request
  // read): they tell a locked Scaler (never listed as hidden) from one the person switched off.
  // The In progress card (M9) uses the same settings, clock reading and time zone, plus what is
  // In progress (M40, lib/started.ts) and the published admin items the request already shares (both memoised per request).
  const [data, started, added] = await Promise.all([getInsights(), getStarted(), getPublishedContent()]);
  const inProgress = inProgressGroups(listMarkableItems(trackerContent, COURSES, data.settings.sections, LABS, added), started, Date.parse(data.generatedAt), data.timeZone);
  return (
    <div className="grid gap-3">
      <AtAGlance thisWeek={data.thisWeek} settings={data.settings} />
      {/* Side by side from 1536 px (design spec 30.5). */}
      <div className="grid gap-3 2xl:grid-cols-2">
        <WeeklyCard data={data} />
        <ActivityCard data={data} />
      </div>
      <InProgressCard groups={inProgress} />
      <div className="grid gap-3 xl:grid-cols-2">
        <PhaseCard data={data} />
        <MonthCard data={data} />
      </div>
      {data.certs.length > 0 && <CertsCard certs={data.certs} />}
    </div>
  );
}
