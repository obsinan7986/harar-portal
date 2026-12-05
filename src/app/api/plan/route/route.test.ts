import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const { getWalkingRouteMock } = vi.hoisted(() => ({
  getWalkingRouteMock: vi.fn(),
}));

vi.mock("@/lib/routing", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/routing")>();
  return {
    ...actual,
    getWalkingRoute: getWalkingRouteMock,
  };
});

import { POST } from "./route";

function makeRequest(body: unknown, ip = "127.0.0.1") {
  return new NextRequest("http://localhost:3000/api/plan/route", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-forwarded-for": ip,
    },
    body: JSON.stringify(body),
  });
}

describe("POST /api/plan/route", () => {
  beforeEach(() => {
    getWalkingRouteMock.mockReset();
  });

  it("returns legs and totals including fallback and suspicious flags", async () => {
    getWalkingRouteMock
      .mockResolvedValueOnce({
        distanceMeters: 400,
        durationSeconds: 320,
        geometry: [
          [9.31, 42.12],
          [9.312, 42.122],
        ],
        source: "routing-service",
        suspicious: true,
      })
      .mockResolvedValueOnce({
        distanceMeters: 250,
        durationSeconds: 200,
        geometry: [
          [9.312, 42.122],
          [9.313, 42.123],
        ],
        source: "straight-line",
      });

    const response = await POST(
      makeRequest(
        {
          points: [
            { latitude: 9.31, longitude: 42.12 },
            { latitude: 9.312, longitude: 42.122 },
            { latitude: 9.313, longitude: 42.123 },
          ],
        },
        "10.0.0.1",
      ),
    );

    expect(response.status).toBe(200);
    const data = await response.json();
    expect(data.legs).toHaveLength(2);
    expect(data.legs[0].suspicious).toBe(true);
    expect(data.legs[1].source).toBe("straight-line");
    expect(data.totalDistanceMeters).toBe(650);
    expect(data.totalDurationSeconds).toBe(520);
  });

  it("rejects invalid point counts and coordinates outside Harar", async () => {
    const tooFew = await POST(
      makeRequest({ points: [{ latitude: 9.31, longitude: 42.12 }] }, "10.0.0.2"),
    );
    expect(tooFew.status).toBe(400);

    const outside = await POST(
      makeRequest(
        {
          points: [
            { latitude: 9.0, longitude: 38.75 },
            { latitude: 9.31, longitude: 42.12 },
          ],
        },
        "10.0.0.3",
      ),
    );
    expect(outside.status).toBe(400);
  });
});
