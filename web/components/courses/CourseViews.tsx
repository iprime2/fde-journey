"use client";

// Courses & badges (M14): while the tag filter is on the Claude FDE path, the page shows the path's
// courses in path order instead of the provider cards. Only one of the two is mounted, so each
// course row's `item-{id}` exists once on the page; both are rendered on the server.
import { useFilter } from "../filter/FilterProvider";

export function CourseViews({ tag, path, children }: { tag: string; path: React.ReactNode; children: React.ReactNode }) {
  const f = useFilter();
  return <>{f.state.tag === tag ? path : children}</>;
}
