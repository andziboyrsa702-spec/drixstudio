import { notFound } from "next/navigation";
import { requireStudioUser } from "@/lib/studio-data";
import { StudioShell } from "@/components/studio-shell";
import { PlanPageLock } from "@/components/plan-gate";
import { getEffectiveEntitlementsForUser } from "@/lib/server/effective-entitlements";
import { PodcastStudioClient, type PodcastAudioAsset, type PodcastVideoAsset } from "./podcast-studio-client";

type Props = { searchParams: Promise<{ project?: string }> };

export default async function PodcastStudioPage({ searchParams }: Props) {
  const { supabase, user, displayName } = await requireStudioUser();
  const params = await searchParams;

  const { tier, entitlements } = await getEffectiveEntitlementsForUser(supabase, user.id);
  if (!entitlements.capabilities.multiCamPodcast) {
    return (
      <StudioShell
        userEmail={user.email ?? ""}
        displayName={displayName}
        sectionTitle="Podcast Studio"
        sectionSubtitle="Multicamera switching, director controls, transcript editing, audio mastering, episode production and Shorts handoff"
      >
        <PlanPageLock
          featureName="Multi-Cam Podcast Studio"
          description="Switch multiple camera angles with speaker framing, transcript-based cutting, voice mastering, episode management and direct handoff to Shorts Factory."
          requiredTier="creator"
          currentTier={tier}
          highlights={[
            "Multi-camera angle switching & cut-list builder",
            "Transcript-based editing & filler removal",
            "Speaker-focused framing & voice mastering",
            "Direct handoff to Shorts Factory",
          ]}
        />
      </StudioShell>
    );
  }

  const [{ data: projects }, { data: media }] = await Promise.all([
    supabase.from("projects").select("id, name").order("updated_at", { ascending: false }),
    supabase
      .from("media_assets")
      .select("id, project_id, object_path, original_filename, size_bytes, mime_type, media_type")
      .in("media_type", ["video", "audio"])
      .order("created_at", { ascending: false })
      .limit(120)
  ]);

  const requestedProject=(projects??[]).find(p=>p.id===params.project)?.id;
  if(params.project&&!requestedProject)notFound();
  const projectMedia=requestedProject?await supabase.from("media_assets").select("id, project_id, object_path, original_filename, size_bytes, mime_type, media_type").eq("project_id",requestedProject).in("media_type",["video","audio"]).order("created_at",{ascending:false}).limit(120):null;
  const items=Array.from(new Map([...(projectMedia?.data??[]),...(media??[])].map(a=>[a.id,a])).values());
  const paths = items.map(item => item.object_path);
  const signedMap = new Map<string, string>();

  // Single batch signing request for both videos AND background music/audio beds
  if (paths.length > 0) {
    const { data: signedBatch } = await supabase.storage
      .from("project-media")
      .createSignedUrls(paths, 3600);
    for (const entry of signedBatch ?? []) {
      if (entry.path && entry.signedUrl) {
        signedMap.set(entry.path, entry.signedUrl);
      }
    }
  }

  const videos: PodcastVideoAsset[] = items
    .filter(item => item.media_type === "video")
    .map(item => ({
      id: item.id,
      project_id: item.project_id,
      name: item.original_filename,
      url: signedMap.get(item.object_path) ?? null,
      sizeBytes: typeof item.size_bytes === "number" ? item.size_bytes : null,
      mimeType: item.mime_type ?? "video/mp4"
    }));

  const musicAssets: PodcastAudioAsset[] = items
    .filter(item => item.media_type === "audio")
    .map(item => ({
      id: item.id,
      project_id: item.project_id,
      name: item.original_filename,
      url: signedMap.get(item.object_path) ?? null
    }));

  return (
    <StudioShell
      userEmail={user.email ?? ""}
      displayName={displayName}
      sectionTitle="Podcast Studio"
      sectionSubtitle="Multicamera switching, director controls, transcript editing, audio mastering, episode production and Shorts handoff"
    >
      <PodcastStudioClient
        projects={projects ?? []}
        videos={videos}
        musicAssets={musicAssets}
        initialProjectId={requestedProject}
        userId={user.id}
      />
    </StudioShell>
  );
}
