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
    <div className="flex min-h-screen items-center justify-center bg-[#000000] p-6 text-[#f4f4f4]">
      <div className="w-full max-w-md rounded-lg border border-[#1d1d1d] bg-[#0e0e0e] p-6 text-center">
        <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full border border-[#4a1c20] bg-[#1a0b0c]">
          <AlertTriangle className="h-5 w-5 text-[#ed1c2b]" />
        </div>
        <h1 className="mt-4 text-base font-semibold text-white">Something went wrong</h1>
        <p className="mt-1.5 text-xs leading-relaxed text-[#8a8a8a]">
          {error.message || "An unexpected studio error occurred. Your saved cloud projects remain safe."}
        </p>
        {error.digest && (
          <p className="mt-2 font-mono text-[10px] text-[#525252]">Ref: {error.digest}</p>
        )}
        <div className="mt-5 flex items-center justify-center gap-2">
          <button
            type="button"
            onClick={reset}
            className="inline-flex h-8 items-center gap-1.5 rounded bg-[#c91522] px-3.5 text-xs font-medium text-white hover:bg-[#ed1c2b] cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Try again
          </button>
          <Link
            href="/"
            className="inline-flex h-8 items-center rounded border border-[#2d2d2d] bg-[#161616] px-3.5 text-xs text-[#d4d4d4] hover:border-[#525252] hover:text-white"
          >
            Back to Overview
          </Link>
        </div>
      </div>
    </div>
  );
}
