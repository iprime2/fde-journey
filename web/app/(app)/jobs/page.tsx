// /jobs (M8a, design spec 11.15.3): the person's own job applications. The PageHeader renders at
// once; the person's settings (for the hidden-section banner) and their applications stream in
// behind one Suspense boundary. "Due today" becomes "Overdue by 1 day" at the person's midnight
// through the app frame's MidnightRefresh (M5c).
//
// The result banners (the Delete result handed over from an application's page) use the page's
// notices; the offline, signed-out and save-failed banners come with them (NoticeBanners).
import type { Metadata } from "next";
import { Suspense } from "react";
import { Banner } from "@/components/Banner";
import { JobsView } from "@/components/jobs/JobsView";
import { hiddenSectionBanner } from "@/components/nav/navData";
import { NoticeBanners, NoticeProvider } from "@/components/notices";
import { PageHeader } from "@/components/PageHeader";
import { JobsSkeleton } from "@/components/Skeleton";
import { jobsFilterFromRecord, JOBS_COPY } from "@/lib/jobs-view";
import { getMyJobs } from "@/lib/my-jobs";

export const metadata: Metadata = { title: "Jobs" };

export default function JobsPage({ searchParams }: PageProps<"/jobs">) {
  return (
    <NoticeProvider>
      <PageHeader title={JOBS_COPY.title} description={JOBS_COPY.description} />
      <NoticeBanners />
      <Suspense fallback={<JobsSkeleton />}>
        <JobsContent searchParams={searchParams} />
      </Suspense>
    </NoticeProvider>
  );
}

async function JobsContent({ searchParams }: Pick<PageProps<"/jobs">, "searchParams">) {
  // Hidden by the person: the page works, with the info banner (design spec 5 and 11.15.2).
  const hidden = await hiddenSectionBanner("jobs");
  const [sp, overview] = await Promise.all([searchParams, getMyJobs()]);
  return (
    <>
      {hidden && (
        <Banner tone={hidden.tone} action={hidden.action}>
          {hidden.text}
        </Banner>
      )}
      <JobsView overview={overview} initialFilter={jobsFilterFromRecord(sp)} />
    </>
  );
}
