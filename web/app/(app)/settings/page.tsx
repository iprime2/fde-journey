// /settings (design spec 5): sections, the Scaler access code, the weekly goal (M5b, 10.10.2), the
// time zone (M5c, 10.11.2), notifications on this device (M6b, 11.13), your data (download and Claude export keys), help (the
// welcome tour, M11, 14.7) and deleting the account. Every active user. The content column is 640 px, left
// in the page's column: switch rows across the full width would put each label far from its switch.
import type { Metadata } from "next";
import { headers } from "next/headers";
import { Suspense } from "react";
import { NoticeBanners, NoticeProvider } from "@/components/notices";
import { PageHeader } from "@/components/PageHeader";
import { DeleteAccountCard, ExportKeysCard, YourDataCard } from "@/components/settings/DataCards";
import { PushCard } from "@/components/settings/PushCard";
import { SectionSettings } from "@/components/settings/SectionSettings";
import { TimeZoneCard } from "@/components/settings/TimeZoneCard";
import { WeeklyGoalCard } from "@/components/settings/WeeklyGoalCard";
import { CardsSkeleton } from "@/components/Skeleton";
import { getMyPushState } from "@/lib/push";
import { getMyExportKeys, getMySettings, getMyTour } from "@/lib/settings";
import { HelpCard } from "@/components/settings/HelpCard";
import { timeZoneOptions } from "@/lib/time-zone";
import { getNowMs } from "@/lib/today";

export const metadata: Metadata = { title: "Settings" };

export default function SettingsPage() {
  return (
    <NoticeProvider>
      <div className="grid w-full max-w-[640px] gap-5 lg:gap-6">
        <PageHeader title="Settings" description="Choose your sections, weekly goal, time zone and notifications, download your data or delete your account." />
        <NoticeBanners />
        <Suspense fallback={<CardsSkeleton cards={2} rows={4} />}>
          <SettingsContent />
        </Suspense>
      </div>
    </NoticeProvider>
  );
}

async function SettingsContent() {
  const [settings, keys, push, address, tour] = await Promise.all([getMySettings(), getMyExportKeys(), getMyPushState(), exportAddress(), getMyTour()]);
  const nowMs = await getNowMs();
  return (
    <>
      <SectionSettings initial={settings.sections} scalerUnlocked={settings.scalerUnlocked} />
      <WeeklyGoalCard initial={settings.weeklyGoal} />
      <TimeZoneCard initial={settings.timeZone} options={timeZoneOptions(nowMs, settings.timeZone)} />
      <PushCard initial={push} />
      <YourDataCard />
      <ExportKeysCard initial={keys} nowMs={nowMs} address={address} />
      {/* M11 (design spec 14.7): replays the welcome tour. */}
      <HelpCard content={{ sections: tour.sections, logOn: tour.logOn, canExport: tour.canExport }} />
      <DeleteAccountCard canDelete={settings.canDeleteAccount} githubLogin={settings.githubLogin} />
    </>
  );
}

/**
 * The Claude export endpoint's full address, shown on the export keys card: from BETTER_AUTH_URL
 * (the app's public address) when set, otherwise from the request's host.
 */
async function exportAddress(): Promise<string> {
  // Read the request first, so nothing here is worked out at build time.
  const h = await headers();
  const base = process.env.BETTER_AUTH_URL?.trim();
  if (base) {
    try {
      return new URL("/api/export", base).toString();
    } catch {
      // Falls back to the request's host.
    }
  }
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost";
  const proto = h.get("x-forwarded-proto") ?? (/^(localhost|127\.0\.0\.1)(:|$)/.test(host) ? "http" : "https");
  return `${proto}://${host}/api/export`;
}
