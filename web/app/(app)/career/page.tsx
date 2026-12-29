import type { Metadata } from "next";
import { Suspense } from "react";
import { FilterEmpty } from "@/components/filter/Filtered";
import { FilterProvider } from "@/components/filter/FilterProvider";
import { Toolbar } from "@/components/filter/Toolbar";
import { PageBanners } from "@/components/PageBanners";
import { PageHeader } from "@/components/PageHeader";
import { ScrollToHash } from "@/components/ScrollToHash";
import { JournalCard, PlainSectionCard } from "@/components/SectionCards";
import { ListSkeleton } from "@/components/Skeleton";
import { SEARCH_PLACEHOLDERS } from "@/content/page-copy";
import { trackerContent } from "@/content/tracker-data";
import { filterFromRecord } from "@/lib/filter";
import { getProgress } from "@/lib/data";
import { isReadOnly } from "@/lib/mode";
import { JOURNAL_SUB, careerView, filterEntries, journalEntry } from "@/lib/views";
import { Banner } from "@/components/Banner";
import { hiddenSectionBanner } from "@/components/nav/navData";

export const metadata: Metadata = { title: "Career" };

export default function CareerPage({ searchParams }: PageProps<"/career">) {
  return (
    <>
      <PageHeader title="Career" />
      <PageBanners />
      <Suspense fallback={<ListSkeleton />}>
        <CareerContent searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function CareerContent({ searchParams }: Pick<PageProps<"/career">, "searchParams">) {
  // Hidden by the user: an info banner; a locked Scaler: not found (design spec 5, v0.6).
  const hidden = await hiddenSectionBanner("career");
  const [sp, progress, readOnly] = await Promise.all([searchParams, getProgress(), isReadOnly()]);
  const { milestones, journalNote } = careerView(trackerContent, progress);
  const entries = [...filterEntries([milestones]), journalEntry(journalNote)];
  return (
    <FilterProvider path="/career" entries={entries} initial={filterFromRecord(sp)}>
      {hidden && (
        <Banner tone={hidden.tone} action={hidden.action}>
          {hidden.text}
        </Banner>
      )}
      <Toolbar placeholder={SEARCH_PLACEHOLDERS.career} />
      <div className="grid gap-3">
        <PlainSectionCard card={milestones} readOnly={readOnly} />
        <JournalCard note={journalNote} sub={JOURNAL_SUB} readOnly={readOnly} />
        <FilterEmpty />
      </div>
      {/* Home's Starred card and Insights' In progress card link to /career#item-…: scroll there once the cards are in (design spec 12.11). */}
      <ScrollToHash path="/career" />
    </FilterProvider>
  );
}
