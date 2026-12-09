import type { Metadata } from "next";
import { Fragment, Suspense } from "react";
import { NextClass } from "@/components/clock";
import { FilterEmpty, FilterGroupLabel } from "@/components/filter/Filtered";
import { FilterProvider } from "@/components/filter/FilterProvider";
import { Toolbar } from "@/components/filter/Toolbar";
import { PageBanners } from "@/components/PageBanners";
import { PageHeader } from "@/components/PageHeader";
import { ScrollToHash } from "@/components/ScrollToHash";
import { ModuleCard } from "@/components/SectionCards";
import { ListSkeleton } from "@/components/Skeleton";
import { SCALER_DESCRIPTION, SEARCH_PLACEHOLDERS } from "@/content/page-copy";
import { CLASS_SCHEDULE_LABEL } from "@/content/schedule";
import { trackerContent } from "@/content/tracker-data";
import { filterFromRecord } from "@/lib/filter";
import { getProgress } from "@/lib/data";
import { isReadOnly } from "@/lib/mode";
import { filterEntries, scalerView } from "@/lib/views";
import { Banner } from "@/components/Banner";
import { hiddenSectionBanner } from "@/components/nav/navData";

export const metadata: Metadata = { title: "Scaler course" };

export default function ScalerPage({ searchParams }: PageProps<"/scaler">) {
  return (
    <>
      <PageHeader
        title="Scaler course"
        description={SCALER_DESCRIPTION}
        facts={[
          { label: "Classes", value: CLASS_SCHEDULE_LABEL },
          { label: "Next class", value: <NextClass /> },
        ]}
      />
      <PageBanners />
      <Suspense fallback={<ListSkeleton />}>
        <ScalerContent searchParams={searchParams} />
      </Suspense>
    </>
  );
}

const GROUPS = [
  { kind: "core", label: "Core modules" },
  { kind: "elective", label: "Elective modules" },
] as const;

async function ScalerContent({ searchParams }: Pick<PageProps<"/scaler">, "searchParams">) {
  // Hidden by the user: an info banner; a locked Scaler: not found (design spec 5, v0.6).
  const hidden = await hiddenSectionBanner("scaler");
  const [sp, progress, readOnly] = await Promise.all([searchParams, getProgress(), isReadOnly()]);
  const cards = scalerView(trackerContent, progress);
  const current = cards.find((m) => m.isCurrent)?.n ?? cards[0].n;
  return (
    <FilterProvider path="/scaler" entries={filterEntries(cards)} initial={filterFromRecord(sp)}>
      {hidden && (
        <Banner tone={hidden.tone} action={hidden.action}>
          {hidden.text}
        </Banner>
      )}
      <Toolbar placeholder={SEARCH_PLACEHOLDERS.scaler} />
      <div className="grid gap-3">
        {GROUPS.map((g) => (
          <Fragment key={g.kind}>
            <FilterGroupLabel group={g.kind}>{g.label}</FilterGroupLabel>
            {cards
              .filter((m) => m.kind === g.kind)
              .map((m) => (
                <ModuleCard key={m.key} card={m} currentModule={current} readOnly={readOnly} />
              ))}
          </Fragment>
        ))}
        <FilterEmpty />
      </div>
      {/* Home's Starred card and Insights' In progress card link to /scaler#item-…: scroll there once the cards are in (design spec 12.11); a class in a closed module opens it first. */}
      <ScrollToHash path="/scaler" />
    </FilterProvider>
  );
}
