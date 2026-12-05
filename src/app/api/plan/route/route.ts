import { NextRequest, NextResponse } from "next/server";
import { checkRouteRateLimit } from "@/lib/rate-limit";
import {
  buildStraightLineRoute,
  getWalkingRoute,
  type WalkingRouteResult,
} from "@/lib/routing";
import { planRouteRequestSchema } from "@/lib/validation";

const OVERALL_TIMEOUT_MS = 15_000;

function getClientIp(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0]?.trim() || "unknown";
  }
  return request.headers.get("x-real-ip")?.trim() || "unknown";
}

export async function POST(request: NextRequest) {
  const ip = getClientIp(request);
  if (!checkRouteRateLimit(ip)) {
    return NextResponse.json(
      {
        error:
          "Too many route requests. Please wait a few minutes and try again.",
      },
      { status: 429 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body." },
      { status: 400 },
    );
  }

  const parsed = planRouteRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Invalid plan route points.",
        details:
          parsed.error.issues[0]?.message ??
          "Points must be 2 to 10 coordinates inside the Harar area.",
      },
      { status: 400 },
    );
  }

  const points = parsed.data.points;
  const deadline = Date.now() + OVERALL_TIMEOUT_MS;
  const legs: WalkingRouteResult[] = [];

  for (let i = 0; i < points.length - 1; i += 1) {
    const from = points[i];
    const to = points[i + 1];

    if (Date.now() >= deadline) {
      legs.push(buildStraightLineRoute(from, to));
    } else {
      const leg = await getWalkingRoute(from, to);
      legs.push(leg);
    }
  }

  const totalDistanceMeters = legs.reduce(
    (sum, leg) => sum + leg.distanceMeters,
    0,
  );
  const totalDurationSeconds = legs.reduce(
    (sum, leg) => sum + leg.durationSeconds,
    0,
  );

  return NextResponse.json({
    legs,
    totalDistanceMeters,
    totalDurationSeconds,
  });
}
