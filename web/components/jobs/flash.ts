"use client";

// The Delete result handed from an application's page to /jobs (design spec 11.15.6): "Deleted AI
// Engineer at Example Corp." or "That application was already deleted.". It moves through this
// tab's memory and /jobs shows it with the page's notices, never through the address: company and
// role would reach the host's request logs.
let flash: string | null = null;

export function handOverJobsBanner(text: string) {
  flash = text;
}

/** The banner handed over, once; null when there is none. */
export function takeJobsBanner(): string | null {
  const taken = flash;
  flash = null;
  return taken;
}
