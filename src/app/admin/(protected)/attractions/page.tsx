import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { deleteAttractionAction } from "@/app/admin/(protected)/attractions/actions";
import { ConfirmDeleteButton } from "@/components/admin/ConfirmDeleteButton";
import { Status } from "@/generated/prisma/client";
import { formatAdminDate } from "@/lib/admin-helpers";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";

export const metadata: Metadata = {
  title: "Manage Attractions",
};

type SearchParams = Promise<{
  q?: string | string[];
  status?: string | string[];
  message?: string | string[];
  error?: string | string[];
}>;

function firstParam(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value) ?? "";
}

async function AttractionsTableContent({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  await requireAdmin();

  const resolved = await searchParams;
  const q = firstParam(resolved.q).trim();
  const statusParam = firstParam(resolved.status).trim().toUpperCase();
  const statusFilter =
    statusParam === Status.DRAFT || statusParam === Status.PUBLISHED
      ? statusParam
      : undefined;
  const message = firstParam(resolved.message).trim();
  const errorMessage = firstParam(resolved.error).trim();

  const attractions = await prisma.attraction.findMany({
    where: {
      ...(statusFilter ? { status: statusFilter } : {}),
      ...(q
        ? {
            nameEn: {
              contains: q,
              mode: "insensitive",
            },
          }
        : {}),
    },
    orderBy: { updatedAt: "desc" },
    select: {
      id: true,
      nameEn: true,
      status: true,
      verifiedAt: true,
      category: { select: { name: true } },
    },
  });

  return (
    <div className="space-y-5">
      {message && (
        <div
          role="status"
          className="rounded-lg border border-[#14532d]/40 bg-[#e6f2ea] px-4 py-3 text-sm font-medium text-[#14532d]"
        >
          {message}
        </div>
      )}

      {errorMessage && (
        <div
          role="alert"
          className="rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm font-medium text-red-800"
        >
          {errorMessage}
        </div>
      )}

      <form
        action="/admin/attractions"
        method="GET"
        className="rounded-xl border border-[#d7e2da] bg-white p-4 shadow-sm"
      >
        <div className="grid gap-3 sm:grid-cols-[1fr_180px_auto] sm:items-end">
          <div>
            <label
              htmlFor="admin-q"
              className="block text-sm font-medium text-[#14221a]"
            >
              Search by name
            </label>
            <input
              id="admin-q"
              name="q"
              type="search"
              defaultValue={q}
              className="mt-1 min-h-[44px] w-full rounded-lg border border-[#d7e2da] bg-white px-3 text-sm text-[#14221a]"
            />
          </div>

          <div>
            <label
              htmlFor="admin-status"
              className="block text-sm font-medium text-[#14221a]"
            >
              Status
            </label>
            <select
              id="admin-status"
              name="status"
              defaultValue={statusFilter ?? ""}
              className="mt-1 min-h-[44px] w-full rounded-lg border border-[#d7e2da] bg-white px-3 text-sm text-[#14221a]"
            >
              <option value="">All statuses</option>
              <option value="PUBLISHED">Published</option>
              <option value="DRAFT">Draft</option>
            </select>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="submit"
              className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-[#14532d] px-4 text-sm font-semibold text-white hover:bg-[#0f3f22]"
            >
              Filter
            </button>
            <Link
              href="/admin/attractions"
              className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-[#d7e2da] px-3 text-sm font-medium text-[#14221a] hover:bg-[#e6f2ea]"
            >
              Reset
            </Link>
          </div>
        </div>
      </form>

      <div className="overflow-x-auto rounded-xl border border-[#d7e2da] bg-white shadow-sm">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-[#d7e2da] bg-[#f7f9f6] text-xs font-semibold uppercase tracking-wide text-[#42554a]">
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Category</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Last verified</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#d7e2da]">
            {attractions.length === 0 ? (
              <tr>
                <td
                  colSpan={5}
                  className="px-4 py-8 text-center text-sm text-[#42554a]"
                >
                  No attractions found.
                </td>
              </tr>
            ) : (
              attractions.map((item) => (
                <tr key={item.id}>
                  <td className="px-4 py-3 font-medium text-[#14221a]">
                    {item.nameEn}
                  </td>
                  <td className="px-4 py-3 text-[#42554a]">
                    {item.category.name}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={
                        item.status === Status.PUBLISHED
                          ? "rounded-full bg-[#e6f2ea] px-2.5 py-0.5 text-xs font-semibold text-[#14532d]"
                          : "rounded-full bg-[#fef3c7] px-2.5 py-0.5 text-xs font-semibold text-[#92400e]"
                      }
                    >
                      {item.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-[#42554a]">
                    {formatAdminDate(item.verifiedAt)}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-2">
                      <Link
                        href={`/admin/attractions/${item.id}/edit`}
                        className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-[#d7e2da] px-3 text-sm font-medium text-[#14532d] hover:bg-[#e6f2ea]"
                      >
                        Edit
                      </Link>
                      <ConfirmDeleteButton
                        itemName={item.nameEn}
                        onConfirmAction={deleteAttractionAction}
                        hiddenFields={{ id: item.id }}
                      />
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default function AdminAttractionsPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#14221a]">Attractions</h1>
          <p className="text-sm text-[#42554a]">
            Create, edit, publish, and remove heritage sites.
          </p>
        </div>

        <Link
          href="/admin/attractions/new"
          className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-[#14532d] px-4 text-sm font-semibold text-white hover:bg-[#0f3f22]"
        >
          Add attraction
        </Link>
      </div>

      <Suspense
        fallback={
          <div
            className="h-64 animate-pulse rounded-xl border border-[#d7e2da] bg-white"
            aria-busy="true"
          />
        }
      >
        <AttractionsTableContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
