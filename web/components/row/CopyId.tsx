"use client";

// An item's id at the start of its row's meta line, as a small text button that copies it (M17,
// design spec 19). The owner quotes ids ("l2-6", "r1-1-3") in chat with Claude.
//
// Outside the tick box's label and outside any disclosure button, so activating it never ticks
// the row or opens a list. It changes no data, so it works the same in read-only mode.
//
// "Copied" or "Couldn't copy" shows in the button for 2 seconds; the accessible name stays
// "Copy item id {id}". The announcement goes to one polite live region for the whole app
// (CopyIdAnnouncer, in the signed-in layout), not one per row: a page holds hundreds of rows.
import { createContext, use, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";

/** How long "Copied" or "Couldn't copy" shows, and the announcement stays, in ms (19.3). */
export const COPY_ID_MS = 2000;

/** The copy text (design spec 19.5). */
export const COPY_ID_TEXT = {
  name: (id: string) => `Copy item id ${id}`,
  copied: "Copied",
  failed: "Couldn't copy",
  announceCopied: (id: string) => `Copied ${id}`,
  announceFailed: (id: string) => `Couldn't copy ${id}`,
} as const;

type Announce = (text: string) => void;

const AnnounceContext = createContext<Announce | null>(null);

/** The app's one polite live region for copied ids. Wraps the signed-in pages. */
export function CopyIdAnnouncer({ children }: { children: React.ReactNode }) {
  // `n` changes each time, so the same words ("Copied l2-6" twice) are announced again.
  const [said, setSaid] = useState<{ text: string; n: number }>({ text: "", n: 0 });
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const announce = useCallback<Announce>((text) => {
    window.clearTimeout(timer.current);
    setSaid((s) => ({ text, n: s.n + 1 }));
    // Cleared with the button's text, so an old "Copied …" isn't left for a screen reader to find.
    timer.current = window.setTimeout(() => setSaid((s) => ({ text: "", n: s.n })), COPY_ID_MS);
  }, []);
  return (
    <AnnounceContext value={announce}>
      {children}
      <p role="status" aria-live="polite" className="sr-only" data-copy-id-status="">
        <span key={said.n}>{said.text}</span>
      </p>
    </AnnounceContext>
  );
}

export function CopyId({ id }: { id: string }) {
  const announce = use(AnnounceContext);
  // A new object on every copy, so a second copy within 2 s restarts the window.
  const [shown, setShown] = useState<{ kind: "copied" | "failed" } | null>(null);
  useEffect(() => {
    if (!shown) return;
    const timer = window.setTimeout(() => setShown(null), COPY_ID_MS);
    return () => window.clearTimeout(timer);
  }, [shown]);
  // Next keeps a page you leave hidden (React Activity): its effects are cleaned up, so the timer
  // above stops, but its state is kept. Reset it on hide, as Next's "preserving UI state" guide
  // does, so coming back within 2 s shows the id, not a stuck "Copied".
  useLayoutEffect(() => () => setShown(null), []);

  async function copy() {
    let ok = false;
    try {
      // Missing outside a secure context: that is a failure too.
      await navigator.clipboard.writeText(id);
      ok = true;
    } catch {
      ok = false;
    }
    setShown({ kind: ok ? "copied" : "failed" });
    announce?.(ok ? COPY_ID_TEXT.announceCopied(id) : COPY_ID_TEXT.announceFailed(id));
  }

  return (
    <button
      type="button"
      aria-label={COPY_ID_TEXT.name(id)}
      onClick={() => void copy()}
      data-item-id={id}
      // A 24 px tall target (WCAG 2.5.8) that keeps the line height: 3 px padding above and below,
      // taken back by a matching negative margin. No padding at the sides: ids of three characters
      // or more are already 24 px wide, and a layer at least 24 px wide (`before:`) widens the target of
      // the shortest ("k1") without moving the text after it (design spec 29.6). The target never
      // reaches into the tick box's cell. ItemRow's " · " keeps clear of the focus ring.
      className="type-num relative -my-0.75 inline-block cursor-pointer rounded-sm py-0.75 text-left text-muted underline-offset-2 hover:underline focus-visible:underline before:absolute before:inset-y-0 before:left-0 before:w-full before:min-w-6 before:content-['']"
    >
      {shown?.kind === "copied" ? COPY_ID_TEXT.copied : shown?.kind === "failed" ? COPY_ID_TEXT.failed : id}
    </button>
  );
}
