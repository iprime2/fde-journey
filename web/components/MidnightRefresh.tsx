"use client";

// "This phase", "This week", the current phase on Home, Insights and the "New" chips depend on
// today's date in the person's time zone (M5c). When a tab stays open past midnight there, refresh
// the page data so they move on. Timers can sleep with the tab, so also check whenever the tab
// becomes visible again. Until the person's zone has arrived, India's midnight (the default).
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { dateIn, msUntilNextMidnightIn } from "@/lib/dates";
import { DEFAULT_TIME_ZONE } from "@/lib/time-zone";
import { useUserTimeZone } from "./UserTimeZone";

/** A second after midnight, so the server is sure to see the new date. */
const MARGIN_MS = 1_000;

export function MidnightRefresh() {
  const router = useRouter();
  const zone = useUserTimeZone() ?? DEFAULT_TIME_ZONE;
  useEffect(() => {
    let today = dateIn(Date.now(), zone);
    let timer: number | undefined;
    const checkDate = () => {
      const now = dateIn(Date.now(), zone);
      if (now === today) return;
      today = now;
      router.refresh();
    };
    const schedule = () => {
      timer = window.setTimeout(() => {
        checkDate();
        schedule();
      }, msUntilNextMidnightIn(Date.now(), zone) + MARGIN_MS);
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
