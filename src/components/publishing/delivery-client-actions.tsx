"use client";

import { useState } from "react";
import { CheckCircle2, MessageSquare } from "lucide-react";

export function DeliveryClientActions({ token, initialStatus }: { token: string; initialStatus: string }) {
  const [status, setStatus] = useState(initialStatus);
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");

  async function submitDecision(decision: "approved" | "changes_requested") {
    setSaving(true);
    setMsg("");
    try {
      const res = await fetch(`/api/delivery/${encodeURIComponent(token)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ decision, note })
      });
      if (!res.ok) throw new Error("Could not record your response.");
      setStatus(decision);
      setMsg(decision === "approved" ? "Approval recorded. Thank you." : "Revision notes submitted.");
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Request failed.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mt-8 rounded-lg border border-[#e4e4e7] bg-[#fafafa] p-5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-semibold text-[#111113]">Client Review &amp; Approval</span>
        <span className="rounded border border-[#d4d4d8] bg-white px-2 py-0.5 font-mono text-[10px] uppercase text-[#52525b]">
          {status.replaceAll("_", " ")}
        </span>
      </div>
      <textarea
        value={note}
        onChange={(e) => setNote(e.target.value)}
        placeholder="Optional approval note or requested changes…"
        className="mt-3 min-h-20 w-full rounded border border-[#d4d4d8] bg-white p-3 text-xs text-[#111113] outline-none"
      />
      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          disabled={saving}
          onClick={() => void submitDecision("approved")}
          className="inline-flex h-9 items-center gap-1.5 rounded bg-[#111113] px-4 text-xs font-medium text-white hover:bg-[#27272a] disabled:opacity-50 cursor-pointer"
        >
          <CheckCircle2 className="h-3.5 w-3.5" /> Approve Deliverables
        </button>
        <button
          type="button"
          disabled={saving}
          onClick={() => void submitDecision("changes_requested")}
          className="inline-flex h-9 items-center gap-1.5 rounded border border-[#d4d4d8] bg-white px-4 text-xs font-medium text-[#27272a] hover:bg-[#f4f4f5] disabled:opacity-50 cursor-pointer"
        >
          <MessageSquare className="h-3.5 w-3.5" /> Request Changes
        </button>
      </div>
      {msg && <p className="mt-2 text-xs text-[#52525b]">{msg}</p>}
    </div>
  );
}
