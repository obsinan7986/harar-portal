import {
  type Coord,
  haversineMeters,
  walkingMinutesEstimate,
} from "./distance";

export type WalkingRouteResult = {
  distanceMeters: number;
  durationSeconds: number;
  geometry: [number, number][]; // [latitude, longitude] points
  source: "routing-service" | "straight-line";
  suspicious?: boolean;
};

export type RoutingProvider = {
  getWalkingRoute(from: Coord, to: Coord): Promise<WalkingRouteResult>;
};

const ORS_ENDPOINT =
  "https://api.openrouteservice.org/v2/directions/foot-walking/geojson";
const ORS_TIMEOUT_MS = 8000;
const CACHE_TTL_MS = 10 * 60 * 1000;

type CacheEntry = {
  value: WalkingRouteResult;
  expiresAt: number;
};

const routeCache = new Map<string, CacheEntry>();

function cacheKey(from: Coord, to: Coord): string {
  return `${from.latitude.toFixed(5)},${from.longitude.toFixed(5)}->${to.latitude.toFixed(5)},${to.longitude.toFixed(5)}`;
}

export function clearRouteCache(): void {
  routeCache.clear();
}

export function buildStraightLineRoute(
  from: Coord,
  to: Coord,
): WalkingRouteResult {
  const distanceMeters = Math.round(haversineMeters(from, to));
  const durationSeconds = walkingMinutesEstimate(distanceMeters) * 60;
  return {
    distanceMeters,
    durationSeconds,
    geometry: [
      [from.latitude, from.longitude],
      [to.latitude, to.longitude],
    ],
    source: "straight-line",
  };
}

type OrsGeoJsonResponse = {
  features?: Array<{
    geometry?: {
      type?: string;
      coordinates?: unknown;
    };
    properties?: {
      summary?: {
        distance?: unknown;
        duration?: unknown;
      };
    };
  }>;
};

export function parseOrsGeoJson(
  payload: unknown,
  from: Coord,
  to: Coord,
): WalkingRouteResult | null {
  if (!payload || typeof payload !== "object") {
    return null;
  }

  const feature = (payload as OrsGeoJsonResponse).features?.[0];
  const rawCoords = feature?.geometry?.coordinates;
  const summary = feature?.properties?.summary;

  if (!Array.isArray(rawCoords) || rawCoords.length < 2 || !summary) {
    return null;
  }

  const distance = Number(summary.distance);
  const duration = Number(summary.duration);
  if (!Number.isFinite(distance) || !Number.isFinite(duration)) {
    return null;
  }

  const geometry: [number, number][] = [];
  for (const point of rawCoords) {
    if (
      !Array.isArray(point) ||
      point.length < 2 ||
      typeof point[0] !== "number" ||
      typeof point[1] !== "number"
    ) {
      return null;
    }
    // GeoJSON coordinates are [longitude, latitude]; Leaflet expects [latitude, longitude].
    geometry.push([point[1], point[0]]);
  }

  const distanceMeters = Math.round(distance);
  const straightLine = haversineMeters(from, to);
  const suspicious =
    straightLine > 0 && distanceMeters > straightLine * 3 ? true : undefined;

  return {
    distanceMeters,
    durationSeconds: Math.round(duration),
    geometry,
    source: "routing-service",
    ...(suspicious ? { suspicious: true } : {}),
  };
}

export type WalkingRouteOptions = {
  apiKey?: string;
  fetchImpl?: typeof fetch;
  useCache?: boolean;
};

/**
 * Fetches a walking route from OpenRouteService (foot-walking GeoJSON),
 * falling back cleanly to a straight-line estimate if the key is missing,
 * the request times out (8s), or the service fails.
 */
export async function getWalkingRoute(
  from: Coord,
  to: Coord,
  options: WalkingRouteOptions = {},
): Promise<WalkingRouteResult> {
  const apiKey = (options.apiKey ?? process.env.ORS_API_KEY)?.trim();
  const useCache = options.useCache ?? true;

  if (!apiKey) {
    return buildStraightLineRoute(from, to);
  }

  const key = cacheKey(from, to);
  if (useCache) {
    const cached = routeCache.get(key);
    if (cached && Date.now() < cached.expiresAt) {
      return cached.value;
    }
  }

  const fetchFn = options.fetchImpl ?? globalThis.fetch;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), ORS_TIMEOUT_MS);

  try {
    const response = await fetchFn(ORS_ENDPOINT, {
      method: "POST",
      headers: {
        Authorization: apiKey,
        "Content-Type": "application/json; charset=utf-8",
        Accept:
          "application/json, application/geo+json, application/gpx+xml, img/png; charset=utf-8",
      },
      body: JSON.stringify({
        coordinates: [
          [from.longitude, from.latitude],
          [to.longitude, to.latitude],
        ],
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      return buildStraightLineRoute(from, to);
    }

    const data: unknown = await response.json();
    const parsed = parseOrsGeoJson(data, from, to);
    if (!parsed) {
      return buildStraightLineRoute(from, to);
    }

    if (useCache) {
      routeCache.set(key, {
        value: parsed,
        expiresAt: Date.now() + CACHE_TTL_MS,
      });
    }

    return parsed;
  } catch {
    return buildStraightLineRoute(from, to);
  } finally {
    clearTimeout(timeout);
  }
}

export const openRouteServiceProvider: RoutingProvider = {
  getWalkingRoute: (from, to) => getWalkingRoute(from, to),
};
