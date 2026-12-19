"use client";

import { Code2, FileText, Link2, TriangleAlert, Upload, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useActionState, useState, useTransition } from "react";
import { FormMessage, initialFormState } from "@/components/forms/form-message";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox, Field, Input, Select, Textarea } from "@/components/ui/form";
import type { ArtifactFamily, ArtifactSource } from "@/generated/prisma/enums";
import { cn } from "@/lib/cn";
import { ACCEPT_ATTRIBUTE, formatBytes, mayExecuteCode } from "@/modules/files/validation";
import { addArtifactAction, removeArtifactAction } from "@/modules/solutions/actions";
import { FAMILY_LABELS, SOLUTION_LIMITS as L } from "@/modules/solutions/rules";

export type ArtifactItem = {
  id: string;
  family: ArtifactFamily;
  source: ArtifactSource;
  label: string;
  url: string | null;
  language: string | null;
  isEvidence: boolean;
  criterionIds: string[];
  file: { originalName: string; extension: string; size: number } | null;
};

const FAMILIES = Object.entries(FAMILY_LABELS) as [ArtifactFamily, string][];

/** Deliverables of the draft version (v1 §9.1–9.3): uploads, links and code snippets. */
export function ArtifactManager({ solutionId, artifacts, criteria }: { solutionId: string; artifacts: ArtifactItem[]; criteria: Criteria }) {
  const [mode, setMode] = useState<"FILE" | "LINK" | "SNIPPET">("FILE");
  return (
    <div className="flex flex-col gap-4">
      {artifacts.length > 0 && (
        <ul className="flex flex-col divide-y divide-border rounded-md border border-border" aria-label="Artifacts">
          {artifacts.map((a) => {
            const Icon = a.source === "FILE" ? FileText : a.source === "LINK" ? Link2 : Code2;
            return (
              <li key={a.id} className="flex items-center gap-3 px-3 py-2.5">
                <Icon className="size-4 shrink-0 text-muted" aria-hidden />
                <div className="flex min-w-0 flex-1 flex-col">
                  <span className="flex items-center gap-2 truncate text-sm font-medium">
                    {a.label} {a.isEvidence && <Badge tone="accent">Evidence</Badge>}
                    {criteria.flatMap((c, i) => (a.criterionIds.includes(c.id) ? [<Badge key={c.id} tone="outline">Criterion {i + 1}</Badge>] : []))}
                  </span>
                  <span className="truncate text-xs text-muted">
                    {FAMILY_LABELS[a.family]} ·{" "}
                    {a.file ? `${a.file.originalName} (${formatBytes(a.file.size)})` : a.url ?? `Code${a.language ? ` (${a.language})` : ""}`}
                  </span>
                  {a.file && mayExecuteCode(a.file.extension) && (
                    <span className="mt-0.5 flex items-center gap-1 text-xs text-warning">
                      <TriangleAlert className="size-3" aria-hidden /> Pickle-based file: it may execute code when loaded.
                    </span>
                  )}
                </div>
                <form action={removeArtifactAction}>
                  <input type="hidden" name="solutionId" value={solutionId} />
                  <input type="hidden" name="artifactId" value={a.id} />
                  <Button type="submit" variant="ghost" size="sm" aria-label={`Remove ${a.label}`}><X aria-hidden /></Button>
                </form>
              </li>
            );
          })}
        </ul>
      )}

      {artifacts.length < L.artifacts.max && (
        <div className="flex flex-col gap-3 rounded-md border border-border p-4">
          <div className="flex gap-1" role="tablist" aria-label="Add an artifact">
            {(
              [
                ["FILE", "Upload a file", Upload],
                ["LINK", "Add a link", Link2],
                ["SNIPPET", "Paste code", Code2],
              ] as const
            ).map(([m, label, Icon]) => (
              <button
                key={m}
                type="button"
                role="tab"
                aria-selected={mode === m}
                onClick={() => setMode(m)}
                className={cn("inline-flex items-center gap-1.5 rounded-sm px-2.5 py-1 text-[13px] font-medium", mode === m ? "bg-surface text-foreground" : "text-muted hover:text-foreground")}
              >
                <Icon className="size-3.5" aria-hidden /> {label}
              </button>
            ))}
          </div>
          {mode === "FILE" ? <UploadForm solutionId={solutionId} criteria={criteria} /> : <LinkOrSnippetForm solutionId={solutionId} source={mode} key={mode} criteria={criteria} />}
        </div>
      )}
    </div>
  );
}

function CommonFields({ prefix, defaultFamily }: { prefix: string; defaultFamily: ArtifactFamily }) {
  return (
    <div className="grid gap-3 sm:grid-cols-[12rem_1fr_auto] sm:items-end">
      <Field label="Type" htmlFor={`${prefix}-family`}>
        <Select id={`${prefix}-family`} name="family" defaultValue={defaultFamily}>
          {FAMILIES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </Select>
      </Field>
      <Field label="Label" htmlFor={`${prefix}-label`}>
        <Input id={`${prefix}-label`} name="label" maxLength={L.artifactLabel.max} placeholder="e.g. Fixed server config" />
      </Field>
      <label className="flex h-9 items-center gap-2 text-sm">
        <Checkbox name="isEvidence" /> Evidence
      </label>
    </div>
  );
}

type Criteria = { id: string; text: string }[];

/** Which requirements this piece of evidence backs up. */
function ProvesCriteria({ criteria }: { criteria: Criteria }) {
  if (!criteria.length) return null;
  return (
    <fieldset className="flex flex-col gap-1.5">
      <legend className="mb-1 text-[13px] text-muted">Proves which criteria? (optional — ticking one marks this as evidence)</legend>
      {criteria.map((c, i) => (
        <label key={c.id} className="flex items-start gap-2 text-[13px]">
          <Checkbox name="criterionIds" value={c.id} />
          <span>{i + 1}. {c.text}</span>
        </label>
      ))}
    </fieldset>
  );
}

function UploadForm({ solutionId, criteria }: { solutionId: string; criteria: Criteria }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [, startTransition] = useTransition();
  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={async (e) => {
        e.preventDefault();
        const form = e.currentTarget;
        const data = new FormData(form);
        const file = data.get("file");
        if (!(file instanceof File) || !file.size) return setError("Choose a file to upload.");
        if (file.size > 25 * 1024 * 1024) return setError("Files can be at most 25 MB. Share larger files as a link.");
        setBusy(true);
        setError(null);
        try {
          const res = await fetch(`/api/solutions/${solutionId}/artifacts`, { method: "POST", body: data });
          if (!res.ok) return setError(((await res.json().catch(() => null)) as { error?: string } | null)?.error ?? "Upload failed.");
          form.reset();
          startTransition(() => router.refresh());
        } catch {
          setError("Upload failed. Check your connection and try again.");
        } finally {
          setBusy(false);
        }
      }}
    >
      <Field label="File" htmlFor="artifact-file" error={error ?? undefined} hint="Up to 25 MB per file and 100 MB per version. Executables are refused.">
        <input id="artifact-file" name="file" type="file" accept={ACCEPT_ATTRIBUTE} className="text-sm file:mr-3 file:rounded-md file:border file:border-border file:bg-panel file:px-3 file:py-1.5 file:text-sm file:font-medium hover:file:bg-surface" />
      </Field>
      <CommonFields prefix="upload" defaultFamily="CODE" />
      <ProvesCriteria criteria={criteria} />
      <div><Button type="submit" size="sm" variant="secondary" loading={busy}>Upload</Button></div>
    </form>
  );
}

function LinkOrSnippetForm({ solutionId, source, criteria }: { solutionId: string; source: "LINK" | "SNIPPET"; criteria: Criteria }) {
  const [state, action, pending] = useActionState(addArtifactAction, initialFormState);
  const e = state.fieldErrors ?? {};
  return (
    <form action={action} className="flex flex-col gap-3" key={state.ok ? state.message : "f"}>
      <FormMessage state={state.ok ? {} : { ...state, fieldErrors: undefined }} />
      <input type="hidden" name="solutionId" value={solutionId} />
      <input type="hidden" name="source" value={source} />
      {source === "LINK" ? (
        <Field label="URL" htmlFor="artifact-url" error={e.url}>
          <Input id="artifact-url" name="url" type="url" placeholder="https://github.com/…" defaultValue={state.values?.url} invalid={!!e.url} />
        </Field>
      ) : (
        <>
          <Field label="Code" htmlFor="artifact-snippet" error={e.snippet}>
            <Textarea id="artifact-snippet" name="snippet" rows={8} className="font-mono text-[13px]" defaultValue={state.values?.snippet} invalid={!!e.snippet} maxLength={L.snippet.max} />
          </Field>
          <Field label="Language" htmlFor="artifact-language" className="max-w-xs">
            <Input id="artifact-language" name="language" placeholder="e.g. python, yaml, go" defaultValue={state.values?.language} maxLength={30} />
          </Field>
        </>
      )}
      <CommonFields prefix={source.toLowerCase()} defaultFamily={source === "LINK" ? "PROJECT" : "CODE"} />
      <ProvesCriteria criteria={criteria} />
      {e.label && <p className="text-[13px] text-danger" role="alert">{e.label}</p>}
      <div><Button type="submit" size="sm" variant="secondary" loading={pending}>{source === "LINK" ? "Add link" : "Add code"}</Button></div>
    </form>
  );
}
