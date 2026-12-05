import { Suspense } from "react";
import type { Metadata } from "next";
import {
  NearbyClient,
  type PlaceOption,
} from "@/components/NearbyClient";
import { getAttractions, getCategories, getFacilities } from "@/lib/queries";

export const metadata: Metadata = {
  title: "Nearby Places",
  description:
    "Find nearby attractions and visitor facilities around your location or a selected place in Harar Jugol.",
};

async function NearbyContent() {
  const [attractions, facilities, facilityCategories] = await Promise.all([
    getAttractions(),
    getFacilities(),
    getCategories("FACILITY"),
  ]);

  const places: PlaceOption[] = [
    ...attractions.map((item) => ({
      key: `attraction-${item.id}`,
      label: `${item.nameEn} (${item.category.name})`,
      latitude: item.latitude,
      longitude: item.longitude,
    })),
    ...facilities.map((item) => ({
      key: `facility-${item.id}`,
      label: `${item.name} (${item.category.name})`,
      latitude: item.latitude,
      longitude: item.longitude,
    })),
  ];

  return (
    <NearbyClient
      places={places}
      facilityCategories={facilityCategories.map((c) => ({
        id: c.id,
        name: c.name,
      }))}
    />
  );
}

export default function NearbyPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight text-[#14221a] sm:text-3xl">
          Nearby places in Harar Jugol
        </h1>
        <p className="mt-2 text-sm text-[#42554a] sm:text-base">
          Discover attractions and facilities within walking distance of your
          chosen starting point.
        </p>
      </div>

      <Suspense
        fallback={
          <div className="space-y-4" aria-busy="true">
            <div className="h-44 animate-pulse rounded-xl border border-[#d7e2da] bg-white" />
            <div className="h-32 animate-pulse rounded-xl border border-[#d7e2da] bg-white" />
          </div>
        }
      >
        <NearbyContent />
      </Suspense>
    </div>
  );
}
