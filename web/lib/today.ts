// Server-only: the current time, and today's date in India Standard Time or in the signed-in
// person's time zone (M5c), read at request time.
import { connection } from "next/server";
import { cache } from "react";
import { dateIn, istDate } from "./dates";
import { getMyTimeZone } from "./settings";
import type { TimeZone } from "./time-zone";

/**
 * The current time at request time (epoch ms), for "Today", "Yesterday" and the like. Waits for the
 * incoming request (Cache Components never prerender the current time). Read ONCE per request
 * (React cache): every caller in one request, getTodayIst() and getInsights() included, sees the same
 * instant, so two parts of a page can't disagree across midnight IST. Callers sit inside a
 * <Suspense> boundary.
 */
export const getNowMs = cache(async (): Promise<number> => {
  await connection();
  return Date.now();
});

/**
 * Today's date in IST, "YYYY-MM-DD", from the request's one clock reading (getNowMs). For what is
 * India's by nature, the same for everyone: Admin pages and the content an admin dates.
 */
export async function getTodayIst(): Promise<string> {
  return istDate(await getNowMs());
}

/**
 * The signed-in person's today (M5c): their time zone and today's date in it, "YYYY-MM-DD", from the
 * request's one clock reading. Redirects as requireUser() does. For every page about their own journey.
 */
export async function getMyToday(): Promise<{ today: string; timeZone: TimeZone }> {
  const [nowMs, timeZone] = await Promise.all([getNowMs(), getMyTimeZone()]);
  return { today: dateIn(nowMs, timeZone), timeZone };
}
