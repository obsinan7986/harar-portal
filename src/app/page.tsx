import { Suspense } from "react";
import Link from "next/link";
import { AttractionCard } from "@/components/AttractionCard";
import { getAttractions } from "@/lib/queries";

async function FeaturedAttractions() {
  const attractions = await getAttractions();
  const featured = attractions.slice(0, 3);

  if (featured.length === 0) {
    return null;
  }

  return (
    <section
      aria-labelledby="featured-heading"
      className="mx-auto max-w-6xl px-4 py-10"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2
          id="featured-heading"
          className="text-2xl font-bold tracking-tight text-[#14221a]"
        >
          Featured attractions
        </h2>
        <Link
          href="/attractions"
          className="inline-flex min-h-[44px] items-center text-sm font-semibold text-[#14532d] underline-offset-4 hover:underline"
        >
          View all attractions
        </Link>
      </div>

      <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {featured.map((attraction) => (
          <AttractionCard key={attraction.id} attraction={attraction} />
        ))}
      </div>
    </section>
  );
}

function FeaturedSkeleton() {
  return (
    <section aria-hidden="true" className="mx-auto max-w-6xl px-4 py-10">
      <div className="h-8 w-56 animate-pulse rounded bg-[#d7e2da]" />
      <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {[1, 2, 3].map((item) => (
          <div
            key={item}
            className="h-80 animate-pulse rounded-xl border border-[#d7e2da] bg-white"
          />
        ))}
      </div>
    </section>
  );
}

export default function HomePage() {
  return (
    <>
      <section className="border-b border-[#d7e2da] bg-gradient-to-b from-[#e6f2ea] to-[#f7f9f6]">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:py-16">
          <div className="max-w-2xl">
            <h1 className="text-3xl font-bold tracking-tight text-[#14221a] sm:text-4xl">
              Harar Jugol Guide and tour
            </h1>
            <p className="mt-4 text-base leading-relaxed text-[#42554a] sm:text-lg">
              Explore the historic gates, mosques, shrines, museums, and
              visitor services across the walled heritage city of Harar Jugol.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                href="/map"
                className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-[#14532d] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0f3f22]"
              >
                Explore the map
              </Link>
              <Link
                href="/attractions"
                className="inline-flex min-h-[44px] items-center justify-center rounded-lg border-2 border-[#b45309] bg-[#fef3c7] px-5 py-2.5 text-sm font-semibold text-[#78350f] hover:bg-[#fde68a]"
              >
                Browse attractions
              </Link>
            </div>
          </div>
        </div>
      </section>

      <Suspense fallback={<FeaturedSkeleton />}>
        <FeaturedAttractions />
      </Suspense>
    </>
  );
}
