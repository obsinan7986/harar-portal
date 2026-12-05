import { Suspense } from "react";
import type { Metadata } from "next";
import { PlanClient } from "@/components/PlanClient";
import { MAX_PLAN_STOPS } from "@/lib/plan";

export const metadata: Metadata = {
  title: "My Visit Plan",
  description:
    "Order your Harar Jugol stops, estimate walking distances and times, and print or share your visit plan.",
};

type SearchParams = Promise<{
  stops?: string | string[];
}>;

function parseSharedSlugs(
  rawParam: string | string[] | undefined,
): string[] | undefined {
  const raw = Array.isArray(rawParam) ? rawParam[0] : rawParam;
  if (!raw) {
    return undefined;
  }

  const parts = Array.from(
    new Set(
      raw
        .split(",")
        .map((s) => s.trim())
        .filter((s) => /^[a-z0-9-]+$/i.test(s)),
    ),
  ).slice(0, MAX_PLAN_STOPS);

  return parts.length > 0 ? parts : undefined;
}

async function PlanContent({ searchParams }: { searchParams: SearchParams }) {
  const resolved = await searchParams;
  const sharedSlugs = parseSharedSlugs(resolved.stops);
  return <PlanClient sharedSlugs={sharedSlugs} />;
}

export default function PlanPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight text-[#14221a] sm:text-3xl">
          My Visit Plan
        </h1>
        <p className="mt-1 text-sm text-[#42554a]">
          Your plan is saved only in this browser.
        </p>
      </div>

      <Suspense
        fallback={
          <div className="space-y-4" aria-busy="true">
            <div className="h-32 animate-pulse rounded-xl border border-[#d7e2da] bg-white" />
            <div className="h-64 animate-pulse rounded-xl border border-[#d7e2da] bg-white" />
          </div>
        }
      >
        <PlanContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
