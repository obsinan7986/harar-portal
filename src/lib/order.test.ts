import { describe, expect, it } from "vitest";
import { suggestOrder } from "./order";

describe("suggestOrder", () => {
  it("handles 0, 1, and 2 points cleanly", () => {
    expect(suggestOrder([]).orderedSlugs).toEqual([]);
    expect(
      suggestOrder([{ slug: "a", latitude: 9.31, longitude: 42.12 }]).orderedSlugs,
    ).toEqual(["a"]);
    expect(
      suggestOrder([
        { slug: "a", latitude: 9.31, longitude: 42.12 },
        { slug: "b", latitude: 9.312, longitude: 42.122 },
      ]).orderedSlugs,
    ).toEqual(["a", "b"]);
  });

  it("reorders zig-zagging points into nearest-neighbour order and saves distance", () => {
    // Anchor at "start" (9.310), then zig-zags 9.320 -> 9.311 -> 9.319
    const result = suggestOrder([
      { slug: "start", latitude: 9.31, longitude: 42.12 },
      { slug: "far", latitude: 9.32, longitude: 42.12 },
      { slug: "near", latitude: 9.311, longitude: 42.12 },
      { slug: "mid", latitude: 9.319, longitude: 42.12 },
    ]);

    expect(result.orderedSlugs).toEqual(["start", "near", "mid", "far"]);
    expect(result.suggestedMeters).toBeLessThan(result.originalMeters);
    expect(result.savedMeters).toBeGreaterThan(0);
  });

  it("uses external startPoint when provided", () => {
    const result = suggestOrder(
      [
        { slug: "north", latitude: 9.32, longitude: 42.12 },
        { slug: "south", latitude: 9.311, longitude: 42.12 },
      ],
      { latitude: 9.31, longitude: 42.12 },
    );

    expect(result.orderedSlugs).toEqual(["south", "north"]);
    expect(result.savedMeters).toBeGreaterThan(0);
  });
});
