"use client";

import dynamic from "next/dynamic";

const DynamicCoordinatePicker = dynamic(
  () => import("@/components/admin/CoordinatePicker"),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-64 w-full items-center justify-center rounded-lg border border-[#d7e2da] bg-[#e6f2ea] text-sm text-[#42554a]">
        Loading map coordinate picker...
      </div>
    ),
  },
);

export function CoordinatePickerLoader({
  latitude,
  longitude,
  onSelect,
}: {
  latitude: number | null;
  longitude: number | null;
  onSelect: (lat: number, lng: number) => void;
}) {
  return (
    <DynamicCoordinatePicker
      latitude={latitude}
      longitude={longitude}
      onSelect={onSelect}
    />
  );
}
