// Tells Back and Forward apart from following a link, for effects that act on the address
// (components/ScrollToHash.tsx). Kept outside React because a hidden page's effects are removed.

/** The address the last Back or Forward went to, until that page is left; null after that. */
let poppedTo: URL | null = null;

/** Start recording. Called once, before Next adds its own popstate listener (instrumentation-client.ts). */
export function recordTraversals(): void {
  window.addEventListener("popstate", () => {
    poppedTo = new URL(window.location.href);
  });
}

/** Whether Back or Forward led to this address, and its page hasn't been left since. */
export function reachedByTraversal(href: string): boolean {
  return poppedTo?.href === href;
}

/**
 * The page at `path` is being left: the same address reached by a link next is a new visit. On the way
 * out by Back or Forward the record is already the next page's, and stays.
 */
export function forgetTraversal(path: string): void {
  if (poppedTo?.pathname === path) poppedTo = null;
}
