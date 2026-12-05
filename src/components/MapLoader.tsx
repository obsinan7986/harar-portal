"use client";

import dynamic from "next/dynamic";
import type { MapPlaceItem } from "@/types/map";

const DynamicMap = dynamic(() => import("@/components/Map"), {
  ssr: false,
  loading: () => (
    <div
      aria-busy="true"
      aria-label="Loading map"
      className="flex h-[calc(100dvh-16rem)] min-h-[380px] w-full items-center justify-center rounded-xl border border-[#d7e2da] bg-[#e6f2ea] text-sm font-medium text-[#42554a] md:min-h-[540px]"
    >
      Loading interactive map...
    </div>
  ),
});

export function MapLoader({
  items,
  focusSlug,
}: {
  items: MapPlaceItem[];
  focusSlug?: string;
}) {
  return <DynamicMap items={items} focusSlug={focusSlug} />;
}
