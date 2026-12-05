"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
} from "react";
import type { Coord } from "@/lib/distance";

export type LocationStatus =
  | "idle"
  | "locating"
  | "ready"
  | "denied"
  | "unavailable"
  | "timeout";

export type ManualStartPoint = Coord & {
  label?: string;
};

type LocationContextValue = {
  state: LocationStatus;
  coordinates: Coord | null;
  accuracy: number | null;
  manualStart: ManualStartPoint | null;
  activeStart: ManualStartPoint | null;
  statusMessage: string | null;
  approximateWarning: string | null;
  requestLocation: () => void;
  setManualStart: (coord: ManualStartPoint) => void;
  clear: () => void;
};

const LocationContext = createContext<LocationContextValue | undefined>(
  undefined,
);

export const LOCATION_PRIVACY_NOTICE =
  "Your location is used only to show distances and routes. It is not saved.";

const APPROXIMATE_GPS_MESSAGE =
  "GPS is approximate inside the old town; you can tap the map to set your starting point.";

function getFailureMessage(status: LocationStatus): string | null {
  switch (status) {
    case "locating":
      return "Finding your current position...";
    case "denied":
      return "Location permission was denied. You can still tap the map or choose a place as your starting point.";
    case "unavailable":
      return "Your position is currently unavailable. Try tapping the map or choosing a starting place instead.";
    case "timeout":
      return "Location request timed out. You can try again or choose a starting point on the map.";
    default:
      return null;
  }
}

export function LocationProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [state, setState] = useState<LocationStatus>("idle");
  const [coordinates, setCoordinates] = useState<Coord | null>(null);
  const [accuracy, setAccuracy] = useState<number | null>(null);
  const [manualStart, setManualStartState] = useState<ManualStartPoint | null>(
    null,
  );

  // Location is requested ONLY when the visitor presses a button, never automatically.
  // Coordinates are kept strictly in React memory (never cookies, localStorage, or logs).
  const requestLocation = useCallback(() => {
    if (
      typeof navigator === "undefined" ||
      !("geolocation" in navigator)
    ) {
      setState("unavailable");
      return;
    }

    setState("locating");

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setCoordinates({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        });
        setAccuracy(
          Number.isFinite(position.coords.accuracy)
            ? position.coords.accuracy
            : null,
        );
        setManualStartState(null);
        setState("ready");
      },
      (error) => {
        if (error.code === error.PERMISSION_DENIED) {
          setState("denied");
        } else if (error.code === error.TIMEOUT) {
          setState("timeout");
        } else {
          setState("unavailable");
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0,
      },
    );
  }, []);

  const setManualStart = useCallback((coord: ManualStartPoint) => {
    setManualStartState({
      latitude: coord.latitude,
      longitude: coord.longitude,
      label: coord.label ?? "Selected point",
    });
  }, []);

  const clear = useCallback(() => {
    setState("idle");
    setCoordinates(null);
    setAccuracy(null);
    setManualStartState(null);
  }, []);

  const activeStart = useMemo<ManualStartPoint | null>(() => {
    if (manualStart) {
      return manualStart;
    }
    if (state === "ready" && coordinates) {
      return {
        ...coordinates,
        label: "My location",
      };
    }
    return null;
  }, [manualStart, state, coordinates]);

  const statusMessage = useMemo(() => getFailureMessage(state), [state]);

  const approximateWarning = useMemo(() => {
    if (
      !manualStart &&
      state === "ready" &&
      accuracy !== null &&
      accuracy > 50
    ) {
      return APPROXIMATE_GPS_MESSAGE;
    }
    return null;
  }, [manualStart, state, accuracy]);

  const value = useMemo<LocationContextValue>(
    () => ({
      state,
      coordinates,
      accuracy,
      manualStart,
      activeStart,
      statusMessage,
      approximateWarning,
      requestLocation,
      setManualStart,
      clear,
    }),
    [
      state,
      coordinates,
      accuracy,
      manualStart,
      activeStart,
      statusMessage,
      approximateWarning,
      requestLocation,
      setManualStart,
      clear,
    ],
  );

  return (
    <LocationContext.Provider value={value}>
      {children}
    </LocationContext.Provider>
  );
}

export function useLocation(): LocationContextValue {
  const ctx = useContext(LocationContext);
  if (!ctx) {
    throw new Error("useLocation must be used inside LocationProvider");
  }
  return ctx;
}
