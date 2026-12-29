// Home's Today card (M35, design spec 30.3), first on the page: today's class, the next tasks, what is
// planned and what to revise. Server Component; the ticks (PlanRowShell), the class's "on now"
// (ClassState) and a removed entry (TodayGone) are client parts. What shows is lib/today-card.ts.
//
// From md the class and the tasks sit on the left, the plan and the revision on the right; the DOM is
// in the same order as the screen at every width.
import Link from "next/link";
import { useId } from "react";
import { formatWeekdayDate } from "@/lib/dates";
import { LOG_COPY, homeLinkName as logLinkName, topicDueLine } from "@/lib/log-view";
import { PLAN_COPY, homeCount, homeLinkName as planLinkName } from "@/lib/plan-view";
import { TODAY_COPY, type TodayModel } from "@/lib/today-card";
import type { ResourceTick } from "@/lib/views";
import { CARD_STYLES, cardTone } from "./Card";
import { ClassState } from "./clock";
import { cn } from "./cn";
import { GraduationCapIcon } from "./icons";
import { EntryRow, ROW_GRID } from "./plan/rows";
import { TodayGone } from "./TodayGone";

const TEXT_LINK = "text-accent underline underline-offset-2";

export function TodayCard({ today, readOnly, resources }: { today: TodayModel; readOnly: boolean; resources: Record<string, ResourceTick[]> }) {
  const titleId = useId();
  const { scalerClass, upNext, planned, revise, foot } = today;
  const twoColumns = planned !== null || revise !== null;
  return (
    <section aria-labelledby={titleId} className={CARD_STYLES}>
      <div className={cn("flex min-h-[52px] items-center justify-between gap-3 px-4", cardTone())}>
        <h2 id={titleId} tabIndex={-1} className="type-title w-fit">
          {TODAY_COPY.title}
        </h2>
        <span className="type-num whitespace-nowrap text-muted">{formatWeekdayDate(today.date)}</span>
      </div>
      <TodayGone titleId={titleId}>
        <div className={cn(twoColumns && "md:grid md:grid-cols-2")}>
          <div className="min-w-0">
            {scalerClass && <ClassGroup scalerClass={scalerClass} />}
            <UpNextGroup upNext={upNext} first={!scalerClass} />
          </div>
          {twoColumns && (
            <div className="min-w-0 border-t border-line md:border-t-0 md:border-l">
              {planned && <PlannedGroup planned={planned} readOnly={readOnly} resources={resources} />}
              {revise && <ReviseGroup revise={revise} first={!planned} />}
            </div>
          )}
        </div>
        {foot && (
          <p className="type-small flex min-h-11 flex-wrap items-center gap-x-1.5 border-t border-line px-4 text-muted">
            {foot.kind === "nothing-today" ? (
              <>
                {PLAN_COPY.homeNothingToday} <PlanLink done={foot.done} planned={foot.planned} />
              </>
            ) : (
              <Link href="/plan" className={cn(HEAD_LINK, TEXT_LINK)}>
                {PLAN_COPY.planYourWeek} <span aria-hidden="true">→</span>
              </Link>
            )}
          </p>
        )}
      </TodayGone>
    </section>
  );
}

const HEAD_LINK = "type-small inline-flex min-h-11 items-center gap-1.5 font-semibold whitespace-nowrap";

/** "Weekly plan 1/5"; the count is left out when it isn't known. */
function PlanLink({ done = 0, planned = 0 }: { done?: number; planned?: number }) {
  return (
    <Link href="/plan" aria-label={planLinkName(done, planned)} className={cn(HEAD_LINK, TEXT_LINK)}>
      {[PLAN_COPY.homeLink, homeCount(done, planned)].filter(Boolean).join(" ")}
    </Link>
  );
}

/** A group: its h3, an optional link on the right, and its content, which gets the h3's id for its list. */
function Group({ title, link, first, children }: { title: string; link?: React.ReactNode; first: boolean; children: (headingId: string) => React.ReactNode }) {
  const headingId = useId();
  return (
    <div className={cn(!first && "border-t border-line")}>
      <div className={cn("flex items-center justify-between gap-3 px-4", link ? "min-h-11" : "min-h-9")}>
        <h3 id={headingId} className="type-label text-muted">
          {title}
        </h3>
        {link}
      </div>
      {children(headingId)}
    </div>
  );
}

/** A line in place of a group's rows. */
function GroupLine({ children }: { children: React.ReactNode }) {
  return <p className="type-small border-t border-line px-4 py-3 text-muted">{children}</p>;
}

/** A row that is one link: "→" in the tick column, so all text lines up. */
function LinkRow({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <li>
      <Link href={href} className={cn(ROW_GRID, "group focus-visible:outline-offset-[-2px]")}>
        <span aria-hidden="true" className="grid size-11 place-items-center font-mono text-accent">
          →
        </span>
        {children}
      </Link>
    </li>
  );
}

const ROW_TITLE = "type-body-strong text-ink [overflow-wrap:anywhere] group-hover:text-accent motion-safe:transition-[color] motion-safe:duration-150";

function ClassGroup({ scalerClass: { row, text, next } }: { scalerClass: NonNullable<TodayModel["scalerClass"]> }) {
  return (
    <Group title={TODAY_COPY.classHead} first>
      {(headingId) => (
        <ul aria-labelledby={headingId}>
          <li className={ROW_GRID}>
            <span className="grid size-11 place-items-center text-muted">
              <GraduationCapIcon size={20} />
            </span>
            <div className="min-w-0 py-2.5">
              <span className="type-body-strong block">
                {text}
                <ClassState startMs={row.startMs} endMs={row.endMs} />
              </span>
              {row.detail && <span className="type-small block text-muted">{row.detail}</span>}
              {next && (
                <span className="type-small block text-muted [overflow-wrap:anywhere]">
                  Next to tick:{" "}
                  <Link href={`/scaler#item-${next.id}`} className={TEXT_LINK}>
                    {next.title}
                  </Link>
                </span>
              )}
            </div>
          </li>
        </ul>
      )}
    </Group>
  );
}

function UpNextGroup({ upNext, first }: { upNext: TodayModel["upNext"]; first: boolean }) {
  const { items, line, optionalNext } = upNext;
  return (
    <Group title={TODAY_COPY.upNextHead} first={first}>
      {(headingId) => (
        <>
          {line && <GroupLine>{line}</GroupLine>}
          {(items.length > 0 || optionalNext) && (
            <ul aria-labelledby={headingId}>
              {items.map((t) => (
                <LinkRow key={t.id} href={`/roadmap#item-${t.id}`}>
                  <span className={cn(ROW_TITLE, "py-2.5")}>
                    {t.title}
                    {/* M9 (design spec 12.11): which of them are already started. */}
                    {t.inProgress && <span className="type-small text-muted"> · In progress</span>}
                  </span>
                </LinkRow>
              ))}
              {/* Only once everything required is complete (M29, design spec 26). */}
              {optionalNext && (
                <LinkRow href={`/roadmap#item-${optionalNext.id}`}>
                  <span className={cn(ROW_TITLE, "py-2.5")}>Optional next: {optionalNext.label}</span>
                </LinkRow>
              )}
            </ul>
          )}
        </>
      )}
    </Group>
  );
}

function PlannedGroup({ planned, readOnly, resources }: { planned: NonNullable<TodayModel["planned"]>; readOnly: boolean; resources: Record<string, ResourceTick[]> }) {
  return (
    <Group title={TODAY_COPY.plannedHead} link={planned.failed ? <PlanLink /> : <PlanLink done={planned.done} planned={planned.planned} />} first>
      {(headingId) =>
        planned.failed ? (
          <GroupLine>{PLAN_COPY.homeFailed}</GroupLine>
        ) : (
          <ul aria-labelledby={headingId}>
            {planned.today.map((e) => (
              <EntryRow
                key={e.id}
                entry={e}
                readOnly={readOnly}
                currentWeek={planned.week}
                resources={e.itemId ? resources[e.itemId] : undefined}
                domId={`plan-today-${e.id}`}
              />
            ))}
          </ul>
        )
      }
    </Group>
  );
}

const DUE_TONES = { danger: "font-medium text-danger", strong: "font-medium text-ink", muted: "text-muted" } as const;

function ReviseGroup({ revise, first }: { revise: NonNullable<TodayModel["revise"]>; first: boolean }) {
  return (
    <Group
      title={TODAY_COPY.reviseHead}
      first={first}
      link={
        <Link href={LOG_COPY.homeHref} aria-label={revise.failed ? undefined : logLinkName(revise.total)} className={cn(HEAD_LINK, TEXT_LINK)}>
          {revise.failed ? LOG_COPY.homeLink : `${LOG_COPY.homeLink} ${revise.total}`}
        </Link>
      }
    >
      {(headingId) =>
        revise.failed ? (
          <GroupLine>{LOG_COPY.homeFailed}</GroupLine>
        ) : (
          <ul aria-labelledby={headingId}>
            {revise.topics.map((t) => {
              const due = topicDueLine(t, revise.today);
              return (
                <LinkRow key={t.id} href={`/log/${t.id}`}>
                  <span className="grid min-w-0 py-2.5 md:grid-cols-[minmax(0,1fr)_auto] md:items-baseline md:gap-x-3">
                    <span className={ROW_TITLE}>{t.name}</span>
                    <span className={cn("type-small", DUE_TONES[due.tone])}>{due.text}</span>
                  </span>
                </LinkRow>
              );
            })}
          </ul>
        )
      }
    </Group>
  );
}
