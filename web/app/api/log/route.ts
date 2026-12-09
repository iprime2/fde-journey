// POST /api/log (M10, docs/M10-DESIGN.md "Writing: POST /api/log"): lets a Claude mentor session add
// to ONE person's learning log: add or update topics, record revisions, open and resolve weak
// areas, set the current focus. Never deletes anything and never touches anything else. The request
// and answer shapes are in lib/log-api.ts.
//
//   curl -X POST -H "Authorization: Bearer fdej_…" -H "Content-Type: application/json" \
//     -d '{"operations":[{"op":"recordRevision","ref":"2026-12-09-r-7f3a","topic":"Reranking","result":"good"}]}' https://<app>/api/log
//
// - Authenticated by the person's export key only, never a cookie, looked up by its SHA-256 hash
//   (lib/export-auth.ts). No key, an unknown or revoked key, or a person who isn't active (in
//   owner-only mode anyone but the owner): 401, as for /api/export.
// - The key must have been made with "Can add to my learning log": otherwise 403 (it still reads
//   /api/export). The Log section must be on in Settings: otherwise 403, "The learning log is
//   turned off in Settings."
// - Shares the key's 60 requests an hour with /api/export (429 with Retry-After after that).
// - Body: JSON, at most 16 KB (413) and 20 operations (400). Every field is checked with the app's
//   rules; the first problem answers 422 ("Operation 3: the score can be from 0 to 3.") and
//   nothing is written. Otherwise all operations are written in one transaction: 200.
// - Logs hold names and codes only: never the key, the person or the text.
import { getDb } from "@/db/client";
import { loadAccess } from "@/lib/access";
import { dateIn } from "@/lib/dates";
import { claimExportKey } from "@/lib/export-auth";
import { bearerKey, hashExportKey } from "@/lib/export-token";
import { touchActivity } from "@/lib/activity";
import { LOG_MESSAGES } from "@/lib/log";
import { applyLogOperations, parseLogRequest } from "@/lib/log-api";
import { LOG_API_MAX_BYTES } from "@/lib/log-types";
import { ownerGithubId } from "@/lib/owner";
import { describeError } from "@/lib/safe-log";
import { userSettingsFor } from "@/lib/settings";
import { signupMode } from "@/lib/signup-mode";

const NO_STORE = { "cache-control": "no-store", "x-content-type-options": "nosniff" };

const answer = (status: number, body: Record<string, unknown>, headers: Record<string, string> = {}) => Response.json(body, { status, headers: { ...NO_STORE, ...headers } });

function refused(): Response {
  return answer(401, { error: "A valid export key is required." }, { "www-authenticate": 'Bearer realm="fde-journey-export"' });
}

/** The body as text, or null when it is longer than `max` bytes (stops reading there). Throws on bytes that aren't UTF-8. */
async function readBody(request: Request, max: number): Promise<string | null> {
  const declared = Number(request.headers.get("content-length") ?? "0");
  if (Number.isFinite(declared) && declared > max) return null;
  if (!request.body) return "";
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > max) {
      await reader.cancel();
      return null;
    }
    chunks.push(value);
  }
  const bytes = new Uint8Array(total);
  let at = 0;
  for (const c of chunks) {
    bytes.set(c, at);
    at += c.byteLength;
  }
  return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
}

export async function POST(request: Request): Promise<Response> {
  const key = bearerKey(request.headers.get("authorization"));
  if (!key) return refused();
  try {
    const db = await getDb();
    const found = await claimExportKey(db, hashExportKey(key));
    if (!found) return refused();
    if (found.limited) return answer(429, { error: "Too many requests. Try again later." }, { "retry-after": "3600" });
    const access = await loadAccess(db, found.userId, ownerGithubId(process.env));
    if (!access || (!access.isOwner && (access.status !== "active" || signupMode() === "owner-only"))) return refused();
    if (!found.canWriteLog) {
      return answer(403, { error: "This key can only read. Make a key with “Can add to my learning log” in Settings to add to the log.", code: "read-only-key" });
    }
    const settings = await userSettingsFor(db, found.userId, access.isOwner);
    if (!settings.sections.log) return answer(403, { error: LOG_MESSAGES.sectionOff, code: "section-off" });

    let text: string | null;
    try {
      text = await readBody(request, LOG_API_MAX_BYTES);
    } catch {
      return answer(400, { error: "The body must be JSON text (UTF-8)." });
    }
    if (text === null) return answer(413, { error: `The body can be up to ${LOG_API_MAX_BYTES.toLocaleString("en-GB")} bytes. Send fewer operations at a time.` });
    let body: unknown;
    try {
      body = JSON.parse(text);
    } catch {
      return answer(400, { error: "The body must be JSON." });
    }
    const parsed = parseLogRequest(body);
    if (!parsed.ok) return answer(parsed.error.status, { error: parsed.error.error, ...(parsed.error.operation ? { operation: parsed.error.operation } : {}) });

    const outcome = await applyLogOperations(found.userId, db, parsed.operations, {
      today: dateIn(Date.now(), settings.timeZone),
      sections: settings.sections,
      isOwner: access.isOwner,
    });
    if (!outcome.ok) return answer(outcome.error.status, { error: outcome.error.error, ...(outcome.error.operation ? { operation: outcome.error.operation } : {}) });
    if (outcome.wrote) await touchActivity(db, found.userId);
    return answer(200, { ok: true, results: outcome.results });
  } catch (error) {
    console.error(`Learning log write failed (${describeError(error)})`);
    return answer(500, { error: "That didn't work, and nothing was changed. Try again." });
  }
}
