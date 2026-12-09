// /admin/content/new (content.manage): add a paper, a book or a learning resource as a draft, or
// publish it straight away. Design spec 11.4. With `?suggestion={id}` (M6c "Use as draft", design
// spec 11.14.5) the form is prefilled from that waiting suggestion, the back link goes to
// Suggestions, and saving marks the suggestion accepted.
import type { Metadata } from "next";
import { Suspense } from "react";
import { ContentForm } from "@/components/admin/ContentForm";
import { ContentFrame } from "@/components/admin/ContentFrame";
import { BackLink, BackLinkPlaceholder } from "@/components/BackLink";
import { NoticeProvider } from "@/components/notices";
import { ContentFormSkeleton } from "@/components/Skeleton";
import { formPickers } from "@/lib/content-tasks";
import { getPickerData } from "@/lib/content-db";
import { requirePermission } from "@/lib/session";
import { getSuggestionForDraft } from "@/lib/suggestions-admin";
import { getTodayIst } from "@/lib/today";

export const metadata: Metadata = { title: "Add content · Admin" };

type Search = Pick<PageProps<"/admin/content/new">, "searchParams">;

const suggestionParam = (v: string | string[] | undefined) => ((Array.isArray(v) ? v[0] : v) ?? "").trim();

export default function NewContentPage({ searchParams }: PageProps<"/admin/content/new">) {
  return (
    <NoticeProvider>
      <ContentFrame
        title="Add content"
        back={
          <Suspense fallback={<BackLinkPlaceholder />}>
            <Back searchParams={searchParams} />
          </Suspense>
        }
      >
        <Suspense fallback={<ContentFormSkeleton />}>
          <NewContent searchParams={searchParams} />
        </Suspense>
      </ContentFrame>
    </NoticeProvider>
  );
}

/** "← Suggestions" when opened from one (even one that can't be used any more), otherwise "← All content". */
async function Back({ searchParams }: Search) {
  const fromSuggestion = suggestionParam((await searchParams).suggestion) !== "";
  return fromSuggestion ? <BackLink href="/admin/content/suggestions" label="Suggestions" /> : <BackLink href="/admin/content" label="All content" />;
}

async function NewContent({ searchParams }: Search) {
  await requirePermission("content.manage", { onDenied: "not-found" });
  const raw = suggestionParam((await searchParams).suggestion);
  const [picker, today, suggestion] = await Promise.all([getPickerData(), getTodayIst(), raw ? getSuggestionForDraft(raw) : null]);
  const { weeks, groups } = formPickers(picker, today, null);
  // Keyed by the suggestion, so opening another one while Next keeps this page mounted starts from
  // that one, and the plain "Add content" link starts empty (design spec 11.14.5, "Kept pages").
  return (
    <ContentForm
      key={raw || "plain"}
      item={null}
      weeks={weeks}
      groups={groups}
      fixedTask={null}
      previewIndex={null}
      todayIso={today}
      suggestion={suggestion}
      suggestionMissing={raw !== "" && !suggestion}
    />
  );
}
