import { requireStudioUser } from "@/lib/studio-data";
import { StudioShell } from "@/components/studio-shell";
import { ShortsFactoryClient, type ShortsSourceVideo } from "./shorts-factory-client";

type Props = { searchParams: Promise<{ project?: string }> };

export default async function ShortsFactoryPage({ searchParams }: Props) {
  const { supabase, user, displayName } = await requireStudioUser();
  const params = await searchParams;

  const [{ data: projects }, { data: media }] = await Promise.all([
    supabase.from("projects").select("id, name").order("updated_at", { ascending: false }),
    supabase
      .from("media_assets")
      .select("id, project_id, object_path, original_filename")
      .eq("media_type", "video")
      .order("created_at", { ascending: false })
      .limit(100)
  ]);

  const videos: ShortsSourceVideo[] = await Promise.all(
    (media ?? []).map(async item => {
      const { data } = await supabase.storage
        .from("project-media")
        .createSignedUrl(item.object_path, 3600);
      return {
        id: item.id,
        project_id: item.project_id,
        name: item.original_filename,
        url: data?.signedUrl ?? null
      };
    })
  );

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
        initialProjectId={params.project}
      />
    </StudioShell>
  );
}
