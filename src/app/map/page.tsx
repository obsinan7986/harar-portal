import { Suspense } from "react";
import type { Metadata } from "next";
import { MapLoader } from "@/components/MapLoader";
import { getAttractions, getFacilities } from "@/lib/queries";
import type { MapPlaceItem } from "@/types/map";

export const metadata: Metadata = {
  title: "Map",
  description:
    "Interactive OpenStreetMap guide to attractions and visitor facilities in Harar Jugol.",
};

type SearchParams = Promise<{
  focus?: string | string[];
}>;

function firstParam(value: string | string[] | undefined): string | undefined {
  const raw = Array.isArray(value) ? value[0] : value;
  const trimmed = raw?.trim();
  return trimmed || undefined;
}

async function MapContent({ searchParams }: { searchParams: SearchParams }) {
  const resolved = await searchParams;
  const focusSlug = firstParam(resolved.focus);

  const [attractions, facilities] = await Promise.all([
    getAttractions(),
    getFacilities(),
  ]);

  const items: MapPlaceItem[] = [
    ...attractions.map((attraction) => ({
      id: attraction.id,
      name: attraction.nameEn,
      slug: attraction.slug,
      category: attraction.category.name,
      latitude: attraction.latitude,
      longitude: attraction.longitude,
      type: "attraction" as const,
    })),
    ...facilities.map((facility) => ({
      id: facility.id,
      name: facility.name,
      slug: null,
      category: facility.category.name,
      latitude: facility.latitude,
      longitude: facility.longitude,
      type: "facility" as const,
    })),
  ];

  return <MapLoader items={items} focusSlug={focusSlug} />;
}

export default function MapPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  return (
    <div className="mx-auto max-w-6xl px-4 py-6">
      <div className="mb-4">
        <h1 className="text-2xl font-bold tracking-tight text-[#14221a] sm:text-3xl">
          Harar Jugol Map
        </h1>
        <p className="mt-1 text-sm text-[#42554a]">
          Click any marker to inspect its category and open attraction details.
        </p>
      </div>

      <Suspense
        fallback={
          <div
            aria-hidden="true"
            className="h-[calc(100dvh-16rem)] min-h-[380px] animate-pulse rounded-xl border border-[#d7e2da] bg-white md:min-h-[540px]"
          />
        }
      >
        <MapContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
