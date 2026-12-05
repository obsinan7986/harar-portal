"use client";

import { useActionState } from "react";
import { CoordinateFields } from "@/components/admin/CoordinateFields";
import type { FormActionState } from "@/lib/admin-helpers";

export type FacilityCategoryOption = {
  id: number;
  name: string;
};

export type FacilityFormInitial = {
  name: string;
  categoryId: number;
  latitude: number;
  longitude: number;
  phone: string;
  hours: string;
  priceRange: string;
  source: string;
  status: "DRAFT" | "PUBLISHED";
  verifiedAt: string;
};

const initialState: FormActionState = {};

export function FacilityForm({
  categories,
  initial,
  submitLabel,
  action,
}: {
  categories: FacilityCategoryOption[];
  initial: FacilityFormInitial;
  submitLabel: string;
  action: (
    prevState: FormActionState,
    formData: FormData,
  ) => Promise<FormActionState>;
}) {
  const [state, formAction, isPending] = useActionState(action, initialState);
  const errors = state.fieldErrors ?? {};

  return (
    <form action={formAction} className="space-y-5" noValidate>
      {state.error && (
        <div
          role="alert"
          className="rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm font-medium text-red-800"
        >
          {state.error}
        </div>
      )}

      {state.success && (
        <div
          role="status"
          className="rounded-lg border border-[#14532d]/40 bg-[#e6f2ea] px-4 py-3 text-sm font-medium text-[#14532d]"
        >
          {state.success}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="name"
            className="block text-sm font-medium text-[#14221a]"
          >
            Name *
          </label>
          <input
            id="name"
            name="name"
            type="text"
            required
            defaultValue={initial.name}
            className="mt-1 min-h-[44px] w-full rounded-lg border border-[#d7e2da] bg-white px-3 text-sm text-[#14221a]"
          />
          {errors.name && (
            <p className="mt-1 text-xs font-medium text-red-700">
              {errors.name}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="categoryId"
            className="block text-sm font-medium text-[#14221a]"
          >
            Category *
          </label>
          <select
            id="categoryId"
            name="categoryId"
            defaultValue={initial.categoryId ? String(initial.categoryId) : ""}
            required
            className="mt-1 min-h-[44px] w-full rounded-lg border border-[#d7e2da] bg-white px-3 text-sm text-[#14221a]"
          >
            <option value="">Select category</option>
            {categories.map((cat) => (
              <option key={cat.id} value={String(cat.id)}>
                {cat.name}
              </option>
            ))}
          </select>
          {errors.categoryId && (
            <p className="mt-1 text-xs font-medium text-red-700">
              {errors.categoryId}
            </p>
          )}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="status"
            className="block text-sm font-medium text-[#14221a]"
          >
            Status *
          </label>
          <select
            id="status"
            name="status"
            defaultValue={initial.status}
            className="mt-1 min-h-[44px] w-full rounded-lg border border-[#d7e2da] bg-white px-3 text-sm text-[#14221a]"
          >
            <option value="DRAFT">Draft</option>
            <option value="PUBLISHED">Published</option>
          </select>
          <p className="mt-1 text-xs text-[#42554a]">
            Publishing requires name, category, coordinates, and source.
          </p>
        </div>

        <div>
          <label
            htmlFor="verifiedAt"
            className="block text-sm font-medium text-[#14221a]"
          >
            Last verified
          </label>
          <input
            id="verifiedAt"
            name="verifiedAt"
            type="date"
            defaultValue={initial.verifiedAt}
            className="mt-1 min-h-[44px] w-full rounded-lg border border-[#d7e2da] bg-white px-3 text-sm text-[#14221a]"
          />
          {errors.verifiedAt && (
            <p className="mt-1 text-xs font-medium text-red-700">
              {errors.verifiedAt}
            </p>
          )}
        </div>
      </div>

      <CoordinateFields
        initialLatitude={initial.latitude}
        initialLongitude={initial.longitude}
        latitudeError={errors.latitude}
        longitudeError={errors.longitude}
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label
            htmlFor="phone"
            className="block text-sm font-medium text-[#14221a]"
          >
            Phone
          </label>
          <input
            id="phone"
            name="phone"
            type="text"
            defaultValue={initial.phone}
            className="mt-1 min-h-[44px] w-full rounded-lg border border-[#d7e2da] bg-white px-3 text-sm text-[#14221a]"
          />
        </div>

        <div>
          <label
            htmlFor="hours"
            className="block text-sm font-medium text-[#14221a]"
          >
            Hours
          </label>
          <input
            id="hours"
            name="hours"
            type="text"
            defaultValue={initial.hours}
            className="mt-1 min-h-[44px] w-full rounded-lg border border-[#d7e2da] bg-white px-3 text-sm text-[#14221a]"
          />
        </div>

        <div>
          <label
            htmlFor="priceRange"
            className="block text-sm font-medium text-[#14221a]"
          >
            Price range
          </label>
          <input
            id="priceRange"
            name="priceRange"
            type="text"
            defaultValue={initial.priceRange}
            className="mt-1 min-h-[44px] w-full rounded-lg border border-[#d7e2da] bg-white px-3 text-sm text-[#14221a]"
          />
        </div>
      </div>

      <div>
        <label
          htmlFor="source"
          className="block text-sm font-medium text-[#14221a]"
        >
          Source (required to publish)
        </label>
        <input
          id="source"
          name="source"
          type="text"
          defaultValue={initial.source}
          placeholder="e.g. Field verification 2026"
          className="mt-1 min-h-[44px] w-full rounded-lg border border-[#d7e2da] bg-white px-3 text-sm text-[#14221a]"
        />
        {errors.source && (
          <p className="mt-1 text-xs font-medium text-red-700">
            {errors.source}
          </p>
        )}
      </div>

      <div className="pt-2">
        <button
          type="submit"
          disabled={isPending}
          className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-[#14532d] px-6 text-sm font-semibold text-white hover:bg-[#0f3f22] disabled:opacity-60"
        >
          {isPending ? "Saving..." : submitLabel}
        </button>
      </div>
    </form>
  );
}
