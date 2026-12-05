export default function MapLoading() {
  return (
    <div
      className="mx-auto max-w-6xl space-y-4 px-4 py-6"
      aria-busy="true"
      aria-label="Loading map"
    >
      <div className="space-y-2">
        <div className="h-8 w-48 animate-pulse rounded bg-[#d7e2da]" />
        <div className="h-4 w-80 animate-pulse rounded bg-[#d7e2da]" />
      </div>

      <div className="h-16 animate-pulse rounded-xl border border-[#d7e2da] bg-white" />

      <div className="h-[calc(100dvh-16rem)] min-h-[380px] animate-pulse rounded-xl border border-[#d7e2da] bg-[#e6f2ea] md:min-h-[540px]" />
    </div>
  );
}
