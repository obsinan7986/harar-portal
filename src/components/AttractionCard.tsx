import Link from "next/link";
import { AddToPlanButton } from "@/components/AddToPlanButton";
import { DistanceBadge } from "@/components/DistanceBadge";
import type { AttractionListItem } from "@/lib/queries";

function truncateText(text: string, maxLength = 140): string {
  const clean = text.trim();
  if (clean.length <= maxLength) {
    return clean;
  }
  return `${clean.slice(0, maxLength - 3).trimEnd()}...`;
}

export function AttractionCard({
  attraction,
}: {
  attraction: AttractionListItem;
}) {
  const firstImage = attraction.images[0];

  return (
    <article className="flex flex-col overflow-hidden rounded-xl border border-[#d7e2da] bg-white shadow-sm">
      <div className="aspect-[16/10] w-full bg-[#e6f2ea]">
        {firstImage ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={firstImage.url}
            alt={firstImage.alt}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center px-4 text-center text-sm text-[#42554a]">
            <span
              aria-hidden="true"
              className="mb-1 inline-block h-8 w-8 rounded-full border-2 border-[#14532d]/30 bg-white/70"
            />
            <span>No image available</span>
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col p-4">
        <span className="inline-block w-fit rounded-full bg-[#fef3c7] px-2.5 py-0.5 text-xs font-semibold text-[#92400e]">
          {attraction.category.name}
        </span>

        <h3 className="mt-2 text-lg font-semibold leading-snug text-[#14221a]">
          {attraction.nameEn}
        </h3>

        <DistanceBadge
          latitude={attraction.latitude}
          longitude={attraction.longitude}
        />

        <p className="mt-2 flex-1 text-sm leading-relaxed text-[#42554a]">
          {truncateText(attraction.description, 140)}
        </p>

        <div className="mt-4 flex flex-wrap items-start gap-2 pt-2">
          <Link
            href={`/attractions/${attraction.slug}`}
            className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-[#14532d] px-4 text-sm font-semibold text-[#14532d] hover:bg-[#14532d] hover:text-white"
          >
            View details
          </Link>
          <AddToPlanButton
            slug={attraction.slug}
            name={attraction.nameEn}
          />
        </div>
      </div>
    </article>
  );
}
