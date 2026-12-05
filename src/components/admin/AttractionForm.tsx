"use client";

import { useActionState, useState } from "react";
import type { FormActionState } from "@/lib/admin-helpers";
import { slugify } from "@/lib/slug";
import { CoordinateFields } from "@/components/admin/CoordinateFields";

export type AttractionCategoryOption = {
  id: number;
  name: string;
};

export type AttractionFormInitial = {
  id?: number;
  nameEn: string;
  slug: string;
  categoryId: number;
  description: string;
  history: string;
  latitude: number;
  longitude: number;
  openingHours: string;
  entryFee: string;
  visitorRules: string;
  source: string;
  status: "DRAFT" | "PUBLISHED";
  verifiedAt: string;
};

const initialState: FormActionState = {};

export function AttractionForm({
  categories,
  initial,
  submitLabel,
  action,
}: {
  categories: AttractionCategoryOption[];
  initial: AttractionFormInitial;
  submitLabel: string;
  action: (
    prevState: FormActionState,
    formData: FormData,
  ) => Promise<FormActionState>;
}) {
  const [state, formAction, isPending] = useActionState(action, initialState);
  const [nameEn, setNameEn] = useState(initial.nameEn);
  const [slug, setSlug] = useState(initial.slug);
  const [slugEditedManually, setSlugEditedManually] = useState(
    Boolean(initial.slug),
  );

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
            htmlFor="nameEn"
            className="block text-sm font-medium text-[#14221a]"
          >
            Name *
          </label>
          <input
            id="nameEn"
            name="nameEn"
            type="text"
            required
            value={nameEn}
            onChange={(event) => {
              const nextName = event.target.value;
              setNameEn(nextName);
              if (!slugEditedManually) {
                setSlug(slugify(nextName));
              }
            }}
            className="mt-1 min-h-[44px] w-full rounded-lg border border-[#d7e2da] bg-white px-3 text-sm text-[#14221a]"
          />
          {errors.nameEn && (
            <p className="mt-1 text-xs font-medium text-red-700">
              {errors.nameEn}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="slug"
            className="block text-sm font-medium text-[#14221a]"
          >
            Slug *
          </label>
          <input
            id="slug"
            name="slug"
            type="text"
            required
            value={slug}
            onChange={(event) => {
              setSlugEditedManually(true);
              setSlug(event.target.value);
            }}
            className="mt-1 min-h-[44px] w-full rounded-lg border border-[#d7e2da] bg-white px-3 font-mono text-sm text-[#14221a]"
          />
          {errors.slug && (
            <p className="mt-1 text-xs font-medium text-red-700">
              {errors.slug}
            </p>
          )}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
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
            Publishing requires name, category, description, coordinates, and
            source.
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

      <div>
        <label
          htmlFor="description"
          className="block text-sm font-medium text-[#14221a]"
        >
          Description *
        </label>
        <textarea
          id="description"
          name="description"
          rows={4}
          required
          defaultValue={initial.description}
          className="mt-1 w-full rounded-lg border border-[#d7e2da] bg-white p-3 text-sm text-[#14221a]"
        />
        {errors.description && (
          <p className="mt-1 text-xs font-medium text-red-700">
            {errors.description}
          </p>
        )}
      </div>

      <div>
        <label
          htmlFor="history"
          className="block text-sm font-medium text-[#14221a]"
        >
          History
        </label>
        <textarea
          id="history"
          name="history"
          rows={4}
          defaultValue={initial.history}
          className="mt-1 w-full rounded-lg border border-[#d7e2da] bg-white p-3 text-sm text-[#14221a]"
        />
        {errors.history && (
          <p className="mt-1 text-xs font-medium text-red-700">
            {errors.history}
          </p>
        )}
      </div>

      <CoordinateFields
        initialLatitude={initial.latitude}
        initialLongitude={initial.longitude}
        latitudeError={errors.latitude}
        longitudeError={errors.longitude}
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="openingHours"
            className="block text-sm font-medium text-[#14221a]"
          >
            Opening hours
          </label>
          <input
            id="openingHours"
            name="openingHours"
            type="text"
            defaultValue={initial.openingHours}
            placeholder="e.g. Daily 08:00 - 18:00"
            className="mt-1 min-h-[44px] w-full rounded-lg border border-[#d7e2da] bg-white px-3 text-sm text-[#14221a]"
          />
        </div>

        <div>
          <label
            htmlFor="entryFee"
            className="block text-sm font-medium text-[#14221a]"
          >
            Entry fee
          </label>
          <input
            id="entryFee"
            name="entryFee"
            type="text"
            defaultValue={initial.entryFee}
            placeholder="e.g. Free or 200 ETB"
            className="mt-1 min-h-[44px] w-full rounded-lg border border-[#d7e2da] bg-white px-3 text-sm text-[#14221a]"
          />
        </div>
      </div>

      <div>
        <label
          htmlFor="visitorRules"
          className="block text-sm font-medium text-[#14221a]"
        >
          Visitor rules
        </label>
        <textarea
          id="visitorRules"
          name="visitorRules"
          rows={3}
          defaultValue={initial.visitorRules}
          className="mt-1 w-full rounded-lg border border-[#d7e2da] bg-white p-3 text-sm text-[#14221a]"
        />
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
          placeholder="e.g. Harar Culture & Tourism Bureau field survey 2026"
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
