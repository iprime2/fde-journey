// How many learner suggestions are waiting (M6c, design spec 11.14.4), for the Content tab and the
// Suggestions link on /admin/content: one indexed count, memoised per request so the layout and the
// page share it. A nicety: when it fails, the tab and the link show no count and still work.
import "server-only";
import { cache } from "react";
import { describeError, rethrowNextControl } from "@/lib/safe-log";
import { getWaitingSuggestionCount } from "@/lib/suggestions-admin";

export const waitingSuggestions = cache(async (): Promise<number | null> => {
  try {
    return await getWaitingSuggestionCount();
  } catch (error) {
    rethrowNextControl(error);
    console.error(`Admin: suggestion count failed (${describeError(error)})`);
    return null;
  }
});
