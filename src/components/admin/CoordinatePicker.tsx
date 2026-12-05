"use client";

import "leaflet/dist/leaflet.css";
import { useEffect } from "react";
import L from "leaflet";
import {
  MapContainer,
  Marker,
  TileLayer,
  useMap,
  useMapEvents,
} from "react-leaflet";

const DEFAULT_CENTER: [number, number] = [9.31, 42.12];

const pickerIcon = L.divIcon({
  className: "",
  iconSize: [22, 22],
  iconAnchor: [11, 11],
  html: '<span style="display:block;width:22px;height:22px;border-radius:9999px;background:#14532d;border:3px solid #ffffff;box-shadow:0 0 0 2px #d97706;"></span>',
});

function PickerEvents({
  latitude,
  longitude,
  hasValidCoords,
  onSelect,
}: {
  latitude: number;
  longitude: number;
  hasValidCoords: boolean;
  onSelect: (lat: number, lng: number) => void;
}) {
  const map = useMap();

  useMapEvents({
    click(event) {
      const nextLat = Number(event.latlng.lat.toFixed(6));
      const nextLng = Number(event.latlng.lng.toFixed(6));
      onSelect(nextLat, nextLng);
    },
  });

  useEffect(() => {
    if (hasValidCoords) {
      map.panTo([latitude, longitude]);
    }
  }, [map, latitude, longitude, hasValidCoords]);

  return null;
}

export default function CoordinatePicker({
  latitude,
  longitude,
  onSelect,
}: {
  latitude: number | null;
  longitude: number | null;
  onSelect: (lat: number, lng: number) => void;
}) {
  const hasValidCoords =
    latitude !== null &&
    longitude !== null &&
    Number.isFinite(latitude) &&
    Number.isFinite(longitude) &&
    latitude >= -90 &&
    latitude <= 90 &&
    longitude >= -180 &&
    longitude <= 180;

  const center: [number, number] = hasValidCoords
    ? [latitude, longitude]
    : DEFAULT_CENTER;

  return (
    <div className="h-64 w-full overflow-hidden rounded-lg border border-[#d7e2da] bg-[#e6f2ea]">
      <MapContainer center={center} zoom={15} scrollWheelZoom className="h-full w-full">
        <TileLayer
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors'
        />
        <PickerEvents
          latitude={center[0]}
          longitude={center[1]}
          hasValidCoords={hasValidCoords}
          onSelect={onSelect}
        />
        {hasValidCoords && (
          <Marker position={[latitude, longitude]} icon={pickerIcon} />
        )}
      </MapContainer>
    </div>
  );
}
