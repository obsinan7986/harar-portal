"use client";

import { useState } from "react";

export function ConfirmDeleteButton({
  itemName,
  label = "Delete",
  onConfirmAction,
  hiddenFields,
}: {
  itemName: string;
  label?: string;
  onConfirmAction: (formData: FormData) => Promise<void> | void;
  hiddenFields: Record<string, string | number>;
}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-red-300 bg-red-50 px-3 text-sm font-semibold text-red-800 hover:bg-red-100"
      >
        {label}
      </button>

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-delete-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
        >
          <div className="w-full max-w-md rounded-xl border border-[#d7e2da] bg-white p-6 shadow-lg">
            <h2
              id="confirm-delete-title"
              className="text-lg font-bold text-[#14221a]"
            >
              Confirm deletion
            </h2>
            <p className="mt-2 text-sm text-[#42554a]">
              Are you sure you want to delete{" "}
              <strong className="text-[#14221a]">{itemName}</strong>? This
              action cannot be undone.
            </p>

            <div className="mt-5 flex flex-wrap justify-end gap-2">
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-[#d7e2da] px-4 text-sm font-medium text-[#14221a] hover:bg-[#e6f2ea]"
              >
                Cancel
              </button>

              <form
                action={async (formData) => {
                  setOpen(false);
                  await onConfirmAction(formData);
                }}
              >
                {Object.entries(hiddenFields).map(([key, value]) => (
                  <input
                    key={key}
                    type="hidden"
                    name={key}
                    value={String(value)}
                  />
                ))}
                <button
                  type="submit"
                  className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-red-700 px-4 text-sm font-semibold text-white hover:bg-red-800"
                >
                  Yes, delete
                </button>
              </form>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
