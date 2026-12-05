"use client";

import { useActionState } from "react";
import {
  deleteAttractionImageAction,
  setFirstAttractionImageAction,
  uploadAttractionImageAction,
} from "@/app/admin/(protected)/attractions/actions";
import { ConfirmDeleteButton } from "@/components/admin/ConfirmDeleteButton";
import type { FormActionState } from "@/lib/admin-helpers";
import { MAX_IMAGES_PER_ATTRACTION } from "@/lib/validation";

export type AdminImageItem = {
  id: number;
  url: string;
  alt: string;
};

const initialState: FormActionState = {};

export function AttractionImagesManager({
  attractionId,
  images,
}: {
  attractionId: number;
  images: AdminImageItem[];
}) {
  const uploadAction = uploadAttractionImageAction.bind(null, attractionId);
  const [state, formAction, isPending] = useActionState(
    uploadAction,
    initialState,
  );

  const errors = state.fieldErrors ?? {};
  const atLimit = images.length >= MAX_IMAGES_PER_ATTRACTION;

  return (
    <section
      aria-labelledby="images-heading"
      className="rounded-xl border border-[#d7e2da] bg-white p-6 shadow-sm"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2
          id="images-heading"
          className="text-lg font-semibold text-[#14221a]"
        >
          Images ({images.length}/{MAX_IMAGES_PER_ATTRACTION})
        </h2>
        <p className="text-xs text-[#42554a]">
          JPEG, PNG, or WebP &middot; max 2 MB &middot; saved to local{" "}
          <code>public/uploads</code> (switch to cloud storage before deployment)
        </p>
      </div>

      <form action={formAction} className="mt-4 space-y-4">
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
              htmlFor="image-file"
              className="block text-sm font-medium text-[#14221a]"
            >
              Image file *
            </label>
            <input
              id="image-file"
              name="file"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              disabled={isPending || atLimit}
              className="mt-1 block w-full rounded-lg border border-[#d7e2da] bg-white p-2 text-sm text-[#14221a]"
            />
            {errors.file && (
              <p className="mt-1 text-xs font-medium text-red-700">
                {errors.file}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="image-alt"
              className="block text-sm font-medium text-[#14221a]"
            >
              Alt text *
            </label>
            <input
              id="image-alt"
              name="alt"
              type="text"
              required
              disabled={isPending || atLimit}
              placeholder="Describe what the photo shows"
              className="mt-1 min-h-[44px] w-full rounded-lg border border-[#d7e2da] bg-white px-3 text-sm text-[#14221a]"
            />
            {errors.alt && (
              <p className="mt-1 text-xs font-medium text-red-700">
                {errors.alt}
              </p>
            )}
          </div>
        </div>

        <button
          type="submit"
          disabled={isPending || atLimit}
          className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-[#14532d] px-4 text-sm font-semibold text-white hover:bg-[#0f3f22] disabled:opacity-60"
        >
          {atLimit
            ? "Image limit reached"
            : isPending
              ? "Uploading..."
              : "Upload image"}
        </button>
      </form>

      {images.length > 0 && (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {images.map((image, index) => (
            <div
              key={image.id}
              className="flex flex-col overflow-hidden rounded-lg border border-[#d7e2da] bg-[#f7f9f6]"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={image.url}
                alt={image.alt}
                className="aspect-[16/10] w-full object-cover"
              />
              <div className="flex flex-1 flex-col justify-between gap-3 p-3">
                <div>
                  {index === 0 && (
                    <span className="inline-block rounded-full bg-[#e6f2ea] px-2 py-0.5 text-xs font-semibold text-[#14532d]">
                      First image
                    </span>
                  )}
                  <p className="mt-1 text-xs text-[#42554a]">{image.alt}</p>
                </div>

                <div className="flex flex-wrap gap-2">
                  {index > 0 && (
                    <form action={setFirstAttractionImageAction}>
                      <input type="hidden" name="imageId" value={image.id} />
                      <input
                        type="hidden"
                        name="attractionId"
                        value={attractionId}
                      />
                      <button
                        type="submit"
                        className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-[#d7e2da] bg-white px-3 text-xs font-semibold text-[#14221a] hover:bg-[#e6f2ea]"
                      >
                        Set as first image
                      </button>
                    </form>
                  )}

                  <ConfirmDeleteButton
                    itemName={`image "${image.alt}"`}
                    onConfirmAction={deleteAttractionImageAction}
                    hiddenFields={{
                      imageId: image.id,
                      attractionId,
                    }}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
