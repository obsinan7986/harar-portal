"use client";

import { useState } from "react";
import { CoordinatePickerLoader } from "@/components/admin/CoordinatePickerLoader";
import { HARAR_BOUNDS, isInsideHararBounds } from "@/lib/validation";

export function CoordinateFields({
  initialLatitude,
  initialLongitude,
  latitudeError,
  longitudeError,
}: {
  initialLatitude?: number;
  initialLongitude?: number;
  latitudeError?: string;
  longitudeError?: string;
}) {
  const [latText, setLatText] = useState(
    initialLatitude !== undefined ? String(initialLatitude) : "9.310000",
  );
  const [lngText, setLngText] = useState(
    initialLongitude !== undefined ? String(initialLongitude) : "42.120000",
  );

  const latNum = latText.trim() ? Number(latText) : Number.NaN;
  const lngNum = lngText.trim() ? Number(lngText) : Number.NaN;
  const bothFinite = Number.isFinite(latNum) && Number.isFinite(lngNum);
  const outsideHarar =
    bothFinite && !isInsideHararBounds(latNum, lngNum);

  return (
    <div className="space-y-3 rounded-xl border border-[#d7e2da] bg-[#f7f9f6] p-4">
      <div>
        <h3 className="text-sm font-semibold text-[#14221a]">
          Location coordinates
        </h3>
        <p className="text-xs text-[#42554a]">
          Click anywhere on the map to place the marker, or type latitude and
          longitude directly.
        </p>
      </div>

      <CoordinatePickerLoader
        latitude={Number.isFinite(latNum) ? latNum : null}
        longitude={Number.isFinite(lngNum) ? lngNum : null}
        onSelect={(lat, lng) => {
          setLatText(String(lat));
          setLngText(String(lng));
        }}
      />

      {outsideHarar && (
        <div
          role="status"
          className="rounded-lg border border-[#d97706] bg-[#fef3c7] px-3 py-2 text-xs font-medium text-[#78350f]"
        >
          Warning: These coordinates are outside the rough Harar Jugol area
          (latitude {HARAR_BOUNDS.minLat}–{HARAR_BOUNDS.maxLat}, longitude{" "}
          {HARAR_BOUNDS.minLng}–{HARAR_BOUNDS.maxLng}). You can still save if
          intentional.
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="latitude"
            className="block text-sm font-medium text-[#14221a]"
          >
            Latitude *
          </label>
          <input
            id="latitude"
            name="latitude"
            type="number"
            step="any"
            required
            value={latText}
            onChange={(event) => setLatText(event.target.value)}
            className="mt-1 min-h-[44px] w-full rounded-lg border border-[#d7e2da] bg-white px-3 text-sm text-[#14221a]"
          />
          {latitudeError && (
            <p className="mt-1 text-xs font-medium text-red-700">
              {latitudeError}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="longitude"
            className="block text-sm font-medium text-[#14221a]"
          >
            Longitude *
          </label>
          <input
            id="longitude"
            name="longitude"
            type="number"
            step="any"
            required
            value={lngText}
            onChange={(event) => setLngText(event.target.value)}
            className="mt-1 min-h-[44px] w-full rounded-lg border border-[#d7e2da] bg-white px-3 text-sm text-[#14221a]"
          />
          {longitudeError && (
            <p className="mt-1 text-xs font-medium text-red-700">
              {longitudeError}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
