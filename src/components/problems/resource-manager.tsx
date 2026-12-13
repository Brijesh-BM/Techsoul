"use client";

import { FileText, Link2, TriangleAlert, Upload, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useActionState, useRef, useState, useTransition } from "react";
import { FormMessage, initialFormState } from "@/components/forms/form-message";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/form";
import type { ResourceKind } from "@/generated/prisma/enums";
import { formatBytes, mayExecuteCode } from "@/modules/files/validation";
import { addLinkResourceAction, removeResourceAction } from "@/modules/problems/actions";
import { LIMITS, RESOURCE_KIND_LABELS } from "@/modules/problems/constants";

export type ResourceItem = {
  id: string;
  kind: ResourceKind;
  label: string;
  url: string | null;
  file: { id: string; originalName: string; extension: string; size: number } | null;
};

const KIND_OPTIONS = Object.entries(RESOURCE_KIND_LABELS) as [ResourceKind, string][];

/**
 * Supporting resources (v1 §6.2 D, Blueprint E.9): uploaded files and links, each with a label
 * and a kind. Changes apply immediately.
 */
export function ResourceManager({ problemId, resources }: { problemId: string; resources: ResourceItem[] }) {
  const full = resources.length >= LIMITS.resources.max;
  return (
    <section className="flex flex-col gap-5">
      <div className="flex flex-col gap-1">
        <h2 className="text-sm font-medium">Supporting resources</h2>
        <p className="text-[13px] text-muted">
          Logs, screenshots, documents, code, datasets, diagrams or links. Files up to 25 MB each and 100 MB in total —
          share bigger artifacts (models, datasets) as links. Remove passwords and keys first.
        </p>
      </div>

      {resources.length > 0 && (
        <ul className="flex flex-col divide-y divide-border rounded-md border border-border">
          {resources.map((r) => (
            <li key={r.id} className="flex items-center gap-3 px-3 py-2.5">
              {r.file ? <FileText className="size-4 shrink-0 text-muted" aria-hidden /> : <Link2 className="size-4 shrink-0 text-muted" aria-hidden />}
              <div className="flex min-w-0 flex-1 flex-col">
                <span className="truncate text-sm font-medium">{r.label}</span>
                <span className="truncate text-xs text-muted">
                  {RESOURCE_KIND_LABELS[r.kind]} ·{" "}
                  {r.file ? `${r.file.originalName} (${formatBytes(r.file.size)})` : r.url}
                </span>
                {r.file && mayExecuteCode(r.file.extension) && (
                  <span className="mt-0.5 flex items-center gap-1 text-xs text-warning">
                    <TriangleAlert className="size-3" aria-hidden /> Pickle-based file: it may execute code when loaded.
                  </span>
                )}
              </div>
              <form action={removeResourceAction}>
                <input type="hidden" name="problemId" value={problemId} />
                <input type="hidden" name="resourceId" value={r.id} />
                <Button type="submit" variant="ghost" size="sm" aria-label={`Remove ${r.label}`}>
                  <X aria-hidden />
                </Button>
              </form>
            </li>
          ))}
        </ul>
      )}

      {full ? (
        <p className="text-[13px] text-muted">You’ve reached the limit of {LIMITS.resources.max} resources.</p>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          <UploadForm problemId={problemId} />
          <LinkForm problemId={problemId} />
        </div>
      )}
    </section>
  );
}

function UploadForm({ problemId }: { problemId: string }) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [, startTransition] = useTransition();

  async function upload(form: HTMLFormElement) {
    setError(null);
    const data = new FormData(form);
    const file = data.get("file");
    if (!(file instanceof File) || file.size === 0) return setError("Choose a file to upload.");
    if (file.size > 25 * 1024 * 1024) return setError("Files can be at most 25 MB. Share larger files as a link.");
    setUploading(true);
    try {
      const res = await fetch(`/api/problems/${problemId}/resources`, { method: "POST", body: data });
      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as { error?: string } | null;
        setError(body?.error ?? "Upload failed. Please try again.");
        return;
      }
      form.reset();
      startTransition(() => router.refresh());
    } catch {
      setError("Upload failed. Check your connection and try again.");
    } finally {
      setUploading(false);
    }
  }

  return (
    <form
      ref={formRef}
      onSubmit={(e) => {
        e.preventDefault();
        void upload(e.currentTarget);
      }}
      className="flex flex-col gap-3 rounded-md border border-border p-4"
    >
      <p className="flex items-center gap-2 text-sm font-medium">
        <Upload className="size-4 text-muted" aria-hidden /> Upload a file
      </p>
      <Field label="File" htmlFor="resource-file" error={error ?? undefined} hint="Up to 25 MB: documents, code, logs, images, video, audio (MP3, WAV, OGG), archives or model files. Executables are refused.">
        <input
          id="resource-file"
          name="file"
          type="file"
          className="text-sm file:mr-3 file:rounded-md file:border file:border-border file:bg-white file:px-3 file:py-1.5 file:text-sm file:font-medium hover:file:bg-surface"
        />
      </Field>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Kind" htmlFor="resource-file-kind">
          <Select id="resource-file-kind" name="kind" defaultValue="LOG">
            {KIND_OPTIONS.filter(([k]) => k !== "REPOSITORY" && k !== "DOCUMENTATION").map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </Select>
        </Field>
        <Field label="Label" htmlFor="resource-file-label" hint="Optional; defaults to the file name.">
          <Input id="resource-file-label" name="label" maxLength={LIMITS.resourceLabel.max} />
        </Field>
      </div>
      <div>
        <Button type="submit" size="sm" variant="secondary" loading={uploading}>
          Upload
        </Button>
      </div>
    </form>
  );
}

function LinkForm({ problemId }: { problemId: string }) {
  const [state, action, pending] = useActionState(addLinkResourceAction, initialFormState);
  const e = state.fieldErrors ?? {};
  return (
    <form action={action} className="flex flex-col gap-3 rounded-md border border-border p-4" key={state.ok ? state.message : "link"}>
      <p className="flex items-center gap-2 text-sm font-medium">
        <Link2 className="size-4 text-muted" aria-hidden /> Add a link
      </p>
      <FormMessage state={state.ok ? {} : state} />
      <input type="hidden" name="problemId" value={problemId} />
      <Field label="URL" htmlFor="resource-url" error={e.url}>
        <Input id="resource-url" name="url" type="url" placeholder="https://github.com/…" defaultValue={state.values?.url} invalid={!!e.url} />
      </Field>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Kind" htmlFor="resource-link-kind" error={e.kind}>
          <Select id="resource-link-kind" name="kind" defaultValue="REPOSITORY">
            {KIND_OPTIONS.map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </Select>
        </Field>
        <Field label="Label" htmlFor="resource-link-label" error={e.label}>
          <Input id="resource-link-label" name="label" placeholder="e.g. Minimal reproduction repo" defaultValue={state.values?.label} invalid={!!e.label} maxLength={LIMITS.resourceLabel.max} />
        </Field>
      </div>
      <div>
        <Button type="submit" size="sm" variant="secondary" loading={pending}>
          Add link
        </Button>
      </div>
    </form>
  );
}
