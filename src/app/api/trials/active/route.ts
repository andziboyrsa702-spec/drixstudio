import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isTrialCurrentlyActive } from "@/lib/trial-engine";

export const dynamic = "force-dynamic";

export async function GET() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ offers: [], activeTrial: null });

  const nowIso = new Date().toISOString();
  const [{ data: campaigns, error }, { data: trials }, { data: sub }] = await Promise.all([
    supabase
      .from("platform_campaigns")
      .select("id, name, campaign_type, headline, body, cta_label, cta_href, trial_plan_tier, trial_duration_days, renewal_disclosure, requires_payment_method, starts_at, ends_at, target_audience")
      .eq("status", "active")
      .lte("starts_at", nowIso)
      .order("starts_at", { ascending: false })
      .limit(5),
    supabase
      .from("trial_activations")
      .select("id, campaign_id, plan_tier, status, started_at, expires_at")
      .eq("user_id", user.id),
    supabase.from("subscriptions").select("plan_tier, status").eq("user_id", user.id).maybeSingle(),
  ]);

  if (error) {
    return NextResponse.json({ offers: [], activeTrial: null, migrationPending: true }, { headers: { "Cache-Control": "no-store" } });
  }

  const hasPaidSub = sub?.status === "active" || sub?.status === "trialing";
  const usedIds = new Set((trials ?? []).map(t => t.campaign_id));
  const activeTrial = (trials ?? []).find(t => isTrialCurrentlyActive(t)) ?? null;

  const eligibleOffers = (campaigns ?? []).filter(c => {
    if (c.ends_at && new Date(c.ends_at).getTime() <= Date.now()) return false;
    if (usedIds.has(c.id)) return false;
    if ((c.target_audience === "all_free" || c.target_audience === "starter_only") && hasPaidSub) return false;
    return true;
  });

  return NextResponse.json(
    { offers: eligibleOffers, activeTrial },
    { headers: { "Cache-Control": "no-store" } }
  );
}
