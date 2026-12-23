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
      className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-[#5a1f24] bg-[#1a0d0f] px-4 py-2.5 text-[12px] text-[#f2a2a4]"
    >
      <div className="flex items-center gap-2">
        <AlertTriangle className="h-4 w-4 shrink-0" />
        <span>{message}</span>
      </div>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onReload}
          className="inline-flex h-7 items-center gap-1 rounded bg-[#c91522] px-2.5 text-[11px] font-medium text-white hover:bg-[#ed1c2b] cursor-pointer"
        >
          <RefreshCw className="h-3 w-3" /> Reload Latest
        </button>
        {onDismiss && (
          <button
            type="button"
            onClick={onDismiss}
            className="text-[11px] text-[#b5b5b5] hover:text-white cursor-pointer"
          >
            Dismiss
          </button>
        )}
      </div>
    </div>
  );
}
