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
    <div className="mt-8 rounded-2xl border border-white/[0.16] bg-white/[0.06] p-5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-semibold text-[var(--ink-secondary)]">Client Review &amp; Approval</span>
        <span className="rounded-full border border-white/[0.16] bg-white/[0.08] px-2 py-0.5 font-mono text-[10px] uppercase text-[var(--ink-secondary)]">
          {status.replaceAll("_", " ")}
        </span>
      </div>
      <textarea
        value={note}
        onChange={(e) => setNote(e.target.value)}
        placeholder="Optional approval note or requested changes…"
        className="mt-3 min-h-20 w-full rounded border border-white/[0.16] bg-[var(--well)] p-3 text-xs text-[var(--ink-primary)] outline-none"
      />
      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          disabled={saving}
          onClick={() => void submitDecision("approved")}
          className="inline-flex h-9 items-center gap-1.5 rounded bg-[#d11a2a] px-4 text-xs font-medium text-white hover:brightness-110 disabled:opacity-50 cursor-pointer"
        >
          <CheckCircle2 className="h-3.5 w-3.5" /> Approve Deliverables
        </button>
        <button
          type="button"
          disabled={saving}
          onClick={() => void submitDecision("changes_requested")}
          className="inline-flex h-9 items-center gap-1.5 rounded border border-white/[0.16] bg-white/[0.08] px-4 text-xs font-medium text-[var(--ink-primary)] hover:bg-white/[0.14] disabled:opacity-50 cursor-pointer"
        >
          <MessageSquare className="h-3.5 w-3.5" /> Request Changes
        </button>
      </div>
      {msg && <p className="mt-2 text-xs text-[var(--ink-secondary)]">{msg}</p>}
    </div>
  );
}
