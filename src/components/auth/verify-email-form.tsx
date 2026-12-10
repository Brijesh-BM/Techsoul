"use client";

import { useActionState } from "react";
import { FormMessage, initialFormState } from "@/components/forms/form-message";
import { Button, ButtonLink } from "@/components/ui/button";
import { verifyEmailAction } from "@/modules/auth/actions";

/**
 * Verification happens on an explicit click (POST), not on page load, so email-security
 * scanners that pre-open links can't trigger state changes unexpectedly.
 */
export function VerifyEmailForm({ token }: { token: string }) {
  const [state, action, pending] = useActionState(verifyEmailAction, initialFormState);

  if (state.ok) {
    return (
      <div className="flex flex-col gap-4">
        <FormMessage state={state} />
        <ButtonLink href="/home" className="w-full">Continue to Techsoul</ButtonLink>
      </div>
    );
  }
  return (
    <form action={action} className="flex flex-col gap-4">
      <FormMessage state={state} />
      <input type="hidden" name="token" value={token} />
      <Button type="submit" loading={pending} className="w-full">
        Verify my email
      </Button>
    </form>
  );
}
