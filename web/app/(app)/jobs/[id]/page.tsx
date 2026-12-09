// /jobs/{id} (M8a, design spec 11.15.6): one of the person's applications, with its stage, the full
// form, the stage history and Delete. Scoped to the session user: an unknown, malformed or another
// person's id shows the in-app not-found page (it never says whether the id exists). The page's
// <title> never names the company or role: tab titles show while sharing a screen, and browser
// history syncs them.
//
// The column is 640 px, left in the 960 px column, as Settings. `[id]` is read on the server and the
// editor is keyed by it, so going from one application to another while Next keeps the page mounted
// starts a fresh form.
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BackLink } from "@/components/BackLink";
import { JobEditor } from "@/components/jobs/JobEditor";
import { hiddenSectionBanner } from "@/components/nav/navData";
import { NoticeProvider } from "@/components/notices";
import { JobSkeleton } from "@/components/Skeleton";
import { JOBS_COPY } from "@/lib/jobs-view";
import { getMyJob } from "@/lib/my-jobs";
import { getMyToday } from "@/lib/today";

export const metadata: Metadata = { title: JOBS_COPY.pageTitle };

// A dynamic segment, as /admin/content/{id}: the app frame reads the pathname outside any Suspense
// boundary and an application's id isn't known at build time, so this page may block on navigation
// (its server render) instead of showing a prerendered shell first.
export const instant = false;

export default function JobPage({ params }: PageProps<"/jobs/[id]">) {
  return (
    <NoticeProvider>
      <div className="grid w-full max-w-[640px] gap-5 lg:gap-6">
        {/* 4 px above the h1, as on the other pages with a back link. */}
        <div className="-mb-4 lg:-mb-5">
          <BackLink href="/jobs" label={JOBS_COPY.back} />
        </div>
        <Suspense fallback={<JobSkeleton />}>
          <JobContent params={params} />
        </Suspense>
      </div>
    </NoticeProvider>
  );
}

async function JobContent({ params }: Pick<PageProps<"/jobs/[id]">, "params">) {
  const { id } = await params;
  // Ids are uuids (isJobId); anything else, such as "%", simply finds nothing.
  const job = await getMyJob(id);
  if (!job) notFound();
  const [hidden, { timeZone }] = await Promise.all([hiddenSectionBanner("jobs"), getMyToday()]);
  return <JobEditor key={job.id} job={job} timeZone={timeZone} hidden={hidden} />;
}
