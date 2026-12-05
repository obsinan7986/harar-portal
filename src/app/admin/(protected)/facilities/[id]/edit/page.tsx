import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  deleteFacilityAction,
  updateFacilityAction,
} from "@/app/admin/(protected)/facilities/actions";
import { ConfirmDeleteButton } from "@/components/admin/ConfirmDeleteButton";
import { FacilityForm } from "@/components/admin/FacilityForm";
import { formatDateInput } from "@/lib/admin-helpers";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";

export const metadata: Metadata = {
  title: "Edit Facility",
};

type Params = Promise<{ id: string }>;
type SearchParams = Promise<{ message?: string | string[] }>;

async function EditFacilityContent({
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

  const [facility, categories] = await Promise.all([
    prisma.facility.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        categoryId: true,
        latitude: true,
        longitude: true,
        phone: true,
        hours: true,
        priceRange: true,
        source: true,
        status: true,
        verifiedAt: true,
      },
    }),
    prisma.category.findMany({
      where: { type: "FACILITY" },
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    }),
  ]);

  if (!facility) {
    notFound();
  }

  const messageRaw = resolvedSearch.message;
  const message = (Array.isArray(messageRaw) ? messageRaw[0] : messageRaw) ?? "";
  const boundUpdate = updateFacilityAction.bind(null, facility.id);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-[#14221a]">
          Edit: {facility.name}
        </h1>

        <div className="flex flex-wrap gap-2">
          <Link
            href="/admin/facilities"
            className="inline-flex min-h-[44px] items-center rounded-lg border border-[#d7e2da] px-4 text-sm font-medium text-[#14221a] hover:bg-[#e6f2ea]"
          >
            Back to facilities
          </Link>
          <ConfirmDeleteButton
            itemName={facility.name}
            label="Delete facility"
            onConfirmAction={deleteFacilityAction}
            hiddenFields={{ id: facility.id }}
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
        <FacilityForm
          categories={categories}
          submitLabel="Save changes"
          action={boundUpdate}
          initial={{
            name: facility.name,
            categoryId: facility.categoryId,
            latitude: facility.latitude,
            longitude: facility.longitude,
            phone: facility.phone ?? "",
            hours: facility.hours ?? "",
            priceRange: facility.priceRange ?? "",
            source: facility.source ?? "",
            status: facility.status,
            verifiedAt: formatDateInput(facility.verifiedAt),
          }}
        />
      </div>
    </div>
  );
}

export default function EditFacilityPage({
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
      <EditFacilityContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}
