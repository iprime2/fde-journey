import type { Metadata } from "next";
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
import { CERTS_DESCRIPTION, SEARCH_PLACEHOLDERS } from "@/content/page-copy";
import { STAGES } from "@/content/stages";
import { trackerContent } from "@/content/tracker-data";
import { filterFromRecord } from "@/lib/filter";
import { PHASE_LIST_ATTR } from "@/lib/open-state";
import { getProgress, getStarted } from "@/lib/data";
import { isReadOnly } from "@/lib/mode";
import { cardRowIndex, certFinished, certsView, defaultOpenCard, filterEntries } from "@/lib/views";
import { Banner } from "@/components/Banner";
import { hiddenSectionBanner } from "@/components/nav/navData";

export const metadata: Metadata = { title: "Certifications" };

export default function CertsPage({ searchParams }: PageProps<"/certs">) {
  return (
    <>
      <PageHeader title="Certifications" description={CERTS_DESCRIPTION} />
      <PageBanners />
      <Suspense fallback={<ListSkeleton toolbar="two-rows" />}>
        <CertsContent searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function CertsContent({ searchParams }: Pick<PageProps<"/certs">, "searchParams">) {
  // Hidden by the user: an info banner; a locked Scaler: not found (design spec 5, v0.6).
  const hidden = await hiddenSectionBanner("certs");
  const [sp, progress, started, readOnly] = await Promise.all([searchParams, getProgress(), getStarted(), isReadOnly()]);
  // Steps in their display order; a certification with a certification phase links to it (M23).
  const cards = certsView(trackerContent, progress, started, STAGES);
  return (
    <FilterProvider path="/certs" entries={filterEntries(cards)} initial={filterFromRecord(sp)}>
      {hidden && (
        <Banner tone={hidden.tone} action={hidden.action}>
          {hidden.text}
        </Banner>
      )}
      <CardOpenProvider page="certs" members={cards.map((card) => card.key)} defaults={defaultOpenCard(cards, certFinished)}>
        <Toolbar placeholder={SEARCH_PLACEHOLDERS.certs} sticky action={<CardMasterButton />} />
        {/* One column at every width, in the order to take them (design spec 29.4). */}
        <div className="grid gap-3" {...{ [PHASE_LIST_ATTR]: "" }}>
          {cards.map((card) => (
            <SectionCard key={card.key} card={card} readOnly={readOnly} />
          ))}
          <FilterEmpty />
        </div>
        {/* Home's Starred card and Insights' In progress card link to /certs#item-…: open the card and scroll there once the cards are in (design spec 12.11). */}
        <ScrollToHash path="/certs" cards="certs" cardRows={cardRowIndex(cards)} />
      </CardOpenProvider>
    </FilterProvider>
  );
}
