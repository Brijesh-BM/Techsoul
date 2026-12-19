"use client";

import { useActionState } from "react";
import { FormMessage, initialFormState } from "@/components/forms/form-message";
import { PasswordInput } from "@/components/forms/password-input";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/form";
import { deleteAccountAction } from "@/modules/account/actions";

/** `username` is set for accounts without a password, which confirm by typing it instead. */
export function DeleteAccountForm({ username }: { username: string | null }) {
  const [state, action, pending] = useActionState(deleteAccountAction, initialFormState);
  const e = state.fieldErrors ?? {};
  return (
    <details className="rounded-md border border-danger-border px-4 py-3">
      <summary className="cursor-pointer text-sm font-medium text-danger">Delete my account</summary>
      <form action={action} className="mt-3 flex max-w-md flex-col gap-3">
        <FormMessage state={{ ...state, fieldErrors: undefined }} />
        <p className="text-[13px] text-muted">
          Your profile, skills, bookmarks, notifications, drafts and sign-in details are erased. Published problems, submitted
          solutions and comments stay for the people who rely on them, shown as “Deleted user”. Your pending solutions are
          withdrawn and your open problems are closed. This can’t be undone.
        </p>
        {username ? (
          <Field label={`Type your username (${username})`} htmlFor="delete-username" error={e.username}>
            <Input id="delete-username" name="username" autoComplete="off" invalid={!!e.username} />
          </Field>
        ) : (
          <Field label="Password" htmlFor="delete-password" error={e.password}>
            <PasswordInput id="delete-password" name="password" autoComplete="current-password" invalid={!!e.password} />
          </Field>
        )}
        <Field label="Type DELETE to confirm" htmlFor="delete-confirm" error={e.confirm}>
          <Input id="delete-confirm" name="confirm" autoComplete="off" invalid={!!e.confirm} />
        </Field>
        <div><Button type="submit" variant="danger" size="sm" loading={pending}>Delete my account permanently</Button></div>
      </form>
    </details>
  );
}
