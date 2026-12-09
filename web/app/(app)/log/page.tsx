// /log (M10, design spec 13.3): the person's own learning log. The PageHeader renders at once; the
// person's settings (for the hidden-section banner), their log and the items a topic can link to
// stream in behind one Suspense boundary. "Due tomorrow" becomes "Due today" at the person's
// midnight through the app frame's MidnightRefresh (M5c).
//
// The result banners (the Delete result handed over from a topic's page) use the page's notices; the
// offline, signed-out and save-failed banners come with them (NoticeBanners).
import type { Metadata } from "next";
import { Suspense } from "react";
import { Banner } from "@/components/Banner";
import { LogView } from "@/components/log/LogView";
import { hiddenSectionBanner } from "@/components/nav/navData";
import { NoticeBanners, NoticeProvider } from "@/components/notices";
import { PageHeader } from "@/components/PageHeader";
import { LogSkeleton } from "@/components/Skeleton";
import { LOG_COPY, logFilterFromRecord } from "@/lib/log-view";
import { getMyLinkableItems, getMyLog } from "@/lib/my-log";

export const metadata: Metadata = { title: LOG_COPY.title };

export default function LogPage({ searchParams }: PageProps<"/log">) {
  return (
    <NoticeProvider>
      <PageHeader title={LOG_COPY.title} description={LOG_COPY.description} />
      <NoticeBanners />
      <Suspense fallback={<LogSkeleton />}>
        <LogContent searchParams={searchParams} />
      </Suspense>
    </NoticeProvider>
  );
}

async function LogContent({ searchParams }: Pick<PageProps<"/log">, "searchParams">) {
  // Hidden by the person: the page works, with the info banner (design spec 13.2).
  const hidden = await hiddenSectionBanner("log");
  const [sp, log, items] = await Promise.all([searchParams, getMyLog(), getMyLinkableItems()]);
  return (
    <>
      {hidden && (
        <Banner tone={hidden.tone} action={hidden.action}>
          {hidden.text}
        </Banner>
      )}
      <LogView log={log} items={items} initialFilter={logFilterFromRecord(sp)} />
    </>
  );
}
