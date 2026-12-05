import { NextRequest, NextResponse } from "next/server";
import { checkRouteRateLimit } from "@/lib/rate-limit";
import { getWalkingRoute } from "@/lib/routing";
import { routeRequestSchema } from "@/lib/validation";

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
        error: "Too many route requests. Please wait a few minutes and try again.",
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

  const parsed = routeRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Invalid route coordinates.",
        details:
          parsed.error.issues[0]?.message ??
          "Coordinates must be inside the Harar area.",
      },
      { status: 400 },
    );
  }

  const route = await getWalkingRoute(parsed.data.from, parsed.data.to);
  return NextResponse.json(route);
}
