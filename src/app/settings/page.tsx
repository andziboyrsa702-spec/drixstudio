import { requireStudioUser } from "@/lib/studio-data";
import { StudioShell } from "@/components/studio-shell";
import { SettingsClient, type StudioPrefs } from "./settings-client";

const DEFAULT_PREFERENCES = {
  defaultResolution: "1080p" as const,
  defaultFps: 30 as const,
  defaultAspect: "16:9" as const,
  defaultSampleRate: 48000 as const,
  autosaveSeconds: 15,
  hardwareAccel: true,
  emailRenderDone: true,
  emailTeamComments: true,
  emailProductUpdates: false
};

type Props = { searchParams: Promise<{ saved?: string; error?: string }> };

export default async function SettingsPage({ searchParams }: Props) {
  const { supabase, user, displayName } = await requireStudioUser();
  const params = await searchParams;
  const [{ data: profile }, { data: preferenceRow }] = await Promise.all([
    supabase.from("profiles").select("display_name, avatar_url").eq("id", user.id).maybeSingle(),
    supabase.from("user_preferences").select("preferences").eq("user_id", user.id).maybeSingle()
  ]);

  const meta = (user.user_metadata ?? {}) as Record<string, string | undefined>;
  const providers = Array.isArray(user.app_metadata?.providers)
    ? (user.app_metadata.providers as string[])
    : ["email"];
  const avatarPath = profile?.avatar_url ?? "";
  const { data: signedAvatar } = avatarPath
    ? await supabase.storage.from("user-avatars").createSignedUrl(avatarPath, 60 * 60)
    : { data: null };
  const rawPrefs = preferenceRow?.preferences && typeof preferenceRow.preferences === "object"
    ? preferenceRow.preferences as Record<string, unknown>
    : {};
  const initialPreferences = { ...DEFAULT_PREFERENCES, ...rawPrefs } as StudioPrefs;

  return (
    <StudioShell userEmail={user.email ?? ""} displayName={displayName} sectionTitle="Account & Studio Settings" sectionSubtitle="Identity, security, production defaults and workspace preferences">
      <SettingsClient
        email={user.email ?? ""}
        providers={providers}
        initialPreferences={initialPreferences}
        initialProfile={{
          displayName: profile?.display_name ?? meta.full_name ?? displayName ?? "",
          studioName: meta.studio_name ?? "",
          roleTitle: meta.role_title ?? "",
          bio: meta.bio ?? "",
          website: meta.website ?? "",
          timezone: meta.timezone ?? "Africa/Johannesburg",
          avatarUrl: signedAvatar?.signedUrl ?? "",
          avatarPath
        }}
        saved={params.saved}
        error={params.error}
      />
    </StudioShell>
  );
}
