"use client";

// The "Weak areas" card on /log (design spec 13.8): open weak areas (oldest first) with Resolve, an
// "Add weak area" form at the card's foot, and the fold "Resolved (N)" with Reopen.
//
// Resolve and Reopen are one tap, no Dialog (nothing is lost; each undoes the other). The row moves
// at once (optimistic) and is announced ("Resolved: …"); focus moves to the next row's button, else
// the previous one's, else "Add weak area" (Resolve) or the fold button (Reopen). A failed save puts
// the row back with "Couldn't resolve this. Try again." and the page's save-failed banner. The
// server's fresh list replaces the moved rows when it arrives (the actions revalidate).
import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { addWeakArea, reopenWeakArea, resolveWeakArea } from "@/app/actions/log";
import { LOG_LIMITS, type LogTopicRow, type WeakAreaRow, checkWeakAreaText } from "@/lib/log";
import { focusAfter } from "@/lib/log-form";
import { LOG_COPY, resolvedTitle, weakAreaMeta, weakToggledText } from "@/lib/log-view";
import { CARD_STYLES, Caret, cardTone } from "../Card";
import { cn } from "../cn";
import { INPUT_STYLES, SELECT_STYLES, fieldBorder } from "../form/fields";
import { PlusIcon } from "../icons";
import { callAction } from "../notices";
import { useHoldRefresh } from "../refreshHold";
import { InlineButton } from "../save/SaveLines";
import { useCanWrite, useSaveStatus } from "../save/SaveStatusProvider";
import { Spinner, buttonStyles } from "../ui";
import { ClaudeChip, describe } from "./parts";

/** A row's move waiting for (or refused by) the server: resolved on a date, or reopened (null). */
interface Move {
  resolvedOn: string | null;
  failed: boolean;
}

export function WeakAreasCard({
  open,
  resolved,
  shownOpen,
  shownResolved,
  openResolved,
  filterActive,
  hidden,
  atLimit,
  today,
  topics,
  onAnnounce,
}: {
  /** Every open and resolved weak area, as the server gave them (orders included). */
  open: readonly WeakAreaRow[];
  resolved: readonly WeakAreaRow[];
  /** The ids the search and filter keep. */
  shownOpen: ReadonlySet<string>;
  shownResolved: ReadonlySet<string>;
  /** A search matched a resolved one: the fold opens. */
  openResolved: boolean;
  filterActive: boolean;
  hidden: boolean;
  atLimit: boolean;
  today: string;
  /** Every topic, for the add form's "Topic (optional)" select. */
  topics: readonly Pick<LogTopicRow, "id" | "name">[];
  onAnnounce(text: string): void;
}) {
  const titleId = useId();
  const foldBodyId = useId();
  const limitId = useId();
  const save = useSaveStatus();
  const canWrite = useCanWrite(false);
  const [moves, setMoves] = useState<ReadonlyMap<string, Move>>(new Map());
  const [failures, setFailures] = useState<ReadonlyMap<string, string>>(new Map());
  const [foldChosen, setFoldChosen] = useState(false);
  const [adding, setAdding] = useState(false);
  const addButton = useRef<HTMLButtonElement>(null);
  const foldButton = useRef<HTMLButtonElement>(null);
  const root = useRef<HTMLElement>(null);
  const focusNext = useRef<string | "add" | "fold" | null>(null);

  // A fresh list from the server: drop the moves it now shows (or that it no longer has).
  const [source, setSource] = useState({ open, resolved });
  if (source.open !== open || source.resolved !== resolved) {
    setSource({ open, resolved });
    const all = new Map([...open, ...resolved].map((w) => [w.id, w]));
    const next = new Map([...moves].filter(([wid, m]) => {
      const w = all.get(wid);
      return !!w && (m.failed || (m.resolvedOn === null) !== (w.resolvedOn === null));
    }));
    if (next.size !== moves.size) setMoves(next);
  }

  useEffect(() => {
    const target = focusNext.current;
    if (!target) return;
    focusNext.current = null;
    if (target === "add") return void addButton.current?.focus();
    if (target === "fold") return void foldButton.current?.focus();
    root.current?.querySelector<HTMLElement>(`[data-weak="${target}"]`)?.focus();
  });

  // The rows as shown: moved rows in their new list (resolved ones at the top of Resolved).
  const all = [...open, ...resolved];
  const stateOf = (w: WeakAreaRow) => {
    const m = moves.get(w.id);
    return m && !m.failed ? m.resolvedOn : w.resolvedOn;
  };
  // Kept by the search and filter, in whichever list it was in (a moved row stays shown).
  const shownIds = (w: WeakAreaRow) => shownOpen.has(w.id) || shownResolved.has(w.id);
  const openRows = all
    .filter((w) => stateOf(w) === null)
    .sort((a, b) => (a.openedOn === b.openedOn ? a.createdAt.localeCompare(b.createdAt) : a.openedOn.localeCompare(b.openedOn)));
  const resolvedRows = [
    ...all.filter((w) => w.resolvedOn === null && stateOf(w) !== null),
    ...resolved.filter((w) => stateOf(w) !== null),
  ];
  const openVisible = openRows.filter(shownIds);
  const resolvedVisible = resolvedRows.filter(shownIds);
  const foldOpen = foldChosen || openResolved;

  async function toggle(w: WeakAreaRow, resolve: boolean) {
    if (!canWrite) return;
    const list = resolve ? openVisible : resolvedVisible;
    const next = focusAfter(
      list.map((x) => x.id),
      w.id,
    );
    focusNext.current = next ?? (resolve ? "add" : "fold");
    setMoves((m) => new Map(m).set(w.id, { resolvedOn: resolve ? today : null, failed: false }));
    onAnnounce(weakToggledText(resolve, w.text));
    const failureKey = `weak-${w.id}`;
    const result = await callAction(() => (resolve ? resolveWeakArea(w.id) : reopenWeakArea(w.id)));
    if (result.ok) {
      save.clearFailure(failureKey);
      return;
    }
    if (result.error.code === "signed-out") {
      setMoves((m) => {
        const out = new Map(m);
        out.delete(w.id);
        return out;
      });
      save.markSignedOut();
      return;
    }
    // Back where it was, with the failure line (and the limit's words for Reopen at 50 open).
    setMoves((m) => new Map(m).set(w.id, { resolvedOn: w.resolvedOn, failed: true }));
    setFailures((f) => new Map(f).set(w.id, result.error.code === "limit" ? result.error.message : resolve ? LOG_COPY.resolveFailed : LOG_COPY.reopenFailed));
    if (result.error.code !== "limit") save.reportFailure(failureKey);
  }

  const failureOf = (w: WeakAreaRow) => (moves.get(w.id)?.failed ? failures.get(w.id) : undefined);

  const row = (w: WeakAreaRow, isOpen: boolean) => (
    <WeakRow
      key={w.id}
      weak={w}
      isOpen={isOpen}
      hidden={!shownIds(w)}
      failure={failureOf(w)}
      disabled={!canWrite}
      onToggle={() => {
        setFailures((f) => {
          const out = new Map(f);
          out.delete(w.id);
          return out;
        });
        void toggle(w, isOpen);
      }}
    />
  );

  return (
    <section ref={root} aria-labelledby={titleId} hidden={hidden} className={CARD_STYLES}>
      <div className={cn("flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3.5", cardTone())}>
        <div className="min-w-0 flex-[1_1_220px]">
          <h2 id={titleId} className="type-title">
            {LOG_COPY.weakTitle}
          </h2>
          <p className="type-small max-w-[44em] text-muted">{LOG_COPY.weakSub}</p>
        </div>
        <span className="type-num self-start whitespace-nowrap text-muted">
          <span aria-hidden="true">{openVisible.length}</span>
          <span className="sr-only"> open</span>
        </span>
      </div>
      {openVisible.length === 0 && <p className="type-small border-t border-line px-4 py-3 text-muted">{LOG_COPY.noOpenWeak}</p>}
      {openRows.length > 0 && <ul>{openRows.map((w) => row(w, true))}</ul>}
      <div className="grid gap-2 border-t border-line px-4 pt-2 pb-3">
        {adding ? (
          <AddWeakForm
            topics={topics}
            onDone={(text) => {
              setAdding(false);
              if (text) onAnnounce(`Added “${text}” to your weak areas.`);
              focusNext.current = "add";
            }}
          />
        ) : (
          <button
            ref={addButton}
            type="button"
            onClick={() => setAdding(true)}
            aria-describedby={atLimit ? limitId : undefined}
            className={cn(buttonStyles.ghostSm, "w-fit")}
          >
            <PlusIcon size={18} />
            {LOG_COPY.addWeak}
          </button>
        )}
        {atLimit && !adding && (
          <p id={limitId} className="type-small max-w-[34em] text-warn">
            {LOG_COPY.weakLimitLine}
          </p>
        )}
        {resolvedRows.length > 0 && (
          <div hidden={filterActive && resolvedVisible.length === 0}>
            <button
              ref={foldButton}
              type="button"
              aria-expanded={foldOpen}
              aria-controls={foldBodyId}
              onClick={() => setFoldChosen(!foldOpen)}
              className="type-body-strong flex min-h-11 w-full items-center gap-2 rounded-md text-left"
            >
              <Caret open={foldOpen} className="text-muted" />
              <span>{resolvedTitle(filterActive ? resolvedVisible.length : resolvedRows.length)}</span>
            </button>
            <ul id={foldBodyId} hidden={!foldOpen} className="-mx-4">
              {resolvedRows.map((w) => row(w, false))}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}

function WeakRow({
  weak,
  isOpen,
  hidden,
  failure,
  disabled,
  onToggle,
}: {
  weak: WeakAreaRow;
  isOpen: boolean;
  hidden: boolean;
  failure?: string;
  disabled: boolean;
  onToggle(): void;
}) {
  const failedId = useId();
  const meta = weakAreaMeta(isOpen ? { ...weak, resolvedOn: null } : weak);
  // "Opened 3 Dec" then " · Topic: " and the topic's link (open rows only; 13.8).
  const topicPart = weak.topicName !== null ? ` · Topic: ${weak.topicName}` : "";
  const base = isOpen && topicPart ? meta.slice(0, meta.length - topicPart.length) : meta;
  return (
    <li hidden={hidden} className="hover-row grid gap-1 border-t border-line px-4 py-3 md:grid-cols-[minmax(0,1fr)_auto] md:gap-x-4">
      <div className="grid min-w-0 gap-0.5">
        <p className={cn("type-body [overflow-wrap:anywhere]", isOpen ? "text-ink" : "text-muted")}>{weak.text}</p>
        <p className="type-small flex flex-wrap items-center gap-x-1.5 gap-y-1 text-muted">
          <span>
            {base}
            {weak.topicId && weak.topicName !== null && (
              <>
                {" · Topic: "}
                <Link href={`/log/${weak.topicId}`} className="text-accent underline underline-offset-2 [overflow-wrap:anywhere]">
                  <bdi>{weak.topicName}</bdi>
                </Link>
              </>
            )}
          </span>
          {weak.source === "claude" && <ClaudeChip />}
        </p>
        {failure && (
          <p className="type-small text-danger">
            <span id={failedId}>{failure}</span>{" "}
            <InlineButton describedBy={failedId} disabled={disabled} onClick={onToggle}>
              Try again
            </InlineButton>
          </p>
        )}
      </div>
      <button
        type="button"
        data-weak={weak.id}
        disabled={disabled}
        onClick={onToggle}
        aria-label={`${isOpen ? LOG_COPY.resolve : LOG_COPY.reopen}: ${weak.text}`}
        className={cn(buttonStyles.secondarySm, "w-fit self-start")}
      >
        {isOpen ? LOG_COPY.resolve : LOG_COPY.reopen}
      </button>
    </li>
  );
}

function AddWeakForm({ topics, onDone }: { topics: readonly Pick<LogTopicRow, "id" | "name">[]; onDone(addedText: string | null): void }) {
  const baseId = useId();
  const id = (f: string) => `${baseId}-${f}`;
  const save = useSaveStatus();
  const canWrite = useCanWrite(false);
  const [text, setText] = useState("");
  const [topicId, setTopicId] = useState("");
  // Typed and not added yet: no quiet refresh (M13), which could fail into a full page load.
  useHoldRefresh(text.trim() !== "" || topicId !== "");
  const [error, setError] = useState<string | null>(null);
  const [formError, setFormError] = useState<{ text: string; n: number } | null>(null);
  const [pending, setPending] = useState(false);
  const field = useRef<HTMLInputElement>(null);
  const sorted = [...topics].sort((a, b) => a.name.localeCompare(b.name, "en", { sensitivity: "base" }));

  useEffect(() => field.current?.focus(), []);

  async function submit() {
    if (pending || !canWrite) return;
    const check = checkWeakAreaText(text);
    if (!check.ok) {
      setError(check.message);
      field.current?.focus();
      return;
    }
    setError(null);
    setFormError(null);
    setPending(true);
    const result = await callAction(() => addWeakArea({ text, topicId: topicId || null }));
    setPending(false);
    if (result.ok) return onDone(result.value.weakArea.text);
    const e = result.error;
    if (e.code === "signed-out") return save.markSignedOut();
    if (e.code === "invalid" && e.field === "weakArea") {
      setError(e.message);
      field.current?.focus();
      return;
    }
    setFormError((f) => ({ text: e.code === "limit" || e.code === "invalid" ? e.message : "Couldn't save the weak area. Check your connection and try again.", n: (f?.n ?? 0) + 1 }));
  }

  return (
    <form
      noValidate
      aria-label={LOG_COPY.addWeak}
      className="grid gap-4 py-2"
      onSubmit={(e) => {
        e.preventDefault();
        void submit();
      }}
    >
      <div className="grid min-w-0 gap-1.5">
        <label htmlFor={id("text")} className="type-body-strong w-fit">
          {LOG_COPY.weakAreaLabel}
        </label>
        <p id={id("hint")} className="type-small text-muted">
          {LOG_COPY.weakHint}
        </p>
        <input
          ref={field}
          id={id("text")}
          type="text"
          autoComplete="off"
          value={text}
          maxLength={LOG_LIMITS.weakArea * 2}
          readOnly={save.signedOut || pending}
          onChange={(e) => {
            setText(e.target.value);
            if (error && checkWeakAreaText(e.target.value).ok) setError(null);
          }}
          aria-invalid={error ? true : undefined}
          aria-describedby={describe(id("hint"), error && id("error"))}
          className={cn(INPUT_STYLES, fieldBorder(error))}
        />
        {error && (
          <p id={id("error")} className="type-small text-danger">
            {error}
          </p>
        )}
      </div>
      <div className="grid min-w-0 gap-1.5">
        <label htmlFor={id("topic")} className="type-body-strong w-fit">
          Topic<span className="font-normal text-muted"> (optional)</span>
        </label>
        <select id={id("topic")} value={topicId} disabled={save.signedOut || pending} onChange={(e) => setTopicId(e.target.value)} className={cn(SELECT_STYLES, "border-line-strong")}>
          <option value="">{LOG_COPY.noTopic}</option>
          {sorted.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </select>
      </div>
      {formError && (
        <p key={formError.n} role="alert" className="type-small max-w-[34em] text-danger">
          {formError.text}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <button type="submit" disabled={!canWrite || pending} aria-busy={pending || undefined} className={buttonStyles.primarySm}>
          {pending && <Spinner />}
          {pending ? LOG_COPY.saving : LOG_COPY.saveWeak}
        </button>
        <button type="button" disabled={pending} onClick={() => onDone(null)} className={buttonStyles.secondarySm}>
          {LOG_COPY.cancel}
        </button>
      </div>
    </form>
  );
}
