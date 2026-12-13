"use client";

import { useState } from "react";
import type { PlanTier } from "@/lib/entitlements";

export function UpgradeButton({
  tier,
  planName,
  isCurrent,
  stripeConfigured,
  hasActiveSubscription
}: {
  tier: PlanTier;
  planName: string;
  isCurrent: boolean;
  stripeConfigured: boolean;
  hasActiveSubscription: boolean;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function startCheckout() {
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/billing/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tier })
      });
      const json = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !json.url) throw new Error(json.error || "Checkout unavailable.");
      window.location.href = json.url;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not open checkout.");
      setBusy(false);
    }
  }

  return (
    <div className="mt-5 space-y-1.5">
      <button
        type="button"
        disabled={isCurrent || hasActiveSubscription || !stripeConfigured || busy}
        onClick={() => void startCheckout()}
        className={`h-8 w-full rounded-md text-[12px] font-medium transition-colors ${
          isCurrent
            ? "border border-[#333333] bg-[#2c3444] text-[#8a8a8a]"
            : stripeConfigured
              ? "bg-[#2563eb] text-white hover:bg-[#3b82f6] cursor-pointer"
              : "border border-[#394356] bg-[#252b38] text-[#7a7a7a] disabled:opacity-55"
        }`}
      >
        {isCurrent
          ? "Current plan"
          : hasActiveSubscription
            ? "Manage current plan above"
            : busy
              ? "Redirecting…"
              : stripeConfigured
                ? `Upgrade to ${planName}`
                : "Billing setup incomplete"}
      </button>
      {error && <p className="text-[11px] text-[#f0a5a5]">{error}</p>}
    </div>
  );
}
