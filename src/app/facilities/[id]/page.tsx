import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MiniMapLoader } from "@/components/MiniMapLoader";
import { getFacilityById } from "@/lib/queries";

type Params = Promise<{ id: string }>;

function formatVerifiedDate(date: Date | null): string {
  if (!date) {
    return "Not yet verified";
  }
  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
  }).format(date);
}

export async function generateMetadata({
  params,
}: {
  params: Params;
}): Promise<Metadata> {
  const { id: rawId } = await params;
  const id = Number(rawId);
  const facility = Number.isInteger(id) ? await getFacilityById(id) : null;

  if (!facility) {
    return {
      title: "Facility not found",
    };
  }

  return {
    title: facility.name,
    description: `${facility.name} (${facility.category.name}) in Harar Jugol.`,
  };
}

async function FacilityDetailContent({ params }: { params: Params }) {
  const { id: rawId } = await params;
  const id = Number(rawId);
  const facility = Number.isInteger(id) ? await getFacilityById(id) : null;

  if (!facility) {
    notFound();
  }

  return (
    <article className="mx-auto max-w-3xl px-4 py-8">
      <nav aria-label="Breadcrumb" className="mb-4">
        <Link
          href="/nearby"
          className="inline-flex min-h-[44px] items-center text-sm font-medium text-[#14532d] hover:underline"
        >
          &larr; Back to nearby places
        </Link>
      </nav>

      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <span className="inline-block rounded-full bg-[#fef3c7] px-3 py-1 text-xs font-semibold text-[#92400e]">
            {facility.category.name}
          </span>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-[#14221a] sm:text-3xl">
            {facility.name}
          </h1>
          <p className="mt-1 text-sm text-[#42554a]">
            Last verified:{" "}
            <span className="font-medium text-[#14221a]">
              {formatVerifiedDate(facility.verifiedAt)}
            </span>
          </p>
        </div>

        <Link
          href="/map"
          className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-[#14532d] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0f3f22]"
        >
          Open full map
        </Link>
      </header>

      <section aria-label="Location map" className="mt-6">
        <MiniMapLoader
          latitude={facility.latitude}
          longitude={facility.longitude}
        />
      </section>

      <section className="mt-6 rounded-xl border border-[#d7e2da] bg-white p-6">
        <dl className="grid gap-4 sm:grid-cols-2">
          <div>
            <dt className="text-sm font-semibold text-[#14221a]">Phone</dt>
            <dd className="mt-1 text-sm text-[#42554a]">
              {facility.phone ? (
                <a
                  href={`tel:${facility.phone.replace(/\s+/g, "")}`}
                  className="font-medium text-[#14532d] underline"
                >
                  {facility.phone}
                </a>
              ) : (
                "Not specified"
              )}
            </dd>
          </div>

          <div>
            <dt className="text-sm font-semibold text-[#14221a]">
              Opening hours
            </dt>
            <dd className="mt-1 text-sm text-[#42554a]">
              {facility.hours || "Not specified"}
            </dd>
          </div>

          <div>
            <dt className="text-sm font-semibold text-[#14221a]">
              Price range
            </dt>
            <dd className="mt-1 text-sm text-[#42554a]">
              {facility.priceRange || "Not specified"}
            </dd>
          </div>
        </dl>
      </section>
    </article>
  );
}

export default function FacilityDetailPage({ params }: { params: Params }) {
  return (
    <Suspense
      fallback={
        <div
          className="mx-auto max-w-3xl space-y-6 px-4 py-8"
          aria-hidden="true"
        >
          <div className="h-8 w-56 animate-pulse rounded bg-[#d7e2da]" />
          <div className="h-60 animate-pulse rounded-xl border border-[#d7e2da] bg-white" />
        </div>
      }
    >
      <FacilityDetailContent params={params} />
    </Suspense>
  );
}
