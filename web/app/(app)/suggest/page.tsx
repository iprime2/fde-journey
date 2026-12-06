// /suggest (M6c, design spec 11.14.2): suggest a paper, a book or a learning resource for an admin
// to look at, and see what happened to your own suggestions. Every active user, admins included.
// Not in the menu: reached from Reading ("Suggest a paper or book") and each task's resource list
// ("Suggest a resource for this task", which opens it with `?task=` and preselects that task).
// The column is 640 px, left in the 960 px column, as Settings.
//
// `?task=` is read here, on the server, and passed down; the form is keyed by it, so arriving from a
// second task's link starts a fresh form even when Next shows the kept page (never useSearchParams).
import type { Metadata } from "next";
import { Suspense } from "react";
import { BackLink, BackLinkPlaceholder } from "@/components/BackLink";
import { PageBanners } from "@/components/PageBanners";
import { PageHeader } from "@/components/PageHeader";
import { SuggestSkeleton } from "@/components/Skeleton";
import { SuggestView } from "@/components/suggest/SuggestView";
import { roadmapTaskParam, suggestTaskGroups } from "@/lib/content-tasks";
import { getMySuggestions } from "@/lib/my-suggestions";
import { SUGGEST_COPY, suggestBackLink } from "@/lib/suggest-view";
import { getMyToday } from "@/lib/today";

export const metadata: Metadata = { title: "Suggestions" };

type Search = Pick<PageProps<"/suggest">, "searchParams">;

export default function SuggestPage({ searchParams }: PageProps<"/suggest">) {
  return (
    <div className="grid w-full max-w-[640px] gap-5 lg:gap-6">
      <div className="grid gap-1">
        <Suspense fallback={<BackLinkPlaceholder />}>
          <Back searchParams={searchParams} />
        </Suspense>
        <PageHeader title={SUGGEST_COPY.title} description={SUGGEST_COPY.description} />
      </div>
      <PageBanners />
      <Suspense fallback={<SuggestSkeleton />}>
        <SuggestContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

/** "← Roadmap" to the task when opened from one (a valid `?task=`), otherwise "← Reading". */
async function Back({ searchParams }: Search) {
  const back = suggestBackLink(roadmapTaskParam((await searchParams).task));
  return <BackLink href={back.href} label={back.label} />;
}

async function SuggestContent({ searchParams }: Search) {
  const [sp, suggestions, { timeZone }] = await Promise.all([searchParams, getMySuggestions(), getMyToday()]);
  // An unknown or malformed task is ignored: no kind checked (it can only come from an edited address).
  const task = roadmapTaskParam(sp.task);
  return <SuggestView initial={suggestions} groups={suggestTaskGroups()} task={task} timeZone={timeZone} />;
}
