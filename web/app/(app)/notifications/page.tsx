// /notifications (M6a, design spec 11.6): new readings and learning resources, newest first. Every
// signed-in user. The header renders at once; the list streams in. Opening the page marks
// everything as seen, from the list's client effect (never during this render, which a prefetch
// could trigger). Errors fall to the route group's error card.
import type { Metadata } from "next";
import { Suspense } from "react";
import { EmptyBox } from "@/components/admin/ResponsiveTable";
import { NotificationList } from "@/components/notifications/NotificationList";
import { PageBanners } from "@/components/PageBanners";
import { PageHeader } from "@/components/PageHeader";
import { NotificationsSkeleton } from "@/components/Skeleton";
import { notificationDay } from "@/lib/content-view";
import { getNotifications } from "@/lib/notifications";
import { getMyToday } from "@/lib/today";

export const metadata: Metadata = { title: "Notifications" };

const DESCRIPTION = "New readings and learning resources, newest first. Opening this page marks them all as seen.";

export default function NotificationsPage() {
  return (
    <>
      <PageHeader title="Notifications" description={DESCRIPTION} />
      <PageBanners />
      <Suspense fallback={<NotificationsSkeleton />}>
        <NotificationsContent />
      </Suspense>
    </>
  );
}

async function NotificationsContent() {
  // "Today" and "Yesterday" in the person's time zone (M5c).
  const [view, { today, timeZone }] = await Promise.all([getNotifications(), getMyToday()]);
  if (view.items.length === 0) return <EmptyBox>Nothing new yet.</EmptyBox>;
  return (
    <NotificationList
      items={view.items.map((n) => ({
        id: n.id,
        kind: n.kind === "resource" ? "resource" : "reading",
        text: n.text,
        href: n.href,
        createdAt: n.createdAt,
        day: notificationDay(n.createdAt, today, timeZone),
        unread: n.unread,
      }))}
    />
  );
}
