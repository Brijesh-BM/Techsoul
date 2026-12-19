import type { Metadata, Viewport } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { SpaceView } from "@/components/space/space-view";
import { DotMorph } from "@/components/ui/dot-morph";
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
        <DotMorph state="dreaming" size={72} accent />
        <p className="font-mono text-xs tracking-[0.35em] text-white/60">ENTERING SPACE</p>
      </div>
    </div>
  );
}
