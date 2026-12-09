"use client";

// The welcome tour's "closed in this visit" guard (design spec 14.2; lib/tour-steps.ts
// createTourGuard): one per tab, in a module so it outlives Home's unmounting between pages. Home
// reads and sets it (HomeTour); the sign-out form resets it (components/account/SignOutForm.tsx).
import { createTourGuard } from "@/lib/tour-steps";

export const tourGuard = createTourGuard(() => (typeof window === "undefined" ? null : window.sessionStorage));
