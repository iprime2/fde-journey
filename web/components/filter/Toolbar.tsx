"use client";

import { useEffect, useId, useRef, useState } from "react";
import { STATUS_OPTIONS, type TagOption, parseStatus } from "@/lib/filter";
import { cn } from "../cn";
import { SearchIcon } from "../icons";
import { useFilter } from "./FilterProvider";

const ANNOUNCE_DELAY_MS = 400;

/**
 * Search field and status filter (design spec 4, Toolbar), plus an optional third select for a
 * page's own tag filter (Courses & badges). The status filter takes its natural width. The tag
 * filter takes a full row of its own below 768 px, and from 768 px sits in the one row at its
 * natural width.
 *
 * The Roadmap's (M22, design spec 22.4) is `sticky`: it stays at the top of the screen while the
 * phases scroll (CSS only, `[data-sticky-toolbar]` in globals.css; not below 360 px wide or on
 * short screens), and
 * ends with an `action`, the "Collapse all" / "Expand all" button. There the tag filter shares the
 * second row with the button below 768 px instead of taking a row of its own.
 */
export function Toolbar({
  placeholder,
  tagFilter,
  sticky = false,
  action,
}: {
  placeholder: string;
  /** Visually hidden label and the choices; the first choice (value "") shows everything. */
  tagFilter?: { label: string; options: readonly TagOption[] };
  /** Sticks to the top while the page scrolls (the Roadmap). */
  sticky?: boolean;
  /** Last in the toolbar, after the filters (the Roadmap's master button). */
  action?: React.ReactNode;
}) {
  const f = useFilter();
  const statusId = useId();
  const tagId = useId();
  const shown = f.visibility.items.size;

  // "{n} items shown", 400 ms after the last change; silent on first load.
  const [message, setMessage] = useState("");
  const firstKey = useRef(f.key);
  useEffect(() => {
    if (f.key === firstKey.current) return;
    firstKey.current = "";
    const timer = window.setTimeout(() => setMessage(`${shown} ${shown === 1 ? "item" : "items"} shown`), ANNOUNCE_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [f.key, shown]);

  return (
    // min-w-0: a wide tag filter shrinks to the column instead of widening the page.
    // Sticky: a solid `page` band with its divider, padded, and pulled up by the same amount so at
    // rest the controls sit where they always did. Where it sticks, and the scroll-margin-top that
    // keeps focused and linked rows clear of it: globals.css, [data-sticky-toolbar].
    <div
      data-sticky-toolbar={sticky ? "" : undefined}
      className={cn(
        "flex min-w-0 flex-wrap gap-2",
        sticky && "-mt-2 border-b border-line bg-page py-2 lg:-mt-3 lg:py-3",
      )}
    >
      {/* Sticky, below 768 px: search and Show always fill the first row (Show is about 136 px; 160 px
          leaves too little for the tag filter's 120 px basis), so the bar is two rows tall at every
          width from 360 to 767 px, as its skeleton and scroll room assume (design spec 22.4). */}
      <div className={cn("relative min-w-[180px]", sticky ? "flex-[1_1_180px] max-md:flex-[1_1_calc(100%-160px)]" : "flex-[1_1_180px]")}>
        <label htmlFor={f.searchId} className="sr-only">
          Search this page
        </label>
        <SearchIcon size={18} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted" />
        <input
          id={f.searchId}
          type="search"
          value={f.state.q}
          onChange={(e) => f.setQuery(e.target.value)}
          placeholder={placeholder}
          autoComplete="off"
          enterKeyHint="search"
          className="type-input h-11 w-full rounded-md border border-line-strong bg-surface pr-3 pl-9 text-ink"
        />
      </div>
      <div className="w-auto flex-none">
        <label htmlFor={statusId} className="sr-only">
          Show
        </label>
        <select
          id={statusId}
          value={f.state.status}
          onChange={(e) => f.setStatus(parseStatus(e.target.value))}
          className="type-input h-11 rounded-md border border-line-strong bg-surface px-3 text-ink"
        >
          {STATUS_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      </div>
      {tagFilter && (
        <div className={cn("min-w-0 md:flex-none md:basis-auto", action ? "flex-[1_1_120px]" : "basis-full")}>
          <label htmlFor={tagId} className="sr-only">
            {tagFilter.label}
          </label>
          <select
            id={tagId}
            value={f.state.tag ?? ""}
            onChange={(e) => f.setTag(e.target.value)}
            className="type-input h-11 w-full max-w-full rounded-md border border-line-strong bg-surface px-3 text-ink md:w-auto"
          >
            {tagFilter.options.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>
      )}
      {action}
      <p className="sr-only" role="status" aria-live="polite">
        {message}
      </p>
    </div>
  );
}
