import { beforeEach, describe, expect, it, vi } from "vitest";

const { attractionFindManyMock, facilityFindManyMock } = vi.hoisted(() => ({
  attractionFindManyMock: vi.fn(),
  facilityFindManyMock: vi.fn(),
}));

vi.mock("./db", () => ({
  prisma: {
    attraction: { findMany: attractionFindManyMock },
    facility: { findMany: facilityFindManyMock },
  },
}));

import { boundingBox, getNearby } from "./nearby";

describe("nearby helpers", () => {
  beforeEach(() => {
    attractionFindManyMock.mockReset();
    facilityFindManyMock.mockReset();
  });

  it("computes a bounding box around a coordinate", () => {
    const box = boundingBox({ latitude: 9.31, longitude: 42.12 }, 500);
    expect(box.minLat).toBeLessThan(9.31);
    expect(box.maxLat).toBeGreaterThan(9.31);
    expect(box.minLng).toBeLessThan(42.12);
    expect(box.maxLng).toBeGreaterThan(42.12);
  });

  it("sorts nearby attractions and facilities by distance and filters by radius", async () => {
    attractionFindManyMock.mockResolvedValue([
      {
        id: 1,
        slug: "far-gate",
        nameEn: "Far Gate",
        latitude: 9.318, // ~890 m north
        longitude: 42.12,
        categoryId: 1,
        category: { name: "Gate" },
      },
      {
        id: 2,
        slug: "close-museum",
        nameEn: "Close Museum",
        latitude: 9.311, // ~111 m north
        longitude: 42.12,
        categoryId: 4,
        category: { name: "Museum" },
      },
    ]);

    facilityFindManyMock.mockResolvedValue([
      {
        id: 10,
        name: "Nearby Cafe",
        latitude: 9.312, // ~222 m north
        longitude: 42.12,
        categoryId: 11,
        category: { name: "Cafe" },
      },
    ]);

    const items = await getNearby({
      latitude: 9.31,
      longitude: 42.12,
      radiusMeters: 500,
    });

    expect(items).toHaveLength(2);
    expect(items.map((i) => i.name)).toEqual(["Close Museum", "Nearby Cafe"]);
    expect(items[0].distanceMeters).toBeLessThan(items[1].distanceMeters);
    expect(items[0].walkingMinutes).toBeGreaterThan(0);
  });

  it("filters by requested type", async () => {
    facilityFindManyMock.mockResolvedValue([
      {
        id: 10,
        name: "Nearby Cafe",
        latitude: 9.3105,
        longitude: 42.12,
        categoryId: 11,
        category: { name: "Cafe" },
      },
    ]);

    const items = await getNearby({
      latitude: 9.31,
      longitude: 42.12,
      radiusMeters: 500,
      types: ["facility"],
    });

    expect(attractionFindManyMock).not.toHaveBeenCalled();
    expect(items).toHaveLength(1);
    expect(items[0].type).toBe("facility");
  });
});
