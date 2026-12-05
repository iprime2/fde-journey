// /admin/content/{id} (content.manage): edit, publish, hide or unhide one item. An unknown id is
// not found. Design spec 11.4.
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ContentForm } from "@/components/admin/ContentForm";
import { ContentFrame } from "@/components/admin/ContentFrame";
import { NoticeProvider } from "@/components/notices";
import { ContentFormSkeleton } from "@/components/Skeleton";
import { getPublishedContent } from "@/lib/content";
import { getItemForAdmin, getPickerData } from "@/lib/content-db";
import { formPickers, resourcePosition, taskRef } from "@/lib/content-tasks";
import { requirePermission } from "@/lib/session";
import { getTodayIst } from "@/lib/today";

export const metadata: Metadata = { title: "Edit content · Admin" };

// The app's first route with a dynamic segment. The app frame reads the pathname (usePathname)
// outside any Suspense boundary, and an item id isn't known at build time, so this page may block
// on navigation (its server render) instead of showing a prerendered shell first. Fine for an admin
// form that waits for its item anyway.
export const instant = false;

export default function EditContentPage({ params }: PageProps<"/admin/content/[id]">) {
  return (
    <NoticeProvider>
      <ContentFrame title="Edit content">
        <Suspense fallback={<ContentFormSkeleton />}>
          <EditContent params={params} />
        </Suspense>
      </ContentFrame>
    </NoticeProvider>
  );
}

async function EditContent({ params }: Pick<PageProps<"/admin/content/[id]">, "params">) {
  await requirePermission("content.manage", { onDenied: "not-found" });
  const { id } = await params;
  // Ids are letters, digits and "-" only (isContentItemId), so the segment is used as it comes: a
  // malformed one such as "%" simply finds nothing (decoding it would throw).
  const item = await getItemForAdmin(id);
  if (!item) notFound();
  const [picker, today, published] = await Promise.all([getPickerData(), getTodayIst(), getPublishedContent()]);
  const { weeks, groups } = formPickers(picker, today, item);
  const fixedTask = item.kind === "resource" && item.taskId ? taskRef(item.taskId) : null;
  const previewIndex = item.kind === "resource" && item.taskId ? resourcePosition(item, picker, published) : null;
  return <ContentForm item={item} weeks={weeks} groups={groups} fixedTask={fixedTask} previewIndex={previewIndex} todayIso={today} />;
}
