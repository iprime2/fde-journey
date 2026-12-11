"use client";

// The Claude FDE path card's button (M14): sets the page's tag filter to the path, or back to all
// courses. The same state as the page filter's "Claude FDE path, in order" option, so the select
// follows it. The button stays on the page, so focus stays on it; its words say what it will do.
import { useFilter } from "../filter/FilterProvider";
import { buttonStyles } from "../ui";

export function PathFilterButton({ tag }: { tag: string }) {
  const f = useFilter();
  const on = f.state.tag === tag;
  return (
    <button type="button" className={buttonStyles.secondary} onClick={() => f.setTag(on ? "" : tag)}>
      {on ? "Show all courses" : "Show the path in order"}
    </button>
  );
}
