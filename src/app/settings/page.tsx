import { requireStudioUser } from "@/lib/studio-data";
import { StudioShell } from "@/components/studio-shell";
import { SettingsClient } from "./settings-client";

type Props = { searchParams: Promise<{ saved?: string; error?: string }> };

export default async function SettingsPage({ searchParams }: Props) {
  const { supabase, user, displayName } = await requireStudioUser();
  const params = await searchParams;
  const { data: profile } = await supabase
    .from("profiles")
    .select("display_name")
    .eq("id", user.id)
    .maybeSingle();

  const meta = (user.user_metadata ?? {}) as Record<string, string | undefined>;
  const providers = Array.isArray(user.app_metadata?.providers)
    ? (user.app_metadata.providers as string[])
    : ["email"];

  return (
    <StudioShell
      userEmail={user.email ?? ""}
      displayName={displayName}
      sectionTitle="Account & Studio Settings"
      sectionSubtitle="Profile, security, production defaults, and legal policies"
    >
      <SettingsClient
        userId={user.id}
        email={user.email ?? ""}
        providers={providers}
        initialProfile={{
          displayName: profile?.display_name ?? meta.full_name ?? displayName ?? "",
          studioName: meta.studio_name ?? "",
          roleTitle: meta.role_title ?? "",
          bio: meta.bio ?? "",
          website: meta.website ?? "",
          timezone: meta.timezone ?? "Africa/Johannesburg",
          avatarUrl: meta.avatar_url ?? ""
        }}
        saved={params.saved}
        error={params.error}
      />
    </StudioShell>
  );
}
