// The back link above a page header, "← All content" (design spec 11.4 and 11.14): for pages that
// sit outside the menu or below another page. Server Component.
import Link from "next/link";

export const BACK_LINK_STYLES = "type-small inline-flex min-h-11 w-fit items-center gap-1 font-semibold text-accent";

export function BackLink({ href, label }: { href: string; label: string }) {
  return (
    <Link href={href} className={BACK_LINK_STYLES}>
      <span aria-hidden="true">←</span>
      {label}
    </Link>
  );
}

/** Holds the back link's 44 px while it streams in (it depends on the address). */
export function BackLinkPlaceholder() {
  return <span aria-hidden="true" className="block min-h-11" />;
}
