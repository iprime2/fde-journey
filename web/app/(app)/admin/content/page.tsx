// /admin/content (content.manage): every paper, book and learning resource added from the app,
// newest first, with Status and Kind filters. Design spec 11.3; scope in docs/M6-DESIGN.md.
import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { ContentListView } from "@/components/admin/ContentListView";
import { NoticeBanners, NoticeProvider } from "@/components/notices";
import { ContentListSkeleton } from "@/components/Skeleton";
import { CONTENT_KIND_FILTERS, CONTENT_STATUS_FILTERS, type ContentKindFilter, type ContentStatusFilter, listItemsForAdmin } from "@/lib/content-db";
import { CONTENT_HEADER_LINE } from "@/lib/admin-tabs";
import { adminTaskRefs } from "@/lib/content-tasks";
import { requirePermission } from "@/lib/session";
import { waitingSuggestions } from "../suggestion-count";

export const metadata: Metadata = { title: "Content · Admin" };

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

export default function ContentPage({ searchParams }: PageProps<"/admin/content">) {
  return (
    <NoticeProvider>
      <AdminHeader title="Content" description={CONTENT_HEADER_LINE} />
      <NoticeBanners />
      <Suspense fallback={<ContentListSkeleton />}>
        <ContentList searchParams={searchParams} />
      </Suspense>
    </NoticeProvider>
  );
}

async function ContentList({ searchParams }: Pick<PageProps<"/admin/content">, "searchParams">) {
  await requirePermission("content.manage", { onDenied: "not-found" });
  const sp = await searchParams;
  const rawStatus = first(sp.status);
  const rawKind = first(sp.kind);
  const status: ContentStatusFilter = (CONTENT_STATUS_FILTERS as readonly string[]).includes(rawStatus) ? (rawStatus as ContentStatusFilter) : "all";
  const kind: ContentKindFilter = (CONTENT_KIND_FILTERS as readonly string[]).includes(rawKind) ? (rawKind as ContentKindFilter) : "all";
  const [page, suggestions] = await Promise.all([listItemsForAdmin({ status, kind }), waitingSuggestions()]);
  return <ContentListView page={page} status={status} kind={kind} tasks={adminTaskRefs()} suggestions={suggestions} />;
}
