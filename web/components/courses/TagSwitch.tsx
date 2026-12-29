"use client";

// Shows `on` while the page's applied tag filter is `tag`, `off` otherwise (Courses & badges, M14:
// the description of the card that holds the Claude FDE path's rows). Only for content without state of
// its own, since the other one unmounts.
import { useFilter } from "../filter/FilterProvider";

export function TagSwitch({ tag, on, off }: { tag: string; on: React.ReactNode; off: React.ReactNode }) {
  const f = useFilter();
  return <>{f.appliedTag === tag ? on : off}</>;
}
