import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isTrialAndCampaignActive } from "@/lib/trial-engine";

export const dynamic = "force-dynamic";

const SEVEN_DAYS_MS = 7 * 86_400_000;
const EXPIRING_SOON_MS = 72 * 3_600_000;

export async function GET() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ offers: [], activeTrial: null, recentlyEndedTrial: null });

  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();
  const [{ data: campaigns, error }, { data: trials }, { data: sub }] = await Promise.all([
    supabase
      .from("platform_campaigns")
      .select("id, name, campaign_type, headline, body, cta_label, cta_href, trial_plan_tier, trial_duration_days, allow_repeat_activation, renewal_disclosure, requires_payment_method, starts_at, ends_at, target_audience")
      .eq("status", "active")
      .lte("starts_at", nowIso)
      .order("starts_at", { ascending: false })
      .limit(5),
    supabase
      .from("trial_activations")
      .select("id, campaign_id, plan_tier, status, started_at, expires_at, cancelled_at, platform_campaigns(status)")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false }),
    supabase.from("subscriptions").select("plan_tier, status").eq("user_id", user.id).maybeSingle(),
  ]);

  if (error) {
    return NextResponse.json(
      { offers: [], activeTrial: null, recentlyEndedTrial: null, migrationPending: true },
      { headers: { "Cache-Control": "no-store" } }
    );
  }

  const hasPaidSub = sub?.status === "active" || sub?.status === "trialing";
  const allTrials = trials ?? [];
  const usedIds = new Set(allTrials.map(t => t.campaign_id));
  const rawActive = allTrials.find(t => isTrialAndCampaignActive(t, nowMs)) ?? null;

  let activeTrial: {
    id: string;
    plan_tier: string;
    expires_at: string;
    hoursRemaining: number;
    daysRemaining: number;
    isExpiringSoon: boolean;
  } | null = null;

  if (rawActive) {
    const remainingMs = Math.max(0, new Date(rawActive.expires_at).getTime() - nowMs);
    activeTrial = {
      id: rawActive.id,
      plan_tier: rawActive.plan_tier,
      expires_at: rawActive.expires_at,
      hoursRemaining: Math.max(1, Math.ceil(remainingMs / 3_600_000)),
      daysRemaining: Math.max(1, Math.ceil(remainingMs / 86_400_000)),
      isExpiringSoon: remainingMs <= EXPIRING_SOON_MS,
    };
  }

  // Show "Your trial has ended" widget for up to 7 days when user has no active trial or paid subscription
  let recentlyEndedTrial: {
    id: string;
    plan_tier: string;
    ended_at: string;
    status: string;
  } | null = null;

  if (!activeTrial && !hasPaidSub) {
    const ended = allTrials.find(t => {
      const campStatus = Array.isArray(t.platform_campaigns)
        ? t.platform_campaigns[0]?.status
        : (t.platform_campaigns as { status?: string } | null)?.status;
      const isParentEnded = campStatus === "completed" || campStatus === "cancelled";
      const isEndedStatus = t.status === "expired" || t.status === "revoked" || t.status === "cancelled" || isParentEnded;
      const isPastExpiry = t.status === "active" && new Date(t.expires_at).getTime() <= nowMs;
      if (!isEndedStatus && !isPastExpiry) return false;
      // Always surface orphaned ended-campaign trials immediately so affected users see the notice!
      if (isParentEnded && t.status === "active") return true;
      const endedAtMs = new Date((t.cancelled_at as string | null) || t.expires_at).getTime();
      return Number.isFinite(endedAtMs) && nowMs - endedAtMs <= SEVEN_DAYS_MS;
    });
    if (ended) {
      const campStatus = Array.isArray(ended.platform_campaigns)
        ? ended.platform_campaigns[0]?.status
        : (ended.platform_campaigns as { status?: string } | null)?.status;
      const isParentEnded = campStatus === "completed" || campStatus === "cancelled";
      recentlyEndedTrial = {
        id: ended.id,
        plan_tier: ended.plan_tier,
        ended_at: (ended.cancelled_at as string | null) || (isParentEnded ? nowIso : ended.expires_at),
        status: isParentEnded ? "revoked" : ended.status === "active" ? "expired" : ended.status,
      };
    }
  }

  const eligibleOffers = (campaigns ?? []).filter(c => {
    if (c.ends_at && new Date(c.ends_at).getTime() <= nowMs) return false;
    if (usedIds.has(c.id)) return false;
    if ((c.target_audience === "all_free" || c.target_audience === "starter_only") && hasPaidSub) return false;
    // Match POST /api/trials/activate eligibility rules so users never see an unclaimable button
    if (c.trial_plan_tier) {
      if (activeTrial) return false;
      if (!c.allow_repeat_activation && allTrials.length > 0) return false;
    }
    return true;
  });

  return NextResponse.json(
    { offers: eligibleOffers, activeTrial, recentlyEndedTrial },
    { headers: { "Cache-Control": "no-store" } }
  );
}
