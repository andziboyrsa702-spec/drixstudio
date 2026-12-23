// Server-authoritative 7-day & custom free-trial eligibility and expiry engine.
// Integrates directly with existing PlanTier / entitlements without duplicating billing.

import type { PlanTier } from "./entitlements.ts";

export type TrialCampaignSpec = {
  id: string;
  status: string;
  campaignType: string;
  targetAudience: string;
  targetUserIds?: string[];
  trialPlanTier: PlanTier | null;
  trialDurationDays: number;
  allowRepeatActivation: boolean;
  maxActivations?: number | null;
  activationCount: number;
  startsAt: string;
  endsAt?: string | null;
};

export type ExistingTrialRecord = {
  campaignId: string;
  status: "active" | "expired" | "cancelled" | "revoked" | "converted";
  expiresAt: string;
};

export function validateTrialEligibility(
  campaign: TrialCampaignSpec,
  user: { userId: string; currentPaidTier: PlanTier; hasActivePaidSub: boolean },
  existingTrials: ExistingTrialRecord[],
  nowMs = Date.now()
): { eligible: true; planTier: Exclude<PlanTier, "starter">; expiresAt: string } | { eligible: false; reason: string } {
  if (campaign.status !== "active") {
    return { eligible: false, reason: "This campaign is not currently active." };
  }
  if (!campaign.trialPlanTier || campaign.trialPlanTier === "starter") {
    return { eligible: false, reason: "This campaign does not include a paid trial tier." };
  }
  const startsMs = new Date(campaign.startsAt).getTime();
  if (startsMs > nowMs) {
    return { eligible: false, reason: "This offer has not started yet." };
  }
  if (campaign.endsAt && new Date(campaign.endsAt).getTime() <= nowMs) {
    return { eligible: false, reason: "This offer has expired." };
  }
  if (campaign.maxActivations && campaign.activationCount >= campaign.maxActivations) {
    return { eligible: false, reason: "This offer has reached its maximum number of activations." };
  }
  if (campaign.targetAudience === "specific_users" && !(campaign.targetUserIds ?? []).includes(user.userId)) {
    return { eligible: false, reason: "Your account is not in the eligible audience for this offer." };
  }
  if ((campaign.targetAudience === "all_free" || campaign.targetAudience === "starter_only") && user.hasActivePaidSub) {
    return { eligible: false, reason: "Free trials are available for accounts without an active paid subscription." };
  }

  const sameCampaign = existingTrials.find(t => t.campaignId === campaign.id);
  if (sameCampaign) {
    return { eligible: false, reason: "You have already activated this campaign." };
  }

  const activeTrial = existingTrials.find(
    t => t.status === "active" && new Date(t.expiresAt).getTime() > nowMs
  );
  if (activeTrial) {
    return { eligible: false, reason: "You already have an active trial running." };
  }

  if (!campaign.allowRepeatActivation && existingTrials.length > 0) {
    return { eligible: false, reason: "Repeat trial activation is disabled for this campaign." };
  }

  const durationDays = Math.max(1, Math.min(30, Math.floor(campaign.trialDurationDays || 7)));
  return {
    eligible: true,
    planTier: campaign.trialPlanTier,
    expiresAt: new Date(nowMs + durationDays * 86_400_000).toISOString(),
  };
}

export function isTrialCurrentlyActive(
  trial: { status?: unknown; expires_at?: unknown } | null | undefined,
  nowMs = Date.now()
): boolean {
  if (!trial || trial.status !== "active" || typeof trial.expires_at !== "string") return false;
  const exp = new Date(trial.expires_at).getTime();
  return Number.isFinite(exp) && exp > nowMs;
}

/**
 * Stronger check used across billing, workspace UI, and backend API enforcement:
 * ensures BOTH the trial activation row AND its parent campaign are still active
 * (never grants access from orphaned rows left behind when a campaign was ended/cancelled).
 */
export function isTrialAndCampaignActive(
  trial: { status?: unknown; expires_at?: unknown; campaign_status?: unknown; platform_campaigns?: { status?: unknown } | Array<{ status?: unknown }> | null } | null | undefined,
  nowMs = Date.now()
): boolean {
  if (!isTrialCurrentlyActive(trial, nowMs)) return false;
  const direct = trial?.campaign_status;
  const nested = Array.isArray(trial?.platform_campaigns)
    ? trial?.platform_campaigns[0]?.status
    : trial?.platform_campaigns?.status;
  const campStatus = typeof direct === "string" ? direct : typeof nested === "string" ? nested : null;
  // If parent campaign status is known and ended/cancelled/paused, immediately revoke access.
  if (campStatus !== null && campStatus !== "active") return false;
  return true;
}

export function buildNotificationIdempotencyKey(
  campaignId: string,
  userId: string,
  kind = "campaign_offer"
): string {
  return `${kind}:${campaignId}:${userId}`;
}
