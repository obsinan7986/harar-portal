"use client";

import dynamic from "next/dynamic";
import type { PlanMapStop } from "@/components/PlanMap";
import type { Coord } from "@/lib/distance";
import type { WalkingRouteResult } from "@/lib/routing";

const DynamicPlanMap = dynamic(() => import("@/components/PlanMap"), {
  ssr: false,
  loading: () => (
    <div
      aria-busy="true"
      className="flex h-80 w-full items-center justify-center rounded-xl border border-[#d7e2da] bg-[#e6f2ea] text-sm text-[#42554a] sm:h-96"
    >
      Loading plan map...
    </div>
  ),
});

export function PlanMapLoader({
  stops,
  startPoint,
  legs,
}: {
  stops: PlanMapStop[];
  startPoint: (Coord & { label?: string }) | null;
  legs: WalkingRouteResult[];
}) {
  return <DynamicPlanMap stops={stops} startPoint={startPoint} legs={legs} />;
}
