import Link from "next/link";

export default function AttractionNotFound() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-16 text-center">
      <div className="rounded-xl border border-[#d7e2da] bg-white p-8 shadow-sm">
        <h1 className="text-2xl font-bold text-[#14221a]">
          Attraction not found
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-[#42554a] sm:text-base">
          We could not find this attraction. It may have been moved, removed, or
          not yet published.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link
            href="/attractions"
            className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-[#14532d] px-5 text-sm font-semibold text-white hover:bg-[#0f3f22]"
          >
            Browse all attractions
          </Link>
          <Link
            href="/"
            className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-[#d7e2da] px-5 text-sm font-semibold text-[#14221a] hover:bg-[#e6f2ea]"
          >
            Back to home
          </Link>
        </div>
      </div>
    </div>
  );
}
