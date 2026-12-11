"use client";

// "This phase", "This week", the current phase on Home, Insights and the "New" chips depend on
// today's date in the person's time zone (M5c); Admin pages ("Today", sign-ups this week) still
// count days in IST. When a tab stays open past either midnight, refresh the page data so they move
// on. Timers can sleep with the tab, so also check whenever the tab becomes visible again. Until the
// person's zone has arrived, it is India's (the default), so there is one midnight to wait for.
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { dateIn, msUntilNextMidnightIn } from "@/lib/dates";
import type { TimeZone } from "@/lib/time-zone";
import { DEFAULT_TIME_ZONE } from "@/lib/time-zone";
import { lastRefreshedAt, markRefreshed } from "./refreshStamp";
import { useUserTimeZone } from "./UserTimeZone";

/** A second after midnight, so the server is sure to see the new date. */
const MARGIN_MS = 1_000;

/** The zones whose midnights refresh the page: the person's, and IST for Admin pages. */
const zonesFor = (zone: TimeZone): TimeZone[] => (zone === DEFAULT_TIME_ZONE ? [zone] : [zone, DEFAULT_TIME_ZONE]);
/** Today in each of the zones, as one string to compare. */
const todayKey = (zones: TimeZone[], ms: number) => zones.map((z) => dateIn(ms, z)).join(" ");

export function MidnightRefresh() {
  const router = useRouter();
  const zone = useUserTimeZone() ?? DEFAULT_TIME_ZONE;
  useEffect(() => {
    const zones = zonesFor(zone);
    let today = todayKey(zones, Date.now());
    let timer: number | undefined;
    const checkDate = () => {
      const now = todayKey(zones, Date.now());
      if (now === today) return;
      today = now;
      // The quiet refresh on return (PageFreshness) may already have asked since midnight: coming
      // back to the tab fires both. One refresh is enough.
      if (todayKey(zones, lastRefreshedAt()) === now) return;
      markRefreshed(Date.now());
      router.refresh();
    };
    const schedule = () => {
      timer = window.setTimeout(() => {
        checkDate();
        schedule();
      }, Math.min(...zones.map((z) => msUntilNextMidnightIn(Date.now(), z))) + MARGIN_MS);
    };
    const onVisible = () => {
      if (document.visibilityState === "visible") checkDate();
    };
    schedule();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [router, zone]);
  return null;
}
