import { requireStudioUser } from "@/lib/studio-data";
import { StudioShell } from "@/components/studio-shell";
import { getEffectiveEntitlementsForUser } from "@/lib/server/effective-entitlements";
import { LiveStudioClient } from "./live-studio-client";

export default async function LiveStudioPage() {
  const { supabase, user, displayName } = await requireStudioUser();

  const [projectsRes, ent] = await Promise.all([
    supabase
      .from("projects")
      .select("id, name")
      .order("updated_at", { ascending: false })
      .limit(30),
    getEffectiveEntitlementsForUser(supabase, user.id),
  ]);

  const planTier = ent.tier;
  const maxLiveCameras = ent.entitlements.limits.maxLiveCameras;
  const maxRtmpDestinations = ent.entitlements.limits.maxRtmpDestinations;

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
        maxLiveCameras={maxLiveCameras}
        maxRtmpDestinations={maxRtmpDestinations}
      />
    </StudioShell>
  );
}
