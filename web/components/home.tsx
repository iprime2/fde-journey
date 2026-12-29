// Home below its Today card (TodayCard.tsx): the summary tiles, the Insights line, the current-phase
// panel (design spec 4, StatTile and NowPanel) and Starred. Server Components.
import Link from "next/link";
import { Fragment, useId } from "react";
import { homeWeekLine } from "@/lib/insights-view";
import type { StarredCard as StarredCardModel } from "@/lib/marks";
import type { NowModel, TileModel } from "@/lib/summary";
import { percent } from "@/lib/summary";
import { COUNT_NOUN } from "@/lib/timeline";
import type { WeeklyGoal } from "@/lib/weekly-goal";
import { CARD_STYLES, CardHead, cardTone } from "./Card";
import { NextClass } from "./clock";
import { cn } from "./cn";
import { ChartColumnIcon } from "./icons";
import { MarkEntry } from "./MarkEntry";
import { NameWithCode, ProgressBar, StatusChip } from "./ui";

export function StatTile({ tile }: { tile: TileModel }) {
  return (
    <Link
      href={tile.href}
      className="flex min-w-0 flex-col gap-1 rounded-lg border border-line bg-surface px-4 py-3.5 hover:border-line-strong motion-safe:transition-[color,background-color,border-color] motion-safe:duration-150"
    >
      <span className="type-num-lg">
        <span aria-hidden="true">{tile.value}</span>
        <span className="sr-only">{tile.valueLabel},</span>
      </span>
      <span className="type-small text-muted">{tile.label}</span>
      {/* At the bottom of the tile, so the bars in a row line up when a label wraps (v0.7). */}
      <div className="mt-auto pt-1.5">
        <ProgressBar percent={tile.percent} />
      </div>
    </Link>
  );
}

/**
 * Grids by tile count (design spec 5, "Tile grid by count", v0.7). Home has 4 to 7 tiles: the three
 * Roadmap tiles and Courses always show. With an odd count the first tile (roadmap milestones)
 * spans two columns, so every row fills; with an even count nothing spans.
 * - 7 (the owner): 2 columns, 4 from 768 px; 1 + 2 + 2 + 2, then 3 + 4. One row of 7 from 1536 px,
 *   where nothing spans (M35, design spec 30.5).
 * - 6: 2 by 3, then 3 by 2 from 768 px.
 * - 5 (new users): 2 columns, 3 from 768 px; 1 + 2 + 2, then 2 + 3.
 * - 4: 2 by 2, one row from 1280 px.
 * Any other count gets the 6-tile grid. The Home skeleton uses the same helpers.
 */
const TILE_GRID: Record<number, string> = {
  4: "grid-cols-2 xl:grid-cols-4",
  5: "grid-cols-2 md:grid-cols-3",
  6: "grid-cols-2 md:grid-cols-3",
  7: "grid-cols-2 md:grid-cols-4 2xl:grid-cols-7",
};

/** The grid columns for `count` tiles (the `ul`). */
export function tileGridClass(count: number): string {
  return TILE_GRID[count] ?? TILE_GRID[6];
}

/** The span of tile `i` of `count`: the first tile spans two columns when the count is odd. */
export function tileSpanClass(count: number, i: number): string | undefined {
  if (i !== 0 || count % 2 === 0 || !(count in TILE_GRID)) return undefined;
  return count === 7 ? "col-span-2 2xl:col-span-1" : "col-span-2";
}

export function StatTiles({ tiles }: { tiles: TileModel[] }) {
  return (
    <section aria-label="Summary">
      <ul className={cn("grid gap-3", tileGridClass(tiles.length))}>
        {tiles.map((t, i) => (
          <li key={t.key} className={cn("grid", tileSpanClass(tiles.length, i))}>
            <StatTile tile={t} />
          </li>
        ))}
      </ul>
    </section>
  );
}

const KICKER = "type-label text-muted";

/**
 * The current phase, and beside it from md the Scaler module while that section is on (design spec
 * 30.2; one column without it). `nextClass`: the "Next class" line, on days without a class.
 */
export function NowPanel({ now, showScaler = true, nextClass }: { now: NowModel; showScaler?: boolean; nextClass: { title: string | null } | null }) {
  const { phase, module } = now;
  const titleId = useId();
  return (
    <section aria-labelledby={titleId} className={cn(CARD_STYLES, "grid gap-5 p-4", showScaler && "md:grid-cols-2")}>
      <div className="grid min-w-0 content-start gap-2">
        <p className={KICKER}>Roadmap · {phase.range}</p>
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
          <h2 id={titleId} className="type-title [overflow-wrap:anywhere]">
            <NameWithCode name={phase.label} />
          </h2>
          <StatusChip chip={phase.chip} />
        </div>
        <p className="type-num text-muted">
          {phase.done}/{phase.total} {phase.total === 1 ? COUNT_NOUN[phase.kind].one : COUNT_NOUN[phase.kind].many} done
        </p>
        {/* When it was finished (M28, design spec 25): the Roadmap card's own words. */}
        {phase.completion && <p className="type-num text-muted">{phase.completion}</p>}
        <ProgressBar percent={percent(phase)} />
      </div>
      {showScaler && (
        <div className="grid min-w-0 content-start gap-2">
          <p className={KICKER}>Scaler · Module {module.n}</p>
          <p>
            {module.title}: {module.sub}
          </p>
          <p className="type-num text-muted">
            {module.done}/{module.total} classes
          </p>
          {nextClass && (
            <p className="type-small text-muted">
              Next class: <NextClass dated />
              {nextClass.title && ` · ${nextClass.title}`}
            </p>
          )}
        </div>
      )}
    </section>
  );
}

/**
 * One line between the tiles and the NowPanel (design spec 10.7): "This week: 5 done · 3-week
 * streak  Insights →", a single link to /insights. With a weekly goal (M5b, 10.10.5): "This week:
 * 5 of 8 done · 3-week streak", and "· goal met ·" once it's reached. The same numbers as the
 * Insights tiles.
 */
export function InsightsLink({ done, streak, goal }: { done: number; streak: number; goal: WeeklyGoal }) {
  return (
    <Link href="/insights" className="group type-small -my-2 flex min-h-11 w-fit max-w-full flex-wrap items-center gap-x-2 rounded-sm">
      <ChartColumnIcon size={18} className="flex-none text-accent" />
      <span className="font-medium text-ink group-hover:text-accent motion-safe:transition-[color] motion-safe:duration-150">
        {homeWeekLine(done, goal, streak).map((part, i) =>
          part.num ? (
            <span key={i} className="type-num">
              {part.text}
            </span>
          ) : (
            <Fragment key={i}>{part.text}</Fragment>
          ),
        )}
      </span>
      <span className="text-accent">
        <span className="underline underline-offset-2">Insights</span> <span aria-hidden="true">→</span>
      </span>
    </Link>
  );
}

/**
 * Home's "Starred" card (design spec 12.11), after the NowPanel; the page leaves it out when
 * nothing in a shown section is starred, or Today lists it all (30.2). Up to 8 entries, open items
 * first, then done ones; when some aren't shown, one link per section to its Starred filter. Read-only: the item's page acts on it.
 */
export function StarredCard({ card }: { card: StarredCardModel }) {
  const titleId = useId();
  const { entries, total, done, pages } = card;
  return (
    <section aria-labelledby={titleId} className={CARD_STYLES}>
      <CardHead className={cardTone()} titleId={titleId} title="Starred" sub="Open items first, then done ones." done={done} total={total} />
      <div className="border-t border-line px-4 pt-3 pb-4">
        {/* From md two columns, filled row by row. */}
        <ul className="-mt-1 grid gap-x-6 gap-y-1 md:grid-cols-2">
          {entries.map((e) => (
            <MarkEntry key={e.id} href={e.href} title={e.title} done={e.done}>
              {/* A certification's "(CODE)" never breaks inside; the state follows in words. */}
              <NameWithCode name={e.homePlace} />
              {e.place.slice(e.homePlace.length)}
            </MarkEntry>
          ))}
        </ul>
        {total > entries.length && (
          <p className="type-small mt-2 max-w-[34em] text-muted">
            <span className="type-num">{entries.length}</span> of <span className="type-num">{total}</span> shown. All starred:{" "}
            {pages.map((p, i) => (
              <Fragment key={p.page}>
                {i > 0 && <span aria-hidden="true"> · </span>}
                <Link href={p.href} className="font-semibold whitespace-nowrap text-accent underline underline-offset-2">
                  {p.label} <span className="type-num">{p.count}</span>
                  <span className="sr-only"> starred</span>
                </Link>
              </Fragment>
            ))}
          </p>
        )}
      </div>
    </section>
  );
}
