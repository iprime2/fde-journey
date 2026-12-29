"use client";

// "Collapse all" / "Expand all" in the toolbar of the six pages with cards that open (Roadmap M22,
// design spec 22.5; the others M34, 29.5). It changes the page's cards only, never the groups inside them, and is stored like a click. Both labels share one
// grid cell, the inactive one invisible, so the button is always as wide as "Collapse all" and the
// search field never changes width when the label flips (after hydration, for example).
import { cn } from "./cn";
import { useCardOpen } from "./CardOpenProvider";
import { buttonStyles } from "./ui";

export function CardMasterButton() {
  const { master, setAll, message, noun } = useCardOpen();
  const collapse = master.action === "collapse";
  return (
    <>
      <button
        type="button"
        disabled={master.disabled}
        onClick={(e) => setAll(!collapse, e.currentTarget)}
        className={cn(buttonStyles.secondary, "flex-none")}
      >
        <span className="grid">
          <span aria-hidden={!collapse} className={cn("[grid-area:1/1]", !collapse && "invisible")}>
            Collapse all
          </span>
          <span aria-hidden={collapse} className={cn("[grid-area:1/1]", collapse && "invisible")}>
            Expand all
          </span>
        </span>
        {/* The name is the visible label plus what the cards are called (WCAG 2.5.3): "Collapse all phases". */}
        <span className="sr-only"> {noun}</span>
      </button>
      {/* Said once per click; the button's own label change is often not read. */}
      <p className="sr-only" role="status" aria-live="polite">
        {message}
      </p>
    </>
  );
}
