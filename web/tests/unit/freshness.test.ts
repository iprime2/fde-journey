// M13: when an open page reloads its data (lib/freshness.ts).
import { describe, expect, it } from "vitest";
import {
  IDLE_AFTER_MS,
  REFRESH_INTERVAL_MS,
  REFRESH_MIN_GAP_MS,
  type RefreshInput,
  TYPING_PAUSE_MS,
  isEditing,
  isTextEntry,
  shouldRefresh,
} from "@/lib/freshness";

const T0 = Date.parse("2026-12-11T09:00:00.000Z");

/** A page loaded at T0, visible, online, untouched since; asked a minute later by the timer. */
const base = (over: Partial<RefreshInput> = {}): RefreshInput => ({
  trigger: "minute",
  now: T0 + REFRESH_INTERVAL_MS,
  lastRefreshAt: T0,
  lastActivityAt: T0,
  visible: true,
  online: true,
  editing: false,
  signedOut: false,
  inFlight: false,
  ...over,
});

describe("the agreed timings", () => {
  it("are 30 seconds, a minute, 15 minutes and a 45-second typing pause", () => {
    expect(REFRESH_MIN_GAP_MS).toBe(30_000);
    expect(REFRESH_INTERVAL_MS).toBe(60_000);
    expect(IDLE_AFTER_MS).toBe(900_000);
    expect(TYPING_PAUSE_MS).toBe(45_000);
  });
});

describe("shouldRefresh", () => {
  it("refreshes on the minute check and on a return when nothing stands in the way", () => {
    expect(shouldRefresh(base())).toBe("refresh");
    expect(shouldRefresh(base({ trigger: "return" }))).toBe("refresh");
  });

  it("refreshes at most once every 30 seconds, whatever asks", () => {
    for (const trigger of ["return", "minute"] as const) {
      expect(shouldRefresh(base({ trigger, now: T0 + REFRESH_MIN_GAP_MS - 1 }))).toBe("too-soon");
      expect(shouldRefresh(base({ trigger, now: T0 + REFRESH_MIN_GAP_MS }))).toBe("refresh");
    }
    // A page that has just loaded is fresh: a focus right after the load does nothing.
    expect(shouldRefresh(base({ trigger: "return", now: T0 + 500 }))).toBe("too-soon");
  });

  it("counts visibilitychange and focus firing together once", () => {
    const now = T0 + 5 * 60_000;
    // The first of the two starts a refresh, which records its start time...
    expect(shouldRefresh(base({ trigger: "return", now }))).toBe("refresh");
    // ...so the second, a moment later, finds it too soon (and busy, until the refresh is done).
    expect(shouldRefresh(base({ trigger: "return", now: now + 3, lastRefreshAt: now }))).toBe("too-soon");
    expect(shouldRefresh(base({ trigger: "return", now: now + 3, lastRefreshAt: now, inFlight: true }))).toBe("busy");
  });

  it("never starts a refresh while one is on its way", () => {
    expect(shouldRefresh(base({ inFlight: true, now: T0 + 10 * 60_000 }))).toBe("busy");
  });

  it("skips while the person is editing, and refreshes at the next trigger once they stop", () => {
    expect(shouldRefresh(base({ editing: true }))).toBe("editing");
    expect(shouldRefresh(base({ trigger: "return", editing: true }))).toBe("editing");
    // Nothing was remembered: a minute later, typing done, the overdue refresh happens.
    expect(shouldRefresh(base({ now: T0 + 2 * REFRESH_INTERVAL_MS, lastActivityAt: T0 + REFRESH_INTERVAL_MS }))).toBe("refresh");
  });

  it("does nothing while the tab is hidden", () => {
    expect(shouldRefresh(base({ visible: false }))).toBe("hidden");
    expect(shouldRefresh(base({ trigger: "return", visible: false }))).toBe("hidden");
  });

  it("pauses while offline, on return as well as on the minute check", () => {
    expect(shouldRefresh(base({ online: false }))).toBe("offline");
    expect(shouldRefresh(base({ trigger: "return", online: false }))).toBe("offline");
    expect(shouldRefresh(base({ online: true }))).toBe("refresh");
  });

  it("stops once signed out, so the page and its banner stay instead of leaving for sign-in", () => {
    expect(shouldRefresh(base({ signedOut: true }))).toBe("signed-out");
    expect(shouldRefresh(base({ trigger: "return", signedOut: true }))).toBe("signed-out");
  });

  it("pauses the minute check after 15 minutes without interaction; a return still refreshes", () => {
    const now = T0 + IDLE_AFTER_MS + 30 * 60_000;
    expect(shouldRefresh(base({ now, lastRefreshAt: now - REFRESH_INTERVAL_MS, lastActivityAt: now - IDLE_AFTER_MS + 1 }))).toBe("refresh");
    expect(shouldRefresh(base({ now, lastRefreshAt: now - REFRESH_INTERVAL_MS, lastActivityAt: now - IDLE_AFTER_MS }))).toBe("idle");
    expect(shouldRefresh(base({ trigger: "return", now, lastRefreshAt: now - REFRESH_INTERVAL_MS, lastActivityAt: now - IDLE_AFTER_MS }))).toBe("refresh");
    // Any interaction resumes it.
    expect(shouldRefresh(base({ now, lastRefreshAt: now - REFRESH_INTERVAL_MS, lastActivityAt: now - 1_000 }))).toBe("refresh");
  });

  it("checks the throttle before the idle pause", () => {
    const now = T0 + IDLE_AFTER_MS + 60_000;
    expect(shouldRefresh(base({ now, lastRefreshAt: now - 1_000 }))).toBe("too-soon");
  });
});

describe("isTextEntry", () => {
  it("is true for text inputs, textareas, selects and editable text", () => {
    for (const type of ["text", "search", "email", "url", "tel", "password", "number", "date", "time", ""]) {
      expect(isTextEntry({ tagName: "INPUT", type }), type).toBe(true);
    }
    expect(isTextEntry({ tagName: "TEXTAREA" })).toBe(true);
    expect(isTextEntry({ tagName: "SELECT" })).toBe(true);
    expect(isTextEntry({ tagName: "DIV", isContentEditable: true })).toBe(true);
  });

  it("is false for tick boxes, switches, buttons and the page itself", () => {
    for (const type of ["checkbox", "radio", "button", "submit", "reset", "range", "color", "file", "image", "hidden", "CHECKBOX"]) {
      expect(isTextEntry({ tagName: "INPUT", type }), type).toBe(false);
    }
    expect(isTextEntry({ tagName: "BUTTON" })).toBe(false);
    expect(isTextEntry({ tagName: "A" })).toBe(false);
    expect(isTextEntry({ tagName: "BODY" })).toBe(false);
    expect(isTextEntry(null)).toBe(false);
  });

  it("is false for a read-only or disabled field, which can't be edited", () => {
    expect(isTextEntry({ tagName: "INPUT", type: "text", readOnly: true })).toBe(false);
    expect(isTextEntry({ tagName: "TEXTAREA", disabled: true })).toBe(false);
    expect(isTextEntry({ tagName: "SELECT", disabled: true })).toBe(false);
  });
});

describe("isEditing", () => {
  const now = T0 + 10 * 60_000;
  const button = { tagName: "BUTTON" };
  const field = { tagName: "INPUT", type: "search" };
  const none = { now, focusedTypedAt: null, dialogOpen: false, unsavedText: false, held: false };

  it("is true while typing: focus in a field typed in within the last 45 seconds", () => {
    expect(isEditing({ ...none, focused: field, focusedTypedAt: now })).toBe(true);
    expect(isEditing({ ...none, focused: { tagName: "TEXTAREA" }, focusedTypedAt: now - TYPING_PAUSE_MS + 1 })).toBe(true);
    expect(isEditing({ ...none, focused: { tagName: "SELECT" }, focusedTypedAt: now - 1_000 })).toBe(true);
  });

  it("is false for focus alone: browsers put focus back on return, so a field left focused doesn't block refreshes", () => {
    // Never typed in since (the last key was elsewhere), or the typing stopped 45 seconds ago.
    expect(isEditing({ ...none, focused: field, focusedTypedAt: null })).toBe(false);
    expect(isEditing({ ...none, focused: field, focusedTypedAt: now - TYPING_PAUSE_MS })).toBe(false);
    // Keys pressed on a button aren't typing.
    expect(isEditing({ ...none, focused: button, focusedTypedAt: now })).toBe(false);
  });

  it("is true with a dialog open, with unsaved text, or while the page holds refreshes, wherever focus is", () => {
    for (const focused of [button, field, null]) {
      expect(isEditing({ ...none, focused, dialogOpen: true })).toBe(true);
      expect(isEditing({ ...none, focused, unsavedText: true })).toBe(true);
      expect(isEditing({ ...none, focused, held: true })).toBe(true);
    }
  });

  it("is false otherwise", () => {
    expect(isEditing({ ...none, focused: button })).toBe(false);
    expect(isEditing({ ...none, focused: null })).toBe(false);
  });

  it("feeds shouldRefresh: an open dialog or a typing pause decides between skipping and refreshing", () => {
    const decide = (editing: boolean) => shouldRefresh(base({ trigger: "return", now, lastActivityAt: now, editing }));
    expect(decide(isEditing({ ...none, focused: button, dialogOpen: true }))).toBe("editing");
    expect(decide(isEditing({ ...none, focused: field, focusedTypedAt: now - 10_000 }))).toBe("editing");
    expect(decide(isEditing({ ...none, focused: field, focusedTypedAt: now - 50_000 }))).toBe("refresh");
  });
});

describe("sameFields", () => {
  it("compares a form's values field by field", async () => {
    const { sameFields } = await import("@/components/refreshHold");
    expect(sameFields({ company: "", role: "", status: "interested" }, { company: "", role: "", status: "interested" })).toBe(true);
    expect(sameFields({ company: "Example Co", role: "", status: "interested" }, { company: "", role: "", status: "interested" })).toBe(false);
  });
});
