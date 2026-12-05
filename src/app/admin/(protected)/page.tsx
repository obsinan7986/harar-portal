import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { Status } from "@/generated/prisma/client";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";

export const metadata: Metadata = {
  title: "Dashboard",
};

async function DashboardContent() {
  await requireAdmin();

  const [
    publishedAttractions,
    draftAttractions,
    publishedFacilities,
    draftFacilities,
    categoryCount,
    recentAttractions,
    recentFacilities,
  ] = await Promise.all([
    prisma.attraction.count({ where: { status: Status.PUBLISHED } }),
    prisma.attraction.count({ where: { status: Status.DRAFT } }),
    prisma.facility.count({ where: { status: Status.PUBLISHED } }),
    prisma.facility.count({ where: { status: Status.DRAFT } }),
    prisma.category.count(),
    prisma.attraction.findMany({
      orderBy: { updatedAt: "desc" },
      take: 5,
      select: {
        id: true,
        nameEn: true,
        status: true,
        updatedAt: true,
      },
    }),
    prisma.facility.findMany({
      orderBy: { updatedAt: "desc" },
      take: 5,
      select: {
        id: true,
        name: true,
        status: true,
        updatedAt: true,
      },
    }),
  ]);

  const recentRecords = [
    ...recentAttractions.map((item) => ({
      key: `attraction-${item.id}`,
      name: item.nameEn,
      type: "Attraction" as const,
      status: item.status,
      updatedAt: item.updatedAt,
      href: `/admin/attractions/${item.id}/edit`,
    })),
    ...recentFacilities.map((item) => ({
      key: `facility-${item.id}`,
      name: item.name,
      type: "Facility" as const,
      status: item.status,
      updatedAt: item.updatedAt,
      href: `/admin/facilities/${item.id}/edit`,
    })),
  ]
    .sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime())
    .slice(0, 5);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-[#14221a]">Admin Dashboard</h1>
        <p className="mt-1 text-sm text-[#42554a]">
          Overview of attractions, facilities, categories, and recent updates.
        </p>
      </div>

      <section
        aria-label="Summary counts"
        className="grid gap-4 sm:grid-cols-3"
      >
        <div className="rounded-xl border border-[#d7e2da] bg-white p-5 shadow-sm">
          <h2 className="text-sm font-semibold text-[#42554a]">Attractions</h2>
          <p className="mt-2 text-3xl font-bold text-[#14221a]">
            {publishedAttractions + draftAttractions}
          </p>
          <p className="mt-2 text-sm text-[#42554a]">
            <span className="font-semibold text-[#14532d]">
              {publishedAttractions} published
            </span>{" "}
            &middot;{" "}
            <span className="font-semibold text-[#92400e]">
              {draftAttractions} draft
            </span>
          </p>
        </div>

        <div className="rounded-xl border border-[#d7e2da] bg-white p-5 shadow-sm">
          <h2 className="text-sm font-semibold text-[#42554a]">Facilities</h2>
          <p className="mt-2 text-3xl font-bold text-[#14221a]">
            {publishedFacilities + draftFacilities}
          </p>
          <p className="mt-2 text-sm text-[#42554a]">
            <span className="font-semibold text-[#14532d]">
              {publishedFacilities} published
            </span>{" "}
            &middot;{" "}
            <span className="font-semibold text-[#92400e]">
              {draftFacilities} draft
            </span>
          </p>
        </div>

        <div className="rounded-xl border border-[#d7e2da] bg-white p-5 shadow-sm">
          <h2 className="text-sm font-semibold text-[#42554a]">Categories</h2>
          <p className="mt-2 text-3xl font-bold text-[#14221a]">
            {categoryCount}
          </p>
          <p className="mt-2 text-sm text-[#42554a]">
            Attraction and facility categories
          </p>
        </div>
      </section>

      <section
        aria-labelledby="recent-heading"
        className="rounded-xl border border-[#d7e2da] bg-white p-5 shadow-sm"
      >
        <h2
          id="recent-heading"
          className="text-lg font-semibold text-[#14221a]"
        >
          5 most recently updated records
        </h2>

        {recentRecords.length === 0 ? (
          <p className="mt-3 text-sm text-[#42554a]">No records found yet.</p>
        ) : (
          <ul className="mt-4 divide-y divide-[#d7e2da]">
            {recentRecords.map((record) => (
              <li
                key={record.key}
                className="flex flex-wrap items-center justify-between gap-3 py-3"
              >
                <div>
                  <p className="font-semibold text-[#14221a]">{record.name}</p>
                  <p className="text-xs text-[#42554a]">
                    {record.type} &middot; Updated{" "}
                    {new Intl.DateTimeFormat("en-US", {
                      dateStyle: "medium",
                      timeStyle: "short",
                    }).format(record.updatedAt)}
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <span
                    className={
                      record.status === Status.PUBLISHED
                        ? "rounded-full bg-[#e6f2ea] px-2.5 py-0.5 text-xs font-semibold text-[#14532d]"
                        : "rounded-full bg-[#fef3c7] px-2.5 py-0.5 text-xs font-semibold text-[#92400e]"
                    }
                  >
                    {record.status}
                  </span>
                  <Link
                    href={record.href}
                    className="inline-flex min-h-[44px] items-center rounded-lg border border-[#d7e2da] px-3 text-sm font-medium text-[#14532d] hover:bg-[#e6f2ea]"
                  >
                    Edit
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

export default function AdminDashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-4" aria-busy="true">
          <div className="h-32 animate-pulse rounded-xl border border-[#d7e2da] bg-white" />
          <div className="h-64 animate-pulse rounded-xl border border-[#d7e2da] bg-white" />
        </div>
      }
    >
      <DashboardContent />
    </Suspense>
  );
}
