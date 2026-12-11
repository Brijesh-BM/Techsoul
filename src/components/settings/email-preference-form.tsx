"use client";

import { useActionState } from "react";
import { FormMessage, initialFormState } from "@/components/forms/form-message";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/form";
import { setEmailPreferenceAction } from "@/modules/notifications/actions";

/** v1 §15: in-app notifications are always on; emails for important events can be turned off. */
export function EmailPreferenceForm({ enabled }: { enabled: boolean }) {
  const [state, action, pending] = useActionState(setEmailPreferenceAction, initialFormState);
  return (
    <form action={action} className="flex flex-col gap-3">
      <FormMessage state={state} />
      <label className="flex items-start gap-3 text-sm">
        <Checkbox name="emailNotifications" defaultChecked={enabled} className="mt-0.5" />
        <span>
          Email me about important events — new solutions and reviews of mine, acceptance, appeals, requirement changes and
          reminders. <span className="text-muted">Account emails (verification, password) are always sent.</span>
        </span>
      </label>
      <div><Button type="submit" size="sm" variant="secondary" loading={pending}>Save preference</Button></div>
    </form>
  );
}
