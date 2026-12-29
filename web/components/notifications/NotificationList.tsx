"use client";

// The notifications page's list (design spec 11.6): the latest 20, newest first. Each row's
// sentence links to the item's row on Reading or the Roadmap. Opening the page marks everything
// as seen, from an effect after the page shows (on mount, and again when Cache Components shows a
// kept page again), never during the server render: a prefetch would otherwise clear the badge for
// a page nobody opened. The "New" chips are the ones this visit started with, so they stay until
// the next visit, although marking as seen refreshes the page data at once. If marking fails
// (offline, an error), nothing is said: the badge comes back on the next navigation.
import Link from "next/link";
import { useEffect, useEffectEvent, useId, useSyncExternalStore } from "react";
import { markNotificationsSeen } from "@/app/actions/notifications";
import { CARD_STYLES, CardHead, cardTone } from "../Card";
import { BookOpenIcon, MapIcon } from "../icons";
import { clearUnread } from "../nav/Unread";
import { NEW_CHIP } from "../row/RowChips";
import { StatusChip } from "../ui";

export interface NotificationRowView {
  id: number;
  kind: "reading" | "resource";
  text: string;
  href: string;
  createdAt: string;
  /** "Today", "3 days ago", "Mon 30 Nov". */
  day: string;
  unread: boolean;
}

const PAGE_PATH = "/notifications";

// The unread rows this visit started with, kept outside React so the effect that starts a visit
// can set it; null while the page is hidden (the next visit starts from the server's answer).
let visitUnread: ReadonlySet<number> | null = null;
const listeners = new Set<() => void>();
function setVisitUnread(next: ReadonlySet<number> | null) {
  visitUnread = next;
  listeners.forEach((l) => l());
}
function subscribe(onChange: () => void) {
  listeners.add(onChange);
  return () => {
    listeners.delete(onChange);
  };
}

const unreadIds = (items: readonly NotificationRowView[]) => new Set(items.filter((n) => n.unread).map((n) => n.id));

export function NotificationList({ items }: { items: NotificationRowView[] }) {
  const titleId = useId();
  const frozen = useSyncExternalStore(
    subscribe,
    () => visitUnread,
    () => null,
  );
  const unread = frozen ?? unreadIds(items);

  const onShow = useEffectEvent(() => {
    // Hidden pages kept by Cache Components can run this too: act only on this page's own address.
    if (window.location.pathname !== PAGE_PATH) return;
    const unread = unreadIds(items);
    setVisitUnread(unread);
    // Nothing new: nothing to mark, so no request.
    if (unread.size === 0) return;
    const newest = items[0]?.createdAt;
    if (!newest) return;
    clearUnread(newest);
    // No message either way (design spec 11.6, "If marking fails").
    markNotificationsSeen(newest).catch(() => {});
  });

  useEffect(() => {
    onShow();
    return () => setVisitUnread(null);
  }, []);

  return (
    <section aria-labelledby={titleId} className={CARD_STYLES}>
      <CardHead className={cardTone()} title="Latest" titleId={titleId} sub="The 20 most recent." />
      <ul>
        {items.map((n) => {
          const Icon = n.kind === "reading" ? BookOpenIcon : MapIcon;
          return (
            <li key={n.id} className="grid min-h-14 grid-cols-[20px_minmax(0,1fr)] gap-3 border-t border-line px-4 py-3">
              <Icon size={20} className="mt-0.5 text-muted" />
              <div className="grid min-w-0 gap-1">
                <Link href={n.href} className="type-body-strong w-fit text-accent underline underline-offset-2 [overflow-wrap:anywhere]">
                  {n.text}
                </Link>
                <p className="flex flex-wrap items-center gap-2">
                  <time dateTime={n.createdAt} className="type-small text-muted">
                    {n.day}
                  </time>
                  {unread.has(n.id) && <StatusChip chip={NEW_CHIP} />}
                </p>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
