import type { SupabaseClient } from "@supabase/supabase-js";
import { getEntitlements, type PlanEntitlements, type PlanTier } from "@/lib/entitlements";
import { resolvePlanTierWithTrial } from "@/lib/entitlement-access";
import { isTrialAndCampaignActive } from "@/lib/trial-engine";
import { createAdminClient } from "@/lib/supabase/admin";

export type EffectiveEntitlementResult = {
  tier: PlanTier;
  entitlements: PlanEntitlements;
  subscription: { plan_tier?: unknown; status?: unknown } | null;
  activeTrial: { plan_tier?: unknown; status?: unknown; expires_at?: unknown } | null;
  error: Error | null;
};

/**
 * Single authoritative server helper for resolving a user's effective plan tier
 * combining their paid subscription row AND any unexpired server-side trial activation.
 * Always use this in server API routes, actions, and RSC pages — never raw `resolvePlanTier()`.
 */
export async function getEffectiveEntitlementsForUser(
  supabase: SupabaseClient,
  userId: string
): Promise<EffectiveEntitlementResult> {
  const reader: SupabaseClient = (() => {
    try {
      return createAdminClient();
    } catch {
      return supabase;
    }
  })();

  const nowIso = new Date().toISOString();
  const [subRes, trialRes] = await Promise.all([
    reader
      .from("subscriptions")
      .select("plan_tier, status")
      .eq("user_id", userId)
      .maybeSingle(),
    reader
      .from("trial_activations")
      .select("plan_tier, status, expires_at, campaign_id, platform_campaigns(status)")
      .eq("user_id", userId)
      .eq("status", "active")
      .gt("expires_at", nowIso)
      .order("expires_at", { ascending: false })
      .limit(5)
  ]);

  // Subscription lookup failure is a hard error for authorization decisions.
  if (subRes.error) {
    return {
      tier: "starter",
      entitlements: getEntitlements("starter"),
      subscription: null,
      activeTrial: null,
      error: new Error(subRes.error.message || "Could not verify subscription entitlement.")
    };
  }

  // Filter out orphaned active trials whose parent campaign was ended, cancelled, or paused.
  const activeTrial = trialRes.error
    ? null
    : (trialRes.data ?? []).find(t => isTrialAndCampaignActive(t)) ?? null;
  const subscription = subRes.data;
  const tier = resolvePlanTierWithTrial(subscription, activeTrial);

  return {
    tier,
    entitlements: getEntitlements(tier),
    subscription,
    activeTrial,
    error: null
  };
}
