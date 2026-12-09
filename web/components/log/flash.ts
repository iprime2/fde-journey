"use client";

// The Delete result handed from a topic's page to /log (design spec 13.9): "Deleted Chunking
// strategies." or "That topic was already deleted.". It moves through this tab's memory and /log
// shows it with the page's notices, never through the address: topic names must not reach the
// host's request logs (as for Jobs, components/jobs/flash.ts).
let flash: string | null = null;

export function handOverLogBanner(text: string) {
  flash = text;
}

/** The banner handed over, once; null when there is none. */
export function takeLogBanner(): string | null {
  const taken = flash;
  flash = null;
  return taken;
}
