import { Suspense } from "react";
import { BannerArea } from "@/components/BannerArea";
import { Countdown } from "@/components/clock";
import { InsightsLink, NowPanel, StarredCard, StatTiles } from "@/components/home";
import { mySettings } from "@/components/nav/navData";
import { PageHeader } from "@/components/PageHeader";
import { HomeSkeleton } from "@/components/Skeleton";
import { COURSES } from "@/content/courses";
import { STAGES } from "@/content/stages";
import { READINESS_REVIEW } from "@/content/schedule";
import { LABS } from "@/content/labs";
import { trackerContent } from "@/content/tracker-data";
import { pageBanners } from "@/lib/banners";
import { dateIn, formatDate } from "@/lib/dates";
import { getProgress, getStarted } from "@/lib/data";
import { isReadOnly } from "@/lib/mode";
import { getPublishedContent } from "@/lib/content";
import { listMarkableItems, starredCard } from "@/lib/marks";
import { dashboardModel } from "@/lib/summary";
import { journeySpan, roadmapTimeline } from "@/lib/timeline";
import { offSectionsPrompt } from "@/lib/nav";
import { weekGlance } from "@/lib/insights-view";
import { getMyRevisionDue } from "@/lib/my-log";
import { getNowMs } from "@/lib/today";
import { getMyTour } from "@/lib/settings";
import { HomeTour } from "@/components/tour/HomeTour";
import { TodayCard } from "@/components/TodayCard";
import { planResourceTicks } from "@/components/plan/softLock";
import { getMyPlanToday } from "@/lib/my-plan";
import { readOrFailed } from "@/lib/safe-log";
import { panelNextClass, todayModel } from "@/lib/today-card";

// The whole timeline (M23, design spec 23.9): the numbered phases and the certification and badge phases.
const span = journeySpan(roadmapTimeline(trackerContent, STAGES, COURSES));
const JOURNEY = `${formatDate(span.start)} – ${formatDate(span.end)}`;

export default function HomePage() {
  return (
    <>
      <PageHeader
        eyebrow={
          <>
            AI Engineering &amp; FDE · <span className="whitespace-nowrap">{JOURNEY}</span>
          </>
        }
        title="FDE Journey"
        facts={[{ label: "Readiness review", value: <Countdown /> }]}
      />
      <Suspense fallback={<HomeSkeleton />}>
        <HomeContent />
      </Suspense>
      <p className="type-small max-w-[34em] text-muted">
        {formatDate(READINESS_REVIEW)} is a portfolio and job-readiness milestone, not a deadline to pass every
        certification.
      </p>
    </>
  );
}

/** The three Roadmap tiles and Courses always show; the others only while their section is on. */
const ALWAYS_TILES = new Set(["milestones", "learning", "resources", "courses"]);

async function HomeContent() {
  // One clock reading per request (getNowMs), so the phase, this week's line and Today agree across
  // midnight. All follow the person's time zone (M5c). The weekly plan and the learning log fail on
  // their own: their group in Today says so, and the rest of Home still shows (design spec 30.9).
  const [progress, started, readOnly, settings, nowMs, added, tour, plan, revision] = await Promise.all([
    getProgress(),
    getStarted(),
    isReadOnly(),
    mySettings(),
    getNowMs(),
    getPublishedContent(),
    getMyTour(),
    readOrFailed("Home: the weekly plan", getMyPlanToday),
    readOrFailed("Home: the revision topics", getMyRevisionDue),
  ]);
  const { sections, timeZone } = settings;
  // The phase panel shows the current timeline entry; certification phases only while Certifications is on.
  const model = dashboardModel(trackerContent, progress, dateIn(nowMs, timeZone), timeZone, added, { stages: STAGES, courses: COURSES, certs: sections.certs }, started);
  // The first-visit banner shows (lib/banners.ts pageBanners): "Plan your week" waits until it has
  // gone (design spec 15.10, question 10).
  const firstVisit = !readOnly && !model.hasProgress;
  const today = todayModel({ nowMs, timeZone, scaler: sections.scaler, now: model.now, plan, revision, firstVisit });
  const planResources = today.planned && !today.planned.failed ? planResourceTicks(today.planned.today, trackerContent, progress, today.date, added, timeZone, started) : {};
  // This week's line: the Insights page's numbers, from the same progress rows and hidden-section rule.
  const week = weekGlance(progress, settings, nowMs, added.ids);
  const tiles = model.tiles.filter((t) => ALWAYS_TILES.has(t.key) || sections[t.key as keyof typeof sections]);
  // Stars in shown sections and published admin items only (design spec 12.11), without what Today
  // lists; null hides the card.
  const starred = starredCard(listMarkableItems(trackerContent, COURSES, sections, LABS, added), progress, started, today.listed);
  // The welcome tour (M11, design spec 14): opens over Home once its data is in; its banners' buttons.
  return (
    <HomeTour view={tour}>
      <BannerArea
        banners={pageBanners({ readOnly, isHome: true, hasProgress: model.hasProgress, offPrompt: offSectionsPrompt(sections), tourBanner: tour.showTourBanner })}
      />
      <TodayCard today={today} readOnly={readOnly} resources={planResources} />
      <StatTiles tiles={tiles} />
      <InsightsLink done={week.done} streak={week.currentStreak} goal={week.goal} />
      <NowPanel now={model.now} showScaler={sections.scaler} nextClass={panelNextClass(today, model.now, starred)} />
      {starred && <StarredCard card={starred} />}
    </HomeTour>
  );
}
