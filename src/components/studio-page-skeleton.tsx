export function StudioPageSkeleton({
  label = "Opening DRIX STUDIO",
  detail = "Preparing workspace",
  hasSidebar = true,
}: {
  cards?: number;
  label?: string;
  detail?: string;
  hasSidebar?: boolean;
}) {
  return (
    <div
      className={`relative flex min-h-screen items-center justify-center bg-[#060607] text-[#f4f4f4] ${
        hasSidebar ? "lg:pl-[228px]" : ""
      }`}
      role="status"
      aria-live="polite"
      aria-label={label}
    >
      {/* Razor-thin 2px top progress rail */}
      <div className="pointer-events-none fixed inset-x-0 top-0 z-50 h-[2px] overflow-hidden bg-[#18181a]">
        <div className="drix-progress-rail h-full w-1/3 bg-[#ed1c2b]" />
      </div>

      {/* Subtle centered studio loader — clean mark, hairline ring & wordmark */}
      <div className="flex flex-col items-center gap-4 px-6 text-center">
        <div className="relative flex h-16 w-16 items-center justify-center">
          <div
            className="absolute inset-0 animate-spin rounded-full border border-[#222226] border-t-[#ed1c2b]"
            style={{ animationDuration: "0.95s" }}
            aria-hidden="true"
          />
          <div className="flex h-12 w-12 items-center justify-center rounded-full border border-[#1c1c1f] bg-[#0d0d0f]">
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
          <div className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#7e7e85]">
            DRIX <span className="font-normal text-[#56565c]">STUDIO</span>
          </div>
          <p className="text-[14.5px] font-medium tracking-[-0.015em] text-[#f4f4f4]">
            {label}
          </p>
          {detail && (
            <p className="text-[12px] text-[#7d7d84]">{detail}</p>
          )}
        </div>
      </div>
    </div>
  );
}
