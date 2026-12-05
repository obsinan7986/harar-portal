"use client";

import "leaflet/dist/leaflet.css";
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import L from "leaflet";
import { AddToPlanButton } from "@/components/AddToPlanButton";
import {
  Circle,
  MapContainer,
  Marker,
  Polyline,
  Popup,
  TileLayer,
  useMap,
  useMapEvents,
} from "react-leaflet";
import {
  LOCATION_PRIVACY_NOTICE,
  useLocation,
} from "@/components/LocationProvider";
import { formatDistance } from "@/lib/distance";
import type { WalkingRouteResult } from "@/lib/routing";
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

const startPointIcon = L.divIcon({
  className: "",
  iconSize: [24, 24],
  iconAnchor: [12, 12],
  popupAnchor: [0, -12],
  html: '<span style="display:flex;align-items:center;justify-content:center;width:24px;height:24px;border-radius:9999px;background:#0284c7;color:#ffffff;font-size:12px;font-weight:700;border:2px solid #ffffff;box-shadow:0 1px 4px rgba(0,0,0,0.3);">S</span>',
});

const gpsDotIcon = L.divIcon({
  className: "",
  iconSize: [14, 14],
  iconAnchor: [7, 7],
  html: '<span style="display:block;width:14px;height:14px;border-radius:9999px;background:#2563eb;border:2px solid #ffffff;box-shadow:0 0 0 2px rgba(37,99,235,0.35);"></span>',
});

function getMarkerKey(item: MapPlaceItem): string {
  return `${item.type}-${item.id}`;
}

function MapViewportController({
  visibleItems,
  focusItem,
  route,
  markerRefs,
}: {
  visibleItems: MapPlaceItem[];
  focusItem: MapPlaceItem | undefined;
  route: WalkingRouteResult | null;
  markerRefs: React.RefObject<Map<string, L.Marker>>;
}) {
  const map = useMap();

  useEffect(() => {
    if (route && route.geometry.length >= 2) {
      const bounds = L.latLngBounds(route.geometry);
      map.fitBounds(bounds, { padding: [48, 48], maxZoom: 17 });
      return;
    }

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
  }, [map, visibleItems, focusItem, route, markerRefs]);

  return null;
}

function MapTapHandler({
  tapMode,
  onPickStart,
}: {
  tapMode: boolean;
  onPickStart: (latitude: number, longitude: number) => void;
}) {
  useMapEvents({
    click(event) {
      if (!tapMode) {
        return;
      }
      onPickStart(
        Number(event.latlng.lat.toFixed(6)),
        Number(event.latlng.lng.toFixed(6)),
      );
    },
  });
  return null;
}

export default function MapView({
  items,
  focusSlug,
}: {
  items: MapPlaceItem[];
  focusSlug?: string;
}) {
  const {
    state: locState,
    coordinates: gpsCoords,
    accuracy,
    activeStart,
    statusMessage,
    approximateWarning,
    requestLocation,
    setManualStart,
  } = useLocation();

  const [showAttractions, setShowAttractions] = useState(true);
  const [showFacilities, setShowFacilities] = useState(true);
  const [tapStartMode, setTapStartMode] = useState(false);

  const [selectedToKey, setSelectedToKey] = useState<string>(() => {
    if (!focusSlug) return "";
    const matched = items.find(
      (item) => item.type === "attraction" && item.slug === focusSlug,
    );
    return matched ? getMarkerKey(matched) : "";
  });

  const [route, setRoute] = useState<WalkingRouteResult | null>(null);
  const [routeLoading, setRouteLoading] = useState(false);
  const [routeError, setRouteError] = useState<string | null>(null);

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
    if (!focusSlug) return undefined;
    return visibleItems.find(
      (item) => item.type === "attraction" && item.slug === focusSlug,
    );
  }, [visibleItems, focusSlug]);

  const selectedToItem = useMemo(
    () => items.find((item) => getMarkerKey(item) === selectedToKey),
    [items, selectedToKey],
  );

  async function handleShowRoute() {
    if (!activeStart || !selectedToItem) {
      setRouteError("Please choose both a starting point and a destination.");
      return;
    }

    setRouteLoading(true);
    setRouteError(null);

    try {
      const response = await fetch("/api/route", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          from: {
            latitude: activeStart.latitude,
            longitude: activeStart.longitude,
          },
          to: {
            latitude: selectedToItem.latitude,
            longitude: selectedToItem.longitude,
          },
        }),
      });

      const data = (await response.json()) as
        | WalkingRouteResult
        | { error?: string; details?: string };

      if (!response.ok) {
        const msg =
          "details" in data && data.details
            ? data.details
            : "error" in data && data.error
              ? data.error
              : "Could not calculate route right now.";
        setRouteError(msg);
        setRoute(null);
        return;
      }

      setRoute(data as WalkingRouteResult);
    } catch {
      setRouteError("Could not calculate route right now. Please try again.");
      setRoute(null);
    } finally {
      setRouteLoading(false);
    }
  }

  function handleSwap() {
    if (!selectedToItem) {
      return;
    }
    const previousStart = activeStart;
    setManualStart({
      latitude: selectedToItem.latitude,
      longitude: selectedToItem.longitude,
      label: selectedToItem.name,
    });

    if (previousStart) {
      const matchingPlace = items.find(
        (item) =>
          Math.abs(item.latitude - previousStart.latitude) < 1e-5 &&
          Math.abs(item.longitude - previousStart.longitude) < 1e-5,
      );
      setSelectedToKey(matchingPlace ? getMarkerKey(matchingPlace) : "");
    } else {
      setSelectedToKey("");
    }
    setRoute(null);
    setRouteError(null);
  }

  const routeMinutes = route
    ? Math.max(1, Math.round(route.durationSeconds / 60))
    : 0;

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
          <span className="inline-flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className="inline-block h-3.5 w-3.5 rounded-full border border-white bg-[#0284c7] ring-1 ring-[#0284c7]"
            />
            Start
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

      <div className="grid gap-4 lg:grid-cols-[340px_1fr] lg:items-start">
        <div className="order-1 h-[calc(100dvh-18rem)] min-h-[380px] w-full overflow-hidden rounded-xl border border-[#d7e2da] bg-[#e6f2ea] shadow-sm lg:order-2 md:min-h-[540px]">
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
              route={route}
              markerRefs={markerRefs}
            />

            <MapTapHandler
              tapMode={tapStartMode}
              onPickStart={(latitude, longitude) => {
                setManualStart({
                  latitude,
                  longitude,
                  label: "Tapped map point",
                });
                setTapStartMode(false);
                setRoute(null);
                setRouteError(null);
              }}
            />

            {gpsCoords && (
              <>
                <Circle
                  center={[gpsCoords.latitude, gpsCoords.longitude]}
                  radius={accuracy ?? 30}
                  pathOptions={{
                    color: "#2563eb",
                    fillColor: "#3b82f6",
                    fillOpacity: 0.14,
                    weight: 1,
                  }}
                />
                <Marker
                  position={[gpsCoords.latitude, gpsCoords.longitude]}
                  icon={gpsDotIcon}
                >
                  <Popup>
                    <p className="text-xs font-semibold text-[#14221a]">
                      Your GPS position
                    </p>
                  </Popup>
                </Marker>
              </>
            )}

            {activeStart && (
              <Marker
                position={[activeStart.latitude, activeStart.longitude]}
                icon={startPointIcon}
              >
                <Popup>
                  <p className="text-xs font-semibold text-[#14221a]">
                    Start: {activeStart.label ?? "Selected point"}
                  </p>
                </Popup>
              </Marker>
            )}

            {route && route.geometry.length >= 2 && (
              <Polyline
                positions={route.geometry}
                pathOptions={{
                  color:
                    route.source === "routing-service" ? "#14532d" : "#b45309",
                  weight: 5,
                  opacity: 0.9,
                  dashArray:
                    route.source === "straight-line" ? "8 8" : undefined,
                }}
              />
            )}

            {visibleItems.map((item) => {
              const key = getMarkerKey(item);
              const isFocused = focusItem
                ? getMarkerKey(focusItem) === key
                : false;

              const detailHref =
                item.type === "attraction" && item.slug
                  ? `/attractions/${item.slug}`
                  : `/facilities/${item.id}`;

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
                    <div className="min-w-[170px] space-y-1.5">
                      <p className="text-xs font-semibold uppercase tracking-wide text-[#92400e]">
                        {item.category}
                      </p>
                      <p className="text-sm font-bold text-[#14221a]">
                        {item.name}
                      </p>
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <Link
                          href={detailHref}
                          className="inline-block text-xs font-semibold text-[#14532d] underline"
                        >
                          View details
                        </Link>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedToKey(key);
                            setRoute(null);
                            setRouteError(null);
                          }}
                          className="rounded bg-[#14532d] px-2 py-1 text-xs font-semibold text-white hover:bg-[#0f3f22]"
                        >
                          Directions here
                        </button>
                      </div>
                      {item.type === "attraction" && item.slug && (
                        <div className="pt-1">
                          <AddToPlanButton
                            slug={item.slug}
                            name={item.name}
                            compact
                          />
                        </div>
                      )}
                    </div>
                  </Popup>
                </Marker>
              );
            })}
          </MapContainer>
        </div>

        <aside
          aria-labelledby="directions-heading"
          className="order-2 rounded-xl border border-[#d7e2da] bg-white p-4 shadow-sm lg:order-1"
        >
          <h2
            id="directions-heading"
            className="text-base font-bold text-[#14221a]"
          >
            Walking directions
          </h2>

          <div className="mt-3 space-y-3">
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wide text-[#42554a]">
                From
              </p>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={requestLocation}
                  disabled={locState === "locating"}
                  className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-[#14532d] px-3 text-xs font-semibold text-white hover:bg-[#0f3f22] disabled:opacity-60"
                >
                  {locState === "locating" ? "Locating..." : "Use my location"}
                </button>

                <button
                  type="button"
                  onClick={() => setTapStartMode((prev) => !prev)}
                  aria-pressed={tapStartMode}
                  className={
                    tapStartMode
                      ? "inline-flex min-h-[44px] items-center justify-center rounded-lg bg-[#b45309] px-3 text-xs font-semibold text-white"
                      : "inline-flex min-h-[44px] items-center justify-center rounded-lg border border-[#d7e2da] px-3 text-xs font-medium text-[#14221a] hover:bg-[#e6f2ea]"
                  }
                >
                  {tapStartMode ? "Tap map now..." : "Tap map"}
                </button>
              </div>

              <p className="text-xs text-[#42554a]">
                {LOCATION_PRIVACY_NOTICE}
              </p>

              {statusMessage && (
                <p
                  role="status"
                  className="rounded-lg border border-[#d97706] bg-[#fef3c7] px-2.5 py-1.5 text-xs font-medium text-[#78350f]"
                >
                  {statusMessage}
                </p>
              )}

              {approximateWarning && (
                <p
                  role="status"
                  className="rounded-lg border border-[#d97706] bg-[#fef3c7] px-2.5 py-1.5 text-xs font-medium text-[#78350f]"
                >
                  {approximateWarning}
                </p>
              )}

              <div>
                <label
                  htmlFor="route-from-place"
                  className="block text-xs font-medium text-[#42554a]"
                >
                  Or choose a place
                </label>
                <select
                  id="route-from-place"
                  value=""
                  onChange={(event) => {
                    const place = items.find(
                      (i) => getMarkerKey(i) === event.target.value,
                    );
                    if (place) {
                      setManualStart({
                        latitude: place.latitude,
                        longitude: place.longitude,
                        label: place.name,
                      });
                      setRoute(null);
                      setRouteError(null);
                    }
                  }}
                  className="mt-1 min-h-[44px] w-full rounded-lg border border-[#d7e2da] bg-white px-2.5 text-sm text-[#14221a]"
                >
                  <option value="">Select starting place...</option>
                  {items.map((item) => (
                    <option
                      key={`from-${getMarkerKey(item)}`}
                      value={getMarkerKey(item)}
                    >
                      {item.name} ({item.category})
                    </option>
                  ))}
                </select>
              </div>

              {activeStart && (
                <p className="text-xs font-semibold text-[#14532d]">
                  Start: {activeStart.label ?? "Selected location"}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="route-to-place"
                className="block text-xs font-semibold uppercase tracking-wide text-[#42554a]"
              >
                To
              </label>
              <select
                id="route-to-place"
                value={selectedToKey}
                onChange={(event) => {
                  setSelectedToKey(event.target.value);
                  setRoute(null);
                  setRouteError(null);
                }}
                className="mt-1 min-h-[44px] w-full rounded-lg border border-[#d7e2da] bg-white px-2.5 text-sm text-[#14221a]"
              >
                <option value="">Select destination...</option>
                {items.map((item) => (
                  <option
                    key={`to-${getMarkerKey(item)}`}
                    value={getMarkerKey(item)}
                  >
                    {item.name} ({item.category})
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleShowRoute}
                disabled={routeLoading || !activeStart || !selectedToItem}
                className="inline-flex min-h-[44px] flex-1 items-center justify-center rounded-lg bg-[#14532d] px-4 text-sm font-semibold text-white hover:bg-[#0f3f22] disabled:opacity-50"
              >
                {routeLoading ? "Calculating..." : "Show route"}
              </button>

              <button
                type="button"
                onClick={handleSwap}
                disabled={!selectedToItem}
                className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-[#d7e2da] px-3 text-sm font-medium text-[#14221a] hover:bg-[#e6f2ea] disabled:opacity-50"
              >
                Swap
              </button>
            </div>

            {routeError && (
              <div
                role="alert"
                className="rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-xs font-medium text-red-800"
              >
                {routeError}
              </div>
            )}

            {route && selectedToItem && (
              <div className="space-y-2 rounded-lg border border-[#d7e2da] bg-[#f7f9f6] p-3 text-sm">
                <p className="font-bold text-[#14221a]">
                  {formatDistance(route.distanceMeters)} &middot; about{" "}
                  {routeMinutes} min walk
                </p>
                <p className="text-xs text-[#42554a]">
                  Source:{" "}
                  {route.source === "routing-service"
                    ? "OpenRouteService walking route"
                    : "Straight-line estimate"}
                </p>

                {route.source === "straight-line" && (
                  <p className="rounded border border-[#d97706] bg-[#fef3c7] px-2.5 py-1.5 text-xs font-medium text-[#78350f]">
                    Walking route not available — showing straight-line
                    distance.
                  </p>
                )}

                {route.suspicious && (
                  <p className="rounded border border-[#d97706] bg-[#fef3c7] px-2.5 py-1.5 text-xs font-medium text-[#78350f]">
                    This route may not be accurate inside the old town.
                  </p>
                )}

                <a
                  href={`https://www.google.com/maps/dir/?api=1&destination=${selectedToItem.latitude},${selectedToItem.longitude}&travelmode=walking`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[44px] w-full items-center justify-center rounded-lg border border-[#14532d] bg-white px-3 text-xs font-semibold text-[#14532d] hover:bg-[#e6f2ea]"
                >
                  Open in Google Maps
                </a>
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
