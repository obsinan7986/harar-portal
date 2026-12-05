import { describe, expect, it } from "vitest";
import { detectImageType } from "./storage";
import {
  adminAttractionSchema,
  adminFacilitySchema,
  categorySchema,
  createAttractionSchema,
  isInsideHararBounds,
  nearbyQuerySchema,
  planRouteRequestSchema,
  routeRequestSchema,
} from "./validation";

describe("validation schemas", () => {
  it("accepts valid attraction data", () => {
    const result = adminAttractionSchema.safeParse({
      nameEn: "Erer Gate",
      slug: "erer-gate",
      categoryId: 1,
      description: "Historic eastern gate of the Harar Jugol wall.",
      latitude: 9.31,
      longitude: 42.12,
      source: "Field verification 2026",
      status: "PUBLISHED",
    });
    expect(result.success).toBe(true);
  });

  it("rejects missing name", () => {
    const result = adminAttractionSchema.safeParse({
      nameEn: "   ",
      slug: "erer-gate",
      categoryId: 1,
      description: "Historic gate",
      latitude: 9.31,
      longitude: 42.12,
      status: "DRAFT",
    });
    expect(result.success).toBe(false);
  });

  it("rejects invalid latitude outside [-90, 90]", () => {
    const result = adminAttractionSchema.safeParse({
      nameEn: "Erer Gate",
      slug: "erer-gate",
      categoryId: 1,
      description: "Historic gate",
      latitude: 95,
      longitude: 42.12,
      status: "DRAFT",
    });
    expect(result.success).toBe(false);
  });

  it("rejects description exceeding maximum length", () => {
    const result = createAttractionSchema.safeParse({
      nameEn: "Erer Gate",
      categoryId: 1,
      description: "a".repeat(2001),
      latitude: 9.31,
      longitude: 42.12,
    });
    expect(result.success).toBe(false);
  });

  it("requires a source when publishing an attraction or facility", () => {
    const attraction = adminAttractionSchema.safeParse({
      nameEn: "Erer Gate",
      slug: "erer-gate",
      categoryId: 1,
      description: "Historic gate",
      latitude: 9.31,
      longitude: 42.12,
      status: "PUBLISHED",
    });
    expect(attraction.success).toBe(false);

    const facility = adminFacilitySchema.safeParse({
      name: "Sample Hotel",
      categoryId: 2,
      latitude: 9.31,
      longitude: 42.12,
      status: "PUBLISHED",
    });
    expect(facility.success).toBe(false);
  });

  it("detects rough Harar bounds for warning without blocking", () => {
    expect(isInsideHararBounds(9.31, 42.12)).toBe(true);
    expect(isInsideHararBounds(9.0, 38.75)).toBe(false);

    const outsideDraft = adminFacilitySchema.safeParse({
      name: "Remote Office",
      categoryId: 2,
      latitude: 9.0,
      longitude: 38.75,
      status: "DRAFT",
    });
    expect(outsideDraft.success).toBe(true);
  });

  it("validates categories and image file signatures", () => {
    expect(
      categorySchema.safeParse({ name: "Museum", type: "ATTRACTION" }).success,
    ).toBe(true);
    expect(
      categorySchema.safeParse({ name: "", type: "ATTRACTION" }).success,
    ).toBe(false);

    expect(
      detectImageType(Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0])),
    ).toBe("jpg");
    expect(
      detectImageType(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0])),
    ).toBe("png");
    expect(detectImageType(Buffer.from("not an image at all"))).toBeNull();
  });

  it("validates routeRequestSchema within extended Harar bounds", () => {
    expect(
      routeRequestSchema.safeParse({
        from: { latitude: 9.31, longitude: 42.12 },
        to: { latitude: 9.315, longitude: 42.125 },
      }).success,
    ).toBe(true);

    // Outside extended Harar bounds (Addis Ababa)
    expect(
      routeRequestSchema.safeParse({
        from: { latitude: 9.0, longitude: 38.75 },
        to: { latitude: 9.31, longitude: 42.12 },
      }).success,
    ).toBe(false);

    // Invalid numbers (NaN)
    expect(
      routeRequestSchema.safeParse({
        from: { latitude: Number.NaN, longitude: 42.12 },
        to: { latitude: 9.31, longitude: 42.12 },
      }).success,
    ).toBe(false);
  });

  it("validates nearbyQuerySchema allowed radii", () => {
    expect(
      nearbyQuerySchema.safeParse({
        lat: 9.31,
        lng: 42.12,
        radius: 500,
        type: "all",
      }).success,
    ).toBe(true);

    expect(
      nearbyQuerySchema.safeParse({
        lat: 9.31,
        lng: 42.12,
        radius: 300,
      }).success,
    ).toBe(false);
  });

  it("validates planRouteRequestSchema for 2-10 points inside Harar", () => {
    const validTwo = planRouteRequestSchema.safeParse({
      points: [
        { latitude: 9.31, longitude: 42.12 },
        { latitude: 9.312, longitude: 42.122 },
      ],
    });
    expect(validTwo.success).toBe(true);

    const tenPoints = Array.from({ length: 10 }, (_, idx) => ({
      latitude: 9.31 + idx * 0.001,
      longitude: 42.12,
    }));
    expect(planRouteRequestSchema.safeParse({ points: tenPoints }).success).toBe(
      true,
    );

    const onePoint = planRouteRequestSchema.safeParse({
      points: [{ latitude: 9.31, longitude: 42.12 }],
    });
    expect(onePoint.success).toBe(false);

    const elevenPoints = Array.from({ length: 11 }, (_, idx) => ({
      latitude: 9.31 + idx * 0.001,
      longitude: 42.12,
    }));
    expect(
      planRouteRequestSchema.safeParse({ points: elevenPoints }).success,
    ).toBe(false);

    const outside = planRouteRequestSchema.safeParse({
      points: [
        { latitude: 9.0, longitude: 38.75 },
        { latitude: 9.31, longitude: 42.12 },
      ],
    });
    expect(outside.success).toBe(false);

    const nanPoint = planRouteRequestSchema.safeParse({
      points: [
        { latitude: Number.NaN, longitude: 42.12 },
        { latitude: 9.31, longitude: 42.12 },
      ],
    });
    expect(nanPoint.success).toBe(false);
  });
});
