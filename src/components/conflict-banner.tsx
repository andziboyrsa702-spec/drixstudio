"use client";

import { AlertTriangle, RefreshCw } from "lucide-react";

export function ConflictBanner({
  message,
  onReload,
  onDismiss,
}: {
  message: string;
  onReload: () => void;
  onDismiss?: () => void;
}) {
  return (
    <div
      role="alert"
      className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-[#ff3746]/45 bg-[rgba(8,8,12,0.68)] px-4 py-2.5 text-[12px] text-[#ff453a]"
    >
      <div className="flex items-center gap-2">
        <AlertTriangle className="h-4 w-4 shrink-0" />
        <span>{message}</span>
      </div>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onReload}
          className="inline-flex h-7 items-center gap-1 rounded bg-[#d11a2a] px-2.5 text-[11px] font-medium text-white hover:bg-[#d11a2a] cursor-pointer"
        >
          <RefreshCw className="h-3 w-3" /> Reload Latest
        </button>
        {onDismiss && (
          <button
            type="button"
            onClick={onDismiss}
            className="text-[11px] text-[#a1a1aa] hover:text-white cursor-pointer"
          >
            Dismiss
          </button>
        )}
      </div>
    </div>
  );
}
