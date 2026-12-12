import { requireStudioUser } from "@/lib/studio-data";
import { StudioShell } from "@/components/studio-shell";
import { ShortsFactoryClient, type ShortsFactoryAsset, type ShortsSourceVideo } from "./shorts-factory-client";

type Props = { searchParams: Promise<{ project?: string }> };

export default async function ShortsFactoryPage({ searchParams }: Props) {
  const { supabase, user, displayName } = await requireStudioUser();
  const params = await searchParams;

  const [{ data: projects }, { data: media }] = await Promise.all([
    supabase.from("projects").select("id, name").order("updated_at", { ascending: false }),
    supabase
      .from("media_assets")
      .select("id, project_id, object_path, original_filename, media_type")
      .in("media_type", ["video", "audio", "image"])
      .order("created_at", { ascending: false })
      .limit(150)
  ]);

  const signedAssets = await Promise.all(
    (media ?? []).map(async item => {
      const { data } = await supabase.storage
        .from("project-media")
        .createSignedUrl(item.object_path, 3600);
      return {
        id: item.id,
        project_id: item.project_id,
        name: item.original_filename,
        media_type: item.media_type,
        url: data?.signedUrl ?? null
      };
    })
  );
  const videos: ShortsSourceVideo[] = signedAssets
    .filter(item => item.media_type === "video")
    .map(item => ({ id: item.id, project_id: item.project_id, name: item.name, url: item.url }));
  const assets: ShortsFactoryAsset[] = signedAssets
    .filter(item => item.media_type === "audio" || item.media_type === "image")
    .map(item => ({
      id: item.id,
      project_id: item.project_id,
      name: item.name,
      media_type: item.media_type as "audio" | "image",
      url: item.url
    }));

  return (
    <StudioShell
      userEmail={user.email ?? ""}
      displayName={displayName}
      sectionTitle="Shorts Factory"
      sectionSubtitle="Audio-peak highlight detection, vertical 9:16 / 4:5 / 1:1 reframing and candidate clip approval"
    >
      <ShortsFactoryClient
        projects={projects ?? []}
        videos={videos}
        assets={assets}
        initialProjectId={params.project}
      />
    </StudioShell>
  );
}
