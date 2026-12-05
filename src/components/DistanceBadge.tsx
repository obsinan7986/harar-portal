"use client";

import { useLocation } from "@/components/LocationProvider";
import { formatDistance, haversineMeters } from "@/lib/distance";

export function DistanceBadge({
  latitude,
  longitude,
}: {
  latitude: number;
  longitude: number;
}) {
  const { activeStart } = useLocation();

  if (!activeStart) {
    return null;
  }

  const meters = haversineMeters(activeStart, { latitude, longitude });

  return (
    <p className="mt-1 text-xs font-semibold text-[#14532d]">
      {formatDistance(meters)} from you
    </p>
  );
}
