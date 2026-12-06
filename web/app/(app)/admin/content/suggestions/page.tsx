// /admin/content/suggestions (content.manage; M6c, design spec 11.14.4): what learners suggested.
// Waiting first, oldest first, each with "Use as draft" (the prefilled add form) and "Decline";
// then the decided ones, newest decision first, 50 at a time. Withdrawn suggestions aren't listed.
// A static segment, so it wins over /admin/content/[id] (content ids are never "suggestions").
// The full 960 px column: the cards use it from xl.
import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { SuggestionsView } from "@/components/admin/SuggestionsView";
import { BackLink } from "@/components/BackLink";
import { NoticeBanners, NoticeProvider } from "@/components/notices";
import { SuggestionsSkeleton } from "@/components/Skeleton";
import { adminTaskRefs } from "@/lib/content-tasks";
import { requirePermission } from "@/lib/session";
import { SUGGESTIONS_HEADER_LINE } from "@/lib/suggest-view";
import { getSuggestionsForAdmin } from "@/lib/suggestions-admin";

export const metadata: Metadata = { title: "Suggestions · Admin" };

export default function SuggestionsPage() {
  return (
    <NoticeProvider>
      <div className="grid gap-1">
        <BackLink href="/admin/content" label="All content" />
        <AdminHeader title="Suggestions" description={SUGGESTIONS_HEADER_LINE} />
      </div>
      <NoticeBanners />
      <Suspense fallback={<SuggestionsSkeleton />}>
        <SuggestionsContent />
      </Suspense>
    </NoticeProvider>
  );
}

async function SuggestionsContent() {
  await requirePermission("content.manage", { onDenied: "not-found" });
  const list = await getSuggestionsForAdmin();
  return <SuggestionsView list={list} tasks={adminTaskRefs()} />;
}
