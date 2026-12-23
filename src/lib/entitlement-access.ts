import type { PlanTier, PlanEntitlements } from "./entitlements";
import type { Resolution } from "./types";
import { isTrialCurrentlyActive } from "./trial-engine";

const PLAN_TIERS: readonly PlanTier[] = ["starter", "creator", "professional", "studio"];
const TIER_RANK: Record<PlanTier, number> = { starter: 0, creator: 1, professional: 2, studio: 3 };
const RESOLUTION_RANK: Record<Resolution, number> = { "720p": 1, "1080p": 2, "1440p": 3, "4k": 4 };

export function resolvePlanTier(subscription: { plan_tier?: unknown; status?: unknown } | null | undefined): PlanTier {
  if (subscription?.status !== "active" && subscription?.status !== "trialing") return "starter";
  return PLAN_TIERS.includes(subscription.plan_tier as PlanTier) ? subscription.plan_tier as PlanTier : "starter";
}

/**
 * Resolves effective plan tier combining active paid subscription AND unexpired server-side trial activation.
 * Never grants expired/cancelled/revoked trials.
 */
export function resolvePlanTierWithTrial(
  subscription: { plan_tier?: unknown; status?: unknown } | null | undefined,
  trial: { plan_tier?: unknown; status?: unknown; expires_at?: unknown } | null | undefined,
  nowMs = Date.now()
): PlanTier {
  const paid = resolvePlanTier(subscription);
  if (!isTrialCurrentlyActive(trial, nowMs)) return paid;
  const trialTier = PLAN_TIERS.includes(trial?.plan_tier as PlanTier) ? (trial?.plan_tier as PlanTier) : "starter";
  return TIER_RANK[trialTier] > TIER_RANK[paid] ? trialTier : paid;
}

export function canCreateProject(entitlements: PlanEntitlements, currentProjectCount: number): boolean {
  if (!Number.isFinite(currentProjectCount) || currentProjectCount < 0) return false;
  return entitlements.limits.maxProjects === null || currentProjectCount < entitlements.limits.maxProjects;
}

export function canUseResolution(entitlements: PlanEntitlements, requested: Resolution): boolean {
  return RESOLUTION_RANK[requested] <= RESOLUTION_RANK[entitlements.limits.maxExportResolution];
}
