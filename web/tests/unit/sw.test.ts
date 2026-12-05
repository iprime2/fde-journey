// The push service worker (public/sw.js, M6b, design spec 11.13 "The notification"), run in Node
// with a made-up `self`: what a push shows, where a tap goes, and that nothing off this app's origin
// is ever opened. The file is read as it ships, with no build step.
import { readFileSync } from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { describe, expect, it, vi } from "vitest";

const SOURCE = readFileSync(path.join(process.cwd(), "public/sw.js"), "utf8");
const ORIGIN = "https://app.example";

interface FakeWindow {
  url: string;
  focus: ReturnType<typeof vi.fn>;
  navigate: ReturnType<typeof vi.fn>;
}

interface Worker {
  handlers: Record<string, (event: unknown) => void>;
  showNotification: ReturnType<typeof vi.fn>;
  openWindow: ReturnType<typeof vi.fn>;
  matchAll: ReturnType<typeof vi.fn>;
  safePath(value: unknown, origin: string): string;
  notificationFrom(text: unknown, origin: string): { title: string; options: Record<string, unknown> };
}

function loadWorker(windows: FakeWindow[] = []): Worker {
  const handlers: Record<string, (event: unknown) => void> = {};
  const showNotification = vi.fn(async () => undefined);
  const openWindow = vi.fn(async (url: string) => ({ url }));
  const matchAll = vi.fn(async () => windows);
  const self: Record<string, unknown> = {
    location: { origin: ORIGIN },
    registration: { showNotification },
    clients: { matchAll, openWindow, claim: vi.fn(async () => undefined) },
    skipWaiting: vi.fn(),
    addEventListener: (type: string, handler: (event: unknown) => void) => {
      handlers[type] = handler;
    },
    URL,
    JSON,
    Promise,
    Array,
  };
  self.self = self;
  const context = vm.createContext(self);
  vm.runInContext(SOURCE, context, { filename: "sw.js" });
  return {
    handlers,
    showNotification,
    openWindow,
    matchAll,
    safePath: context.safePath as Worker["safePath"],
    notificationFrom: context.notificationFrom as Worker["notificationFrom"],
  };
}

/** Dispatches an event and waits for what it handed to waitUntil. */
async function dispatch(worker: Worker, type: string, event: Record<string, unknown>) {
  let work: Promise<unknown> = Promise.resolve();
  worker.handlers[type]({ ...event, waitUntil: (p: Promise<unknown>) => (work = p) });
  return work;
}

const pushEvent = (text: string | null) => ({ data: text === null ? null : { text: () => text } });
const clickEvent = (data: unknown) => {
  const close = vi.fn();
  return { event: { notification: { data, close } }, close };
};

describe("sw.js: safePath (where a tap may go)", () => {
  const { safePath } = loadWorker();
  it("keeps a path on this origin, with its query and hash", () => {
    expect(safePath("/reading#item-xp3", ORIGIN)).toBe("/reading#item-xp3");
    expect(safePath("/roadmap?open=1#item-xr1-2-1", ORIGIN)).toBe("/roadmap?open=1#item-xr1-2-1");
    expect(safePath("/settings", ORIGIN)).toBe("/settings");
  });

  it("sends anything else to /notifications", () => {
    for (const bad of [
      "https://evil.example/",
      "http://app.example/reading",
      "//evil.example/x",
      "/\\evil.example/x",
      "/\t/evil.example",
      "\n//evil.example",
      "javascript:alert(1)",
      "data:text/html,hi",
      "reading",
      "",
      "/" + "a".repeat(2048),
      null,
      undefined,
      42,
      { url: "/reading" },
    ]) {
      expect(safePath(bad, ORIGIN), JSON.stringify(bad)).toBe("/notifications");
    }
  });

  // M6b review S1: paths that pass the first check but normalise to "//host", which a later
  // new URL(path, origin) would read as another site.
  it.each(["/.//evil.com", "/..//evil.com", "/a/..//evil.com", "/%2e//evil.com", "/%2E//evil.com", "/./\\evil.com", "/a/b/../..//evil.com", "/.%2f/evil.com", "/./\t/evil.com"])(
    "never lets %j become another host",
    (bad) => {
      const path = safePath(bad, ORIGIN);
      expect(new URL(path, ORIGIN).origin).toBe(ORIGIN);
      expect(path.startsWith("//")).toBe(false);
    },
  );

  it("sends the ones that normalise to //host to /notifications", () => {
    for (const bad of ["/.//evil.com", "/..//evil.com", "/a/..//evil.com", "/%2e//evil.com", "/./\\evil.com"]) {
      expect(safePath(bad, ORIGIN), JSON.stringify(bad)).toBe("/notifications");
    }
  });
});

describe("sw.js: push", () => {
  it("shows the payload's body with the app's name, the icon, the tag and renotify off", async () => {
    const worker = loadWorker();
    await dispatch(worker, "push", pushEvent(JSON.stringify({ title: "FDE Journey", body: "New reading: Attention Is All You Need", url: "/reading#item-xp3", tag: "item-xp3" })));
    expect(worker.showNotification).toHaveBeenCalledTimes(1);
    const [title, options] = worker.showNotification.mock.calls[0] as unknown as [string, Record<string, unknown>];
    expect(title).toBe("FDE Journey");
    expect(options).toEqual({
      body: "New reading: Attention Is All You Need",
      icon: "/apple-icon.png",
      renotify: false,
      tag: "item-xp3",
      data: { url: "/reading#item-xp3" },
    });
    expect(options).not.toHaveProperty("badge");
  });

  it("still shows a notice for a missing or broken payload", async () => {
    for (const text of [null, "not json", "[1,2]", "null", JSON.stringify({ body: "   " })]) {
      const worker = loadWorker();
      await dispatch(worker, "push", pushEvent(text));
      const [title, options] = worker.showNotification.mock.calls[0] as unknown as [string, Record<string, unknown>];
      expect(title).toBe("FDE Journey");
      expect(options.body).toBe("Something new was added.");
      expect(options.data).toEqual({ url: "/notifications" });
      expect(options).not.toHaveProperty("tag");
    }
  });

  it("never takes a title, an off-origin url or an odd tag from the payload", () => {
    const { notificationFrom } = loadWorker();
    const notice = notificationFrom(JSON.stringify({ title: "Something else", body: "Hi", url: "https://evil.example/", tag: "<b>" }), ORIGIN);
    expect(notice.title).toBe("FDE Journey");
    expect(notice.options.data).toEqual({ url: "/notifications" });
    expect(notice.options).not.toHaveProperty("tag");
    expect((notificationFrom(JSON.stringify({ body: "x".repeat(900) }), ORIGIN).options.body as string).length).toBe(500);
  });

  it("never evaluates anything", () => {
    expect(SOURCE).not.toMatch(/\beval\s*\(|new Function|importScripts|setTimeout\s*\(\s*["'`]/);
    expect(SOURCE).not.toMatch(/addEventListener\(\s*["']fetch["']/);
  });
});

describe("sw.js: notificationclick", () => {
  it("closes the notice, focuses an open window and takes it to the url", async () => {
    const win: FakeWindow = { url: `${ORIGIN}/roadmap`, focus: vi.fn(), navigate: vi.fn() };
    win.focus.mockResolvedValue(win);
    win.navigate.mockResolvedValue(win);
    const worker = loadWorker([win]);
    const { event, close } = clickEvent({ url: "/reading#item-xp3" });
    await dispatch(worker, "notificationclick", event);
    expect(close).toHaveBeenCalled();
    expect(worker.matchAll).toHaveBeenCalledWith({ type: "window", includeUncontrolled: true });
    expect(win.focus).toHaveBeenCalled();
    expect(win.navigate).toHaveBeenCalledWith(`${ORIGIN}/reading#item-xp3`);
    expect(worker.openWindow).not.toHaveBeenCalled();
  });

  it("opens a new window when none is open", async () => {
    const worker = loadWorker([]);
    await dispatch(worker, "notificationclick", clickEvent({ url: "/settings" }).event);
    expect(worker.openWindow).toHaveBeenCalledWith(`${ORIGIN}/settings`);
  });

  it("opens a new window when the open one can't be navigated (not controlled yet)", async () => {
    const win: FakeWindow = { url: `${ORIGIN}/`, focus: vi.fn(), navigate: vi.fn() };
    win.focus.mockResolvedValue(win);
    win.navigate.mockRejectedValue(new TypeError("not controlled"));
    const worker = loadWorker([win]);
    await dispatch(worker, "notificationclick", clickEvent({ url: "/reading" }).event);
    expect(worker.openWindow).toHaveBeenCalledWith(`${ORIGIN}/reading`);
  });

  it("ignores windows of other origins", async () => {
    const other: FakeWindow = { url: "https://elsewhere.example/", focus: vi.fn(), navigate: vi.fn() };
    const worker = loadWorker([other]);
    await dispatch(worker, "notificationclick", clickEvent({ url: "/reading" }).event);
    expect(other.focus).not.toHaveBeenCalled();
    expect(worker.openWindow).toHaveBeenCalledWith(`${ORIGIN}/reading`);
  });

  it("only ever opens this origin, whatever the notice's data says", async () => {
    for (const data of [{ url: "https://evil.example/" }, { url: "//evil.example" }, { url: "/\\evil.example" }, null, "x", { url: 5 }]) {
      const worker = loadWorker([]);
      await dispatch(worker, "notificationclick", clickEvent(data).event);
      expect(worker.openWindow).toHaveBeenCalledWith(`${ORIGIN}/notifications`);
    }
  });
});
