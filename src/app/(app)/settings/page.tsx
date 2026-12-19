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
import { DeleteAccountForm } from "@/components/settings/delete-account-form";
import { SetPasswordLinkForm } from "@/components/auth/github";
import { disconnectGithubAction } from "@/modules/auth/github-actions";
import { GITHUB_MESSAGES } from "@/modules/auth/github-messages";
import { githubEnabled } from "@/modules/github/oauth";
import { getSignInMethods } from "@/modules/auth/sign-in-methods";

export const metadata: Metadata = { title: "Settings" };

export default function SettingsPage({ searchParams }: PageProps<"/settings">) {
  return (
    <div className="flex max-w-3xl flex-col gap-10">
      <PageHeader eyebrow="Account" title="Settings" description="Your account, security and sessions." />
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <Settings searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Settings({ searchParams }: Pick<PageProps<"/settings">, "searchParams">) {
  const [user, params] = await Promise.all([requireUser("/settings"), searchParams]);
  const [otherSessions, prefs, signIn] = await Promise.all([
    countOtherSessions(user.id, user.sessionId),
    emailNotificationsEnabled(user.id),
    getSignInMethods(user.id),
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

      {(githubEnabled() || signIn.githubLogin) && (
        <Section title="GitHub">
          {params.github === "connected" && <Alert tone="success">GitHub connected.</Alert>}
          {typeof params.github === "string" && GITHUB_MESSAGES[params.github] && <Alert tone="warning">{GITHUB_MESSAGES[params.github]}</Alert>}
          {signIn.githubLogin ? (
            <>
              <p className="text-sm">
                Connected as <strong>{signIn.githubLogin}</strong>. You can log in with GitHub.
              </p>
              {signIn.passwordSet ? (
                <form action={disconnectGithubAction}>
                  <Button type="submit" variant="secondary" size="sm">Disconnect GitHub</Button>
                </form>
              ) : (
                <p className="text-[13px] text-muted">Set a password before disconnecting, so you can still log in.</p>
              )}
            </>
          ) : !user.emailVerified ? (
            <p className="text-sm text-muted">Verify your email to connect GitHub.</p>
          ) : (
            <div>
              <a href="/api/auth/github" className="inline-flex h-8 items-center rounded-md border border-border px-3 text-sm font-medium hover:bg-surface">
                Connect GitHub
              </a>
            </div>
          )}
        </Section>
      )}

      <Section title="Password">
        {signIn.passwordSet ? (
          <ChangePasswordForm />
        ) : (
          <>
            <p className="text-sm text-muted">You signed up with GitHub and haven’t set a password.</p>
            <SetPasswordLinkForm />
          </>
        )}
      </Section>

      <Section title="Sessions">
        <LogoutOthersForm otherSessions={otherSessions} />
        <form action={logoutAction}>
          <Button type="submit" variant="ghost" size="sm" className="-ml-3">
            Log out of this device
          </Button>
        </form>
      </Section>

      <Section title="Your data">
        <p className="text-sm text-muted">Download everything Techsoul stores about you as a JSON file, including drafts and private content.</p>
        <div>
          <a href="/api/me/export" className="inline-flex h-8 items-center rounded-md border border-border px-3 text-sm font-medium hover:bg-surface" download>
            Download my data
          </a>
        </div>
        <DeleteAccountForm username={signIn.passwordSet ? null : user.username} />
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
