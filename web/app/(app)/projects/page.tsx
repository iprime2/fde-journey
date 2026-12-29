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
import { PROJECTS_DESCRIPTION, SEARCH_PLACEHOLDERS } from "@/content/page-copy";
import { trackerContent } from "@/content/tracker-data";
import { filterFromRecord } from "@/lib/filter";
import { PHASE_LIST_ATTR } from "@/lib/open-state";
import { getProgress } from "@/lib/data";
import { isReadOnly } from "@/lib/mode";
import { cardRowIndex, defaultOpenCard, filterEntries, projectsView } from "@/lib/views";
import { Banner } from "@/components/Banner";
import { hiddenSectionBanner } from "@/components/nav/navData";

export const metadata: Metadata = { title: "Projects" };

export default function ProjectsPage({ searchParams }: PageProps<"/projects">) {
  return (
    <>
      <PageHeader title="Projects" description={PROJECTS_DESCRIPTION} />
      <PageBanners />
      <Suspense fallback={<ListSkeleton toolbar="two-rows" />}>
        <ProjectsContent searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function ProjectsContent({ searchParams }: Pick<PageProps<"/projects">, "searchParams">) {
  // Hidden by the user: an info banner; a locked Scaler: not found (design spec 5, v0.6).
  const hidden = await hiddenSectionBanner("projects");
  const [sp, progress, readOnly] = await Promise.all([searchParams, getProgress(), isReadOnly()]);
  const cards = projectsView(trackerContent, progress);
  return (
    <FilterProvider path="/projects" entries={filterEntries(cards)} initial={filterFromRecord(sp)}>
      {hidden && (
        <Banner tone={hidden.tone} action={hidden.action}>
          {hidden.text}
        </Banner>
      )}
      <CardOpenProvider page="projects" members={cards.map((card) => card.key)} defaults={defaultOpenCard(cards)}>
        <Toolbar placeholder={SEARCH_PLACEHOLDERS.projects} sticky action={<CardMasterButton />} />
        <div className="grid gap-3" {...{ [PHASE_LIST_ATTR]: "" }}>
          {cards.map((card) => (
            <SectionCard key={card.key} card={card} readOnly={readOnly} />
          ))}
          <FilterEmpty />
        </div>
        {/* Home's Starred card and Insights' In progress card link to /projects#item-…: open the card and scroll there once the cards are in (design spec 12.11). */}
        <ScrollToHash path="/projects" cards="projects" cardRows={cardRowIndex(cards)} />
      </CardOpenProvider>
    </FilterProvider>
  );
}
