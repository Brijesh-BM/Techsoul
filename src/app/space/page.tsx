import type { Metadata, Viewport } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { SpaceView } from "@/components/space/space-view";
import { listSpaceProblems } from "@/modules/discovery/space";

export const metadata: Metadata = {
  title: "Space",
  description: "Every open problem on Techsoul as a star. Explore the constellations of each domain and fly to a problem.",
};

export const viewport: Viewport = { themeColor: "#05070b" };

/** Space: every public problem as a star, one constellation per domain. */
export default function SpacePage() {
  return (
    <Suspense fallback={<SpaceLoading />}>
      <Space />
    </Suspense>
  );
}

async function Space() {
  await connection();
  const { stars, domains } = await listSpaceProblems();
  return <SpaceView problems={stars} domains={domains} />;
}

function SpaceLoading() {
  return (
    <div className="fixed inset-0 flex items-center justify-center bg-space text-white" role="status">
      <div className="flex flex-col items-center gap-3">
        <span className="relative flex size-12 items-center justify-center">
          <span className="absolute inset-0 rounded-full border border-white/20 animate-pulse-ring" />
          <span className="size-3 rounded-full bg-accent-glow shadow-[0_0_24px_#7fbf8c]" />
        </span>
        <p className="font-mono text-xs tracking-[0.35em] text-white/60">ENTERING SPACE</p>
      </div>
    </div>
  );
}
