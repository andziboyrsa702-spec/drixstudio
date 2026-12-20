export default function PodcastStudioLoading() {
  return (
    <div className="min-h-screen bg-[#090a0d] p-4 sm:p-5 text-[#eef1f6] lg:pl-[248px]">
      <div className="mx-auto max-w-[1480px] space-y-3 animate-pulse">
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-[#242a35] bg-[#141820] px-3 py-2.5">
          <div className="flex items-center gap-2">
            <div className="h-8 w-44 rounded bg-[#1f2633]" />
            <div className="h-8 w-48 rounded bg-[#1f2633]" />
          </div>
          <div className="flex items-center gap-2">
            <div className="h-8 w-28 rounded bg-[#1f2633]" />
            <div className="h-8 w-36 rounded bg-[#2a1d20]" />
          </div>
        </div>
        <div className="grid gap-3 xl:grid-cols-[minmax(0,1fr)_360px]">
          <div className="space-y-3">
            <div className="aspect-video w-full rounded-md border border-[#242a35] bg-[#11151c]" />
            <div className="h-14 w-full rounded-md border border-[#242a35] bg-[#141820]" />
            <div className="grid gap-2.5 md:grid-cols-2 xl:grid-cols-4">
              {Array.from({ length: 4 }, (_, i) => (
                <div key={i} className="h-44 rounded-md border border-[#242a35] bg-[#141820]" />
              ))}
            </div>
          </div>
          <div className="h-[620px] rounded-md border border-[#242a35] bg-[#141820]" />
        </div>
      </div>
    </div>
  );
}
