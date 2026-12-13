import type { Metadata } from "next";
import { Award, MessagesSquare, Tags, Trophy } from "lucide-react";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense, type ReactNode } from "react";
import { age } from "@/components/discovery/problem-card";
import { formatDate } from "@/components/problems/problem-overview";
import { Avatar } from "@/components/ui/avatar";
import { Badge, Tag } from "@/components/ui/badge";
import { PageHeader } from "@/components/ui/page-header";
import { Skeleton } from "@/components/ui/states";
import { communityOverview } from "@/modules/dashboard/queries";
import { avatarUrl } from "@/modules/profiles/avatar-url";
import { COMMENT_KIND_LABELS, excerpt } from "@/modules/workspace/rules";

export const metadata: Metadata = {
  title: "Community",
  description: "Recent technical discussions, resolved problems, active topics and top contributors on Techsoul.",
};

/** Community (v1 §16.2): a view of real problem-solving activity — not a social feed. */
export default function CommunityPage() {
  return (
    <div className="flex flex-col gap-8">
      <PageHeader eyebrow="People" title="Community" description="What people are working on: open discussions, problems just resolved, busy topics and the most helpful contributors this month." />
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <Overview />
      </Suspense>
    </div>
  );
}

async function Overview() {
  await connection(); // live activity: rendered per request
  const data = await communityOverview();
  const now = new Date();
  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <div className="flex flex-col gap-8">
        <Block title="Recent discussions" icon={MessagesSquare}>
          {data.discussions.length === 0 ? (
            <p className="text-sm text-muted">No discussions yet.</p>
          ) : (
            <ul className="flex flex-col divide-y divide-border rounded-lg border border-border">
              {data.discussions.map((d) => {
                const name = d.author.profile?.displayName ?? d.author.username;
                return (
                  <li key={d.id} className="flex flex-col gap-1 px-4 py-3">
                    <Link href={`/problems/${d.problem.id}?tab=discussion#comment-${d.id}`} className="text-sm hover:underline">“{excerpt(d.body, 140)}”</Link>
                    <p className="flex flex-wrap items-center gap-2 text-xs text-muted">
                      {d.kind !== "COMMENT" && <Badge>{COMMENT_KIND_LABELS[d.kind]}</Badge>}
                      <span>{name}</span>· on <Link href={`/problems/${d.problem.id}`} className="font-medium text-foreground hover:underline">{d.problem.title}</Link>
                      · {age(d.createdAt, now)}{d._count.replies > 0 && ` · ${d._count.replies} ${d._count.replies === 1 ? "reply" : "replies"}`}
                    </p>
                  </li>
                );
              })}
            </ul>
          )}
        </Block>

        <Block title="Recently resolved" icon={Award}>
          {data.resolved.length === 0 ? (
            <p className="text-sm text-muted">No problems resolved yet.</p>
          ) : (
            <ul className="flex flex-col divide-y divide-border rounded-lg border border-border">
              {data.resolved.map((p) => {
                const solver = p.solutions[0]?.solver;
                return (
                  <li key={p.id} className="flex flex-col gap-1 px-4 py-3">
                    <Link href={`/problems/${p.id}`} className="text-sm font-medium hover:underline">{p.title}</Link>
                    <p className="text-xs text-muted">
                      {p.domain.name}
                      {solver && <> · solved by <Link href={`/u/${solver.username}`} className="font-medium text-foreground hover:underline">{solver.profile?.displayName ?? solver.username}</Link></>}
                      {p.resolvedAt && <> · {formatDate(p.resolvedAt)}</>}
                    </p>
                  </li>
                );
              })}
            </ul>
          )}
        </Block>
      </div>

      <aside className="flex flex-col gap-8">
        <Block title="Active topics" icon={Tags}>
          {data.topics.length === 0 ? (
            <p className="text-sm text-muted">Topics appear as problems are posted.</p>
          ) : (
            <ul className="flex flex-wrap gap-1.5">
              {data.topics.map((t) => (
                <li key={t.slug}>
                  <Link href={`/explore?tech=${t.slug}&status=all`} className="inline-flex items-center gap-1 hover:opacity-80">
                    <Tag>{t.name}</Tag><span className="text-xs text-muted">{t.problems}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Block>

        <Block title="Top contributors · 30 days" icon={Trophy}>
          {data.contributors.length === 0 ? (
            <p className="text-sm text-muted">Earn reputation by having solutions accepted, receiving honorable mentions and writing clarifications.</p>
          ) : (
            <ol className="flex flex-col gap-2">
              {data.contributors.map((c, i) => {
                const name = c.profile?.displayName ?? c.username;
                return (
                  <li key={c.id} className="flex items-center gap-2.5 text-sm">
                    <span className="w-4 text-right font-mono text-xs text-muted">{i + 1}</span>
                    <Avatar name={name} src={avatarUrl(c.profile?.avatarKey)} size="sm" />
                    <Link href={`/u/${c.username}`} className="min-w-0 flex-1 truncate font-medium hover:underline">{name}</Link>
                    <span className="text-xs text-muted tabular-nums">+{c.points}</span>
                  </li>
                );
              })}
            </ol>
          )}
        </Block>
      </aside>
    </div>
  );
}

function Block({ title, icon: Icon, children }: { title: string; icon: typeof Award; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="flex items-center gap-2 text-base font-semibold"><Icon className="size-4 text-muted" aria-hidden /> {title}</h2>
      {children}
    </section>
  );
}
