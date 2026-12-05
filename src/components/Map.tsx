"use client";

import "leaflet/dist/leaflet.css";
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import L from "leaflet";
import { MapContainer, Marker, Popup, TileLayer, useMap } from "react-leaflet";
import type { MapPlaceItem } from "@/types/map";

const HARAR_CENTER: [number, number] = [9.31, 42.12];

function createPlaceIcon(type: MapPlaceItem["type"], isFocused: boolean) {
  if (type === "attraction") {
    const size = isFocused ? 24 : 18;
    const ring = isFocused ? "box-shadow: 0 0 0 4px #f59e0b;" : "";
    return L.divIcon({
      className: "",
      iconSize: [size, size],
      iconAnchor: [size / 2, size / 2],
      popupAnchor: [0, -size / 2],
      html: `<span style="display:block;width:${size}px;height:${size}px;border-radius:9999px;background:#14532d;border:2px solid #ffffff;${ring}"></span>`,
    });
  }

  return L.divIcon({
    className: "",
    iconSize: [16, 16],
    iconAnchor: [8, 8],
    popupAnchor: [0, -8],
    html: `<span style="display:block;width:16px;height:16px;border-radius:4px;background:#d97706;border:2px solid #ffffff;"></span>`,
  });
}

function getMarkerKey(item: MapPlaceItem): string {
  return `${item.type}-${item.id}`;
}

function MapViewportController({
  visibleItems,
  focusItem,
  markerRefs,
}: {
  visibleItems: MapPlaceItem[];
  focusItem: MapPlaceItem | undefined;
  markerRefs: React.RefObject<Map<string, L.Marker>>;
}) {
  const map = useMap();

  useEffect(() => {
    if (focusItem) {
      map.setView([focusItem.latitude, focusItem.longitude], 17);
      const target = markerRefs.current.get(getMarkerKey(focusItem));
      if (target) {
        target.openPopup();
      }
      return;
    }

    if (visibleItems.length > 0) {
      const bounds = L.latLngBounds(
        visibleItems.map((item) => [item.latitude, item.longitude]),
      );
      map.fitBounds(bounds, { padding: [40, 40], maxZoom: 16 });
      return;
    }

    map.setView(HARAR_CENTER, 15);
  }, [map, visibleItems, focusItem, markerRefs]);

  return null;
}

export default function MapView({
  items,
  focusSlug,
}: {
  items: MapPlaceItem[];
  focusSlug?: string;
}) {
  const [showAttractions, setShowAttractions] = useState(true);
  const [showFacilities, setShowFacilities] = useState(true);
  const markerRefs = useRef<Map<string, L.Marker>>(new globalThis.Map());

  const attractionCount = useMemo(
    () => items.filter((item) => item.type === "attraction").length,
    [items],
  );
  const facilityCount = useMemo(
    () => items.filter((item) => item.type === "facility").length,
    [items],
  );

  const visibleItems = useMemo(
    () =>
      items.filter((item) =>
        item.type === "attraction" ? showAttractions : showFacilities,
      ),
    [items, showAttractions, showFacilities],
  );

  const focusItem = useMemo(() => {
    if (!focusSlug) {
      return undefined;
    }
    return visibleItems.find(
      (item) => item.type === "attraction" && item.slug === focusSlug,
    );
  }, [visibleItems, focusSlug]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#d7e2da] bg-white p-3 shadow-sm">
        <fieldset className="flex flex-wrap items-center gap-3">
          <legend className="sr-only">Filter map markers</legend>

          <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-lg border border-[#d7e2da] px-3 text-sm font-medium text-[#14221a] hover:bg-[#e6f2ea]">
            <input
              type="checkbox"
              checked={showAttractions}
              onChange={(event) => setShowAttractions(event.target.checked)}
              className="h-4 w-4 accent-[#14532d]"
            />
            <span>Attractions ({attractionCount})</span>
          </label>

          <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-lg border border-[#d7e2da] px-3 text-sm font-medium text-[#14221a] hover:bg-[#fef3c7]/50">
            <input
              type="checkbox"
              checked={showFacilities}
              onChange={(event) => setShowFacilities(event.target.checked)}
              className="h-4 w-4 accent-[#b45309]"
            />
            <span>Facilities ({facilityCount})</span>
          </label>
        </fieldset>

        <div
          aria-label="Map legend"
          className="flex flex-wrap items-center gap-4 text-xs font-medium text-[#42554a] sm:text-sm"
        >
          <span className="inline-flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className="inline-block h-3.5 w-3.5 rounded-full border border-white bg-[#14532d] ring-1 ring-[#14532d]"
            />
            Attraction
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className="inline-block h-3.5 w-3.5 rounded-[3px] border border-white bg-[#d97706] ring-1 ring-[#b45309]"
            />
            Facility
          </span>
        </div>
      </div>

      {visibleItems.length === 0 && (
        <div
          role="status"
          className="rounded-lg border border-[#d97706] bg-[#fef3c7] px-4 py-3 text-sm font-medium text-[#78350f]"
        >
          {items.length === 0
            ? "No locations are currently available. Showing the centre of Harar Jugol."
            : "All marker layers are currently hidden. Check Attractions or Facilities above to view pins."}
        </div>
      )}

      <div className="h-[calc(100dvh-16rem)] min-h-[380px] w-full overflow-hidden rounded-xl border border-[#d7e2da] bg-[#e6f2ea] shadow-sm md:min-h-[540px]">
        <MapContainer
          center={HARAR_CENTER}
          zoom={15}
          scrollWheelZoom
          className="h-full w-full"
        >
          <TileLayer
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors'
          />

          <MapViewportController
            visibleItems={visibleItems}
            focusItem={focusItem}
            markerRefs={markerRefs}
          />

          {visibleItems.map((item) => {
            const key = getMarkerKey(item);
            const isFocused = focusItem ? getMarkerKey(focusItem) === key : false;

            return (
              <Marker
                key={key}
                position={[item.latitude, item.longitude]}
                icon={createPlaceIcon(item.type, isFocused)}
                ref={(marker) => {
                  if (marker) {
                    markerRefs.current.set(key, marker);
                  } else {
                    markerRefs.current.delete(key);
                  }
                }}
              >
                <Popup>
                  <div className="min-w-[160px] space-y-1">
                    <p className="text-xs font-semibold uppercase tracking-wide text-[#92400e]">
                      {item.category}
                    </p>
                    <p className="text-sm font-bold text-[#14221a]">
                      {item.name}
                    </p>
                    {item.type === "attraction" && item.slug && (
                      <div className="pt-1">
                        <Link
                          href={`/attractions/${item.slug}`}
                          className="inline-block text-xs font-semibold text-[#14532d] underline"
                        >
                          View details
                        </Link>
                      </div>
                    )}
                  </div>
                </Popup>
              </Marker>
            );
          })}
        </MapContainer>
      </div>
    </div>
  );
}
