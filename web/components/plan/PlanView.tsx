"use client";

// The /plan page's streamed part (design spec 15.3 to 15.16): the week bar, the banners (hidden
// section, offline, save failed, signed out, carry-over, results), "Plan something", the empty week,
// the days Monday to Sunday and "Any day this week", and the Dialogs. The week comes from the server
// (lib/my-plan.ts getMyPlan); every action revalidates the page, and the fresh week replaces it.
//
// - The address holds only the week. A `?week=` the server had to correct (not a Monday, too far
//   ahead, not a date) is replaced without a new history entry.
// - One polite live region for the page: the week shown (not on the first load), saves, moves and
//   removals, the empty week's add and "Not now". No toasts.
// - Below md each day is a disclosure (today open in the current week, the others closed); from md
//   the same DOM shows every day open, with no disclosure (15.4). Nothing is stored.
// - Focus never falls to the body: after a Dialog closes, focus goes back to its opener or to the
//   documented fallback, once the fresh week has arrived (pendingFocus).
// - A task ticked after another tab removed it (`not-found`): the result banner says so, focus moves
//   as after a removal, and the refresh takes the row away (PlanGoneContext).
// - A carry-over press after the person's Monday midnight is refused (the week turned): the result
//   banner says so, focus goes to the week's heading, and the page loads the new week.
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { addPlanEntry, answerCarryOver } from "@/app/actions/plan";
import { pageBanners } from "@/lib/banners";
import { focusAfter } from "@/lib/log-form";
import { PLAN_MESSAGES, type PlanDay, type PlanDayView, type PlanEntryView, type PlanPickItem, type PlanWeekView, weekHref } from "@/lib/plan";
import {
  CARRY_WEEK_CHANGED,
  PLAN_COPY,
  addedFromEmptyText,
  anyDaySummary,
  countsLine,
  daySummary,
  entryTitle,
  goalText,
  removedText,
  savedText,
  suggestionPlace,
  weekAnnouncement,
} from "@/lib/plan-view";
import type { ResourceTick } from "@/lib/views";
import { CARD_STYLES, DISCLOSURE_HEAD, DisclosureButton, cardTone } from "../Card";
import { cn } from "../cn";
import { PlusIcon } from "../icons";
import { WithNames } from "../log/parts";
import { NoticeBanners, callAction, useNotices } from "../notices";
import { useCanWrite, useSaveStatus } from "../save/SaveStatusProvider";
import { Spinner, StatusChip, buttonStyles } from "../ui";
import { CarryOverBanner } from "./CarryOver";
import { EditEntryDialog, type EditOutcome } from "./EditEntryDialog";
import { PlanGoneContext } from "./PlanRowShell";
import { PlanSomethingDialog } from "./PlanSomethingDialog";
import { AutoRow, EntryRow } from "./rows";

const PATH = "/plan";

/** Where focus goes once the fresh week has arrived. */
type PendingFocus = { ready(view: PlanWeekView): boolean; run(): void };

/** The days open below md when a week first shows: today, in the current week. */
const defaultOpen = (view: PlanWeekView): Set<PlanDay> => new Set(view.tense === "current" ? view.days.filter((d) => d.isToday).map((d) => d.day) : []);

const allEntries = (view: PlanWeekView) => [...view.days.flatMap((d) => d.entries), ...view.anyDay];

export function PlanView({
  view,
  canonical,
  items,
  readOnly,
  resources,
  hiddenBanner,
}: {
  view: PlanWeekView;
  canonical: boolean;
  items: readonly PlanPickItem[];
  readOnly: boolean;
  resources: Record<string, ResourceTick[]>;
  hiddenBanner: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const notices = useNotices();
  const save = useSaveStatus();
  const canWrite = useCanWrite(readOnly);
  const root = useRef<HTMLDivElement>(null);
  const planButton = useRef<HTMLButtonElement>(null);
  const rangeHeading = useRef<HTMLHeadingElement>(null);
  const headings = useRef(new Map<PlanDay | "any", HTMLHeadingElement | null>());
  const limitId = useId();

  // A `?week=` the server corrected: replace it, on this page only (a kept, hidden /plan must
  // never change another page's address).
  useEffect(() => {
    if (canonical || window.location.pathname !== PATH) return;
    router.replace(weekHref(view.week, view.currentWeek), { scroll: false });
  }, [canonical, view.week, view.currentWeek, router]);

  // The page's one live region. `n` changes each time, so the same words are announced again.
  const [announce, setAnnounce] = useState<{
    text: string;
    names: string[];
    n: number;
  }>({ text: "", names: [], n: 0 });
  const say = (text: string, names: string[] = []) => setAnnounce((a) => ({ text, names, n: a.n + 1 }));

  // Which days are open below md; reset when another week (or another day) shows.
  const [open, setOpen] = useState(() => ({
    week: view.week,
    today: view.today,
    days: defaultOpen(view),
  }));
  const [planOpen, setPlanOpen] = useState(false);
  const [editingEntry, setEditingEntry] = useState<PlanEntryView | null>(null);
  if (open.week !== view.week || open.today !== view.today) {
    const weekChanged = open.week !== view.week;
    setOpen({ week: view.week, today: view.today, days: defaultOpen(view) });
    if (weekChanged) {
      setPlanOpen(false);
      setEditingEntry(null);
      setAnnounce((a) => ({
        text: weekAnnouncement(view),
        names: [],
        n: a.n + 1,
      }));
    }
  }
  const openDay = (day: PlanDay | null) => {
    if (day === null) return;
    setOpen((o) => (o.days.has(day) ? o : { ...o, days: new Set([...o.days, day]) }));
  };
  const toggleDay = (day: PlanDay) =>
    setOpen((o) => {
      const days = new Set(o.days);
      if (days.has(day)) days.delete(day);
      else days.add(day);
      return { ...o, days };
    });

  // Arriving at /plan#entry-{id}: open that entry's day, then show it.
  const handledHash = useRef<string | null>(null);
  useEffect(() => {
    if (window.location.pathname !== PATH || !window.location.hash.startsWith("#entry-")) return;
    if (handledHash.current === window.location.href) return;
    handledHash.current = window.location.href;
    const id = window.location.hash.slice("#entry-".length);
    const entry = allEntries(view).find((e) => e.id === id);
    if (!entry) return;
    requestAnimationFrame(() => {
      openDay(entry.day);
      requestAnimationFrame(() => document.getElementById(`entry-${id}`)?.scrollIntoView({ block: "center" }));
    });
    // Only on arrival and when another week shows.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view.week, pathname]);

  const pendingFocus = useRef<PendingFocus | null>(null);
  useEffect(() => {
    const p = pendingFocus.current;
    if (!p || !p.ready(view)) return;
    pendingFocus.current = null;
    p.run();
  });

  const focusHeading = (day: PlanDay | null) => headings.current.get(day ?? "any")?.focus();
  /** An entry row's tick box, else its Edit button; false when neither is on screen. */
  const focusEntry = (id: string, prefer: "tick" | "edit"): boolean => {
    const row = root.current?.querySelector<HTMLElement>(`[id="entry-${id}"]`);
    if (!row) return false;
    const tick = row.querySelector<HTMLInputElement>(":scope > .tick-cell > input:not(:disabled)");
    const edit = row.querySelector<HTMLButtonElement>(`[data-edit="${id}"]:not(:disabled)`);
    const target = prefer === "edit" ? (edit ?? tick) : (tick ?? edit);
    if (!target || target.getClientRects().length === 0) return false;
    target.focus();
    return true;
  };

  // The entry being edited, fresh from each refresh; if it went (removed in another tab), the copy
  // it opened with keeps the Dialog open until its own answer closes it.
  const editing = editingEntry ? (allEntries(view).find((e) => e.id === editingEntry.id) ?? editingEntry) : null;

  /** Once the fresh week no longer holds `entry`: focus the next row's tick in its day, else the previous one's, else the day's heading. */
  function focusAfterGone(entry: PlanEntryView) {
    const dayEntries = (entry.day === null ? view.anyDay : (view.days.find((d) => d.day === entry.day)?.entries ?? [])).map((e) => e.id);
    const neighbour = focusAfter(dayEntries, entry.id);
    pendingFocus.current = {
      ready: (v) => !allEntries(v).some((e) => e.id === entry.id),
      run: () => {
        if (neighbour && focusEntry(neighbour, "tick")) return;
        focusHeading(entry.day);
      },
    };
  }

  /** A task's tick answered `not-found` (removed in another tab): say so; the refresh takes the row away. */
  function tickGone(id: string) {
    const entry = allEntries(view).find((e) => e.id === id);
    notices.info(PLAN_MESSAGES.notFound);
    if (entry) focusAfterGone(entry);
    router.refresh();
  }

  /** A carry-over press refused because the week turned: say so, focus the week's heading, load the new week. */
  function weekTurned() {
    notices.info(CARRY_WEEK_CHANGED);
    rangeHeading.current?.focus();
    // A ?week= address keeps its week on a refresh; the new week is /plan.
    if (window.location.search) router.replace("/plan", { scroll: false });
    else router.refresh();
  }

  function edited(entry: PlanEntryView, outcome: EditOutcome) {
    setEditingEntry(null);
    const title = entryTitle(entry);
    switch (outcome.kind) {
      case "saved": {
        const moved = outcome.entry.day !== entry.day;
        say(savedText(title, moved, outcome.entry.day), [title]);
        openDay(outcome.entry.day);
        pendingFocus.current = {
          ready: (v) => allEntries(v).some((e) => e.id === entry.id && e.day === outcome.entry.day && (!outcome.changed || e.updatedAt !== entry.updatedAt)),
          run: () => {
            if (!focusEntry(entry.id, "edit")) focusHeading(outcome.entry.day);
          },
        };
        return;
      }
      case "removed":
      case "gone":
        say(outcome.kind === "removed" ? removedText(title) : outcome.message, outcome.kind === "removed" ? [title] : []);
        focusAfterGone(entry);
        // "Already removed": nothing was revalidated, so fetch the fresh week.
        if (outcome.kind === "gone") router.refresh();
        return;
      case "signed-out":
        return;
    }
  }

  const banners = pageBanners({ readOnly, isHome: false, hasProgress: false });
  const empty = view.counts.entries === 0;
  const anyDayTitle = view.tense === "past" ? PLAN_COPY.anyDayThat : PLAN_COPY.anyDayThis;
  const editButton = (e: PlanEntryView) =>
    view.canPlan && e.movedToWeek === null ? (
      <button
        type="button"
        data-edit={e.id}
        aria-label={`${PLAN_COPY.edit}: ${entryTitle(e)}`}
        disabled={!canWrite}
        onClick={() => setEditingEntry(e)}
        className={cn(buttonStyles.secondarySm, "col-start-2 -mt-1 mb-2 w-fit md:col-start-3 md:row-start-1 md:mt-1.5 md:mb-0 md:self-start")}
      >
        {PLAN_COPY.edit}
      </button>
    ) : undefined;
  const entryRow = (e: PlanEntryView) => (
    <EntryRow
      key={e.id}
      entry={e}
      readOnly={readOnly}
      currentWeek={view.currentWeek}
      resources={e.itemId ? resources[e.itemId] : undefined}
      domId={`entry-${e.id}`}
      edit={editButton(e)}
    />
  );

  return (
    <PlanGoneContext value={tickGone}>
      <div ref={root} className="contents">
        <WeekBar view={view} rangeRef={rangeHeading} />

        {hiddenBanner}
        <NoticeBanners banners={banners} />
        {view.carryOver && canWrite && (
          <CarryOverBanner
            week={view.week}
            carryOver={view.carryOver}
            room={view.counts.room}
            onMoved={(text) => {
              notices.info(text);
              focusHeading(null);
            }}
            onNotNow={() => {
              say(PLAN_COPY.notNowDone);
              planButton.current?.focus();
            }}
            onWeekTurned={weekTurned}
            answer={() => callAction(() => answerCarryOver(view.week))}
          />
        )}

        {view.canPlan ? (
          <div className="grid gap-2">
            <button
              ref={planButton}
              type="button"
              disabled={!canWrite}
              aria-describedby={view.atLimit ? limitId : undefined}
              onClick={() => setPlanOpen(true)}
              className={cn(buttonStyles.primary, "w-fit")}
            >
              <PlusIcon size={20} />
              {PLAN_COPY.planSomething}
            </button>
            {view.atLimit && (
              <p id={limitId} className="type-small max-w-[34em] text-warn">
                {PLAN_COPY.limit}
              </p>
            )}
          </div>
        ) : (
          <p className="type-small max-w-[34em] text-muted">{PLAN_COPY.pastLine}</p>
        )}

        {empty && (
          <EmptyWeek
            view={view}
            canWrite={canWrite}
            onAdded={(title) => {
              say(addedFromEmptyText(title), [title]);
              focusHeading(null);
            }}
            onSignedOut={() => save.markSignedOut()}
            onError={(text) => notices.error(text)}
          />
        )}

        <div className="grid gap-3">
          {view.days.map((d) => (
            <DayCard
              key={d.date}
              day={d}
              open={open.days.has(d.day)}
              onToggle={() => toggleDay(d.day)}
              headingRef={(el) => {
                headings.current.set(d.day, el);
              }}
            >
              {d.auto.map((a) => (
                <AutoRow key={a.key} row={a} />
              ))}
              {d.entries.map(entryRow)}
            </DayCard>
          ))}
          {(view.anyDay.length > 0 || view.canPlan) && (
            <AnyDayCard
              title={anyDayTitle}
              summary={anyDaySummary(view.anyDay)}
              headingRef={(el) => {
                headings.current.set("any", el);
              }}
            >
              {view.anyDay.map(entryRow)}
            </AnyDayCard>
          )}
        </div>

        <p role="status" aria-live="polite" className="sr-only">
          <span key={announce.n}>
            <WithNames text={announce.text} names={announce.names} />
          </span>
        </p>

        {planOpen && (
          <PlanSomethingDialog
            view={view}
            items={items}
            readOnly={readOnly}
            onAdded={(entry) => openDay(entry.day)}
            onClose={(reason) => {
              setPlanOpen(false);
              if (reason === "signed-out") save.markSignedOut();
              planButton.current?.focus();
            }}
          />
        )}
        {editing && (
          <EditEntryDialog key={editing.id} entry={editing} view={view} onCancel={() => setEditingEntry(null)} onDone={(outcome) => edited(editing, outcome)} />
        )}
      </div>
    </PlanGoneContext>
  );
}

// =====================================================================================
// The week bar (15.3.1)

const WEEK_LINK = cn(buttonStyles.secondarySm, "aria-disabled:cursor-not-allowed aria-disabled:opacity-50 aria-disabled:hover:bg-surface");

function WeekLink({
  href,
  disabled,
  name,
  describedBy,
  children,
}: {
  href: string;
  disabled: boolean;
  name: string;
  describedBy?: string;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      scroll={false}
      aria-label={name}
      aria-disabled={disabled || undefined}
      aria-describedby={describedBy}
      onClick={(e) => {
        // At a limit the link stays (so focus stays put) but goes nowhere.
        if (disabled) e.preventDefault();
      }}
      className={WEEK_LINK}
    >
      {children}
    </Link>
  );
}

function WeekBar({ view, rangeRef }: { view: PlanWeekView; rangeRef: React.Ref<HTMLHeadingElement> }) {
  const limitId = useId();
  const counts = countsLine(view.counts);
  const here = weekHref(view.week, view.currentWeek);
  const atLast = view.nextWeek === null;
  return (
    <div className="grid gap-1">
      <div className="grid gap-2 md:flex md:items-end md:justify-between md:gap-4">
        <div className="min-w-0">
          <p className="type-label text-muted">{view.kicker}</p>
          <h2 ref={rangeRef} tabIndex={-1} className="type-title w-fit">
            {view.label}
          </h2>
        </div>
        <nav aria-label={PLAN_COPY.weeksNav} className="grid gap-1 md:justify-items-end">
          <div className="flex flex-wrap gap-2">
            <WeekLink href={view.prevWeek ? weekHref(view.prevWeek, view.currentWeek) : here} disabled={view.prevWeek === null} name={PLAN_COPY.previousName}>
              <span aria-hidden="true">‹</span> {PLAN_COPY.previous}
            </WeekLink>
            <WeekLink href="/plan" disabled={view.tense === "current"} name={PLAN_COPY.thisWeek}>
              {PLAN_COPY.thisWeek}
            </WeekLink>
            <WeekLink
              href={view.nextWeek ? weekHref(view.nextWeek, view.currentWeek) : here}
              disabled={atLast}
              name={PLAN_COPY.nextName}
              describedBy={atLast ? limitId : undefined}
            >
              {PLAN_COPY.next} <span aria-hidden="true">›</span>
            </WeekLink>
          </div>
          {atLast && (
            <p id={limitId} className="type-small text-muted">
              {PLAN_COPY.fourWeeks}
            </p>
          )}
        </nav>
      </div>
      {counts && <p className="type-small type-num text-muted">{counts}</p>}
      {view.weeklyGoal && (
        <p className="type-small text-ink">
          <span className="type-num">{goalText(view.weeklyGoal)}</span> ·{" "}
          <Link
            href="/insights"
            aria-label={PLAN_COPY.insightsName}
            className="inline-flex min-h-11 items-center text-accent underline underline-offset-2 md:min-h-0"
          >
            {PLAN_COPY.insights}
            <span aria-hidden="true">&nbsp;→</span>
          </Link>
        </p>
      )}
    </div>
  );
}

// =====================================================================================
// Days (15.4)

function DayCard({
  day,
  open,
  onToggle,
  headingRef,
  children,
}: {
  day: PlanDayView;
  open: boolean;
  onToggle(): void;
  headingRef(el: HTMLHeadingElement | null): void;
  children: React.ReactNode;
}) {
  const headId = useId();
  const bodyId = useId();
  const hasRows = day.auto.length + day.entries.length > 0;
  return (
    <section aria-labelledby={headId} className={cn(CARD_STYLES, day.isToday && "border-accent!")}>
      {/* Below md a closed day's head is alone in its card; from md its rows always show. */}
      <div className={cn(DISCLOSURE_HEAD, "flex flex-wrap items-start gap-x-3 gap-y-1 px-4 py-3.5", cardTone(!hasRows), hasRows && !open && "max-md:rounded-[11px]")}>
        <div className="min-w-0 flex-[1_1_200px]">
          <h3 ref={headingRef} id={headId} tabIndex={-1} aria-current={day.isToday ? "date" : undefined} className="type-title w-fit">
            {hasRows ? (
              <>
                {/* Below md a disclosure; from md a plain heading (one DOM, 15.4). */}
                <DisclosureButton open={open} controls={bodyId} onClick={onToggle} className="md:hidden">
                  {day.heading}
                  {day.isToday && <span className="sr-only">{PLAN_COPY.todaySuffix}</span>}
                </DisclosureButton>
                <span className="hidden md:inline">{day.heading}</span>
              </>
            ) : (
              // Nothing to open: a plain heading at every width (as "Any day this week"), never a
              // button that controls nothing.
              day.heading
            )}
          </h3>
          <p className="type-small max-w-[44em] text-muted">{daySummary(day)}</p>
        </div>
        {day.isToday && (
          <span className="self-start whitespace-nowrap">
            <StatusChip chip={{ variant: "now", label: PLAN_COPY.today }} />
          </span>
        )}
      </div>
      {hasRows && (
        <ul id={bodyId} className={cn(!open && "max-md:hidden")}>
          {children}
        </ul>
      )}
    </section>
  );
}

function AnyDayCard({
  title,
  summary,
  headingRef,
  children,
}: {
  title: string;
  summary: string;
  headingRef(el: HTMLHeadingElement | null): void;
  children: React.ReactNode;
}) {
  const headId = useId();
  const rows = Array.isArray(children) ? children.length > 0 : !!children;
  return (
    <section aria-labelledby={headId} className={CARD_STYLES}>
      <div className={cn("min-h-14 px-4 py-3.5", cardTone(!rows))}>
        <h3 ref={headingRef} id={headId} tabIndex={-1} className="type-title w-fit">
          {title}
        </h3>
        <p className="type-small text-muted">{summary}</p>
      </div>
      {rows && <ul>{children}</ul>}
    </section>
  );
}

// =====================================================================================
// The empty week (15.9)

function EmptyWeek({
  view,
  canWrite,
  onAdded,
  onSignedOut,
  onError,
}: {
  view: PlanWeekView;
  canWrite: boolean;
  onAdded(title: string): void;
  onSignedOut(): void;
  onError(text: string): void;
}) {
  const [pending, setPending] = useState<string | null>(null);
  if (view.tense === "past") {
    return <p className="type-small rounded-lg border border-dashed border-line bg-surface p-7 text-center text-muted">{PLAN_COPY.emptyPast}</p>;
  }
  const suggestions = view.suggestions;

  async function add(item: PlanPickItem) {
    if (pending || !canWrite) return;
    setPending(item.id);
    const result = await callAction(() => addPlanEntry({ week: view.week, itemId: item.id, day: null }));
    setPending(null);
    if (result.ok) return onAdded(item.title);
    if (result.error.code === "signed-out") return onSignedOut();
    onError(result.error.code === "failed" ? PLAN_COPY.addFailed : result.error.message);
  }

  return (
    <div className="grid gap-1 rounded-lg border border-dashed border-line bg-surface p-5">
      <p className="type-body text-ink">{PLAN_COPY.emptyTitle}</p>
      <p className="type-small max-w-[34em] text-muted">{suggestions.length > 0 ? PLAN_COPY.emptyWithSuggestions : PLAN_COPY.emptyNoSuggestions}</p>
      {suggestions.length > 0 && (
        <ul className="mt-2">
          {suggestions.map((s) => (
            <li key={s.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-3 border-t border-line py-2">
              <span className="grid min-w-0">
                <span className="type-body font-medium text-ink [overflow-wrap:anywhere]">{s.title}</span>
                <span className="type-small text-muted">{suggestionPlace(s)}</span>
              </span>
              <button
                type="button"
                aria-label={`${PLAN_COPY.add}: ${s.title}`}
                disabled={!canWrite || (pending !== null && pending !== s.id)}
                aria-busy={pending === s.id || undefined}
                onClick={() => void add(s)}
                className={cn(buttonStyles.secondarySm, "mt-0.5")}
              >
                {pending === s.id && <Spinner />}
                {pending === s.id ? PLAN_COPY.adding : PLAN_COPY.add}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
