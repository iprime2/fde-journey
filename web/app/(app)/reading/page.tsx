import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { CardMasterButton } from "@/components/CardMasterButton";
import { CardOpenProvider } from "@/components/CardOpenProvider";
import { FilterEmpty } from "@/components/filter/Filtered";
import { FilterProvider } from "@/components/filter/FilterProvider";
import { Toolbar } from "@/components/filter/Toolbar";
import { PageBanners } from "@/components/PageBanners";
import { PageHeader } from "@/components/PageHeader";
import { ScrollToHash } from "@/components/ScrollToHash";
import { SectionCard } from "@/components/SectionCards";
import { ListSkeleton } from "@/components/Skeleton";
import { READING_DESCRIPTION, SEARCH_PLACEHOLDERS } from "@/content/page-copy";
import { trackerContent } from "@/content/tracker-data";
import { filterFromRecord } from "@/lib/filter";
import { PHASE_LIST_ATTR } from "@/lib/open-state";
import { getPublishedContent } from "@/lib/content";
import { getProgress } from "@/lib/data";
import { isReadOnly } from "@/lib/mode";
import { getMyToday } from "@/lib/today";
import { cardRowIndex, defaultOpenReading, filterEntries, readingView } from "@/lib/views";
import { Banner } from "@/components/Banner";
import { hiddenSectionBanner } from "@/components/nav/navData";

export const metadata: Metadata = { title: "Reading" };

export default function ReadingPage({ searchParams }: PageProps<"/reading">) {
  return (
    <>
      <PageHeader
        title="Reading"
        description={
          // M6c (design spec 11.14.3): the way to suggest a paper or book, inside the description.
          <>
            {READING_DESCRIPTION} Missing a good one?{" "}
            <Link href="/suggest" className="text-accent underline underline-offset-2">
              Suggest a paper or book
            </Link>
            .
          </>
        }
      />
      <PageBanners />
      <Suspense fallback={<ListSkeleton toolbar="two-rows" />}>
        <ReadingContent searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function ReadingContent({ searchParams }: Pick<PageProps<"/reading">, "searchParams">) {
  // Hidden by the user: an info banner; a locked Scaler: not found (design spec 5, v0.6).
  const hidden = await hiddenSectionBanner("reading");
  // Published admin items (M6a) follow the code items: one cached query per request.
  // "This week" and "New" follow the person's today, in their time zone (M5c).
  const [sp, progress, { today, timeZone }, readOnly, added] = await Promise.all([searchParams, getProgress(), getMyToday(), isReadOnly(), getPublishedContent()]);
  const cards = readingView(trackerContent, progress, today, added, timeZone);
  return (
    <FilterProvider path="/reading" entries={filterEntries(cards)} initial={filterFromRecord(sp)}>
      {hidden && (
        <Banner tone={hidden.tone} action={hidden.action}>
          {hidden.text}
        </Banner>
      )}
      <CardOpenProvider page="reading" members={cards.map((card) => card.key)} defaults={defaultOpenReading(cards)}>
        <Toolbar placeholder={SEARCH_PLACEHOLDERS.reading} sticky action={<CardMasterButton />} />
        <div className="grid gap-3" {...{ [PHASE_LIST_ATTR]: "" }}>
          {cards.map((card) => (
            <SectionCard key={card.key} card={card} readOnly={readOnly} />
          ))}
          <FilterEmpty />
        </div>
        {/* Notifications link to /reading#item-…: open the card and scroll there once the cards are in (design spec 11.5). */}
        <ScrollToHash path="/reading" cards="reading" cardRows={cardRowIndex(cards)} />
      </CardOpenProvider>
    </FilterProvider>
  );
}
