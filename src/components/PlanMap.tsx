"use client";

import "leaflet/dist/leaflet.css";
import { useEffect } from "react";
import L from "leaflet";
import {
  MapContainer,
  Marker,
  Polyline,
  Popup,
  TileLayer,
  useMap,
} from "react-leaflet";
import type { Coord } from "@/lib/distance";
import type { WalkingRouteResult } from "@/lib/routing";

const HARAR_CENTER: [number, number] = [9.31, 42.12];

export type PlanMapStop = {
  slug: string;
  name: string;
  category: string;
  latitude: number;
  longitude: number;
  number: number;
};

function createNumberedIcon(number: number) {
  return L.divIcon({
    className: "",
    iconSize: [26, 26],
    iconAnchor: [13, 13],
    popupAnchor: [0, -13],
    html: `<span style="display:flex;align-items:center;justify-content:center;width:26px;height:26px;border-radius:9999px;background:#14532d;color:#ffffff;font-size:12px;font-weight:700;border:2px solid #ffffff;box-shadow:0 1px 4px rgba(0,0,0,0.35);">${number}</span>`,
  });
}

const startIcon = L.divIcon({
  className: "",
  iconSize: [24, 24],
  iconAnchor: [12, 12],
  popupAnchor: [0, -12],
  html: '<span style="display:flex;align-items:center;justify-content:center;width:24px;height:24px;border-radius:9999px;background:#0284c7;color:#ffffff;font-size:12px;font-weight:700;border:2px solid #ffffff;box-shadow:0 1px 4px rgba(0,0,0,0.35);">S</span>',
});

function PlanMapBounds({
  stops,
  startPoint,
  legs,
}: {
  stops: PlanMapStop[];
  startPoint: Coord | null;
  legs: WalkingRouteResult[];
}) {
  const map = useMap();

  useEffect(() => {
    const coords: [number, number][] = [];
    if (startPoint) {
      coords.push([startPoint.latitude, startPoint.longitude]);
    }
    for (const stop of stops) {
      coords.push([stop.latitude, stop.longitude]);
    }
    for (const leg of legs) {
      for (const point of leg.geometry) {
        coords.push(point);
      }
    }

    if (coords.length > 0) {
      map.fitBounds(L.latLngBounds(coords), { padding: [40, 40], maxZoom: 16 });
    } else {
      map.setView(HARAR_CENTER, 15);
    }
  }, [map, stops, startPoint, legs]);

  return null;
}

export default function PlanMap({
  stops,
  startPoint,
  legs,
}: {
  stops: PlanMapStop[];
  startPoint: (Coord & { label?: string }) | null;
  legs: WalkingRouteResult[];
}) {
  return (
    <div className="h-80 w-full overflow-hidden rounded-xl border border-[#d7e2da] bg-[#e6f2ea] shadow-sm sm:h-96">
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

        <PlanMapBounds stops={stops} startPoint={startPoint} legs={legs} />

        {startPoint && (
          <Marker
            position={[startPoint.latitude, startPoint.longitude]}
            icon={startIcon}
          >
            <Popup>
              <p className="text-xs font-semibold text-[#14221a]">
                Start: {startPoint.label ?? "Starting point"}
              </p>
            </Popup>
          </Marker>
        )}

        {stops.map((stop) => (
          <Marker
            key={stop.slug}
            position={[stop.latitude, stop.longitude]}
            icon={createNumberedIcon(stop.number)}
          >
            <Popup>
              <div className="space-y-0.5">
                <p className="text-xs font-semibold text-[#92400e]">
                  Stop {stop.number} &middot; {stop.category}
                </p>
                <p className="text-sm font-bold text-[#14221a]">{stop.name}</p>
              </div>
            </Popup>
          </Marker>
        ))}

        {legs.map((leg, index) => (
          <Polyline
            key={`leg-${index}`}
            positions={leg.geometry}
            pathOptions={{
              color: leg.source === "routing-service" ? "#14532d" : "#b45309",
              weight: 4,
              opacity: 0.9,
              dashArray: leg.source === "straight-line" ? "8 8" : undefined,
            }}
          />
        ))}
      </MapContainer>
    </div>
  );
}
