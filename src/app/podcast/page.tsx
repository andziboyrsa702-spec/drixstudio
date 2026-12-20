import { requireStudioUser } from "@/lib/studio-data";
import { StudioShell } from "@/components/studio-shell";
import { PodcastStudioClient, type PodcastVideoAsset } from "./podcast-studio-client";

type Props = { searchParams: Promise<{ project?: string }> };

export default async function PodcastStudioPage({ searchParams }: Props) {
  const { supabase, user, displayName } = await requireStudioUser();
  const params = await searchParams;

  const [{ data: projects }, { data: media }] = await Promise.all([
    supabase.from("projects").select("id, name").order("updated_at", { ascending: false }),
    supabase
      .from("media_assets")
      .select("id, project_id, object_path, original_filename, size_bytes, mime_type")
      .eq("media_type", "video")
      .order("created_at", { ascending: false })
      .limit(100)
  ]);

  const items = media ?? [];
  const paths = items.map(item => item.object_path);
  const signedMap = new Map<string, string>();

  // Single batch signing request instead of up to 100 individual round-trips.
  // Dramatically speeds up switching from Live Studio (or any route) to Podcast Studio.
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

  const videos: PodcastVideoAsset[] = items.map(item => ({
    id: item.id,
    project_id: item.project_id,
    name: item.original_filename,
    url: signedMap.get(item.object_path) ?? null,
    sizeBytes: typeof item.size_bytes === "number" ? item.size_bytes : null,
    mimeType: item.mime_type ?? "video/mp4"
  }));

  return (
    <StudioShell
      userEmail={user.email ?? ""}
      displayName={displayName}
      sectionTitle="Podcast Studio"
      sectionSubtitle="Multi-camera angle switching, synced Split/PiP, in-studio recording, auto-switch & chapter export"
    >
      <PodcastStudioClient
        projects={projects ?? []}
        videos={videos}
        initialProjectId={params.project}
        userId={user.id}
      />
    </StudioShell>
  );
}
