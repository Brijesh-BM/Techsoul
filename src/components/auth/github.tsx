"use client";

import Link from "next/link";
import { useActionState } from "react";
import { FormMessage, initialFormState } from "@/components/forms/form-message";
import { Button } from "@/components/ui/button";
import { Checkbox, Field, Input } from "@/components/ui/form";
import { completeGithubSignupAction, sendSetPasswordLinkAction } from "@/modules/auth/github-actions";

export function GithubSignupForm({ name, login }: { name: string; login: string }) {
  const [state, action, pending] = useActionState(completeGithubSignupAction, initialFormState);
  const e = state.fieldErrors ?? {};
  const v = state.values ?? {};

  return (
    <form action={action} className="flex flex-col gap-4" noValidate>
      <FormMessage state={state} />
      <Field label="Full name" htmlFor="displayName" error={e.displayName}>
        <Input id="displayName" name="displayName" autoComplete="name" defaultValue={v.displayName ?? name} invalid={!!e.displayName} required />
      </Field>
      <Field label="Username" htmlFor="username" error={e.username} hint="Your public profile address: /u/username.">
        <Input id="username" name="username" autoComplete="username" defaultValue={v.username ?? login} invalid={!!e.username} required />
      </Field>
      <div className="flex flex-col gap-2.5 pt-1">
        <label className="flex items-start gap-2.5 text-sm">
          <Checkbox name="ageConfirmed" className="mt-0.5" aria-invalid={!!e.ageConfirmed} />
          <span>I confirm I am 18 years or older.</span>
        </label>
        {e.ageConfirmed && <p className="text-[13px] text-danger" role="alert">{e.ageConfirmed}</p>}
        <label className="flex items-start gap-2.5 text-sm">
          <Checkbox name="termsAccepted" className="mt-0.5" aria-invalid={!!e.termsAccepted} />
          <span>
            I agree to the{" "}
            <Link href="/terms" target="_blank" className="font-medium underline underline-offset-2">Terms</Link> and{" "}
            <Link href="/privacy" target="_blank" className="font-medium underline underline-offset-2">Privacy Policy</Link>.
          </span>
        </label>
        {e.termsAccepted && <p className="text-[13px] text-danger" role="alert">{e.termsAccepted}</p>}
      </div>
      <Button type="submit" loading={pending} className="mt-2 w-full">Create account</Button>
    </form>
  );
}

export function SetPasswordLinkForm() {
  const [state, action, pending] = useActionState(sendSetPasswordLinkAction, initialFormState);
  return (
    <form action={action} className="flex flex-col items-start gap-3">
      <FormMessage state={state} />
      <Button type="submit" variant="secondary" size="sm" loading={pending}>Email me a link to set a password</Button>
    </form>
  );
}
