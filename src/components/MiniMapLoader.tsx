"use client";

import dynamic from "next/dynamic";

const DynamicMiniMap = dynamic(() => import("@/components/MiniMap"), {
  ssr: false,
  loading: () => (
    <div
      aria-busy="true"
      className="flex h-60 w-full items-center justify-center rounded-xl border border-[#d7e2da] bg-[#e6f2ea] text-sm text-[#42554a]"
    >
      Loading map...
    </div>
  ),
});

export function MiniMapLoader({
  latitude,
  longitude,
}: {
  latitude: number;
  longitude: number;
}) {
  return <DynamicMiniMap latitude={latitude} longitude={longitude} />;
}
