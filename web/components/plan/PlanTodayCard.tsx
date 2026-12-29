// Home's "This week's plan" card (design spec 15.10), after the NowPanel and before "Revision due".
// Server Component; the ticks are client parts (PlanRowShell), and PlanTodayGone handles a task
// removed elsewhere. Today's entries, up to three (not done first), each tickable as on /plan;
// "3 of 7 planned done this week."; "Go to Weekly plan".
// With nothing planned this week the page shows PlanYourWeekLink instead (not on a first visit).
import Link from "next/link";
import { useId } from "react";
import type { PlanTodayCard as PlanTodayCardModel } from "@/lib/plan";
import { PLAN_COPY, homeLinkName, homeMore, homeSub, homeTodayKicker } from "@/lib/plan-view";
import type { ResourceTick } from "@/lib/views";
import { CARD_STYLES, cardTone } from "../Card";
import { cn } from "../cn";
import { CalendarCheckIcon } from "../icons";
import { PlanTodayGone } from "./PlanTodayGone";
import { EntryRow } from "./rows";

export function PlanTodayCard({ card, readOnly, resources }: { card: PlanTodayCardModel; readOnly: boolean; resources: Record<string, ResourceTick[]> }) {
  const titleId = useId();
  return (
    <section aria-labelledby={titleId} className={CARD_STYLES}>
      <div className={cn("px-4 py-3.5", cardTone())}>
        <h2 id={titleId} className="type-title">
          {PLAN_COPY.homeTitle}
        </h2>
        <p className="type-small max-w-[44em] text-muted">{homeSub(card.done, card.planned)}</p>
      </div>
      <div className="border-t border-line pt-3 pb-2">
        <p className="type-label px-4 text-muted">{homeTodayKicker(card.date)}</p>
        <PlanTodayGone
          foot={
            <p className="type-small px-4 text-muted">
              {homeMore(card.more)}
              <Link
                href="/plan"
                aria-label={homeLinkName(card.done, card.planned)}
                className="inline-flex min-h-11 items-center font-semibold text-accent underline underline-offset-2"
              >
                {PLAN_COPY.homeLink}
              </Link>
            </p>
          }
        >
          {card.today.length > 0 ? (
            // From md two columns, filled row by row; each row keeps the ItemRow grid.
            <ul className="mt-1 grid md:grid-cols-2 md:gap-x-6">
              {card.today.map((e) => (
                <EntryRow
                  key={e.id}
                  entry={e}
                  readOnly={readOnly}
                  currentWeek={card.week}
                  resources={e.itemId ? resources[e.itemId] : undefined}
                  domId={`plan-today-${e.id}`}
                  className="md:grid-cols-[44px_minmax(0,1fr)]"
                />
              ))}
            </ul>
          ) : (
            <p className="type-small px-4 pt-1 text-muted">{PLAN_COPY.homeNothingToday}</p>
          )}
        </PlanTodayGone>
      </div>
    </section>
  );
}

/** The one line when nothing is planned this week (design spec 15.10): "Plan your week →", styled as the Insights line. */
export function PlanYourWeekLink() {
  return (
    <Link href="/plan" className="group type-small -my-2 flex min-h-11 w-fit max-w-full items-center gap-x-2 rounded-sm">
      <CalendarCheckIcon size={18} className="flex-none text-accent" />
      <span className="font-medium text-ink group-hover:text-accent motion-safe:transition-[color] motion-safe:duration-150">{PLAN_COPY.planYourWeek}</span>
      <span aria-hidden="true" className="text-accent">
        →
      </span>
    </Link>
  );
}
