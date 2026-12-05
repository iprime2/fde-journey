// /admin/content/new (content.manage): add a paper, a book or a learning resource as a draft, or
// publish it straight away. Design spec 11.4.
import type { Metadata } from "next";
import { Suspense } from "react";
import { ContentForm } from "@/components/admin/ContentForm";
import { ContentFrame } from "@/components/admin/ContentFrame";
import { NoticeProvider } from "@/components/notices";
import { ContentFormSkeleton } from "@/components/Skeleton";
import { formPickers } from "@/lib/content-tasks";
import { getPickerData } from "@/lib/content-db";
import { requirePermission } from "@/lib/session";
import { getTodayIst } from "@/lib/today";

export const metadata: Metadata = { title: "Add content · Admin" };

export default function NewContentPage() {
  return (
    <NoticeProvider>
      <ContentFrame title="Add content">
        <Suspense fallback={<ContentFormSkeleton />}>
          <NewContent />
        </Suspense>
      </ContentFrame>
    </NoticeProvider>
  );
}

async function NewContent() {
  await requirePermission("content.manage", { onDenied: "not-found" });
  const [picker, today] = await Promise.all([getPickerData(), getTodayIst()]);
  const { weeks, groups } = formPickers(picker, today, null);
  return <ContentForm item={null} weeks={weeks} groups={groups} fixedTask={null} previewIndex={null} todayIso={today} />;
}
