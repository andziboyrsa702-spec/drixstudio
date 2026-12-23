import { requireStudioUser } from "@/lib/studio-data";
import { StudioShell } from "@/components/studio-shell";
import { resolvePlanTierWithTrial } from "@/lib/entitlement-access";
import { isTrialAndCampaignActive } from "@/lib/trial-engine";
import { LiveStudioClient } from "./live-studio-client";

export default async function LiveStudioPage() {
  const { supabase, user, displayName } = await requireStudioUser();

  const [projectsRes, subRes, trialRes] = await Promise.all([
    supabase
      .from("projects")
      .select("id, name")
      .order("updated_at", { ascending: false })
      .limit(30),
    supabase
      .from("subscriptions")
      .select("plan_tier, status")
      .eq("user_id", user.id)
      .maybeSingle(),
    supabase
      .from("trial_activations")
      .select("plan_tier, status, expires_at, campaign_id, platform_campaigns(status)")
      .eq("user_id", user.id),
  ]);

  let planTier: "starter" | "creator" | "professional" | "studio" = "starter";
  try {
    const activeTrial = (trialRes.data ?? []).find(t => isTrialAndCampaignActive(t)) ?? null;
    planTier = resolvePlanTierWithTrial(subRes.error ? null : subRes.data, activeTrial);
  } catch {
    planTier = "starter";
  }

  return (
    <StudioShell
      userEmail={user.email ?? ""}
      displayName={displayName}
      sectionTitle="Live Studio"
    >
      <LiveStudioClient
        projects={projectsRes.data ?? []}
        userId={user.id}
        planTier={planTier}
        isSubscribed={planTier !== "starter"}
      />
    </StudioShell>
  );
}
