"use client";

// The /jobs page's streamed part (design spec 11.15.3): the summary, "Add application", the
// toolbar (search and stage filter), the "Open" card and the "Closed (N)" fold, with their empty
// states. The list comes from the server (lib/my-jobs.ts getMyJobs, already in its order); every
// action refreshes the page, and the fresh list replaces it.
//
// - Search and the stage filter live in the address (?q=, ?stage=, history.replaceState), tied to
//   this page's own path as the section pages do (components/filter/FilterProvider.tsx): Next keeps
//   this page mounted but hidden while another shows, and useSearchParams() then follows that page.
// - A row whose stage changed keeps its place for the rest of the visit (11.15.5, "held
//   placement"), with "Moves to Closed the next time you open Jobs." The map of held rows is cleared
//   when the search or filter changes, when the page is shown again after leaving it, and on reload.
// - One polite live region for the page: "Stage saved: …" and "4 applications shown".
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useEffectEvent, useId, useMemo, useRef, useState } from "react";
import { type UrlSync, syncFromUrl } from "@/lib/filter";
import { JOB_OPEN_STAGES, JOB_STAGE_LABELS, type JobListItem, type JobsOverview } from "@/lib/jobs";
import {
  EMPTY_JOBS_FILTER,
  type HeldPlace,
  JOBS_COPY,
  type JobList,
  type JobsFilter,
  applicationsWord,
  closedTitle,
  dueLine,
  dueSummary,
  focusAfterRemoval,
  isJobsFilterActive,
  jobName,
  jobShown,
  jobsFilterFromParams,
  jobsFilterKey,
  jobsFilterSearch,
  listOf,
  movesLine,
  parseStageFilter,
  placeRows,
  postingHost,
  shownLine,
  stageFailedText,
  stageSavedText,
} from "@/lib/jobs-view";
import { CARD_STYLES, CardHead, Caret } from "../Card";
import { cn } from "../cn";
import { SearchIcon } from "../icons";
import { useNotices } from "../notices";
import { Facts } from "../PageHeader";
import { InlineButton } from "../save/SaveLines";
import { useCanWrite } from "../save/SaveStatusProvider";
import { buttonStyles } from "../ui";
import { AddJob } from "./AddJob";
import { STAGE_SELECT_STYLES, StageOptions, isStage } from "./fields";
import { takeJobsBanner } from "./flash";
import { useStageSave } from "./useStageSave";

const PATH = "/jobs";
const URL_WRITE_DELAY_MS = 300;
const ANNOUNCE_DELAY_MS = 400;
const NO_HELD: ReadonlyMap<string, HeldPlace> = new Map();

export function JobsView({ overview, initialFilter }: { overview: JobsOverview; initialFilter: JobsFilter }) {
  const notices = useNotices();
  const filter = useJobsFilter(initialFilter);
  const [held, setHeld] = useState<ReadonlyMap<string, HeldPlace>>(NO_HELD);
  const openHeading = useRef<HTMLHeadingElement>(null);
  const root = useRef<HTMLDivElement>(null);

  // The page's one live region. `n` changes each time, so the same words are announced again.
  const [announce, setAnnounce] = useState<{ text: string; n: number }>({ text: "", n: 0 });
  const say = (text: string) => setAnnounce((a) => ({ text, n: a.n + 1 }));

  // Shown again after leaving it (a kept page), or the first time: rows go back to their places,
  // and a Delete on an application's page hands its banner over (components/jobs/flash.ts).
  const onShown = useEffectEvent(() => {
    const text = takeJobsBanner();
    if (text) notices.info(text);
  });
  useEffect(() => {
    onShown();
    return () => setHeld(NO_HELD);
  }, []);

  const placed = useMemo(() => placeRows(overview, held), [overview, held]);
  const isShown = (j: JobListItem) => jobShown(j, filter.state, held.has(j.id));
  const openShown = placed.open.filter(isShown);
  const closedShown = placed.closed.filter(isShown);
  const shownCount = openShown.length + closedShown.length;
  const active = isJobsFilterActive(filter.state);
  const total = overview.total;

  // "4 applications shown", 400 ms after the last search or filter change; silent on first load.
  const key = jobsFilterKey(filter.state);
  const firstKey = useRef(key);
  useEffect(() => {
    if (key === firstKey.current) return;
    firstKey.current = "";
    const timer = window.setTimeout(() => say(shownLine(shownCount)), ANNOUNCE_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [key, shownCount]);

  function changeFilter(next: () => void) {
    setHeld(NO_HELD);
    next();
  }

  function hold(id: string) {
    if (held.has(id)) return;
    for (const list of ["open", "closed"] as const) {
      const index = placed[list].findIndex((j) => j.id === id);
      if (index >= 0) {
        setHeld((h) => new Map(h).set(id, { list, index }));
        return;
      }
    }
  }

  /** The row's application is gone: focus the next row's select, else the previous one's, else the "Open" h2. */
  function focusAfterGone(id: string) {
    const ids = [...openShown, ...closedShown].map((j) => j.id);
    const next = focusAfterRemoval(ids, id);
    const select = next ? root.current?.querySelector<HTMLSelectElement>(`select[data-stage-select="${next}"]`) : null;
    if (select && select.getClientRects().length > 0) select.focus();
    else openHeading.current?.focus();
  }

  const rowProps = (j: JobListItem) => ({
    job: j,
    today: overview.today,
    heldList: held.get(j.id)?.list ?? null,
    shown: isShown(j),
    onChange: () => hold(j.id),
    onSaved: (text: string) => say(text),
    onGone: () => focusAfterGone(j.id),
  });

  return (
    <div ref={root} className="contents">
      {total > 0 && <Summary overview={overview} />}
      <AddJob atLimit={total >= overview.max} />
      {total > 0 && <JobsToolbar filter={filter} onChange={changeFilter} />}

      {total > 0 && (
        <section aria-labelledby={`${filter.searchId}-open`} hidden={active && openShown.length === 0} className={CARD_STYLES}>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3.5">
            <div className="min-w-0 flex-[1_1_220px]">
              <h2 ref={openHeading} id={`${filter.searchId}-open`} tabIndex={-1} className="type-title w-fit">
                {JOBS_COPY.openTitle}
              </h2>
              <p className="type-small max-w-[34em] text-muted">{JOBS_COPY.openSub}</p>
            </div>
            <span className="type-num self-start whitespace-nowrap text-muted">
              <span aria-hidden="true">{openShown.length}</span>
              <span className="sr-only">{applicationsWord(openShown.length)}</span>
            </span>
          </div>
          {placed.open.length === 0 ? (
            <p className="type-small border-t border-line px-4 py-3 text-muted">{JOBS_COPY.openEmpty}</p>
          ) : (
            <ul>
              {placed.open.map((j) => (
                <JobRow key={j.id} {...rowProps(j)} />
              ))}
            </ul>
          )}
        </section>
      )}

      {placed.closed.length > 0 && (
        <ClosedFold count={closedShown.length} hidden={active && closedShown.length === 0} forceOpen={active && closedShown.length > 0}>
          <ul>
            {placed.closed.map((j) => (
              <JobRow key={j.id} {...rowProps(j)} />
            ))}
          </ul>
        </ClosedFold>
      )}

      {total === 0 && <EmptyBox>{JOBS_COPY.empty}</EmptyBox>}
      {total > 0 && active && shownCount === 0 && (
        <EmptyBox
          action={
            <button type="button" className={buttonStyles.secondary} onClick={() => changeFilter(filter.clear)}>
              {JOBS_COPY.clear}
            </button>
          }
        >
          {JOBS_COPY.noMatch}
        </EmptyBox>
      )}

      <p role="status" aria-live="polite" className="sr-only">
        <span key={announce.n}>{announce.text}</span>
      </p>
    </div>
  );
}

// ---- Summary (11.15.3)

function Summary({ overview }: { overview: JobsOverview }) {
  return (
    <div className="grid gap-1">
      <p className="type-body-strong text-ink">{dueSummary(overview.dueThisWeek, overview.overdue)}</p>
      <Facts facts={JOB_OPEN_STAGES.map((s) => ({ label: JOB_STAGE_LABELS[s], value: overview.counts[s].toLocaleString("en-GB") }))} />
    </div>
  );
}

function EmptyBox({ children, action }: { children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="type-small grid justify-items-center gap-3 rounded-lg border border-dashed border-line bg-surface p-7 text-center text-muted">
      <p>{children}</p>
      {action}
    </div>
  );
}

// ---- The fold "Closed (N)": closed on every visit, opened while a search or filter matches inside.

function ClosedFold({ count, hidden, forceOpen, children }: { count: number; hidden: boolean; forceOpen: boolean; children: React.ReactNode }) {
  const titleId = useId();
  const bodyId = useId();
  const [chosen, setChosen] = useState(false);
  // A search or filter that matches inside opens it; clearing it goes back to what was chosen.
  const open = chosen || forceOpen;
  return (
    <section aria-labelledby={titleId} hidden={hidden} className={CARD_STYLES}>
      <CardHead
        className="card-head min-h-14 rounded-lg"
        titleId={titleId}
        title={
          <button type="button" aria-expanded={open} aria-controls={bodyId} onClick={() => setChosen(!open)} className="flex gap-2 text-left">
            <Caret open={open} className="text-muted" />
            <span>{closedTitle(count)}</span>
          </button>
        }
        sub={JOBS_COPY.closedSub}
      />
      <div id={bodyId} hidden={!open}>
        {children}
      </div>
    </section>
  );
}

// ---- A row (11.15.3, "Row anatomy")

const DUE_TONES = { danger: "font-medium text-danger", strong: "font-medium text-ink", muted: "text-muted" } as const;

function JobRow({
  job,
  today,
  heldList,
  shown,
  onChange,
  onSaved,
  onGone,
}: {
  job: JobListItem;
  today: string;
  /** The list the row is held in this visit (its stage changed), or null. */
  heldList: JobList | null;
  shown: boolean;
  onChange(): void;
  onSaved(announcement: string): void;
  onGone(): void;
}) {
  const baseId = useId();
  const canWrite = useCanWrite(false);
  const name = jobName(job);
  const stage = useStageSave({
    jobId: job.id,
    serverStage: job.status,
    failureKey: `job-stage-${job.id}`,
    onSaved: ({ job: saved }) => onSaved(stageSavedText(saved.status, jobName(saved))),
  });
  const select = useRef<HTMLSelectElement>(null);

  // Deleted in another tab: say so on the row, and move focus on from the select.
  const [goneSeen, setGoneSeen] = useState(false);
  const gone = stage.problem?.kind === "gone";
  const onGoneEvent = useEffectEvent(onGone);
  useEffect(() => {
    if (!gone || goneSeen) return;
    setGoneSeen(true);
    if (document.activeElement === select.current || document.activeElement === document.body) onGoneEvent();
  }, [gone, goneSeen]);

  const open = listOf(job.status) === "open";
  const host = postingHost(job.url);
  const due = open && job.nextStepDue && job.nextStep ? dueLine(today, job.nextStepDue) : null;
  // Held in the other list than its saved stage belongs to.
  const moves = heldList && heldList !== listOf(stage.saved) ? listOf(stage.saved) : null;
  const failedId = `${baseId}-failed`;

  return (
    <li
      hidden={!shown}
      className="grid gap-1 border-t border-line px-4 py-3 md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_10rem] md:gap-x-4"
    >
      {/* 1. Who: one link holding the company and the role. */}
      <Link
        href={`/jobs/${job.id}`}
        aria-label={`${job.company}, ${job.role}`}
        className="group grid min-h-11 content-start self-start [overflow-wrap:anywhere]"
      >
        <span className="type-body-strong text-accent underline underline-offset-2">{job.company}</span>
        <span className="type-body text-ink underline-offset-2 group-hover:underline">{job.role}</span>
      </Link>

      {/* 2. Next step (open rows only): the step and its due line. */}
      {heldList === "closed" || !open ? (
        <span className="hidden md:block" />
      ) : (
        <div className="grid content-start gap-0.5">
          {job.nextStep ? (
            <p className="type-small max-w-[34em] [overflow-wrap:anywhere]">
              <span className="text-muted">{JOBS_COPY.next}</span> <span className="text-ink">{job.nextStep}</span>
            </p>
          ) : (
            <p className="type-small text-muted">{JOBS_COPY.noNextStep}</p>
          )}
          {due && <p className={cn("type-small", DUE_TONES[due.tone])}>{due.text}</p>}
        </div>
      )}

      {/* 3. Stage and posting; below md a wrapping row under the rest. */}
      <div className="grid content-start gap-1">
        <div className="flex flex-wrap items-center gap-x-3 md:grid md:gap-y-0">
          <label htmlFor={`${baseId}-stage`} className="sr-only">
            {`Stage, ${name}`}
          </label>
          <select
            ref={select}
            id={`${baseId}-stage`}
            data-stage-select={job.id}
            value={stage.value}
            disabled={!canWrite || gone}
            onChange={(e) => {
              if (!isStage(e.target.value)) return;
              onChange();
              stage.change(e.target.value);
            }}
            onBlur={stage.flush}
            aria-describedby={stage.problem?.kind === "failed" ? failedId : undefined}
            className={cn(STAGE_SELECT_STYLES, "w-40")}
          >
            <StageOptions />
          </select>
          {host && (
            <a
              href={job.url}
              target="_blank"
              rel="noopener noreferrer"
              dir="ltr"
              aria-label={`${host}, posting for ${name} (opens in a new tab)`}
              className="type-small inline-flex min-h-11 max-w-full items-center text-accent underline underline-offset-2 [overflow-wrap:anywhere]"
            >
              <span className="min-w-0">
                {host}
                <span aria-hidden="true"> ↗</span>
              </span>
            </a>
          )}
        </div>
        {stage.slow && <p className="type-small text-muted">{JOBS_COPY.saving}</p>}
        {stage.problem?.kind === "failed" && (
          <p className="type-small text-danger">
            <span id={failedId}>{stageFailedText(stage.saved)}</span>{" "}
            <InlineButton
              describedBy={failedId}
              disabled={!canWrite}
              onClick={() => {
                select.current?.focus();
                stage.retry();
              }}
            >
              {JOBS_COPY.tryAgain}
            </InlineButton>
          </p>
        )}
        {gone && <p className="type-small text-danger">{JOBS_COPY.rowDeleted}</p>}
        {moves && <p className="type-small text-muted">{movesLine(moves)}</p>}
      </div>
    </li>
  );
}

// ---- Search and the stage filter (11.15.3), in the address as ?q= and ?stage=

interface JobsFilterControl {
  state: JobsFilter;
  searchId: string;
  setQuery(q: string): void;
  setStage(stage: string): void;
  clear(): void;
}

function useJobsFilter(initial: JobsFilter): JobsFilterControl {
  // The address describes this page only while it is the page showing (see FilterProvider).
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const fromUrl = pathname === PATH ? jobsFilterFromParams(searchParams) : null;

  const [state, setState] = useState(fromUrl ?? initial);
  const [sync, setSync] = useState<UrlSync>({ seen: jobsFilterKey(fromUrl ?? initial), pending: [] });
  if (fromUrl) {
    const next = syncFromUrl(sync, jobsFilterKey(fromUrl));
    if (next) {
      setSync(next.sync);
      if (next.follow) setState(fromUrl);
    }
  }

  const timer = useRef<number | undefined>(undefined);
  const searchId = useId();

  function replaceUrl(next: JobsFilter): string | null {
    window.clearTimeout(timer.current);
    if (window.location.pathname !== PATH) return null;
    const search = jobsFilterSearch(next, window.location.search);
    if (search === window.location.search) return null;
    window.history.replaceState(null, "", `${window.location.pathname}${search}${window.location.hash}`);
    return jobsFilterKey(next);
  }

  function writeUrl(next: JobsFilter) {
    const written = replaceUrl(next);
    if (written) setSync((s) => ({ ...s, pending: [...s.pending, written] }));
  }

  // Shown again: a search typed just before leaving never reached the address, so put it there.
  const restoreUrl = useEffectEvent(() => {
    replaceUrl(state);
  });
  useEffect(() => {
    restoreUrl();
    return () => window.clearTimeout(timer.current);
  }, []);

  return {
    state,
    searchId,
    setQuery(q) {
      const next = { ...state, q };
      setState(next);
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => writeUrl(next), URL_WRITE_DELAY_MS);
    },
    setStage(raw) {
      const next = { ...state, stage: parseStageFilter(raw) };
      setState(next);
      writeUrl(next);
    },
    clear() {
      setState(EMPTY_JOBS_FILTER);
      writeUrl(EMPTY_JOBS_FILTER);
      // The button that called this disappears; keep keyboard focus on the page.
      document.getElementById(searchId)?.focus();
    },
  };
}

function JobsToolbar({ filter, onChange }: { filter: JobsFilterControl; onChange(apply: () => void): void }) {
  const stageId = useId();
  return (
    <div className="flex min-w-0 flex-wrap gap-2">
      <div className="relative min-w-[180px] flex-[1_1_180px]">
        <label htmlFor={filter.searchId} className="sr-only">
          Search this page
        </label>
        <SearchIcon size={18} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted" />
        <input
          id={filter.searchId}
          type="search"
          value={filter.state.q}
          onChange={(e) => {
            const q = e.target.value;
            onChange(() => filter.setQuery(q));
          }}
          placeholder={JOBS_COPY.searchPlaceholder}
          autoComplete="off"
          enterKeyHint="search"
          className="type-input h-11 w-full rounded-md border border-line-strong bg-surface pr-3 pl-9 text-ink"
        />
      </div>
      <div className="w-auto flex-none">
        <label htmlFor={stageId} className="sr-only">
          {JOBS_COPY.stageFilterLabel}
        </label>
        <select
          id={stageId}
          value={filter.state.stage}
          onChange={(e) => {
            const stage = e.target.value;
            onChange(() => filter.setStage(stage));
          }}
          className="type-input h-11 rounded-md border border-line-strong bg-surface px-3 text-ink"
        >
          <option value="all">{JOBS_COPY.allStages}</option>
          <StageOptions />
        </select>
      </div>
    </div>
  );
}
