import { describe, expect, it } from "vitest";
import {
  formatDistance,
  haversineMeters,
  walkingMinutesEstimate,
} from "./distance";

describe("distance utilities", () => {
  it("returns 0 for the same point", () => {
    const point = { latitude: 9.3106, longitude: 42.1234 };
    expect(haversineMeters(point, point)).toBe(0);
  });

  it("calculates 1 degree of latitude as about 111195 m (+/- 200 m)", () => {
    const a = { latitude: 9.0, longitude: 42.12 };
    const b = { latitude: 10.0, longitude: 42.12 };
    const meters = haversineMeters(a, b);
    expect(Math.abs(meters - 111195)).toBeLessThanOrEqual(200);
  });

  it("is symmetric from A to B and B to A", () => {
    const a = { latitude: 9.3102, longitude: 42.1215 };
    const b = { latitude: 9.3145, longitude: 42.1288 };
    expect(haversineMeters(a, b)).toBeCloseTo(haversineMeters(b, a), 6);
  });

  it('formats distances below 1000 m as "850 m" and >= 1000 m as "1.2 km"', () => {
    expect(formatDistance(850)).toBe("850 m");
    expect(formatDistance(1234)).toBe("1.2 km");
  });

  it("estimates 60 minutes walking for 4500 m at default 4.5 km/h", () => {
    expect(walkingMinutesEstimate(4500)).toBe(60);
  });
});
