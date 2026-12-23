import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { resolvePlanTier } from "@/lib/entitlement-access";
import { validateTrialEligibility } from "@/lib/trial-engine";
import type { PlanTier } from "@/lib/entitlements";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/**
 * Server-authoritative trial activation:
 * Validates campaign eligibility, rejects duplicate activation, checks cap,
 * and creates a persistent `trial_activations` row. Client input NEVER selects planTier or duration.
 */
export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in to activate this trial." }, { status: 401 });

  let body: Record<string, unknown>;
  try {
    body = await request.json() as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }

  const campaignId = typeof body.campaignId === "string" ? body.campaignId : "";
  if (!UUID.test(campaignId)) return NextResponse.json({ error: "Valid campaignId required." }, { status: 400 });

  const admin = createAdminClient();
  const [{ data: campaign }, { data: sub }, { data: existingTrials }] = await Promise.all([
    admin.from("platform_campaigns").select("*").eq("id", campaignId).maybeSingle(),
    admin.from("subscriptions").select("plan_tier, status").eq("user_id", user.id).maybeSingle(),
    admin.from("trial_activations").select("campaign_id, status, expires_at").eq("user_id", user.id),
  ]);

  if (!campaign) return NextResponse.json({ error: "Offer not found." }, { status: 404 });

  const hasPaidSub = sub?.status === "active" || sub?.status === "trialing";
  const decision = validateTrialEligibility(
    {
      id: campaign.id,
      status: campaign.status,
      campaignType: campaign.campaign_type,
      targetAudience: campaign.target_audience,
      targetUserIds: campaign.target_user_ids ?? [],
      trialPlanTier: (campaign.trial_plan_tier as PlanTier) ?? null,
      trialDurationDays: campaign.trial_duration_days,
      allowRepeatActivation: Boolean(campaign.allow_repeat_activation),
      maxActivations: campaign.max_activations,
      activationCount: campaign.activation_count ?? 0,
      startsAt: campaign.starts_at,
      endsAt: campaign.ends_at,
    },
    { userId: user.id, currentPaidTier: resolvePlanTier(sub), hasActivePaidSub: hasPaidSub },
    (existingTrials ?? []).map(t => ({
      campaignId: t.campaign_id,
      status: t.status,
      expiresAt: t.expires_at,
    }))
  );

  if (!decision.eligible) {
    return NextResponse.json({ error: decision.reason }, { status: 409 });
  }

  const { data: activation, error: insertErr } = await admin
    .from("trial_activations")
    .insert({
      campaign_id: campaign.id,
      user_id: user.id,
      plan_tier: decision.planTier,
      status: "active",
      expires_at: decision.expiresAt,
    })
    .select("*")
    .single();

  if (insertErr) {
    return NextResponse.json({ error: "This trial has already been activated." }, { status: 409 });
  }

  await admin
    .from("platform_campaigns")
    .update({ activation_count: (campaign.activation_count ?? 0) + 1 })
    .eq("id", campaign.id);

  await admin.from("user_notifications").upsert(
    {
      user_id: user.id,
      campaign_id: campaign.id,
      notification_type: "billing",
      event_type: "trial_activated",
      title: `Your ${campaign.trial_duration_days}-day ${decision.planTier} trial is active`,
      body: campaign.renewal_disclosure || "No automatic charge occurs when this trial ends.",
      href: "/billing",
      idempotency_key: `trial_activated:${campaign.id}:${user.id}`,
    },
    { onConflict: "user_id,idempotency_key", ignoreDuplicates: true }
  );

  return NextResponse.json({ activated: true, trial: activation }, { status: 201 });
}
