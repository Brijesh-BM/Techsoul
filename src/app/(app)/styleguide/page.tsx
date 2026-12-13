import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { FileQuestion, Plus } from "lucide-react";
import type { ReactNode } from "react";
import { Avatar } from "@/components/ui/avatar";
import { Badge, Tag } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox, Field, Input, Select, Textarea } from "@/components/ui/form";
import { PageHeader, SectionTitle } from "@/components/ui/page-header";
import { Spinner } from "@/components/ui/spinner";
import { Alert, EmptyState, Skeleton } from "@/components/ui/states";
import {
  ProblemStatusBadge,
  SolutionStatusBadge,
  problemStatuses,
  solutionStatuses,
} from "@/components/ui/status-badge";
import { Tabs } from "@/components/ui/tabs";
import { LifecycleTrack } from "@/components/solutions/lifecycle-track";
import { DialogDemo } from "./dialog-demo";

export const metadata: Metadata = { title: "Design system" };

const palette = [
  ["background", "bg-background", "#FFFFFF"],
  ["foreground", "bg-foreground", "#171717"],
  ["muted", "bg-muted", "#737373"],
  ["border", "bg-border", "#E5E5E5"],
  ["surface", "bg-surface", "#F7F7F7"],
  ["accent-surface", "bg-accent-surface", "#F0F7F1"],
  ["accent", "bg-accent", "#527D5B"],
  ["success", "bg-success", "#3F7650"],
] as const;

/** Living reference for the design system (v1 §21). Available in development only. */
export default function StyleguidePage() {
  if (process.env.NODE_ENV === "production") notFound();

  return (
    <div className="flex flex-col gap-12">
      <PageHeader
        title="Design system"
        description="Every shared component in one place. Build new screens from these — never restyle them per page."
      />

      <Section title="Color">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {palette.map(([name, cls, hex]) => (
            <div key={name} className="flex flex-col gap-2">
              <div className={`h-14 rounded-md border border-border ${cls}`} />
              <div className="text-sm font-medium">{name}</div>
              <div className="font-mono text-xs text-muted">{hex}</div>
            </div>
          ))}
        </div>
      </Section>

      <Section title="Typography">
        <div className="flex flex-col gap-3">
          <p className="text-2xl font-semibold tracking-tight">Page title — 24/semibold</p>
          <p className="text-base font-semibold">Section title — 16/semibold</p>
          <p className="text-[15px] font-semibold">Card title — 15/semibold</p>
          <p className="text-sm leading-relaxed">Body text — 14/regular. Calm, readable and generous line height.</p>
          <p className="text-xs text-muted">Supporting metadata — 12/muted · posted 2 days ago</p>
          <code className="w-fit rounded-sm bg-surface px-1.5 py-0.5 text-[13px]">train_yolo.py --epochs 100</code>
        </div>
      </Section>

      <Section title="Buttons">
        <div className="flex flex-wrap items-center gap-3">
          <Button>
            <Plus aria-hidden />
            Post a Problem
          </Button>
          <Button variant="secondary">Secondary</Button>
          <Button variant="ghost">Ghost</Button>
          <Button variant="accent">Accept solution</Button>
          <Button variant="danger">Reject</Button>
          <Button loading>Saving</Button>
          <Button disabled>Disabled</Button>
          <Button size="sm" variant="secondary">
            Small
          </Button>
          <Button size="lg">Large</Button>
        </div>
      </Section>

      <Section title="Form controls">
        <div className="grid max-w-2xl gap-5 sm:grid-cols-2">
          <Field label="Problem title" htmlFor="sg-title" hint="15–150 characters." required>
            <Input id="sg-title" placeholder="YOLOv8 misses small objects at night" />
          </Field>
          <Field label="Problem type" htmlFor="sg-type" required>
            <Select id="sg-type" defaultValue="">
              <option value="" disabled>
                Choose a type
              </option>
              <option>Bug / Error</option>
              <option>Optimization</option>
              <option>AI / Machine Learning</option>
            </Select>
          </Field>
          <Field label="Estimated effort" htmlFor="sg-effort" error="Choose an estimated effort.">
            <Input id="sg-effort" invalid placeholder="—" />
          </Field>
          <Field label="Disabled" htmlFor="sg-disabled">
            <Input id="sg-disabled" disabled value="Not editable" readOnly />
          </Field>
          <Field label="What have you already tried?" htmlFor="sg-tried" className="sm:col-span-2">
            <Textarea id="sg-tried" placeholder="Raised input size to 1280, added mosaic augmentation…" />
          </Field>
          <label className="flex items-center gap-2 text-sm">
            <Checkbox defaultChecked /> I confirm testing on this target is authorized
          </label>
        </div>
      </Section>

      <Section title="Badges, tags and statuses">
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap gap-2">
            <Badge>Intermediate</Badge>
            <Badge tone="outline">Early access</Badge>
            <Badge tone="accent">Accepted</Badge>
            <Badge tone="dark">Featured</Badge>
            <Badge tone="warning">Awaiting creator response</Badge>
            <Badge tone="danger">Flagged</Badge>
          </div>
          <div className="flex flex-wrap gap-2">
            <Tag>python</Tag>
            <Tag>pytorch</Tag>
            <Tag>yolo</Tag>
            <Tag>esp32</Tag>
            <Tag>docker</Tag>
          </div>
          <div className="flex flex-wrap gap-2">
            {problemStatuses.map((s) => (
              <ProblemStatusBadge key={s} status={s} />
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            {solutionStatuses.map((s) => (
              <SolutionStatusBadge key={s} status={s} />
            ))}
          </div>
        </div>
      </Section>

      <Section title="Card">
        <Card className="max-w-xl">
          <CardHeader>
            <div className="flex items-center justify-between gap-3">
              <CardTitle>Improve small-object recall in night footage</CardTitle>
              <ProblemStatusBadge status="OPEN" />
            </div>
            <CardDescription>
              Detection recall drops to 0.41 for objects under 32px in low light. Target ≥ 0.70 without
              exceeding 25 ms inference on a Jetson Orin.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            <Tag>pytorch</Tag>
            <Tag>yolo</Tag>
            <Tag>cuda</Tag>
          </CardContent>
          <CardFooter className="justify-between text-xs text-muted">
            <span className="flex items-center gap-2">
              <Avatar name="Asha Rao" size="sm" /> Asha Rao · 2 days ago
            </span>
            <span>4 working · 1 solution</span>
          </CardFooter>
        </Card>
      </Section>

      <Section title="Avatars">
        <div className="flex items-center gap-3">
          <Avatar name="Asha Rao" size="sm" />
          <Avatar name="Asha Rao" />
          <Avatar name="Liang Wei" size="lg" />
          <Avatar name="Techsoul" size="xl" />
        </div>
      </Section>

      <Section title="Tabs">
        <Tabs
          label="Workspace sections"
          items={[
            { id: "overview", label: "Overview", content: <p className="text-sm text-muted">Problem details.</p> },
            { id: "solutions", label: "Solutions", count: 3, content: <p className="text-sm text-muted">Submitted solutions.</p> },
            { id: "discussion", label: "Discussion", count: 12, content: <p className="text-sm text-muted">Questions and clarifications.</p> },
            { id: "resources", label: "Resources", content: <p className="text-sm text-muted">Creator resources.</p> },
            { id: "activity", label: "Activity", content: <p className="text-sm text-muted">Timeline.</p> },
          ]}
        />
      </Section>

      <Section title="Dialog">
        <DialogDemo />
      </Section>

      <Section title="Feedback states">
        <div className="flex max-w-2xl flex-col gap-3">
          <Alert title="Requirements updated after submissions">
            Solutions are reviewed against the requirement version they were submitted under.
          </Alert>
          <Alert tone="success" title="Solution accepted">
            The problem is now resolved.
          </Alert>
          <Alert tone="warning" title="Possible secret detected">
            Line 14 looks like an API key. Remove it before publishing.
          </Alert>
          <Alert tone="error" title="Upload failed">
            Executable files are not allowed.
          </Alert>
        </div>
      </Section>

      <Section title="Solution lifecycle track">
        <div className="grid gap-x-10 gap-y-6 rounded-lg border border-border p-5 md:grid-cols-2">
          {([null, "DRAFT", "SUBMITTED", "UNDER_REVIEW", "CHANGES_REQUESTED", "REVISED", "ACCEPTED", "REJECTED", "NOT_SELECTED", "WITHDRAWN"] as const).map((s) => (
            <div key={s ?? "joined"} className="flex flex-col gap-2">
              <span className="font-mono text-[11px] text-muted">{s ?? "joined, no solution"}</span>
              <LifecycleTrack status={s} />
            </div>
          ))}
        </div>
      </Section>

      <Section title="Loading and empty states">
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="flex flex-col gap-3 rounded-lg border border-border p-5">
            <div className="flex items-center gap-2 text-sm text-muted">
              <Spinner size="sm" /> Loading problems…
            </div>
            <Skeleton className="h-5 w-2/3" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-5/6" />
          </div>
          <EmptyState
            icon={FileQuestion}
            title="No solutions yet"
            description="Be the first to submit one. Solutions stay private to the creator until the problem is resolved."
            action={<Button size="sm">Start working</Button>}
          />
        </div>
      </Section>
    </div>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-4 border-t border-border pt-8">
      <SectionTitle>{title}</SectionTitle>
      {children}
    </section>
  );
}
