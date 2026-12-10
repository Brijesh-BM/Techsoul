"use client";

import Link from "next/link";
import { useActionState } from "react";
import { FormMessage, initialFormState } from "@/components/forms/form-message";
import { PasswordInput } from "@/components/forms/password-input";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/form";
import { loginAction } from "@/modules/auth/actions";

export function LoginForm({ next }: { next?: string }) {
  const [state, action, pending] = useActionState(loginAction, initialFormState);
  const e = state.fieldErrors ?? {};

  return (
    <form action={action} className="flex flex-col gap-4" noValidate>
      <FormMessage state={state} />
      <input type="hidden" name="next" value={next ?? ""} />
      <Field label="Email" htmlFor="email" error={e.email}>
        <Input id="email" name="email" type="email" autoComplete="email" defaultValue={state.values?.email}
          invalid={!!e.email} required autoFocus />
      </Field>
      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between">
          <label htmlFor="password" className="text-sm font-medium">Password</label>
          <Link href="/forgot-password" className="text-[13px] text-muted underline-offset-2 hover:text-foreground hover:underline">
            Forgot password?
          </Link>
        </div>
        <PasswordInput id="password" name="password" autoComplete="current-password" invalid={!!e.password} required />
        {e.password && <p className="text-[13px] text-danger" role="alert">{e.password}</p>}
      </div>
      <Button type="submit" loading={pending} className="mt-2 w-full">
        Log in
      </Button>
    </form>
  );
}
