"use client";

// The linked item picker (design spec 13.9), on "Add topic" and the topic page: a fieldset with two
// native selects, "Section" then "Item" (grouped by phase, module, paper or book), listing only what
// the person can see now (lib/my-log.ts getMyLinkableItems). Never a typed id.
//
// - Changing Section clears Item. A section chosen without an item counts as no link (the value
//   stays ""), so a half-made choice never blocks the form.
// - Under them, with an item chosen: "Open: {title}", a link to the item's row.
// - A stored id the selects can't show (unpublished, its section hidden, or a Claude session linked
//   something that's gone) shows as a line with "Choose another" and "Remove the link"; leaving it
//   alone keeps the id (the server checks the id only when it changes).
import Link from "next/link";
import { useId, useRef, useState } from "react";
import { LOG_COPY, openItemLink, pickerOptions, pickerSections, unavailableItemLine } from "@/lib/log-view";
import type { MarkGroup, MarkableItem } from "@/lib/marks";
import { cn } from "../cn";
import { SELECT_STYLES, fieldBorder } from "../form/fields";
import { describe } from "./parts";

const INLINE_TEXT_BUTTON = "inline-flex min-h-11 items-center font-semibold text-accent underline underline-offset-2 disabled:cursor-not-allowed disabled:opacity-50";

export function ItemPicker({
  items,
  value,
  error,
  hint,
  disabled = false,
  itemRef,
  onChange,
}: {
  items: readonly MarkableItem[];
  /** The linked item's id, or "" for none. */
  value: string;
  error?: string;
  /** The topic page's hint; the add form has none (13.5 lists only the legend). */
  hint?: string;
  disabled?: boolean;
  /** The Item select (or the Section select while no section is chosen): the field to focus for an error. */
  itemRef?: (el: HTMLElement | null) => void;
  onChange(itemId: string): void;
}) {
  const baseId = useId();
  const hintId = `${baseId}-hint`;
  const errorId = `${baseId}-error`;
  const sectionSelect = useRef<HTMLSelectElement | null>(null);
  const chosen = value ? items.find((i) => i.id === value) : undefined;
  // The section chosen without an item yet; once an item is chosen, its own section shows.
  const [pendingSection, setPendingSection] = useState<MarkGroup | "">("");
  const section: MarkGroup | "" = chosen ? chosen.group : pendingSection;
  const sections = pickerSections(items);
  const unknown = value !== "" && !chosen;

  function clearUnknown() {
    setPendingSection("");
    onChange("");
    requestAnimationFrame(() => sectionSelect.current?.focus());
  }

  const describedBy = describe(hint && hintId, error && errorId);

  return (
    <fieldset className="grid min-w-0 gap-1.5" aria-describedby={describedBy}>
      <legend className="type-body-strong mb-1.5 w-fit">
        Linked item<span className="font-normal text-muted"> (optional)</span>
      </legend>
      {hint && (
        <p id={hintId} className="type-small text-muted">
          {hint}
        </p>
      )}
      {unknown ? (
        <div className="type-small text-ink">
          <p dir="auto" className="[overflow-wrap:anywhere]">
            {unavailableItemLine(value)}
          </p>
          <div className="flex flex-wrap gap-x-4">
            <button type="button" disabled={disabled} onClick={clearUnknown} className={INLINE_TEXT_BUTTON}>
              {LOG_COPY.chooseAnother}
            </button>
            <button type="button" disabled={disabled} onClick={clearUnknown} className={INLINE_TEXT_BUTTON}>
              {LOG_COPY.removeLink}
            </button>
          </div>
        </div>
      ) : (
        <div className="grid gap-3 md:grid-cols-2 md:gap-x-4">
          <div className="grid min-w-0 content-start gap-1.5">
            <label htmlFor={`${baseId}-section`} className="type-small font-medium text-ink">
              {LOG_COPY.pickerSection}
            </label>
            <select
              ref={(el) => {
                sectionSelect.current = el;
                if (!section) itemRef?.(el);
              }}
              id={`${baseId}-section`}
              value={section}
              disabled={disabled}
              onChange={(e) => {
                setPendingSection(e.target.value as MarkGroup | "");
                onChange("");
              }}
              className={cn(SELECT_STYLES, "border-line-strong")}
            >
              <option value="">{LOG_COPY.pickerNone}</option>
              {sections.map((s) => (
                <option key={s.group} value={s.group}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>
          {section && (
            <div className="grid min-w-0 content-start gap-1.5">
              <label htmlFor={`${baseId}-item`} className="type-small font-medium text-ink">
                {LOG_COPY.pickerItem}
              </label>
              <select
                ref={(el) => {
                  if (section) itemRef?.(el);
                }}
                id={`${baseId}-item`}
                value={chosen ? chosen.id : ""}
                disabled={disabled}
                onChange={(e) => {
                  if (!e.target.value) setPendingSection(section);
                  onChange(e.target.value);
                }}
                aria-invalid={error ? true : undefined}
                aria-describedby={error ? errorId : undefined}
                className={cn(SELECT_STYLES, fieldBorder(error))}
              >
                <option value="">{LOG_COPY.pickerChoose}</option>
                {pickerOptions(items, section).map((g) => (
                  <optgroup key={g.label} label={g.label}>
                    {g.options.map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.text}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </div>
          )}
        </div>
      )}
      {chosen && (
        <Link
          href={chosen.href}
          aria-label={openItemLink(chosen.title).name}
          className="type-small inline-flex min-h-11 w-fit max-w-full items-center text-accent underline underline-offset-2 [overflow-wrap:anywhere]"
        >
          <span className="min-w-0">{openItemLink(chosen.title).text}</span>
        </Link>
      )}
      {error && (
        <p id={errorId} className="type-small text-danger">
          {error}
        </p>
      )}
    </fieldset>
  );
}
