import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { AttractionCard } from "@/components/AttractionCard";
import { getAttractions, getCategories } from "@/lib/queries";

export const metadata: Metadata = {
  title: "Attractions",
  description:
    "Browse and filter heritage attractions, historic gates, mosques, and museums in Harar Jugol.",
};

type SearchParams = Promise<{
  q?: string | string[];
  category?: string | string[];
}>;

function firstParam(value: string | string[] | undefined): string {
  if (Array.isArray(value)) {
    return value[0] ?? "";
  }
  return value ?? "";
}

async function AttractionsContent({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const resolved = await searchParams;
  const q = firstParam(resolved.q).trim();
  const categoryRaw = firstParam(resolved.category).trim();
  const parsedCategoryId = categoryRaw ? Number(categoryRaw) : undefined;
  const categoryId =
    parsedCategoryId && Number.isInteger(parsedCategoryId) && parsedCategoryId > 0
      ? parsedCategoryId
      : undefined;

  const [categories, attractions] = await Promise.all([
    getCategories("ATTRACTION"),
    getAttractions({ q: q || undefined, categoryId }),
  ]);

  const hasFilters = Boolean(q || categoryId);

  return (
    <>
      <form
        action="/attractions"
        method="GET"
        className="mt-6 rounded-xl border border-[#d7e2da] bg-white p-4 shadow-sm"
      >
        <div className="grid gap-3 sm:grid-cols-[1fr_220px_auto] sm:items-end">
          <div>
            <label
              htmlFor="q"
              className="block text-sm font-medium text-[#14221a]"
            >
              Search by name
            </label>
            <input
              id="q"
              name="q"
              type="search"
              defaultValue={q}
              placeholder="e.g. Gate, Museum, Mosque..."
              className="mt-1 min-h-[44px] w-full rounded-lg border border-[#d7e2da] bg-white px-3 text-sm text-[#14221a] placeholder:text-[#64746b]"
            />
          </div>

          <div>
            <label
              htmlFor="category"
              className="block text-sm font-medium text-[#14221a]"
            >
              Category
            </label>
            <select
              id="category"
              name="category"
              defaultValue={categoryId ? String(categoryId) : ""}
              className="mt-1 min-h-[44px] w-full rounded-lg border border-[#d7e2da] bg-white px-3 text-sm text-[#14221a]"
            >
              <option value="">All categories</option>
              {categories.map((cat) => (
                <option key={cat.id} value={String(cat.id)}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="submit"
              className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-[#14532d] px-4 text-sm font-semibold text-white hover:bg-[#0f3f22]"
            >
              Search
            </button>
            <Link
              href="/attractions"
              className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-[#d7e2da] px-3 text-sm font-medium text-[#14221a] hover:bg-[#e6f2ea]"
            >
              Clear filters
            </Link>
          </div>
        </div>
      </form>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-sm text-[#42554a]">
        <p>
          Showing <span className="font-semibold text-[#14221a]">{attractions.length}</span>{" "}
          {attractions.length === 1 ? "attraction" : "attractions"}
          {hasFilters ? " matching your filters" : ""}.
        </p>
      </div>

      {attractions.length === 0 ? (
        <div className="mt-6 rounded-xl border border-[#d7e2da] bg-white p-8 text-center">
          <h2 className="text-lg font-semibold text-[#14221a]">
            No attractions found
          </h2>
          <p className="mt-2 text-sm text-[#42554a]">
            {hasFilters
              ? "Try clearing your search or choosing a different category."
              : "No attractions are currently available to display."}
          </p>
          {hasFilters && (
            <div className="mt-4">
              <Link
                href="/attractions"
                className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-[#14532d] px-4 text-sm font-semibold text-white hover:bg-[#0f3f22]"
              >
                Clear filters
              </Link>
            </div>
          )}
        </div>
      ) : (
        <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {attractions.map((attraction) => (
            <AttractionCard key={attraction.id} attraction={attraction} />
          ))}
        </div>
      )}
    </>
  );
}

export default function AttractionsPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="text-2xl font-bold tracking-tight text-[#14221a] sm:text-3xl">
        Attractions in Harar Jugol
      </h1>
      <p className="mt-2 text-sm text-[#42554a] sm:text-base">
        Search heritage sites by name or filter by category.
      </p>

      <Suspense
        fallback={
          <div className="mt-6 space-y-6" aria-hidden="true">
            <div className="h-24 animate-pulse rounded-xl border border-[#d7e2da] bg-white" />
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3].map((item) => (
                <div
                  key={item}
                  className="h-80 animate-pulse rounded-xl border border-[#d7e2da] bg-white"
                />
              ))}
            </div>
          </div>
        }
      >
        <AttractionsContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
