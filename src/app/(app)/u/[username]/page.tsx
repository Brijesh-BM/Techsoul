import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ProfileView } from "@/components/profile/profile-view";
import { Skeleton } from "@/components/ui/states";
import { getCurrentUser } from "@/modules/auth/dal";
import { getActivitySummary, getPublicProfile } from "@/modules/profiles/queries";
import { trackRecords } from "@/modules/discovery/search";
import { getReputationProfile } from "@/modules/reputation/queries";
import { ReputationSection } from "@/components/reputation/reputation-section";
import { ReportButton } from "@/components/moderation/report-button";
import { SkillSection } from "@/components/profile/skill-section";
import { getSkillProfile } from "@/modules/skills/queries";

export const metadata: Metadata = { title: "Profile" };

/** Public profile — visible to everyone, including signed-out visitors. */
export default function PublicProfilePage({ params }: PageProps<"/u/[username]">) {
  return (
    <Suspense fallback={<ProfileSkeleton />}>
      <Profile params={params} />
    </Suspense>
  );
}

async function Profile({ params }: Pick<PageProps<"/u/[username]">, "params">) {
  const { username } = await params;
  if (username.length > 30) notFound();

  const [profile, viewer] = await Promise.all([getPublicProfile(username), getCurrentUser()]);
  if (!profile) notFound();
  const [activity, records, rep, skills] = await Promise.all([
    getActivitySummary(profile.id),
    trackRecords([profile.id]),
    getReputationProfile(profile.id),
    getSkillProfile(profile.id),
  ]);

  return <ProfileView profile={profile} activity={activity} trackRecord={records.get(profile.id)} isOwner={viewer?.id === profile.id}>
      <SkillSection skills={skills} isOwner={viewer?.id === profile.id} />
      <ReputationSection rep={rep} isOwner={viewer?.id === profile.id} />
      {viewer && viewer.id !== profile.id && <ReportButton targetType="USER" targetId={profile.id} label="Report this user" />}
    </ProfileView>;
}

function ProfileSkeleton() {
  return (
    <div className="flex flex-col gap-10">
      <div className="flex items-center gap-4">
        <Skeleton className="size-20 rounded-full" />
        <div className="flex flex-col gap-2">
          <Skeleton className="h-7 w-48" />
          <Skeleton className="h-4 w-24" />
        </div>
      </div>
      <Skeleton className="h-24 w-full" />
      <Skeleton className="h-48 w-full" />
    </div>
  );
}
