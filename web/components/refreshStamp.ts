"use client";

// When the page's data was last asked for again, shared by the two things that refresh it on their
// own: the quiet refresh on return (PageFreshness, M13) and the midnight refresh (MidnightRefresh).
// Coming back to a tab after midnight fires both on the same visibilitychange; with one stamp,
// whichever runs second sees the first and doesn't refresh again. Kept outside React state.

let last = 0;

export function markRefreshed(at: number) {
  last = Math.max(last, at);
}

/** 0 until the first mark (page load marks it). */
export const lastRefreshedAt = () => last;
