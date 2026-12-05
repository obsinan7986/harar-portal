"use client";

import { useMemo, useState } from "react";
import { AttractionCard } from "@/components/AttractionCard";
import {
  LOCATION_PRIVACY_NOTICE,
  useLocation,
} from "@/components/LocationProvider";
import { haversineMeters } from "@/lib/distance";
import type { AttractionListItem } from "@/lib/queries";

export function AttractionsListClient({
  attractions,
}: {
  attractions: AttractionListItem[];
}) {
  const {
    state: locState,
    activeStart,
    statusMessage,
    approximateWarning,
    requestLocation,
  } = useLocation();
  const [sortByDistance, setSortByDistance] = useState(false);

  const displayed = useMemo(() => {
    if (!sortByDistance || !activeStart) {
      return attractions;
    }
    return [...attractions].sort(
      (a, b) =>
        haversineMeters(activeStart, a) - haversineMeters(activeStart, b),
    );
  }, [attractions, sortByDistance, activeStart]);

  return (
    <div className="mt-4 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#d7e2da] bg-white p-3 shadow-sm">
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={requestLocation}
            disabled={locState === "locating"}
            className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-[#14532d] px-3.5 text-sm font-semibold text-[#14532d] hover:bg-[#e6f2ea] disabled:opacity-60"
          >
            {locState === "locating" ? "Locating..." : "Use my location"}
          </button>
          <span className="text-xs text-[#42554a]">
            {LOCATION_PRIVACY_NOTICE}
          </span>
        </div>

        {activeStart && (
          <button
            type="button"
            onClick={() => setSortByDistance((prev) => !prev)}
            aria-pressed={sortByDistance}
            className={
              sortByDistance
                ? "inline-flex min-h-[44px] items-center justify-center rounded-lg bg-[#14532d] px-4 text-sm font-semibold text-white"
                : "inline-flex min-h-[44px] items-center justify-center rounded-lg border border-[#d7e2da] px-4 text-sm font-medium text-[#14221a] hover:bg-[#e6f2ea]"
            }
          >
            {sortByDistance ? "Sorted by distance" : "Sort by distance"}
          </button>
        )}
      </div>

      {statusMessage && (
        <p
          role="status"
          className="rounded-lg border border-[#d97706] bg-[#fef3c7] px-3 py-2 text-sm font-medium text-[#78350f]"
        >
          {statusMessage}
        </p>
      )}

      {approximateWarning && (
        <p
          role="status"
          className="rounded-lg border border-[#d97706] bg-[#fef3c7] px-3 py-2 text-sm font-medium text-[#78350f]"
        >
          {approximateWarning}
        </p>
      )}

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {displayed.map((attraction) => (
          <AttractionCard key={attraction.id} attraction={attraction} />
        ))}
      </div>
    </div>
  );
}
