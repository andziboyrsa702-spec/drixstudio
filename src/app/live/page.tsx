import { requireStudioUser } from "@/lib/studio-data";
import { StudioShell } from "@/components/studio-shell";
import { resolvePlanTier } from "@/lib/entitlement-access";
import { LiveStudioClient } from "./live-studio-client";

export default async function LiveStudioPage() {
  const { supabase, user, displayName } = await requireStudioUser();

  const [projectsRes, subRes] = await Promise.all([
    supabase
      .from("projects")
      .select("id, name")
      .order("updated_at", { ascending: false })
      .limit(30),
    supabase
      .from("subscriptions")
      .select("plan_tier, status")
      .eq("user_id", user.id)
      .maybeSingle()
  ]);

  let planTier: "starter" | "creator" | "professional" | "studio" = "starter";
  try {
    if (!subRes.error) planTier = resolvePlanTier(subRes.data);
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
