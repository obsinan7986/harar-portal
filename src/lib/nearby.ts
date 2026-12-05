import { Status } from "../generated/prisma/client";
import { prisma } from "./db";
import {
  type Coord,
  haversineMeters,
  walkingMinutesEstimate,
} from "./distance";
import { shouldIncludeDrafts } from "./queries";

const EARTH_RADIUS_METERS = 6371000;

export type BoundingBox = {
  minLat: number;
  maxLat: number;
  minLng: number;
  maxLng: number;
};

/**
 * Computes an approximate latitude/longitude bounding box around a coordinate
 * for pre-filtering database rows before exact Haversine distance calculation.
 */
export function boundingBox(coord: Coord, radiusMeters: number): BoundingBox {
  const safeRadius = Math.max(0, radiusMeters);
  const latDelta = (safeRadius / EARTH_RADIUS_METERS) * (180 / Math.PI);
  const cosLat = Math.max(0.01, Math.cos((coord.latitude * Math.PI) / 180));
  const lngDelta = latDelta / cosLat;

  return {
    minLat: Math.max(-90, coord.latitude - latDelta),
    maxLat: Math.min(90, coord.latitude + latDelta),
    minLng: Math.max(-180, coord.longitude - lngDelta),
    maxLng: Math.min(180, coord.longitude + lngDelta),
  };
}

export type NearbyPlaceType = "attraction" | "facility";

export type NearbyItem = {
  id: number;
  name: string;
  slug: string | null;
  type: NearbyPlaceType;
  categoryId: number;
  categoryName: string;
  latitude: number;
  longitude: number;
  distanceMeters: number;
  walkingMinutes: number;
};

export type GetNearbyOptions = {
  latitude: number;
  longitude: number;
  radiusMeters?: number;
  types?: NearbyPlaceType[];
  categoryId?: number;
  excludeAttractionId?: number;
};

export async function getNearby({
  latitude,
  longitude,
  radiusMeters = 500,
  types = ["attraction", "facility"],
  categoryId,
  excludeAttractionId,
}: GetNearbyOptions): Promise<NearbyItem[]> {
  const origin: Coord = { latitude, longitude };
  const box = boundingBox(origin, radiusMeters);
  const statusFilter = shouldIncludeDrafts() ? undefined : Status.PUBLISHED;

  const includeAttractions = types.includes("attraction");
  const includeFacilities = types.includes("facility");

  const boxFilter = {
    latitude: { gte: box.minLat, lte: box.maxLat },
    longitude: { gte: box.minLng, lte: box.maxLng },
    ...(statusFilter ? { status: statusFilter } : {}),
    ...(categoryId ? { categoryId } : {}),
  };

  const [attractions, facilities] = await Promise.all([
    includeAttractions
      ? prisma.attraction.findMany({
          where: {
            ...boxFilter,
            ...(excludeAttractionId
              ? { id: { not: excludeAttractionId } }
              : {}),
          },
          select: {
            id: true,
            slug: true,
            nameEn: true,
            latitude: true,
            longitude: true,
            categoryId: true,
            category: { select: { name: true } },
          },
        })
      : Promise.resolve([]),
    includeFacilities
      ? prisma.facility.findMany({
          where: boxFilter,
          select: {
            id: true,
            name: true,
            latitude: true,
            longitude: true,
            categoryId: true,
            category: { select: { name: true } },
          },
        })
      : Promise.resolve([]),
  ]);

  const combined: NearbyItem[] = [];

  for (const item of attractions) {
    const distanceMeters = Math.round(haversineMeters(origin, item));
    if (distanceMeters <= radiusMeters) {
      combined.push({
        id: item.id,
        name: item.nameEn,
        slug: item.slug,
        type: "attraction",
        categoryId: item.categoryId,
        categoryName: item.category.name,
        latitude: item.latitude,
        longitude: item.longitude,
        distanceMeters,
        walkingMinutes: walkingMinutesEstimate(distanceMeters),
      });
    }
  }

  for (const item of facilities) {
    const distanceMeters = Math.round(haversineMeters(origin, item));
    if (distanceMeters <= radiusMeters) {
      combined.push({
        id: item.id,
        name: item.name,
        slug: null,
        type: "facility",
        categoryId: item.categoryId,
        categoryName: item.category.name,
        latitude: item.latitude,
        longitude: item.longitude,
        distanceMeters,
        walkingMinutes: walkingMinutesEstimate(distanceMeters),
      });
    }
  }

  combined.sort((a, b) => a.distanceMeters - b.distanceMeters);
  return combined;
}
