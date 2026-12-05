export default function NearbyLoading() {
  return (
    <div
      className="mx-auto max-w-4xl space-y-6 px-4 py-8"
      aria-busy="true"
      aria-label="Loading nearby places"
    >
      <div className="space-y-2">
        <div className="h-8 w-64 animate-pulse rounded bg-[#d7e2da]" />
        <div className="h-4 w-80 animate-pulse rounded bg-[#d7e2da]" />
      </div>
      <div className="h-44 animate-pulse rounded-xl border border-[#d7e2da] bg-white" />
      <div className="h-32 animate-pulse rounded-xl border border-[#d7e2da] bg-white" />
    </div>
  );
}
