import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { createFacilityAction } from "@/app/admin/(protected)/facilities/actions";
import { FacilityForm } from "@/components/admin/FacilityForm";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";

export const metadata: Metadata = {
  title: "New Facility",
};

async function NewFacilityContent() {
  await requireAdmin();

  const categories = await prisma.category.findMany({
    where: { type: "FACILITY" },
    orderBy: { name: "asc" },
    select: { id: true, name: true },
  });

  return (
    <div className="rounded-xl border border-[#d7e2da] bg-white p-6 shadow-sm">
      <FacilityForm
        categories={categories}
        submitLabel="Create facility"
        action={createFacilityAction}
        initial={{
          name: "",
          categoryId: 0,
          latitude: 9.31,
          longitude: 42.12,
          phone: "",
          hours: "",
          priceRange: "",
          source: "",
          status: "DRAFT",
          verifiedAt: "",
        }}
      />
    </div>
  );
}

export default function NewFacilityPage() {
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-[#14221a]">Add facility</h1>
        <Link
          href="/admin/facilities"
          className="inline-flex min-h-[44px] items-center rounded-lg border border-[#d7e2da] px-4 text-sm font-medium text-[#14221a] hover:bg-[#e6f2ea]"
        >
          Back to facilities
        </Link>
      </div>

      <Suspense
        fallback={
          <div
            className="h-96 animate-pulse rounded-xl border border-[#d7e2da] bg-white"
            aria-busy="true"
          />
        }
      >
        <NewFacilityContent />
      </Suspense>
    </div>
  );
}
