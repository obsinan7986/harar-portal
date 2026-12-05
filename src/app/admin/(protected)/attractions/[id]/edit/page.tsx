import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  deleteAttractionAction,
  updateAttractionAction,
} from "@/app/admin/(protected)/attractions/actions";
import { AttractionForm } from "@/components/admin/AttractionForm";
import { AttractionImagesManager } from "@/components/admin/AttractionImagesManager";
import { ConfirmDeleteButton } from "@/components/admin/ConfirmDeleteButton";
import { formatDateInput } from "@/lib/admin-helpers";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";

export const metadata: Metadata = {
  title: "Edit Attraction",
};

type Params = Promise<{ id: string }>;
type SearchParams = Promise<{ message?: string | string[] }>;

async function EditAttractionContent({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: SearchParams;
}) {
  await requireAdmin();

  const [{ id: rawId }, resolvedSearch] = await Promise.all([
    params,
    searchParams,
  ]);
  const id = Number(rawId);
  if (!Number.isInteger(id) || id <= 0) {
    notFound();
  }

  const [attraction, categories] = await Promise.all([
    prisma.attraction.findUnique({
      where: { id },
      select: {
        id: true,
        nameEn: true,
        slug: true,
        categoryId: true,
        description: true,
        history: true,
        latitude: true,
        longitude: true,
        openingHours: true,
        entryFee: true,
        visitorRules: true,
        source: true,
        status: true,
        verifiedAt: true,
        images: {
          orderBy: { id: "asc" },
          select: { id: true, url: true, alt: true },
        },
      },
    }),
    prisma.category.findMany({
      where: { type: "ATTRACTION" },
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    }),
  ]);

  if (!attraction) {
    notFound();
  }

  const messageRaw = resolvedSearch.message;
  const message = (Array.isArray(messageRaw) ? messageRaw[0] : messageRaw) ?? "";
  const boundUpdate = updateAttractionAction.bind(null, attraction.id);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#14221a]">
            Edit: {attraction.nameEn}
          </h1>
          <p className="text-sm text-[#42554a]">Slug: {attraction.slug}</p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            href="/admin/attractions"
            className="inline-flex min-h-[44px] items-center rounded-lg border border-[#d7e2da] px-4 text-sm font-medium text-[#14221a] hover:bg-[#e6f2ea]"
          >
            Back to attractions
          </Link>
          <ConfirmDeleteButton
            itemName={attraction.nameEn}
            label="Delete attraction"
            onConfirmAction={deleteAttractionAction}
            hiddenFields={{ id: attraction.id }}
          />
        </div>
      </div>

      {message && (
        <div
          role="status"
          className="rounded-lg border border-[#14532d]/40 bg-[#e6f2ea] px-4 py-3 text-sm font-medium text-[#14532d]"
        >
          {message}
        </div>
      )}

      <div className="rounded-xl border border-[#d7e2da] bg-white p-6 shadow-sm">
        <AttractionForm
          categories={categories}
          submitLabel="Save changes"
          action={boundUpdate}
          initial={{
            id: attraction.id,
            nameEn: attraction.nameEn,
            slug: attraction.slug,
            categoryId: attraction.categoryId,
            description: attraction.description,
            history: attraction.history ?? "",
            latitude: attraction.latitude,
            longitude: attraction.longitude,
            openingHours: attraction.openingHours ?? "",
            entryFee: attraction.entryFee ?? "",
            visitorRules: attraction.visitorRules ?? "",
            source: attraction.source ?? "",
            status: attraction.status,
            verifiedAt: formatDateInput(attraction.verifiedAt),
          }}
        />
      </div>

      <AttractionImagesManager
        attractionId={attraction.id}
        images={attraction.images}
      />
    </div>
  );
}

export default function EditAttractionPage({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: SearchParams;
}) {
  return (
    <Suspense
      fallback={
        <div
          className="h-96 animate-pulse rounded-xl border border-[#d7e2da] bg-white"
          aria-busy="true"
        />
      }
    >
      <EditAttractionContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}
