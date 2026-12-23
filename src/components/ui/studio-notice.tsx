"use client";

import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";
import { sanitizeClientMessage } from "@/lib/safe-errors";

export type NoticeTone = "info" | "success" | "warning" | "error";

const TONE_CLASS: Record<NoticeTone, string> = {
  info: "border-[#2a2a2a] bg-[#121213] text-[#d4d4d4]",
  success: "border-[#1f3d2e] bg-[#0c1a13] text-[#9bd7b5]",
  warning: "border-[#4d3f1f] bg-[#1a150b] text-[#e0c27d]",
  error: "border-[#5a1f24] bg-[#1a0d0f] text-[#f2a2a4]",
};

export function StudioNotice({
  tone = "info",
  message,
  onDismiss,
}: {
  tone?: NoticeTone;
  message: string;
  onDismiss?: () => void;
}) {
  const safe = sanitizeClientMessage(message);
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={`flex items-center justify-between gap-3 rounded-md border px-4 py-2.5 text-[12px] ${TONE_CLASS[tone]}`}
    >
      <div className="flex items-center gap-2">
        {tone === "success" ? <CheckCircle2 className="h-4 w-4 shrink-0" /> : tone === "error" ? <AlertCircle className="h-4 w-4 shrink-0" /> : <Info className="h-4 w-4 shrink-0" />}
        <span>{safe}</span>
      </div>
      {onDismiss && (
        <button type="button" onClick={onDismiss} aria-label="Dismiss message" className="opacity-70 hover:opacity-100 cursor-pointer">
          <X className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  );
}
