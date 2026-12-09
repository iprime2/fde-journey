// The /suggest page's list (M6c): the signed-in person's own suggestions. Server-only.
//
// Takes the user from the session (requireUser) and reads only that user's rows through the scoped
// data layer (lib/suggestions-db.ts). Request-time data: call it inside a <Suspense> boundary.
import "server-only";
import { cache } from "react";
import { getDb } from "@/db/client";
import { withSafeErrors } from "./safe-log";
import { requireUser } from "./session";
import type { MySuggestion } from "./suggestions";
import { readMySuggestions } from "./suggestions-db";

/**
 * The signed-in person's own suggestions, newest first (up to 100), each with its status and, when
 * accepted, the item made from it (`href` once it is published). Redirects as requireUser() does:
 * signed out to /login, waitlisted to /waitlist. Memoised per request.
 */
export const getMySuggestions = cache(async (): Promise<MySuggestion[]> => {
  const me = await requireUser();
  return withSafeErrors("Reading suggestions", async () => readMySuggestions(me.userId, await getDb()));
});
