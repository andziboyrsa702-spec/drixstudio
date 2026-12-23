"use client";

import { useEffect, useState } from "react";
import { Check, X } from "lucide-react";

type OfferItem = {
  id: string;
  headline: string;
  body: string;
  cta_label: string;
  trial_plan_tier: string | null;
  trial_duration_days: number;
  renewal_disclosure: string;
};

type ActiveTrial = {
  id: string;
  plan_tier: string;
  expires_at: string;
};

export function TrialOfferBanner() {
  const [offers, setOffers] = useState<OfferItem[]>([]);
  const [activeTrial, setActiveTrial] = useState<ActiveTrial | null>(null);
  const [dismissed, setDismissed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    void fetch("/api/trials/active", { cache: "no-store" })
      .then(r => r.json())
      .then(data => {
        if (Array.isArray(data.offers)) setOffers(data.offers);
        if (data.activeTrial) setActiveTrial(data.activeTrial);
      })
      .catch(() => {});
  }, []);

  async function activate(campaignId: string) {
    setBusy(true); setMessage("");
    try {
      const res = await fetch("/api/trials/activate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ campaignId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not activate trial.");
      setActiveTrial(data.trial);
      setOffers([]);
      setMessage(`Trial activated. Expires ${new Date(data.trial.expires_at).toLocaleDateString()}.`);
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Could not activate offer.");
    } finally { setBusy(false); }
  }

  if (dismissed) return null;

  if (activeTrial) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-[#1f4d36] bg-[#0c1a13] px-4 py-2 text-[12px] text-[#9bd7b5]">
        <div className="flex items-center gap-2">
          <Check className="h-3.5 w-3.5" />
          <span>Active <strong className="uppercase">{activeTrial.plan_tier}</strong> trial · Expires {new Date(activeTrial.expires_at).toLocaleDateString()} (no auto-charge).</span>
        </div>
        <button type="button" onClick={() => setDismissed(true)} className="text-[#7e9e8b] hover:text-white cursor-pointer"><X className="h-3.5 w-3.5" /></button>
      </div>
    );
  }

  const offer = offers[0];
  if (!offer) return null;

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-[#3a3a3a] bg-[#121213] px-4 py-3 text-[12px]">
      <div>
        <div className="font-semibold text-white">{offer.headline}</div>
        <div className="text-[11.5px] text-[#a3a3a3]">{offer.body || `${offer.trial_duration_days}-day ${offer.trial_plan_tier ?? ""} trial.`}</div>
        <div className="mt-0.5 text-[10.5px] text-[#737373]">{offer.renewal_disclosure}</div>
        {message && <div className="mt-1 text-[11px] text-[#f2a2a4]">{message}</div>}
      </div>
      <div className="flex items-center gap-2">
        {offer.trial_plan_tier && (
          <button
            type="button"
            disabled={busy}
            onClick={() => void activate(offer.id)}
            className="h-8 rounded-md bg-[#c91522] px-3.5 text-[11.5px] font-medium text-white hover:bg-[#ed1c2b] disabled:opacity-40 cursor-pointer"
          >
            {busy ? "Activating…" : offer.cta_label || "Activate Trial"}
          </button>
        )}
        <button type="button" onClick={() => setDismissed(true)} className="text-[#737373] hover:text-white cursor-pointer"><X className="h-3.5 w-3.5" /></button>
      </div>
    </div>
  );
}
