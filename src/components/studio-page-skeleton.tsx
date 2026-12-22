export function StudioPageSkeleton({ cards = 6 }: { cards?: number }) {
  return (
    <div className="min-h-screen bg-[#000000] p-4 text-[#f4f4f4] sm:p-5 lg:pl-[248px]">
      <div className="mx-auto max-w-[1480px] animate-pulse space-y-3">
        <div className="flex items-center justify-between gap-3 rounded-lg border border-[#1d1d1d] bg-[#0e0e0e] px-4 py-3">
          <div className="space-y-1.5">
            <div className="h-4 w-44 rounded bg-[#1a1a1a]" />
            <div className="h-3 w-64 rounded bg-[#141414]" />
          </div>
          <div className="flex items-center gap-2">
            <div className="h-8 w-24 rounded bg-[#1a1a1a]" />
            <div className="h-8 w-28 rounded bg-[#2a1214]" />
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: cards }, (_, idx) => (
            <div key={idx} className="h-44 rounded-lg border border-[#1d1d1d] bg-[#0e0e0e]" />
          ))}
        </div>
      </div>
    </div>
  );
}
