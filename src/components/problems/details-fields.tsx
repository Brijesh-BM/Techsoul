"use client";

import { ShieldCheck } from "lucide-react";
import { Checkbox, Field, Input, Select, Textarea } from "@/components/ui/form";
import { LIMITS } from "@/modules/problems/constants";
import type { TemplateField } from "@/modules/problems/template-fields";
import { useFieldErrors } from "./form-context";

/**
 * Step 3 (Blueprint D.2, E.5): renders any domain template generically — no domain-specific
 * components. Inputs are named `t.<key>`. Security problems add the authorization statement.
 */
export function DetailsFields({
  domainName,
  fields,
  values,
  needsAuthorization,
  authorization,
}: {
  domainName: string;
  fields: TemplateField[];
  values: Record<string, unknown>;
  needsAuthorization: boolean;
  authorization: { statement: string | null; confirmed: boolean };
}) {
  const errors = useFieldErrors();

  return (
    <div className="flex flex-col gap-6">
      {fields.length === 0 ? (
        <p className="text-sm text-muted">{domainName} has no extra questions. Continue to the next step.</p>
      ) : (
        <div className="grid gap-6 md:grid-cols-2">
          {fields.map((f) => (
            <TemplateInput key={f.key} field={f} value={values[f.key]} error={errors[`t.${f.key}`]} />
          ))}
        </div>
      )}

      {needsAuthorization && (
        <section className="flex flex-col gap-4 rounded-md border border-border p-4">
          <div className="flex gap-3">
            <ShieldCheck className="mt-0.5 size-4 shrink-0 text-muted" aria-hidden />
            <div className="flex flex-col gap-1">
              <h3 className="text-sm font-semibold">Authorization and scope</h3>
              <p className="text-[13px] leading-relaxed text-muted">
                Security problems must be authorized. State who owns the systems involved, exactly what is in scope,
                and who authorized the work. Problems that target systems without permission are removed.
              </p>
            </div>
          </div>
          <Field label="Authorization and scope statement" htmlFor="authorizationStatement" required error={errors.authorizationStatement} hint={`At least ${LIMITS.authorization.min} characters.`}>
            <Textarea
              id="authorizationStatement"
              name="authorizationStatement"
              rows={4}
              defaultValue={authorization.statement ?? ""}
              maxLength={LIMITS.authorization.max}
              invalid={!!errors.authorizationStatement}
              placeholder="e.g. I administer staging.example.com for Example Ltd. Only that host and its API are in scope. Testing is approved by our CTO in writing."
            />
          </Field>
          <label className="flex items-start gap-3 text-sm">
            <Checkbox name="authorizationConfirmed" className="mt-0.5" defaultChecked={authorization.confirmed} />
            <span>I confirm I am authorized to request security testing or analysis of these systems.</span>
          </label>
        </section>
      )}
    </div>
  );
}

function TemplateInput({ field, value, error }: { field: TemplateField; value: unknown; error?: string }) {
  const id = `t-${field.key}`;
  const name = `t.${field.key}`;
  const text = typeof value === "string" ? value : "";
  const wide = field.type === "textarea" || field.type === "multiselect";

  let control;
  switch (field.type) {
    case "textarea":
      control = <Textarea id={id} name={name} rows={4} defaultValue={text} invalid={!!error} placeholder={field.placeholder} maxLength={4000} />;
      break;
    case "select":
      control = (
        <Select id={id} name={name} defaultValue={text} invalid={!!error}>
          <option value="">Choose…</option>
          {field.options?.map((o) => (
            <option key={o} value={o}>{o}</option>
          ))}
        </Select>
      );
      break;
    case "multiselect": {
      const selected = Array.isArray(value) ? value.map(String) : [];
      control = (
        <div className="flex flex-wrap gap-x-5 gap-y-2" role="group" aria-labelledby={`${id}-label`}>
          {field.options?.map((o) => (
            <label key={o} className="flex items-center gap-2 text-sm">
              <Checkbox name={name} value={o} defaultChecked={selected.includes(o)} /> {o}
            </label>
          ))}
        </div>
      );
      break;
    }
    case "number":
      control = <Input id={id} name={name} inputMode="decimal" defaultValue={text} invalid={!!error} placeholder={field.placeholder} maxLength={30} />;
      break;
    case "url":
      control = <Input id={id} name={name} type="url" defaultValue={text} invalid={!!error} placeholder={field.placeholder ?? "https://"} maxLength={500} />;
      break;
    default:
      control = <Input id={id} name={name} defaultValue={text} invalid={!!error} placeholder={field.placeholder} maxLength={200} />;
  }

  if (field.type === "multiselect") {
    return (
      <div className="flex flex-col gap-1.5 md:col-span-2">
        <span id={`${id}-label`} className="text-sm font-medium">
          {field.label}
          {field.required && <span className="ml-0.5 text-muted" aria-hidden>*</span>}
        </span>
        {control}
        {error ? <p className="text-[13px] text-danger" role="alert">{error}</p> : field.help && <p className="text-[13px] text-muted">{field.help}</p>}
      </div>
    );
  }

  return (
    <Field label={field.label} htmlFor={id} required={field.required} error={error} hint={field.help} className={wide ? "md:col-span-2" : undefined}>
      {control}
    </Field>
  );
}
