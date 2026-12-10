import type { ReactNode } from "react";
import { Alert } from "@/components/ui/states";

/** Layout for legal pages while the final text is being prepared (Blueprint C12). */
export function LegalDraft({ title, children }: { title: string; children: ReactNode }) {
  return (
    <article className="mx-auto flex max-w-prose flex-col gap-6 px-4 py-16 sm:px-6">
      <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
      <Alert tone="warning" title="Draft">
        This is a working summary for the early build. The final, lawyer-reviewed text will replace it before
        public launch, and changes will never apply retroactively to existing content.
      </Alert>
      <div className="flex flex-col gap-4 text-[15px] leading-relaxed [&_h2]:mt-4 [&_h2]:text-lg [&_h2]:font-semibold [&_ul]:list-disc [&_ul]:pl-5">
        {children}
      </div>
    </article>
  );
}
