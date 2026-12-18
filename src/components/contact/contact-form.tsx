"use client";

import { useActionState } from "react";
import { FormMessage, initialFormState } from "@/components/forms/form-message";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import { sendContactMessageAction } from "@/modules/contact/actions";
import { CONTACT_TOPICS } from "@/modules/contact/schemas";

export function ContactForm({ defaultTopic = "general" }: { defaultTopic?: string }) {
  const [state, action, pending] = useActionState(sendContactMessageAction, initialFormState);
  const e = state.fieldErrors ?? {};
  const v = state.values ?? {};

  if (state.ok) return <FormMessage state={state} />;
  return (
    <form action={action} className="flex flex-col gap-5" noValidate>
      <FormMessage state={state} />
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Your name" htmlFor="name" error={e.name} required>
          <Input id="name" name="name" autoComplete="name" defaultValue={v.name} invalid={!!e.name} required />
        </Field>
        <Field label="Email" htmlFor="email" error={e.email} hint="We reply here." required>
          <Input id="email" name="email" type="email" autoComplete="email" defaultValue={v.email} invalid={!!e.email} required />
        </Field>
      </div>
      <Field label="Topic" htmlFor="topic" error={e.topic} required>
        <Select id="topic" name="topic" defaultValue={v.topic ?? defaultTopic} invalid={!!e.topic}>
          {Object.entries(CONTACT_TOPICS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Message" htmlFor="message" error={e.message} required>
        <Textarea id="message" name="message" rows={6} defaultValue={v.message} invalid={!!e.message} required />
      </Field>
      {/* Honeypot: hidden from people and assistive technology; bots tend to fill it. */}
      <div aria-hidden className="absolute -left-[9999px]">
        <label htmlFor="website">Website</label>
        <input id="website" name="website" tabIndex={-1} autoComplete="off" />
      </div>
      <Button type="submit" loading={pending} className="self-start">
        Send message
      </Button>
    </form>
  );
}
