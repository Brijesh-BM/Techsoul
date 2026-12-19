import { githubEnabled } from "@/modules/github/oauth";

/** Shown only when GitHub sign-in is configured. A plain link: the route redirects to github.com. */
export function GithubButton({ label = "Continue with GitHub" }: { label?: string }) {
  if (!githubEnabled()) return null;
  return (
    <div className="mb-4 flex flex-col gap-4">
      <a href="/api/auth/github" className="inline-flex h-9 w-full items-center justify-center rounded-md border border-border text-sm font-medium hover:bg-surface">
        {label}
      </a>
      <p className="text-center text-[13px] text-muted">or use your email</p>
    </div>
  );
}
