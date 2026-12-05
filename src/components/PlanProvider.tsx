"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useSyncExternalStore,
} from "react";
import {
  addStop as addPlanStop,
  clearPlan as clearStoredPlan,
  createEmptyPlan,
  moveStop as movePlanStop,
  parseStoredPlan,
  PLAN_STORAGE_KEY,
  type PlanMutationResult,
  removeStop as removePlanStop,
  savePlan,
  setMinutes as setPlanMinutes,
  type VisitPlan,
} from "@/lib/plan";

const EMPTY_PLAN: VisitPlan = createEmptyPlan();
const PLAN_EVENT_NAME = "harar-plan-change";

let memoryPlan: VisitPlan = EMPTY_PLAN;
let lastRawJson: string | null | undefined;
let lastParsedPlan: VisitPlan = EMPTY_PLAN;

function readClientSnapshot(): VisitPlan {
  if (typeof window === "undefined") {
    return EMPTY_PLAN;
  }

  try {
    const raw = window.localStorage.getItem(PLAN_STORAGE_KEY);
    if (raw === lastRawJson) {
      return lastParsedPlan;
    }
    lastRawJson = raw;
    lastParsedPlan = parseStoredPlan(raw);
    memoryPlan = lastParsedPlan;
    return lastParsedPlan;
  } catch {
    return memoryPlan;
  }
}

function getServerSnapshot(): VisitPlan {
  return EMPTY_PLAN;
}

function subscribeToPlan(onStoreChange: () => void): () => void {
  if (typeof window === "undefined") {
    return () => {};
  }

  const handleStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === PLAN_STORAGE_KEY) {
      onStoreChange();
    }
  };

  const handleLocalChange = () => {
    onStoreChange();
  };

  window.addEventListener("storage", handleStorage);
  window.addEventListener(PLAN_EVENT_NAME, handleLocalChange);

  return () => {
    window.removeEventListener("storage", handleStorage);
    window.removeEventListener(PLAN_EVENT_NAME, handleLocalChange);
  };
}

function commitPlan(next: VisitPlan): void {
  memoryPlan = next;
  const serialized = JSON.stringify(next);
  if (savePlan(next)) {
    lastRawJson = serialized;
    lastParsedPlan = next;
  } else {
    lastRawJson = undefined;
    lastParsedPlan = next;
  }
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(PLAN_EVENT_NAME));
  }
}

type PlanContextValue = {
  plan: VisitPlan;
  count: number;
  hasStop: (slug: string) => boolean;
  addStop: (slug: string, minutes?: number) => PlanMutationResult;
  removeStop: (slug: string) => void;
  moveStop: (fromIndex: number, toIndex: number) => void;
  setMinutes: (slug: string, minutes: number) => void;
  clearPlan: () => void;
  replacePlan: (nextPlan: VisitPlan) => void;
};

const PlanContext = createContext<PlanContextValue | undefined>(undefined);

export function PlanProvider({ children }: { children: React.ReactNode }) {
  const plan = useSyncExternalStore(
    subscribeToPlan,
    readClientSnapshot,
    getServerSnapshot,
  );

  const hasStop = useCallback(
    (slug: string) => plan.stops.some((stop) => stop.slug === slug),
    [plan.stops],
  );

  const addStop = useCallback(
    (slug: string, minutes?: number): PlanMutationResult => {
      const current = readClientSnapshot();
      const result = addPlanStop(current, slug, minutes);
      if (result.ok) {
        commitPlan(result.plan);
      }
      return result;
    },
    [],
  );

  const removeStop = useCallback((slug: string) => {
    const current = readClientSnapshot();
    commitPlan(removePlanStop(current, slug));
  }, []);

  const moveStop = useCallback((fromIndex: number, toIndex: number) => {
    const current = readClientSnapshot();
    commitPlan(movePlanStop(current, fromIndex, toIndex));
  }, []);

  const setMinutes = useCallback((slug: string, minutes: number) => {
    const current = readClientSnapshot();
    commitPlan(setPlanMinutes(current, slug, minutes));
  }, []);

  const clearPlan = useCallback(() => {
    commitPlan(clearStoredPlan());
  }, []);

  const replacePlan = useCallback((nextPlan: VisitPlan) => {
    commitPlan(nextPlan);
  }, []);

  const value = useMemo<PlanContextValue>(
    () => ({
      plan,
      count: plan.stops.length,
      hasStop,
      addStop,
      removeStop,
      moveStop,
      setMinutes,
      clearPlan,
      replacePlan,
    }),
    [
      plan,
      hasStop,
      addStop,
      removeStop,
      moveStop,
      setMinutes,
      clearPlan,
      replacePlan,
    ],
  );

  return <PlanContext.Provider value={value}>{children}</PlanContext.Provider>;
}

export function usePlan(): PlanContextValue {
  const ctx = useContext(PlanContext);
  if (!ctx) {
    throw new Error("usePlan must be used inside PlanProvider");
  }
  return ctx;
}
