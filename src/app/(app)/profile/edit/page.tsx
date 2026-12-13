import type { Metadata } from "next";
import { ArrowLeft } from "lucide-react";
import { Suspense, type ReactNode } from "react";
import { AvatarForm, BasicProfileForm, TechnicalProfileForm } from "@/components/profile/profile-forms";
import { ButtonLink } from "@/components/ui/button";
import { PageHeader, SectionTitle } from "@/components/ui/page-header";
import { Skeleton } from "@/components/ui/states";
import { requireUser } from "@/modules/auth/dal";
import { avatarUrl } from "@/modules/profiles/avatar-url";
import { getEditableProfile, listTechnologyOptions } from "@/modules/profiles/queries";
import { listActiveDomains } from "@/modules/taxonomy/queries";

export const metadata: Metadata = { title: "Edit profile" };

export default function EditProfilePage() {
  return (
    <div className="flex max-w-3xl flex-col gap-10">
      <PageHeader eyebrow="Account" title="Edit profile" description="This is how other people on Techsoul see you." />
      <Suspense fallback={<Skeleton className="h-[40rem] w-full" />}>
        <EditProfile />
      </Suspense>
    </div>
  );
}

async function EditProfile() {
  const user = await requireUser("/profile/edit");
  const [data, domains, technologies] = await Promise.all([
    getEditableProfile(user.id),
    listActiveDomains(),
    listTechnologyOptions(),
  ]);
  const p = data.profile;

  return (
    <>
      <div className="-mt-6">
        <ButtonLink href={`/u/${data.username}`} variant="ghost" size="sm" className="-ml-3">
          <ArrowLeft aria-hidden /> View public profile
        </ButtonLink>
      </div>
      <Section title="Profile picture">
        <AvatarForm name={p.displayName} currentUrl={avatarUrl(p.avatarKey)} />
      </Section>
      <Section title="Basic information">
        <BasicProfileForm
          defaults={{
            displayName: p.displayName,
            headline: p.headline,
            bio: p.bio,
            location: p.location,
            websiteUrl: p.websiteUrl,
            githubUrl: p.githubUrl,
            linkedinUrl: p.linkedinUrl,
            showLocation: p.showLocation,
            showLinks: p.showLinks,
          }}
        />
      </Section>
      <Section title="Technical profile">
        <TechnicalProfileForm
          domains={domains}
          technologies={technologies}
          defaults={{
            expertiseDomainIds: data.expertiseDomainIds,
            interestDomainIds: data.interestDomainIds,
            technologyIds: data.technologyIds,
            skills: data.skills,
          }}
        />
      </Section>
    </>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-5 border-t border-border pt-8">
      <SectionTitle>{title}</SectionTitle>
      {children}
    </section>
  );
}
