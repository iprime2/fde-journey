// Every admin page's header (design spec 5, /admin): eyebrow "Admin", the tab name, and the line
// that says what admins never see. The Content pages pass their own line (design spec 11.2,
// CONTENT_HEADER_LINE). Server Component.
import { ADMIN_PRIVACY_LINE } from "@/lib/admin-tabs";
import { PageHeader } from "../PageHeader";

export function AdminHeader({ title, description = ADMIN_PRIVACY_LINE }: { title: string; description?: string }) {
  return <PageHeader eyebrow="Admin" title={title} description={description} />;
}
