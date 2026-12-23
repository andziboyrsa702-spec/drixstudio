"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Bell, Check, X } from "lucide-react";
import { TrialWelcomeModal } from "@/components/trial-welcome-modal";
import type { PlanTier } from "@/lib/entitlements";

type OfferItem = {
  id: string;
  campaign_type: string;
  headline: string;
  body: string;
  cta_label: string;
  cta_href: string | null;
  trial_plan_tier: string | null;
  trial_duration_days: number;
  renewal_disclosure: string;
};

type ActiveTrial = {
  id: string;
  plan_tier: string;
  expires_at: string;
};

export function TrialOfferBanner({ variant = "workspace" }: { variant?: "workspace" | "billing" }) {
  const router = useRouter();
  const [offers, setOffers] = useState<OfferItem[]>([]);
  const [activeTrial, setActiveTrial] = useState<ActiveTrial | null>(null);
  const [welcomeTrial, setWelcomeTrial] = useState<{ tier: Exclude<PlanTier, "starter">; expiresAt: string } | null>(null);
  const [dismissedIds, setDismissedIds] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    let active = true;
    void fetch("/api/trials/active", { cache: "no-store" })
      .then(r => (r.ok ? r.json() : null))
      .then(data => {
        if (!active || !data) return;
        if (Array.isArray(data.offers)) setOffers(data.offers);
        if (data.activeTrial) setActiveTrial(data.activeTrial);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  async function activate(campaignId: string) {
    setBusy(true);
    setMessage("");
    try {
      const res = await fetch("/api/trials/activate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ campaignId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not activate trial.");
      setActiveTrial(data.trial);
      setOffers(prev => prev.filter(o => o.id !== campaignId));
      const tier = data.trial?.plan_tier;
      if (tier === "creator" || tier === "professional" || tier === "studio") {
        setWelcomeTrial({ tier, expiresAt: data.trial.expires_at });
      }
      setMessage(`Trial activated. Expires ${new Date(data.trial.expires_at).toLocaleDateString()}.`);
      // Immediately refresh server components so Billing flips to the active trial tier
      router.refresh();
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Could not activate offer.");
    } finally {
      setBusy(false);
    }
  }

  const visibleOffers = offers.filter(o => !dismissedIds.includes(o.id));
  const topOffer = visibleOffers[0];
  const trialKey = activeTrial ? `trial:${activeTrial.id}` : "";
  const showActiveTrial = Boolean(activeTrial && !dismissedIds.includes(trialKey));

  if (!showActiveTrial && !topOffer && !welcomeTrial) return null;

  const isBilling = variant === "billing";

  return (
    <div className={isBilling ? "space-y-2.5" : "mb-3 space-y-2"}>
      {welcomeTrial && (
        <TrialWelcomeModal
          tier={welcomeTrial.tier}
          expiresAt={welcomeTrial.expiresAt}
          onClose={() => setWelcomeTrial(null)}
        />
      )}
      {showActiveTrial && activeTrial && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-[#1f4d36] bg-[#0c1a13] px-4 py-2.5 text-[12px] text-[#9bd7b5]">
          <div className="flex items-center gap-2">
            <Check className="h-3.5 w-3.5 shrink-0" />
            <span>
              Active <strong className="uppercase">{activeTrial.plan_tier}</strong> trial · Expires{" "}
              {new Date(activeTrial.expires_at).toLocaleDateString()} (no auto-charge).
            </span>
          </div>
          {!isBilling && (
            <button
              type="button"
              onClick={() => setDismissedIds(prev => [...prev, trialKey])}
              aria-label="Dismiss trial notice"
              className="text-[#7e9e8b] hover:text-white cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      )}

      {topOffer && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-[#3a2628] bg-[#130d0e] px-4 py-3 text-[12px]">
          <div className="flex min-w-0 items-start gap-2.5">
            <Bell className="mt-0.5 h-4 w-4 shrink-0 text-[#ed1c2b]" />
            <div className="min-w-0">
              <div className="font-semibold text-white">{topOffer.headline}</div>
              <div className="text-[11.5px] text-[#c4c4c4]">
                {topOffer.body ||
                  (topOffer.trial_plan_tier
                    ? `${topOffer.trial_duration_days}-day ${topOffer.trial_plan_tier} trial available.`
                    : "")}
              </div>
              {topOffer.trial_plan_tier && (
                <div className="mt-0.5 text-[10.5px] text-[#8a8a8a]">{topOffer.renewal_disclosure}</div>
              )}
              {message && <div className="mt-1 text-[11px] text-[#f2a2a4]">{message}</div>}
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            {topOffer.trial_plan_tier ? (
              <button
                type="button"
                disabled={busy}
                onClick={() => void activate(topOffer.id)}
                className="h-8 rounded-md bg-[#c91522] px-3.5 text-[11.5px] font-medium text-white hover:bg-[#ed1c2b] disabled:opacity-40 cursor-pointer"
              >
                {busy ? "Activating…" : topOffer.cta_label || "Activate Trial"}
              </button>
            ) : (
              <Link
                href={topOffer.cta_href && topOffer.cta_href.startsWith("/") ? topOffer.cta_href : "/billing"}
                className="inline-flex h-8 items-center rounded-md border border-[#3a3a3a] bg-[#1b1b1d] px-3 text-[11.5px] font-medium text-white hover:border-[#555]"
              >
                {topOffer.cta_label || "View Details"}
              </Link>
            )}
            <button
              type="button"
              onClick={() => setDismissedIds(prev => [...prev, topOffer.id])}
              aria-label="Dismiss announcement"
              className="text-[#8a8a8a] hover:text-white cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
