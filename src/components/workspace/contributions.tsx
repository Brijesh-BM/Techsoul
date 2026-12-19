"use client";

import { ExternalLink, ThumbsUp } from "lucide-react";
import Link from "next/link";
import { useActionState } from "react";
import { FormMessage, initialFormState } from "@/components/forms/form-message";
import { ReportButton } from "@/components/moderation/report-button";
import { Markdown } from "@/components/problems/markdown";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import { addContributionAction, markContributionUsefulAction } from "@/modules/contributions/actions";
import type { ContributionItem } from "@/modules/contributions/queries";
import { CONTRIBUTION_KINDS, CONTRIBUTION_LIMITS as L, USEFUL_CONTRIBUTION_POINTS } from "@/modules/contributions/rules";

const fmt = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

/** The investigation: partial findings, visible to everyone so people can build on each other. */
export function Contributions({
  problemId,
  items,
  viewer,
  isCreator,
  open,
}: {
  problemId: string;
  items: ContributionItem[];
  viewer: { id: string; verified: boolean } | null;
  isCreator: boolean;
  open: boolean;
}) {
  return (
    <div className="flex flex-col gap-5 pt-6">
      <p className="text-[13px] text-muted">
        Found the cause, a way to reproduce it, part of a fix or a useful test? Share it here. Contributions are public; full solutions
        stay private. When the creator marks one useful, its author earns {USEFUL_CONTRIBUTION_POINTS} reputation.
      </p>
      {items.length === 0 ? (
        <p className="py-6 text-center text-sm text-muted">No contributions yet.</p>
      ) : (
        <ol className="flex flex-col gap-3" aria-label="Contributions">
          {items.map((c) => (
            <li key={c.id} className="flex flex-col gap-2 rounded-md border border-border p-4">
              <div className="flex flex-wrap items-center gap-2 text-[13px] text-muted">
                <Badge tone="outline">{CONTRIBUTION_KINDS[c.kind]}</Badge>
                {c.usefulAt && <Badge tone="accent">Marked useful</Badge>}
                <Link href={`/u/${c.author.username}`} className="font-medium text-foreground hover:underline">
                  {c.author.profile?.displayName ?? c.author.username}
                </Link>
                <span>{fmt.format(c.createdAt)}</span>
              </div>
              <h3 className="text-sm font-semibold">{c.title}</h3>
              <Markdown>{c.body}</Markdown>
              {c.url && (
                <a href={c.url} target="_blank" rel="nofollow noopener noreferrer ugc" className="inline-flex items-center gap-1.5 self-start text-[13px] font-medium hover:underline">
                  <ExternalLink className="size-3.5" aria-hidden /> Open link
                </a>
              )}
              <div className="flex flex-wrap items-center gap-3">
                {isCreator && !c.usefulAt && viewer?.id !== c.authorId && <UsefulButton contributionId={c.id} />}
                {viewer && viewer.id !== c.authorId && <ReportButton targetType="CONTRIBUTION" targetId={c.id} />}
              </div>
            </li>
          ))}
        </ol>
      )}
      {!open ? (
        <p className="text-[13px] text-muted">This problem is no longer taking contributions.</p>
      ) : viewer?.verified ? (
        <ContributionForm problemId={problemId} />
      ) : (
        <p className="text-[13px] text-muted">
          <Link href={`/login?next=/problems/${problemId}`} className="font-medium underline underline-offset-2">Sign in</Link> with a verified account to contribute.
        </p>
      )}
    </div>
  );
}

function UsefulButton({ contributionId }: { contributionId: string }) {
  const [state, action, pending] = useActionState(markContributionUsefulAction, initialFormState);
  return (
    <form action={action} className="flex items-center gap-2">
      <input type="hidden" name="contributionId" value={contributionId} />
      <Button type="submit" size="sm" variant="secondary" loading={pending}>
        <ThumbsUp aria-hidden /> Mark useful
      </Button>
      {state.message && !state.ok && <span className="text-[13px] text-danger">{state.message}</span>}
    </form>
  );
}

function ContributionForm({ problemId }: { problemId: string }) {
  const [state, action, pending] = useActionState(addContributionAction, initialFormState);
  const e = state.fieldErrors ?? {};
  const v = state.values ?? {};
  return (
    <form action={action} className="flex flex-col gap-3 rounded-md border border-border p-4" key={state.ok ? "sent" : "editing"}>
      <FormMessage state={{ ...state, fieldErrors: undefined }} />
      <input type="hidden" name="problemId" value={problemId} />
      <div className="grid gap-3 sm:grid-cols-[12rem_1fr]">
        <Field label="Kind" htmlFor="contribution-kind" error={e.kind}>
          <Select id="contribution-kind" name="kind" defaultValue={v.kind ?? "FINDING"}>
            {Object.entries(CONTRIBUTION_KINDS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </Select>
        </Field>
        <Field label="Title" htmlFor="contribution-title" error={e.title}>
          <Input id="contribution-title" name="title" maxLength={L.title.max} defaultValue={v.title} invalid={!!e.title} />
        </Field>
      </div>
      <Field label="Details" htmlFor="contribution-body" error={e.body} hint="What you found and how someone else can check it. Markdown works.">
        <Textarea id="contribution-body" name="body" rows={5} maxLength={L.body.max} defaultValue={v.body} invalid={!!e.body} />
      </Field>
      <Field label="Link (optional)" htmlFor="contribution-url" error={e.url}>
        <Input id="contribution-url" name="url" type="url" maxLength={L.url} defaultValue={v.url} invalid={!!e.url} placeholder="https://github.com/…" />
      </Field>
      <div><Button type="submit" size="sm" loading={pending}>Share contribution</Button></div>
    </form>
  );
}
