"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { CoordinatePickerLoader } from "@/components/admin/CoordinatePickerLoader";
import {
  LOCATION_PRIVACY_NOTICE,
  useLocation,
} from "@/components/LocationProvider";
import { formatDistance } from "@/lib/distance";
import type { NearbyItem } from "@/lib/nearby";
import { ALLOWED_NEARBY_RADII } from "@/lib/validation";

export type PlaceOption = {
  key: string;
  label: string;
  latitude: number;
  longitude: number;
};

export type FacilityCategoryOption = {
  id: number;
  name: string;
};

type NearbyFilterType = "all" | "attraction" | "facility";

export function NearbyClient({
  places,
  facilityCategories,
}: {
  places: PlaceOption[];
  facilityCategories: FacilityCategoryOption[];
}) {
  const {
    state: locState,
    activeStart,
    statusMessage,
    approximateWarning,
    requestLocation,
    setManualStart,
    clear,
  } = useLocation();

  const [radius, setRadius] =
    useState<(typeof ALLOWED_NEARBY_RADII)[number]>(500);
  const [filterType, setFilterType] = useState<NearbyFilterType>("all");
  const [facilityCategoryId, setFacilityCategoryId] = useState<string>("");
  const [showMapPicker, setShowMapPicker] = useState(false);

  const [resultState, setResultState] = useState<{
    key: string;
    items: NearbyItem[];
    error: string | null;
  } | null>(null);

  const requestKey = activeStart
    ? `${activeStart.latitude},${activeStart.longitude}|${radius}|${filterType}|${facilityCategoryId}`
    : null;

  useEffect(() => {
    if (!activeStart || !requestKey) {
      return;
    }

    const controller = new AbortController();
    const params = new URLSearchParams({
      lat: String(activeStart.latitude),
      lng: String(activeStart.longitude),
      radius: String(radius),
      type: filterType,
    });

    if (filterType !== "attraction" && facilityCategoryId) {
      params.set("categoryId", facilityCategoryId);
    }

    fetch(`/api/nearby?${params.toString()}`, { signal: controller.signal })
      .then(async (res) => {
        if (!res.ok) {
          throw new Error("Request failed");
        }
        return (await res.json()) as { items: NearbyItem[] };
      })
      .then((data) => {
        setResultState({
          key: requestKey,
          items: data.items ?? [],
          error: null,
        });
      })
      .catch((error: unknown) => {
        if ((error as { name?: string })?.name === "AbortError") {
          return;
        }
        setResultState({
          key: requestKey,
          items: [],
          error: "Could not load nearby places right now. Please try again.",
        });
      });

    return () => controller.abort();
  }, [activeStart, requestKey, radius, filterType, facilityCategoryId]);

  const loading = Boolean(requestKey && resultState?.key !== requestKey);
  const items =
    requestKey && resultState?.key === requestKey ? resultState.items : [];
  const fetchError =
    requestKey && resultState?.key === requestKey ? resultState.error : null;

  return (
    <div className="space-y-6">
      <section
        aria-labelledby="start-point-heading"
        className="rounded-xl border border-[#d7e2da] bg-white p-5 shadow-sm"
      >
        <h2
          id="start-point-heading"
          className="text-base font-semibold text-[#14221a]"
        >
          Choose your starting point
        </h2>

        <div className="mt-3 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={requestLocation}
            disabled={locState === "locating"}
            className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-[#14532d] px-4 text-sm font-semibold text-white hover:bg-[#0f3f22] disabled:opacity-60"
          >
            {locState === "locating" ? "Locating..." : "Use my location"}
          </button>

          <button
            type="button"
            onClick={() => setShowMapPicker((prev) => !prev)}
            className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-[#d7e2da] px-4 text-sm font-medium text-[#14221a] hover:bg-[#e6f2ea]"
          >
            {showMapPicker ? "Hide map picker" : "Tap map to set start"}
          </button>

          {activeStart && (
            <button
              type="button"
              onClick={clear}
              className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-[#d7e2da] px-3 text-sm font-medium text-[#42554a] hover:bg-[#f7f9f6]"
            >
              Clear location
            </button>
          )}
        </div>

        <p className="mt-2 text-xs text-[#42554a]">{LOCATION_PRIVACY_NOTICE}</p>

        {statusMessage && (
          <p
            role="status"
            className="mt-3 rounded-lg border border-[#d97706] bg-[#fef3c7] px-3 py-2 text-sm font-medium text-[#78350f]"
          >
            {statusMessage}
          </p>
        )}

        {approximateWarning && (
          <p
            role="status"
            className="mt-3 rounded-lg border border-[#d97706] bg-[#fef3c7] px-3 py-2 text-sm font-medium text-[#78350f]"
          >
            {approximateWarning}
          </p>
        )}

        <div className="mt-4 max-w-md">
          <label
            htmlFor="nearby-place-start"
            className="block text-sm font-medium text-[#14221a]"
          >
            Or choose a place as starting point
          </label>
          <select
            id="nearby-place-start"
            value=""
            onChange={(event) => {
              const selected = places.find((p) => p.key === event.target.value);
              if (selected) {
                setManualStart({
                  latitude: selected.latitude,
                  longitude: selected.longitude,
                  label: selected.label,
                });
              }
            }}
            className="mt-1 min-h-[44px] w-full rounded-lg border border-[#d7e2da] bg-white px-3 text-sm text-[#14221a]"
          >
            <option value="">Select an attraction or facility...</option>
            {places.map((place) => (
              <option key={place.key} value={place.key}>
                {place.label}
              </option>
            ))}
          </select>
        </div>

        {showMapPicker && (
          <div className="mt-4 space-y-2">
            <p className="text-xs text-[#42554a]">
              Tap anywhere on the map to set your starting point.
            </p>
            <CoordinatePickerLoader
              latitude={activeStart?.latitude ?? 9.31}
              longitude={activeStart?.longitude ?? 42.12}
              onSelect={(latitude, longitude) => {
                setManualStart({
                  latitude,
                  longitude,
                  label: "Custom map point",
                });
              }}
            />
          </div>
        )}

        {activeStart && (
          <p className="mt-3 text-sm font-medium text-[#14532d]">
            Active starting point: {activeStart.label ?? "Custom location"}
          </p>
        )}
      </section>

      <section
        aria-label="Distance and type filters"
        className="rounded-xl border border-[#d7e2da] bg-white p-5 shadow-sm"
      >
        <div className="space-y-4">
          <div>
            <p className="text-sm font-medium text-[#14221a]">Search radius</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {ALLOWED_NEARBY_RADII.map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRadius(r)}
                  aria-pressed={radius === r}
                  className={
                    radius === r
                      ? "inline-flex min-h-[44px] items-center rounded-full bg-[#14532d] px-4 text-sm font-semibold text-white"
                      : "inline-flex min-h-[44px] items-center rounded-full border border-[#d7e2da] bg-white px-4 text-sm font-medium text-[#14221a] hover:bg-[#e6f2ea]"
                  }
                >
                  {r < 1000 ? `${r} m` : `${r / 1000} km`}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-end gap-4">
            <div>
              <p className="text-sm font-medium text-[#14221a]">Show</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {(
                  [
                    { value: "all", label: "All" },
                    { value: "attraction", label: "Attractions" },
                    { value: "facility", label: "Facilities" },
                  ] as const
                ).map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => {
                      setFilterType(option.value);
                      if (option.value === "attraction") {
                        setFacilityCategoryId("");
                      }
                    }}
                    aria-pressed={filterType === option.value}
                    className={
                      filterType === option.value
                        ? "inline-flex min-h-[44px] items-center rounded-lg bg-[#b45309] px-4 text-sm font-semibold text-white"
                        : "inline-flex min-h-[44px] items-center rounded-lg border border-[#d7e2da] bg-white px-4 text-sm font-medium text-[#14221a] hover:bg-[#fef3c7]/60"
                    }
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </div>

            {filterType !== "attraction" && (
              <div className="min-w-[200px]">
                <label
                  htmlFor="nearby-facility-category"
                  className="block text-sm font-medium text-[#14221a]"
                >
                  Facility category
                </label>
                <select
                  id="nearby-facility-category"
                  value={facilityCategoryId}
                  onChange={(event) =>
                    setFacilityCategoryId(event.target.value)
                  }
                  className="mt-1 min-h-[44px] w-full rounded-lg border border-[#d7e2da] bg-white px-3 text-sm text-[#14221a]"
                >
                  <option value="">All facility categories</option>
                  {facilityCategories.map((cat) => (
                    <option key={cat.id} value={String(cat.id)}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
        </div>
      </section>

      {!activeStart ? (
        <div className="rounded-xl border border-[#d7e2da] bg-white p-8 text-center text-sm text-[#42554a]">
          Press <strong>Use my location</strong>, tap the map, or choose a place
          above to see nearby attractions and facilities.
        </div>
      ) : loading ? (
        <div className="space-y-3" aria-busy="true" aria-label="Loading nearby places">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-24 animate-pulse rounded-xl border border-[#d7e2da] bg-white"
            />
          ))}
        </div>
      ) : fetchError ? (
        <div
          role="alert"
          className="rounded-xl border border-red-300 bg-red-50 p-6 text-sm font-medium text-red-800"
        >
          {fetchError}
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-xl border border-[#d7e2da] bg-white p-8 text-center text-sm text-[#42554a]">
          Nothing found within this distance — try a larger radius.
        </div>
      ) : (
        <ul className="space-y-3">
          {items.map((item) => {
            const href =
              item.type === "attraction" && item.slug
                ? `/attractions/${item.slug}`
                : `/facilities/${item.id}`;

            return (
              <li
                key={`${item.type}-${item.id}`}
                className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#d7e2da] bg-white p-4 shadow-sm"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={
                        item.type === "attraction"
                          ? "rounded-full bg-[#e6f2ea] px-2.5 py-0.5 text-xs font-semibold text-[#14532d]"
                          : "rounded-full bg-[#fef3c7] px-2.5 py-0.5 text-xs font-semibold text-[#92400e]"
                      }
                    >
                      {item.categoryName}
                    </span>
                    <span className="text-xs font-medium text-[#42554a]">
                      {item.type === "attraction" ? "Attraction" : "Facility"}
                    </span>
                  </div>

                  <h3 className="mt-1 text-base font-semibold text-[#14221a]">
                    {item.name}
                  </h3>

                  <p className="mt-0.5 text-sm text-[#42554a]">
                    <span className="font-semibold text-[#14221a]">
                      {formatDistance(item.distanceMeters)}
                    </span>{" "}
                    &middot; about {item.walkingMinutes} min walk
                  </p>
                </div>

                <Link
                  href={href}
                  className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-[#14532d] px-4 text-sm font-semibold text-[#14532d] hover:bg-[#14532d] hover:text-white"
                >
                  View details
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
