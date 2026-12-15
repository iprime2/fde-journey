import type { Metadata } from "next";
import { Suspense } from "react";
import { FilterEmpty } from "@/components/filter/Filtered";
import { FilterProvider } from "@/components/filter/FilterProvider";
import { Toolbar } from "@/components/filter/Toolbar";
import { PageBanners } from "@/components/PageBanners";
import { PageHeader } from "@/components/PageHeader";
import { ScrollToHash } from "@/components/ScrollToHash";
import { SectionCard } from "@/components/SectionCards";
import { ListSkeleton } from "@/components/Skeleton";
import { ROADMAP_DESCRIPTION, ROADMAP_FILTER_LABEL, SEARCH_PLACEHOLDERS } from "@/content/page-copy";
import { LABS } from "@/content/labs";
import { trackerContent } from "@/content/tracker-data";
import { filterFromRecord } from "@/lib/filter";
import { getPublishedContent } from "@/lib/content";
import { getProgress } from "@/lib/data";
import { isReadOnly } from "@/lib/mode";
import { getMyToday } from "@/lib/today";
import { ROADMAP_TAG_OPTIONS, filterEntries, roadmapView } from "@/lib/views";

export const metadata: Metadata = { title: "Roadmap" };

/** The page filter's tags: "Labs only" (M16b, design spec 18.5), kept in the URL as ?tag=lab. */
const TAGS = ROADMAP_TAG_OPTIONS.map((o) => o.value).filter(Boolean);
const TAG_FILTER = { label: ROADMAP_FILTER_LABEL, options: ROADMAP_TAG_OPTIONS };

export default function RoadmapPage({ searchParams }: PageProps<"/roadmap">) {
  return (
    <>
      <PageHeader title="Roadmap" description={ROADMAP_DESCRIPTION} />
      <PageBanners />
      <Suspense fallback={<ListSkeleton />}>
        <RoadmapContent searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function RoadmapContent({ searchParams }: Pick<PageProps<"/roadmap">, "searchParams">) {
  // Published admin items (M6a) follow the code items: one cached query per request.
  // "This phase", "This week" and "New" follow the person's today, in their time zone (M5c).
  const [sp, progress, { today, timeZone }, readOnly, added] = await Promise.all([searchParams, getProgress(), getMyToday(), isReadOnly(), getPublishedContent()]);
  const cards = roadmapView(trackerContent, progress, today, LABS, added, timeZone);
  return (
    <FilterProvider path="/roadmap" entries={filterEntries(cards)} initial={filterFromRecord(sp, TAGS)} tags={TAGS}>
      <Toolbar placeholder={SEARCH_PLACEHOLDERS.roadmap} tagFilter={TAG_FILTER} />
      <div className="grid gap-3">
        {cards.map((card) => (
          <SectionCard key={card.key} card={card} readOnly={readOnly} />
        ))}
        <FilterEmpty />
      </div>
      {/* "Up next" on Home links to /roadmap#item-…: scroll there once the cards are in. */}
      <ScrollToHash path="/roadmap" />
    </FilterProvider>
  );
}
