"use client";

import Link from "next/link";
import { useEffect } from "react";
import { AlertTriangle, RefreshCw } from "lucide-react";

export default function AppError({
  error,
  reset
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[DRIX Studio Error Boundary]", error);
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#000000] p-6 text-[#f5f5f7]">
      <div className="w-full max-w-md rounded-lg border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-6 text-center">
        <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full border border-[#ff3746]/45 bg-[rgba(8,8,12,0.68)]">
          <AlertTriangle className="h-5 w-5 text-[#ff453a]" />
        </div>
        <h1 className="mt-4 text-base font-semibold text-white">Something went wrong</h1>
        <p className="mt-1.5 text-xs leading-relaxed text-[#a1a1aa]">
          {error.message || "An unexpected studio error occurred. Your saved cloud projects remain safe."}
        </p>
        {error.digest && (
          <p className="mt-2 font-mono text-[10px] text-[#71717a]">Ref: {error.digest}</p>
        )}
        <div className="mt-5 flex items-center justify-center gap-2">
          <button
            type="button"
            onClick={reset}
            className="inline-flex h-8 items-center gap-1.5 rounded bg-[#d11a2a] px-3.5 text-xs font-medium text-white hover:bg-[#d11a2a] cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Try again
          </button>
          <Link
            href="/"
            className="inline-flex h-8 items-center rounded border border-white/[0.08] bg-[rgba(18,18,24,0.58)] px-3.5 text-xs text-[#f5f5f7] hover:border-white/[0.16] hover:text-white"
          >
            Back to Overview
          </Link>
        </div>
      </div>
    </div>
  );
}
