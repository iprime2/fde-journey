// What is In progress (lib/started.ts) for the real content and made-up progress, as the pages work
// it out: every lab and stage, and the published admin items a test passes.
import { LABS } from "@/content/labs";
import { STAGES } from "@/content/stages";
import { trackerContent } from "@/content/tracker-data";
import { EMPTY_PUBLISHED, type PublishedContent } from "@/lib/content-items";
import type { ProgressMap } from "@/lib/progress";
import { type StartedItems, startedItems } from "@/lib/started";

export const startedOf = (progress: ProgressMap, added: PublishedContent = EMPTY_PUBLISHED): StartedItems => startedItems(trackerContent, LABS, STAGES, added, progress);
