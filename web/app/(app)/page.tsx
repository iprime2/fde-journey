import { Suspense } from "react";
import { BannerArea } from "@/components/BannerArea";
import { Countdown, NextClass } from "@/components/clock";
import { InsightsLink, NowPanel, RevisionDueCard, StarredCard, StatTiles } from "@/components/home";
import { mySections, mySettings } from "@/components/nav/navData";
import { Facts } from "@/components/PageHeader";
import { PageHeader } from "@/components/PageHeader";
import { HomeSkeleton } from "@/components/Skeleton";
import { COURSES } from "@/content/courses";
import { STAGES } from "@/content/stages";
import { CLASS_SCHEDULE_LABEL, READINESS_REVIEW } from "@/content/schedule";
import { LABS } from "@/content/labs";
import { trackerContent } from "@/content/tracker-data";
import { pageBanners } from "@/lib/banners";
import { dateIn, formatDate } from "@/lib/dates";
import { getProgress } from "@/lib/data";
import { isReadOnly } from "@/lib/mode";
import { getPublishedContent } from "@/lib/content";
import { listMarkableItems, starredCard } from "@/lib/marks";
import { dashboardModel } from "@/lib/summary";
import { roadmapTimeline } from "@/lib/timeline";
import { offSectionsPrompt } from "@/lib/nav";
import { weekGlance } from "@/lib/insights-view";
import { getMyRevisionDue } from "@/lib/my-log";
import { getNowMs } from "@/lib/today";
import { getMyTour } from "@/lib/settings";
import { HomeTour } from "@/components/tour/HomeTour";
import { PlanTodayCard, PlanYourWeekLink } from "@/components/plan/PlanTodayCard";
import { planResourceTicks } from "@/components/plan/softLock";
import { getMyPlanToday } from "@/lib/my-plan";

// The whole timeline (M23, design spec 23.9): the numbered phases and the certification and badge phases.
const timeline = roadmapTimeline(trackerContent, STAGES, COURSES);
const JOURNEY = `${formatDate(timeline[0].start)} – ${formatDate(timeline[timeline.length - 1].end)}`;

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
        factsSlot={
          // "Scaler classes" and "Next class" show only while Scaler is on (design spec 5).
          <Suspense fallback={<Facts facts={[READINESS_FACT]} />}>
            <HomeFacts />
          </Suspense>
        }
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

const READINESS_FACT = { label: "Readiness review", value: <Countdown /> };

async function HomeFacts() {
  const sections = await mySections();
  return (
    <Facts
      facts={[
        ...(sections.scaler
          ? [
              { label: "Scaler classes", value: CLASS_SCHEDULE_LABEL },
              { label: "Next class", value: <NextClass /> },
            ]
          : []),
        READINESS_FACT,
      ]}
    />
  );
}

/** The three Roadmap tiles and Courses always show; the others only while their section is on. */
const ALWAYS_TILES = new Set(["milestones", "learning", "resources", "courses"]);

async function HomeContent() {
  // One clock reading per request (getNowMs), so the phase and this week's line agree across
  // midnight. Both follow the person's time zone (M5c).
  const [progress, readOnly, settings, nowMs, added, revisionDue, tour, planToday] = await Promise.all([
    getProgress(),
    isReadOnly(),
    mySettings(),
    getNowMs(),
    getPublishedContent(),
    getMyRevisionDue(),
    getMyTour(),
    getMyPlanToday(),
  ]);
  const today = dateIn(nowMs, settings.timeZone);
  const { sections } = settings;
  // The phase panel shows the current timeline entry; certification phases only while Certifications is on.
  const model = dashboardModel(trackerContent, progress, today, settings.timeZone, added, { stages: STAGES, courses: COURSES, certs: sections.certs });
  // This week's line: the Insights page's numbers, from the same progress rows and hidden-section rule.
  const week = weekGlance(progress, settings, nowMs, added.ids);
  const tiles = model.tiles.filter((t) => ALWAYS_TILES.has(t.key) || sections[t.key as keyof typeof sections]);
  // Stars in shown sections and published admin items only (design spec 12.11); null hides the card.
  const starred = starredCard(listMarkableItems(trackerContent, COURSES, sections, LABS, added), progress);
  // The first-visit banner shows (lib/banners.ts pageBanners): the plan's one-line "Plan your week"
  // waits until it has gone (design spec 15.10, question 10).
  const firstVisit = !readOnly && !model.hasProgress;
  const planResources = planToday && !planToday.empty ? planResourceTicks(planToday.today, trackerContent, progress, today, added, settings.timeZone) : {};
  // The welcome tour (M11, design spec 14): opens over Home once its data is in; its banners' buttons.
  return (
    <HomeTour view={tour}>
      <BannerArea
        banners={pageBanners({ readOnly, isHome: true, hasProgress: model.hasProgress, offPrompt: offSectionsPrompt(sections), tourBanner: tour.showTourBanner })}
      />
      <StatTiles tiles={tiles} />
      <InsightsLink done={week.done} streak={week.currentStreak} goal={week.goal} />
      <NowPanel now={model.now} showScaler={sections.scaler} />
      {/* Only while the weekly plan is on (design spec 15.10): the card, or one line when nothing is planned. */}
      {planToday && (planToday.empty ? !firstVisit && <PlanYourWeekLink /> : <PlanTodayCard card={planToday} readOnly={readOnly} resources={planResources} />)}
      {/* Only while the learning log is on and a topic is due (design spec 13.11). */}
      {revisionDue && <RevisionDueCard due={revisionDue} />}
      {starred && <StarredCard card={starred} />}
    </HomeTour>
  );
}
