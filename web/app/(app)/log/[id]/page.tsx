// /log/{id} (M10, design spec 13.9): one of the person's learning topics, with its Revision card,
// the full form, the revision history and Delete. Scoped to the session user: an unknown, malformed
// or another person's id shows the in-app not-found page (it never says whether the id exists). The
// page's <title> never names the topic: tab titles show while sharing a screen, and browser history
// syncs them.
//
// The column is 640 px, left in the 960 px column, as /jobs/{id}. `[id]` is read on the server and
// the editor is keyed by it, so going from one topic to another while Next keeps the page mounted
// starts a fresh form.
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BackLink } from "@/components/BackLink";
import { TopicEditor } from "@/components/log/TopicEditor";
import { hiddenSectionBanner } from "@/components/nav/navData";
import { NoticeProvider } from "@/components/notices";
import { TopicSkeleton } from "@/components/Skeleton";
import { LOG_COPY } from "@/lib/log-view";
import { getMyLinkableItems, getMyTopic } from "@/lib/my-log";
import { getMyToday } from "@/lib/today";

export const metadata: Metadata = { title: LOG_COPY.topicPageTitle };

// A dynamic segment, as /jobs/{id}: a topic's id isn't known at build time, so this page may block
// on navigation (its server render) instead of showing a prerendered shell first.
export const instant = false;

export default function TopicPage({ params }: PageProps<"/log/[id]">) {
  return (
    <NoticeProvider>
      <div className="grid w-full max-w-[640px] gap-5 lg:gap-6">
        {/* 4 px above the h1, as on the other pages with a back link. */}
        <div className="-mb-4 lg:-mb-5">
          <BackLink href="/log" label={LOG_COPY.back} />
        </div>
        <Suspense fallback={<TopicSkeleton />}>
          <TopicContent params={params} />
        </Suspense>
      </div>
    </NoticeProvider>
  );
}

async function TopicContent({ params }: Pick<PageProps<"/log/[id]">, "params">) {
  const { id } = await params;
  // Ids are uuids (isLogId); anything else, such as "%", simply finds nothing.
  const topic = await getMyTopic(id);
  if (!topic) notFound();
  const [hidden, { today }, items] = await Promise.all([hiddenSectionBanner("log"), getMyToday(), getMyLinkableItems()]);
  return <TopicEditor key={topic.id} topic={topic} today={today} items={items} hidden={hidden} />;
}
