export type Coord = {
  latitude: number;
  longitude: number;
};

const EARTH_RADIUS_METERS = 6371000;

function toRadians(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

/**
 * Straight-line distance in metres between two coordinates using the Haversine formula
 * with an Earth radius of 6,371,000 m.
 */
export function haversineMeters(a: Coord, b: Coord): number {
  const dLat = toRadians(b.latitude - a.latitude);
  const dLon = toRadians(b.longitude - a.longitude);
  const lat1 = toRadians(a.latitude);
  const lat2 = toRadians(b.latitude);

  const sinLat = Math.sin(dLat / 2);
  const sinLon = Math.sin(dLon / 2);
  const h = Math.min(
    1,
    sinLat * sinLat + Math.cos(lat1) * Math.cos(lat2) * sinLon * sinLon,
  );

  return 2 * EARTH_RADIUS_METERS * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

/**
 * Rounded walking duration in minutes at the given speed (default 4.5 km/h).
 * Note: This is only an estimate used when the routing service is not available.
 */
export function walkingMinutesEstimate(
  meters: number,
  speedKmh = 4.5,
): number {
  if (meters <= 0 || speedKmh <= 0) {
    return 0;
  }
  const metersPerMinute = (speedKmh * 1000) / 60;
  return Math.round(meters / metersPerMinute);
}

/**
 * Formats a distance in metres as "850 m" below 1000 m, or "1.2 km" with one decimal otherwise.
 */
export function formatDistance(meters: number): string {
  if (meters < 1000) {
    return `${Math.round(meters)} m`;
  }
  return `${(meters / 1000).toFixed(1)} km`;
}
