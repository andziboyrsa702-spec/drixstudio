import { requireStudioUser } from "@/lib/studio-data";
import { StudioShell } from "@/components/studio-shell";
import { normalizePlatformPreferences } from "@/lib/platform-settings-engine";
import { getEntitlements } from "@/lib/entitlements";
import { resolvePlanTier } from "@/lib/entitlement-access";
import { SettingsClient } from "./settings-client";

type Props = { searchParams: Promise<{ saved?: string; error?: string; section?: string }> };

export default async function SettingsPage({ searchParams }: Props) {
  const { supabase, user, displayName } = await requireStudioUser();
  const params = await searchParams;
  const [{ data: profile }, { data: preferenceRow }, { data: subscription }, { count: projectCount }] =
    await Promise.all([
      supabase.from("profiles").select("display_name, avatar_url").eq("id", user.id).maybeSingle(),
      supabase.from("user_preferences").select("preferences").eq("user_id", user.id).maybeSingle(),
      supabase.from("subscriptions").select("plan_tier, status").eq("user_id", user.id).maybeSingle(),
      supabase.from("projects").select("id", { count: "exact", head: true }).eq("owner_id", user.id),
    ]);

  const meta = (user.user_metadata ?? {}) as Record<string, string | undefined>;
  const providers = Array.isArray(user.app_metadata?.providers)
    ? (user.app_metadata.providers as string[])
    : ["email"];
  const avatarPath = profile?.avatar_url ?? "";
  const { data: signedAvatar } = avatarPath
    ? await supabase.storage.from("user-avatars").createSignedUrl(avatarPath, 60 * 60)
    : { data: null };

  const initialPreferences = normalizePlatformPreferences(preferenceRow?.preferences);
  const planTier = resolvePlanTier(subscription);
  const activePlan = getEntitlements(planTier);

  return (
    <StudioShell
      userEmail={user.email ?? ""}
      displayName={displayName}
      sectionTitle="Settings & Control Centre"
      sectionSubtitle="Platform defaults, workspace governance, integrations, security and diagnostics"
    >
      <SettingsClient
        email={user.email ?? ""}
        providers={providers}
        initialPreferences={initialPreferences}
        initialSection={params.section}
        planSummary={{
          tierName: activePlan.name,
          monthlyUsd: activePlan.monthlyUsd,
          projectCount: projectCount ?? 0,
          maxProjects: activePlan.limits.maxProjects,
          storageBytes: activePlan.limits.storageBytes,
          teamSeats: activePlan.limits.teamSeats,
          maxExportResolution: activePlan.limits.maxExportResolution,
        }}
        initialProfile={{
          displayName: profile?.display_name ?? meta.full_name ?? displayName ?? "",
          studioName: meta.studio_name ?? "",
          roleTitle: meta.role_title ?? "",
          bio: meta.bio ?? "",
          website: meta.website ?? "",
          timezone: meta.timezone ?? "Africa/Johannesburg",
          avatarUrl: signedAvatar?.signedUrl ?? "",
          avatarPath,
        }}
        saved={params.saved}
        error={params.error}
      />
    </StudioShell>
  );
}
