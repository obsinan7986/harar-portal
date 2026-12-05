import { describe, expect, it } from "vitest";
import {
  addStop,
  calculatePlanTotals,
  clearPlan,
  createEmptyPlan,
  loadPlan,
  MAX_PLAN_STOPS,
  moveStop,
  parseStoredPlan,
  removeStop,
  savePlan,
  setMinutes,
} from "./plan";

describe("visit plan helpers", () => {
  it("adds stops, rejects duplicates, and enforces the 10-stop limit", () => {
    let plan = createEmptyPlan();

    for (let i = 1; i <= MAX_PLAN_STOPS; i += 1) {
      const res = addStop(plan, `stop-${i}`);
      expect(res.ok).toBe(true);
      plan = res.plan;
    }

    expect(plan.stops).toHaveLength(10);
    expect(plan.stops[0]).toEqual({ slug: "stop-1", minutes: 20 });

    const dup = addStop(plan, "stop-1");
    expect(dup.ok).toBe(false);
    expect(dup.reason).toBe("duplicate");

    const overLimit = addStop(plan, "stop-11");
    expect(overLimit.ok).toBe(false);
    expect(overLimit.reason).toBe("limit-reached");
  });

  it("removes and reorders stops cleanly", () => {
    let plan = createEmptyPlan();
    plan = addStop(plan, "a").plan;
    plan = addStop(plan, "b").plan;
    plan = addStop(plan, "c").plan;

    plan = moveStop(plan, 2, 0);
    expect(plan.stops.map((s) => s.slug)).toEqual(["c", "a", "b"]);

    plan = removeStop(plan, "a");
    expect(plan.stops.map((s) => s.slug)).toEqual(["c", "b"]);

    plan = clearPlan();
    expect(plan.stops).toEqual([]);
  });

  it("clamps minutes between 5 and 180", () => {
    let plan = addStop(createEmptyPlan(), "gate").plan;
    plan = setMinutes(plan, "gate", 2);
    expect(plan.stops[0].minutes).toBe(5);

    plan = setMinutes(plan, "gate", 300);
    expect(plan.stops[0].minutes).toBe(180);

    plan = setMinutes(plan, "gate", Number.NaN);
    expect(plan.stops[0].minutes).toBe(20);
  });

  it("ignores corrupted or invalid JSON and survives blocked storage", () => {
    expect(parseStoredPlan("not-valid-json").stops).toEqual([]);
    expect(
      parseStoredPlan(JSON.stringify({ version: 2, stops: [] })).stops,
    ).toEqual([]);
    expect(
      parseStoredPlan(
        JSON.stringify({
          version: 1,
          stops: [
            { slug: "dup", minutes: 20 },
            { slug: "dup", minutes: 20 },
          ],
        }),
      ).stops,
    ).toEqual([]);

    const brokenStorage = {
      getItem: () => {
        throw new Error("SecurityError");
      },
      setItem: () => {
        throw new Error("QuotaExceededError");
      },
    };

    expect(loadPlan(brokenStorage).stops).toEqual([]);
    expect(savePlan(createEmptyPlan(), brokenStorage)).toBe(false);
  });

  it("calculates walking and outing totals excluding unavailable stops", () => {
    const totals = calculatePlanTotals(
      [
        { minutes: 20, available: true },
        { minutes: 45, available: false },
        { minutes: 30, available: true },
      ],
      [
        { distanceMeters: 400, durationSeconds: 300 },
        { distanceMeters: 600, durationSeconds: 420 },
      ],
    );

    expect(totals.totalWalkingMeters).toBe(1000);
    expect(totals.totalWalkingMinutes).toBe(12);
    expect(totals.totalStopMinutes).toBe(50);
    expect(totals.totalOutingMinutes).toBe(62);
  });
});
