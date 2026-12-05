// The frame of the admin add and edit pages (design spec 11.4): one column at most 640 px wide,
// left-aligned in the 960 px column, with the back link "← All content" above the header.
// Server Component.
import Link from "next/link";
import { CONTENT_HEADER_LINE } from "@/lib/admin-tabs";
import { AdminHeader } from "./AdminHeader";

export function ContentFrame({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="grid w-full max-w-[640px] gap-5 lg:gap-6">
      <div className="grid gap-1">
        <Link href="/admin/content" className="type-small inline-flex min-h-11 w-fit items-center gap-1 font-semibold text-accent">
          <span aria-hidden="true">←</span>
          All content
        </Link>
        <AdminHeader title={title} description={CONTENT_HEADER_LINE} />
      </div>
      {children}
    </div>
  );
}
