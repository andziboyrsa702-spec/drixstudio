"use client";

import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";
import { sanitizeClientMessage } from "@/lib/safe-errors";

export type NoticeTone = "info" | "success" | "warning" | "error";

const TONE_CLASS: Record<NoticeTone, string> = {
  info: "border-white/[0.08] bg-[rgba(8,8,12,0.68)] text-[#f5f5f7]",
  success: "border-[#30d158]/35 bg-[rgba(8,8,12,0.68)] text-[#30d158]",
  warning: "border-[#ffd60a]/40 bg-[rgba(8,8,12,0.68)] text-[#ffd60a]",
  error: "border-[#ff3746]/45 bg-[rgba(8,8,12,0.68)] text-[#ff453a]",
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
