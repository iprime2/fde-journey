"use client";

// The two cards on Courses & badges that need more than SectionDisclosure (M34, design spec 29.3):
// the Claude FDE path card, which keeps its own open state above the toolbar, and the provider card
// that holds the path's rows, whose head follows the applied path filter.
import { OPEN_PATH_KEY, PATH_MEMBER } from "@/lib/open-state";
import { DisclosureCard, type DisclosureHead, SectionDisclosure } from "../CollapsibleCard";
import { useFilter } from "../filter/FilterProvider";
import { useRememberedOpen } from "../useRememberedOpen";

const CLOSED: readonly string[] = [];

/** Closed on a first visit and remembered by itself; no filter opens it and "Collapse all" leaves it alone. */
export function PathDisclosure({ after, children, ...head }: DisclosureHead & { after?: React.ReactNode; children: React.ReactNode }) {
  const { open, toggle } = useRememberedOpen({ storageKey: OPEN_PATH_KEY, member: PATH_MEMBER, defaults: CLOSED, matchInside: false });
  return (
    <DisclosureCard {...head} open={open} onToggle={toggle} after={after}>
      {children}
    </DisclosureCard>
  );
}

/**
 * One mounted card and one open state, whichever head shows: `on` while the page's applied tag is
 * `tag`, `off` otherwise. Two cards in a TagSwitch would unmount the button, and focus with it.
 */
export function PathHostDisclosure({ member, tag, on, off, children }: { member: string; tag: string; on: DisclosureHead; off: DisclosureHead; children: React.ReactNode }) {
  const f = useFilter();
  return (
    <SectionDisclosure member={member} {...(f.appliedTag === tag ? on : off)}>
      {children}
    </SectionDisclosure>
  );
}
