"use client";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="mx-auto max-w-2xl px-4 py-16 text-center">
      <div className="rounded-xl border border-[#d7e2da] bg-white p-8 shadow-sm">
        <h1 className="text-2xl font-bold text-[#14221a]">
          Something went wrong
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-[#42554a] sm:text-base">
          We could not load this page right now. Please try again in a moment.
        </p>
        <div className="mt-6">
          <button
            type="button"
            onClick={() => reset()}
            className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-[#14532d] px-5 text-sm font-semibold text-white hover:bg-[#0f3f22]"
          >
            Try again
          </button>
        </div>
      </div>
    </div>
  );
}
