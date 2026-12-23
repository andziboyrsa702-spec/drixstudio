import { requireStudioUser } from "@/lib/studio-data";
import { StudioShell } from "@/components/studio-shell";
import { resolvePlanTierWithTrial } from "@/lib/entitlement-access";
import { isTrialAndCampaignActive } from "@/lib/trial-engine";
import { BillingClient } from "./billing-client";

export default async function BillingPage() {
  const { supabase, user, displayName } = await requireStudioUser();

  const monthStart = new Date();
  monthStart.setUTCDate(1);
  monthStart.setUTCHours(0, 0, 0, 0);

  const [{ data: projects }, { data: media }, { data: jobs }, { data: subscription }, { data: usage }, { data: trials }] =
    await Promise.all([
      supabase.from("projects").select("id").eq("owner_id", user.id),
      supabase.from("media_assets").select("size_bytes, project_id"),
      supabase.from("render_jobs").select("id, project_id, status, output_size_bytes"),
      supabase.from("subscriptions").select("plan_tier, status, stripe_customer_id, current_period_end").eq("user_id", user.id).maybeSingle(),
      supabase.from("usage_records").select("metric, quantity").eq("user_id", user.id).gte("created_at", monthStart.toISOString()),
      supabase.from("trial_activations").select("id, plan_tier, status, expires_at, campaign_id, platform_campaigns(status)").eq("user_id", user.id),
    ]);

  const ownedProjectIds = (projects ?? []).map(p => p.id);
  const ownedSet = new Set(ownedProjectIds);

  let activeMembers: Array<{ user_id: string }> = [];
  let pendingInvites: Array<{ invited_email: string }> = [];
  if (ownedProjectIds.length > 0) {
    const [membersRes, pendingRes] = await Promise.all([
      supabase.from("project_members").select("user_id").in("project_id", ownedProjectIds),
      supabase.from("project_invitations").select("invited_email").in("project_id", ownedProjectIds).is("accepted_at", null).is("revoked_at", null).gt("expires_at", new Date().toISOString()),
    ]);
    activeMembers = membersRes.data ?? [];
    pendingInvites = pendingRes.data ?? [];
  }

  const activeTrialRow = (trials ?? []).find(t => isTrialAndCampaignActive(t)) ?? null;
  const currentTier = resolvePlanTierWithTrial(subscription, activeTrialRow);
  const effectiveStatus = activeTrialRow && subscription?.status !== "active" ? "trialing" : (subscription?.status ?? "free");
  const mediaBytes = (media ?? []).filter(i => ownedSet.has(i.project_id)).reduce((s, i) => s + (i.size_bytes ?? 0), 0);
  const ownedJobs = (jobs ?? []).filter(j => ownedSet.has(j.project_id));
  const exportBytes = ownedJobs.reduce((s, j) => s + (j.output_size_bytes ?? 0), 0);
  const renderSecondsUsed = (usage ?? []).filter(i => i.metric === "render_seconds").reduce((s, i) => s + Number(i.quantity ?? 0), 0);
  const transcriptionSecondsUsed = (usage ?? []).filter(i => i.metric === "transcription_seconds").reduce((s, i) => s + Number(i.quantity ?? 0), 0);
  const shortsGeneratedUsed = (usage ?? []).filter(i => i.metric === "short_generated").reduce((s, i) => s + Number(i.quantity ?? 0), 0);

  const stripeConfigured = Boolean(
    process.env.STRIPE_SECRET_KEY &&
    process.env.STRIPE_WEBHOOK_SECRET &&
    process.env.STRIPE_PRICE_ID_CREATOR &&
    process.env.STRIPE_PRICE_ID_PROFESSIONAL &&
    process.env.STRIPE_PRICE_ID_STUDIO &&
    (process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY)
  );
  const zarPriceConfigured = Boolean(
    process.env.STRIPE_PRICE_ID_CREATOR_ZAR &&
    process.env.STRIPE_PRICE_ID_PROFESSIONAL_ZAR &&
    process.env.STRIPE_PRICE_ID_STUDIO_ZAR
  );

  return (
    <StudioShell
      userEmail={user.email ?? ""}
      displayName={displayName}
      sectionTitle="Billing & Financial Control"
      sectionSubtitle="Subscriptions, verified invoices, metered consumption and seat allocation"
    >
      <BillingClient
        currentTier={currentTier}
        subscriptionStatus={effectiveStatus}
        activeTrial={activeTrialRow ? { planTier: activeTrialRow.plan_tier, expiresAt: activeTrialRow.expires_at } : null}
        periodEnd={activeTrialRow ? activeTrialRow.expires_at : (subscription?.current_period_end ?? null)}
        hasStripeCustomer={Boolean(subscription?.stripe_customer_id)}
        stripeConfigured={stripeConfigured}
        portalEnabled={Boolean(process.env.STRIPE_SECRET_KEY && subscription?.stripe_customer_id)}
        zarPriceConfigured={zarPriceConfigured}
        userEmail={user.email ?? ""}
        metrics={{
          projectCount: ownedProjectIds.length,
          mediaBytes,
          exportBytes,
          totalBytes: mediaBytes + exportBytes,
          totalJobs: ownedJobs.length,
          completedRenders: ownedJobs.filter(j => j.status === "succeeded").length,
          renderMinutesUsed: Math.ceil(renderSecondsUsed / 60),
          transcriptionMinutesUsed: Math.ceil(transcriptionSecondsUsed / 60),
          shortsGeneratedUsed,
        }}
        seatCounts={{
          activeSeats: new Set([user.id, ...activeMembers.map(m => m.user_id)]).size,
          pendingInvites: new Set(pendingInvites.map(i => i.invited_email.toLowerCase())).size,
        }}
      />
    </StudioShell>
  );
}
