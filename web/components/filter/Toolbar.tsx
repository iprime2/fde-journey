"use client";

import { useEffect, useId, useRef, useState } from "react";
import { STATUS_OPTIONS, type TagOption, parseStatus } from "@/lib/filter";
import { cn } from "../cn";
import { SearchIcon } from "../icons";
import { useFilter } from "./FilterProvider";

const ANNOUNCE_DELAY_MS = 400;

/**
 * Search field and status filter (design spec 4, Toolbar), plus an optional third select for a
 * page's own tag filter (Courses & badges). Career's has only the first two,
 * each at its natural size.
 *
 * On the six pages whose cards open and close (the Roadmap M22, design spec 22.4; the others M34,
 * 29.5) it is `sticky`: it stays at the top of the screen while the cards scroll (CSS only,
 * `[data-sticky-toolbar]` in globals.css; not below 360 px wide or on short screens), and ends with
 * an `action`, the "Collapse all" / "Expand all" button. Below 768 px it is two rows there: search
 * and Show, then the tag filter and the button; without a tag filter, search, then Show and the
 * button. From 768 px it is one row.
 */
export function Toolbar({
  placeholder,
  tagFilter,
  sticky = false,
  action,
}: {
  placeholder: string;
  /** Visually hidden label and the choices; the first choice (value "") shows everything. */
  tagFilter?: {
    label: string;
    options: readonly TagOption[];
    /**
     * From 768 px, 220 px wide (260 px from 1280) instead of as wide as its longest option, so the
     * row still fits the button (Courses & badges); a longer choice is cut in the closed select.
     */
    fixedWidth?: boolean;
  };
  /** Sticks to the top while the page scrolls. */
  sticky?: boolean;
  /** Last in the toolbar, after the filters (the master button). */
  action?: React.ReactNode;
}) {
  const f = useFilter();
  const statusId = useId();
  const tagId = useId();
  const shown = f.visibility.items.size;
  // Search alone on the first row, Show and the button on the second, below 768 px.
  const showWithAction = action !== undefined && !tagFilter;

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
      {/* Sticky with a tag filter, below 768 px: search and Show always fill the first row (Show is about 136 px; 160 px
          leaves too little for the tag filter's 120 px basis), so the bar is two rows tall at every
          width from 360 to 767 px, as its skeleton and scroll room assume (design spec 22.4). */}
      <div
        className={cn(
          "relative min-w-[180px] flex-[1_1_180px]",
          showWithAction ? "max-md:basis-full" : sticky && "max-md:flex-[1_1_calc(100%-160px)]",
        )}
      >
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
      <div className={showWithAction ? "flex-[1_1_120px] md:flex-none" : "w-auto flex-none"}>
        <label htmlFor={statusId} className="sr-only">
          Show
        </label>
        <select
          id={statusId}
          value={f.state.status}
          onChange={(e) => f.setStatus(parseStatus(e.target.value))}
          className={cn("type-input h-11 rounded-md border border-line-strong bg-surface px-3 text-ink", showWithAction && "w-full md:w-auto")}
        >
          {STATUS_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      </div>
      {tagFilter && (
        <div className={cn("min-w-0 flex-[1_1_120px] md:flex-none md:basis-auto", tagFilter.fixedWidth && "md:w-[220px] xl:w-[260px]")}>
          <label htmlFor={tagId} className="sr-only">
            {tagFilter.label}
          </label>
          <select
            id={tagId}
            value={f.state.tag ?? ""}
            onChange={(e) => f.setTag(e.target.value)}
            className={cn("type-input h-11 w-full max-w-full rounded-md border border-line-strong bg-surface px-3 text-ink", !tagFilter.fixedWidth && "md:w-auto")}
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
