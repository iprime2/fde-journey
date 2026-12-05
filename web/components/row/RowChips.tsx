"use client";

// The row-chip line under an item's meta and why lines (design spec 4, row chips, v0.7): "New"
// first (admin-added items, design spec 11.5), then the row's own chips ("Core", "Badge", a
// phase). "New" follows the tick box at once: it goes when the person ticks the item and comes
// back if they untick it within its 14 days. The line is only there when a chip shows.
import type { ChipState } from "@/lib/status";
import { StatusChip } from "../ui";
import { useRow } from "./RowShell";

/** An outlined tag: "new" is an attribute of the item, not a status. */
export const NEW_CHIP: ChipState = { label: "New", variant: "tag" };

export function RowChips({ chips = [], isNew = false }: { chips?: ChipState[]; isNew?: boolean }) {
  const row = useRow();
  const shown = isNew && !row.done ? [NEW_CHIP, ...chips] : chips;
  if (shown.length === 0) return null;
  return (
    // The row wraps between chips, never inside one; labels are short enough for 320 px.
    <span className="mt-1 flex flex-wrap gap-2">
      {shown.map((chip) => (
        <StatusChip key={chip.label} chip={chip} />
      ))}
    </span>
  );
}
