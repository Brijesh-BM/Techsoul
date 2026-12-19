"use client";

import { Check, Copy } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";

/** Shows the live embeddable SVG Proof-of-Skill badge and a one-click Markdown copy snippet. */
export function BadgeEmbed({ username, appUrl }: { username: string; appUrl: string }) {
  const [copied, setCopied] = useState(false);
  const base = appUrl.replace(/\/$/, "");
  const badgeUrl = `${base}/api/badges/${encodeURIComponent(username)}`;
  const profileUrl = `${base}/u/${encodeURIComponent(username)}`;
  const markdown = `[![Techsoul Verified](${badgeUrl})](${profileUrl})`;

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(markdown);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="flex flex-col gap-3 border border-border bg-surface p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-col gap-1">
          <p className="text-sm font-medium">Embeddable Proof-of-Skill badge</p>
          <p className="text-xs text-muted">Add your live verified solve count to your GitHub README, LinkedIn, or personal site.</p>
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={`/api/badges/${encodeURIComponent(username)}`}
          alt={`Techsoul badge for ${username}`}
          height={22}
          className="h-[22px] w-auto shrink-0"
        />
      </div>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <code className="min-w-0 flex-1 overflow-x-auto border border-border bg-panel px-2.5 py-1.5 font-mono text-xs whitespace-nowrap">
          {markdown}
        </code>
        <Button type="button" variant="secondary" size="sm" onClick={handleCopy} className="shrink-0">
          {copied ? <Check aria-hidden /> : <Copy aria-hidden />}
          {copied ? "Copied" : "Copy Markdown"}
        </Button>
      </div>
    </div>
  );
}
