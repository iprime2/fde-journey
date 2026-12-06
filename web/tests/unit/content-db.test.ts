// The Content tab's data and actions (lib/content-db.ts, app/actions/content.ts), M6a. First: every
// function refuses anyone without content.manage (signed out, waitlisted, no permission, every other
// permission) and changes nothing then; the super admin and a content.manage holder get in. Then:
// ids (also two adds at once, under the advisory lock), audit rows for every write, publish-time
// checks, exactly one notification per item, read-only hidden items, and the duplicate warning.
// Made-up users, titles and example.com links only.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const request = vi.hoisted(() => ({ headers: new Headers() }));
const nextHeaders = vi.hoisted(() => () => ({
  headers: async () => request.headers,
  cookies: async () => ({ get: () => undefined, set: () => {} }),
}));
vi.mock("next/headers", nextHeaders);
vi.mock("next/headers.js", nextHeaders);
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

import { asc, sql } from "drizzle-orm";
import * as actions from "@/app/actions/content";
import { trackerContent } from "@/content/tracker-data";
import type { Db } from "@/db/client";
import { adminAudit, contentItem, notification } from "@/db/schema";
import { PERMISSIONS, type Permission, type UserStatus } from "@/lib/access-types";
import * as contentDb from "@/lib/content-db";
import type { ContentDraftInput } from "@/lib/content-items";
import { taskTitle } from "@/lib/content-items";
import { PermissionError, SignedOutError } from "@/lib/session";
import { OWNER_ID, emptyDb, recordStatements, seedUser, setTestEnv } from "./support/db";

setTestEnv();

let db: Db;
const cookies = new Map<string, string>();
const as = (userId: string | null) => {
  request.headers = new Headers(userId ? { cookie: cookies.get(userId)! } : {});
};
let gh = 0;
async function add(userId: string, status: UserStatus = "active", permissions: Permission[] = []) {
  gh += 1;
  const githubId = userId === "owner" ? OWNER_ID : `93000000${String(gh).padStart(4, "0")}`;
  cookies.set(userId, (await seedUser(db, { userId, githubId, email: `${userId}@example.com`, githubLogin: userId, status, permissions })).cookie);
}

const PAPER: ContentDraftInput = {
  kind: "paper",
  week: "2026-12-07",
  title: "A made-up paper",
  url: "https://example.com/papers/one?utm_source=news&id=7",
  by: "Example Author, 2026",
  why: "A made-up reason to read it.",
  core: true,
};
const BOOK: ContentDraftInput = { kind: "book", title: "A made-up book", url: "https://example.com/book", by: "Example Press", why: "A made-up reason." };
const RESOURCE: ContentDraftInput = {
  kind: "resource",
  taskId: "l1-1",
  title: "A made-up video",
  url: "https://example.com/video",
  by: "Example Channel",
  resourceType: "video",
  length: "20 min",
  level: "beginner",
  core: true,
  why: "A made-up reason.",
};

/** Items written straight to the table, for the refusal tests: a draft, a published one and a hidden one. */
async function seedItems() {
  const base = { title: "Seeded made-up item", url: "https://example.com/seeded", by: "Someone", why: "Because." };
  await db.insert(contentItem).values([
    { id: "xp1", kind: "paper", week: "2026-12-07", status: "draft", ...base },
    { id: "xp2", kind: "paper", week: "2026-12-14", status: "published", publishedAt: new Date("2026-12-01T00:00:00Z"), ...base },
    { id: "xb1", kind: "book", status: "hidden", ...base },
  ]);
}

beforeEach(async () => {
  process.env.SIGNUP_MODE = "capped";
  db = await emptyDb();
  cookies.clear();
  await add("owner");
  await add("editor", "active", ["content.manage"]);
  await add("alex");
  await add("w1", "waitlisted");
  await add("everything-else", "active", PERMISSIONS.filter((p) => p !== "content.manage"));
  await add("waiting-editor", "waitlisted", ["content.manage"]);
  as(null);
});
afterEach(() => vi.restoreAllMocks());

const items = () => db.select().from(contentItem).orderBy(asc(contentItem.id));
const notes = () => db.select().from(notification).orderBy(asc(notification.id));
const audit = () => db.select({ actor: adminAudit.actorUserId, action: adminAudit.action, target: adminAudit.targetUserId, details: adminAudit.details }).from(adminAudit).orderBy(asc(adminAudit.id));
const snapshot = async () => ({ items: await items(), notes: await notes(), audit: (await audit()).length });

/** Every exported function of lib/content-db.ts, with a call that would change or read something. */
const FUNCTIONS: [keyof typeof contentDb, () => Promise<unknown>][] = [
  ["listItemsForAdmin", () => contentDb.listItemsForAdmin()],
  ["getItemForAdmin", () => contentDb.getItemForAdmin("xp1")],
  ["checkLink", () => contentDb.checkLink("https://example.com/seeded")],
  ["getPickerData", () => contentDb.getPickerData()],
  ["createItem", () => contentDb.createItem(PAPER)],
  ["updateItem", () => contentDb.updateItem("xp1", { ...PAPER, title: "Changed made-up title" })],
  ["publishItem", () => contentDb.publishItem("xp1")],
  ["hideItem", () => contentDb.hideItem("xp2")],
  ["unhideItem", () => contentDb.unhideItem("xb1")],
];

describe("every content function checks content.manage first", () => {
  it("the list covers every exported function", () => {
    const exported = Object.entries(contentDb)
      .filter(([, v]) => typeof v === "function")
      .map(([k]) => k)
      .sort();
    expect(FUNCTIONS.map(([name]) => name).sort()).toEqual(exported);
  });

  describe.each(FUNCTIONS)("%s", (_name, call) => {
    it("refuses signed-out visitors and waitlisted users (even one holding the permission) as signed out, changing nothing", async () => {
      await seedItems();
      const before = await snapshot();
      for (const who of [null, "w1", "waiting-editor"]) {
        as(who);
        await expect(call()).rejects.toBeInstanceOf(SignedOutError);
      }
      expect(await snapshot()).toEqual(before);
    });

    it("refuses an active user without permissions, and an admin holding every other permission, changing nothing", async () => {
      await seedItems();
      const before = await snapshot();
      for (const who of ["alex", "everything-else"]) {
        as(who);
        await expect(call()).rejects.toBeInstanceOf(PermissionError);
      }
      expect(await snapshot()).toEqual(before);
    });

    it("lets in a content.manage holder and the super admin", async () => {
      for (const who of ["editor", "owner"]) {
        db = await emptyDb();
        cookies.clear();
        await add("owner");
        await add("editor", "active", ["content.manage"]);
        await seedItems();
        as(who);
        await expect(call()).resolves.toBeDefined();
      }
    });
  });

  it("a permission taken away a moment ago no longer works", async () => {
    as("editor");
    expect((await contentDb.createItem(PAPER)).ok).toBe(true);
    await db.execute(sql`delete from "user_permission" where "user_id" = 'editor'`);
    await expect(contentDb.createItem(BOOK)).rejects.toBeInstanceOf(PermissionError);
  });
});

describe("the Server Actions", () => {
  it("answer signed-out and forbidden in the ActionResult shape, and work for an editor", async () => {
    await seedItems();
    const calls = [
      () => actions.createContentItem(PAPER),
      () => actions.updateContentItem("xp1", PAPER),
      () => actions.updateContentItem("xp1", PAPER, "2026-12-05T10:00:00.000Z"),
      () => actions.publishContentItem("xp1"),
      () => actions.hideContentItem("xp2"),
      () => actions.unhideContentItem("xb1"),
      () => actions.checkContentLink("https://example.com/x"),
      () => actions.loadContentItems({}),
      () => actions.loadContentPickers(),
    ];
    for (const call of calls) {
      as(null);
      expect(await call()).toMatchObject({ ok: false, error: { code: "signed-out" } });
      as("everything-else");
      expect(await call()).toMatchObject({ ok: false, error: { code: "forbidden", message: "You no longer have permission to do this." } });
    }
    as("editor");
    expect(await actions.createContentItem(BOOK)).toMatchObject({ ok: true, value: { item: { id: "xb2", status: "draft" } } });
    expect(await actions.createContentItem({ ...BOOK, url: "http://example.com" })).toMatchObject({ ok: false, error: { code: "invalid", field: "url" } });
    expect(await actions.publishContentItem("not an id")).toMatchObject({ ok: false, error: { code: "invalid" } });
  });

  it("never pass on a database error's text", async () => {
    as("editor");
    const errors: string[] = [];
    vi.spyOn(console, "error").mockImplementation((...args: unknown[]) => void errors.push(args.join(" ")));
    vi.spyOn(db, "execute").mockRejectedValueOnce(Object.assign(new Error(`insert failed for "A made-up paper"`), { code: "23505" }));
    const result = await actions.publishContentItem("xp1");
    expect(result).toMatchObject({ ok: false });
    expect(JSON.stringify(result)).not.toContain("made-up paper");
    expect(errors.join("\n")).not.toContain("made-up paper");
  });
});

describe("adding items: ids", () => {
  beforeEach(() => as("editor"));

  it("numbers papers, books and each task's resources from 1, cleans the link, and audits the add", async () => {
    const paper = await contentDb.createItem(PAPER);
    expect(paper).toMatchObject({
      ok: true,
      value: {
        item: { id: "xp1", kind: "paper", status: "draft", url: "https://example.com/papers/one?id=7", publishedAt: null, createdBy: "editor", addedBy: { id: "editor", githubLogin: "editor" }, place: "Reading · Week of 7 Dec" },
        duplicates: [],
        removedParams: ["utm_source"],
      },
    });
    expect((await contentDb.createItem({ ...PAPER, url: "https://example.com/two" })).ok && (await items()).map((i) => i.id)).toEqual(["xp1", "xp2"]);
    expect(await contentDb.createItem(BOOK)).toMatchObject({ ok: true, value: { item: { id: "xb1", place: "Reading · Books" } } });
    expect(await contentDb.createItem(RESOURCE)).toMatchObject({ ok: true, value: { item: { id: "xr1-1-1", taskId: "l1-1", place: `Phase 1 · ${taskTitle(trackerContent, "l1-1")}` } } });
    expect(await contentDb.createItem({ ...RESOURCE, url: "https://example.com/v2" })).toMatchObject({ ok: true, value: { item: { id: "xr1-1-2" } } });
    expect(await contentDb.createItem({ ...RESOURCE, taskId: "l1-2" })).toMatchObject({ ok: true, value: { item: { id: "xr1-2-1" } } });
    const rows = await audit();
    expect(rows).toHaveLength(6);
    expect(rows.every((r) => r.action === "content_added" && r.actor === "editor" && r.target === null)).toBe(true);
    expect(rows[0].details).toEqual({ itemId: "xp1", kind: "paper", title: "A made-up paper" });
  });

  it("gives two adds at the same moment different ids, each under the content lock", async () => {
    const statements = recordStatements(db);
    statements.length = 0;
    const results = await Promise.all([
      contentDb.createItem(PAPER),
      contentDb.createItem({ ...PAPER, url: "https://example.com/b" }),
      contentDb.createItem({ ...PAPER, url: "https://example.com/c" }),
      contentDb.createItem(RESOURCE),
      contentDb.createItem({ ...RESOURCE, url: "https://example.com/r2" }),
    ]);
    const ids = results.map((r) => (r.ok ? r.value.item.id : r.error.message));
    expect(new Set(ids).size).toBe(5);
    expect(ids.filter((id) => id.startsWith("xp")).sort()).toEqual(["xp1", "xp2", "xp3"]);
    expect(ids.filter((id) => id.startsWith("xr")).sort()).toEqual(["xr1-1-1", "xr1-1-2"]);
    // Each insert ran right after taking the lock, in its own transaction.
    const locked = statements.flatMap((s, i) => (s === "select pg_advisory_xact_lock(7243100002)" ? [statements[i + 1] ?? ""] : []));
    expect(locked).toHaveLength(5);
    expect(locked.every((s) => s.includes(`insert into "content_item"`))).toBe(true);
    expect(statements.filter((s) => s.includes(`insert into "content_item"`))).toHaveLength(5);
  });

  it("never reuses an id: a hidden item keeps its number", async () => {
    await contentDb.createItem(PAPER);
    await contentDb.hideItem("xp1");
    expect(await contentDb.createItem({ ...PAPER, url: "https://example.com/next" })).toMatchObject({ ok: true, value: { item: { id: "xp2" } } });
    expect((await items()).map((i) => [i.id, i.status])).toEqual([
      ["xp1", "hidden"],
      ["xp2", "draft"],
    ]);
  });

  it("refuses bad fields with the field named, writing nothing", async () => {
    for (const [input, field] of [
      [{ ...PAPER, week: "2026-12-08" }, "week"],
      [{ ...RESOURCE, taskId: "l99-9" }, "taskId"],
      [{ ...PAPER, title: "" }, "title"],
      [{ ...PAPER, url: "javascript:alert(1)" }, "url"],
      [{ ...RESOURCE, resourceType: undefined }, "resourceType"],
    ] as [ContentDraftInput, string][]) {
      expect(await contentDb.createItem(input)).toMatchObject({ ok: false, error: { code: "invalid", field } });
    }
    expect(await items()).toEqual([]);
    expect(await audit()).toEqual([]);
  });
});

describe("duplicate links: a warning, not a refusal", () => {
  beforeEach(() => as("editor"));

  it("reports code content and live items with their places, and still saves", async () => {
    const codePaper = trackerContent.papers[0];
    const result = await contentDb.createItem({ ...PAPER, url: `${codePaper.url}?utm_medium=x` });
    expect(result).toMatchObject({ ok: true, value: { item: { id: "xp1" }, duplicates: [{ source: "code", id: "pp1", title: codePaper.title, location: { week: codePaper.week } }] } });
    const second = await contentDb.createItem({ ...BOOK, url: codePaper.url });
    expect(second.ok && second.value.duplicates.map((d) => [d.id, d.location.label])).toEqual([
      ["pp1", expect.stringMatching(/^Week of /)],
      ["xp1", "Draft"],
    ]);
    // checkLink before saving; editing an item doesn't warn about itself; hidden items don't count.
    expect(await contentDb.checkLink(codePaper.url, "xb1")).toMatchObject({ ok: true, value: { duplicates: [{ id: "pp1" }, { id: "xp1" }] } });
    await contentDb.hideItem("xp1");
    expect(await contentDb.checkLink(codePaper.url)).toMatchObject({ ok: true, value: { duplicates: [{ id: "pp1" }, { id: "xb1" }] } });
    expect(await contentDb.checkLink("http://example.com")).toMatchObject({ ok: false, error: { code: "invalid", field: "url" } });
    expect(await contentDb.checkLink("https://example.com/new?gclid=1")).toEqual({ ok: true, value: { url: "https://example.com/new", removedParams: ["gclid"], duplicates: [] } });
  });
});

describe("editing", () => {
  beforeEach(() => as("editor"));

  it("saves the fields that changed and audits their names; saving nothing changed writes nothing", async () => {
    await contentDb.createItem(PAPER);
    const result = await contentDb.updateItem("xp1", { ...PAPER, title: "A better made-up title", week: "2026-12-14", core: false });
    expect(result).toMatchObject({ ok: true, value: { item: { id: "xp1", title: "A better made-up title", week: "2026-12-14", core: false } } });
    expect((await audit()).at(-1)).toEqual({ actor: "editor", action: "content_updated", target: null, details: { itemId: "xp1", kind: "paper", title: "A better made-up title", fields: ["week", "title", "core"] } });
    const before = await snapshot();
    expect(await contentDb.updateItem("xp1", { ...PAPER, title: "A better made-up title", week: "2026-12-14", core: false })).toMatchObject({ ok: true });
    expect((await snapshot()).audit).toBe(before.audit);
  });

  it("can't change the kind or the task, the id carries them", async () => {
    await contentDb.createItem(RESOURCE);
    expect(await contentDb.updateItem("xr1-1-1", { ...PAPER })).toMatchObject({ ok: false, error: { code: "invalid", field: "kind" } });
    expect(await contentDb.updateItem("xr1-1-1", { ...RESOURCE, taskId: "l1-2" })).toMatchObject({ ok: false, error: { code: "invalid", field: "taskId" } });
    expect(await contentDb.updateItem("xp9", PAPER)).toMatchObject({ ok: false, error: { code: "not-found" } });
  });

  /**
   * Runs `between` once, right after updateItem has read the item and before it writes (its second
   * database call), as another admin's request landing in between would.
   */
  function interleave(between: string) {
    const real = db.execute.bind(db);
    let calls = 0;
    vi.spyOn(db, "execute").mockImplementation((async (query: Parameters<typeof db.execute>[0]) => {
      calls += 1;
      if (calls === 2) await real(sql.raw(between));
      return real(query);
    }) as typeof db.execute);
  }

  it("refuses an edit when the item was published between reading and writing, writing nothing", async () => {
    await contentDb.createItem({ ...PAPER, why: "" });
    interleave(`update "content_item" set "status" = 'published', "published_at" = now(), "why" = 'Filled in by someone else.', "updated_at" = now() where "id" = 'xp1'`);
    // Valid as a draft edit (an empty why is fine for drafts), but the item is published now.
    const result = await contentDb.updateItem("xp1", { ...PAPER, why: "", title: "Draft-only made-up edit" });
    vi.restoreAllMocks();
    expect(result).toEqual({ ok: false, error: { code: "not-found", message: "That item changed meanwhile. Reload the page." } });
    expect((await items())[0]).toMatchObject({ status: "published", title: "A made-up paper", why: "Filled in by someone else." });
    expect((await audit()).map((r) => r.action)).toEqual(["content_added"]);
  });

  it("refuses an edit when another admin saved the item in between, keeping their change", async () => {
    await contentDb.createItem(PAPER);
    interleave(`update "content_item" set "title" = 'The other admin''s made-up title', "updated_at" = "updated_at" + interval '1 second' where "id" = 'xp1'`);
    const result = await contentDb.updateItem("xp1", { ...PAPER, by: "My made-up author" });
    vi.restoreAllMocks();
    expect(result).toMatchObject({ ok: false, error: { code: "not-found", message: "That item changed meanwhile. Reload the page." } });
    expect((await items())[0]).toMatchObject({ title: "The other admin's made-up title", by: "Example Author, 2026" });
    expect((await audit()).map((r) => r.action)).toEqual(["content_added"]);
    // Reloaded, the same edit goes through, and the audit lists only what this edit changed.
    expect(await contentDb.updateItem("xp1", { ...PAPER, title: "The other admin's made-up title", by: "My made-up author" })).toMatchObject({ ok: true });
    expect((await audit()).at(-1)?.details).toMatchObject({ fields: ["by"] });
  });

  it("leaves hidden items read-only, and keeps a published item publishable", async () => {
    await contentDb.createItem(PAPER);
    await contentDb.publishItem("xp1");
    expect(await contentDb.updateItem("xp1", { ...PAPER, why: "" })).toMatchObject({ ok: false, error: { code: "invalid", field: "why" } });
    await contentDb.hideItem("xp1");
    const before = await snapshot();
    expect(await contentDb.updateItem("xp1", { ...PAPER, title: "Sneaky made-up edit" })).toMatchObject({ ok: false, error: { code: "not-found", message: "Hidden items can't be edited. Unhide it first." } });
    expect(await snapshot()).toEqual(before);
  });

  describe("the stale-tab guard (loadedUpdatedAt)", () => {
    const CONFLICT = {
      ok: false,
      error: { code: "conflict", message: "Someone changed this item after you opened it, so your edits weren't saved. Copy anything you need, then load their version." },
    };
    /** What the edit form loaded: the item's updatedAt. */
    const loadedAt = async (id: string) => (await contentDb.getItemForAdmin(id))!.updatedAt;
    /** Moves the stored updatedAt a minute back, so the next change can't land in the same millisecond. */
    const age = (id: string) => db.execute(sql`update "content_item" set "updated_at" = "updated_at" - interval '1 minute' where "id" = ${id}`);

    it("saves with a matching timestamp, and the returned updatedAt guards the next save", async () => {
      await contentDb.createItem(PAPER);
      await age("xp1");
      const first = await contentDb.updateItem("xp1", { ...PAPER, title: "First made-up edit" }, await loadedAt("xp1"));
      expect(first).toMatchObject({ ok: true, value: { item: { title: "First made-up edit" } } });
      await age("xp1");
      const second = await contentDb.updateItem("xp1", { ...PAPER, title: "Second made-up edit" }, await loadedAt("xp1"));
      expect(second).toMatchObject({ ok: true, value: { item: { title: "Second made-up edit" } } });
      // A matching timestamp with nothing changed is still fine, and writes nothing.
      const before = await snapshot();
      expect(await contentDb.updateItem("xp1", { ...PAPER, title: "Second made-up edit" }, await loadedAt("xp1"))).toMatchObject({ ok: true });
      expect(await snapshot()).toEqual(before);
      // The same instant written with another zone, or with microseconds, matches too.
      const at = new Date(await loadedAt("xp1"));
      const plus0530 = new Date(at.getTime() + 330 * 60_000).toISOString().replace("Z", "+05:30");
      expect(await contentDb.updateItem("xp1", { ...PAPER, title: "Second made-up edit" }, plus0530)).toMatchObject({ ok: true });
      expect(await contentDb.updateItem("xp1", { ...PAPER, title: "Second made-up edit" }, at.toISOString().replace("Z", "999Z"))).toMatchObject({ ok: true });
    });

    it("answers conflict for a stale timestamp, a millisecond off is enough, and leaves the row unchanged", async () => {
      await contentDb.createItem(PAPER);
      const loaded = await loadedAt("xp1");
      // Another admin saves in another tab (a minute later).
      await db.execute(sql`update "content_item" set "title" = 'The other admin''s made-up title', "updated_at" = "updated_at" + interval '1 minute' where "id" = 'xp1'`);
      const before = await snapshot();
      expect(await contentDb.updateItem("xp1", { ...PAPER, by: "My made-up author" }, loaded)).toEqual(CONFLICT);
      // A stale tab with no changes of its own still hears about it.
      expect(await contentDb.updateItem("xp1", { ...PAPER, title: "The other admin's made-up title" }, loaded)).toEqual(CONFLICT);
      // Conflict comes before validation: an invalid edit from a stale tab gets the conflict.
      expect(await contentDb.updateItem("xp1", { ...PAPER, url: "http://example.com" }, loaded)).toEqual(CONFLICT);
      const offByOne = new Date(Date.parse(await loadedAt("xp1")) - 1).toISOString();
      expect(await contentDb.updateItem("xp1", { ...PAPER, by: "My made-up author" }, offByOne)).toEqual(CONFLICT);
      expect(await snapshot()).toEqual(before);
      expect((await items())[0]).toMatchObject({ title: "The other admin's made-up title", by: "Example Author, 2026" });
      // Through the Server Action too.
      expect(await actions.updateContentItem("xp1", { ...PAPER, by: "My made-up author" }, loaded)).toEqual(CONFLICT);
      expect(await snapshot()).toEqual(before);
    });

    it("keeps the old behaviour when omitted or undefined: the later save wins", async () => {
      await contentDb.createItem(PAPER);
      await db.execute(sql`update "content_item" set "title" = 'The other admin''s made-up title', "updated_at" = "updated_at" + interval '1 minute' where "id" = 'xp1'`);
      expect(await contentDb.updateItem("xp1", { ...PAPER, title: "Later made-up title" })).toMatchObject({ ok: true, value: { item: { title: "Later made-up title" } } });
      expect(await contentDb.updateItem("xp1", { ...PAPER, title: "Even later made-up title" }, undefined)).toMatchObject({ ok: true, value: { item: { title: "Even later made-up title" } } });
      expect(await actions.updateContentItem("xp1", { ...PAPER, title: "Action made-up title" })).toMatchObject({ ok: true, value: { item: { title: "Action made-up title" } } });
    });

    it("answers invalid for a timestamp that isn't a real ISO date and time, writing nothing", async () => {
      await contentDb.createItem(PAPER);
      const before = await snapshot();
      const bad: unknown[] = [
        null,
        "",
        "yesterday",
        "2026-12-05",
        "2026-12-05T10:00:00",
        "2026-02-30T10:00:00.000Z",
        "2026-13-01T10:00:00.000Z",
        "2026-12-05T24:00:00.000Z",
        "2026-12-05T10:00:00.000+25:00",
        ` ${await loadedAt("xp1")}`,
        `${await loadedAt("xp1")}${"0".repeat(40)}`,
        Date.parse(await loadedAt("xp1")),
        new Date(await loadedAt("xp1")),
        { updatedAt: await loadedAt("xp1") },
      ];
      for (const value of bad) {
        expect(await contentDb.updateItem("xp1", { ...PAPER, title: "Made-up edit" }, value)).toMatchObject({ ok: false, error: { code: "invalid" } });
      }
      expect(await snapshot()).toEqual(before);
    });

    it("still answers not-found first for a hidden item or a missing one, whatever the timestamp", async () => {
      await contentDb.createItem(PAPER);
      const loaded = await loadedAt("xp1");
      await contentDb.hideItem("xp1");
      const before = await snapshot();
      for (const value of [loaded, await loadedAt("xp1"), "not a date"]) {
        expect(await contentDb.updateItem("xp1", { ...PAPER, title: "Sneaky made-up edit" }, value)).toEqual({ ok: false, error: { code: "not-found", message: "Hidden items can't be edited. Unhide it first." } });
      }
      expect(await contentDb.updateItem("xp9", PAPER, loaded)).toMatchObject({ ok: false, error: { code: "not-found" } });
      expect(await contentDb.updateItem("not an id", PAPER, loaded)).toMatchObject({ ok: false, error: { code: "invalid" } });
      expect(await snapshot()).toEqual(before);
    });

    it("answers conflict when another tab published the item after this one loaded it", async () => {
      await contentDb.createItem(PAPER);
      await age("xp1");
      const loaded = await loadedAt("xp1");
      expect(await contentDb.publishItem("xp1")).toMatchObject({ ok: true });
      const before = await snapshot();
      expect(await contentDb.updateItem("xp1", { ...PAPER, title: "Stale made-up edit" }, loaded)).toEqual(CONFLICT);
      expect(await snapshot()).toEqual(before);
      expect((await items())[0]).toMatchObject({ status: "published", title: "A made-up paper" });
    });

    it("answers conflict when a save or a publish lands between reading and writing, writing nothing", async () => {
      await contentDb.createItem({ ...PAPER, why: "" });
      await age("xp1");
      interleave(`update "content_item" set "status" = 'published', "published_at" = now(), "why" = 'Filled in by someone else.', "updated_at" = now() where "id" = 'xp1'`);
      const raced = await contentDb.updateItem("xp1", { ...PAPER, why: "", title: "Draft-only made-up edit" }, await loadedAt("xp1"));
      vi.restoreAllMocks();
      expect(raced).toEqual(CONFLICT);
      expect((await items())[0]).toMatchObject({ status: "published", title: "A made-up paper", why: "Filled in by someone else." });

      const loaded = await loadedAt("xp1");
      interleave(`update "content_item" set "title" = 'The other admin''s made-up title', "updated_at" = "updated_at" + interval '1 second' where "id" = 'xp1'`);
      const saved = await contentDb.updateItem("xp1", { ...PAPER, why: "Filled in by someone else.", by: "My made-up author" }, loaded);
      vi.restoreAllMocks();
      expect(saved).toEqual(CONFLICT);
      expect((await items())[0]).toMatchObject({ title: "The other admin's made-up title", by: "Example Author, 2026" });
      expect((await audit()).map((r) => r.action)).toEqual(["content_added"]);
    });

    it("answers the hidden not-found, not conflict, when a hide lands between reading and writing", async () => {
      await contentDb.createItem(PAPER);
      await age("xp1");
      const loaded = await loadedAt("xp1");
      interleave(`update "content_item" set "status" = 'hidden', "updated_at" = now() where "id" = 'xp1'`);
      const raced = await contentDb.updateItem("xp1", { ...PAPER, title: "Made-up edit after a hide" }, loaded);
      vi.restoreAllMocks();
      expect(raced).toEqual({ ok: false, error: { code: "not-found", message: "Hidden items can't be edited. Unhide it first." } });
      expect((await items())[0]).toMatchObject({ status: "hidden", title: "A made-up paper" });
      expect((await audit()).map((r) => r.action)).toEqual(["content_added"]);
    });
  });
});

describe("publishing, hiding and unhiding", () => {
  beforeEach(() => as("editor"));

  it("publishing creates exactly one notification; hiding, unhiding and publishing again never a second", async () => {
    await contentDb.createItem(PAPER);
    const first = await contentDb.publishItem("xp1");
    expect(first).toMatchObject({ ok: true, value: { notified: true, item: { status: "published" } } });
    const publishedAt = first.ok ? first.value.item.publishedAt : null;
    expect(publishedAt).toEqual(expect.any(String));
    expect((await notes()).map((n) => [n.contentItemId, n.title])).toEqual([["xp1", "New reading: A made-up paper"]]);
    expect(await contentDb.publishItem("xp1")).toMatchObject({ ok: false, error: { code: "not-found", message: "It's already published. Reload the page." } });

    expect(await contentDb.hideItem("xp1")).toMatchObject({ ok: true, value: { item: { status: "hidden" } } });
    expect(await contentDb.publishItem("xp1")).toMatchObject({ ok: false, error: { code: "not-found", message: "It's hidden. Unhide it first, then publish it." } });
    expect(await contentDb.unhideItem("xp1")).toMatchObject({ ok: true, value: { item: { status: "draft", publishedAt } } });
    const again = await contentDb.publishItem("xp1");
    expect(again).toMatchObject({ ok: true, value: { notified: false, item: { status: "published", publishedAt } } });
    expect(await notes()).toHaveLength(1);

    expect((await audit()).map((r) => [r.action, r.details])).toEqual([
      ["content_added", { itemId: "xp1", kind: "paper", title: "A made-up paper" }],
      ["content_published", { itemId: "xp1", kind: "paper", title: "A made-up paper", from: "draft", notified: true }],
      ["content_hidden", { itemId: "xp1", kind: "paper", title: "A made-up paper", from: "published" }],
      ["content_unhidden", { itemId: "xp1", kind: "paper", title: "A made-up paper", status: "draft" }],
      ["content_published", { itemId: "xp1", kind: "paper", title: "A made-up paper", from: "draft", notified: false }],
    ]);
  });

  it("words a resource's notice with its task", async () => {
    await contentDb.createItem(RESOURCE);
    await contentDb.publishItem("xr1-1-1");
    expect((await notes())[0].title).toBe(`New resource for ${taskTitle(trackerContent, "l1-1")}: A made-up video`);
  });

  it("the database refuses a second notification for the same item", async () => {
    await contentDb.createItem(PAPER);
    await contentDb.publishItem("xp1");
    await expect(db.insert(notification).values({ contentItemId: "xp1", title: "New reading: again" })).rejects.toThrow();
  });

  it("needs by and why (and length for resources) to publish, answered on that field", async () => {
    await contentDb.createItem({ kind: "book", title: "A made-up book", url: "https://example.com/b" });
    expect(await contentDb.publishItem("xb1")).toMatchObject({ ok: false, error: { code: "invalid", field: "by" } });
    await contentDb.createItem({ ...RESOURCE, length: "" });
    expect(await contentDb.publishItem("xr1-1-1")).toMatchObject({ ok: false, error: { code: "invalid", field: "length" } });
    expect(await notes()).toEqual([]);
    expect((await items()).every((i) => i.status === "draft")).toBe(true);
    await contentDb.updateItem("xb1", { kind: "book", title: "A made-up book", url: "https://example.com/b", by: "Example Press", why: "Worth it." });
    expect(await contentDb.publishItem("xb1")).toMatchObject({ ok: true });
  });

  it("hides drafts too, keeps everything, and says when the item is already in that state", async () => {
    await contentDb.createItem(PAPER);
    expect(await contentDb.hideItem("xp1")).toMatchObject({ ok: true });
    expect(await contentDb.hideItem("xp1")).toMatchObject({ ok: false, error: { code: "not-found", message: "It's already hidden. Reload the page." } });
    expect(await contentDb.unhideItem("xp1")).toMatchObject({ ok: true, value: { item: { status: "draft", publishedAt: null } } });
    expect(await contentDb.unhideItem("xp1")).toMatchObject({ ok: false, error: { code: "not-found" } });
    expect(await contentDb.hideItem("xp42")).toMatchObject({ ok: false, error: { code: "not-found", message: "That item isn't there any more. Reload the page." } });
    expect(await items()).toHaveLength(1);
  });
});

describe("the admin list and pickers", () => {
  beforeEach(() => as("editor"));

  it("lists every status, newest first, with filters, search, counts and who added it (never an email)", async () => {
    await contentDb.createItem(PAPER);
    await contentDb.createItem(BOOK);
    await contentDb.createItem(RESOURCE);
    await contentDb.publishItem("xb1");
    await contentDb.hideItem("xr1-1-1");
    const all = await contentDb.listItemsForAdmin();
    expect(all.rows.map((r) => r.id)).toEqual(["xr1-1-1", "xb1", "xp1"]);
    expect(all).toMatchObject({ total: 3, nextOffset: null, counts: { draft: 1, published: 1, hidden: 1 } });
    expect(all.rows[0].addedBy).toMatchObject({ id: "editor", githubLogin: "editor" });
    expect(JSON.stringify(all)).not.toContain("@example.com");
    expect((await contentDb.listItemsForAdmin({ status: "published" })).rows.map((r) => r.id)).toEqual(["xb1"]);
    expect((await contentDb.listItemsForAdmin({ kind: "paper" })).rows.map((r) => r.id)).toEqual(["xp1"]);
    expect((await contentDb.listItemsForAdmin({ q: "VIDEO" })).rows.map((r) => r.id)).toEqual(["xr1-1-1"]);
    expect((await contentDb.listItemsForAdmin({ q: "%" })).rows).toEqual([]);
    expect((await contentDb.listItemsForAdmin({ status: "bogus" as never, offset: -5 })).total).toBe(3);
    expect(await contentDb.getItemForAdmin("xb1")).toMatchObject({ id: "xb1", status: "published" });
    expect(await contentDb.getItemForAdmin("nope")).toBeNull();
  });

  it("counts papers per week and resources per task for the pickers", async () => {
    await contentDb.createItem(RESOURCE);
    await contentDb.publishItem("xr1-1-1");
    await contentDb.createItem({ ...RESOURCE, url: "https://example.com/r2" });
    const data = await contentDb.getPickerData();
    const code = trackerContent.resources["l1-1"]?.items.length ?? 0;
    expect(data.tasks.find((t) => t.id === "l1-1")).toMatchObject({ resources: code + 1, nextIndex: code + 2, drafts: 1 });
  });
});
