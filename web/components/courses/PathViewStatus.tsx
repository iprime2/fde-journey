"use client";

// A polite announcement when the Courses page switches between the Claude FDE path in order and
// all courses by provider (M14), from the page filter or the path card's button. Silent on first
// load; the toolbar's "{n} items shown" follows it.
import { useState } from "react";
import { useFilter } from "../filter/FilterProvider";

export const PATH_VIEW_ON = "Showing the Claude FDE path in order.";
export const PATH_VIEW_OFF = "Showing all courses by provider.";

export function PathViewStatus({ tag }: { tag: string }) {
  const f = useFilter();
  const on = f.appliedTag === tag;
  const [last, setLast] = useState(on);
  const [message, setMessage] = useState("");
  if (on !== last) {
    setLast(on);
    setMessage(on ? PATH_VIEW_ON : PATH_VIEW_OFF);
  }
  return (
    <p className="sr-only" role="status" aria-live="polite">
      {message}
    </p>
  );
}
