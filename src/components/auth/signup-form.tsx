"use client";

import Link from "next/link";
import { useActionState } from "react";
import { FormMessage, initialFormState } from "@/components/forms/form-message";
import { PasswordInput } from "@/components/forms/password-input";
import { Button } from "@/components/ui/button";
import { Checkbox, Field, Input } from "@/components/ui/form";
import { signupAction } from "@/modules/auth/actions";
import { PASSWORD_MIN } from "@/modules/auth/schemas";

export function SignupForm() {
  const [state, action, pending] = useActionState(signupAction, initialFormState);
  const e = state.fieldErrors ?? {};
  const v = state.values ?? {};

  return (
    <form action={action} className="flex flex-col gap-4" noValidate>
      <FormMessage state={state} />
      <Field label="Full name" htmlFor="displayName" error={e.displayName}>
        <Input id="displayName" name="displayName" autoComplete="name" defaultValue={v.displayName} invalid={!!e.displayName} required />
      </Field>
      <Field label="Username" htmlFor="username" error={e.username} hint="Your public profile address: /u/username. Letters, numbers, - and _.">
        <Input id="username" name="username" autoComplete="username" defaultValue={v.username} invalid={!!e.username} required
          aria-describedby={e.username ? "username-error" : "username-hint"} />
      </Field>
      <Field label="Email" htmlFor="email" error={e.email}>
        <Input id="email" name="email" type="email" autoComplete="email" defaultValue={v.email} invalid={!!e.email} required />
      </Field>
      <Field label="Password" htmlFor="password" error={e.password} hint={`At least ${PASSWORD_MIN} characters. A short phrase works well.`}>
        <PasswordInput id="password" name="password" autoComplete="new-password" invalid={!!e.password} required
          aria-describedby={e.password ? "password-error" : "password-hint"} />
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

      <Button type="submit" loading={pending} className="mt-2 w-full">
        Create account
      </Button>
    </form>
  );
}
