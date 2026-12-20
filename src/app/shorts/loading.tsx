export default function ShortsFactoryLoading() {
  return (
    <div className="min-h-screen bg-[#090a0d] p-4 sm:p-5 text-[#eef1f6] lg:pl-[248px]">
      <div className="mx-auto max-w-[1440px] space-y-3 animate-pulse">
        <div className="h-12 w-full rounded-lg border border-[#242a35] bg-[#141820]" />
        <div className="grid grid-cols-1 gap-3 xl:grid-cols-[360px_1fr_340px]">
          <div className="h-[620px] rounded-lg border border-[#242a35] bg-[#141820]" />
          <div className="h-[620px] rounded-lg border border-[#242a35] bg-[#11151c]" />
          <div className="h-[620px] rounded-lg border border-[#242a35] bg-[#141820]" />
        </div>
      </div>
    </div>
  );
}
