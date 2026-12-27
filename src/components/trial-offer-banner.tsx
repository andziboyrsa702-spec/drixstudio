"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { AlertCircle, Bell, Check, Clock, X } from "lucide-react";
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
  hoursRemaining?: number;
  daysRemaining?: number;
  isExpiringSoon?: boolean;
};

type EndedTrial = {
  id: string;
  plan_tier: string;
  ended_at: string;
  status: string;
};

const DISMISSED_KEY = "drix_dismissed_trial_ended_v1";

function titleCase(tier: string): string {
  return tier ? tier.charAt(0).toUpperCase() + tier.slice(1) : "Pro";
}

export function TrialOfferBanner({ variant = "workspace" }: { variant?: "workspace" | "billing" }) {
  const router = useRouter();
  const [offers, setOffers] = useState<OfferItem[]>([]);
  const [activeTrial, setActiveTrial] = useState<ActiveTrial | null>(null);
  const [recentlyEndedTrial, setRecentlyEndedTrial] = useState<EndedTrial | null>(null);
  const [welcomeTrial, setWelcomeTrial] = useState<{ tier: Exclude<PlanTier, "starter">; expiresAt: string } | null>(null);
  const [dismissedIds, setDismissedIds] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const prevActiveIdRef = useRef<string | null>(null);
  const lastPayloadRef = useRef<string>("");
  const lastFetchAtRef = useRef<number>(0);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(DISMISSED_KEY);
      if (saved) setDismissedIds(JSON.parse(saved) as string[]);
    } catch {
      // ignore
    }
  }, []);

  const fetchStatus = useCallback(async (force = false) => {
    if (typeof document !== "undefined" && document.visibilityState !== "visible") return;
    const now = Date.now();
    if (!force && now - lastFetchAtRef.current < 60_000) return;
    lastFetchAtRef.current = now;
    try {
      const r = await fetch("/api/trials/active", { cache: "no-store" });
      if (!r.ok) return;
      const data = await r.json();
      const nextActive = (data.activeTrial ?? null) as ActiveTrial | null;
      const nextEnded = (data.recentlyEndedTrial ?? null) as EndedTrial | null;
      const signature = JSON.stringify({
        offers: Array.isArray(data.offers) ? data.offers : [],
        activeTrial: nextActive,
        recentlyEndedTrial: nextEnded,
      });

      // If an admin ended the user's active trial while open, refresh server components immediately!
      if (prevActiveIdRef.current && !nextActive) {
        router.refresh();
      }
      prevActiveIdRef.current = nextActive?.id ?? null;

      if (signature === lastPayloadRef.current) return;
      lastPayloadRef.current = signature;

      if (Array.isArray(data.offers)) setOffers(data.offers);
      setActiveTrial(nextActive);
      setRecentlyEndedTrial(nextEnded);
    } catch {
      // ignore transient network errors
    }
  }, [router]);

  useEffect(() => {
    void fetchStatus(true);
    const timer = setInterval(() => void fetchStatus(true), 5 * 60_000);
    const onFocus = () => void fetchStatus(false);
    window.addEventListener("focus", onFocus);
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", onFocus);
    };
  }, [fetchStatus]);

  function dismissEnded(id: string) {
    const key = `ended:${id}`;
    setDismissedIds(prev => {
      const next = [...prev, key];
      try { localStorage.setItem(DISMISSED_KEY, JSON.stringify(next.slice(-20))); } catch { /* ignore */ }
      return next;
    });
  }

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
      const nextActive = data.trial as ActiveTrial;
      prevActiveIdRef.current = nextActive.id;
      setActiveTrial(nextActive);
      setRecentlyEndedTrial(null);
      setOffers(prev => prev.filter(o => o.id !== campaignId));
      const tier = data.trial?.plan_tier;
      if (tier === "creator" || tier === "professional" || tier === "studio") {
        setWelcomeTrial({ tier, expiresAt: data.trial.expires_at });
      }
      setMessage(`Trial activated. Expires ${new Date(data.trial.expires_at).toLocaleDateString()}.`);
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
  const showActiveTrial = Boolean(activeTrial && (variant === "billing" || activeTrial.isExpiringSoon || !dismissedIds.includes(trialKey)));
  const showEndedTrial = Boolean(recentlyEndedTrial && !activeTrial && !dismissedIds.includes(`ended:${recentlyEndedTrial.id}`));

  if (!showActiveTrial && !showEndedTrial && !topOffer && !welcomeTrial) return null;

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

      {/* 1. Trial Ended Notification */}
      {showEndedTrial && recentlyEndedTrial && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-[#ff3746]/45 bg-[rgba(8,8,12,0.68)] px-4 py-3 text-[12px] text-[#ff453a]"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#ff453a]" />
            <div>
              <div className="font-semibold text-white">Your {titleCase(recentlyEndedTrial.plan_tier)} trial has ended</div>
              <div className="text-[11.5px] text-[#ff453a]">
                Your account has returned to Starter. No automatic charge occurred. Upgrade anytime to restore {titleCase(recentlyEndedTrial.plan_tier)} features.
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href="/billing"
              className="inline-flex h-8 items-center rounded-md bg-[#d11a2a] px-3.5 text-[11.5px] font-medium text-white hover:bg-[#d11a2a]"
            >
              Choose a Plan
            </Link>
            <button
              type="button"
              onClick={() => dismissEnded(recentlyEndedTrial.id)}
              aria-label="Dismiss trial ended notification"
              className="text-[#a1a1aa] hover:text-white cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* 2. Active Trial (with amber Expiring-Soon Reminder!) */}
      {showActiveTrial && activeTrial && (
        <div
          className={`flex flex-wrap items-center justify-between gap-2 rounded-md border px-4 py-2.5 text-[12px] ${
            activeTrial.isExpiringSoon
              ? "border-[#ffd60a]/40 bg-[rgba(255,214,10,0.14)] text-[#ffd60a]"
              : "border-[#30d158]/35 bg-[rgba(8,8,12,0.68)] text-[#30d158]"
          }`}
        >
          <div className="flex items-center gap-2">
            {activeTrial.isExpiringSoon ? (
              <Clock className="h-3.5 w-3.5 shrink-0 text-[#ffd60a]" />
            ) : (
              <Check className="h-3.5 w-3.5 shrink-0" />
            )}
            <span>
              {activeTrial.isExpiringSoon ? (
                <>
                  Your <strong className="uppercase">{activeTrial.plan_tier}</strong> trial ends{" "}
                  {activeTrial.hoursRemaining && activeTrial.hoursRemaining <= 24
                    ? `in ${activeTrial.hoursRemaining} hour${activeTrial.hoursRemaining === 1 ? "" : "s"}`
                    : `in ${activeTrial.daysRemaining ?? 1} day${activeTrial.daysRemaining === 1 ? "" : "s"}`}{" "}
                  (no auto-charge).
                </>
              ) : (
                <>
                  Active <strong className="uppercase">{activeTrial.plan_tier}</strong> trial · Expires{" "}
                  {new Date(activeTrial.expires_at).toLocaleDateString()} (no auto-charge).
                </>
              )}
            </span>
          </div>
          <div className="flex items-center gap-2">
            {activeTrial.isExpiringSoon && !isBilling && (
              <Link
                href="/billing"
                className="inline-flex h-7 items-center rounded bg-[#d11a2a] px-2.5 text-[11px] font-medium text-white hover:bg-[#d11a2a]"
              >
                Upgrade Plan
              </Link>
            )}
            {!isBilling && !activeTrial.isExpiringSoon && (
              <button
                type="button"
                onClick={() => setDismissedIds(prev => [...prev, trialKey])}
                aria-label="Dismiss trial notice"
                className="text-[#a1a1aa] hover:text-white cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* 3. Available Offer / Announcement */}
      {topOffer && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-4 py-3 text-[12px]">
          <div className="flex min-w-0 items-start gap-2.5">
            <Bell className="mt-0.5 h-4 w-4 shrink-0 text-[#ff453a]" />
            <div className="min-w-0">
              <div className="font-semibold text-white">{topOffer.headline}</div>
              <div className="text-[11.5px] text-[#a1a1aa]">
                {topOffer.body ||
                  (topOffer.trial_plan_tier
                    ? `${topOffer.trial_duration_days}-day ${topOffer.trial_plan_tier} trial available.`
                    : "")}
              </div>
              {topOffer.trial_plan_tier && (
                <div className="mt-0.5 text-[10.5px] text-[#a1a1aa]">{topOffer.renewal_disclosure}</div>
              )}
              {message && <div className="mt-1 text-[11px] text-[#ff453a]">{message}</div>}
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            {topOffer.trial_plan_tier ? (
              <button
                type="button"
                disabled={busy}
                onClick={() => void activate(topOffer.id)}
                className="h-8 rounded-md bg-[#d11a2a] px-3.5 text-[11.5px] font-medium text-white hover:bg-[#d11a2a] disabled:opacity-40 cursor-pointer"
              >
                {busy ? "Activating…" : topOffer.cta_label || "Activate Trial"}
              </button>
            ) : (
              <Link
                href={topOffer.cta_href && topOffer.cta_href.startsWith("/") ? topOffer.cta_href : "/billing"}
                className="inline-flex h-8 items-center rounded-md border border-white/[0.11] bg-[rgba(18,18,24,0.58)] px-3 text-[11.5px] font-medium text-white hover:border-white/[0.16]"
              >
                {topOffer.cta_label || "View Details"}
              </Link>
            )}
            <button
              type="button"
              onClick={() => setDismissedIds(prev => [...prev, topOffer.id])}
              aria-label="Dismiss announcement"
              className="text-[#a1a1aa] hover:text-white cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
