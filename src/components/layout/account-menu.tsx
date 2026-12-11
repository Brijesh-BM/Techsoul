import { LogOut, Settings, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { Avatar } from "@/components/ui/avatar";
import { ButtonLink } from "@/components/ui/button";
import { Alert } from "@/components/ui/states";
import { logoutAction } from "@/modules/auth/actions";
import { getCurrentUser } from "@/modules/auth/dal";
import { avatarUrl } from "@/modules/profiles/avatar-url";
import { unreadCount } from "@/modules/notifications/queries";

/** Sidebar footer: the signed-in user with Settings / Log out, or Log in / Sign up. Render inside <Suspense>. */
export async function SidebarAccount() {
  const user = await getCurrentUser();
  if (!user) {
    return (
      <div className="flex flex-col gap-2 px-1">
        <ButtonLink href="/signup" size="sm">Sign up</ButtonLink>
        <ButtonLink href="/login" size="sm" variant="secondary">Log in</ButtonLink>
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-1 border-t border-border pt-3">
      <Link
        href={`/u/${user.username}`}
        className="flex items-center gap-2.5 rounded-md px-2 py-1.5 hover:bg-surface"
      >
        <Avatar name={user.displayName} src={avatarUrl(user.avatarKey)} size="md" />
        <span className="flex min-w-0 flex-col">
          <span className="truncate text-sm font-medium">{user.displayName}</span>
          <span className="truncate font-mono text-xs text-muted">@{user.username}</span>
        </span>
      </Link>
      {(user.role === "MODERATOR" || user.role === "ADMIN") && (
        <Link href="/moderation" className="flex items-center gap-3 rounded-md px-3 py-1.5 text-sm text-muted hover:bg-surface hover:text-foreground">
          <ShieldCheck className="size-4 text-subtle" aria-hidden /> Moderation
        </Link>
      )}
      <Link href="/settings" className="flex items-center gap-3 rounded-md px-3 py-1.5 text-sm text-muted hover:bg-surface hover:text-foreground">
        <Settings className="size-4 text-subtle" aria-hidden /> Settings
      </Link>
      <form action={logoutAction}>
        <button type="submit" className="flex w-full items-center gap-3 rounded-md px-3 py-1.5 text-sm text-muted hover:bg-surface hover:text-foreground">
          <LogOut className="size-4 text-subtle" aria-hidden /> Log out
        </button>
      </form>
    </div>
  );
}

/** Compact account entry for the mobile top bar. Render inside <Suspense>. */
export async function MobileAccount() {
  const user = await getCurrentUser();
  if (!user) return <ButtonLink href="/login" size="sm" variant="secondary">Log in</ButtonLink>;
  return (
    <Link href={`/u/${user.username}`} aria-label="Your profile" className="rounded-full">
      <Avatar name={user.displayName} src={avatarUrl(user.avatarKey)} size="md" />
    </Link>
  );
}

/** Reminder for signed-in users whose email isn't verified yet (trust level 0, Blueprint E.8). */
export async function VerifyEmailBanner() {
  const user = await getCurrentUser();
  if (!user || user.emailVerified) return null;
  return (
    <Alert tone="warning" className="mb-6" title="Verify your email">
      We sent a link to {user.email}. Verified accounts can post problems, comment and submit solutions.{" "}
      <Link href="/settings" className="font-medium underline underline-offset-2">Resend link</Link>
    </Alert>
  );
}

/** Unread notification count for the navigation (v1 §15). Render inside <Suspense>. */
export async function UnreadBadge() {
  const user = await getCurrentUser();
  if (!user) return null;
  const count = await unreadCount(user.id);
  if (!count) return null;
  return (
    <span className="rounded-full bg-foreground px-1.5 text-[11px] leading-5 font-medium text-white tabular-nums" aria-label={`${count} unread`}>
      {count > 99 ? "99+" : count}
    </span>
  );
}
