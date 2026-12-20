import { requireStudioUser } from "@/lib/studio-data";
import { StudioShell } from "@/components/studio-shell";
import { resolvePlanTier } from "@/lib/entitlement-access";
import { LiveStudioClient } from "./live-studio-client";

export default async function LiveStudioPage() {
  const { supabase, user, displayName } = await requireStudioUser();
  const { data: projects } = await supabase
    .from("projects")
    .select("id, name")
    .order("updated_at", { ascending: false })
    .limit(30);

  let planTier: "starter" | "creator" | "professional" | "studio" = "starter";
  try {
    const { data: subscription } = await supabase
      .from("subscriptions")
      .select("plan_tier, status")
      .eq("user_id", user.id)
      .maybeSingle();
    planTier = resolvePlanTier(subscription);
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
        projects={projects ?? []}
        userId={user.id}
        planTier={planTier}
        isSubscribed={planTier !== "starter"}
      />
    </StudioShell>
  );
}
