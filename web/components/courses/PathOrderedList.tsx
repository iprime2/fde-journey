"use client";

// The rows of the card that holds the Claude FDE path's courses (Courses & badges, M14). With the
// path filter on, the same rows move into path order under "Build" and "Deliver"; off, they are
// in list order. Every row stays mounted in this one list either way: React moves a keyed child
// within its parent without remounting it, so a note being typed, a draft waiting for the
// connection and a failed save's Try again all stay with their row, and each `item-{id}` exists
// once (a `#item-cr…` link lands on the row in whichever order shows). Both orders are one flat
// array of keyed children, which is what lets React match them up.
//
// The order follows the applied filter (`appliedTag`), as the rows' visibility does, so the rows
// never show in one order with the other's filter for a render.
import { Fragment, type ReactElement } from "react";
import type { PathPartOrder } from "@/lib/views";
import { useFilter } from "../filter/FilterProvider";

export interface OrderedRow {
  id: string;
  /** The row (an ItemRow, rendered on the server). */
  node: React.ReactNode;
}

export function PathOrderedList({ tag, rows, parts }: { tag: string; rows: readonly OrderedRow[]; parts: readonly PathPartOrder[] }) {
  const f = useFilter();
  const keyed = (r: OrderedRow) => <Fragment key={r.id}>{r.node}</Fragment>;
  let items: ReactElement[];
  if (f.appliedTag !== tag) {
    items = rows.map(keyed);
  } else {
    const byId = new Map(rows.map((r) => [r.id, r]));
    const inPath = new Set(parts.flatMap((p) => p.ids));
    items = [
      ...parts.flatMap((part) => {
        const partRows = part.ids.flatMap((id) => {
          const r = byId.get(id);
          return r ? [r] : [];
        });
        return [
          // role="none": a label, not a list item, so the list counts its courses only (11, not 13).
          <li key={`path-part-${part.key}`} role="none" hidden={f.provided && !part.ids.some((id) => f.visibility.items.has(id))}>
            <h3 className="type-label px-4 pt-1 pb-2 text-muted">{part.range ? `${part.title} · ${part.range.toLowerCase()}` : part.title}</h3>
          </li>,
          ...partRows.map(keyed),
        ];
      }),
      // The card's other rows stay mounted after the path's, hidden by the filter.
      ...rows.filter((r) => !inPath.has(r.id)).map(keyed),
    ];
  }
  return <ul>{items}</ul>;
}
