"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { Lock, X } from "lucide-react";
import { ENTITLEMENTS, hasPlanAccess, type PlanTier } from "@/lib/entitlements";

const BADGE_LABEL: Record<PlanTier, string> = {
  starter: "FREE",
  creator: "CREATOR",
  professional: "PRO",
  studio: "STUDIO",
};

const BADGE_CLASS: Record<PlanTier, string> = {
  starter: "border-white/[0.08] bg-[rgba(18,18,24,0.58)] text-[#a1a1aa]",
  creator: "border-white/[0.11] bg-[rgba(18,18,24,0.58)] text-[#f5f5f7]",
  professional: "border-[#ff3746]/45 bg-[rgba(18,18,24,0.58)] text-[#ff453a]",
  studio: "border-[#ff3746]/45 bg-[rgba(209,26,42,0.16)] text-white",
};

export function PlanBadge({ tier, isTrial = false }: { tier: PlanTier; isTrial?: boolean }) {
  return (
    <span className={`inline-flex items-center rounded border px-1.5 py-0.5 text-[9.5px] font-semibold tracking-wider ${BADGE_CLASS[tier]}`}>
      {BADGE_LABEL[tier]}
      {isTrial ? " · TRIAL" : ""}
    </span>
  );
}

export function PlanLimitModal({
  open,
  onClose,
  featureName,
  requiredTier,
  currentTier,
  detail,
}: {
  open: boolean;
  onClose: () => void;
  featureName: string;
  requiredTier: PlanTier;
  currentTier: PlanTier;
  detail?: string;
}) {
  if (!open) return null;
  const reqPlan = ENTITLEMENTS[requiredTier];
  const curPlan = ENTITLEMENTS[currentTier];

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/80 p-4" role="dialog" aria-modal="true" aria-label="Plan upgrade required">
      <div className="w-full max-w-md space-y-4 rounded-lg border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-6 text-[#f5f5f7]">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-md border border-[#ff3746]/45 bg-[rgba(18,18,24,0.58)] text-[#ff453a]">
              <Lock className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-[15px] font-semibold text-white">{reqPlan.name} plan required</h2>
              <p className="text-[11.5px] text-[#a1a1aa]">You are currently on {curPlan.name}.</p>
            </div>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="text-[#71717a] hover:text-white cursor-pointer">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="rounded-md border border-white/[0.08] bg-[rgba(18,18,24,0.58)] p-3.5 text-[12.5px] text-[#f5f5f7]">
          <p className="font-medium text-white">{featureName}</p>
          <p className="mt-1 text-[12px] text-[#a1a1aa]">
            {detail || `Upgrade to ${reqPlan.name} ($${reqPlan.monthlyUsd}/mo) — or activate an available free trial on Billing — to unlock this feature.`}
          </p>
        </div>

        <div className="flex items-center justify-end gap-2 pt-1">
          <button type="button" onClick={onClose} className="h-9 rounded-md border border-white/[0.08] px-3.5 text-[12px] text-[#f5f5f7] hover:text-white cursor-pointer">
            Not now
          </button>
          <Link
            href="/billing"
            onClick={onClose}
            className="inline-flex h-9 items-center rounded-md bg-[#d11a2a] px-4 text-[12px] font-medium text-white hover:bg-[#d11a2a]"
          >
            View Plans &amp; Trials
          </Link>
        </div>
      </div>
    </div>
  );
}

export function PlanGate({
  currentTier,
  requiredTier,
  featureName,
  detail,
  children,
}: {
  currentTier: PlanTier;
  requiredTier: PlanTier;
  featureName: string;
  detail?: string;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  if (hasPlanAccess(currentTier, requiredTier)) return <>{children}</>;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-1.5 rounded-md border border-white/[0.08] bg-[rgba(18,18,24,0.58)] px-2.5 py-1.5 text-[11.5px] text-[#a1a1aa] hover:border-[#ff3746]/45 hover:text-white cursor-pointer"
      >
        <Lock className="h-3 w-3 text-[#ff453a]" />
        <span>{featureName}</span>
        <PlanBadge tier={requiredTier} />
      </button>
      <PlanLimitModal
        open={open}
        onClose={() => setOpen(false)}
        featureName={featureName}
        requiredTier={requiredTier}
        currentTier={currentTier}
        detail={detail}
      />
    </>
  );
}

/**
 * Full-page server-backed lock card shown when a user navigates directly to a module
 * above their active plan (and backend APIs enforce the exact same check with HTTP 403).
 */
export function PlanPageLock({
  featureName,
  description,
  requiredTier,
  currentTier,
  highlights,
}: {
  featureName: string;
  description: string;
  requiredTier: PlanTier;
  currentTier: PlanTier;
  highlights: string[];
}) {
  const reqPlan = ENTITLEMENTS[requiredTier];
  const curPlan = ENTITLEMENTS[currentTier];

  return (
    <div className="mx-auto flex min-h-[60vh] max-w-2xl items-center justify-center py-8">
      <div className="w-full space-y-5 rounded-xl border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-7 text-[#f5f5f7]">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-[#ff3746]/45 bg-[rgba(18,18,24,0.58)] text-[#ff453a]">
              <Lock className="h-5 w-5" />
            </span>
            <div>
              <h2 className="font-[family-name:var(--font-drix-display)] text-xl font-semibold text-white">
                {featureName}
              </h2>
              <p className="text-[12px] text-[#a1a1aa]">
                Included from <strong className="text-white">{reqPlan.name}</strong> (${reqPlan.monthlyUsd}/mo) · Your plan: {curPlan.name}
              </p>
            </div>
          </div>
          <PlanBadge tier={requiredTier} />
        </div>

        <p className="text-[13px] leading-relaxed text-[#a1a1aa]">{description}</p>

        <ul className="grid gap-2 rounded-lg border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-4 text-[12px] text-[#f5f5f7] sm:grid-cols-2">
          {highlights.map(item => (
            <li key={item} className="flex items-start gap-2">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#d11a2a]" />
              <span>{item}</span>
            </li>
          ))}
        </ul>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <Link
            href="/"
            className="inline-flex h-10 items-center rounded-md border border-white/[0.08] px-4 text-[12.5px] font-medium text-[#f5f5f7] hover:text-white"
          >
            Back to Overview
          </Link>
          <Link
            href="/billing"
            className="inline-flex h-10 items-center rounded-md bg-[#d11a2a] px-5 text-[12.5px] font-semibold text-white hover:bg-[#d11a2a]"
          >
            Upgrade to {reqPlan.name} — ${reqPlan.monthlyUsd}/mo
          </Link>
        </div>
      </div>
    </div>
  );
}
