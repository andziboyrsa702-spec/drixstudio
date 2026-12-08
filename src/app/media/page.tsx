import Link from "next/link";
import { FolderPlus } from "lucide-react";
import { requireStudioUser } from "@/lib/studio-data";
import { StudioShell } from "@/components/studio-shell";
import { MediaLibraryClient, type LibraryAsset } from "./media-library-client";

export default async function MediaPage() {
  const { supabase, user, displayName } = await requireStudioUser();

  const [{ data: projects }, { data: assets }] = await Promise.all([
    supabase.from("projects").select("id, name").order("updated_at", { ascending: false }),
    supabase
      .from("media_assets")
      .select(
        "id, project_id, object_path, original_filename, media_type, mime_type, size_bytes, created_at"
      )
      .order("created_at", { ascending: false })
      .limit(200)
  ]);

  const projectList = projects ?? [];
  const projectMap = new Map(projectList.map(p => [p.id, p.name]));

  const hydrated: LibraryAsset[] = await Promise.all(
    (assets ?? []).map(async asset => {
      const { data } = await supabase.storage
        .from("project-media")
        .createSignedUrl(asset.object_path, 3600);
      return {
        id: asset.id,
        project_id: asset.project_id,
        projectName: projectMap.get(asset.project_id) ?? "Project",
        object_path: asset.object_path,
        original_filename: asset.original_filename,
        media_type: asset.media_type as LibraryAsset["media_type"],
        mime_type: asset.mime_type,
        size_bytes: asset.size_bytes,
        created_at: asset.created_at,
        signedUrl: data?.signedUrl ?? null
      };
    })
  );

  return (
    <StudioShell
      userEmail={user.email ?? ""}
      displayName={displayName}
      sectionTitle="Media Library"
      sectionSubtitle="Private source footage, audio stems, transparent logos and project assets"
      actions={
        <Link
          href="/projects?new=1"
          className="inline-flex h-8 items-center gap-1.5 rounded-[3px] border border-[#2c323e] bg-[#16191e] px-3 text-[12px] font-medium text-[#dce0e8] hover:border-[#3e4656]"
        >
          <FolderPlus className="h-3.5 w-3.5 text-[#e0a130]" />
          New Project
        </Link>
      }
    >
      <MediaLibraryClient projects={projectList} initialAssets={hydrated} userId={user.id} />
    </StudioShell>
  );
}
