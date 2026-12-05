"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { fetchStopsBySlugsAction, type ResolvedStopData } from "@/app/plan/actions";
import { CoordinatePickerLoader } from "@/components/admin/CoordinatePickerLoader";
import {
  LOCATION_PRIVACY_NOTICE,
  useLocation,
} from "@/components/LocationProvider";
import type { PlanMapStop } from "@/components/PlanMap";
import { PlanMapLoader } from "@/components/PlanMapLoader";
import { usePlan } from "@/components/PlanProvider";
import { formatDistance } from "@/lib/distance";
import { suggestOrder, type SuggestedOrderResult } from "@/lib/order";
import {
  calculatePlanTotals,
  DEFAULT_STOP_MINUTES,
  MAX_STOP_MINUTES,
  MIN_STOP_MINUTES,
  type VisitPlan,
} from "@/lib/plan";
import type { WalkingRouteResult } from "@/lib/routing";

type StartMode = "first-stop" | "my-location" | "map-tap";

type RouteLegWithNames = {
  fromName: string;
  toName: string;
  leg: WalkingRouteResult;
};

export function PlanClient({
  sharedSlugs,
}: {
  sharedSlugs?: string[];
}) {
  const router = useRouter();
  const {
    plan,
    removeStop,
    moveStop,
    setMinutes,
    clearPlan,
    replacePlan,
  } = usePlan();
  const {
    state: locState,
    coordinates: gpsCoords,
    manualStart,
    statusMessage,
    approximateWarning,
    requestLocation,
    setManualStart,
  } = useLocation();

  const isSharedMode = Boolean(sharedSlugs && sharedSlugs.length > 0);
  const activeStops = useMemo(() => {
    if (isSharedMode && sharedSlugs) {
      return sharedSlugs.map((slug) => ({
        slug,
        minutes: DEFAULT_STOP_MINUTES,
      }));
    }
    return plan.stops;
  }, [isSharedMode, sharedSlugs, plan.stops]);

  const slugsKey = useMemo(
    () => activeStops.map((s) => s.slug).join("|"),
    [activeStops],
  );

  const [stopsBySlug, setStopsBySlug] = useState<
    Record<string, ResolvedStopData>
  >({});
  const [loadedKey, setLoadedKey] = useState<string>("");

  const [startMode, setStartMode] = useState<StartMode>("first-stop");
  const [announcement, setAnnouncement] = useState<string>("");
  const [clipboardFeedback, setClipboardFeedback] = useState<string | null>(
    null,
  );

  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const [confirmReplaceOpen, setConfirmReplaceOpen] = useState(false);

  const [routeLoading, setRouteLoading] = useState(false);
  const [routeError, setRouteError] = useState<string | null>(null);
  const [legs, setLegs] = useState<RouteLegWithNames[]>([]);

  const [suggestion, setSuggestion] = useState<SuggestedOrderResult | null>(
    null,
  );

  useEffect(() => {
    if (!slugsKey) {
      return;
    }

    let cancelled = false;
    const requestedSlugs = slugsKey.split("|").filter(Boolean);

    fetchStopsBySlugsAction(requestedSlugs)
      .then((rows) => {
        if (cancelled) return;
        const map: Record<string, ResolvedStopData> = {};
        for (const row of rows) {
          map[row.slug] = row;
        }
        setStopsBySlug(map);
        setLoadedKey(slugsKey);
      })
      .catch(() => {
        if (!cancelled) {
          setLoadedKey(slugsKey);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [slugsKey]);

  const loadingStops = Boolean(slugsKey && loadedKey !== slugsKey);

  const enrichedStops = useMemo(() => {
    return activeStops
      .map((stop) => {
        const data = stopsBySlug[stop.slug] ?? null;
        // In shared link mode, unknown/unpublished slugs are ignored once loaded.
        if (isSharedMode && !loadingStops && !data) {
          return null;
        }
        return {
          slug: stop.slug,
          minutes: stop.minutes,
          data,
          available: Boolean(data),
        };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null);
  }, [activeStops, stopsBySlug, isSharedMode, loadingStops]);

  const availableStops = useMemo(
    () =>
      enrichedStops.filter(
        (s): s is typeof s & { data: ResolvedStopData } => s.data !== null,
      ),
    [enrichedStops],
  );

  const externalStart = useMemo(() => {
    if (startMode === "my-location" && gpsCoords) {
      return { ...gpsCoords, label: "My location" };
    }
    if (startMode === "map-tap" && manualStart) {
      return manualStart;
    }
    return null;
  }, [startMode, gpsCoords, manualStart]);

  const routePointsWithLabels = useMemo(() => {
    const list: Array<{
      name: string;
      latitude: number;
      longitude: number;
    }> = [];

    if (externalStart) {
      list.push({
        name: externalStart.label ?? "Starting point",
        latitude: externalStart.latitude,
        longitude: externalStart.longitude,
      });
    }

    for (const stop of availableStops) {
      list.push({
        name: stop.data.nameEn,
        latitude: stop.data.latitude,
        longitude: stop.data.longitude,
      });
    }

    return list;
  }, [externalStart, availableStops]);

  const canCalculateRoute = routePointsWithLabels.length >= 2;

  async function handleCalculateRoute() {
    if (!canCalculateRoute) {
      setRouteError(
        "Add at least 2 available stops (or 1 stop plus a starting point) to calculate a route.",
      );
      return;
    }

    setRouteLoading(true);
    setRouteError(null);

    try {
      const response = await fetch("/api/plan/route", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          points: routePointsWithLabels.map((p) => ({
            latitude: p.latitude,
            longitude: p.longitude,
          })),
        }),
      });

      const data = (await response.json()) as
        | { legs: WalkingRouteResult[] }
        | { error?: string; details?: string };

      if (!response.ok || !("legs" in data)) {
        const message =
          "details" in data && data.details
            ? data.details
            : "error" in data && data.error
              ? data.error
              : "Could not calculate the walking route right now.";
        setRouteError(message);
        setLegs([]);
        return;
      }

      const namedLegs: RouteLegWithNames[] = data.legs.map((leg, index) => ({
        fromName: routePointsWithLabels[index]?.name ?? `Stop ${index + 1}`,
        toName: routePointsWithLabels[index + 1]?.name ?? `Stop ${index + 2}`,
        leg,
      }));
      setLegs(namedLegs);
    } catch {
      setRouteError(
        "Could not calculate the walking route right now. Please try again.",
      );
      setLegs([]);
    } finally {
      setRouteLoading(false);
    }
  }

  const totals = useMemo(
    () =>
      calculatePlanTotals(
        enrichedStops.map((s) => ({
          minutes: s.minutes,
          available: s.available,
        })),
        legs.map((l) => l.leg),
      ),
    [enrichedStops, legs],
  );

  const mapStops: PlanMapStop[] = useMemo(
    () =>
      availableStops.map((stop, idx) => ({
        slug: stop.slug,
        name: stop.data.nameEn,
        category: stop.data.categoryName,
        latitude: stop.data.latitude,
        longitude: stop.data.longitude,
        number: idx + 1,
      })),
    [availableStops],
  );

  function handleSuggestOrder() {
    const orderPoints = availableStops.map((stop) => ({
      slug: stop.slug,
      latitude: stop.data.latitude,
      longitude: stop.data.longitude,
    }));
    const result = suggestOrder(orderPoints, externalStart ?? undefined);
    setSuggestion(result);
  }

  function handleApplySuggestion() {
    if (!suggestion) return;
    const bySlug = new Map(plan.stops.map((s) => [s.slug, s]));
    const reordered = suggestion.orderedSlugs
      .map((slug) => bySlug.get(slug))
      .filter((s): s is NonNullable<typeof s> => Boolean(s));
    const missingStops = plan.stops.filter(
      (s) => !suggestion.orderedSlugs.includes(s.slug),
    );
    replacePlan({
      version: 1,
      stops: [...reordered, ...missingStops],
    });
    setSuggestion(null);
    setLegs([]);
    setAnnouncement("Applied suggested stop order.");
  }

  async function handleCopyLink() {
    if (typeof window === "undefined") return;
    const slugs = availableStops.map((s) => s.slug);
    const url = `${window.location.origin}/plan?stops=${encodeURIComponent(slugs.join(","))}`;
    try {
      await navigator.clipboard.writeText(url);
      setClipboardFeedback("Plan link copied to clipboard.");
    } catch {
      setClipboardFeedback("Could not access clipboard. Copy URL from address bar.");
    }
  }

  async function handleCopyText() {
    if (typeof window === "undefined") return;
    const lines: string[] = ["Harar Jugol Visit Plan (estimated):"];
    enrichedStops.forEach((stop, index) => {
      const name = stop.data ? stop.data.nameEn : `${stop.slug} (No longer available)`;
      lines.push(`${index + 1}. ${name} (${stop.minutes} min)`);
    });
    if (legs.length > 0) {
      lines.push("", "Walking legs (estimated):");
      legs.forEach((item) => {
        const mins = Math.max(1, Math.round(item.leg.durationSeconds / 60));
        lines.push(
          `- ${item.fromName} -> ${item.toName}: ${formatDistance(item.leg.distanceMeters)}, about ${mins} min`,
        );
      });
      lines.push(
        "",
        `Total walking: ${formatDistance(totals.totalWalkingMeters)}, about ${totals.totalWalkingMinutes} min (estimated)`,
        `Total time at stops: ${totals.totalStopMinutes} min (estimated)`,
        `Total outing time: ${totals.totalOutingMinutes} min (estimated)`,
      );
    }

    try {
      await navigator.clipboard.writeText(lines.join("\n"));
      setClipboardFeedback("Plan text copied to clipboard.");
    } catch {
      setClipboardFeedback("Could not copy text to clipboard.");
    }
  }

  function handleSaveSharedToMyPlan() {
    const nextPlan: VisitPlan = {
      version: 1,
      stops: availableStops.slice(0, 10).map((stop) => ({
        slug: stop.slug,
        minutes: stop.minutes,
      })),
    };
    replacePlan(nextPlan);
    setConfirmReplaceOpen(false);
    router.push("/plan");
  }

  if (loadingStops) {
    return (
      <div className="space-y-4" aria-busy="true" aria-label="Loading plan">
        <div className="h-32 animate-pulse rounded-xl border border-[#d7e2da] bg-white" />
        <div className="h-64 animate-pulse rounded-xl border border-[#d7e2da] bg-white" />
      </div>
    );
  }

  if (enrichedStops.length === 0) {
    return (
      <div className="rounded-xl border border-[#d7e2da] bg-white p-8 text-center shadow-sm">
        <h2 className="text-lg font-semibold text-[#14221a]">
          {isSharedMode
            ? "No valid places found in this shared link"
            : "Your visit plan is empty"}
        </h2>
        <p className="mt-2 text-sm text-[#42554a]">
          {isSharedMode
            ? "The places in this link are unavailable or unpublished."
            : "Browse attractions in Harar Jugol and press Add to plan on up to 10 places."}
        </p>
        <div className="mt-5 flex flex-wrap justify-center gap-3">
          <Link
            href="/attractions"
            className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-[#14532d] px-5 text-sm font-semibold text-white hover:bg-[#0f3f22]"
          >
            Browse attractions
          </Link>
          {isSharedMode && (
            <Link
              href="/plan"
              className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-[#d7e2da] px-5 text-sm font-semibold text-[#14221a] hover:bg-[#e6f2ea]"
            >
              View my saved plan
            </Link>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div
        role="status"
        aria-live="polite"
        className="sr-only"
      >
        {announcement}
      </div>

      {isSharedMode && (
        <div className="no-print flex flex-wrap items-center justify-between gap-3 rounded-xl border-2 border-[#d97706] bg-[#fef3c7] p-4">
          <p className="text-sm font-medium text-[#78350f]">
            You are viewing a shared plan link ({availableStops.length} valid{" "}
            {availableStops.length === 1 ? "stop" : "stops"}).
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setConfirmReplaceOpen(true)}
              className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-[#14532d] px-4 text-sm font-semibold text-white hover:bg-[#0f3f22]"
            >
              Save to my plan
            </button>
            <Link
              href="/plan"
              className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-[#b45309] bg-white px-4 text-sm font-medium text-[#78350f] hover:bg-[#fde68a]"
            >
              Back to my plan
            </Link>
          </div>
        </div>
      )}

      <div className="no-print flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#d7e2da] bg-white p-4 shadow-sm">
        <div className="flex flex-wrap gap-2">
          {!isSharedMode && availableStops.length >= 2 && (
            <button
              type="button"
              onClick={handleSuggestOrder}
              className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-[#b45309] bg-[#fef3c7] px-4 text-sm font-semibold text-[#78350f] hover:bg-[#fde68a]"
            >
              Suggest a shorter order
            </button>
          )}

          <button
            type="button"
            onClick={handleCopyLink}
            className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-[#d7e2da] px-3.5 text-sm font-medium text-[#14221a] hover:bg-[#e6f2ea]"
          >
            Copy link
          </button>

          <button
            type="button"
            onClick={handleCopyText}
            className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-[#d7e2da] px-3.5 text-sm font-medium text-[#14221a] hover:bg-[#e6f2ea]"
          >
            Copy as text
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-[#d7e2da] px-3.5 text-sm font-medium text-[#14221a] hover:bg-[#e6f2ea]"
          >
            Print
          </button>
        </div>

        {!isSharedMode && (
          <button
            type="button"
            onClick={() => setConfirmClearOpen(true)}
            className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-red-300 bg-red-50 px-3.5 text-sm font-semibold text-red-800 hover:bg-red-100"
          >
            Clear plan
          </button>
        )}
      </div>

      {clipboardFeedback && (
        <p
          role="status"
          className="no-print rounded-lg border border-[#14532d]/40 bg-[#e6f2ea] px-4 py-2.5 text-sm font-medium text-[#14532d]"
        >
          {clipboardFeedback}
        </p>
      )}

      {suggestion && (
        <section
          aria-labelledby="suggestion-heading"
          className="no-print rounded-xl border-2 border-[#d97706] bg-[#fef3c7] p-4 shadow-sm"
        >
          <h2
            id="suggestion-heading"
            className="text-base font-bold text-[#78350f]"
          >
            Suggested shorter order
          </h2>
          <p className="mt-1 text-xs text-[#78350f]">
            This is only a suggestion based on straight-line distances.
          </p>
          <p className="mt-2 text-sm font-semibold text-[#14221a]">
            Straight-line distance:{" "}
            {formatDistance(suggestion.suggestedMeters)} (saves about{" "}
            {formatDistance(suggestion.savedMeters)} vs current order)
          </p>
          <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm text-[#14221a]">
            {suggestion.orderedSlugs.map((slug) => (
              <li key={slug}>{stopsBySlug[slug]?.nameEn ?? slug}</li>
            ))}
          </ol>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleApplySuggestion}
              className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-[#14532d] px-4 text-sm font-semibold text-white hover:bg-[#0f3f22]"
            >
              Apply
            </button>
            <button
              type="button"
              onClick={() => setSuggestion(null)}
              className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-[#b45309] bg-white px-4 text-sm font-medium text-[#78350f] hover:bg-[#fde68a]"
            >
              Cancel
            </button>
          </div>
        </section>
      )}

      <section
        aria-labelledby="stops-heading"
        className="rounded-xl border border-[#d7e2da] bg-white p-5 shadow-sm"
      >
        <h2
          id="stops-heading"
          className="text-lg font-semibold text-[#14221a]"
        >
          Planned stops ({enrichedStops.length})
        </h2>

        <ol className="mt-4 divide-y divide-[#d7e2da]">
          {enrichedStops.map((stop, index) => {
            const label = stop.data?.nameEn ?? stop.slug;
            return (
              <li
                key={stop.slug}
                className="flex flex-wrap items-center justify-between gap-4 py-4"
              >
                <div className="flex items-start gap-3">
                  <span className="mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#14532d] text-xs font-bold text-white">
                    {index + 1}
                  </span>
                  <div>
                    {stop.data ? (
                      <>
                        <Link
                          href={`/attractions/${stop.slug}`}
                          className="text-base font-semibold text-[#14221a] hover:text-[#14532d] hover:underline"
                        >
                          {stop.data.nameEn}
                        </Link>
                        <p className="text-xs text-[#42554a]">
                          {stop.data.categoryName}
                        </p>
                      </>
                    ) : (
                      <>
                        <p className="text-base font-semibold text-[#14221a]">
                          {stop.slug}
                        </p>
                        <span className="inline-block rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-semibold text-red-800">
                          No longer available
                        </span>
                      </>
                    )}
                  </div>
                </div>

                {!isSharedMode && (
                  <div className="no-print flex flex-wrap items-center gap-2">
                    {stop.available && (
                      <label className="inline-flex items-center gap-1.5 text-xs font-medium text-[#42554a]">
                        <span>Minutes:</span>
                        <input
                          type="number"
                          min={MIN_STOP_MINUTES}
                          max={MAX_STOP_MINUTES}
                          value={stop.minutes}
                          aria-label={`Minutes at ${label}`}
                          onChange={(event) => {
                            const val = Number(event.target.value);
                            if (Number.isFinite(val)) {
                              setMinutes(stop.slug, val);
                            }
                          }}
                          className="min-h-[44px] w-20 rounded-lg border border-[#d7e2da] bg-white px-2 text-sm text-[#14221a]"
                        />
                      </label>
                    )}

                    <button
                      type="button"
                      disabled={index === 0}
                      aria-label={`Move ${label} up`}
                      onClick={() => {
                        moveStop(index, index - 1);
                        setLegs([]);
                        setAnnouncement(`Moved ${label} to position ${index}`);
                      }}
                      className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-[#d7e2da] px-3 text-xs font-medium text-[#14221a] hover:bg-[#e6f2ea] disabled:opacity-40"
                    >
                      Move up
                    </button>

                    <button
                      type="button"
                      disabled={index === enrichedStops.length - 1}
                      aria-label={`Move ${label} down`}
                      onClick={() => {
                        moveStop(index, index + 1);
                        setLegs([]);
                        setAnnouncement(
                          `Moved ${label} to position ${index + 2}`,
                        );
                      }}
                      className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-[#d7e2da] px-3 text-xs font-medium text-[#14221a] hover:bg-[#e6f2ea] disabled:opacity-40"
                    >
                      Move down
                    </button>

                    <button
                      type="button"
                      aria-label={`Remove ${label} from plan`}
                      onClick={() => {
                        removeStop(stop.slug);
                        setLegs([]);
                        setAnnouncement(`Removed ${label} from plan`);
                      }}
                      className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-red-300 bg-red-50 px-3 text-xs font-semibold text-red-800 hover:bg-red-100"
                    >
                      Remove
                    </button>
                  </div>
                )}
              </li>
            );
          })}
        </ol>
      </section>

      <section
        aria-labelledby="start-selector-heading"
        className="no-print rounded-xl border border-[#d7e2da] bg-white p-5 shadow-sm"
      >
        <h2
          id="start-selector-heading"
          className="text-base font-semibold text-[#14221a]"
        >
          Starting point
        </h2>

        <div className="mt-3 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              setStartMode("first-stop");
              setLegs([]);
            }}
            aria-pressed={startMode === "first-stop"}
            className={
              startMode === "first-stop"
                ? "inline-flex min-h-[44px] items-center rounded-lg bg-[#14532d] px-4 text-sm font-semibold text-white"
                : "inline-flex min-h-[44px] items-center rounded-lg border border-[#d7e2da] px-4 text-sm font-medium text-[#14221a] hover:bg-[#e6f2ea]"
            }
          >
            First stop
          </button>

          <button
            type="button"
            onClick={() => {
              setStartMode("my-location");
              setLegs([]);
              requestLocation();
            }}
            aria-pressed={startMode === "my-location"}
            className={
              startMode === "my-location"
                ? "inline-flex min-h-[44px] items-center rounded-lg bg-[#14532d] px-4 text-sm font-semibold text-white"
                : "inline-flex min-h-[44px] items-center rounded-lg border border-[#d7e2da] px-4 text-sm font-medium text-[#14221a] hover:bg-[#e6f2ea]"
            }
          >
            {locState === "locating" ? "Locating..." : "My location"}
          </button>

          <button
            type="button"
            onClick={() => {
              setStartMode("map-tap");
              setLegs([]);
            }}
            aria-pressed={startMode === "map-tap"}
            className={
              startMode === "map-tap"
                ? "inline-flex min-h-[44px] items-center rounded-lg bg-[#14532d] px-4 text-sm font-semibold text-white"
                : "inline-flex min-h-[44px] items-center rounded-lg border border-[#d7e2da] px-4 text-sm font-medium text-[#14221a] hover:bg-[#e6f2ea]"
            }
          >
            Tap map
          </button>
        </div>

        <p className="mt-2 text-xs text-[#42554a]">{LOCATION_PRIVACY_NOTICE}</p>

        {startMode === "my-location" && statusMessage && (
          <p
            role="status"
            className="mt-2 rounded-lg border border-[#d97706] bg-[#fef3c7] px-3 py-2 text-xs font-medium text-[#78350f]"
          >
            {statusMessage}
          </p>
        )}

        {startMode === "my-location" && approximateWarning && (
          <p
            role="status"
            className="mt-2 rounded-lg border border-[#d97706] bg-[#fef3c7] px-3 py-2 text-xs font-medium text-[#78350f]"
          >
            {approximateWarning}
          </p>
        )}

        {startMode === "map-tap" && (
          <div className="mt-3 space-y-2">
            <p className="text-xs text-[#42554a]">
              Tap anywhere on the map below to set your starting point.
            </p>
            <CoordinatePickerLoader
              latitude={manualStart?.latitude ?? 9.31}
              longitude={manualStart?.longitude ?? 42.12}
              onSelect={(latitude, longitude) => {
                setManualStart({
                  latitude,
                  longitude,
                  label: "Tapped starting point",
                });
                setLegs([]);
              }}
            />
          </div>
        )}

        <div className="mt-4">
          <button
            type="button"
            onClick={handleCalculateRoute}
            disabled={routeLoading || !canCalculateRoute}
            className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-[#14532d] px-5 text-sm font-semibold text-white hover:bg-[#0f3f22] disabled:opacity-50"
          >
            {routeLoading ? "Calculating..." : "Calculate walking route"}
          </button>
        </div>

        {routeError && (
          <div
            role="alert"
            className="mt-3 rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm font-medium text-red-800"
          >
            {routeError}
          </div>
        )}
      </section>

      <section
        aria-labelledby="route-summary-heading"
        className="rounded-xl border border-[#d7e2da] bg-white p-5 shadow-sm"
      >
        <h2
          id="route-summary-heading"
          className="text-lg font-semibold text-[#14221a]"
        >
          Estimated time &amp; route totals
        </h2>

        <dl className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-lg border border-[#d7e2da] bg-[#f7f9f6] p-3">
            <dt className="text-xs font-medium text-[#42554a]">
              Walking distance (estimated)
            </dt>
            <dd className="mt-1 text-xl font-bold text-[#14221a]">
              {legs.length > 0
                ? formatDistance(totals.totalWalkingMeters)
                : "Not calculated"}
            </dd>
          </div>

          <div className="rounded-lg border border-[#d7e2da] bg-[#f7f9f6] p-3">
            <dt className="text-xs font-medium text-[#42554a]">
              Walking time (estimated)
            </dt>
            <dd className="mt-1 text-xl font-bold text-[#14221a]">
              {legs.length > 0
                ? `about ${totals.totalWalkingMinutes} min`
                : "Not calculated"}
            </dd>
          </div>

          <div className="rounded-lg border border-[#d7e2da] bg-[#f7f9f6] p-3">
            <dt className="text-xs font-medium text-[#42554a]">
              Time at stops (estimated)
            </dt>
            <dd className="mt-1 text-xl font-bold text-[#14221a]">
              {totals.totalStopMinutes} min
            </dd>
          </div>

          <div className="rounded-lg border border-[#14532d]/30 bg-[#e6f2ea] p-3">
            <dt className="text-xs font-medium text-[#14532d]">
              Total outing time (estimated)
            </dt>
            <dd className="mt-1 text-xl font-bold text-[#14532d]">
              about {totals.totalOutingMinutes} min
            </dd>
          </div>
        </dl>

        {legs.length > 0 && (
          <ul className="mt-5 divide-y divide-[#d7e2da] rounded-lg border border-[#d7e2da]">
            {legs.map((item, idx) => {
              const mins = Math.max(
                1,
                Math.round(item.leg.durationSeconds / 60),
              );
              return (
                <li key={idx} className="px-4 py-3 text-sm">
                  <p className="font-medium text-[#14221a]">
                    {item.fromName} &rarr; {item.toName}:{" "}
                    <span className="font-bold">
                      {formatDistance(item.leg.distanceMeters)}
                    </span>
                    , about {mins} min (estimated)
                  </p>
                  <div className="mt-1 flex flex-wrap gap-2">
                    {item.leg.source === "straight-line" && (
                      <span className="rounded-full bg-[#fef3c7] px-2.5 py-0.5 text-xs font-semibold text-[#92400e]">
                        straight-line estimate
                      </span>
                    )}
                    {item.leg.suspicious && (
                      <span className="rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-semibold text-red-800">
                        may not be accurate inside the old town
                      </span>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section aria-labelledby="plan-map-heading" className="no-print space-y-2">
        <h2
          id="plan-map-heading"
          className="text-lg font-semibold text-[#14221a]"
        >
          Plan map
        </h2>
        <PlanMapLoader
          stops={mapStops}
          startPoint={externalStart}
          legs={legs.map((l) => l.leg)}
        />
      </section>

      {confirmClearOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="clear-plan-title"
          className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
        >
          <div className="w-full max-w-md rounded-xl border border-[#d7e2da] bg-white p-6 shadow-lg">
            <h2
              id="clear-plan-title"
              className="text-lg font-bold text-[#14221a]"
            >
              Clear your plan?
            </h2>
            <p className="mt-2 text-sm text-[#42554a]">
              This will remove all {plan.stops.length} stops from your saved
              browser plan.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmClearOpen(false)}
                className="inline-flex min-h-[44px] items-center rounded-lg border border-[#d7e2da] px-4 text-sm font-medium text-[#14221a] hover:bg-[#e6f2ea]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  clearPlan();
                  setLegs([]);
                  setSuggestion(null);
                  setConfirmClearOpen(false);
                }}
                className="inline-flex min-h-[44px] items-center rounded-lg bg-red-700 px-4 text-sm font-semibold text-white hover:bg-red-800"
              >
                Yes, clear plan
              </button>
            </div>
          </div>
        </div>
      )}

      {confirmReplaceOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="replace-plan-title"
          className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
        >
          <div className="w-full max-w-md rounded-xl border border-[#d7e2da] bg-white p-6 shadow-lg">
            <h2
              id="replace-plan-title"
              className="text-lg font-bold text-[#14221a]"
            >
              Replace your saved plan?
            </h2>
            <p className="mt-2 text-sm text-[#42554a]">
              Saving this shared plan will replace any stops currently stored in
              this browser.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmReplaceOpen(false)}
                className="inline-flex min-h-[44px] items-center rounded-lg border border-[#d7e2da] px-4 text-sm font-medium text-[#14221a] hover:bg-[#e6f2ea]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveSharedToMyPlan}
                className="inline-flex min-h-[44px] items-center rounded-lg bg-[#14532d] px-4 text-sm font-semibold text-white hover:bg-[#0f3f22]"
              >
                Yes, save to my plan
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
