"use client";

import { useState } from "react";

export function BillingPortalButton({ enabled }: { enabled: boolean }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function openPortal() {
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/billing/portal", { method: "POST" });
      const payload = await response.json().catch(() => ({})) as { url?: string; error?: string };
      if (!response.ok || !payload.url) throw new Error(payload.error || "Billing portal unavailable.");
      window.location.href = payload.url;
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not open billing portal.");
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col items-start gap-1">
      <button
        type="button"
        disabled={!enabled || busy}
        onClick={() => void openPortal()}
        className="inline-flex h-8 items-center rounded-md border border-[#333] bg-[#181818] px-3.5 text-[11.5px] font-medium text-[#f4f4f4] hover:border-[#525252] disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
      >
        {busy ? "Opening portal…" : "Manage subscription"}
      </button>
      {error && <p role="alert" className="text-[10.5px] text-[#f2a2a4]">{error}</p>}
    </div>
  );
}
