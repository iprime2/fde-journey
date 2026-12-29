// Loading placeholders (design spec 4, Skeleton): sunk blocks shaped like the content.
import { cardTone } from "./Card";
import { cn } from "./cn";
import { tileGridClass, tileSpanClass } from "./home";
import { StillLoading } from "./StillLoading";

const BLOCK = "rounded-sm bg-sunk motion-safe:animate-skeleton";

function Block({ className, style }: { className: string; style?: React.CSSProperties }) {
  return <div className={cn(BLOCK, className)} style={style} />;
}

function Wrapper({ children }: { children: React.ReactNode }) {
  return (
    <div aria-busy="true" className="grid gap-3">
      <span className="sr-only">Loading</span>
      {children}
      <StillLoading />
    </div>
  );
}

function CardSkeleton() {
  return (
    <div className="rounded-lg border border-line bg-surface">
      <div className={cn("grid gap-2 px-4 py-3.5", cardTone())}>
        <Block className="h-5 w-1/2" />
        <Block className="h-3.5 w-1/4" />
      </div>
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="flex items-center gap-3 border-t border-line px-4 py-3">
          <Block className="size-5 shrink-0" />
          <Block className="h-4 flex-1" />
        </div>
      ))}
    </div>
  );
}

/**
 * Toolbar block and three cards of four rows. `leadCard` (Courses & badges, M14) draws the Claude
 * FDE path card first, closed as on a first visit (M34). `toolbar="two-rows"` (the pages whose cards
 * open, M22 and M34, design spec 22.4 and 29.5) draws their toolbar as it renders: two 44 px rows below 768 px, one from 768 px,
 * in the same padded band with its divider, so the first phase head doesn't jump when the content
 * streams in. The skeleton isn't sticky.
 */
export function ListSkeleton({ leadCard = false, toolbar = "one-row" }: { leadCard?: boolean; toolbar?: "one-row" | "two-rows" }) {
  return (
    <Wrapper>
      {leadCard && (
        <div className="rounded-lg border border-line bg-surface">
          <div className={cn("flex min-h-14 items-center px-4", cardTone(true))}>
            <Block className="h-5 w-1/3" />
          </div>
        </div>
      )}
      {toolbar === "two-rows" ? (
        // The band's padding, pulled-up margin and divider, plus room below: the real toolbar is 20 px
        // (24 px from lg) above the cards, the page column's gap; this grid's gap is 12 px.
        <div className="-mt-2 mb-2 grid gap-2 border-b border-line py-2 lg:-mt-3 lg:mb-3 lg:py-3">
          <Block className="h-11 w-full" />
          <Block className="h-11 w-full md:hidden" />
        </div>
      ) : (
        <Block className="h-11 w-full" />
      )}
      <CardSkeleton />
      <CardSkeleton />
      <CardSkeleton />
    </Wrapper>
  );
}

/**
 * Today with one group of three rows (design spec 30.4), seven tiles in the 7-tile layout (the owner's
 * Home; design spec 4, Skeleton, v0.7), the Insights line and the current-phase panel. The tile count
 * depends on the person's sections, which load with the tiles, so the skeleton draws the most common
 * case, from the same grid helpers as StatTiles.
 */
const SKELETON_TILES = 7;

export function HomeSkeleton() {
  return (
    <Wrapper>
      <div className={SKELETON_CARD}>
        <div className={cn("flex h-[52px] items-center justify-between px-4", cardTone())}>
          <Block className="h-5 w-16" />
          <Block className="h-3.5 w-20" />
        </div>
        <div className="flex h-9 items-center px-4">
          <Block className="h-3 w-40" />
        </div>
        {[0, 1, 2].map((i) => (
          <div key={i} className="flex h-[53px] items-center gap-4 border-t border-line px-4">
            <Block className="size-5 shrink-0" />
            <Block className="h-4 w-3/5" />
          </div>
        ))}
      </div>
      <div className={cn("grid gap-3", tileGridClass(SKELETON_TILES))}>
        {Array.from({ length: SKELETON_TILES }, (_, i) => (
          <div key={i} className={cn("grid gap-2 rounded-lg border border-line bg-surface px-4 py-3.5", tileSpanClass(SKELETON_TILES, i))}>
            <Block className="h-7 w-16" />
            <Block className="h-3.5 w-3/4" />
            <Block className="h-1.5 w-full" />
          </div>
        ))}
      </div>
      {/* The Insights link line (design spec 10.7). */}
      <div className="flex h-11 items-center">
        <Block className="h-3.5 w-2/5" />
      </div>
      <div className={cn(SKELETON_CARD, "grid gap-5 p-4 md:grid-cols-2")}>
        {[0, 1].map((i) => (
          <div key={i} className="grid content-start gap-2">
            <Block className="h-3 w-2/5" />
            <Block className="h-5 w-3/4" />
            <Block className="h-3.5 w-1/4" />
            <Block className={cn("w-full", i === 0 ? "h-1.5" : "h-3.5")} />
          </div>
        ))}
      </div>
    </Wrapper>
  );
}

/** Settings and admin pages: `cards` plain cards (no toolbar). */
export function CardsSkeleton({ cards = 2, rows = 3 }: { cards?: number; rows?: number }) {
  return (
    <Wrapper>
      {Array.from({ length: cards }, (_, c) => (
        <div key={c} className="rounded-lg border border-line bg-surface">
          <div className="grid gap-2 px-4 py-3.5">
            <Block className="h-5 w-1/3" />
            <Block className="h-3.5 w-2/3" />
          </div>
          {Array.from({ length: rows }, (_, i) => (
            <div key={i} className="flex items-center gap-3 border-t border-line px-4 py-4">
              <Block className="h-4 flex-1" />
              <Block className="h-6 w-11 shrink-0" />
            </div>
          ))}
        </div>
      ))}
    </Wrapper>
  );
}

/** A card's head: a 20 px line at 33% and a 14 px line at 66% (design spec 10.2). */
function HeadBlocks() {
  return (
    <div className="grid gap-2 px-4 py-3.5">
      <Block className="h-5 w-1/3" />
      <Block className="h-3.5 w-2/3" />
    </div>
  );
}

const SKELETON_CARD = "rounded-lg border border-line bg-surface";
/** Bar heights of the weekly chart's skeleton, as % of the plot (design spec 10.2 B). */
const SKELETON_BARS = [35, 55, 45, 70, 60, 85, 50, 65, 90, 60, 75, 40];

/**
 * Insights (design spec 10.6): the blocks of 10.2 in page order at their real sizes, with Current
 * phase and This month side by side from xl, the two charts from 2xl, and the Certifications card (on for most people).
 */
export function InsightsSkeleton() {
  return (
    <Wrapper>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className={cn("grid content-start gap-2 rounded-lg border border-line bg-surface px-4 py-3.5", i === 0 && "col-span-2 md:col-span-1")}>
            <Block className="h-7 w-12" />
            <Block className="h-3.5 w-3/4" />
            {/* The "This week" tile's goal row or "Set a weekly goal" link (M5b, spec 10.10.3). */}
            {i === 0 && <Block className="h-3.5 w-3/5" />}
          </div>
        ))}
      </div>
      <Block className="h-3.5 w-4/5" />
      <div className="grid gap-3 2xl:grid-cols-2">
        <div className={SKELETON_CARD}>
          <HeadBlocks />
          <div className="grid gap-3 px-4 pb-4">
            <div className="grid h-40 grid-cols-12 items-end md:h-50">
              {SKELETON_BARS.map((h, i) => (
                <div key={i} className="flex h-full items-end justify-center">
                  <Block className="w-3/5" style={{ height: `${h}%` }} />
                </div>
              ))}
            </div>
            <Block className="h-3.5 w-1/2" />
          </div>
        </div>
        <div className={SKELETON_CARD}>
          <HeadBlocks />
          <div className="grid gap-3 px-4 pb-4">
            <Block className="h-3.5 w-3/5" />
            <Block className="ml-8 aspect-[26/7] w-full max-w-[488px]" />
            <Block className="h-3.5 w-2/5" />
          </div>
        </div>
      </div>
      {/* In progress (M9, design spec 12.8): head blocks at 25% and 60%, then three lines. */}
      <div className={SKELETON_CARD}>
        <div className="grid gap-2 px-4 py-3.5">
          <Block className="h-5 w-1/4" />
          <Block className="h-3.5 w-3/5" />
        </div>
        <div className="grid gap-3 px-4 pb-4">
          <Block className="h-3.5 w-[70%]" />
          <Block className="h-3.5 w-[55%]" />
          <Block className="h-3.5 w-[65%]" />
        </div>
      </div>
      <div className="grid gap-3 xl:grid-cols-2">
        <div className={SKELETON_CARD}>
          <HeadBlocks />
          <div className="grid gap-3 px-4 pb-4">
            <Block className="h-1.5 w-full" />
            <Block className="h-3.5 w-2/3" />
            <Block className="h-3.5 w-1/2" />
          </div>
        </div>
        <div className={SKELETON_CARD}>
          <HeadBlocks />
          <div className="grid grid-cols-2 gap-3 px-4 pb-4">
            {[0, 1].map((i) => (
              <div key={i} className="grid gap-2">
                <Block className="h-7 w-8" />
                <Block className="h-3.5 w-3/4" />
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className={SKELETON_CARD}>
        <HeadBlocks />
        <div className="grid xl:grid-cols-2 xl:gap-x-6">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="grid gap-2 border-t border-line px-4 py-3">
              <Block className="h-4 w-2/3" />
              <Block className="h-1.5 w-full" />
            </div>
          ))}
        </div>
      </div>
    </Wrapper>
  );
}

/** Notifications (design spec 11.6): a card with five rows, each a 20 px circle and two bars. */
export function NotificationsSkeleton() {
  return (
    <Wrapper>
      <div className={SKELETON_CARD}>
        <HeadBlocks />
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={i} className="grid grid-cols-[20px_minmax(0,1fr)] gap-3 border-t border-line px-4 py-3">
            <Block className="size-5 rounded-full" />
            <div className="grid gap-2">
              <Block className="h-4 w-4/5" />
              <Block className="h-3.5 w-1/4" />
            </div>
          </div>
        ))}
      </div>
    </Wrapper>
  );
}

/** Admin Content list (design spec 11.3): the button, the toolbar and five 56 px rows (120 px cards below 1280 px). */
export function ContentListSkeleton() {
  return (
    <Wrapper>
      <div className="flex flex-wrap gap-2">
        <Block className="h-11 w-36" />
        <Block className="h-11 w-32" />
      </div>
      <div className="flex gap-2">
        <Block className="h-11 w-32" />
        <Block className="h-11 w-40" />
      </div>
      <div className={cn(SKELETON_CARD, "hidden xl:block")}>
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={i} className="flex h-14 items-center gap-3 border-t border-line px-3 first:border-t-0">
            <Block className="h-4 flex-1" />
            <Block className="h-4 w-24" />
            <Block className="h-6 w-20" />
          </div>
        ))}
      </div>
      <div className="grid gap-3 xl:hidden">
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={i} className={cn(SKELETON_CARD, "grid h-[120px] content-start gap-2 px-4 py-3.5")}>
            <Block className="h-4 w-3/4" />
            <Block className="h-3.5 w-1/3" />
            <Block className="mt-2 h-3.5 w-1/2" />
          </div>
        ))}
      </div>
    </Wrapper>
  );
}

/** Admin add and edit page (design spec 11.4): the three cards in the 640 px column. */
export function ContentFormSkeleton() {
  return (
    <Wrapper>
      {[3, 5, 2].map((rows, c) => (
        <div key={c} className={SKELETON_CARD}>
          <HeadBlocks />
          <div className="grid gap-4 px-4 pb-4">
            {Array.from({ length: rows }, (_, i) => (
              <div key={i} className="grid gap-2">
                <Block className="h-4 w-24" />
                <Block className="h-11 w-full" />
              </div>
            ))}
          </div>
        </div>
      ))}
    </Wrapper>
  );
}

/**
 * /suggest (design spec 11.14.2, "Page states"): the form card (a 20 by 120 px bar, three 44 px
 * radio rows, three 44 px field blocks, a 120 px block, a 44 by 170 px button) and the list card
 * with three 72 px rows.
 */
export function SuggestSkeleton() {
  return (
    <Wrapper>
      <div className={SKELETON_CARD}>
        <div className="px-4 py-3.5">
          <Block className="h-5 w-[120px]" />
        </div>
        <div className="grid gap-4 px-4 pb-4">
          <div className="grid gap-1">
            {[0, 1, 2].map((i) => (
              <div key={i} className="flex h-11 items-center gap-3">
                <Block className="size-5 shrink-0 rounded-full" />
                <Block className="h-4 w-1/3" />
              </div>
            ))}
          </div>
          {[0, 1, 2].map((i) => (
            <Block key={i} className="h-11 w-full" />
          ))}
          <Block className="h-[120px] w-full" />
          <Block className="h-11 w-[170px]" />
        </div>
      </div>
      <div className={SKELETON_CARD}>
        <HeadBlocks />
        {[0, 1, 2].map((i) => (
          <div key={i} className="grid h-[72px] content-center gap-2 border-t border-line px-4">
            <Block className="h-4 w-2/3" />
            <Block className="h-3.5 w-1/3" />
          </div>
        ))}
      </div>
    </Wrapper>
  );
}

/** Admin Suggestions (design spec 11.14.4): two 220 px cards under the "Waiting" heading. */
export function SuggestionsSkeleton() {
  return (
    <Wrapper>
      <Block className="h-6 w-28" />
      {[0, 1].map((i) => (
        <div key={i} className={cn(SKELETON_CARD, "grid h-[220px] content-start gap-2 px-4 py-3.5")}>
          <Block className="h-4 w-3/4" />
          <Block className="h-3.5 w-1/2" />
          <Block className="mt-2 h-3.5 w-2/3" />
          <Block className="mt-2 h-3.5 w-full" />
          <Block className="h-3.5 w-5/6" />
          <Block className="mt-3 h-9 w-48" />
        </div>
      ))}
    </Wrapper>
  );
}

/**
 * /jobs (design spec 11.15.3, "Skeleton"): the due line (20 by 260 px), the facts (16 by 300 px),
 * the "Add application" button (44 by 190 px), the toolbar, then a card with four 96 px rows.
 */
export function JobsSkeleton() {
  return (
    <Wrapper>
      <div className="grid gap-2">
        <Block className="h-5 w-[260px] max-w-full" />
        <Block className="h-4 w-[300px] max-w-full" />
      </div>
      <Block className="h-11 w-[190px]" />
      <Block className="h-11 w-full" />
      <div className={SKELETON_CARD}>
        <HeadBlocks />
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="grid h-24 content-center gap-2 border-t border-line px-4">
            <Block className="h-4 w-1/3" />
            <Block className="h-3.5 w-1/2" />
            <Block className="h-11 w-40" />
          </div>
        ))}
      </div>
    </Wrapper>
  );
}

/**
 * /jobs/{id} (design spec 11.15.6, "Page states"): the h1 (32 by 280 px), the facts (16 by 200
 * px), a card with the stage block, a card with two field blocks, a card with five field blocks
 * and a 160 px block, and the 44 by 160 px button.
 */
export function JobSkeleton() {
  return (
    <Wrapper>
      <div className="grid gap-2">
        <Block className="h-8 w-[280px] max-w-full" />
        <Block className="h-4 w-[200px] max-w-full" />
      </div>
      {[1, 2, 5].map((fields, c) => (
        <div key={c} className={SKELETON_CARD}>
          <div className="px-4 py-3.5">
            <Block className="h-5 w-1/3" />
          </div>
          <div className="grid gap-4 px-4 pb-4">
            {Array.from({ length: fields }, (_, i) => (
              <Block key={i} className="h-11 w-full" />
            ))}
            {fields === 5 && <Block className="h-40 w-full" />}
          </div>
        </div>
      ))}
      <Block className="h-11 w-40" />
    </Wrapper>
  );
}

/**
 * /log (design spec 13.3, "Skeleton"; the PageHeader is already there): a 16 by 320 px bar (facts),
 * a 20 by 260 px bar (focus), a 44 by 140 px block (the button), the toolbar block, then two cards
 * of three 88 px rows.
 */
export function LogSkeleton() {
  return (
    <Wrapper>
      <div className="grid gap-2">
        <Block className="h-4 w-[320px] max-w-full" />
        <Block className="h-5 w-[260px] max-w-full" />
      </div>
      <Block className="h-11 w-[140px]" />
      <Block className="h-11 w-full" />
      {[0, 1].map((c) => (
        <div key={c} className={SKELETON_CARD}>
          <HeadBlocks />
          {[0, 1, 2].map((i) => (
            <div key={i} className="grid h-[88px] content-center gap-2 border-t border-line px-4">
              <Block className="h-4 w-1/3" />
              <Block className="h-3.5 w-1/4" />
            </div>
          ))}
        </div>
      ))}
    </Wrapper>
  );
}

/**
 * /log/{id} (design spec 13.9, "Page states"): the h1 (32 by 280 px), two facts bars, a card with
 * a 44 px block, a card with five 44 px blocks and a 160 px block, a 44 by 160 px button, and a card
 * with three 40 px rows.
 */
export function TopicSkeleton() {
  return (
    <Wrapper>
      <div className="grid gap-2">
        <Block className="h-8 w-[280px] max-w-full" />
        <Block className="h-4 w-[240px] max-w-full" />
        <Block className="h-4 w-[160px] max-w-full" />
      </div>
      {[1, 5].map((fields, c) => (
        <div key={c} className={SKELETON_CARD}>
          <div className="px-4 py-3.5">
            <Block className="h-5 w-1/3" />
          </div>
          <div className="grid gap-4 px-4 pb-4">
            {Array.from({ length: fields }, (_, i) => (
              <Block key={i} className="h-11 w-full" />
            ))}
            {fields === 5 && <Block className="h-40 w-full" />}
          </div>
        </div>
      ))}
      <Block className="h-11 w-40" />
      <div className={SKELETON_CARD}>
        <HeadBlocks />
        {[0, 1, 2].map((i) => (
          <div key={i} className="flex h-10 items-center border-t border-line px-4">
            <Block className="h-4 w-1/2" />
          </div>
        ))}
      </div>
    </Wrapper>
  );
}

/**
 * /plan (design spec 15.12): the week bar (a 12 by 80 px kicker, a 22 by 160 px range, a 44 by
 * 280 px block for the week links, a 16 by 220 px counts line), a 44 by 170 px "Plan something",
 * then one 180 px card and three day cards, 56 px below md and 120 px from md.
 */
export function PlanSkeleton() {
  return (
    <Wrapper>
      <div className="grid gap-2">
        <Block className="h-3 w-20" />
        <Block className="h-[22px] w-40" />
        <Block className="h-11 w-[280px] max-w-full" />
        <Block className="h-4 w-[220px] max-w-full" />
      </div>
      <Block className="h-11 w-[170px]" />
      <div className="h-[180px] rounded-lg border border-line bg-surface" />
      {[0, 1, 2].map((i) => (
        <div key={i} className="h-14 rounded-lg border border-line bg-surface md:h-[120px]" />
      ))}
    </Wrapper>
  );
}
