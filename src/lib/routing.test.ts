import { beforeEach, describe, expect, it, vi } from "vitest";
import { clearRouteCache, getWalkingRoute } from "./routing";

const FROM = { latitude: 9.31, longitude: 42.12 };
const TO = { latitude: 9.312, longitude: 42.122 }; // ~312 m straight line

describe("routing service", () => {
  beforeEach(() => {
    clearRouteCache();
  });

  it("parses an OpenRouteService GeoJSON response cleanly", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        features: [
          {
            geometry: {
              type: "LineString",
              coordinates: [
                [42.12, 9.31],
                [42.121, 9.311],
                [42.122, 9.312],
              ],
            },
            properties: {
              summary: {
                distance: 420,
                duration: 336,
              },
            },
          },
        ],
      }),
    }) as unknown as typeof fetch;

    const result = await getWalkingRoute(FROM, TO, {
      apiKey: "fake-test-key",
      fetchImpl: fetchMock,
      useCache: false,
    });

    expect(result.source).toBe("routing-service");
    expect(result.distanceMeters).toBe(420);
    expect(result.durationSeconds).toBe(336);
    expect(result.geometry).toEqual([
      [9.31, 42.12],
      [9.311, 42.121],
      [9.312, 42.122],
    ]);
    expect(result.suspicious).toBeUndefined();
  });

  it("marks suspicious: true when route distance exceeds 3x straight-line distance", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        features: [
          {
            geometry: {
              type: "LineString",
              coordinates: [
                [42.12, 9.31],
                [42.122, 9.312],
              ],
            },
            properties: {
              summary: {
                distance: 1500, // > 3x ~312 m
                duration: 1200,
              },
            },
          },
        ],
      }),
    }) as unknown as typeof fetch;

    const result = await getWalkingRoute(FROM, TO, {
      apiKey: "fake-test-key",
      fetchImpl: fetchMock,
      useCache: false,
    });

    expect(result.source).toBe("routing-service");
    expect(result.suspicious).toBe(true);
  });

  it("falls back to straight-line on timeout or network error", async () => {
    const fetchMock = vi
      .fn()
      .mockRejectedValue(new DOMException("Aborted", "AbortError")) as unknown as typeof fetch;

    const result = await getWalkingRoute(FROM, TO, {
      apiKey: "fake-test-key",
      fetchImpl: fetchMock,
      useCache: false,
    });

    expect(result.source).toBe("straight-line");
    expect(result.geometry).toEqual([
      [FROM.latitude, FROM.longitude],
      [TO.latitude, TO.longitude],
    ]);
    expect(result.distanceMeters).toBeGreaterThan(250);
  });

  it("falls back to straight-line on non-OK HTTP status or bad payload", async () => {
    const badStatusFetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 502,
    }) as unknown as typeof fetch;

    const res1 = await getWalkingRoute(FROM, TO, {
      apiKey: "fake-test-key",
      fetchImpl: badStatusFetch,
      useCache: false,
    });
    expect(res1.source).toBe("straight-line");

    const badPayloadFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ features: [] }),
    }) as unknown as typeof fetch;

    const res2 = await getWalkingRoute(FROM, TO, {
      apiKey: "fake-test-key",
      fetchImpl: badPayloadFetch,
      useCache: false,
    });
    expect(res2.source).toBe("straight-line");
  });

  it("returns straight-line without calling fetch when ORS_API_KEY is missing", async () => {
    const fetchMock = vi.fn() as unknown as typeof fetch;

    const result = await getWalkingRoute(FROM, TO, {
      apiKey: "",
      fetchImpl: fetchMock,
      useCache: false,
    });

    expect(fetchMock).not.toHaveBeenCalled();
    expect(result.source).toBe("straight-line");
  });
});
