import type { PlanTier, PlanEntitlements } from "./entitlements";
import type { Resolution } from "./types";

const PLAN_TIERS: readonly PlanTier[] = ["starter", "creator", "professional", "studio"];
const RESOLUTION_RANK: Record<Resolution, number> = { "720p": 1, "1080p": 2, "1440p": 3, "4k": 4 };

export function resolvePlanTier(subscription: { plan_tier?: unknown; status?: unknown } | null | undefined): PlanTier {
  if (subscription?.status !== "active" && subscription?.status !== "trialing") return "starter";
  return PLAN_TIERS.includes(subscription.plan_tier as PlanTier) ? subscription.plan_tier as PlanTier : "starter";
}

export function canCreateProject(entitlements: PlanEntitlements, currentProjectCount: number): boolean {
  if (!Number.isFinite(currentProjectCount) || currentProjectCount < 0) return false;
  return entitlements.limits.maxProjects === null || currentProjectCount < entitlements.limits.maxProjects;
}

export function canUseResolution(entitlements: PlanEntitlements, requested: Resolution): boolean {
  return RESOLUTION_RANK[requested] <= RESOLUTION_RANK[entitlements.limits.maxExportResolution];
}
