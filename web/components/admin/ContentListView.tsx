"use client";

// Admin Content (design spec 11.3): "Add content", the Status and Kind filters, then every item a
// content admin added, newest first, 50 at a time: a table from 1280 px, cards below. The title
// opens the edit page, where Publish, Hide and Unhide live, so the list has no row actions.
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { loadContentItems } from "@/app/actions/content";
import { formatIstDate } from "@/lib/admin-format";
import type { AdminContentItem, AdminContentPage, ContentKindFilter, ContentStatusFilter } from "@/lib/content-db";
import { CONTENT_KIND_LABELS, CONTENT_STATUS_LABELS } from "@/lib/content-items";
import type { ContentStatus } from "@/lib/content-types";
import { type TaskRef, contentWhere, hostOf, itemsShown } from "@/lib/content-view";
import type { ChipState } from "@/lib/status";
import { suggestionCountShown } from "@/lib/suggest-view";
import { cn } from "../cn";
import { PlusIcon } from "../icons";
import { callAction, useNotices } from "../notices";
import { useHoldRefresh } from "../refreshHold";
import { useSaveStatus } from "../save/SaveStatusProvider";
import { Spinner, StatusChip, buttonStyles } from "../ui";
import { AdminToolbar, type ToolbarState } from "./AdminToolbar";
import { CardFacts, type Column, EmptyBox, ResponsiveTable, focusVisible } from "./ResponsiveTable";

const STATUS_OPTIONS = [
  { value: "all", label: "All statuses" },
  { value: "draft", label: "Drafts" },
  { value: "published", label: "Published" },
  { value: "hidden", label: "Hidden" },
] as const;

const KIND_OPTIONS = [
  { value: "all", label: "All kinds" },
  { value: "paper", label: "Papers" },
  { value: "book", label: "Books" },
  { value: "resource", label: "Learning resources" },
] as const;

/** Draft: not finished, nobody sees it. Published: as "Active" on Users. Hidden: neutral. */
export const CONTENT_STATUS_CHIPS: Record<ContentStatus, ChipState> = {
  draft: { label: CONTENT_STATUS_LABELS.draft, variant: "warn" },
  published: { label: CONTENT_STATUS_LABELS.published, variant: "ok" },
  hidden: { label: CONTENT_STATUS_LABELS.hidden, variant: "neutral" },
};

const PATH = "/admin/content";

function TitleCell({ item, heading = false }: { item: AdminContentItem; heading?: boolean }) {
  const Title = heading ? "h3" : "span";
  return (
    <span className="grid min-w-0">
      <Title className="type-body-strong [overflow-wrap:anywhere]">
        <Link href={`/admin/content/${item.id}`} data-content-link={item.id} className="text-accent underline underline-offset-2">
          {item.title}
        </Link>
      </Title>
      <span className="type-small text-muted [overflow-wrap:anywhere]">{hostOf(item.url)}</span>
    </span>
  );
}

function Where({ item, tasks }: { item: AdminContentItem; tasks: ReadonlyMap<string, TaskRef> }) {
  const where = contentWhere(item, item.taskId ? tasks.get(item.taskId) : undefined);
  return (
    <span className="grid min-w-0">
      <span className="[overflow-wrap:anywhere]">{where.main}</span>
      <span className="type-small text-muted">{where.sub}</span>
    </span>
  );
}

/** "4 Dec 2026", then "by Sam Example" (or "by a deleted account"): the table cell and the card fact. */
function Added({ item }: { item: AdminContentItem }) {
  return (
    <span className="grid min-w-0">
      <span className="type-num">{formatIstDate(item.createdAt)}</span>
      <span className="type-small text-muted [overflow-wrap:anywhere]">{item.addedBy ? `by ${item.addedBy.name}` : "by a deleted account"}</span>
    </span>
  );
}

export function ContentListView({
  page,
  status,
  kind,
  tasks,
  suggestions = null,
}: {
  page: AdminContentPage;
  status: ContentStatusFilter;
  kind: ContentKindFilter;
  tasks: TaskRef[];
  /** Learner suggestions waiting (M6c), shown after "Suggestions" when above 0. */
  suggestions?: number | null;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [, startTransition] = useTransition();
  const notices = useNotices();
  const save = useSaveStatus();
  const showRef = useRef<HTMLSelectElement>(null);
  const [toolbar, setToolbar] = useState<ToolbarState>({ q: "", show: status, second: kind });
  const taskMap = new Map(tasks.map((t) => [t.id, t]));

  // The server's rows; they come again after a filter change.
  const [source, setSource] = useState(page);
  const [rows, setRows] = useState(page.rows);
  const [nextOffset, setNextOffset] = useState(page.nextOffset);
  if (page !== source) {
    setSource(page);
    setRows(page.rows);
    setNextOffset(page.nextOffset);
  }
  // Once "Load more" has added rows, a quiet refresh (M13) would cut the list back to its first page.
  useHoldRefresh(nextOffset !== page.nextOffset);
  const [loading, setLoading] = useState(false);

  const filtered = status !== "all" || kind !== "all";
  const nothingAtAll = page.counts.draft + page.counts.published + page.counts.hidden === 0;

  async function loadMore() {
    if (nextOffset === null) return;
    setLoading(true);
    const result = await callAction(() => loadContentItems({ status, kind, offset: nextOffset }));
    setLoading(false);
    if (!result.ok) {
      if (result.error.code === "signed-out") save.markSignedOut();
      else notices.error(result.error.message);
      return;
    }
    const firstNew = result.value.rows[0]?.id;
    setRows((list) => [...list, ...result.value.rows.filter((r) => !list.some((x) => x.id === r.id))]);
    setNextOffset(result.value.nextOffset);
    if (firstNew) requestAnimationFrame(() => focusVisible(`[data-content-link="${firstNew}"]`));
  }

  function showEverything() {
    setToolbar({ q: "", show: "all", second: "all" });
    if (pathname === PATH) startTransition(() => router.replace(PATH, { scroll: false }));
    showRef.current?.focus();
  }

  const columns: Column<AdminContentItem>[] = [
    { key: "title", header: "Title", rowHeader: true, cell: (r) => <TitleCell item={r} /> },
    { key: "kind", header: "Kind", className: "w-[120px]", cell: (r) => CONTENT_KIND_LABELS[r.kind] },
    { key: "where", header: "Where", className: "w-[220px]", cell: (r) => <Where item={r} tasks={taskMap} /> },
    { key: "status", header: "Status", className: "w-28", cell: (r) => <StatusChip chip={CONTENT_STATUS_CHIPS[r.status]} /> },
    {
      key: "added",
      header: "Added",
      className: "w-32",
      cell: (r) => <Added item={r} />,
    },
    {
      key: "published",
      header: "Published",
      className: "w-28",
      cell: (r) =>
        r.publishedAt ? (
          <span className="type-num">{formatIstDate(r.publishedAt)}</span>
        ) : (
          <>
            <span aria-hidden="true" className="text-muted">
              –
            </span>
            <span className="sr-only">Not published yet</span>
          </>
        ),
    },
  ];

  return (
    <>
      {/* M6c (design spec 11.14.4): "Suggestions" beside "Add content", with the waiting count above 0. */}
      <div className="flex flex-wrap gap-2">
        <Link href="/admin/content/new" className={cn(buttonStyles.primary, "w-fit")}>
          <PlusIcon size={20} />
          Add content
        </Link>
        <Link href="/admin/content/suggestions" className={cn(buttonStyles.secondary, "w-fit")}>
          Suggestions
          {suggestionCountShown(suggestions) && (
            <span className="type-num text-muted">
              <span aria-hidden="true">{suggestions}</span>
              <span className="sr-only">, {suggestions.toLocaleString("en-GB")} waiting</span>
            </span>
          )}
        </Link>
      </div>
      {!(nothingAtAll && !filtered) && (
        <AdminToolbar
          path={PATH}
          param="status"
          state={toolbar}
          options={STATUS_OPTIONS}
          placeholder={null}
          announcement={itemsShown(page.rows.length, page.nextOffset !== null)}
          showRef={showRef}
          second={{ param: "kind", label: "Kind", options: KIND_OPTIONS }}
          onChange={setToolbar}
        />
      )}
      {rows.length === 0 ? (
        filtered ? (
          <EmptyBox
            action={
              <button type="button" className={buttonStyles.secondary} onClick={showEverything}>
                Show everything
              </button>
            }
          >
            Nothing matches this filter.
          </EmptyBox>
        ) : (
          <EmptyBox>Nothing added yet. Papers, books and learning resources you add here show up for everyone once you publish them.</EmptyBox>
        )
      ) : (
        <ResponsiveTable
          caption={`Content, newest added first. ${rows.length.toLocaleString("en-GB")} shown.`}
          columns={columns}
          rows={rows}
          rowKey={(r) => r.id}
          card={(r) => (
            <div className="grid gap-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <TitleCell item={r} heading />
                <StatusChip chip={CONTENT_STATUS_CHIPS[r.status]} />
              </div>
              <CardFacts
                facts={[
                  { term: "Kind", value: CONTENT_KIND_LABELS[r.kind] },
                  { term: "Where", value: <Where item={r} tasks={taskMap} /> },
                  { term: "Added", value: <Added item={r} /> },
                  { term: "Published", value: r.publishedAt ? <span className="type-num">{formatIstDate(r.publishedAt)}</span> : "Not yet" },
                ]}
              />
            </div>
          )}
        />
      )}
      {nextOffset !== null && (
        <button type="button" onClick={() => void loadMore()} disabled={loading} aria-busy={loading || undefined} className={cn(buttonStyles.secondary, "w-fit")}>
          {loading && <Spinner />}
          Show 50 more
        </button>
      )}
    </>
  );
}
