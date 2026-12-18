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
import { CERTS_DESCRIPTION, SEARCH_PLACEHOLDERS } from "@/content/page-copy";
import { STAGES } from "@/content/stages";
import { trackerContent } from "@/content/tracker-data";
import { filterFromRecord } from "@/lib/filter";
import { getProgress } from "@/lib/data";
import { isReadOnly } from "@/lib/mode";
import { certsView, filterEntries } from "@/lib/views";
import { Banner } from "@/components/Banner";
import { hiddenSectionBanner } from "@/components/nav/navData";

export const metadata: Metadata = { title: "Certifications" };

export default function CertsPage({ searchParams }: PageProps<"/certs">) {
  return (
    <>
      <PageHeader title="Certifications" description={CERTS_DESCRIPTION} />
      <PageBanners />
      <Suspense fallback={<ListSkeleton />}>
        <CertsContent searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function CertsContent({ searchParams }: Pick<PageProps<"/certs">, "searchParams">) {
  // Hidden by the user: an info banner; a locked Scaler: not found (design spec 5, v0.6).
  const hidden = await hiddenSectionBanner("certs");
  const [sp, progress, readOnly] = await Promise.all([searchParams, getProgress(), isReadOnly()]);
  // Steps in their display order; a certification with a certification phase links to it (M23).
  const cards = certsView(trackerContent, progress, STAGES);
  return (
    <FilterProvider path="/certs" entries={filterEntries(cards)} initial={filterFromRecord(sp)}>
      {hidden && (
        <Banner tone={hidden.tone} action={hidden.action}>
          {hidden.text}
        </Banner>
      )}
      <Toolbar placeholder={SEARCH_PLACEHOLDERS.certs} />
      {/* Two columns only from 1280 px: at 768 and 1024 two columns gave cramped 350 px cards (design spec 3.4). */}
      <div className="grid gap-3 xl:grid-cols-2">
        {cards.map((card) => (
          <SectionCard key={card.key} card={card} readOnly={readOnly} />
        ))}
        <div className="xl:col-span-2 empty:hidden">
          <FilterEmpty />
        </div>
      </div>
      {/* Home's Starred card and Insights' In progress card link to /certs#item-…: scroll there once the cards are in (design spec 12.11). */}
      <ScrollToHash path="/certs" />
    </FilterProvider>
  );
}
