"use client";

// The welcome tour (M11, design spec 14.4): a stepped variant of the shared Dialog. The same native
// <dialog> opened with showModal() (page behind inert, Tab kept inside), the same box and backdrop;
// a bottom sheet below 768 px and a 512 px card with a fixed top edge from 768 px (the `tour-dialog`
// rules in app/globals.css). Mount it only while it's open:
//
//   {open && <TourDialog content={content} onClose={(how) => …} />}
//
// - Focus: each step's heading, on open and on every Back and Next. The dialog is labelled by that
//   heading and described by its paragraph; both ids stay the same across steps.
// - "Skip tour", Escape and "Done" close it ("closed"); a "Show me" link closes it too ("show-me"),
//   then its client navigation runs. The caller marks the tour seen and moves focus (14.4). A click
//   on the backdrop does nothing.
// - No animation between steps; the opening fade is motion-safe only (CSS).
import Link from "next/link";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { type TourContent, type TourIcon, TOUR_COPY, stepCounter, tourSteps } from "@/lib/tour-steps";
import { LogoMark } from "../Brand";
import { cn } from "../cn";
import { ChartColumnIcon, CheckIcon, HouseIcon, MapIcon, SettingsIcon } from "../icons";
import { buttonStyles } from "../ui";

export type TourCloseReason = "closed" | "show-me";

function StepIcon({ icon }: { icon: TourIcon }) {
  switch (icon) {
    case "logo":
      return <LogoMark className="size-6" />;
    case "house":
      return <HouseIcon size={24} />;
    case "check":
      return <CheckIcon size={24} />;
    case "map":
      return <MapIcon size={24} />;
    case "chart":
      return <ChartColumnIcon size={24} />;
    case "settings":
      return <SettingsIcon size={24} />;
  }
}

export function TourDialog({ content, onClose }: { content: TourContent; onClose(reason: TourCloseReason, href?: string): void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const headingId = useId();
  const bodyId = useId();
  const steps = useMemo(() => tourSteps(content), [content]);
  const [index, setIndex] = useState(0);
  const step = steps[index];
  const last = index === steps.length - 1;
  const counter = stepCounter(index, steps.length);

  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (!d.open) d.showModal();
    return () => {
      if (d.open) d.close();
    };
  }, []);

  // On open and on every step change: the step's heading (after showModal above, declared first).
  useEffect(() => {
    heading.current?.focus();
  }, [index]);

  function close(reason: TourCloseReason, href?: string) {
    dialog.current?.close();
    onClose(reason, href);
  }

  return (
    <dialog
      ref={dialog}
      aria-labelledby={headingId}
      aria-describedby={bodyId}
      onCancel={(e) => {
        // Escape: the same as Skip tour, through the same close path, so the "seen" save runs.
        e.preventDefault();
        close("closed");
      }}
      className="dialog tour-dialog flex-col overflow-hidden border-line bg-surface text-ink shadow-overlay open:flex"
    >
      <div className="flex min-h-11 flex-none items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3" aria-hidden="true">
          <p className="type-label text-muted">{counter}</p>
          <span className="flex items-center gap-1.5">
            {steps.map((s, i) => (
              <span key={s.key} className={cn("size-1.5 rounded-full", i <= index ? "bg-accent" : "bg-line-strong")} />
            ))}
          </span>
        </div>
        {!last && (
          <button type="button" onClick={() => close("closed")} className={cn(buttonStyles.ghostSm, "flex-none")}>
            {TOUR_COPY.skip}
          </button>
        )}
      </div>

      <div className="-m-1 mt-3 grid min-h-0 content-start gap-3 overflow-y-auto overscroll-contain p-1">
        <span aria-hidden="true" className="flex size-10 items-center justify-center rounded-md bg-accent-soft text-accent">
          <StepIcon icon={step.icon} />
        </span>
        <h2 ref={heading} id={headingId} tabIndex={-1} className="type-title w-fit [overflow-wrap:anywhere]">
          <span className="sr-only">{counter}: </span>
          {step.heading}
        </h2>
        <p id={bodyId} className="type-body max-w-[34em] text-ink [overflow-wrap:anywhere]">
          {step.body}
        </p>
        {step.showMe && (
          <Link
            href={step.showMe.href}
            onClick={(e) => {
              // A modified click opens a new tab: the tour stays open here.
              if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
              close("show-me", step.showMe?.href);
            }}
            // The visible words first, then ", ends the tour" (14.4). An aria-label, not hidden text:
            // a visually hidden span is laid out as a block, which puts a space before the comma.
            aria-label={`${step.showMe.label}${TOUR_COPY.showMeSuffix}`}
            className="type-body-strong inline-flex min-h-11 w-fit items-center text-accent underline underline-offset-2"
          >
            {step.showMe.label}
            <span aria-hidden="true">&nbsp;→</span>
          </Link>
        )}
      </div>

      <div className="mt-auto grid flex-none grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-2 pt-5 md:flex md:justify-end">
        {index > 0 ? (
          <button type="button" onClick={() => setIndex(index - 1)} className={cn(buttonStyles.secondary, "w-full md:w-auto")}>
            {TOUR_COPY.back}
          </button>
        ) : (
          <span aria-hidden="true" className="md:hidden" />
        )}
        <button
          type="button"
          onClick={() => (last ? close("closed") : setIndex(index + 1))}
          className={cn(buttonStyles.primary, "col-start-2 w-full md:w-auto")}
        >
          {last ? TOUR_COPY.done : TOUR_COPY.next}
        </button>
      </div>
    </dialog>
  );
}
