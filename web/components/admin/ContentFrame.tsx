// The frame of the admin add and edit pages (design spec 11.4): one column at most 640 px wide,
// left-aligned in the 960 px column, with the back link above the header: "← All content", or
// "← Suggestions" on the add page opened from a suggestion (11.14.5). Server Component.
import { CONTENT_HEADER_LINE } from "@/lib/admin-tabs";
import { BackLink } from "../BackLink";
import { AdminHeader } from "./AdminHeader";

export function ContentFrame({ title, back, children }: { title: string; back?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="grid w-full max-w-[640px] gap-5 lg:gap-6">
      <div className="grid gap-1">
        {back ?? <BackLink href="/admin/content" label="All content" />}
        <AdminHeader title={title} description={CONTENT_HEADER_LINE} />
      </div>
      {children}
    </div>
  );
}
