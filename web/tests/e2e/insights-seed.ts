// The made-up Insights history's clock, shared by the Insights and weekly goal specs. The seed
// (scripts/e2e-seed.mjs) writes its own clock next to the main server's test database; tests compare
// it with their own week, so a seed just before Monday 00:00 IST and a run just after still expect
// the right numbers (e2eInsightsExpected(shift)).
import { readFileSync } from "node:fs";
import path from "node:path";
import { e2eInsightsSeedFile, e2eIstDate, e2eIstMonday } from "../../scripts/lib/e2e-data.mjs";
import { test } from "./fixtures";

/** The seed's IST Monday and date, and how many weeks this run is after the seed's week. */
export function seedClock(): { monday: string; today: string; shift: number } {
  const root = path.dirname(test.info().config.configFile ?? path.join(process.cwd(), "playwright.config.ts"));
  const seed = JSON.parse(readFileSync(e2eInsightsSeedFile(path.join(root, ".data", "pglite-e2e")), "utf8")) as { monday: string; today: string };
  const runMonday = e2eIstDate(e2eIstMonday(Date.now(), 0));
  const shift = Math.round((Date.parse(runMonday) - Date.parse(seed.monday)) / (7 * 86_400_000));
  return { ...seed, shift };
}
