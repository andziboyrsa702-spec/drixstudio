export default function BrandStudioLoading() {
  return (
    <div className="min-h-screen bg-[#000000] p-4 text-[#f4f4f4] sm:p-5 lg:pl-[248px]">
      <div className="mx-auto max-w-[1600px] animate-pulse space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#1d1d1d] bg-[#0e0e0e] px-4 py-3">
          <div className="space-y-2">
            <div className="h-4 w-44 rounded bg-[#1a1a1a]" />
            <div className="h-3 w-72 rounded bg-[#141414]" />
          </div>
          <div className="flex items-center gap-2">
            <div className="h-8 w-16 rounded bg-[#1a1a1a]" />
            <div className="h-8 w-28 rounded bg-[#1a1a1a]" />
            <div className="h-8 w-28 rounded bg-[#2a1214]" />
          </div>
        </div>
        <div className="grid gap-3 xl:grid-cols-[248px_minmax(0,1fr)]">
          <div className="h-[620px] rounded-lg border border-[#1d1d1d] bg-[#0e0e0e]" />
          <div className="space-y-3">
            <div className="h-16 rounded-lg border border-[#1d1d1d] bg-[#0e0e0e]" />
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {Array.from({ length: 4 }, (_, idx) => (
                <div key={idx} className="h-24 rounded-lg border border-[#1d1d1d] bg-[#0e0e0e]" />
              ))}
            </div>
            <div className="grid gap-3 lg:grid-cols-[1.2fr_1fr]">
              <div className="h-80 rounded-lg border border-[#1d1d1d] bg-[#0e0e0e]" />
              <div className="h-80 rounded-lg border border-[#1d1d1d] bg-[#0e0e0e]" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
