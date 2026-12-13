import { TrackRecordChip } from "@/components/discovery/track-record-chip";
import type { TrackRecord } from "@/modules/discovery/track-record";
import { Briefcase, CalendarDays, CodeXml, Gift, Globe, MapPin, Pencil } from "lucide-react";
import type { ReactNode } from "react";
import { TaxonomyIcon } from "@/components/ui/taxonomy-icon";
import { Avatar } from "@/components/ui/avatar";
import { Badge, Tag } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { SectionTitle } from "@/components/ui/page-header";
import { avatarUrl } from "@/modules/profiles/avatar-url";
import type { PublicProfile } from "@/modules/profiles/queries";

const KIND_LABELS: Record<string, string> = {
  LANGUAGE: "Languages",
  FRAMEWORK: "Frameworks",
  LIBRARY: "Libraries",
  DATABASE: "Databases",
  PLATFORM: "Platforms",
  TOOL: "Tools",
  HARDWARE: "Hardware",
  MODEL: "Models",
  OTHER: "Other",
};

type Activity = {
  problemsCreated: number;
  solutionsSubmitted: number;
  acceptedSolutions: number;
  discussionReplies: number;
};

function hostLabel(url: string) {
  try {
    const u = new URL(url);
    return (u.hostname.replace(/^www\./, "") + u.pathname).replace(/\/$/, "");
  } catch {
    return url;
  }
}

/** Public profile (v1 §4.2): basic info, technical info, platform activity and the Reward placeholder. */
export function ProfileView({
  profile,
  activity,
  trackRecord,
  isOwner,
  children,
}: {
  /** Extra sections after Platform activity (reputation and portfolio). */
  children?: ReactNode;
  profile: PublicProfile;
  activity: Activity;
  /** Creator track record (Blueprint C2); absent until the user has published a problem. */
  trackRecord?: TrackRecord;
  isOwner: boolean;
}) {
  const memberSince = new Intl.DateTimeFormat("en", { month: "long", year: "numeric" }).format(profile.memberSince);
  const techGroups = Object.entries(
    profile.technologies.reduce<Record<string, string[]>>((acc, t) => {
      (acc[t.kind] ??= []).push(t.name);
      return acc;
    }, {}),
  ).sort(([a], [b]) => Object.keys(KIND_LABELS).indexOf(a) - Object.keys(KIND_LABELS).indexOf(b));
  const hasTechnical =
    profile.expertise.length + profile.technologies.length + profile.skills.length + profile.interests.length > 0 ||
    Boolean(profile.bio);
  const links = [
    profile.links.website && { href: profile.links.website, icon: Globe },
    profile.links.github && { href: profile.links.github, icon: CodeXml },
    profile.links.linkedin && { href: profile.links.linkedin, icon: Briefcase },
  ].filter(Boolean) as { href: string; icon: typeof Globe }[];

  return (
    <div className="flex flex-col gap-10">
      {/* Header */}
      <header className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
          <Avatar name={profile.displayName} src={avatarUrl(profile.avatarKey)} size="xl" />
          <div className="flex flex-col gap-1">
            <h1 className="text-2xl font-semibold tracking-tight">{profile.displayName}</h1>
            <p className="font-mono text-sm text-muted">@{profile.username}</p>
            {profile.headline && <p className="mt-1 max-w-xl text-[15px] leading-relaxed">{profile.headline}</p>}
            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm text-muted">
              {profile.location && (
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="size-3.5" aria-hidden /> {profile.location}
                </span>
              )}
              <span className="inline-flex items-center gap-1.5">
                <CalendarDays className="size-3.5" aria-hidden /> Member since {memberSince}
              </span>
              {links.map(({ href, icon: Icon }) => (
                <a
                  key={href}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer nofollow ugc"
                  className="inline-flex items-center gap-1.5 hover:text-foreground"
                >
                  <Icon className="size-3.5" aria-hidden /> {hostLabel(href)}
                </a>
              ))}
            </div>
          </div>
        </div>
        {isOwner && (
          <ButtonLink href="/profile/edit" variant="secondary">
            <Pencil aria-hidden /> Edit profile
          </ButtonLink>
        )}
      </header>

      {/* Platform activity */}
      <section aria-labelledby="activity" className="flex flex-col gap-4">
        <SectionTitle><span id="activity">Platform activity</span></SectionTitle>
        <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-border bg-border sm:grid-cols-4">
          <Stat label="Problems created" value={activity.problemsCreated} />
          <Stat label="Solutions submitted" value={activity.solutionsSubmitted} />
          <Stat label="Accepted solutions" value={activity.acceptedSolutions} accent />
          <Stat label="Discussion replies" value={activity.discussionReplies} />
        </dl>
        {trackRecord && (
          <p className="flex flex-wrap items-center gap-2 text-[13px] text-muted">
            As a problem creator: <TrackRecordChip record={trackRecord} /> <span>{trackRecord.detail}.</span>
          </p>
        )}
      </section>

      {children}

      {/* Technical information */}
      <section aria-labelledby="technical" className="flex flex-col gap-5">
        <SectionTitle><span id="technical">Technical profile</span></SectionTitle>
        {!hasTechnical ? (
          <p className="rounded-lg border border-dashed border-border px-5 py-8 text-center text-sm text-muted">
            {isOwner ? "Add your domains, technologies and skills so others know what you work on." : "No technical details yet."}
          </p>
        ) : (
          <div className="grid gap-x-10 gap-y-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
            {profile.expertise.length > 0 && (
              <Block title="Domains">
                <ul className="flex flex-col gap-2">
                  {profile.expertise.map((d) => (
                    <li key={d.id} className="flex items-center gap-2.5 text-sm">
                      <TaxonomyIcon name={d.icon} className="size-4 text-muted" /> {d.name}
                    </li>
                  ))}
                </ul>
              </Block>
            )}
            {techGroups.length > 0 && (
              <Block title="Technologies">
                <div className="flex flex-col gap-3">
                  {techGroups.map(([kind, names]) => (
                    <div key={kind} className="flex flex-col gap-1.5">
                      <p className="text-xs text-muted">{KIND_LABELS[kind] ?? kind}</p>
                      <div className="flex flex-wrap gap-1.5">
                        {names.map((n) => <Tag key={n}>{n}</Tag>)}
                      </div>
                    </div>
                  ))}
                </div>
              </Block>
            )}
            {profile.skills.length > 0 && (
              <Block title="Skills">
                <div className="flex flex-wrap gap-1.5">
                  {profile.skills.map((s) => <Badge key={s}>{s}</Badge>)}
                </div>
              </Block>
            )}
            {profile.interests.length > 0 && (
              <Block title="Areas of interest">
                <div className="flex flex-wrap gap-1.5">
                  {profile.interests.map((d) => <Badge key={d.id} tone="outline">{d.name}</Badge>)}
                </div>
              </Block>
            )}
            {profile.bio && (
              <Block title="Experience" className="lg:col-span-2">
                <p className="max-w-prose text-sm leading-relaxed whitespace-pre-line">{profile.bio}</p>
              </Block>
            )}
          </div>
        )}
      </section>

      {/* Reward — placeholder only (v1 §4.2, rules 15–16) */}
      <section aria-labelledby="reward" className="flex flex-col gap-4">
        <div className="flex items-center gap-2">
          <SectionTitle><span id="reward">Reward</span></SectionTitle>
          <Badge tone="outline">Future feature</Badge>
        </div>
        <div className="flex items-center gap-4 rounded-lg border border-dashed border-border p-5">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-md bg-surface text-muted">
            <Gift className="size-5" aria-hidden />
          </div>
          <div>
            <p className="text-sm font-medium">Rewards are coming later</p>
            <p className="text-sm text-muted">
              Rewards for accepted solutions will appear here in a future release. Nothing to set up today.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}

function Stat({ label, value, accent }: { label: string; value: number; accent?: boolean }) {
  return (
    <div className="flex flex-col gap-1 bg-panel p-4">
      <dt className="text-xs text-muted">{label}</dt>
      <dd className={accent && value > 0 ? "text-2xl font-semibold text-success" : "text-2xl font-semibold"}>{value}</dd>
    </div>
  );
}

function Block({ title, children, className }: { title: string; children: ReactNode; className?: string }) {
  return (
    <div className={className}>
      <h3 className="mb-2.5 text-sm font-medium text-muted">{title}</h3>
      {children}
    </div>
  );
}
