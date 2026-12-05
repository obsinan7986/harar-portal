export default function AttractionsLoading() {
  return (
    <div
      className="mx-auto max-w-6xl space-y-6 px-4 py-8"
      aria-busy="true"
      aria-label="Loading attractions"
    >
      <div className="space-y-2">
        <div className="h-8 w-64 animate-pulse rounded bg-[#d7e2da]" />
        <div className="h-4 w-72 animate-pulse rounded bg-[#d7e2da]" />
      </div>

      <div className="h-24 animate-pulse rounded-xl border border-[#d7e2da] bg-white" />

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {[1, 2, 3, 4, 5, 6].map((item) => (
          <div
            key={item}
            className="h-80 animate-pulse rounded-xl border border-[#d7e2da] bg-white"
          />
        ))}
      </div>
    </div>
  );
}
