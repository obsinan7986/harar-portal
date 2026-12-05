import { Suspense } from "react";
import type { Metadata } from "next";
import {
  createCategoryAction,
  deleteCategoryAction,
  renameCategoryAction,
} from "@/app/admin/(protected)/categories/actions";
import { ConfirmDeleteButton } from "@/components/admin/ConfirmDeleteButton";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";

export const metadata: Metadata = {
  title: "Manage Categories",
};

type SearchParams = Promise<{
  message?: string | string[];
  error?: string | string[];
}>;

function firstParam(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value) ?? "";
}

async function CategoriesContent({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  await requireAdmin();

  const resolved = await searchParams;
  const message = firstParam(resolved.message).trim();
  const errorMessage = firstParam(resolved.error).trim();

  const categories = await prisma.category.findMany({
    orderBy: [{ type: "asc" }, { name: "asc" }],
    select: {
      id: true,
      name: true,
      type: true,
      _count: {
        select: {
          attractions: true,
          facilities: true,
        },
      },
    },
  });

  return (
    <div className="space-y-6">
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
        action={createCategoryAction}
        className="rounded-xl border border-[#d7e2da] bg-white p-5 shadow-sm"
      >
        <h2 className="text-base font-semibold text-[#14221a]">
          Add new category
        </h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-[1fr_200px_auto] sm:items-end">
          <div>
            <label
              htmlFor="new-category-name"
              className="block text-sm font-medium text-[#14221a]"
            >
              Category name *
            </label>
            <input
              id="new-category-name"
              name="name"
              type="text"
              required
              placeholder="e.g. Cultural Center"
              className="mt-1 min-h-[44px] w-full rounded-lg border border-[#d7e2da] bg-white px-3 text-sm text-[#14221a]"
            />
          </div>

          <div>
            <label
              htmlFor="new-category-type"
              className="block text-sm font-medium text-[#14221a]"
            >
              Type *
            </label>
            <select
              id="new-category-type"
              name="type"
              defaultValue="ATTRACTION"
              className="mt-1 min-h-[44px] w-full rounded-lg border border-[#d7e2da] bg-white px-3 text-sm text-[#14221a]"
            >
              <option value="ATTRACTION">Attraction</option>
              <option value="FACILITY">Facility</option>
            </select>
          </div>

          <button
            type="submit"
            className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-[#14532d] px-5 text-sm font-semibold text-white hover:bg-[#0f3f22]"
          >
            Add category
          </button>
        </div>
      </form>

      <div className="overflow-x-auto rounded-xl border border-[#d7e2da] bg-white shadow-sm">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-[#d7e2da] bg-[#f7f9f6] text-xs font-semibold uppercase tracking-wide text-[#42554a]">
              <th className="px-4 py-3">Type</th>
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Records using it</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#d7e2da]">
            {categories.map((cat) => {
              const count = cat._count.attractions + cat._count.facilities;
              return (
                <tr key={cat.id}>
                  <td className="px-4 py-3">
                    <span
                      className={
                        cat.type === "ATTRACTION"
                          ? "rounded-full bg-[#e6f2ea] px-2.5 py-0.5 text-xs font-semibold text-[#14532d]"
                          : "rounded-full bg-[#fef3c7] px-2.5 py-0.5 text-xs font-semibold text-[#92400e]"
                      }
                    >
                      {cat.type}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <form
                      action={renameCategoryAction}
                      className="flex flex-wrap items-center gap-2"
                    >
                      <input type="hidden" name="id" value={cat.id} />
                      <label htmlFor={`cat-${cat.id}`} className="sr-only">
                        Category name
                      </label>
                      <input
                        id={`cat-${cat.id}`}
                        name="name"
                        type="text"
                        required
                        defaultValue={cat.name}
                        className="min-h-[44px] w-48 rounded-lg border border-[#d7e2da] bg-white px-3 text-sm text-[#14221a]"
                      />
                      <button
                        type="submit"
                        className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-[#d7e2da] px-3 text-sm font-medium text-[#14532d] hover:bg-[#e6f2ea]"
                      >
                        Rename
                      </button>
                    </form>
                  </td>
                  <td className="px-4 py-3 text-[#42554a]">{count}</td>
                  <td className="px-4 py-3 text-right">
                    <ConfirmDeleteButton
                      itemName={cat.name}
                      onConfirmAction={deleteCategoryAction}
                      hiddenFields={{ id: cat.id }}
                    />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default function AdminCategoriesPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-[#14221a]">Categories</h1>
        <p className="text-sm text-[#42554a]">
          Add, rename, or remove categories for attractions and facilities.
        </p>
      </div>

      <Suspense
        fallback={
          <div
            className="h-64 animate-pulse rounded-xl border border-[#d7e2da] bg-white"
            aria-busy="true"
          />
        }
      >
        <CategoriesContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
