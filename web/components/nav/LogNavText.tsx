// The learning log's menu label and count for a known number due (design spec 13.2): "Log, 3 due"
// as one hidden text, and the visible number aria-hidden; nothing at 0. No hooks and nothing
// server-only, so the sidebar (through LogNavCount.tsx) and the phone's More sheet both use it.
import { logNavCount, logNavName } from "@/lib/log-view";

/** The label or the count for a known number due (the phone sheet gets the number from the layout). */
export function LogNavText({ part, label, due }: { part: "label" | "count"; label: string; due: number | null | undefined }) {
  const count = logNavCount(due);
  if (part === "label") {
    if (count === null) return label;
    return (
      <>
        <span aria-hidden="true">{label}</span>
        <span className="sr-only">{logNavName(count)}</span>
      </>
    );
  }
  if (count === null) return null;
  return (
    <span aria-hidden="true" data-log-count="" className="type-num whitespace-nowrap text-muted">
      {count.toLocaleString("en-GB")}
    </span>
  );
}
