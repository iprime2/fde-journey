"use client";

// Settings: the "Help" card (M11, design spec 14.7). "Take the welcome tour again" opens the tour on
// step 1. Replaying never changes the "seen" date: closing calls markTourSeen(), which only sets a
// date that isn't set yet (and changes nothing otherwise); a failure is ignored (14.8). Closing
// returns focus to the button; "Show me in Settings" lands on the Sections card on this page, and
// "Show me Insights" follows that page's own focus rule. Enabled offline and read-only: the tour is
// static text.
import { useId, useRef, useState } from "react";
import { markTourSeen } from "@/app/actions/tour";
import { TOUR_COPY, type TourContent } from "@/lib/tour-steps";
import { CARD_STYLES, CardHead } from "../Card";
import { cn } from "../cn";
import { type TourCloseReason, TourDialog } from "../tour/TourDialog";
import { buttonStyles } from "../ui";
import { announceHashArrival } from "./useHashArrival";

export function HelpCard({ content }: { content: TourContent }) {
  const titleId = useId();
  const button = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);

  function onClose(reason: TourCloseReason, href?: string) {
    setOpen(false);
    try {
      void markTourSeen().catch(() => undefined);
    } catch {
      // Ignored (14.8).
    }
    if (reason === "closed") {
      button.current?.focus();
      return;
    }
    // "Show me in Settings" from here only changes the hash, which fires no hashchange by itself.
    if (href?.startsWith("/settings#")) announceHashArrival(href.slice("/settings".length));
  }

  return (
    <section aria-labelledby={titleId} className={CARD_STYLES}>
      <CardHead titleId={titleId} title={TOUR_COPY.helpTitle} />
      <div className="grid justify-items-start gap-3 px-4 pb-4">
        <p className="type-small max-w-[34em] text-muted">{TOUR_COPY.helpText}</p>
        <button ref={button} type="button" onClick={() => setOpen(true)} className={cn(buttonStyles.secondary, "w-fit")}>
          {TOUR_COPY.helpButton}
        </button>
      </div>
      {open && <TourDialog content={content} onClose={onClose} />}
    </section>
  );
}
