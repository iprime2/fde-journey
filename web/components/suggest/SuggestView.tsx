"use client";

// /suggest (design spec 11.14.2): the "New suggestion" card and the "Your suggestions" card. They
// share the list, because sending adds a row at the top and the limit line follows the number
// waiting. The list comes from the server; Send and Withdraw refresh the page, and the fresh list
// then replaces the local one.
//
// "Your suggestions" has its own status line (role="status", in the DOM from the first render) and
// error line (role="alert") under the list, like the form card. Withdraw is one tap (nothing is
// lost: the row stays, as Withdrawn); focus then moves to the next row's Withdraw below, else the
// nearest one above, else the card's h2.
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { withdrawSuggestion } from "@/app/actions/suggestions";
import type { SuggestTaskGroup } from "@/lib/content-tasks";
import { SUGGEST_COPY, atSuggestionLimit, focusAfterWithdraw, myKindLine, outcomeOf, sentLine, suggestionChip } from "@/lib/suggest-view";
import type { MySuggestion } from "@/lib/suggestions";
import type { TimeZone } from "@/lib/time-zone";
import { CARD_STYLES } from "../Card";
import { callAction } from "../notices";
import { useCanWrite, useSaveStatus } from "../save/SaveStatusProvider";
import { Spinner, StatusChip, buttonStyles } from "../ui";
import { SuggestForm } from "./SuggestForm";

export function SuggestView({
  initial,
  groups,
  task,
  timeZone,
}: {
  initial: MySuggestion[];
  groups: SuggestTaskGroup[];
  task: string | null;
  timeZone: TimeZone;
}) {
  // The server's list; a fresh one (after any action refreshes the page) replaces the local copy.
  const [seen, setSeen] = useState(initial);
  const [items, setItems] = useState(initial);
  if (initial !== seen) {
    setSeen(initial);
    setItems(initial);
  }

  return (
    <>
      <SuggestForm
        key={task ?? ""}
        task={task}
        groups={groups}
        atLimit={atSuggestionLimit(items)}
        onSent={(s) => setItems((list) => [s, ...list.filter((x) => x.id !== s.id)])}
      />
      <YourSuggestions items={items} timeZone={timeZone} onChange={(s) => setItems((list) => list.map((x) => (x.id === s.id ? s : x)))} />
    </>
  );
}

/** A line with a learner's title in it, isolated with <bdi> (design spec 11.14.4, "Escaping"). */
function Titled({ before, title, after }: { before: string; title: string; after: string }) {
  return (
    <>
      {before}“<bdi>{title}</bdi>”{after}
    </>
  );
}

function YourSuggestions({ items, timeZone, onChange }: { items: MySuggestion[]; timeZone: TimeZone; onChange(s: MySuggestion): void }) {
  const titleId = useId();
  const root = useRef<HTMLElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const router = useRouter();
  const save = useSaveStatus();
  const canWrite = useCanWrite(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [status, setStatus] = useState<React.ReactNode>(null);
  // `n` changes on every Withdraw, so the same words are announced again.
  const [error, setError] = useState<{ line: React.ReactNode; n: number } | null>(null);

  // Focus asked for after a Withdraw: a row's Withdraw button, or the card's h2 (null id).
  const focusNext = useRef<{ id: string | null } | null>(null);
  useEffect(() => {
    const target = focusNext.current;
    if (!target) return;
    focusNext.current = null;
    const button = target.id ? root.current?.querySelector<HTMLButtonElement>(`[data-withdraw="${target.id}"]`) : null;
    (button ?? heading.current)?.focus();
  });

  async function withdraw(s: MySuggestion) {
    if (busy || !canWrite) return;
    const n = (error?.n ?? 0) + 1;
    setBusy(s.id);
    setStatus(null);
    setError(null);
    // Worked out before the list changes: the rows that keep a Withdraw, in order.
    const next = focusAfterWithdraw(
      items.map((x) => x.id),
      new Set(items.filter((x) => x.status === "waiting" && x.id !== s.id).map((x) => x.id)),
      s.id,
    );
    const result = await callAction(() => withdrawSuggestion(s.id));
    setBusy(null);
    if (result.ok) {
      onChange(result.value.suggestion);
      setStatus(<Titled before="Withdrew " title={s.title} after="." />);
      focusNext.current = { id: next };
      return;
    }
    const code = result.error.code;
    if (code === "signed-out") {
      save.markSignedOut();
      return;
    }
    if (code === "not-waiting" || code === "not-found") {
      // An admin decided it a moment ago (or it's gone): show the row as it really is now.
      setError({
        line: code === "not-waiting" ? <Titled before="An admin already looked at " title={s.title} after=", so it can't be withdrawn." /> : result.error.message,
        n,
      });
      router.refresh();
      focusNext.current = { id: next };
      return;
    }
    setError({ line: <Titled before="Couldn't withdraw " title={s.title} after=". Try again." />, n });
    focusNext.current = { id: s.id };
  }

  return (
    <section ref={root} aria-labelledby={titleId} className={CARD_STYLES}>
      <div className="px-4 py-3.5">
        <h2 ref={heading} id={titleId} tabIndex={-1} className="type-title w-fit">
          {SUGGEST_COPY.listTitle}
        </h2>
        <p className="type-small max-w-[34em] text-muted">{SUGGEST_COPY.listSub}</p>
      </div>
      <div className="grid gap-1 px-4 pb-4">
        {items.length === 0 ? (
          <p className="type-small text-muted">{SUGGEST_COPY.empty}</p>
        ) : (
          <ul className="grid">
            {items.map((s) => (
              <SuggestionRow
                key={s.id}
                suggestion={s}
                timeZone={timeZone}
                withdrawing={busy === s.id}
                disabled={!canWrite || busy !== null}
                onWithdraw={() => void withdraw(s)}
              />
            ))}
          </ul>
        )}
        <p role="status" className="type-small max-w-[34em] text-ink empty:sr-only">
          {status}
        </p>
        {error && (
          <p key={error.n} role="alert" className="type-small max-w-[34em] text-danger">
            {error.line}
          </p>
        )}
      </div>
    </section>
  );
}

function SuggestionRow({
  suggestion: s,
  timeZone,
  withdrawing,
  disabled,
  onWithdraw,
}: {
  suggestion: MySuggestion;
  timeZone: TimeZone;
  withdrawing: boolean;
  disabled: boolean;
  onWithdraw(): void;
}) {
  const outcome = outcomeOf(s, timeZone);
  return (
    <li className="grid gap-1 border-t border-line py-3 first:border-t-0">
      <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1">
        <p className="type-body-strong min-w-0 text-ink [overflow-wrap:anywhere]">{s.title}</p>
        <StatusChip chip={suggestionChip(s.status)} />
      </div>
      <p className="type-small max-w-[34em] text-muted [overflow-wrap:anywhere]">{myKindLine(s)}</p>
      <p className="type-small text-muted [overflow-wrap:anywhere]">{sentLine(s, timeZone)}</p>
      {s.status === "waiting" && (
        <button
          type="button"
          data-withdraw={s.id}
          onClick={onWithdraw}
          disabled={disabled}
          aria-busy={withdrawing || undefined}
          className={`${buttonStyles.secondarySm} mt-1 w-fit`}
        >
          {withdrawing && <Spinner />}
          {withdrawing ? SUGGEST_COPY.withdrawing : SUGGEST_COPY.withdraw}
          <span className="sr-only">
            {" "}
            “<bdi>{s.title}</bdi>”
          </span>
        </button>
      )}
      {outcome && (
        <div className="grid justify-items-start">
          <p className="type-small max-w-[34em] text-ink">{outcome.text}</p>
          {outcome.link && (
            <Link href={outcome.link.href} className="type-small inline-flex min-h-11 items-center gap-1 font-semibold text-accent">
              <span aria-hidden="true">{outcome.link.label}</span>
              <span className="sr-only">
                See “<bdi>{s.title}</bdi>” on {outcome.link.place}
              </span>
              <span aria-hidden="true">→</span>
            </Link>
          )}
        </div>
      )}
    </li>
  );
}
