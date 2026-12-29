// One group of the menu (design spec 30.6), in the sidebar and the phone's More sheet: its label, when
// it has one, and its list, named by the label. The label is a paragraph, not a heading: the menu
// comes before the page's h1. Ids come from useId, as both menus are in the page.
import { useId } from "react";

export function NavGroupList({ name, labelled, className, children }: { name: string; labelled: boolean; className?: string; children: React.ReactNode }) {
  const labelId = useId();
  if (!labelled) {
    return (
      <ul aria-label={name} className={className}>
        {children}
      </ul>
    );
  }
  return (
    <>
      <p id={labelId} className="type-label px-3 pt-2 pb-1 text-muted">
        {name}
      </p>
      <ul aria-labelledby={labelId} className={className}>
        {children}
      </ul>
    </>
  );
}
