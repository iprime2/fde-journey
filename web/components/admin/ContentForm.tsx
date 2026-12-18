"use client";

// Admin add and edit page for content (design spec 11.4): "What it is" (kind, then the week or the
// roadmap task), "Details", a static "Preview", then the buttons for the item's status. Fields are
// checked here first with the server's rules and words (lib/content-view.ts), so the server's
// answer is a fallback; a duplicate link is a warning, never an error.
//
// - Enter in a text field saves (Save draft, or Save changes on a published item: the form's only
//   submit button). Publish is a plain button that opens a Dialog with the exact notification text.
// - Saving a new item moves to its edit page with router.replace, so Back goes to the list; the
//   result banner is handed over (takeFlash) because the edit page is another page.
// - Next keeps visited pages mounted but hidden, so the add page clears itself after a save.
// - Stale tabs (docs/M6-DESIGN.md, design spec 11.4): every edit sends the item's `updatedAt` as this
//   tab last had it (loaded, or returned by its own last save, publish, hide or unhide). If someone
//   saved since, nothing is written: the server's message shows above the buttons, the typed values
//   stay so they can be copied (also through any other refresh), and "Load their version" refreshes
//   the page to the saved item.
import { useRouter } from "next/navigation";
import { useEffect, useEffectEvent, useId, useRef, useState, useTransition } from "react";
import { checkContentLink, createContentItem, hideContentItem, publishContentItem, unhideContentItem, updateContentItem } from "@/app/actions/content";
import { ACTION_FAILED, type ActionError } from "@/lib/action-result";
import { formatIstDate } from "@/lib/admin-format";
import type { AdminContentItem } from "@/lib/content-db";
import { CONTENT_KIND_LABELS, type DuplicateMatch, cleanUrl } from "@/lib/content-items";
import type { TaskChoice, TaskGroup } from "@/lib/content-tasks";
import { CONTENT_LIMITS, type ContentKind, type ContentLevel, type ContentResourceType, type ContentStatus } from "@/lib/content-types";
import type { BannerSpec } from "@/lib/banners";
import { SUGGESTION_FORM_COPY, fromSuggestionText } from "@/lib/suggest-view";
import type { SuggestionForDraft } from "@/lib/suggestions";
import {
  type ContentFormField,
  type ContentFormValues,
  EMPTY_FORM,
  FORM_FIELDS,
  type FormProblems,
  RESULT_TEXT,
  type TaskRef,
  type WeekOption,
  characterCount,
  duplicateSentence,
  fieldProblem,
  firstProblem,
  fixedTaskLabel,
  formInput,
  formProblems,
  hiddenLine,
  weekLabel,
  hideBody,
  offeredTaskId,
  oneLine,
  problemsLine,
  publishBody,
  sameValues,
  withRemoved,
} from "@/lib/content-view";
import { CARD_STYLES, CardHead } from "../Card";
import { cn } from "../cn";
import { type ConfirmOutcome, ConfirmDialog } from "../Dialog";
import { INPUT_STYLES, RadioGroup, SELECT_STYLES, fieldBorder } from "../form/fields";
import { NoticeBanners, callAction, useNotices } from "../notices";
import { Facts } from "../PageHeader";
import { useHoldRefresh } from "../refreshHold";
import { useCanWrite, useSaveStatus } from "../save/SaveStatusProvider";
import { Spinner, StatusChip, buttonStyles } from "../ui";
import { CONTENT_STATUS_CHIPS } from "./ContentListView";
import { ContentPreview } from "./ContentPreview";

// ---- A result banner handed from the add page to the edit page it moves to.

let flash: { id: string; text: string; duplicates: DuplicateMatch[] } | null = null;

function takeFlash(id: string): { text: string; duplicates: DuplicateMatch[] } | null {
  if (flash?.id !== id) return null;
  const taken = flash;
  flash = null;
  return taken;
}

// ---- Shared looks (design spec 11.4, "Fields, shared look")

const INPUT = INPUT_STYLES;
const SELECT = SELECT_STYLES;
const border = fieldBorder;

const TYPE_OPTIONS: { value: ContentResourceType; label: string }[] = [
  { value: "video", label: "Video" },
  { value: "article", label: "Article" },
  { value: "docs", label: "Docs" },
  { value: "course", label: "Course" },
  { value: "interactive", label: "Interactive" },
];
const LEVEL_OPTIONS: { value: ContentLevel; label: string }[] = [
  { value: "beginner", label: "Beginner" },
  { value: "intermediate", label: "Intermediate" },
];

const KIND_OPTIONS: { value: ContentKind; label: string; description: string }[] = [
  { value: "paper", label: "Paper", description: "A research paper, shown on Reading in its week." },
  { value: "book", label: "Book", description: "Shown on Reading, after the other books." },
  { value: "resource", label: "Learning resource", description: "Shown under a roadmap task, after its other resources." },
];

const BY_HINT: Record<ContentKind, string> = {
  paper: "Authors and year, for example “Example and Sample, 2024”.",
  book: "Author or publisher, for example “Sam Example”.",
  resource: "Who made it, for example “Example Labs”.",
};

function coreOptions(kind: ContentKind | "") {
  const resource = kind === "resource";
  return [
    { value: "optional", label: "Optional", description: resource ? "Useful, but not needed to finish the task." : "Worth reading if there's time." },
    {
      value: "core",
      label: "Core",
      description: resource
        ? "Essential for its task. It counts in the task's core resources, so learners are asked to finish it before ticking the task."
        : "One of the main readings. Shows “Core” after the author.",
    },
  ];
}

/**
 * The add form opened from a suggestion (design spec 11.14.5): kind, task, title, link, by and why.
 * A task the picker doesn't offer (retired since the suggestion was made, M23) is left unchosen.
 */
const fromSuggestion = (s: SuggestionForDraft, groups: readonly TaskGroup[]): ContentFormValues => ({
  ...EMPTY_FORM,
  kind: s.kind,
  taskId: s.kind === "resource" ? offeredTaskId(s.taskId, groups) : "",
  title: s.title,
  url: s.url,
  by: s.by,
  why: s.why,
});

/** Adds "The suggestion is marked accepted." to a result banner when the save used a suggestion. */
const acceptedText = (text: string, accepted: boolean) => (accepted ? `${text} ${SUGGESTION_FORM_COPY.accepted}` : text);

const MISSING_BANNER: BannerSpec = { id: "suggestion-missing", tone: "warning", text: SUGGESTION_FORM_COPY.missing };

const toValues = (item: AdminContentItem): ContentFormValues => ({
  kind: item.kind,
  taskId: item.taskId ?? "",
  week: item.week ?? "",
  title: item.title,
  url: item.url,
  by: item.by,
  resourceType: item.resourceType ?? "",
  length: item.length,
  level: item.level ?? "",
  core: item.core,
  why: item.why,
});

/** The first rendered `main h1` (Next keeps hidden pages in the document). */
const visibleHeading = () => [...document.querySelectorAll<HTMLElement>("main h1")].find((h) => h.getClientRects().length > 0) ?? null;

/** Where focus goes after an action (design spec 11.4, "Results and focus"). */
type FocusTarget = "h1" | "publish" | "unhide";

type Pending = "save" | "publish" | "hide" | "unhide" | null;

export function ContentForm({
  item,
  weeks,
  groups,
  fixedTask,
  previewIndex,
  todayIso,
  suggestion = null,
  suggestionMissing = false,
}: {
  /** Null on the add page. */
  item: AdminContentItem | null;
  weeks: WeekOption[];
  groups: TaskGroup[];
  /** An existing resource's task (kind and task can't change after the first save). */
  fixedTask: TaskRef | null;
  /** An existing resource's number in its task's list ("12."). */
  previewIndex: number | null;
  todayIso: string;
  /** The add page opened from a waiting suggestion (`?suggestion={id}`): prefilled, and saving accepts it. */
  suggestion?: SuggestionForDraft | null;
  /** `?suggestion=` named one that isn't waiting (or doesn't exist): the plain form with a warning. */
  suggestionMissing?: boolean;
}) {
  const router = useRouter();
  const notices = useNotices();
  const save = useSaveStatus();
  const canWrite = useCanWrite(false);
  const baseId = useId();
  const id = (f: string) => `${baseId}-${f}`;

  // The item as the server last returned it (null until the first save).
  const [current, setCurrent] = useState<AdminContentItem | null>(item);
  const [source, setSource] = useState(item);
  const [values, setValues] = useState<ContentFormValues>(item ? toValues(item) : suggestion ? fromSuggestion(suggestion, groups) : EMPTY_FORM);
  const [saved, setSaved] = useState<ContentFormValues>(item ? toValues(item) : EMPTY_FORM);
  // Someone saved the item after this tab loaded it: the server's message. `n` changes on every
  // refusal, so the alert is announced again when the same words come back.
  const [conflict, setConflict] = useState<{ message: string; n: number } | null>(null);
  // Saving from a suggestion that stopped waiting meanwhile (`not-waiting`): nothing was saved; the
  // server's message shows above the buttons and the typed values stay (design spec 11.14.5).
  const [stale, setStale] = useState<{ message: string; n: number } | null>(null);
  // The suggestion this add form came from, until a save uses it (null afterwards, and always on the edit page).
  const [fromId, setFromId] = useState<string | null>(item ? null : (suggestion?.id ?? null));
  const [errors, setErrors] = useState<FormProblems>({});
  // After a failed submit: which one, for "… then publish again." / "… then save again."
  const [failed, setFailed] = useState<"publish" | "save" | null>(null);
  // The add page's save hands over its duplicate-link warning too.
  const [duplicates, setDuplicates] = useState<DuplicateMatch[]>(() => (item && flash?.id === item.id ? flash.duplicates : []));
  const [pending, setPending] = useState<Pending>(null);
  const [dialog, setDialog] = useState<"publish" | "hide" | null>(null);
  // "Load their version" was pressed, so the next fresh item replaces the typed values. State, not a
  // ref, because the reset just below reads it while rendering.
  const [reloadAsked, setReloadAsked] = useState(false);
  // Counts the reloads that brought the item, so an effect can show the result and move focus.
  const [reloaded, setReloaded] = useState(0);
  // A newer version arrived while the form had typed changes, and the typing was kept (below): the
  // tab keeps sending the `updatedAt` those changes were based on, so the next save is refused with
  // the conflict message instead of overwriting the other tab's edit.
  const [keptOverNewer, setKeptOverNewer] = useState(false);
  if (item !== source) {
    // A fresh reading from the server (the actions refresh the page, and so does "Load their version").
    setSource(item);
    setCurrent(item);
    if (item && conflict && !reloadAsked) {
      // Any other refresh while the conflict shows (the midnight refresh, say) keeps the typed values
      // and the message. The tab keeps sending the `updatedAt` it had (see the effect below), so the
      // next save is refused again instead of overwriting the other tab's edit. `saved` follows the
      // server, so Publish still sends the typed values (and is refused) before publishing.
      setSaved(toValues(item));
    } else {
      // The same version the form already has (its own save's refresh landing after more typing, or
      // the midnight refresh): nothing changed on the server, so what was typed since stays. Any
      // newer version (another tab's save, "Load their version") replaces the values.
      const sameVersion = !!item && !!current && item.id === current.id && item.updatedAt === current.updatedAt && !reloadAsked;
      // Typing over a newer version (the quiet refresh on return, M13) stays too, as in the
      // learning log and job editors; only an untouched form takes the newer values.
      const keepTyping = !!item && !sameVersion && !reloadAsked && !sameValues(values, saved);
      if (item && !sameVersion && !keepTyping) setValues(toValues(item));
      if (item) setSaved(toValues(item));
      if (keepTyping) setKeptOverNewer(true);
      else if (!sameVersion) setKeptOverNewer(false);
      if (conflict) {
        setConflict(null);
        setErrors({});
        setFailed(null);
        setDuplicates([]);
      }
      if (reloadAsked) {
        setReloadAsked(false);
        setReloaded((n) => n + 1);
      }
    }
  }

  const fieldRefs = useRef<Partial<Record<ContentFormField, HTMLElement | null>>>({});
  const publishButton = useRef<HTMLButtonElement>(null);
  const saveButton = useRef<HTMLButtonElement>(null);
  // Save draft gets focus back once it's enabled again, if focus fell to the page meanwhile.
  const refocusSave = useRef(false);
  useEffect(() => {
    const button = saveButton.current;
    if (!refocusSave.current || !button || button.disabled) return;
    refocusSave.current = false;
    const active = document.activeElement;
    if (!active || active === document.body) button.focus();
  });
  const unhideButton = useRef<HTMLButtonElement>(null);
  const linkCheck = useRef(0);
  // Set when Publish on the add page saved a draft but publishing failed.
  const createdId = useRef<string | null>(null);
  // That save used the suggestion, so the draft banner says it's marked accepted.
  const createdAccepted = useRef(false);
  // The item's `updatedAt` as this tab last had it, sent with every edit (the stale-tab guard). A
  // ref, not state: Publish can save and then publish in one step, and a retry in the same dialog
  // must send what that save returned.
  const loadedAt = useRef<string | null>(item?.updatedAt ?? null);
  // A Publish dialog closed by a conflict: focus stays on Publish, not the h1.
  const publishConflict = useRef(false);
  // "Load their version": a page refresh, then the result once the fresh item has arrived.
  const [reloading, startReload] = useTransition();
  const loadButton = useRef<HTMLButtonElement>(null);
  // Focus asked for after an action. The button it names may only appear once the new status is
  // rendered, which can come after the dialog has closed (the actions also refresh the page), so
  // it is tried on the next frame and after every render until it lands.
  const focusNext = useRef<FocusTarget | null>(null);
  const focusTarget = (target: FocusTarget) => {
    const el = target === "h1" ? visibleHeading() : target === "publish" ? publishButton.current : unhideButton.current;
    if (!el || !el.isConnected || el.getClientRects().length === 0) return false;
    el.focus();
    return true;
  };
  const requestFocus = (target: FocusTarget) => {
    focusNext.current = target;
    requestAnimationFrame(() => {
      if (focusNext.current === target && focusTarget(target)) focusNext.current = null;
    });
  };
  useEffect(() => {
    const target = focusNext.current;
    if (target && focusTarget(target)) focusNext.current = null;
  });

  // A fresh reading from the server carries the item's current `updatedAt`, unless the conflict
  // still shows: then the typed values were kept (above), and so is the `updatedAt` they were based on.
  const onFreshItem = useEffectEvent(() => {
    if (source && !conflict && !keptOverNewer) loadedAt.current = source.updatedAt;
  });
  useEffect(() => onFreshItem(), [source]);
  // After "Load their version": the fresh item has replaced the values (above).
  const afterReload = useEffectEvent(() => {
    notices.info(RESULT_TEXT.reloaded);
    requestFocus("h1");
  });
  useEffect(() => {
    if (reloaded > 0) afterReload();
  }, [reloaded]);
  // The refresh ended without a fresh item (the reset above clears `reloadAsked` when one comes):
  // say so; the edits are still on screen, and a later refresh keeps them. Checked a frame later, in
  // case the item lands just after the refresh ends. The button was disabled while loading, so focus
  // goes back to it if it fell to the page.
  const reloadFailed = useEffectEvent(() => {
    if (!reloadAsked) return;
    setReloadAsked(false);
    notices.error(ACTION_FAILED.message);
    if (!document.activeElement || document.activeElement === document.body) loadButton.current?.focus();
  });
  useEffect(() => {
    if (reloading) return;
    const frame = requestAnimationFrame(() => reloadFailed());
    return () => cancelAnimationFrame(frame);
  }, [reloading]);

  const status: ContentStatus | "new" = current?.status ?? "new";
  const itemId = current?.id ?? null;
  const hidden = status === "hidden";
  const kind = values.kind;
  const changed = !sameValues(values, saved);
  // Typed changes not saved: no quiet refresh (M13), which could fail into a full page load.
  useHoldRefresh(changed);
  const allTasks: TaskChoice[] = groups.flatMap((g) => g.tasks);
  const chosenTask = allTasks.find((t) => t.id === values.taskId) ?? null;
  const taskTitle = fixedTask?.title ?? chosenTask?.title ?? null;
  const resourceIndex = fixedTask ? previewIndex : (chosenTask?.nextIndex ?? null);
  // Published items must keep what publishing needs; the server checks the same.
  const saveMode = status === "published" ? "publish" : "draft";

  // The edit page shows the banner the add page handed over.
  const showFlash = useEffectEvent(() => {
    if (!itemId) return;
    const handed = takeFlash(itemId);
    if (!handed) return;
    notices.info(handed.text);
  });
  useEffect(() => showFlash(), []);
  // From a suggestion: the link was checked when it was sent, but the app may have changed since, so
  // the duplicate check runs once on opening (a warning, never blocking).
  const checkOnOpen = useEffectEvent(() => {
    if (fromId) void checkLink();
  });
  useEffect(() => checkOnOpen(), []);

  function focusField(field: ContentFormField) {
    requestAnimationFrame(() => fieldRefs.current[field]?.focus());
  }

  function set<K extends keyof ContentFormValues>(field: K, value: ContentFormValues[K]) {
    const next = { ...values, [field]: value };
    setValues(next);
    if (field === "url") {
      linkCheck.current += 1;
      setDuplicates([]);
    }
    // A field with a problem is checked again as it changes, so the message goes once it's fixed.
    const f = field as ContentFormField;
    if (errors[f]) {
      const problem = fieldProblem(f, next, { required: true, publish: failed === "publish" || saveMode === "publish" });
      setErrors((e) => withProblem(e, f, problem));
    }
  }

  function withProblem(e: FormProblems, field: ContentFormField, problem: string | null): FormProblems {
    const next = { ...e };
    if (problem) next[field] = problem;
    else delete next[field];
    return next;
  }

  /** Format and length rules on blur, when the field isn't empty. "Required" shows only on submit. */
  function blurCheck(field: ContentFormField) {
    const problem = fieldProblem(field, values, { required: false, publish: false });
    setErrors((e) => (problem ? { ...e, [field]: problem } : e[field] && fieldProblem(field, values, { required: true, publish: true }) ? e : withProblem(e, field, null)));
    if (field === "url" && !problem) void checkLink();
  }

  async function checkLink() {
    const url = values.url.trim();
    if (url === "" || !cleanUrl(url).ok) return;
    const check = ++linkCheck.current;
    const result = await callAction(() => checkContentLink(url, itemId ?? undefined));
    if (check !== linkCheck.current) return; // the link changed meanwhile
    if (result.ok) setDuplicates(result.value.duplicates);
  }

  /** Shows the form's problems; false when there are none. */
  function showProblems(problems: FormProblems, action: "publish" | "save"): boolean {
    const first = firstProblem(problems);
    setErrors(problems);
    if (!first) {
      setFailed(null);
      return false;
    }
    setFailed(action);
    focusField(first);
    return true;
  }

  /** A refused action outside a dialog: signed out, permission gone, a stale tab, a field, or the error banner. */
  function failure(error: ActionError, action: "publish" | "save") {
    if (error.code === "signed-out") return save.markSignedOut();
    // A suggestion gone altogether (the learner deleted their account) is shown the same way as one
    // that stopped waiting, so the typed values aren't lost to a reload.
    if (error.code === "not-waiting" || (error.code === "not-found" && fromId)) {
      // Nothing was saved; the typed values stay so they can be copied. Focus stays on the button
      // pressed: Save draft was disabled while saving, so it gets focus back if it fell to the page
      // (after Publish, the dialog returns it to Publish).
      notices.clear();
      setErrors({});
      setFailed(null);
      setStale((c) => ({ message: error.message, n: (c?.n ?? 0) + 1 }));
      if (action === "save") refocusSave.current = true;
      return;
    }
    if (error.code === "conflict") {
      // Nothing was saved. The typed values stay until "Load their version"; focus stays where it is.
      notices.clear();
      setErrors({});
      setFailed(null);
      setConflict((c) => ({ message: error.message, n: (c?.n ?? 0) + 1 }));
      return;
    }
    if (error.code === "invalid" && error.field && (FORM_FIELDS as readonly string[]).includes(error.field)) {
      const field = error.field as ContentFormField;
      setErrors((e) => ({ ...e, [field]: error.message }));
      setFailed(action);
      focusField(field);
      return;
    }
    notices.error(error.message);
  }

  function applyItem(next: AdminContentItem) {
    loadedAt.current = next.updatedAt;
    setKeptOverNewer(false);
    setConflict(null);
    setCurrent(next);
    setValues(toValues(next));
    setSaved(toValues(next));
    setErrors({});
    setFailed(null);
  }

  /** Clears the add page (Next keeps it mounted) and moves to the new item's edit page. */
  function goToItem(newId: string, text: string, found: DuplicateMatch[] = []) {
    flash = { id: newId, text, duplicates: found };
    createdId.current = null;
    createdAccepted.current = false;
    setFromId(null);
    setStale(null);
    setValues(EMPTY_FORM);
    setSaved(EMPTY_FORM);
    setErrors({});
    setFailed(null);
    setDuplicates([]);
    router.replace(`/admin/content/${newId}`);
  }

  async function saveDraft() {
    if (pending || !canWrite) return;
    if (showProblems(formProblems(values, saveMode), "save")) return;
    setPending("save");
    setStale(null);
    const input = formInput(values);
    const result = await callAction(() => (itemId ? updateContentItem(itemId, input, loadedAt.current ?? undefined) : createContentItem(input, fromId)));
    setPending(null);
    if (!result.ok) return failure(result.error, "save");
    const { item: next, duplicates: found, removedParams } = result.value;
    if (!itemId) return goToItem(next.id, withRemoved(acceptedText(RESULT_TEXT.draftSaved, !!fromId), removedParams), found);
    applyItem(next);
    setDuplicates(found);
    if (next.status === "published") {
      notices.info(withRemoved(RESULT_TEXT.changesSaved, removedParams));
      requestFocus("h1");
    } else notices.info(withRemoved(RESULT_TEXT.draftSaved, removedParams));
  }

  function askPublish() {
    if (pending || !canWrite) return;
    // Field problems never open the dialog: the form shows them first.
    if (showProblems(formProblems(values, "publish"), "publish")) return;
    setDialog("publish");
  }

  /** A refused action inside a dialog: closes it (null) for signed out, permission and field problems. */
  function dialogFailure(error: ActionError): ConfirmOutcome {
    if (error.code === "signed-out" || error.code === "forbidden" || error.code === "conflict" || error.code === "not-waiting" || (error.code === "not-found" && fromId) || (error.code === "invalid" && error.field)) {
      // A conflict closes the dialog too: "Load their version" is in the form.
      if (error.code === "conflict") publishConflict.current = true;
      failure(error, "publish");
      return null;
    }
    return { error: error.message };
  }

  async function publish(): Promise<ConfirmOutcome> {
    let target = itemId ?? createdId.current;
    let removed: string[] = [];
    const input = formInput(values);
    let accepted = createdAccepted.current;
    if (!target) {
      setStale(null);
      const created = await callAction(() => createContentItem(input, fromId));
      if (!created.ok) return dialogFailure(created.error);
      target = created.value.item.id;
      createdId.current = target;
      accepted = createdAccepted.current = !!fromId;
      loadedAt.current = created.value.item.updatedAt;
      removed = created.value.removedParams;
    } else if (changed || createdId.current) {
      // Publish on a draft with unsaved edits saves them and publishes in one step.
      const updated = await callAction(() => updateContentItem(target!, input, loadedAt.current ?? undefined));
      if (!updated.ok) return dialogFailure(updated.error);
      // Saved: if publishing now fails, the next try must not conflict with this save.
      loadedAt.current = updated.value.item.updatedAt;
      removed = updated.value.removedParams;
    }
    const result = await callAction(() => publishContentItem(target!));
    if (!result.ok) return dialogFailure(result.error);
    const next = result.value.item;
    const text = withRemoved(acceptedText(RESULT_TEXT.published(next.title), accepted), removed);
    if (!itemId) {
      goToItem(next.id, text);
      return null;
    }
    applyItem(next);
    notices.info(text);
    return null;
  }

  async function hide(): Promise<ConfirmOutcome> {
    if (!itemId) return null;
    const result = await callAction(() => hideContentItem(itemId));
    if (!result.ok) return dialogFailure(result.error);
    applyItem(result.value.item);
    setDuplicates([]);
    notices.info(RESULT_TEXT.hidden(result.value.item.title));
    return null;
  }

  async function unhide() {
    if (!itemId || pending || !canWrite) return;
    setPending("unhide");
    const result = await callAction(() => unhideContentItem(itemId));
    setPending(null);
    if (!result.ok) return failure(result.error, "save");
    applyItem(result.value.item);
    notices.info(RESULT_TEXT.unhidden(result.value.item.title));
    requestFocus("publish");
  }

  const problemCount = Object.keys(errors).length;
  const describe = (...ids: (string | false | null | undefined)[]) => ids.filter(Boolean).join(" ") || undefined;
  const errorLine = (field: ContentFormField) =>
    errors[field] ? (
      <p id={id(`${field}-error`)} className="type-small text-danger">
        {errors[field]}
      </p>
    ) : null;
  const ref = (field: ContentFormField) => (el: HTMLElement | null) => {
    fieldRefs.current[field] = el;
  };
  const duplicateText = duplicateSentence(duplicates);
  const busy = pending !== null || reloading;

  function loadTheirVersion() {
    if (reloading) return;
    setReloadAsked(true);
    startReload(() => router.refresh());
  }

  return (
    <>
      {current && (
        <Facts
          facts={[
            { label: "Status", value: <StatusChip chip={CONTENT_STATUS_CHIPS[current.status]} /> },
            { label: "Added", value: `${formatIstDate(current.createdAt)} · ${current.addedBy?.name ?? "a deleted account"}` },
            { label: "Published", value: current.publishedAt ? formatIstDate(current.publishedAt) : "Not yet" },
            ...(hidden ? [{ label: "Hidden", value: formatIstDate(current.updatedAt) }] : []),
          ]}
        />
      )}
      <NoticeBanners banners={suggestionMissing && !itemId ? [MISSING_BANNER] : []} />
      {/* The add page opened from a suggestion (design spec 11.14.5): who sent it, then the prefilled form. */}
      {fromId && suggestion && (
        <div className="grid gap-1 rounded-md bg-sunk px-3 py-2.5">
          <p className="type-body-strong text-ink">{SUGGESTION_FORM_COPY.panelTitle}</p>
          <p className="type-small max-w-[34em] text-ink [overflow-wrap:anywhere]">
            {fromSuggestionText(suggestion.suggestedBy.name, suggestion.suggestedBy.githubLogin, formatIstDate(suggestion.createdAt))}
          </p>
        </div>
      )}
      {/* Before the fields: why they can't be edited (design spec 11.4, v0.9.1). */}
      {hidden && current && <p className="type-small text-muted">{hiddenLine(current.updatedAt)}</p>}
      <form
        noValidate
        className="grid gap-5 lg:gap-6"
        onSubmit={(e) => {
          e.preventDefault();
          if (!hidden) void saveDraft();
        }}
      >
        {/* ---- What it is */}
        <section aria-labelledby={id("what")} className={CARD_STYLES}>
          <CardHead title="What it is" titleId={id("what")} />
          <div className="grid gap-5 px-4 pb-4">
            {status === "new" ? (
              <RadioGroup
                name={id("kind")}
                legend="Kind"
                options={KIND_OPTIONS}
                value={kind}
                error={errors.kind}
                errorId={id("kind-error")}
                firstRef={ref("kind")}
                onChange={(v) => set("kind", v as ContentKind)}
              />
            ) : (
              <dl className="grid gap-1">
                <dt className="type-body-strong">Kind</dt>
                <dd className="type-body">{kind ? CONTENT_KIND_LABELS[kind] : ""}</dd>
              </dl>
            )}

            {kind === "" && <p className="type-small text-muted">Choose a kind first.</p>}

            {kind === "paper" && (
              <div className="grid gap-1.5">
                <label htmlFor={id("week")} className="type-body-strong w-fit">
                  Week
                </label>
                <p id={id("week-hint")} className="type-small text-muted">
                  The Monday its reading week starts. Papers show in week order.
                </p>
                {hidden ? (
                  <input id={id("week")} readOnly value={values.week ? weekLabel(values.week) : ""} className={cn(INPUT, "border-line-strong")} aria-describedby={id("week-hint")} />
                ) : (
                  <select
                    ref={ref("week")}
                    id={id("week")}
                    value={values.week}
                    onChange={(e) => set("week", e.target.value)}
                    aria-invalid={errors.week ? true : undefined}
                    aria-describedby={describe(id("week-hint"), errors.week && id("week-error"))}
                    className={cn(SELECT, border(errors.week))}
                  >
                    <option value="">Choose a week</option>
                    {weeks.map((w) => (
                      <option key={w.value} value={w.value}>
                        {w.label}
                      </option>
                    ))}
                  </select>
                )}
                {errorLine("week")}
              </div>
            )}

            {kind === "book" && <p className="type-small text-muted">Books show on Reading, after the existing books.</p>}

            {kind === "resource" && fixedTask && (
              <>
                <dl className="grid gap-1">
                  <dt className="type-body-strong">Roadmap task</dt>
                  <dd className="type-body [overflow-wrap:anywhere]">{fixedTaskLabel(fixedTask)}</dd>
                </dl>
                <p className="type-small text-muted">Kind and task can&apos;t change after the first save. To move it, hide it and add a new one.</p>
              </>
            )}

            {kind === "resource" && !fixedTask && (
              <div className="grid gap-1.5">
                <label htmlFor={id("task")} className="type-body-strong w-fit">
                  Roadmap task
                </label>
                <select
                  ref={ref("taskId")}
                  id={id("task")}
                  value={values.taskId}
                  onChange={(e) => set("taskId", e.target.value)}
                  aria-invalid={errors.taskId ? true : undefined}
                  aria-describedby={describe(chosenTask && id("task-context"), errors.taskId && id("taskId-error"))}
                  className={cn(SELECT, border(errors.taskId))}
                >
                  <option value="">Choose a task</option>
                  {groups.map((g) => (
                    <optgroup key={g.label} label={g.label}>
                      {g.tasks.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.label}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
                {chosenTask && (
                  <p id={id("task-context")} className="type-small text-muted">
                    {chosenTask.context}
                  </p>
                )}
                {errorLine("taskId")}
              </div>
            )}
          </div>
        </section>

        {/* ---- Details */}
        <section aria-labelledby={id("details")} className={CARD_STYLES}>
          <CardHead title="Details" titleId={id("details")} />
          <div className="grid gap-5 px-4 pb-4">
            <TextField
              id={id("title")}
              label="Title"
              hint="Up to 200 characters."
              value={values.title}
              error={errors.title}
              readOnly={hidden}
              inputRef={ref("title")}
              onChange={(v) => set("title", v)}
              onBlur={() => blurCheck("title")}
            />
            <TextField
              id={id("url")}
              label="Link"
              hint="Starts with https://. Tracking parts such as utm_source are removed when you save."
              value={values.url}
              error={errors.url}
              warning={duplicateText}
              readOnly={hidden}
              inputRef={ref("url")}
              type="url"
              placeholder="https://…"
              onChange={(v) => set("url", v)}
              onBlur={() => blurCheck("url")}
            />
            <TextField
              id={id("by")}
              label="By"
              hint={kind ? BY_HINT[kind] : "Who made it."}
              value={values.by}
              error={errors.by}
              readOnly={hidden}
              inputRef={ref("by")}
              onChange={(v) => set("by", v)}
              onBlur={() => blurCheck("by")}
            />
            {kind === "resource" && (
              // From md, one row of three whose labels, hint and fields line up (a subgrid: only
              // Length has a hint).
              <div className="grid gap-5 md:grid-cols-3 md:gap-x-4 md:gap-y-1.5 [&>*]:md:row-span-4 [&>*]:md:grid-rows-subgrid">
                <SelectField
                  id={id("type")}
                  label="Type"
                  placeholder="Choose a type"
                  options={TYPE_OPTIONS}
                  value={values.resourceType}
                  error={errors.resourceType}
                  errorId={id("resourceType-error")}
                  readOnly={hidden}
                  selectRef={ref("resourceType")}
                  onChange={(v) => set("resourceType", v as ContentResourceType | "")}
                />
                <TextField
                  id={id("length")}
                  label="Length"
                  hint="For example 25 min, 2 h or 12 lessons."
                  value={values.length}
                  error={errors.length}
                  readOnly={hidden}
                  inputRef={ref("length")}
                  onChange={(v) => set("length", v)}
                  onBlur={() => blurCheck("length")}
                />
                <SelectField
                  id={id("level")}
                  label="Level"
                  placeholder="Choose a level"
                  options={LEVEL_OPTIONS}
                  value={values.level}
                  error={errors.level}
                  errorId={id("level-error")}
                  readOnly={hidden}
                  selectRef={ref("level")}
                  onChange={(v) => set("level", v as ContentLevel | "")}
                />
              </div>
            )}
            {hidden ? (
              <div className="grid gap-1.5">
                <label htmlFor={id("core")} className="type-body-strong w-fit">
                  Core or optional
                </label>
                <input id={id("core")} readOnly value={values.core ? "Core" : "Optional"} className={cn(INPUT, "border-line-strong")} />
              </div>
            ) : (
              <RadioGroup
                name={id("core")}
                legend="Core or optional"
                options={coreOptions(kind)}
                value={values.core ? "core" : "optional"}
                onChange={(v) => set("core", v === "core")}
              />
            )}
            <div className="grid gap-1.5">
              <label htmlFor={id("why")} className="type-body-strong w-fit">
                Why it&apos;s worth it
              </label>
              <p id={id("why-hint")} className="type-small text-muted">
                One or two sentences, shown under the title.{fromId && ` ${SUGGESTION_FORM_COPY.whyHintExtra}`}
              </p>
              <textarea
                ref={ref("why")}
                id={id("why")}
                value={values.why}
                readOnly={hidden}
                onChange={(e) => set("why", e.target.value)}
                onBlur={() => blurCheck("why")}
                aria-invalid={errors.why ? true : undefined}
                aria-describedby={describe(id("why-hint"), !hidden && id("why-count"), errors.why && id("why-error"))}
                className={cn("type-input min-h-[120px] w-full max-w-full resize-y rounded-md border bg-surface px-3 py-2.5 text-ink read-only:bg-sunk", border(errors.why))}
              />
              {/* Not a live region: it would be read on every keystroke. Left out while nothing can be typed. */}
              {!hidden && (
                <p id={id("why-count")} className={cn("type-num", oneLine(values.why).length > CONTENT_LIMITS.why ? "text-danger" : "text-muted")}>
                  {characterCount(values.why, CONTENT_LIMITS.why)}
                </p>
              )}
              {errorLine("why")}
            </div>
          </div>
        </section>

        {/* ---- Preview */}
        <ContentPreview values={values} taskTitle={taskTitle} resourceIndex={resourceIndex} todayIso={todayIso} />


        {stale && (
          <p key={stale.n} role="alert" className="type-small text-danger">
            {stale.message}
          </p>
        )}

        {failed && problemCount > 0 && (
          <p role="alert" className="type-small text-danger">
            {problemsLine(problemCount, failed)}
          </p>
        )}

        {/* Stale tab (design spec 11.4, v0.10.2): the server's message, then the way out. */}
        {conflict && (
          <div className="grid gap-2 md:justify-items-start">
            <p key={conflict.n} id={id("conflict")} role="alert" className="type-small text-danger">
              {conflict.message}
            </p>
            <button
              ref={loadButton}
              type="button"
              onClick={loadTheirVersion}
              disabled={!canWrite || busy}
              aria-busy={reloading || undefined}
              aria-describedby={id("conflict")}
              className={cn(buttonStyles.secondary, "w-full md:w-auto")}
            >
              {reloading && <Spinner />}
              {reloading ? "Loading…" : "Load their version"}
            </button>
          </div>
        )}

        {/* Stacked and full width below md, Hide 8 px further down; one row from md, Hide on the right. */}
        <div className="grid gap-2 md:flex md:flex-wrap md:items-center">
          {(status === "new" || status === "draft") && (
            <>
              <button
                ref={publishButton}
                type="button"
                onClick={askPublish}
                disabled={!canWrite || busy}
                aria-busy={pending === "publish" || undefined}
                className={cn(buttonStyles.primary, "w-full md:w-auto")}
              >
                Publish
              </button>
              <button
                ref={saveButton}
                type="submit"
                disabled={!canWrite || busy}
                aria-busy={pending === "save" || undefined}
                className={cn(buttonStyles.secondary, "w-full md:w-auto")}
              >
                {pending === "save" && <Spinner />}
                {pending === "save" ? "Saving…" : "Save draft"}
              </button>
            </>
          )}
          {status === "published" && (
            <button
              type="submit"
              disabled={!canWrite || busy || !changed}
              aria-busy={pending === "save" || undefined}
              className={cn(buttonStyles.primary, "w-full md:w-auto")}
            >
              {pending === "save" && <Spinner />}
              {pending === "save" ? "Saving…" : "Save changes"}
            </button>
          )}
          {(status === "draft" || status === "published") && (
            <button
              type="button"
              onClick={() => setDialog("hide")}
              disabled={!canWrite || busy}
              className={cn(buttonStyles.dangerSecondary, "mt-2 w-full md:mt-0 md:ml-auto md:w-auto")}
            >
              Hide
            </button>
          )}
          {hidden && (
            <button
              ref={unhideButton}
              type="button"
              onClick={() => void unhide()}
              disabled={!canWrite || busy}
              aria-busy={pending === "unhide" || undefined}
              className={cn(buttonStyles.secondary, "w-full md:w-auto")}
            >
              {pending === "unhide" && <Spinner />}
              {pending === "unhide" ? "Unhiding…" : "Unhide"}
            </button>
          )}
        </div>
      </form>

      {dialog === "publish" && kind && (
        <ConfirmDialog
          tone="primary"
          title={`Publish “${oneLine(values.title)}”?`}
          body={<PublishBody {...publishBody(kind, oneLine(values.title), taskTitle, values.core)} />}
          confirmLabel="Publish"
          pendingLabel="Publishing…"
          onConfirm={publish}
          onClose={(reason) => {
            setDialog(null);
            const conflicted = publishConflict.current;
            publishConflict.current = false;
            // Publish on the add page saved a draft, then publishing failed: go to the draft.
            if (!itemId && createdId.current) return goToItem(createdId.current, acceptedText(RESULT_TEXT.draftSaved, createdAccepted.current));
            // Refused as stale: focus stays on Publish (the dialog returned it there), by the message.
            if (reason === "done" && itemId && !conflicted) requestFocus("h1");
          }}
        />
      )}
      {dialog === "hide" && current && (
        <ConfirmDialog
          tone="danger"
          title={`Hide “${current.title}”?`}
          body={hideBody(current.status)}
          confirmLabel="Hide"
          pendingLabel="Hiding…"
          onConfirm={hide}
          onClose={(reason) => {
            setDialog(null);
            if (reason === "done") requestFocus("unhide");
          }}
        />
      )}
    </>
  );
}

/** The Publish dialog's body: the notification on its own line (design spec 11.4, v0.9.1). */
function PublishBody({ lead, notification, core }: { lead: string; notification: string; core: string | null }) {
  return (
    <>
      <p>{lead}</p>
      <p className="type-body-strong mt-2 rounded-md bg-sunk px-3 py-2 text-ink [overflow-wrap:anywhere]">{notification}</p>
      {core && <p className="mt-2">{core}</p>}
    </>
  );
}

// ---- Fields

function TextField({
  id,
  label,
  hint,
  value,
  error,
  warning,
  readOnly,
  inputRef,
  type = "text",
  placeholder,
  onChange,
  onBlur,
}: {
  id: string;
  label: string;
  hint: string;
  value: string;
  error?: string;
  /** The duplicate-link warning: `warn`, no red border, announced once (role="status"). */
  warning?: string | null;
  readOnly: boolean;
  inputRef: (el: HTMLInputElement | null) => void;
  type?: "text" | "url";
  placeholder?: string;
  onChange(value: string): void;
  onBlur(): void;
}) {
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const warningId = `${id}-warning`;
  return (
    <div className="grid min-w-0 content-start gap-1.5">
      <label htmlFor={id} className="type-body-strong w-fit">
        {label}
      </label>
      <p id={hintId} className="type-small text-muted">
        {hint}
      </p>
      <input
        ref={inputRef}
        id={id}
        type={type}
        value={value}
        readOnly={readOnly}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        onBlur={onBlur}
        autoComplete="off"
        {...(type === "url" ? { inputMode: "url" as const, spellCheck: false } : {})}
        aria-invalid={error ? true : undefined}
        aria-describedby={[hintId, error && errorId, warning && warningId].filter(Boolean).join(" ")}
        className={cn(INPUT, border(error))}
      />
      {error && (
        <p id={errorId} className="type-small text-danger">
          {error}
        </p>
      )}
      {/* Present from the start, so the warning is announced once when it appears. */}
      {type === "url" && (
        <div role="status" className={cn(!warning && "sr-only")}>
          {warning && (
            <p id={warningId} className="type-small text-warn [overflow-wrap:anywhere]">
              {warning}
            </p>
          )}
        </div>
      )}
    </div>
  );
}

function SelectField({
  id,
  label,
  placeholder,
  options,
  value,
  error,
  errorId,
  readOnly,
  selectRef,
  onChange,
}: {
  id: string;
  label: string;
  placeholder: string;
  options: { value: string; label: string }[];
  value: string;
  error?: string;
  errorId: string;
  readOnly: boolean;
  selectRef: (el: HTMLSelectElement | null) => void;
  onChange(value: string): void;
}) {
  return (
    <div className="grid min-w-0 content-start gap-1.5">
      <label htmlFor={id} className="type-body-strong w-fit">
        {label}
      </label>
      {/* Takes the hint's row beside Length, so the fields line up. */}
      <span aria-hidden="true" className="hidden md:block" />
      {readOnly ? (
        <input id={id} readOnly value={options.find((o) => o.value === value)?.label ?? ""} className={cn(INPUT, "border-line-strong")} />
      ) : (
        <select
          ref={selectRef}
          id={id}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          className={cn(SELECT, border(error))}
        >
          <option value="">{placeholder}</option>
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      )}
      {error && (
        <p id={errorId} className="type-small text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
