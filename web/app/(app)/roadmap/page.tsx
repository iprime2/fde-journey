import type { Metadata } from "next";
import { Suspense } from "react";
import { FilterEmpty } from "@/components/filter/Filtered";
import { FilterProvider } from "@/components/filter/FilterProvider";
import { Toolbar } from "@/components/filter/Toolbar";
import { PageBanners } from "@/components/PageBanners";
import { PageHeader } from "@/components/PageHeader";
import { CardOpenProvider } from "@/components/CardOpenProvider";
import { CardMasterButton } from "@/components/CardMasterButton";
import { ScrollToHash } from "@/components/ScrollToHash";
import { PhaseSectionCard } from "@/components/SectionCards";
import { ListSkeleton } from "@/components/Skeleton";
import { ROADMAP_DESCRIPTION, ROADMAP_FILTER_LABEL, SEARCH_PLACEHOLDERS } from "@/content/page-copy";
import { COURSES } from "@/content/courses";
import { LABS } from "@/content/labs";
import { STAGES } from "@/content/stages";
import { trackerContent } from "@/content/tracker-data";
import { filterFromRecord } from "@/lib/filter";
import { PHASE_LIST_ATTR } from "@/lib/open-state";
import { getPublishedContent } from "@/lib/content";
import { getProgress, getStarted } from "@/lib/data";
import { isReadOnly } from "@/lib/mode";
import { getMyToday } from "@/lib/today";
import { mySections } from "@/components/nav/navData";
import { ROADMAP_TAG_OPTIONS, defaultOpenPhases, filterEntries, movedResourceIndex, roadmapView, stageRowIndex } from "@/lib/views";

export const metadata: Metadata = { title: "Roadmap" };

/** The page filter's tags: "Labs only" (M16b, design spec 18.5), kept in the URL as ?tag=lab. */
const TAGS = ROADMAP_TAG_OPTIONS.map((o) => o.value).filter(Boolean);
const TAG_FILTER = { label: ROADMAP_FILTER_LABEL, options: ROADMAP_TAG_OPTIONS };

export default function RoadmapPage({ searchParams }: PageProps<"/roadmap">) {
  return (
    <>
      <PageHeader title="Roadmap" description={ROADMAP_DESCRIPTION} />
      <PageBanners />
      <Suspense fallback={<ListSkeleton toolbar="two-rows" />}>
        <RoadmapContent searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function RoadmapContent({ searchParams }: Pick<PageProps<"/roadmap">, "searchParams">) {
  // Published admin items (M6a) follow the code items: one cached query per request.
  // "This phase", "This week" and "New" follow the person's today, in their time zone (M5c).
  // The certification and badge phases (M23, design spec 23.4): certification phases only while the
  // person's Certifications section is on; badge phases always (Courses & badges has no switch).
  const [sp, progress, started, { today, timeZone }, readOnly, added, sections] = await Promise.all([
    searchParams,
    getProgress(),
    getStarted(),
    getMyToday(),
    isReadOnly(),
    getPublishedContent(),
    mySections(),
  ]);
  const stages = { stages: STAGES, courses: COURSES, certs: sections.certs };
  const cards = roadmapView(trackerContent, progress, today, LABS, added, timeZone, stages, started);
  // Each card opens and closes (M22, design spec 22.2); on a first visit only the current one (a
  // numbered, certification or badge phase, M23) is open, worked out here from the person's today
  // so the server and the first browser render agree.
  return (
    <FilterProvider path="/roadmap" entries={filterEntries(cards)} initial={filterFromRecord(sp, TAGS)} tags={TAGS}>
      <CardOpenProvider page="roadmap" members={cards.map((card) => card.key)} defaults={defaultOpenPhases(trackerContent, progress, today, stages)}>
        <Toolbar placeholder={SEARCH_PLACEHOLDERS.roadmap} tagFilter={TAG_FILTER} sticky action={<CardMasterButton />} />
        <div className="grid gap-3" {...{ [PHASE_LIST_ATTR]: "" }}>
          {cards.map((card) => (
            <PhaseSectionCard key={card.key} card={card} readOnly={readOnly} today={today} />
          ))}
          <FilterEmpty />
        </div>
        {/* "Up next" on Home links to /roadmap#item-…: scroll there once the cards are in. Every row */}
        {/* is in a card, which opens first (M22); a certification step or badge (#item-c1-4, #item-cr17) */}
        {/* is placed by the stage index (M23). A link to a retired id opens nothing. */}
        <ScrollToHash path="/roadmap" cards="roadmap" cardRows={stageRowIndex(cards)} movedResources={movedResourceIndex(cards)} retired={trackerContent.retired} />
      </CardOpenProvider>
    </FilterProvider>
  );
}
