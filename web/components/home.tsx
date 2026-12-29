// Home: summary tiles and the current-phase panel (design spec 4, StatTile and NowPanel).
// Server Components.
import Link from "next/link";
import { Fragment, useId } from "react";
import { homeWeekLine } from "@/lib/insights-view";
import { LOG_COPY, homeLinkName, moreDueText, topicDueLine } from "@/lib/log-view";
import type { StarredCard as StarredCardModel } from "@/lib/marks";
import type { RevisionDue } from "@/lib/my-log";
import type { NowModel, TileModel } from "@/lib/summary";
import { percent } from "@/lib/summary";
import { ALL_DONE_LINE, COUNT_NOUN } from "@/lib/timeline";
import type { WeeklyGoal } from "@/lib/weekly-goal";
import { CARD_STYLES, CardHead, cardTone } from "./Card";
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
 * - 7 (the owner): 2 columns, 4 from 768 px; 1 + 2 + 2 + 2, then 3 + 4.
 * - 6: 2 by 3, then 3 by 2 from 768 px.
 * - 5 (new users): 2 columns, 3 from 768 px; 1 + 2 + 2, then 2 + 3.
 * - 4: 2 by 2, one row from 1280 px.
 * Any other count gets the 6-tile grid. The Home skeleton uses the same helpers.
 */
const TILE_GRID: Record<number, string> = {
  4: "grid-cols-2 xl:grid-cols-4",
  5: "grid-cols-2 md:grid-cols-3",
  6: "grid-cols-2 md:grid-cols-3",
  7: "grid-cols-2 md:grid-cols-4",
};

/** The grid columns for `count` tiles (the `ul`). */
export function tileGridClass(count: number): string {
  return TILE_GRID[count] ?? TILE_GRID[6];
}

/** The span of tile `i` of `count`: the first tile spans two columns when the count is odd. */
export function tileSpanClass(count: number, i: number): string | undefined {
  return i === 0 && count % 2 === 1 && count in TILE_GRID ? "col-span-2" : undefined;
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

/** `showScaler`: the Scaler part shows only while that section is on (design spec 5). */
export function NowPanel({ now, showScaler = true }: { now: NowModel; showScaler?: boolean }) {
  const { phase, module, upNext, optionalNext } = now;
  const titleId = useId();
  return (
    <section
      aria-labelledby={titleId}
      className={cn(CARD_STYLES, "grid gap-5 p-4 md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]")}
    >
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
        {showScaler && (
          <>
            <p className={cn(KICKER, "mt-2")}>Scaler · Module {module.n}</p>
            <p>
              {module.title}: {module.sub}
            </p>
            <p className="type-small text-muted">
              <span className="type-num">
                {module.done}/{module.total} classes
              </span>
              {module.nextClass && ` · next: ${module.nextClass}`}
            </p>
          </>
        )}
      </div>
      <div className="min-w-0">
        <h3 className={KICKER}>Up next this phase</h3>
        {upNext.length > 0 ? (
          <ul className="mt-2 grid gap-1">
            {upNext.map((t) => (
              <li key={t.id}>
                <Link
                  href={`/roadmap#item-${t.id}`}
                  className="flex min-h-11 items-start gap-2 rounded-sm py-2.5 hover:text-accent"
                >
                  <span aria-hidden="true" className="font-mono text-accent">
                    →
                  </span>
                  <span className="min-w-0 [overflow-wrap:anywhere]">
                    {t.title}
                    {/* M9 (design spec 12.11): which of the next three are already started. */}
                    {t.inProgress && <span className="type-small text-muted"> · In progress</span>}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="type-num mt-2 text-muted">{ALL_DONE_LINE[phase.kind]}</p>
        )}
        {/* Only once everything required is complete (M29, design spec 26). */}
        {optionalNext && (
          <Link href={optionalNext.href} className="mt-1 flex min-h-11 items-start gap-2 rounded-sm py-2.5 hover:text-accent">
            <span aria-hidden="true" className="font-mono text-accent">
              →
            </span>
            <span className="min-w-0 [overflow-wrap:anywhere]">Optional next: {optionalNext.label}</span>
          </Link>
        )}
      </div>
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
 * nothing in a shown section is starred. Up to 8 entries, open items first, then done ones; past
 * that, one link per section to its Starred filter. Read-only: the item's page acts on it.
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

const DUE_TONES = { danger: "font-medium text-danger", strong: "font-medium text-ink", muted: "text-muted" } as const;

/**
 * Home's "Revision due" card (design spec 13.11), after the NowPanel and before Starred; the page
 * leaves it out unless the learning log is on and a topic is due today or overdue. Up to three
 * topics in the /log order (most overdue first), then "and 2 more · Go to Learning log".
 */
export function RevisionDueCard({ due }: { due: RevisionDue }) {
  const titleId = useId();
  return (
    <section aria-labelledby={titleId} className={CARD_STYLES}>
      <div className={cn("flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3.5", cardTone())}>
        <div className="min-w-0 flex-[1_1_220px]">
          <h2 id={titleId} className="type-title">
            {LOG_COPY.homeTitle}
          </h2>
          <p className="type-small max-w-[44em] text-muted">{LOG_COPY.homeSub}</p>
        </div>
        <span className="type-num self-start whitespace-nowrap text-muted">
          <span aria-hidden="true">{due.total}</span>
          <span className="sr-only"> due</span>
        </span>
      </div>
      <div className="border-t border-line px-4 pt-3 pb-4">
        {/* From md two columns, filled row by row. */}
        <ul className="-mt-1 grid gap-x-6 gap-y-1 md:grid-cols-2">
          {due.topics.map((t) => {
            const line = topicDueLine(t, due.today);
            return (
              <li key={t.id} className="min-w-0">
                <Link href={`/log/${t.id}`} className="group flex min-h-11 items-start gap-2 rounded-sm py-2.5">
                  <span aria-hidden="true" className="grid h-[23px] w-4 flex-none place-items-center font-mono text-accent">
                    →
                  </span>
                  <span className="grid min-w-0">
                    <span className="type-body font-medium text-ink [overflow-wrap:anywhere] group-hover:text-accent motion-safe:transition-[color] motion-safe:duration-150">
                      {t.name}
                    </span>
                    <span className={cn("type-small", DUE_TONES[line.tone])}>{line.text}</span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
        <p className="type-small mt-1 text-muted">
          {moreDueText(due.total, due.topics.length)}
          <Link href={LOG_COPY.homeHref} aria-label={homeLinkName(due.total)} className="inline-flex min-h-11 items-center font-semibold text-accent underline underline-offset-2">
            {LOG_COPY.homeLink}
          </Link>
        </p>
      </div>
    </section>
  );
}
