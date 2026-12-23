import { NextResponse } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  getEntitlements,
  minimumTierForCapability,
  type PlanCapabilityKey,
  type PlanEntitlements,
  type PlanTier
} from "@/lib/entitlements";
import { getEffectiveEntitlementsForUser } from "./effective-entitlements";

/**
 * Hard server-side capability guard for Next.js Route Handlers ONLY.
 * Kept separate from `effective-entitlements.ts` so Server Actions and RSC pages
 * never transitively import `next/server` (prevents Turbopack Windows SSR chunk bugs).
 */
export async function requireUserCapability(
  supabase: SupabaseClient,
  userId: string,
  capability: PlanCapabilityKey,
  featureLabel: string
): Promise<
  | { ok: true; tier: PlanTier; entitlements: PlanEntitlements }
  | { ok: false; response: NextResponse }
> {
  const result = await getEffectiveEntitlementsForUser(supabase, userId);
  if (result.error) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Could not verify your current plan access. Please try again." },
        { status: 500 }
      )
    };
  }
  if (!result.entitlements.capabilities[capability]) {
    const requiredTier = minimumTierForCapability(capability);
    const reqPlan = getEntitlements(requiredTier);
    return {
      ok: false,
      response: NextResponse.json(
        {
          error: `${featureLabel} requires the ${reqPlan.name} plan ($${reqPlan.monthlyUsd}/mo) or higher. Upgrade in Billing to unlock it.`,
          code: "PLAN_UPGRADE_REQUIRED",
          requiredTier,
          currentTier: result.tier
        },
        { status: 403 }
      )
    };
  }
  return { ok: true, tier: result.tier, entitlements: result.entitlements };
}
