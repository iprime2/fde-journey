"use client";

// Home's Today card (design spec 30.3): when a planned task's tick answers `not-found` (the entry was
// removed in another tab or on another device), the card says so in a status line under its head,
// moves focus to "Today" (the row, and with the last entry the whole group, is about to go) and
// refreshes. No Try again: it could never succeed. /plan does the same through its own
// PlanGoneContext (PlanView).
import { useRouter } from "next/navigation";
import { useState } from "react";
import { PLAN_MESSAGES } from "@/lib/plan";
import { PlanGoneContext } from "./plan/PlanRowShell";

export function TodayGone({ titleId, children }: { titleId: string; children: React.ReactNode }) {
  const router = useRouter();
  // `n` changes each time, so the same words are announced again.
  const [said, setSaid] = useState(0);
  const gone = () => {
    setSaid((n) => n + 1);
    document.getElementById(titleId)?.focus();
    router.refresh();
  };
  return (
    <PlanGoneContext value={gone}>
      <p role="status" className="type-small border-b border-line px-4 py-2.5 text-muted empty:sr-only">
        {said > 0 && <span key={said}>{PLAN_MESSAGES.notFound}</span>}
      </p>
      {children}
    </PlanGoneContext>
  );
}
