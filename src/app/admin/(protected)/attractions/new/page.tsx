import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { createAttractionAction } from "@/app/admin/(protected)/attractions/actions";
import { AttractionForm } from "@/components/admin/AttractionForm";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";

export const metadata: Metadata = {
  title: "New Attraction",
};

async function NewAttractionContent() {
  await requireAdmin();

  const categories = await prisma.category.findMany({
    where: { type: "ATTRACTION" },
    orderBy: { name: "asc" },
    select: { id: true, name: true },
  });

  return (
    <div className="rounded-xl border border-[#d7e2da] bg-white p-6 shadow-sm">
      <AttractionForm
        categories={categories}
        submitLabel="Create attraction"
        action={createAttractionAction}
        initial={{
          nameEn: "",
          slug: "",
          categoryId: 0,
          description: "",
          history: "",
          latitude: 9.31,
          longitude: 42.12,
          openingHours: "",
          entryFee: "",
          visitorRules: "",
          source: "",
          status: "DRAFT",
          verifiedAt: "",
        }}
      />
    </div>
  );
}

export default function NewAttractionPage() {
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-[#14221a]">Add attraction</h1>
        <Link
          href="/admin/attractions"
          className="inline-flex min-h-[44px] items-center rounded-lg border border-[#d7e2da] px-4 text-sm font-medium text-[#14221a] hover:bg-[#e6f2ea]"
        >
          Back to attractions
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
        <NewAttractionContent />
      </Suspense>
    </div>
  );
}
