import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AddToPlanButton } from "@/components/AddToPlanButton";
import { formatDistance } from "@/lib/distance";
import { getNearby, type NearbyItem } from "@/lib/nearby";
import { getAttractionBySlug } from "@/lib/queries";

type Params = Promise<{ slug: string }>;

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
  const { slug } = await params;
  const attraction = await getAttractionBySlug(slug);

  if (!attraction) {
    return {
      title: "Attraction not found",
    };
  }

  return {
    title: attraction.nameEn,
    description: attraction.description.slice(0, 160),
  };
}

function groupNearbyFacility(categoryName: string): string {
  const lower = categoryName.toLowerCase();
  if (lower.includes("restaurant") || lower.includes("cafe")) {
    return "Food & Drink";
  }
  if (lower.includes("hotel")) {
    return "Hotels";
  }
  if (lower.includes("atm") || lower.includes("bank")) {
    return "ATM & Banking";
  }
  if (lower.includes("toilet")) {
    return "Toilets";
  }
  if (lower.includes("pharmacy") || lower.includes("clinic")) {
    return "Pharmacy & Clinic";
  }
  if (lower.includes("transport")) {
    return "Transport";
  }
  return "Other Services";
}

async function AttractionDetailContent({ params }: { params: Params }) {
  const { slug } = await params;
  const attraction = await getAttractionBySlug(slug);

  if (!attraction) {
    notFound();
  }

  const nearbyItems = await getNearby({
    latitude: attraction.latitude,
    longitude: attraction.longitude,
    radiusMeters: 500,
    excludeAttractionId: attraction.id,
  });

  const nearbyAttractions = nearbyItems.filter(
    (item) => item.type === "attraction",
  );
  const nearbyFacilities = nearbyItems.filter(
    (item) => item.type === "facility",
  );

  const facilityGroups = new Map<string, NearbyItem[]>();
  for (const facility of nearbyFacilities) {
    const group = groupNearbyFacility(facility.categoryName);
    const list = facilityGroups.get(group) ?? [];
    list.push(facility);
    facilityGroups.set(group, list);
  }

  return (
    <article className="mx-auto max-w-4xl px-4 py-8">
      <nav aria-label="Breadcrumb" className="mb-4">
        <Link
          href="/attractions"
          className="inline-flex min-h-[44px] items-center text-sm font-medium text-[#14532d] hover:underline"
        >
          &larr; Back to attractions
        </Link>
      </nav>

      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <span className="inline-block rounded-full bg-[#fef3c7] px-3 py-1 text-xs font-semibold text-[#92400e]">
            {attraction.category.name}
          </span>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-[#14221a] sm:text-3xl">
            {attraction.nameEn}
          </h1>
          <p className="mt-1 text-sm text-[#42554a]">
            Last verified:{" "}
            <span className="font-medium text-[#14221a]">
              {formatVerifiedDate(attraction.verifiedAt)}
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-start gap-2">
          <Link
            href={`/map?focus=${encodeURIComponent(attraction.slug)}`}
            className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-[#14532d] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0f3f22]"
          >
            View on map
          </Link>
          <AddToPlanButton
            slug={attraction.slug}
            name={attraction.nameEn}
          />
        </div>
      </header>

      <section aria-label="Photos" className="mt-6">
        {attraction.images.length > 0 ? (
          <div className="grid gap-4 sm:grid-cols-2">
            {attraction.images.map((image) => (
              <figure
                key={image.id}
                className="overflow-hidden rounded-xl border border-[#d7e2da] bg-white"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={image.url}
                  alt={image.alt}
                  className="aspect-[16/10] w-full object-cover"
                />
              </figure>
            ))}
          </div>
        ) : (
          <div className="flex aspect-[16/7] w-full items-center justify-center rounded-xl border border-[#d7e2da] bg-[#e6f2ea] px-4 text-center text-sm text-[#42554a]">
            No photos available yet for this site.
          </div>
        )}
      </section>

      <section className="mt-8 space-y-6 rounded-xl border border-[#d7e2da] bg-white p-6">
        <div>
          <h2 className="text-lg font-semibold text-[#14221a]">Overview</h2>
          <p className="mt-2 whitespace-pre-line text-base leading-relaxed text-[#42554a]">
            {attraction.description}
          </p>
        </div>

        {attraction.history && (
          <div>
            <h2 className="text-lg font-semibold text-[#14221a]">History</h2>
            <p className="mt-2 whitespace-pre-line text-base leading-relaxed text-[#42554a]">
              {attraction.history}
            </p>
          </div>
        )}

        <dl className="grid gap-4 border-t border-[#d7e2da] pt-5 sm:grid-cols-2">
          <div>
            <dt className="text-sm font-semibold text-[#14221a]">
              Opening hours
            </dt>
            <dd className="mt-1 text-sm text-[#42554a]">
              {attraction.openingHours || "Not specified"}
            </dd>
          </div>

          <div>
            <dt className="text-sm font-semibold text-[#14221a]">Entry fee</dt>
            <dd className="mt-1 text-sm text-[#42554a]">
              {attraction.entryFee || "Not specified"}
            </dd>
          </div>
        </dl>
      </section>

      <aside
        aria-labelledby="visitor-rules-heading"
        className="mt-6 rounded-xl border-2 border-[#d97706] bg-[#fef3c7] p-5"
      >
        <h2
          id="visitor-rules-heading"
          className="text-base font-bold text-[#78350f]"
        >
          Visitor rules
        </h2>
        <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-[#78350f]">
          {attraction.visitorRules ||
            "No specific site rules listed yet. Please dress modestly and respect local heritage and religious customs."}
        </p>
      </aside>

      <section
        aria-labelledby="nearby-section-heading"
        className="mt-8 rounded-xl border border-[#d7e2da] bg-white p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2
              id="nearby-section-heading"
              className="text-lg font-semibold text-[#14221a]"
            >
              Nearby (within 500 m)
            </h2>
            <p className="text-sm text-[#42554a]">
              Facilities and other attractions close to {attraction.nameEn}.
            </p>
          </div>
          <Link
            href={`/map?focus=${encodeURIComponent(attraction.slug)}`}
            className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-[#14532d] px-4 text-sm font-semibold text-[#14532d] hover:bg-[#14532d] hover:text-white"
          >
            See more on the map
          </Link>
        </div>

        {nearbyItems.length === 0 ? (
          <p className="mt-4 text-sm text-[#42554a]">
            No nearby attractions or facilities found within 500 m.
          </p>
        ) : (
          <div className="mt-5 space-y-6">
            {Array.from(facilityGroups.entries()).map(([groupName, list]) => (
              <div key={groupName}>
                <h3 className="text-sm font-bold uppercase tracking-wide text-[#92400e]">
                  {groupName}
                </h3>
                <ul className="mt-2 divide-y divide-[#d7e2da] rounded-lg border border-[#d7e2da]">
                  {list.map((facility) => (
                    <li
                      key={`facility-${facility.id}`}
                      className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm"
                    >
                      <div>
                        <p className="font-semibold text-[#14221a]">
                          {facility.name}
                        </p>
                        <p className="text-xs text-[#42554a]">
                          {facility.categoryName} &middot;{" "}
                          {formatDistance(facility.distanceMeters)} &middot;
                          about {facility.walkingMinutes} min
                        </p>
                      </div>
                      <Link
                        href={`/facilities/${facility.id}`}
                        className="inline-flex min-h-[44px] items-center text-sm font-semibold text-[#14532d] hover:underline"
                      >
                        Details
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}

            {nearbyAttractions.length > 0 && (
              <div>
                <h3 className="text-sm font-bold uppercase tracking-wide text-[#14532d]">
                  Nearby Attractions
                </h3>
                <ul className="mt-2 divide-y divide-[#d7e2da] rounded-lg border border-[#d7e2da]">
                  {nearbyAttractions.map((other) => (
                    <li
                      key={`attraction-${other.id}`}
                      className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm"
                    >
                      <div>
                        <p className="font-semibold text-[#14221a]">
                          {other.name}
                        </p>
                        <p className="text-xs text-[#42554a]">
                          {other.categoryName} &middot;{" "}
                          {formatDistance(other.distanceMeters)} &middot; about{" "}
                          {other.walkingMinutes} min
                        </p>
                      </div>
                      {other.slug && (
                        <Link
                          href={`/attractions/${other.slug}`}
                          className="inline-flex min-h-[44px] items-center text-sm font-semibold text-[#14532d] hover:underline"
                        >
                          Details
                        </Link>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </section>
    </article>
  );
}

export default function AttractionDetailPage({ params }: { params: Params }) {
  return (
    <Suspense
      fallback={
        <div
          className="mx-auto max-w-4xl space-y-6 px-4 py-8"
          aria-hidden="true"
        >
          <div className="h-6 w-40 animate-pulse rounded bg-[#d7e2da]" />
          <div className="h-10 w-2/3 animate-pulse rounded bg-[#d7e2da]" />
          <div className="h-64 animate-pulse rounded-xl border border-[#d7e2da] bg-white" />
        </div>
      }
    >
      <AttractionDetailContent params={params} />
    </Suspense>
  );
}
