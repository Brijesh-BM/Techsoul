import { FileQuestion } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/states";

export default function NotFound() {
  return (
    <main id="main" className="mx-auto flex min-h-dvh max-w-prose items-center px-4">
      <EmptyState
        className="w-full"
        icon={FileQuestion}
        title="Page not found"
        description="This page doesn't exist, or you don't have access to it."
        action={<ButtonLink href="/">Go to Techsoul</ButtonLink>}
      />
    </main>
  );
}
