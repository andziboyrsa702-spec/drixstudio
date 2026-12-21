export default function GraphicsTemplatesLoading() {
  return (
    <div className="min-h-screen bg-[#000000] p-4 text-[#f4f4f4] lg:pl-[248px]">
      <div className="mx-auto max-w-[1600px] animate-pulse space-y-3">
        <div className="h-12 rounded-lg border border-[#1d1d1d] bg-[#0e0e0e]" />
        <div className="grid gap-3 xl:grid-cols-[280px_minmax(0,1fr)_300px]">
          <div className="h-[680px] rounded-lg border border-[#1d1d1d] bg-[#0e0e0e]" />
          <div className="h-[680px] rounded-lg border border-[#1d1d1d] bg-[#0a0a0a]" />
          <div className="h-[680px] rounded-lg border border-[#1d1d1d] bg-[#0e0e0e]" />
        </div>
      </div>
    </div>
  );
}
