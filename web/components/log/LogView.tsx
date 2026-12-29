"use client";

// The /log page's streamed part (design spec 13.3 to 13.10): the summary and current focus, "Add
// topic", the toolbar (search and filter), the cards "Due for revision", "Topics", "Learned (N)" and
// "Weak areas", and the empty states. The log comes from the server (lib/my-log.ts getMyLog, already
// in its orders); every action refreshes the page, and the fresh log replaces it.
//
// - Search and the filter live in the address (?q=, ?status=, history.replaceState), tied to this
//   page's own path as the other pages do (lib/filter.ts syncFromUrl): Next keeps this page mounted
//   but hidden while another shows, and useSearchParams() then follows that page.
// - Record revision opens the Dialog; its result goes in the Due card's status line (no toast,
//   13.1), and focus moves to the next row's "Record revision", else the previous one's, else the
//   card's heading, once the fresh log has arrived.
// - One polite live region for the page: "4 topics shown" and the weak areas' announcements.
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useEffectEvent, useId, useRef, useState } from "react";
import { type UrlSync, syncFromUrl } from "@/lib/filter";
import type { LogOverview, LogTopicRow } from "@/lib/log";
import { focusAfter } from "@/lib/log-form";
import {
  EMPTY_LOG_FILTER,
  LOG_COPY,
  LOG_STATUSES,
  LOG_STATUS_LABELS,
  type LogFilter,
  confidenceLine,
  dueFact,
  filterLog,
  isLogFilterActive,
  learnedTitle,
  logEmptyState,
  logFilterFromParams,
  logFilterSearch,
  logShownLine,
  nothingDueLine,
  parseLogStatus,
  revisionSavedText,
  topicGoneText,
} from "@/lib/log-view";
import type { MarkableItem } from "@/lib/marks";
import { CARD_STYLES, CardHead, DISCLOSURE_HEAD, DisclosureButton, cardTone } from "../Card";
import { cn } from "../cn";
import { SearchIcon } from "../icons";
import { useNotices } from "../notices";
import { Facts } from "../PageHeader";
import { useCanWrite } from "../save/SaveStatusProvider";
import { buttonStyles } from "../ui";
import { AddTopic } from "./AddTopic";
import { takeLogBanner } from "./flash";
import { FocusLine } from "./FocusLine";
import { DueText, EmptyBox, TopicChips, WithNames } from "./parts";
import { RecordRevisionDialog, type RevisionOutcome } from "./RecordRevisionDialog";
import { WeakAreasCard } from "./WeakAreas";

const PATH = "/log";
const URL_WRITE_DELAY_MS = 300;
const ANNOUNCE_DELAY_MS = 400;

const filterKey = (f: LogFilter) => JSON.stringify([f.q, f.status]);

/**
 * Where focus goes once the fresh log arrives after a revision: wait while the row is still there
 * as it was ("unchanged", its `updatedAt` before the save) or at all ("gone"), then focus.
 */
type PendingFocus = { topicId: string; waitWhile: { kind: "unchanged"; updatedAt: string } | { kind: "gone" } | null; nextId: string | null };

export function LogView({ log, items, initialFilter }: { log: LogOverview; items: readonly MarkableItem[]; initialFilter: LogFilter }) {
  const notices = useNotices();
  const router = useRouter();
  const filter = useLogFilter(initialFilter);
  const dueHeading = useRef<HTMLHeadingElement>(null);
  const root = useRef<HTMLDivElement>(null);

  // The page's one live region. `n` changes each time, so the same words are announced again.
  const [announce, setAnnounce] = useState<{ text: string; n: number }>({ text: "", n: 0 });
  const say = (text: string) => setAnnounce((a) => ({ text, n: a.n + 1 }));

  // A Delete on a topic's page hands its banner over (components/log/flash.ts).
  const onShown = useEffectEvent(() => {
    const text = takeLogBanner();
    if (text) notices.info(text);
  });
  useEffect(() => onShown(), []);

  const f = filterLog(log, filter.state);
  const active = isLogFilterActive(filter.state);
  const weakTotal = log.weakAreas.open.length + log.weakAreas.resolved.length;
  const hasAny = log.counts.topics > 0 || weakTotal > 0;

  // The Due card's status line (13.6): a new `n` each time, so the same words are announced again.
  const [dueStatus, setDueStatus] = useState<{ text: string; names: string[]; n: number } | null>(null);
  const [recording, setRecording] = useState<LogTopicRow | null>(null);
  const pendingFocus = useRef<PendingFocus | null>(null);

  // "4 topics shown", 400 ms after the last search or filter change; silent on first load. The
  // Due card's line is cleared at once.
  const key = filterKey(filter.state);
  const firstKey = useRef(key);
  useEffect(() => {
    if (key === firstKey.current) return;
    firstKey.current = "";
    const timer = window.setTimeout(() => say(logShownLine(f.topicsShown, f.weakShown)), ANNOUNCE_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [key, f.topicsShown, f.weakShown]);

  function changeFilter(next: () => void) {
    setDueStatus(null);
    next();
  }

  // After a revision: once the fresh log shows the change, focus the row's button if it is still
  // due, else the next row's, else the previous one's, else the card's heading.
  useEffect(() => {
    const p = pendingFocus.current;
    if (!p) return;
    const row = log.due.find((t) => t.id === p.topicId);
    if (row && p.waitWhile && (p.waitWhile.kind === "gone" || row.updatedAt === p.waitWhile.updatedAt)) return;
    pendingFocus.current = null;
    const target = row ? row.id : p.nextId;
    const button = target ? root.current?.querySelector<HTMLElement>(`[data-record="${target}"]`) : null;
    if (button && button.getClientRects().length > 0) button.focus();
    else dueHeading.current?.focus();
  });

  function recorded(topic: LogTopicRow, outcome: RevisionOutcome) {
    setRecording(null);
    const nextId = focusAfter(
      f.due.map((t) => t.id),
      topic.id,
    );
    if (outcome.kind === "signed-out") return;
    const n = (dueStatus?.n ?? 0) + 1;
    if (outcome.kind === "gone") {
      setDueStatus({ text: topicGoneText(topic.name), names: [topic.name], n });
      pendingFocus.current = { topicId: topic.id, waitWhile: { kind: "gone" }, nextId };
      router.refresh();
      return;
    }
    const text = revisionSavedText(outcome.result, outcome);
    setDueStatus({ text, names: [outcome.topic.name, ...(outcome.weakArea ? [outcome.weakArea.text] : [])], n });
    // A row that stays (back-dated) keeps focus on its own button.
    pendingFocus.current = outcome.moved
      ? { topicId: topic.id, waitWhile: { kind: "unchanged", updatedAt: topic.updatedAt }, nextId }
      : { topicId: topic.id, waitWhile: null, nextId: topic.id };
  }

  const allTopics = [...log.due, ...log.upcoming, ...log.learned];
  const shownWeakOpen = new Set(f.weakOpen.map((w) => w.id));
  const shownWeakResolved = new Set(f.weakResolved.map((w) => w.id));
  const empty = hasAny && active ? logEmptyState(f, filter.state) : null;
  const showDue = log.due.length + log.upcoming.length > 0 || dueStatus !== null;

  return (
    <div ref={root} className="contents">
      {hasAny ? (
        <div className="grid gap-3">
          <Facts
            facts={[
              { label: LOG_COPY.dueFact, value: dueFact(log.counts) },
              { label: LOG_COPY.learnedFact, value: log.counts.learned.toLocaleString("en-GB") },
              { label: LOG_COPY.openWeakFact, value: log.counts.openWeak.toLocaleString("en-GB") },
            ]}
          />
          <FocusLine focus={log.currentFocus} />
        </div>
      ) : (
        <FocusLine focus={log.currentFocus} />
      )}

      <AddTopic atLimit={log.counts.topics >= log.max.topics} today={log.today} items={items} />

      {!hasAny && <EmptyBox>{LOG_COPY.empty}</EmptyBox>}
      {hasAny && <LogToolbar filter={filter} onChange={changeFilter} />}

      {showDue && (
        <section aria-labelledby={`${filter.searchId}-due`} hidden={active && f.due.length === 0 && dueStatus === null} className={CARD_STYLES}>
          <div className={cn("flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3.5", cardTone())}>
            <div className="min-w-0 flex-[1_1_220px]">
              <h2 ref={dueHeading} id={`${filter.searchId}-due`} tabIndex={-1} className="type-title w-fit">
                {LOG_COPY.dueTitle}
              </h2>
              <p className="type-small max-w-[44em] text-muted">{LOG_COPY.dueSub}</p>
            </div>
            <span className="type-num self-start whitespace-nowrap text-muted">
              <span aria-hidden="true">{f.due.length}</span>
              <span className="sr-only">{f.due.length === 1 ? " topic due" : " topics due"}</span>
            </span>
          </div>
          <p role="status" className="type-small border-t border-line px-4 py-2 text-ink [overflow-wrap:anywhere] empty:sr-only">
            {dueStatus && (
              <span key={dueStatus.n}>
                <WithNames text={dueStatus.text} names={dueStatus.names} />
              </span>
            )}
          </p>
          {log.due.length === 0 ? (
            <p className="type-small border-t border-line px-4 py-3 text-muted">{nothingDueLine(log.upcoming)}</p>
          ) : (
            <ul>
              {f.due.map((t) => (
                <DueRow key={t.id} topic={t} today={log.today} onRecord={() => setRecording(t)} />
              ))}
            </ul>
          )}
        </section>
      )}

      {log.upcoming.length > 0 && (
        <TopicsCard title={LOG_COPY.topicsTitle} sub={LOG_COPY.topicsSub} topics={f.upcoming} today={log.today} hidden={f.upcoming.length === 0} />
      )}

      {log.learned.length > 0 && (
        <LearnedFold count={active ? f.learned.length : log.learned.length} hidden={f.learned.length === 0} forceOpen={f.openLearned}>
          <TopicList topics={f.learned} today={log.today} />
        </LearnedFold>
      )}

      {hasAny && (
        <WeakAreasCard
          open={log.weakAreas.open}
          resolved={log.weakAreas.resolved}
          shownOpen={shownWeakOpen}
          shownResolved={shownWeakResolved}
          openResolved={f.openResolved}
          filterActive={active}
          hidden={active && f.weakShown === 0}
          atLimit={log.counts.openWeak >= log.max.openWeak}
          today={log.today}
          topics={allTopics}
          onAnnounce={say}
        />
      )}

      {empty && (
        <EmptyBox
          action={
            empty.clear ? (
              <button type="button" className={buttonStyles.secondary} onClick={() => changeFilter(filter.clear)}>
                {LOG_COPY.clear}
              </button>
            ) : undefined
          }
        >
          {empty.text}
        </EmptyBox>
      )}

      {recording && (
        <RecordRevisionDialog
          key={recording.id}
          topic={recording}
          today={log.today}
          onCancel={() => setRecording(null)}
          onDone={(outcome) => recorded(recording, outcome)}
        />
      )}

      <p role="status" aria-live="polite" className="sr-only">
        <span key={announce.n}>{announce.text}</span>
      </p>
    </div>
  );
}

// ---- Rows (13.6, 13.7)

function NameLine({ topic }: { topic: LogTopicRow }) {
  return (
    <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
      <Link href={`/log/${topic.id}`} className="type-body-strong min-w-0 text-accent underline underline-offset-2 [overflow-wrap:anywhere]">
        {topic.name}
      </Link>
      <TopicChips topic={topic} />
    </div>
  );
}

function DueRow({ topic, today, onRecord }: { topic: LogTopicRow; today: string; onRecord(): void }) {
  const canWrite = useCanWrite(false);
  return (
    <li className="hover-row grid gap-1 border-t border-line px-4 py-3 md:grid-cols-[minmax(0,1fr)_auto] md:gap-x-4">
      <NameLine topic={topic} />
      <DueText topic={topic} today={today} className="type-small md:col-start-1" />
      <button
        type="button"
        data-record={topic.id}
        disabled={!canWrite}
        onClick={onRecord}
        aria-label={`${LOG_COPY.record}: ${topic.name}`}
        className={cn(buttonStyles.secondarySm, "mt-1 w-fit md:col-start-2 md:row-span-2 md:row-start-1 md:mt-0 md:self-start")}
      >
        {LOG_COPY.record}
      </button>
    </li>
  );
}

function TopicRow({ topic, today }: { topic: LogTopicRow; today: string }) {
  const confidence = confidenceLine(topic.confidence);
  return (
    <li className="hover-row grid gap-1 border-t border-line px-4 py-3 md:grid-cols-[minmax(0,1fr)_12rem] md:gap-x-4">
      <NameLine topic={topic} />
      <div className="grid content-start gap-0.5">
        <DueText topic={topic} today={today} className="type-small" />
        {confidence && <p className="type-small text-muted">{confidence}</p>}
      </div>
    </li>
  );
}

function TopicList({ topics, today }: { topics: readonly LogTopicRow[]; today: string }) {
  return (
    <ul>
      {topics.map((t) => (
        <TopicRow key={t.id} topic={t} today={today} />
      ))}
    </ul>
  );
}

function TopicsCard({ title, sub, topics, today, hidden }: { title: string; sub: string; topics: readonly LogTopicRow[]; today: string; hidden: boolean }) {
  const titleId = useId();
  return (
    <section aria-labelledby={titleId} hidden={hidden} className={CARD_STYLES}>
      <div className={cn("flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3.5", cardTone())}>
        <div className="min-w-0 flex-[1_1_220px]">
          <h2 id={titleId} className="type-title">
            {title}
          </h2>
          <p className="type-small max-w-[44em] text-muted">{sub}</p>
        </div>
        <span className="type-num self-start whitespace-nowrap text-muted">
          <span aria-hidden="true">{topics.length}</span>
          <span className="sr-only">{topics.length === 1 ? " topic" : " topics"}</span>
        </span>
      </div>
      <TopicList topics={topics} today={today} />
    </section>
  );
}

/** "Learned (N)": closed on every visit (not stored), opened while a search or the Learned filter matches inside. */
function LearnedFold({ count, hidden, forceOpen, children }: { count: number; hidden: boolean; forceOpen: boolean; children: React.ReactNode }) {
  const titleId = useId();
  const bodyId = useId();
  const [chosen, setChosen] = useState(false);
  const open = chosen || forceOpen;
  return (
    <section aria-labelledby={titleId} hidden={hidden} className={CARD_STYLES}>
      <CardHead
        className={cn(DISCLOSURE_HEAD, cardTone(!open))}
        titleId={titleId}
        title={
          <DisclosureButton open={open} controls={bodyId} onClick={() => setChosen(!open)}>
            {learnedTitle(count)}
          </DisclosureButton>
        }
        sub={LOG_COPY.learnedSub}
      />
      <div id={bodyId} hidden={!open}>
        {children}
      </div>
    </section>
  );
}

// ---- Search and the filter (13.10), in the address as ?q= and ?status=

interface LogFilterControl {
  state: LogFilter;
  searchId: string;
  setQuery(q: string): void;
  setStatus(status: string): void;
  clear(): void;
}

function useLogFilter(initial: LogFilter): LogFilterControl {
  // The address describes this page only while it is the page showing (see FilterProvider).
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const fromUrl = pathname === PATH ? logFilterFromParams(searchParams) : null;

  const [state, setState] = useState(fromUrl ?? initial);
  const [sync, setSync] = useState<UrlSync>({ seen: filterKey(fromUrl ?? initial), pending: [] });
  if (fromUrl) {
    const next = syncFromUrl(sync, filterKey(fromUrl));
    if (next) {
      setSync(next.sync);
      if (next.follow) setState(fromUrl);
    }
  }

  const timer = useRef<number | undefined>(undefined);
  const searchId = useId();

  function replaceUrl(next: LogFilter): string | null {
    window.clearTimeout(timer.current);
    if (window.location.pathname !== PATH) return null;
    const search = logFilterSearch(next, window.location.search);
    if (search === window.location.search) return null;
    window.history.replaceState(null, "", `${window.location.pathname}${search}${window.location.hash}`);
    return filterKey(next);
  }

  function writeUrl(next: LogFilter) {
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
    setStatus(raw) {
      const next = { ...state, status: parseLogStatus(raw) };
      setState(next);
      writeUrl(next);
    },
    clear() {
      setState(EMPTY_LOG_FILTER);
      writeUrl(EMPTY_LOG_FILTER);
      // The button that called this disappears; keep keyboard focus on the page.
      document.getElementById(searchId)?.focus();
    },
  };
}

function LogToolbar({ filter, onChange }: { filter: LogFilterControl; onChange(apply: () => void): void }) {
  const statusId = useId();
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
          placeholder={LOG_COPY.searchPlaceholder}
          autoComplete="off"
          enterKeyHint="search"
          className="type-input h-11 w-full rounded-md border border-line-strong bg-surface pr-3 pl-9 text-ink"
        />
      </div>
      <div className="w-auto flex-none">
        <label htmlFor={statusId} className="sr-only">
          {LOG_COPY.filterLabel}
        </label>
        <select
          id={statusId}
          value={filter.state.status}
          onChange={(e) => {
            const status = e.target.value;
            onChange(() => filter.setStatus(status));
          }}
          className="type-input h-11 rounded-md border border-line-strong bg-surface px-3 text-ink"
        >
          {LOG_STATUSES.map((s) => (
            <option key={s} value={s}>
              {LOG_STATUS_LABELS[s]}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
