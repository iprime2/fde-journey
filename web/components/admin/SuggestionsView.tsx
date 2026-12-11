"use client";

// Admin Suggestions (design spec 11.14.4): the waiting suggestions, oldest first, then the decided
// ones, newest decision first, 50 at a time ("Show 50 more"). Cards at every width (a learner's
// text and full link don't fit a table cell), in two parts from xl. Everything a learner wrote is
// plain text; their link is shown in full with rel="nofollow".
//
// "Use as draft" is a link to the prefilled add form. "Decline" opens a destructive Dialog (it
// can't be undone); the card then moves to the top of Decided and focus goes to the next waiting
// card's "Use as draft", else the previous one's, else the "Waiting" heading.
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { declineSuggestion, loadSuggestionsForAdmin } from "@/app/actions/suggestions";
import { formatCount, formatIstDate, formatIstDateTime } from "@/lib/admin-format";
import type { TaskRef } from "@/lib/content-view";
import { adminKindLine, adminSuggestionChip, declineBody, declinedBanner, decidedLine, focusAfterDecline } from "@/lib/suggest-view";
import type { AdminSuggestion, AdminSuggestionList } from "@/lib/suggestions";
import { cn } from "../cn";
import { type ConfirmOutcome, ConfirmDialog } from "../Dialog";
import { callAction, useActionFailure, useNotices } from "../notices";
import { useHoldRefresh } from "../refreshHold";
import { useCanWrite, useSaveStatus } from "../save/SaveStatusProvider";
import { ExternalLink, Spinner, StatusChip, buttonStyles } from "../ui";
import { PersonCell } from "./Person";
import { EmptyBox } from "./ResponsiveTable";

export function SuggestionsView({ list, tasks }: { list: AdminSuggestionList; tasks: TaskRef[] }) {
  const router = useRouter();
  const notices = useNotices();
  const save = useSaveStatus();
  const failure = useActionFailure();
  const canWrite = useCanWrite(false);
  const waitingTitleId = useId();
  const decidedTitleId = useId();
  const root = useRef<HTMLDivElement>(null);
  const waitingHeading = useRef<HTMLHeadingElement>(null);
  const taskMap = new Map(tasks.map((t) => [t.id, t]));

  // The server's lists; a fresh reading (Decline refreshes the page) replaces the local copy.
  const [source, setSource] = useState(list);
  const [waiting, setWaiting] = useState(list.waiting);
  const [waitingTotal, setWaitingTotal] = useState(list.waitingTotal);
  const [decided, setDecided] = useState(list.decided);
  const [nextOffset, setNextOffset] = useState(list.nextOffset);
  if (list !== source) {
    setSource(list);
    setWaiting(list.waiting);
    setWaitingTotal(list.waitingTotal);
    setDecided(list.decided);
    setNextOffset(list.nextOffset);
  }
  // Once "Load more" has added rows, a quiet refresh (M13) would cut the list back to its first page.
  useHoldRefresh(nextOffset !== list.nextOffset);
  const [declining, setDeclining] = useState<AdminSuggestion | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);

  // Focus asked for after an action, moved once the cards it names are rendered: an element, or the
  // "Waiting" heading (null).
  const focusNext = useRef<{ selector: string | null } | null>(null);
  // Where focus goes once the Decline dialog has closed (it returns focus to its opener first).
  const afterDecline = useRef<{ selector: string | null } | null>(null);
  useEffect(() => {
    const target = focusNext.current;
    if (!target) return;
    focusNext.current = null;
    const el = target.selector ? root.current?.querySelector<HTMLElement>(target.selector) : null;
    (el ?? waitingHeading.current)?.focus();
  });

  /** After a decline (or finding it already decided): the next or previous "Use as draft", from the list before it changes. */
  function focusAfter(id: string) {
    const next = focusAfterDecline(
      waiting.map((s) => s.id),
      id,
    );
    afterDecline.current = { selector: next ? `[data-use-draft="${next}"]` : null };
  }

  async function decline(s: AdminSuggestion): Promise<ConfirmOutcome> {
    const result = await callAction(() => declineSuggestion(s.id));
    if (result.ok) {
      const updated = result.value.suggestion;
      setWaiting((list) => list.filter((x) => x.id !== s.id));
      setWaitingTotal((n) => Math.max(0, n - 1));
      setDecided((list) => [updated, ...list.filter((x) => x.id !== s.id)]);
      notices.info(declinedBanner(s.title, s.suggestedBy.name));
      focusAfter(s.id);
      return null;
    }
    if (result.error.code === "not-waiting" || result.error.code === "not-found") {
      // Another admin acted, or the learner withdrew it: nothing changed here; show the lists as they are now.
      notices.info(result.error.message);
      focusAfter(s.id);
      router.refresh();
      return null;
    }
    return failure(result.error);
  }

  async function loadMore() {
    if (nextOffset === null || loadingMore) return;
    setLoadingMore(true);
    const result = await callAction(() => loadSuggestionsForAdmin(nextOffset));
    setLoadingMore(false);
    if (!result.ok) {
      if (result.error.code === "signed-out") save.markSignedOut();
      else notices.error(result.error.message);
      return;
    }
    const fresh = result.value.decided.filter((r) => !decided.some((x) => x.id === r.id));
    setDecided((list) => [...list, ...fresh]);
    setNextOffset(result.value.nextOffset);
    if (fresh[0]) focusNext.current = { selector: `[data-card-title="${fresh[0].id}"]` };
  }

  return (
    <div ref={root} className="grid gap-5 lg:gap-6">
      <section aria-labelledby={waitingTitleId} className="grid gap-3">
        <div className="grid gap-0.5">
          <h2 ref={waitingHeading} id={waitingTitleId} tabIndex={-1} className="type-title flex w-fit items-baseline gap-2">
            Waiting
            <span className="type-num font-normal text-muted">{formatCount(waitingTotal)}</span>
          </h2>
          <p className="type-small text-muted">Oldest first. Use one as a draft to add it, or decline it.</p>
        </div>
        {waiting.length === 0 ? (
          <EmptyBox>Nothing waiting. When learners suggest something, it shows up here.</EmptyBox>
        ) : (
          <ul className="grid gap-3">
            {waiting.map((s) => (
              <SuggestionCard key={s.id} suggestion={s} task={s.taskId ? taskMap.get(s.taskId) : undefined} canWrite={canWrite} onDecline={() => setDeclining(s)} />
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby={decidedTitleId} className="grid gap-3">
        <div className="grid gap-0.5">
          <h2 id={decidedTitleId} tabIndex={-1} className="type-title w-fit">
            Decided
          </h2>
          <p className="type-small text-muted">Newest first.</p>
        </div>
        {decided.length === 0 ? (
          <p className="type-small text-muted">Nothing decided yet.</p>
        ) : (
          <ul className="grid gap-3">
            {decided.map((s) => (
              <SuggestionCard key={s.id} suggestion={s} task={s.taskId ? taskMap.get(s.taskId) : undefined} canWrite={canWrite} />
            ))}
          </ul>
        )}
        {nextOffset !== null && (
          <button type="button" onClick={() => void loadMore()} disabled={loadingMore} aria-busy={loadingMore || undefined} className={cn(buttonStyles.secondary, "w-fit")}>
            {loadingMore && <Spinner />}
            Show 50 more
          </button>
        )}
      </section>

      {declining && (
        <ConfirmDialog
          tone="danger"
          title={
            <>
              Decline “<bdi>{declining.title}</bdi>”?
            </>
          }
          body={declineBody(declining.suggestedBy.name)}
          confirmLabel="Decline"
          pendingLabel="Declining…"
          onConfirm={() => decline(declining)}
          onClose={(reason) => {
            setDeclining(null);
            const target = afterDecline.current;
            afterDecline.current = null;
            if (reason === "done" && target) focusNext.current = target;
          }}
        />
      )}
    </div>
  );
}

const FACT_TERM = "type-label text-muted";
const FACT_VALUE = "type-small max-w-[34em] text-ink [overflow-wrap:anywhere]";

function SuggestionCard({
  suggestion: s,
  task,
  canWrite,
  onDecline,
}: {
  suggestion: AdminSuggestion;
  task: TaskRef | undefined;
  canWrite: boolean;
  /** Waiting cards only. */
  onDecline?: () => void;
}) {
  const titleId = useId();
  const decided = decidedLine(s, formatIstDate);
  return (
    <li>
      <article
        aria-labelledby={titleId}
        className="grid gap-3 rounded-lg border border-line bg-surface px-4 py-3.5 xl:grid-cols-[minmax(0,1fr)_240px] xl:gap-6"
      >
        <div className="grid min-w-0 content-start gap-2">
          <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1">
            <h3 id={titleId} tabIndex={-1} data-card-title={s.id} className="type-body-strong min-w-0 text-ink [overflow-wrap:anywhere]">
              {s.title}
            </h3>
            <StatusChip chip={adminSuggestionChip(s.status)} />
          </div>
          <p className="type-small text-muted [overflow-wrap:anywhere]">{adminKindLine(s.kind, task)}</p>
          <p className="type-small">
            <ExternalLink href={s.url} nofollow dir="ltr">
              {s.url}
            </ExternalLink>
          </p>
          <dl className="grid gap-2">
            <div className="grid gap-0.5">
              <dt className={FACT_TERM}>By</dt>
              <dd className={cn(FACT_VALUE, !s.by && "text-muted")}>{s.by || "Not given"}</dd>
            </div>
            <div className="grid gap-0.5">
              <dt className={FACT_TERM}>Why it&apos;s worth it</dt>
              <dd className={cn(FACT_VALUE, "whitespace-pre-line")}>{s.why}</dd>
            </div>
          </dl>
        </div>

        <div className="grid min-w-0 content-start gap-3 xl:border-l xl:border-line xl:pl-6">
          <dl className="grid gap-2">
            <div className="grid gap-1">
              <dt className={FACT_TERM}>Suggested by</dt>
              <dd className="min-w-0">
                <PersonCell person={s.suggestedBy} />
              </dd>
            </div>
            <div className="grid gap-0.5">
              <dt className={FACT_TERM}>Sent</dt>
              <dd className="type-num text-ink">{formatIstDateTime(s.createdAt)}</dd>
            </div>
          </dl>
          {decided && (
            <div className="grid justify-items-start">
              <p className="type-small text-muted [overflow-wrap:anywhere]">{decided}</p>
              {s.status === "accepted" && s.item && (
                <Link href={`/admin/content/${s.item.id}`} className="type-small inline-flex min-h-11 items-center font-semibold text-accent">
                  Open the item
                  <span className="sr-only">
                    {" "}
                    made from “<bdi>{s.title}</bdi>”
                  </span>
                </Link>
              )}
            </div>
          )}
          {s.status === "waiting" && onDecline && (
            <div className="flex flex-col items-start gap-2 min-[360px]:flex-row min-[360px]:flex-wrap">
              <Link href={`/admin/content/new?suggestion=${s.id}`} data-use-draft={s.id} className={cn(buttonStyles.secondarySm, "w-fit")} aria-label={`Use as draft: “${s.title}”`}>
                Use as draft
              </Link>
              <button type="button" onClick={onDecline} disabled={!canWrite} className={cn(buttonStyles.dangerSecondarySm, "w-fit")}>
                Decline
                <span className="sr-only">
                  {" "}
                  “<bdi>{s.title}</bdi>”
                </span>
              </button>
            </div>
          )}
        </div>
      </article>
    </li>
  );
}
