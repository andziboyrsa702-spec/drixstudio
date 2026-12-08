import { requireStudioUser } from "@/lib/studio-data";
import { StudioShell } from "@/components/studio-shell";
import { BrandStudioClient, type BrandLogoAsset } from "./brand-studio-client";

export default async function BrandPage() {
  const { supabase, user, displayName } = await requireStudioUser();

  const [{ data: projects }, { data: imageAssets }] = await Promise.all([
    supabase.from("projects").select("id, name").order("updated_at", { ascending: false }),
    supabase
      .from("media_assets")
      .select("id, project_id, object_path, original_filename, mime_type, size_bytes")
      .eq("media_type", "image")
      .order("created_at", { ascending: false })
      .limit(100)
  ]);

  const projectList = projects ?? [];
  const projectMap = new Map(projectList.map(p => [p.id, p.name]));

  const logos: BrandLogoAsset[] = await Promise.all(
    (imageAssets ?? []).map(async item => {
      const { data } = await supabase.storage
        .from("project-media")
        .createSignedUrl(item.object_path, 3600);
      return {
        id: item.id,
        project_id: item.project_id,
        projectName: projectMap.get(item.project_id) ?? "Project",
        original_filename: item.original_filename,
        mime_type: item.mime_type,
        size_bytes: item.size_bytes,
        signedUrl: data?.signedUrl ?? null
      };
    })
  );

  return (
    <StudioShell
      userEmail={user.email ?? ""}
      displayName={displayName}
      sectionTitle="Brand Library"
      sectionSubtitle="Transparent PNG logos, lower-third templates, brand palettes and watermark presets"
    >
      <BrandStudioClient projects={projectList} initialLogos={logos} userId={user.id} />
    </StudioShell>
  );
}
