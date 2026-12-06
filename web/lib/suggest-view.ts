// What the M6c screens say and show (design spec 11.14): the learner's /suggest page, the admin
// Suggestions view, the Content tab count and the add form opened from a suggestion. Pure
// functions, safe to import anywhere, client components included. The rules themselves (limits,
// messages the server answers with) live in lib/suggestions.ts; this file words and arranges them
// with the exact copy of spec 11.14.8.
import { cleanUrl } from "./content-items";
import { CONTENT_LIMITS, type ContentKind, SUGGESTIONS_WAITING_MAX, type SuggestionStatus } from "./content-types";
import { hostOf, oneLine } from "./content-view";
import { dateIn, formatDate } from "./dates";
import type { ChipState } from "./status";
import { SUGGESTION_LIMIT_MESSAGE, SUGGESTION_MESSAGES, SUGGESTION_STATUS_LABELS, type AdminSuggestion, type MySuggestion, type SuggestionField } from "./suggestions";
import { DEFAULT_TIME_ZONE, type TimeZone } from "./time-zone";

// =====================================================================================
// The learner's page (11.14.2)

export const SUGGEST_COPY = {
  title: "Suggestions",
  description:
    "Suggest a paper, a book or a learning resource you found useful. An admin looks at each one and may add it for everyone. Only admins see what you send, with your name.",
  formTitle: "New suggestion",
  listTitle: "Your suggestions",
  listSub: "Newest first. Only you and the admins see these.",
  empty: "Nothing suggested yet.",
  send: "Send suggestion",
  sending: "Sending…",
  withdraw: "Withdraw",
  withdrawing: "Withdrawing…",
  sent: "Thanks. An admin will look at it.",
  limit: SUGGESTION_LIMIT_MESSAGE,
  sendFailed: "Couldn't send your suggestion. Check your connection and try again.",
  kindLegend: "What is it?",
  taskLabel: "Roadmap task",
  taskHint: "The task it helps with.",
  taskPlaceholder: "Choose a task",
  titleHint: "As it appears on the page. Up to 200 characters.",
  linkHint: "Starts with https://. Tracking parts such as utm_source are removed.",
  whyHint: "What it covers and why it helped you, for the admins. Up to 600 characters.",
} as const;

export const SUGGEST_KIND_OPTIONS: { value: ContentKind; label: string; description: string }[] = [
  { value: "paper", label: "Paper", description: "A research paper, for Reading." },
  { value: "book", label: "Book", description: "A book, for Reading." },
  { value: "resource", label: "Learning resource", description: "A video, article, docs page or course for one roadmap task." },
];

const BY_HINTS: Record<ContentKind, string> = {
  paper: "Authors and year, for example “Example and Sample, 2024”.",
  book: "Author or publisher, for example “Sam Example”.",
  resource: "Who made it, for example “Example Labs”.",
};

/** The "By (optional)" hint for the chosen kind; "Who made it." before one is chosen. */
export const suggestByHint = (kind: ContentKind | "") => (kind ? BY_HINTS[kind] : "Who made it.");

/** What the form holds while it's being filled in. */
export interface SuggestValues {
  kind: ContentKind | "";
  taskId: string;
  title: string;
  url: string;
  by: string;
  why: string;
}

/** Form order: focus goes to the first field with a problem. */
export const SUGGEST_FIELDS: readonly SuggestionField[] = ["kind", "taskId", "title", "url", "by", "why"];

/** An empty form, with the kind and task the address preselected (`?task=`). */
export const emptySuggestValues = (taskId: string | null): SuggestValues => ({
  kind: taskId ? "resource" : "",
  taskId: taskId ?? "",
  title: "",
  url: "",
  by: "",
  why: "",
});

/**
 * One field's problem, in the server's words (lib/suggestions.ts and cleanUrl), or null. `required`:
 * also report empty required fields (on Send; on blur only format and length rules apply).
 */
export function suggestFieldProblem(field: SuggestionField, v: SuggestValues, { required }: { required: boolean }): string | null {
  switch (field) {
    case "kind":
      return required && v.kind === "" ? SUGGESTION_MESSAGES.kind : null;
    case "taskId":
      return required && v.kind === "resource" && v.taskId === "" ? SUGGESTION_MESSAGES.taskId : null;
    case "title": {
      const n = oneLine(v.title).length;
      if (n === 0) return required ? SUGGESTION_MESSAGES.title : null;
      return n > CONTENT_LIMITS.title ? SUGGESTION_MESSAGES.titleLength(n) : null;
    }
    case "url": {
      if (v.url.trim() === "") return required ? "Add the link." : null;
      const clean = cleanUrl(v.url);
      return clean.ok ? null : clean.message;
    }
    case "by": {
      const n = oneLine(v.by).length;
      return n > CONTENT_LIMITS.by ? SUGGESTION_MESSAGES.byLength(n) : null;
    }
    case "why": {
      const n = oneLine(v.why).length;
      if (n === 0) return required ? SUGGESTION_MESSAGES.why : null;
      return n > CONTENT_LIMITS.why ? SUGGESTION_MESSAGES.whyLength(n) : null;
    }
  }
}

export type SuggestProblems = Partial<Record<SuggestionField, string>>;

/** Every problem on Send, in form order. */
export function suggestProblems(v: SuggestValues): SuggestProblems {
  const out: SuggestProblems = {};
  for (const field of SUGGEST_FIELDS) {
    const problem = suggestFieldProblem(field, v, { required: true });
    if (problem) out[field] = problem;
  }
  return out;
}

/** The first field with a problem, in form order. */
export const firstSuggestProblem = (problems: SuggestProblems): SuggestionField | null => SUGGEST_FIELDS.find((f) => problems[f]) ?? null;

/** "Fix the 2 problems above, then send again." ("1 problem"). */
export const sendProblemsLine = (n: number) => `Fix the ${n} ${n === 1 ? "problem" : "problems"} above, then send again.`;

/** Whether `field` is one of the form's fields (an `invalid` answer's `field`). */
export const isSuggestField = (field: unknown): field is SuggestionField => (SUGGEST_FIELDS as readonly unknown[]).includes(field);

/** What the server receives. The task only for learning resources. */
export function suggestInput(v: SuggestValues) {
  const kind = v.kind as ContentKind;
  return { kind, taskId: kind === "resource" ? v.taskId || null : null, title: v.title, url: v.url, by: v.by, why: v.why };
}

/** How many of the person's suggestions are waiting. */
export const waitingCount = (list: readonly Pick<MySuggestion, "status">[]) => list.filter((s) => s.status === "waiting").length;

/** The limit line shows at 5 waiting (SUGGESTIONS_WAITING_MAX) or more. */
export const atSuggestionLimit = (list: readonly Pick<MySuggestion, "status">[]) => waitingCount(list) >= SUGGESTIONS_WAITING_MAX;

// ---- "Your suggestions"

/** Learner chips: Waiting `warn`, Accepted `ok`, Not added and Withdrawn `neutral` (11.14.1). */
export function suggestionChip(status: SuggestionStatus): ChipState {
  const variant = status === "waiting" ? "warn" : status === "accepted" ? "ok" : "neutral";
  return { label: SUGGESTION_STATUS_LABELS[status], variant };
}

/** A date for a learner: "4 Dec 2026", in their time zone (M5c). */
export const learnerDate = (iso: string, zone: TimeZone = DEFAULT_TIME_ZONE) => formatDate(dateIn(Date.parse(iso), zone));

/** "Paper", "Book", or "Learning resource for “{task title}”". */
export function myKindLine(s: Pick<MySuggestion, "kind" | "taskTitle">): string {
  if (s.kind === "paper") return "Paper";
  if (s.kind === "book") return "Book";
  return s.taskTitle ? `Learning resource for “${s.taskTitle}”` : "Learning resource";
}

/** "arxiv.org · Sent 4 Dec 2026" (host without "www."). */
export function sentLine(s: Pick<MySuggestion, "url" | "createdAt">, zone?: TimeZone): string {
  const host = hostOf(s.url);
  const sent = `Sent ${learnerDate(s.createdAt, zone)}`;
  return host ? `${host} · ${sent}` : sent;
}

/** The outcome under a decided suggestion: a sentence, and for a published item a link to it. */
export interface Outcome {
  text: string;
  link: { href: string; label: string; place: "Reading" | "the Roadmap" } | null;
}

export function outcomeOf(s: Pick<MySuggestion, "status" | "decidedAt" | "item">, zone?: TimeZone): Outcome | null {
  const on = s.decidedAt ? learnerDate(s.decidedAt, zone) : null;
  switch (s.status) {
    case "waiting":
      return null;
    case "withdrawn":
      return { text: "You withdrew it.", link: null };
    case "declined":
      return { text: on ? `An admin looked at it on ${on} and didn't add it.` : "An admin looked at it and didn't add it.", link: null };
    case "accepted": {
      const accepted = on ? `Accepted on ${on}.` : "Accepted.";
      const item = s.item;
      if (item?.status === "published" && item.href) {
        const place = item.kind === "resource" ? "the Roadmap" : "Reading";
        return { text: accepted, link: { href: item.href, label: `See it on ${place}`, place } };
      }
      if (item?.status === "draft") return { text: `${accepted} An admin is getting it ready.`, link: null };
      return { text: `${accepted} It isn't in the app at the moment.`, link: null };
    }
  }
}

/**
 * Where focus goes after a Withdraw (11.14.2): the next row's Withdraw below, else the nearest one
 * above, else null (the card's h2). `waitingIds` are the rows that still have a Withdraw, in list
 * order; `ids` every row in list order.
 */
export function focusAfterWithdraw(ids: readonly string[], waitingIds: ReadonlySet<string>, withdrawnId: string): string | null {
  const at = ids.indexOf(withdrawnId);
  if (at < 0) return null;
  for (let i = at + 1; i < ids.length; i++) if (waitingIds.has(ids[i]) && ids[i] !== withdrawnId) return ids[i];
  for (let i = at - 1; i >= 0; i--) if (waitingIds.has(ids[i])) return ids[i];
  return null;
}

/** The back link on /suggest: to the task on the Roadmap when opened from one, otherwise Reading. */
export const suggestBackLink = (taskId: string | null) =>
  taskId ? { href: `/roadmap#item-${taskId}`, label: "Roadmap" } : { href: "/reading", label: "Reading" };

/** The roadmap's "Suggest a resource for this task" link. */
export const suggestTaskHref = (taskId: string) => `/suggest?task=${encodeURIComponent(taskId)}`;

// =====================================================================================
// Admin (11.14.4 and 11.14.5)

/** The Suggestions page's description, beside CONTENT_HEADER_LINE (lib/admin-tabs.ts). */
export const SUGGESTIONS_HEADER_LINE =
  "Papers, books and learning resources that learners suggested, with who sent them. Their progress, notes and email addresses are never shown here.";

/** Admin chips: Waiting `warn`, Accepted `ok`, Declined `neutral`. */
export function adminSuggestionChip(status: AdminSuggestion["status"]): ChipState {
  if (status === "waiting") return { label: "Waiting", variant: "warn" };
  if (status === "accepted") return { label: "Accepted", variant: "ok" };
  return { label: "Declined", variant: "neutral" };
}

/** The Content tab's and the Suggestions link's count: shown only above 0. */
export const suggestionCountShown = (n: number | null | undefined): n is number => typeof n === "number" && Number.isFinite(n) && n > 0;

/** The tab's hidden words: ", 3 suggestions waiting" (", 1 suggestion waiting"). */
export const tabCountWords = (n: number) => `, ${n.toLocaleString("en-GB")} ${n === 1 ? "suggestion" : "suggestions"} waiting`;

/** "Paper", "Book", or "Learning resource for Phase 2, task 3: {task title}". */
export function adminKindLine(kind: ContentKind, task: { phase: number; n: number; title: string } | null | undefined): string {
  if (kind === "paper") return "Paper";
  if (kind === "book") return "Book";
  return task ? `Learning resource for Phase ${task.phase}, task ${task.n}: ${task.title}` : "Learning resource";
}

/** "Accepted 5 Dec 2026 by Alex Example" / "Declined … by a deleted account" (dates in IST on admin pages). */
export function decidedLine(s: Pick<AdminSuggestion, "status" | "decidedAt" | "decidedBy">, formatIst: (iso: string) => string): string | null {
  if (s.status === "waiting") return null;
  const verb = s.status === "accepted" ? "Accepted" : "Declined";
  const when = s.decidedAt ? ` ${formatIst(s.decidedAt)}` : "";
  return `${verb}${when} by ${s.decidedBy?.name ?? "a deleted account"}`;
}

/** The Decline dialog's body. */
export const declineBody = (name: string) => `${name} will see it as “Not added” in their suggestions, with no reason given. This can't be undone.`;

/** The banner after a decline. */
export const declinedBanner = (title: string, name: string) => `Declined “${title}”. ${name} sees it as Not added.`;

/**
 * Where focus goes after a decline: the next waiting card's "Use as draft", else the previous
 * one's, else null (the "Waiting" h2). `ids` are the waiting cards before the decline.
 */
export function focusAfterDecline(ids: readonly string[], declinedId: string): string | null {
  const at = ids.indexOf(declinedId);
  if (at < 0) return ids[0] ?? null;
  return ids[at + 1] ?? ids[at - 1] ?? null;
}

/** The add form's "From a suggestion" panel (11.14.5). */
export function fromSuggestionText(name: string, login: string | null, sentOn: string): string {
  const who = login ? `${name} (@${login})` : name;
  return `${who} suggested this on ${sentOn}. Their kind, task, title, link, by and reason are filled in below. Check them, then set the rest. Saving marks the suggestion accepted.`;
}

export const SUGGESTION_FORM_COPY = {
  panelTitle: "From a suggestion",
  whyHintExtra: "This is the learner's note to admins: edit it into a line for everyone.",
  accepted: "The suggestion is marked accepted.",
  missing: "That suggestion isn't waiting any more, so nothing was filled in.",
} as const;
