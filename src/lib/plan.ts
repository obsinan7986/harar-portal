import { z } from "zod";

export const PLAN_STORAGE_KEY = "harar-plan-v1";
export const MAX_PLAN_STOPS = 10;
export const DEFAULT_STOP_MINUTES = 20;
export const MIN_STOP_MINUTES = 5;
export const MAX_STOP_MINUTES = 180;

export type PlanStop = {
  slug: string;
  minutes: number;
};

export type VisitPlan = {
  version: 1;
  stops: PlanStop[];
};

export type PlanMutationResult = {
  plan: VisitPlan;
  ok: boolean;
  reason?: "duplicate" | "limit-reached" | "invalid-slug" | "not-found";
  message?: string;
};

const planStopSchema = z.object({
  slug: z.string().trim().min(1).max(200),
  minutes: z
    .number()
    .int()
    .min(MIN_STOP_MINUTES)
    .max(MAX_STOP_MINUTES),
});

const storedPlanSchema = z
  .object({
    version: z.literal(1),
    stops: z.array(planStopSchema).max(MAX_PLAN_STOPS),
  })
  .refine(
    (data) => {
      const slugs = data.stops.map((s) => s.slug);
      return new Set(slugs).size === slugs.length;
    },
    { message: "Duplicate slugs are not allowed in a plan." },
  );

export function createEmptyPlan(): VisitPlan {
  return { version: 1, stops: [] };
}

export function clampMinutes(minutes: number): number {
  if (!Number.isFinite(minutes)) {
    return DEFAULT_STOP_MINUTES;
  }
  const rounded = Math.round(minutes);
  return Math.min(MAX_STOP_MINUTES, Math.max(MIN_STOP_MINUTES, rounded));
}

export function addStop(
  plan: VisitPlan,
  rawSlug: string,
  minutes = DEFAULT_STOP_MINUTES,
): PlanMutationResult {
  const slug = rawSlug.trim();
  if (!slug) {
    return {
      plan,
      ok: false,
      reason: "invalid-slug",
      message: "Invalid place identifier.",
    };
  }

  if (plan.stops.some((stop) => stop.slug === slug)) {
    return {
      plan,
      ok: false,
      reason: "duplicate",
      message: "This place is already in your plan.",
    };
  }

  if (plan.stops.length >= MAX_PLAN_STOPS) {
    return {
      plan,
      ok: false,
      reason: "limit-reached",
      message: `Your plan already has the maximum of ${MAX_PLAN_STOPS} stops.`,
    };
  }

  return {
    plan: {
      version: 1,
      stops: [...plan.stops, { slug, minutes: clampMinutes(minutes) }],
    },
    ok: true,
    message: "Added to your plan.",
  };
}

export function removeStop(plan: VisitPlan, rawSlug: string): VisitPlan {
  const slug = rawSlug.trim();
  return {
    version: 1,
    stops: plan.stops.filter((stop) => stop.slug !== slug),
  };
}

export function moveStop(
  plan: VisitPlan,
  fromIndex: number,
  toIndex: number,
): VisitPlan {
  const len = plan.stops.length;
  if (
    !Number.isInteger(fromIndex) ||
    !Number.isInteger(toIndex) ||
    fromIndex < 0 ||
    fromIndex >= len ||
    toIndex < 0 ||
    toIndex >= len ||
    fromIndex === toIndex
  ) {
    return plan;
  }

  const next = [...plan.stops];
  const [moved] = next.splice(fromIndex, 1);
  if (!moved) {
    return plan;
  }
  next.splice(toIndex, 0, moved);
  return { version: 1, stops: next };
}

export function setMinutes(
  plan: VisitPlan,
  rawSlug: string,
  minutes: number,
): VisitPlan {
  const slug = rawSlug.trim();
  const safeMinutes = clampMinutes(minutes);
  return {
    version: 1,
    stops: plan.stops.map((stop) =>
      stop.slug === slug ? { ...stop, minutes: safeMinutes } : stop,
    ),
  };
}

export function clearPlan(): VisitPlan {
  return createEmptyPlan();
}

export function parseStoredPlan(raw: string | null): VisitPlan {
  if (!raw) {
    return createEmptyPlan();
  }

  try {
    const parsedJson: unknown = JSON.parse(raw);
    const validated = storedPlanSchema.safeParse(parsedJson);
    if (!validated.success) {
      return createEmptyPlan();
    }
    return validated.data;
  } catch {
    return createEmptyPlan();
  }
}

export function loadPlan(
  storage: Pick<Storage, "getItem"> | null | undefined =
    typeof window !== "undefined" ? window.localStorage : null,
): VisitPlan {
  if (!storage) {
    return createEmptyPlan();
  }
  try {
    return parseStoredPlan(storage.getItem(PLAN_STORAGE_KEY));
  } catch {
    return createEmptyPlan();
  }
}

export function savePlan(
  plan: VisitPlan,
  storage: Pick<Storage, "setItem"> | null | undefined =
    typeof window !== "undefined" ? window.localStorage : null,
): boolean {
  if (!storage) {
    return false;
  }
  try {
    storage.setItem(PLAN_STORAGE_KEY, JSON.stringify(plan));
    return true;
  } catch {
    return false;
  }
}

export type PlanTotals = {
  totalWalkingMeters: number;
  totalWalkingMinutes: number;
  totalStopMinutes: number;
  totalOutingMinutes: number;
};

export function calculatePlanTotals(
  stops: Array<{ minutes: number; available: boolean }>,
  legs: Array<{ distanceMeters: number; durationSeconds: number }>,
): PlanTotals {
  const totalWalkingMeters = legs.reduce(
    (sum, leg) => sum + Math.max(0, leg.distanceMeters),
    0,
  );
  const totalWalkingSeconds = legs.reduce(
    (sum, leg) => sum + Math.max(0, leg.durationSeconds),
    0,
  );
  const totalWalkingMinutes =
    totalWalkingSeconds > 0 ? Math.max(1, Math.round(totalWalkingSeconds / 60)) : 0;

  const totalStopMinutes = stops.reduce(
    (sum, stop) => (stop.available ? sum + stop.minutes : sum),
    0,
  );

  return {
    totalWalkingMeters,
    totalWalkingMinutes,
    totalStopMinutes,
    totalOutingMinutes: totalWalkingMinutes + totalStopMinutes,
  };
}
