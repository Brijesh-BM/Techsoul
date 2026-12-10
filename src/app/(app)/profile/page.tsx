import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/states";
import { requireUser } from "@/modules/auth/dal";

/** /profile → the signed-in user's public profile. */
export default function MyProfilePage() {
  return (
    <Suspense fallback={<Skeleton className="h-40 w-full" />}>
      <RedirectToProfile />
    </Suspense>
  );
}

async function RedirectToProfile(): Promise<null> {
  const user = await requireUser("/profile");
  redirect(`/u/${user.username}`);
  return null;
}
