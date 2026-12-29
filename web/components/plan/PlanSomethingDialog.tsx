"use client";

// The "Plan something" Dialog (design spec 15.7): a form-variant Dialog of fixed size (so it doesn't
// jump as results change), at the top of the screen below md so the keyboard never covers the
// search. Mount it only while it is open.
//
// - Header: "Plan something", "Done" at the top right (closes, as Escape does; never while an add is
//   on its way), and "For 14 to 20 Dec. 8 of 15 planned.", which follows each add.
// - "Day" above the tabs: it stays as chosen while the Dialog is open and applies to both tabs.
// - Tabs (WAI-ARIA, automatic activation): "Pick an item" (a search over every item the person can
//   see; In progress and starred items first) and "Write a task". Arrow keys, Home and End move
//   between them; only the selected tab is in the Tab order.
// - After an add, the row's "Add" becomes "Added", the Dialog's polite region says "Added:
//   Chunking strategies, Wednesday.", and focus moves to the next row's "Add" (else the previous
//   one's, else the search field). The page behind refreshes.
// - Answers both tabs share go in the error line under the tabs.
import { useEffect, useId, useRef, useState } from "react";
import { addPlanEntry } from "@/app/actions/plan";
import { dateIn } from "@/lib/dates";
import { PLAN_MESSAGES, type PlanDay, type PlanEntryView, type PlanPickItem, type PlanWeekView, checkTaskText, dayOptions } from "@/lib/plan";
import { PLAN_COPY, addedText, dialogSubLine, foundText, nextAddable, noMatchText, pickGroups, searchPicks, showingText } from "@/lib/plan-view";
import { cn } from "../cn";
import { INPUT_STYLES, SELECT_STYLES, fieldBorder } from "../form/fields";
import { CheckIcon, SearchIcon } from "../icons";
import { WithNames, describe } from "../log/parts";
import { callAction } from "../notices";
import { useCanWrite } from "../save/SaveStatusProvider";
import { Spinner, buttonStyles } from "../ui";

type Tab = "pick" | "task";
const TABS: readonly Tab[] = ["pick", "task"];
const ANNOUNCE_DELAY_MS = 400;

type Line = { text: string; names: string[]; n: number };

export function PlanSomethingDialog({
  view,
  items,
  readOnly,
  onAdded,
  onClose,
}: {
  view: Pick<PlanWeekView, "week" | "label" | "today" | "timeZone" | "counts">;
  items: readonly PlanPickItem[];
  readOnly: boolean;
  onAdded(entry: PlanEntryView): void;
  onClose(reason: "done" | "signed-out"): void;
}) {
  const baseId = useId();
  const id = (f: string) => `${baseId}-${f}`;
  const canWrite = useCanWrite(readOnly);
  const dialog = useRef<HTMLDialogElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const taskField = useRef<HTMLInputElement>(null);
  const doneButton = useRef<HTMLButtonElement>(null);
  const tabRefs = useRef<Record<Tab, HTMLButtonElement | null>>({
    pick: null,
    task: null,
  });
  const list = useRef<HTMLDivElement>(null);
  const [tab, setTab] = useState<Tab>("pick");
  const [day, setDay] = useState("");
  const [query, setQuery] = useState("");
  const [taskText, setTaskText] = useState("");
  const [taskError, setTaskError] = useState<string | null>(null);
  const [pending, setPending] = useState<string | null>(null);
  const [added, setAdded] = useState<ReadonlySet<string>>(new Set());
  /** Reasons learnt from an answer (planned or done in another tab), shown in place of "Add". */
  const [reasons, setReasons] = useState<ReadonlyMap<string, string>>(new Map());
  const [gone, setGone] = useState<ReadonlySet<string>>(new Set());
  const [error, setError] = useState<Line | null>(null);
  const [region, setRegion] = useState<Line>({ text: "", names: [], n: 0 });
  const [taskStatus, setTaskStatus] = useState<Line | null>(null);
  const [addedCount, setAddedCount] = useState(0);
  const focusAfter = useRef<(() => void) | null>(null);

  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (!d.open) d.showModal();
    search.current?.focus();
    return () => {
      if (d.open) d.close();
    };
  }, []);

  useEffect(() => {
    const run = focusAfter.current;
    if (!run) return;
    focusAfter.current = null;
    run();
  });

  // "12 items found", 400 ms after the last change to the search; silent while it is empty.
  const trimmed = query.trim();
  const result = trimmed
    ? searchPicks(
        items.filter((i) => !gone.has(i.id)),
        trimmed,
      )
    : null;
  const total = result?.total ?? 0;
  const foundTimer = useRef<number | undefined>(undefined);
  useEffect(() => {
    if (!trimmed) return;
    const timer = window.setTimeout(() => setRegion((r) => ({ text: foundText(total), names: [], n: r.n + 1 })), ANNOUNCE_DELAY_MS);
    foundTimer.current = timer;
    return () => window.clearTimeout(timer);
  }, [trimmed, total]);

  function close(reason: "done" | "signed-out") {
    if (pending && reason === "done") return;
    dialog.current?.close();
    onClose(reason);
  }

  // The count follows each add, whether or not the page's fresh copy has arrived yet.
  const [baseEntries] = useState(view.counts.entries);
  const entries = Math.max(view.counts.entries, baseEntries + addedCount);
  const full = entries >= view.counts.max;
  const dayValue: PlanDay | null = day === "" ? null : (Number(day) as PlanDay);

  const reasonOf = (i: PlanPickItem) => (added.has(i.id) ? null : (reasons.get(i.id) ?? i.reason));
  const canAdd = (i: PlanPickItem) => !added.has(i.id) && reasonOf(i) === null;

  const groups = trimmed ? null : pickGroups(items.filter((i) => !gone.has(i.id)));
  const shown: PlanPickItem[] = result ? result.shown : [...(groups?.inProgress ?? []), ...(groups?.starred ?? [])];

  const showError = (text: string, names: string[] = []) => setError((e) => ({ text, names, n: (e?.n ?? 0) + 1 }));

  /** Focus after a row's Add went away: the next Add, else the previous one, else the search field. */
  function moveFocusFrom(itemId: string) {
    const ids = shown.map((i) => i.id);
    const addable = new Set(shown.filter((i) => i.id !== itemId && canAdd(i)).map((i) => i.id));
    const next = nextAddable(ids, addable, itemId);
    focusAfter.current = () => {
      const button = next ? list.current?.querySelector<HTMLButtonElement>(`[data-add="${next}"]`) : null;
      if (button) button.focus();
      else search.current?.focus();
    };
  }

  /** The answers both tabs share. `from` is the item whose Add was pressed, or null for a task. */
  function answer(code: string, message: string, from: PlanPickItem | null, doneAt: string | null) {
    switch (code) {
      case "signed-out":
        close("signed-out");
        return;
      case "limit":
        showError(PLAN_MESSAGES.limit);
        return;
      case "duplicate":
        if (from) {
          showError(message, [from.title]);
          setReasons((r) => new Map(r).set(from.id, PLAN_MESSAGES.reasonPlanned));
          moveFocusFrom(from.id);
        } else showError(message);
        return;
      case "done":
        if (from) {
          showError(message, [from.title]);
          const doneOn = doneAt && !Number.isNaN(Date.parse(doneAt)) ? dateIn(Date.parse(doneAt), view.timeZone) : null;
          setReasons((r) => new Map(r).set(from.id, PLAN_MESSAGES.reasonDone(doneOn, view.today)));
          moveFocusFrom(from.id);
        } else showError(message);
        return;
      case "unavailable":
        showError(message);
        if (from) {
          moveFocusFrom(from.id);
          setGone((g) => new Set([...g, from.id]));
        }
        return;
      case "too-far":
      case "past":
        showError(message);
        focusAfter.current = () => doneButton.current?.focus();
        return;
      case "invalid":
        if (!from) {
          setTaskError(message);
          focusAfter.current = () => taskField.current?.focus();
        } else showError(message);
        return;
      default:
        showError(PLAN_COPY.addFailed);
    }
  }

  async function addItem(item: PlanPickItem) {
    if (pending || !canWrite) return;
    setPending(item.id);
    setError(null);
    const r = await callAction(() => addPlanEntry({ week: view.week, itemId: item.id, day: dayValue }));
    setPending(null);
    if (r.ok) {
      moveFocusFrom(item.id);
      setAdded((a) => new Set([...a, item.id]));
      setAddedCount((c) => c + 1);
      // A waiting "1 item found" must not replace "Added: …".
      window.clearTimeout(foundTimer.current);
      setRegion((reg) => ({
        text: addedText(item.title, dayValue),
        names: [item.title],
        n: reg.n + 1,
      }));
      onAdded(r.value.entry);
      return;
    }
    answer(r.error.code, r.error.message, item, r.error.code === "done" ? r.error.doneAt : null);
  }

  async function addTask() {
    if (pending || !canWrite) return;
    setError(null);
    const check = checkTaskText(taskText);
    if (!check.ok) {
      setTaskError(check.message);
      taskField.current?.focus();
      return;
    }
    setTaskError(null);
    setPending("task");
    const r = await callAction(() => addPlanEntry({ week: view.week, text: check.value, day: dayValue }));
    setPending(null);
    if (r.ok) {
      setTaskText("");
      setAddedCount((c) => c + 1);
      setTaskStatus((s) => ({
        text: addedText(check.value, dayValue),
        names: [check.value],
        n: (s?.n ?? 0) + 1,
      }));
      onAdded(r.value.entry);
      focusAfter.current = () => taskField.current?.focus();
      return;
    }
    answer(r.error.code, r.error.message, null, null);
    if (r.error.code !== "invalid") focusAfter.current = () => taskField.current?.focus();
  }

  function selectTab(next: Tab, focus: boolean) {
    setTab(next);
    if (focus) tabRefs.current[next]?.focus();
  }

  function onTabKey(e: React.KeyboardEvent<HTMLButtonElement>) {
    const at = TABS.indexOf(tab);
    let next: Tab | null = null;
    if (e.key === "ArrowRight") next = TABS[(at + 1) % TABS.length];
    else if (e.key === "ArrowLeft") next = TABS[(at - 1 + TABS.length) % TABS.length];
    else if (e.key === "Home") next = TABS[0];
    else if (e.key === "End") next = TABS[TABS.length - 1];
    if (!next) return;
    e.preventDefault();
    selectTab(next, true);
  }

  function writeAsTask() {
    setTaskText(trimmed);
    setTaskError(null);
    setTab("task");
    focusAfter.current = () => taskField.current?.focus();
  }

  const row = (item: PlanPickItem) => {
    const reason = reasonOf(item);
    return (
      <li key={item.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-3 border-t border-line py-2 first:border-t-0">
        <span className="grid min-w-0">
          <span className="type-body font-medium text-ink [overflow-wrap:anywhere]">{item.title}</span>
          <span className="type-small text-muted [overflow-wrap:anywhere]">{item.place}</span>
        </span>
        {added.has(item.id) ? (
          <span className="type-small mt-2 inline-flex items-center gap-1 font-semibold text-accent">
            <CheckIcon size={16} />
            {PLAN_COPY.added}
          </span>
        ) : reason ? (
          <span className="type-small mt-0.5 max-w-[10rem] text-right text-muted">{reason}</span>
        ) : (
          <button
            type="button"
            data-add={item.id}
            aria-label={`${PLAN_COPY.add}: ${item.title}`}
            disabled={!canWrite || pending !== null}
            aria-busy={pending === item.id || undefined}
            onClick={() => void addItem(item)}
            className={cn(buttonStyles.secondarySm, "mt-0.5")}
          >
            {pending === item.id && <Spinner />}
            {pending === item.id ? PLAN_COPY.adding : PLAN_COPY.add}
          </button>
        )}
      </li>
    );
  };

  const group = (title: string, list: PlanPickItem[]) =>
    list.length > 0 && (
      <div className="mt-3 first:mt-0">
        <h3 className="type-label text-muted">{title}</h3>
        <ul className="mt-1">{list.map(row)}</ul>
      </div>
    );

  return (
    <dialog
      ref={dialog}
      aria-labelledby={id("title")}
      aria-describedby={id("sub")}
      onCancel={(e) => {
        e.preventDefault();
        close("done");
      }}
      className="dialog m-auto h-[min(680px,calc(100dvh-32px))] max-h-none w-[min(560px,calc(100%-32px))] max-w-none flex-col overflow-hidden rounded-lg border border-line bg-surface p-5 text-ink shadow-overlay open:flex max-md:mt-[max(16px,env(safe-area-inset-top))] md:p-6"
    >
      <div className="flex items-start justify-between gap-3">
        <h2 id={id("title")} className="type-title min-w-0">
          {PLAN_COPY.planSomething}
        </h2>
        <button ref={doneButton} type="button" onClick={() => close("done")} disabled={pending !== null} className={buttonStyles.secondarySm}>
          {PLAN_COPY.done}
        </button>
      </div>
      <p id={id("sub")} className="type-small type-num mt-1 text-muted">
        {dialogSubLine(view.label, entries)}
      </p>
      {full && <p className="type-small mt-1 max-w-[34em] text-warn">{PLAN_MESSAGES.limit}</p>}
      {!canWrite && <p className="type-small mt-1 max-w-[34em] text-warn">{PLAN_COPY.offlineAdd}</p>}

      <div className="mt-3 grid min-w-0 gap-1.5">
        <label htmlFor={id("day")} className="type-body-strong w-fit">
          {PLAN_COPY.dayLabel}
        </label>
        <select id={id("day")} value={day} onChange={(e) => setDay(e.target.value)} className={cn(SELECT_STYLES, "border-line-strong")}>
          {dayOptions(view.week, view.today).map((o) => (
            <option key={o.value ?? "any"} value={o.value === null ? "" : String(o.value)}>
              {o.label}
            </option>
          ))}
        </select>
      </div>

      <div role="tablist" aria-label={PLAN_COPY.whatToPlan} className="mt-3 grid grid-cols-2 gap-2">
        {TABS.map((t) => {
          const selected = tab === t;
          return (
            <button
              key={t}
              ref={(el) => {
                tabRefs.current[t] = el;
              }}
              id={id(`tab-${t}`)}
              type="button"
              role="tab"
              aria-selected={selected}
              aria-controls={id(`panel-${t}`)}
              tabIndex={selected ? 0 : -1}
              onClick={() => selectTab(t, false)}
              onKeyDown={onTabKey}
              className={cn(
                "type-body-strong min-h-11 rounded-md border px-2 motion-safe:transition-[color,background-color,border-color] motion-safe:duration-150",
                selected
                  ? "border-transparent bg-accent-soft text-accent shadow-[inset_0_-2px_0_var(--accent)]"
                  : "border-line-strong bg-surface text-ink hover:bg-hover",
              )}
            >
              {t === "pick" ? PLAN_COPY.pickTab : PLAN_COPY.taskTab}
            </button>
          );
        })}
      </div>

      {error && (
        <p key={error.n} role="alert" className="type-small mt-3 rounded-md bg-danger-soft px-3.5 py-2.5 text-danger [overflow-wrap:anywhere]">
          <WithNames text={error.text} names={error.names} />
        </p>
      )}

      {/* The tab panel scrolls; everything above stays put. */}
      <div className="-mx-1 mt-3 min-h-0 flex-1 overflow-y-auto overscroll-contain px-1 pb-1">
        <div id={id("panel-pick")} role="tabpanel" aria-labelledby={id("tab-pick")} hidden={tab !== "pick"} ref={list}>
          <label htmlFor={id("search")} className="sr-only">
            {PLAN_COPY.searchLabel}
          </label>
          <div className="relative">
            <SearchIcon size={18} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted" />
            <input
              ref={search}
              id={id("search")}
              type="search"
              autoComplete="off"
              placeholder={PLAN_COPY.searchPlaceholder}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                // No implicit submit (15.13).
                if (e.key === "Enter") e.preventDefault();
              }}
              className={cn(INPUT_STYLES, "border-line-strong pl-9")}
            />
          </div>
          <div className="mt-3">
            {result ? (
              result.total === 0 ? (
                <p className="type-small text-muted [overflow-wrap:anywhere]">
                  {noMatchText(trimmed)}{" "}
                  <button
                    type="button"
                    onClick={writeAsTask}
                    className="inline-flex min-h-11 items-center font-semibold text-accent underline underline-offset-2"
                  >
                    {PLAN_COPY.writeAsTask}
                  </button>
                </p>
              ) : (
                <>
                  <ul>{result.shown.map(row)}</ul>
                  {result.total > result.shown.length && <p className="type-small mt-2 text-muted">{showingText(result.shown.length, result.total)}</p>}
                </>
              )
            ) : (
              <>
                {group(PLAN_COPY.inProgress, groups?.inProgress ?? [])}
                {group(PLAN_COPY.starred, groups?.starred ?? [])}
                <p className="type-small mt-3 text-muted">{shown.length > 0 ? PLAN_COPY.searchMore : PLAN_COPY.searchAny}</p>
              </>
            )}
          </div>
          <p role="status" aria-live="polite" className="sr-only">
            <span key={region.n}>
              <WithNames text={region.text} names={region.names} />
            </span>
          </p>
        </div>

        <div id={id("panel-task")} role="tabpanel" aria-labelledby={id("tab-task")} hidden={tab !== "task"}>
          <form
            noValidate
            className="grid gap-3"
            onSubmit={(e) => {
              e.preventDefault();
              void addTask();
            }}
          >
            <div className="grid min-w-0 gap-1.5">
              <label htmlFor={id("task")} className="type-body-strong w-fit">
                {PLAN_COPY.taskLabel}
              </label>
              <p id={id("task-hint")} className="type-small text-muted">
                {PLAN_COPY.taskFieldHint}
              </p>
              <input
                ref={taskField}
                id={id("task")}
                type="text"
                autoComplete="off"
                enterKeyHint="done"
                dir="auto"
                value={taskText}
                readOnly={pending === "task"}
                onChange={(e) => {
                  setTaskText(e.target.value);
                  if (taskError) setTaskError(null);
                }}
                aria-invalid={taskError ? true : undefined}
                aria-describedby={describe(id("task-hint"), taskError && id("task-error"))}
                className={cn(INPUT_STYLES, fieldBorder(taskError))}
              />
              {taskError && (
                <p id={id("task-error")} className="type-small text-danger [overflow-wrap:anywhere]">
                  {taskError}
                </p>
              )}
            </div>
            <button
              type="submit"
              disabled={!canWrite || pending !== null}
              aria-busy={pending === "task" || undefined}
              className={cn(buttonStyles.primary, "w-fit")}
            >
              {pending === "task" && <Spinner />}
              {pending === "task" ? PLAN_COPY.adding : PLAN_COPY.addTask}
            </button>
            <p role="status" className="type-small text-ink [overflow-wrap:anywhere] empty:sr-only">
              {taskStatus && (
                <span key={taskStatus.n}>
                  <WithNames text={taskStatus.text} names={taskStatus.names} />
                </span>
              )}
            </p>
          </form>
        </div>
      </div>
    </dialog>
  );
}
