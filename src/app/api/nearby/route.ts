import { NextRequest, NextResponse } from "next/server";
import { getNearby, type NearbyPlaceType } from "@/lib/nearby";
import { nearbyQuerySchema } from "@/lib/validation";

const MAX_NEARBY_RESULTS = 50;

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;

  const latRaw = sp.get("lat");
  const lngRaw = sp.get("lng");
  const radiusRaw = sp.get("radius");
  const typeRaw = sp.get("type");
  const categoryRaw = sp.get("categoryId");

  const parsed = nearbyQuerySchema.safeParse({
    lat: latRaw !== null ? Number(latRaw) : Number.NaN,
    lng: lngRaw !== null ? Number(lngRaw) : Number.NaN,
    radius: radiusRaw ? Number(radiusRaw) : undefined,
    type: typeRaw || undefined,
    categoryId: categoryRaw ? Number(categoryRaw) : undefined,
  });

  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Invalid nearby query parameters.",
        details: parsed.error.issues[0]?.message ?? "Invalid parameters",
      },
      { status: 400 },
    );
  }

  const types: NearbyPlaceType[] =
    parsed.data.type === "all"
      ? ["attraction", "facility"]
      : [parsed.data.type];

  const results = await getNearby({
    latitude: parsed.data.lat,
    longitude: parsed.data.lng,
    radiusMeters: parsed.data.radius,
    types,
    categoryId: parsed.data.categoryId,
  });

  return NextResponse.json({
    items: results.slice(0, MAX_NEARBY_RESULTS),
    total: results.length,
  });
}
