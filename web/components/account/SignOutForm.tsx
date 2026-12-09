"use client";

// The sign-out form (design spec 4, AccountMenu). Before the existing sign-out, it removes this
// browser's notifications device (M6b, lead decision 4): the server row first, then the browser's
// subscription, so a shared computer stops getting notices. That step is best effort and never
// stops the sign-out (lib/push-browser.ts, forgetThisDevice).
//
// Without JavaScript (before the page has loaded), the form still posts straight to the signOut
// Server Action. M11: it also forgets that the welcome tour was closed in this tab. Once loaded, the submit runs both steps in one transition, so the button says
// "Signing out…" for the whole time.
import { createContext, use, useTransition } from "react";
import { signOut } from "@/app/actions/auth";
import { forgetThisDevice } from "@/lib/push-browser";
import { tourGuard } from "../tour/tourGuard";

const SigningOut = createContext(false);

/** True while this form's sign-out (device removal included) is on its way. */
export const useSigningOut = () => use(SigningOut);

export function SignOutForm({ className, children }: { className?: string; children: React.ReactNode }) {
  const [pending, startTransition] = useTransition();
  return (
    <SigningOut value={pending}>
      <form
        action={signOut}
        className={className}
        onSubmit={(event) => {
          event.preventDefault();
          if (pending) return;
          // M11: the next person to sign in on this tab still gets their welcome tour (14.2).
          tourGuard.reset();
          startTransition(async () => {
            await forgetThisDevice();
            await signOut();
          });
        }}
      >
        {children}
      </form>
    </SigningOut>
  );
}
