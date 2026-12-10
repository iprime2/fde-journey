"use client";

// Home's "This week's plan" card (design spec 15.10): when a task's tick answers `not-found` (the
// entry was removed in another tab or on another device), the card says so in a status line, moves
// focus to "Go to Weekly plan" (the row is about to go) and refreshes, and the row goes. No Try
// again: it could never succeed. /plan does the same through its own PlanGoneContext (PlanView).
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { PLAN_MESSAGES } from "@/lib/plan";
import { PlanGoneContext } from "./PlanRowShell";

export function PlanTodayGone({ foot, children }: { foot: React.ReactNode; children: React.ReactNode }) {
  const router = useRouter();
  const box = useRef<HTMLDivElement>(null);
  // `n` changes each time, so the same words are announced again.
  const [said, setSaid] = useState(0);
  const gone = () => {
    setSaid((n) => n + 1);
    box.current?.querySelector<HTMLElement>('a[href="/plan"]')?.focus();
    router.refresh();
  };
  return (
    <PlanGoneContext value={gone}>
      <div ref={box} className="contents">
        {children}
        <p role="status" className="type-small px-4 pt-1 text-muted empty:sr-only">
          {said > 0 && <span key={said}>{PLAN_MESSAGES.notFound}</span>}
        </p>
        {foot}
      </div>
    </PlanGoneContext>
  );
}
