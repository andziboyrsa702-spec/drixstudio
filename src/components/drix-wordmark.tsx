/**
 * Lightweight standalone wordmark (zero client JS, zero icons, zero hooks)
 * so /login, /auth/*, and public landing pages don't pull StudioShell into their bundles.
 */
export function DrixWordmark({ compact = false }: { compact?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <img
        src="/brand/drix-studio-icon.png"
        alt=""
        width={30}
        height={30}
        draggable={false}
        className="h-[30px] w-[30px] shrink-0 object-contain"
      />
      {!compact && (
        <span className="text-[13px] font-semibold tracking-[0.14em] text-[#f5f5f7]">
          DRIX <span className="font-normal text-[#a1a1aa]">STUDIO</span>
        </span>
      )}
    </span>
  );
}
