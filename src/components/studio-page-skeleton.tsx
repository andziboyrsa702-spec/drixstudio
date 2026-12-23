export function StudioPageSkeleton({
  label = "Loading workspace",
  detail,
}: {
  cards?: number;
  label?: string;
  detail?: string;
}) {
  return (
    <div
      className="relative flex min-h-screen items-center justify-center bg-[#000000] text-[#f4f4f4] lg:pl-[248px]"
      role="status"
      aria-live="polite"
      aria-label={label}
    >
      {/* Razor-thin top progress rail */}
      <div className="pointer-events-none fixed inset-x-0 top-0 z-50 h-[2px] overflow-hidden bg-[#1a1a1c]">
        <div className="drix-progress-rail h-full w-1/3 bg-[#ed1c2b]" />
      </div>

      {/* Minimal obsidian status indicator — zero pulsing shadow boxes */}
      <div className="flex flex-col items-center gap-3 px-6 text-center">
        <div className="relative flex h-9 w-9 items-center justify-center rounded-md border border-[#242426] bg-[#0e0e0f]">
          <span className="h-2.5 w-2.5 rounded-full bg-[#ed1c2b]" />
        </div>
        <div className="space-y-1">
          <p className="text-[13.5px] font-medium tracking-[-0.01em] text-[#f4f4f4]">{label}</p>
          {detail && <p className="text-[11.5px] text-[#7e7e7e]">{detail}</p>}
        </div>
      </div>
    </div>
  );
}
