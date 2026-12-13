"use client";

import { useActionState, useRef, useState } from "react";
import { FormMessage, initialFormState } from "@/components/forms/form-message";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Checkbox, Field, Input, Textarea } from "@/components/ui/form";
import {
  removeAvatarAction,
  updateProfileAction,
  updateTechnicalProfileAction,
  uploadAvatarAction,
} from "@/modules/profiles/actions";
import type { DomainOption } from "./domain-picker";
import { TechnicalFields, type TechnicalDefaults } from "./technical-fields";
import type { TechnologyOption } from "./technology-picker";

export type BasicProfileDefaults = {
  displayName: string;
  headline: string | null;
  bio: string | null;
  location: string | null;
  websiteUrl: string | null;
  githubUrl: string | null;
  linkedinUrl: string | null;
  showLocation: boolean;
  showLinks: boolean;
};

export function BasicProfileForm({ defaults }: { defaults: BasicProfileDefaults }) {
  const [state, action, pending] = useActionState(updateProfileAction, initialFormState);
  const e = state.fieldErrors ?? {};

  return (
    <form action={action} className="flex flex-col gap-5" noValidate>
      <FormMessage state={state} />
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Full name" htmlFor="displayName" error={e.displayName} required>
          <Input id="displayName" name="displayName" defaultValue={defaults.displayName} invalid={!!e.displayName} autoComplete="name" />
        </Field>
        <Field label="Location" htmlFor="location" error={e.location} hint="Optional, e.g. Bengaluru, India">
          <Input id="location" name="location" defaultValue={defaults.location ?? ""} invalid={!!e.location} autoComplete="address-level2" />
        </Field>
      </div>
      <Field label="Headline" htmlFor="headline" error={e.headline} hint="A short introduction, e.g. “Embedded engineer working on low-power sensors”.">
        <Input id="headline" name="headline" defaultValue={defaults.headline ?? ""} invalid={!!e.headline} maxLength={120} />
      </Field>
      <Field label="Experience" htmlFor="bio" error={e.bio} hint="Optional. What you've worked on and what you're good at.">
        <Textarea id="bio" name="bio" rows={5} defaultValue={defaults.bio ?? ""} invalid={!!e.bio} maxLength={2000} />
      </Field>
      <div className="grid gap-5 sm:grid-cols-3">
        <Field label="Website or portfolio" htmlFor="websiteUrl" error={e.websiteUrl}>
          <Input id="websiteUrl" name="websiteUrl" type="url" placeholder="https://" defaultValue={defaults.websiteUrl ?? ""} invalid={!!e.websiteUrl} />
        </Field>
        <Field label="GitHub" htmlFor="githubUrl" error={e.githubUrl}>
          <Input id="githubUrl" name="githubUrl" type="url" placeholder="https://github.com/…" defaultValue={defaults.githubUrl ?? ""} invalid={!!e.githubUrl} />
        </Field>
        <Field label="LinkedIn" htmlFor="linkedinUrl" error={e.linkedinUrl}>
          <Input id="linkedinUrl" name="linkedinUrl" type="url" placeholder="https://linkedin.com/in/…" defaultValue={defaults.linkedinUrl ?? ""} invalid={!!e.linkedinUrl} />
        </Field>
      </div>
      <fieldset className="flex flex-col gap-2.5 rounded-md border border-border p-4">
        <legend className="px-1 text-sm font-medium">Privacy</legend>
        <label className="flex items-center gap-2.5 text-sm">
          <Checkbox name="showLocation" defaultChecked={defaults.showLocation} /> Show my location on my public profile
        </label>
        <label className="flex items-center gap-2.5 text-sm">
          <Checkbox name="showLinks" defaultChecked={defaults.showLinks} /> Show my website and professional links
        </label>
        <p className="text-[13px] text-muted">Your email address is never shown publicly.</p>
      </fieldset>
      <div>
        <Button type="submit" loading={pending}>Save profile</Button>
      </div>
    </form>
  );
}

export function TechnicalProfileForm({
  domains,
  technologies,
  defaults,
}: {
  domains: DomainOption[];
  technologies: TechnologyOption[];
  defaults: TechnicalDefaults;
}) {
  const [state, action, pending] = useActionState(updateTechnicalProfileAction, initialFormState);
  return (
    <form action={action} className="flex flex-col gap-6" noValidate>
      <FormMessage state={state} />
      <TechnicalFields domains={domains} technologies={technologies} defaults={defaults} errors={state.fieldErrors} />
      <div>
        <Button type="submit" loading={pending}>Save technical profile</Button>
      </div>
    </form>
  );
}

export function AvatarForm({ name, currentUrl }: { name: string; currentUrl: string | null }) {
  const [uploadState, uploadAction, uploading] = useActionState(uploadAvatarAction, initialFormState);
  const [removeState, removeAction, removing] = useActionState(removeAvatarAction, initialFormState);
  const [preview, setPreview] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const state = uploadState.message || uploadState.fieldErrors ? uploadState : removeState;

  return (
    <div className="flex flex-col gap-4">
      <FormMessage state={state} />
      <div className="flex flex-wrap items-center gap-5">
        <Avatar name={name} src={preview ?? currentUrl} size="xl" />
        <form action={uploadAction} className="flex flex-col gap-2">
          <input
            ref={inputRef}
            type="file"
            name="avatar"
            accept="image/png,image/jpeg,image/webp"
            aria-label="Choose a profile picture"
            onChange={(e) => {
              const file = e.target.files?.[0];
              setPreview(file ? URL.createObjectURL(file) : null);
            }}
            className="text-sm file:mr-3 file:rounded-md file:border file:border-border file:bg-panel file:px-3 file:py-1.5 file:text-sm file:font-medium hover:file:bg-surface"
          />
          {uploadState.fieldErrors?.avatar && (
            <p className="text-[13px] text-danger" role="alert">{uploadState.fieldErrors.avatar}</p>
          )}
          <p className="text-[13px] text-muted">PNG, JPEG or WebP, up to 2 MB. Location and other photo data are removed.</p>
          <div className="flex gap-2">
            <Button type="submit" size="sm" loading={uploading}>Upload picture</Button>
          </div>
        </form>
        {currentUrl && (
          <form action={removeAction} onSubmit={() => setPreview(null)}>
            <Button type="submit" size="sm" variant="ghost" loading={removing}>Remove</Button>
          </form>
        )}
      </div>
    </div>
  );
}
