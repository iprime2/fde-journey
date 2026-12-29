// Courses & badges: vendor courses from OpenAI, Anthropic, Microsoft, Google, MongoDB and NVIDIA
// (web/docs/COURSES.md). A course in a badge phase (M23) shows that phase as its place. Always on,
// like Roadmap: no Settings switch. Built like Reading: one card per provider, rows with a tick,
// a note and a link, plus a tag filter for badges, top picks, the Claude FDE path and phases.
// M14: the Claude FDE path card sits above the toolbar; with the path filter on, the card that
// holds the path's courses (Anthropic) shows them in path order, and the other cards have no match.
import type { Metadata } from "next";
import { Suspense } from "react";
import { CardMasterButton } from "@/components/CardMasterButton";
import { CardOpenProvider } from "@/components/CardOpenProvider";
import { FilterEmpty } from "@/components/filter/Filtered";
import { FilterProvider } from "@/components/filter/FilterProvider";
import { Toolbar } from "@/components/filter/Toolbar";
import { PageBanners } from "@/components/PageBanners";
import { type Fact, Facts, PageHeader } from "@/components/PageHeader";
import { PathCard, PathHostCard } from "@/components/courses/PathCard";
import { ScrollToHash } from "@/components/ScrollToHash";
import { SectionCard } from "@/components/SectionCards";
import { ListSkeleton } from "@/components/Skeleton";
import { ExternalLink } from "@/components/ui";
import {
  CLAUDE_FDE_PATH,
  COURSES,
  COURSE_GROUPS,
  COURSE_PHASE_NAMES,
  COURSE_PHASE_SHORT_NAMES,
  COURSE_SOURCES,
  COURSES_DISCLAIMER,
  COURSES_M23_DISCLAIMER,
  COURSES_PATH_DISCLAIMER,
} from "@/content/courses";
import { STAGES } from "@/content/stages";
import { COURSES_DESCRIPTION, SEARCH_PLACEHOLDERS } from "@/content/page-copy";
import { getProgress } from "@/lib/data";
import { filterFromRecord } from "@/lib/filter";
import { PHASE_LIST_ATTR } from "@/lib/open-state";
import { isReadOnly } from "@/lib/mode";
import {
  type CourseFacts,
  cardRowIndex,
  courseFacts,
  coursePathOrder,
  courseTagOptions,
  coursesView,
  defaultOpenCard,
  filterEntries,
  knownHours,
  pathHostCard,
  pathNotes,
  pathProgress,
  statedLength,
} from "@/lib/views";

export const metadata: Metadata = { title: "Courses & badges" };

/** The page filter's hidden label: what it narrows by (design spec 4, Toolbar). */
const COURSE_FILTER_LABEL = "Filter by badge, top pick, path or phase";
const PHASE_NAMES = { full: COURSE_PHASE_NAMES, short: COURSE_PHASE_SHORT_NAMES };
const TAG_OPTIONS = courseTagOptions(COURSES, COURSE_PHASE_SHORT_NAMES, CLAUDE_FDE_PATH, STAGES);
const PATH_NOTES = pathNotes(CLAUDE_FDE_PATH);
const PATH_ORDER = coursePathOrder(CLAUDE_FDE_PATH);
const TAGS = TAG_OPTIONS.map((o) => o.value).filter(Boolean);
const HOURS = knownHours(COURSES);

export default function CoursesPage({ searchParams }: PageProps<"/courses">) {
  return (
    <>
      <PageHeader
        title="Courses & badges"
        description={COURSES_DESCRIPTION}
        factsSlot={
          // Done and badges earned read saved progress, so they stream in ("–" until then).
          <Suspense fallback={<Facts facts={courseFactList(null)} />}>
            <CourseFactsLoaded />
          </Suspense>
        }
      />
      <PageBanners />
      <Suspense fallback={<ListSkeleton leadCard toolbar="two-rows" />}>
        <CoursesContent searchParams={searchParams} />
      </Suspense>
      <div className="type-small grid max-w-[34em] gap-1 text-muted">
        <p>{COURSES_DISCLAIMER}</p>
        <p>{COURSES_PATH_DISCLAIMER}</p>
        <p>{COURSES_M23_DISCLAIMER}</p>
        <p>
          Sources:{" "}
          {COURSE_SOURCES.map((s, i) => (
            <span key={s.url}>
              <ExternalLink href={s.url}>{s.label}</ExternalLink>
              {i < COURSE_SOURCES.length - 1 ? ", " : "."}
            </span>
          ))}{" "}
          Claude FDE path: <ExternalLink href={CLAUDE_FDE_PATH.url}>{CLAUDE_FDE_PATH.fullName}</ExternalLink>.
        </p>
      </div>
    </>
  );
}

/**
 * Done, badges earned, the badges to earn before applying (every core badge of a badge phase, M23,
 * design spec 23.9) and the hours the providers state (design spec 8, v0.7). `null` while loading.
 */
function courseFactList(f: CourseFacts | null): Fact[] {
  return [
    { label: "Done", value: f ? `${f.done} of ${f.total}` : "–" },
    { label: "Badges earned", value: f ? `${f.badgesEarned} of ${f.badges}` : "–" },
    { label: "Before applying", value: f ? `${f.beforeApplyingDone} of ${f.beforeApplying}` : "–" },
    { label: "Stated length", value: statedLength(HOURS, COURSES.length) },
  ];
}

async function CourseFactsLoaded() {
  return <Facts facts={courseFactList(courseFacts(COURSES, await getProgress(), STAGES))} />;
}

async function CoursesContent({ searchParams }: Pick<PageProps<"/courses">, "searchParams">) {
  const [sp, progress, readOnly] = await Promise.all([searchParams, getProgress(), isReadOnly()]);
  const cards = coursesView(COURSES, COURSE_GROUPS, PHASE_NAMES, progress, CLAUDE_FDE_PATH, STAGES);
  const host = pathHostCard(cards, CLAUDE_FDE_PATH);
  const pathDone = pathProgress(CLAUDE_FDE_PATH, progress);
  return (
    <FilterProvider path="/courses" entries={filterEntries(cards)} initial={filterFromRecord(sp, TAGS)} tags={TAGS}>
      <PathCard path={CLAUDE_FDE_PATH} progress={pathDone} notes={PATH_NOTES} />
      <CardOpenProvider page="courses" members={cards.map((card) => card.key)} defaults={defaultOpenCard(cards)}>
        <Toolbar placeholder={SEARCH_PLACEHOLDERS.courses} tagFilter={{ label: COURSE_FILTER_LABEL, options: TAG_OPTIONS, fixedWidth: true }} sticky action={<CardMasterButton />} />
        <div className="grid gap-3" {...{ [PHASE_LIST_ATTR]: "" }}>
          {cards.map((card) =>
            card === host ? (
              <PathHostCard key={card.key} card={card} path={CLAUDE_FDE_PATH} parts={PATH_ORDER} pathDone={pathDone.done} readOnly={readOnly} />
            ) : (
              <SectionCard key={card.key} card={card} readOnly={readOnly} />
            ),
          )}
          <FilterEmpty />
        </div>
        {/* Home's Starred card and Insights' In progress card link to /courses#item-…: open the card and scroll there once the cards are in (design spec 12.11). */}
        <ScrollToHash path="/courses" cards="courses" cardRows={cardRowIndex(cards)} />
      </CardOpenProvider>
    </FilterProvider>
  );
}
