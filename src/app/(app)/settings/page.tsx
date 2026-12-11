import type { Metadata } from "next";
import { Suspense, type ReactNode } from "react";
import { ChangePasswordForm, LogoutOthersForm, ResendVerificationForm } from "@/components/settings/settings-forms";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PageHeader, SectionTitle } from "@/components/ui/page-header";
import { Alert, Skeleton } from "@/components/ui/states";
import { logoutAction } from "@/modules/auth/actions";
import { requireUser } from "@/modules/auth/dal";
import { countOtherSessions } from "@/modules/auth/session";
import { emailNotificationsEnabled } from "@/modules/notifications/queries";
import { EmailPreferenceForm } from "@/components/settings/email-preference-form";

export const metadata: Metadata = { title: "Settings" };

export default function SettingsPage({ searchParams }: PageProps<"/settings">) {
  return (
    <div className="flex max-w-3xl flex-col gap-10">
      <PageHeader title="Settings" description="Your account, security and sessions." />
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <Settings searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Settings({ searchParams }: Pick<PageProps<"/settings">, "searchParams">) {
  const [user, params] = await Promise.all([requireUser("/settings"), searchParams]);
  const [otherSessions, prefs] = await Promise.all([
    countOtherSessions(user.id, user.sessionId),
    emailNotificationsEnabled(user.id),
  ]);

  return (
    <>
      {params.verify === "required" && !user.emailVerified && (
        <Alert tone="warning" title="Verify your email to continue">
          That action needs a verified email address. Check your inbox or resend the link below.
        </Alert>
      )}

      <Section title="Email">
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-sm">{user.email}</span>
          {user.emailVerified ? <Badge tone="accent">Verified</Badge> : <Badge tone="warning">Not verified</Badge>}
        </div>
        {!user.emailVerified && (
          <>
            <p className="text-sm text-muted">
              Verify your email to post problems, comment and submit solutions. The link is valid for 24 hours.
            </p>
            <ResendVerificationForm />
          </>
        )}
      </Section>

      <Section title="Notifications">
        <EmailPreferenceForm enabled={prefs} />
      </Section>

      <Section title="Password">
        <ChangePasswordForm />
      </Section>

      <Section title="Sessions">
        <LogoutOthersForm otherSessions={otherSessions} />
        <form action={logoutAction}>
          <Button type="submit" variant="ghost" size="sm" className="-ml-3">
            Log out of this device
          </Button>
        </form>
      </Section>

      <Section title="Delete account">
        <p className="text-sm text-muted">
          Account deletion and personal-data export arrive with the administration phase (Phase 8).
        </p>
      </Section>
    </>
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
