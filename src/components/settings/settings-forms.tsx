"use client";

import { useActionState } from "react";
import { FormMessage, initialFormState } from "@/components/forms/form-message";
import { PasswordInput } from "@/components/forms/password-input";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/form";
import { changePasswordAction, logoutOtherSessionsAction, resendVerificationAction } from "@/modules/auth/actions";
import { PASSWORD_MIN } from "@/modules/auth/schemas";

export function ResendVerificationForm() {
  const [state, action, pending] = useActionState(resendVerificationAction, initialFormState);
  return (
    <form action={action} className="flex flex-col gap-3">
      <FormMessage state={state} />
      {!state.ok && (
        <div>
          <Button type="submit" size="sm" variant="secondary" loading={pending}>
            Resend verification email
          </Button>
        </div>
      )}
    </form>
  );
}

export function ChangePasswordForm() {
  const [state, action, pending] = useActionState(changePasswordAction, initialFormState);
  const e = state.fieldErrors ?? {};
  return (
    <form action={action} className="flex max-w-md flex-col gap-4" noValidate key={state.ok ? "done" : "form"}>
      <FormMessage state={state} />
      <Field label="Current password" htmlFor="currentPassword" error={e.currentPassword}>
        <PasswordInput id="currentPassword" name="currentPassword" autoComplete="current-password" invalid={!!e.currentPassword} />
      </Field>
      <Field label="New password" htmlFor="newPassword" error={e.newPassword} hint={`At least ${PASSWORD_MIN} characters.`}>
        <PasswordInput id="newPassword" name="newPassword" autoComplete="new-password" invalid={!!e.newPassword} />
      </Field>
      <Field label="Confirm new password" htmlFor="confirmPassword" error={e.confirmPassword}>
        <PasswordInput id="confirmPassword" name="confirmPassword" autoComplete="new-password" invalid={!!e.confirmPassword} />
      </Field>
      <div>
        <Button type="submit" loading={pending}>Change password</Button>
      </div>
    </form>
  );
}

export function LogoutOthersForm({ otherSessions }: { otherSessions: number }) {
  const [state, action, pending] = useActionState(logoutOtherSessionsAction, initialFormState);
  return (
    <form action={action} className="flex flex-col gap-3">
      <FormMessage state={state} />
      <p className="text-sm text-muted">
        {state.ok || otherSessions === 0
          ? "You're signed in on this device only."
          : `You're also signed in on ${otherSessions} other ${otherSessions === 1 ? "device" : "devices"}.`}
      </p>
      {!state.ok && otherSessions > 0 && (
        <div>
          <Button type="submit" variant="secondary" size="sm" loading={pending}>
            Log out other devices
          </Button>
        </div>
      )}
    </form>
  );
}
