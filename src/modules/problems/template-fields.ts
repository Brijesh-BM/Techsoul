/**
 * Domain template fields (Blueprint E.5). Templates are database rows; this module defines
 * the JSON shape of `ProblemTemplate.fields` and builds the validator for the values a
 * creator enters. Pure module: used by the app, the seed and tests.
 */
import { z } from "zod";

export const TEMPLATE_FIELD_TYPES = ["text", "textarea", "select", "multiselect", "number", "url"] as const;

export const templateFieldSchema = z.object({
  key: z.string().regex(/^[a-z][a-zA-Z0-9]{1,40}$/),
  label: z.string().min(1).max(80),
  type: z.enum(TEMPLATE_FIELD_TYPES),
  required: z.boolean().default(false),
  options: z.array(z.string().min(1).max(60)).max(40).optional(),
  help: z.string().max(200).optional(),
  placeholder: z.string().max(120).optional(),
});

export const templateFieldsSchema = z
  .array(templateFieldSchema)
  .max(20)
  .superRefine((fields, ctx) => {
    const keys = new Set<string>();
    for (const [i, f] of fields.entries()) {
      if (keys.has(f.key)) ctx.addIssue({ code: "custom", path: [i, "key"], message: `Duplicate key ${f.key}` });
      keys.add(f.key);
      const needsOptions = f.type === "select" || f.type === "multiselect";
      if (needsOptions && !f.options?.length)
        ctx.addIssue({ code: "custom", path: [i, "options"], message: `${f.key} needs options` });
    }
  });

export type TemplateField = z.infer<typeof templateFieldSchema>;
export type TemplateValues = Record<string, string | string[]>;

/** Parses stored template JSON; invalid data yields no fields rather than a crash. */
export function parseTemplateFields(raw: unknown): TemplateField[] {
  const parsed = templateFieldsSchema.safeParse(raw);
  return parsed.success ? parsed.data : [];
}

const TEXT_MAX = { text: 200, textarea: 4000, url: 500, number: 30 } as const;

/**
 * Validates submitted values against the template. Unknown keys are dropped, empty values
 * omitted. With `requireAll: false` (saving a draft) required fields may still be empty.
 */
export function validateTemplateValues(
  fields: TemplateField[],
  input: Record<string, unknown>,
  { requireAll }: { requireAll: boolean },
): { values: TemplateValues; errors: Record<string, string> } {
  const values: TemplateValues = {};
  const errors: Record<string, string> = {};

  for (const field of fields) {
    const raw = input[field.key];

    if (field.type === "multiselect") {
      const list = (Array.isArray(raw) ? raw : raw == null || raw === "" ? [] : [raw]).map(String);
      const unique = [...new Set(list)];
      if (unique.some((v) => !field.options?.includes(v))) errors[field.key] = "Choose from the listed options.";
      else if (unique.length) values[field.key] = unique;
      else if (field.required && requireAll) errors[field.key] = `${field.label} is required.`;
      continue;
    }

    const value = (Array.isArray(raw) ? raw[0] : raw)?.toString().trim() ?? "";
    if (!value) {
      if (field.required && requireAll) errors[field.key] = `${field.label} is required.`;
      continue;
    }
    if (value.length > TEXT_MAX[field.type === "select" ? "text" : field.type]) {
      errors[field.key] = `${field.label} is too long.`;
      continue;
    }
    if (field.type === "select" && !field.options?.includes(value)) {
      errors[field.key] = "Choose from the listed options.";
      continue;
    }
    if (field.type === "number" && !/^-?\d+(\.\d+)?$/.test(value)) {
      errors[field.key] = "Enter a number.";
      continue;
    }
    if (field.type === "url" && !isHttpUrl(value)) {
      errors[field.key] = "Enter a full link starting with https://";
      continue;
    }
    values[field.key] = value;
  }
  return { values, errors };
}

export function isHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}
