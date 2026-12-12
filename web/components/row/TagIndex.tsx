"use client";

// An item's index that shows only while the page's tag filter is on one tag (a Claude FDE path
// course's step number on Courses & badges, M14). It follows the applied filter, as the rows'
// visibility and order do, so the numbers and the order change in the same render.
import { useFilter } from "../filter/FilterProvider";

export function TagIndex({ tag, index }: { tag: string; index: string }) {
  const f = useFilter();
  if (f.appliedTag !== tag) return null;
  return <span className="type-num mr-1.5 text-muted">{index}</span>;
}
