"use client";

import { useState } from "react";
import type { PlanTier } from "@/lib/entitlements";

export function UpgradeButton({
  tier,
  planName,
  isCurrent,
  stripeConfigured,
  hasActiveSubscription,
  checkoutDisabledReason,
}: {
  tier: PlanTier;
  planName: string;
  isCurrent: boolean;
  stripeConfigured: boolean;
  hasActiveSubscription: boolean;
  checkoutDisabledReason?: string;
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
        body: JSON.stringify({ tier }),
      });
      const json = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !json.url) throw new Error(json.error || "Checkout unavailable.");
      window.location.href = json.url;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not open checkout.");
      setBusy(false);
    }
  }

  const disabled = isCurrent || hasActiveSubscription || !stripeConfigured || Boolean(checkoutDisabledReason) || busy;

  return (
    <div className="mt-5 space-y-1.5">
      <button
        type="button"
        disabled={disabled}
        onClick={() => void startCheckout()}
        className={`h-8 w-full rounded-md text-[12px] font-medium transition-colors ${
          isCurrent
            ? "border border-[#2e2e2e] bg-[#161616] text-[#8a8a8a]"
            : !disabled
              ? "bg-[#c91522] text-white hover:bg-[#ed1c2b] cursor-pointer"
              : "border border-[#2a2a2a] bg-[#141414] text-[#6e6e6e] disabled:opacity-65"
        }`}
      >
        {isCurrent
          ? "Current plan"
          : checkoutDisabledReason
            ? checkoutDisabledReason
            : hasActiveSubscription
              ? "Manage current plan"
              : busy
                ? "Redirecting…"
                : stripeConfigured
                  ? `Upgrade to ${planName}`
                  : "Billing setup incomplete"}
      </button>
      {error && <p className="text-[11px] text-[#f2a2a4]">{error}</p>}
    </div>
  );
}
