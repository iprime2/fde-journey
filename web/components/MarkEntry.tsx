// One entry of Home's "Starred" card (design spec 12.11) and Insights' "In progress" card (12.8):
// a link to the item's row, built like an "Up next" link: a 16 px leading mark ("→", or a check for
// a done item), the title, and a muted second line. The marks are decorative; the words carry the
// state. The link's name is the title, then the second line (two blocks, so browsers put a space
// between them). Server Component.
import Link from "next/link";
import { CheckIcon } from "./icons";
import { cn } from "./cn";

export function MarkEntry({ href, title, done = false, children }: { href: string; title: string; done?: boolean; children: React.ReactNode }) {
  return (
    <li className="min-w-0">
      <Link href={href} className="group flex min-h-11 items-start gap-2 rounded-sm py-2.5">
        {/* 16 px wide, on the title's line (its 15 px text sits on a 23 px line). */}
        <span aria-hidden="true" className="grid h-[23px] w-4 flex-none place-items-center font-mono text-accent">
          {done ? <CheckIcon size={16} /> : "→"}
        </span>
        <span className="grid min-w-0">
          <span
            className={cn(
              "type-body-strong [overflow-wrap:anywhere] group-hover:text-accent motion-safe:transition-[color] motion-safe:duration-150",
              done ? "text-muted line-through" : "text-ink",
            )}
          >
            {title}
          </span>
          <span className="type-small text-muted [overflow-wrap:anywhere]">{children}</span>
        </span>
      </Link>
    </li>
  );
}
