export function StudioPageSkeleton({
  label = "Opening DRIX STUDIO",
  detail = "Preparing workspace",
}: {
  cards?: number;
  label?: string;
  detail?: string;
  hasSidebar?: boolean;
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[rgba(8,8,12,0.68)] text-[#f5f5f7]"
      role="status"
      aria-live="polite"
      aria-label={label}
    >
      {/* Razor-thin 2px top progress rail */}
      <div className="pointer-events-none fixed inset-x-0 top-0 z-50 h-[2px] overflow-hidden bg-[rgba(18,18,24,0.58)]">
        <div className="drix-progress-rail h-full w-1/3 bg-[#d11a2a]" />
      </div>

      {/* Dead-center studio loader — clean mark, hairline ring & wordmark */}
      <div className="flex flex-col items-center gap-4 px-6 text-center">
        <div className="relative flex h-16 w-16 items-center justify-center">
          <div
            className="absolute inset-0 animate-spin rounded-full border border-white/[0.08] border-t-[#ed1c2b]"
            style={{ animationDuration: "0.95s" }}
            aria-hidden="true"
          />
          <div className="flex h-12 w-12 items-center justify-center rounded-full border border-white/[0.08] bg-[rgba(8,8,12,0.68)]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/brand/drix-studio-icon.png"
              alt=""
              width={28}
              height={28}
              draggable={false}
              className="h-7 w-7 object-contain"
            />
          </div>
        </div>

        <div className="space-y-1">
          <div className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#71717a]">
            DRIX <span className="font-normal text-[#71717a]">STUDIO</span>
          </div>
          <p className="text-[14.5px] font-medium tracking-[-0.015em] text-[#f5f5f7]">
            {label}
          </p>
          {detail && (
            <p className="text-[12px] text-[#71717a]">{detail}</p>
          )}
        </div>
      </div>
    </div>
  );
}
