import Link from "next/link";
import { Plus } from "lucide-react";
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
        "id, project_id, object_path, original_filename, media_type, mime_type, size_bytes, metadata, created_at"
      )
      .order("created_at", { ascending: false })
      .limit(200)
  ]);

  const projectList = projects ?? [];
  const projectMap = new Map(projectList.map(p => [p.id, p.name]));

  const assetList = assets ?? [];
  const signedMap = new Map<string, string>();
  const paths = assetList.map(a => a.object_path).filter((p): p is string => Boolean(p));
  if (paths.length > 0) {
    const { data: batch } = await supabase.storage.from("project-media").createSignedUrls(paths, 3600);
    for (const entry of batch ?? []) {
      if (entry.path && entry.signedUrl) signedMap.set(entry.path, entry.signedUrl);
    }
  }

  const hydrated: LibraryAsset[] = assetList.map(asset => {
    const meta = (asset.metadata && typeof asset.metadata === "object"
      ? asset.metadata
      : {}) as Record<string, unknown>;
    return {
      id: asset.id,
      project_id: asset.project_id,
      projectName: projectMap.get(asset.project_id) ?? "Project",
      object_path: asset.object_path,
      original_filename: asset.original_filename,
      media_type: asset.media_type as LibraryAsset["media_type"],
      mime_type: asset.mime_type,
      size_bytes: asset.size_bytes,
      folder: typeof meta.folder === "string" && meta.folder.trim() ? meta.folder.trim() : "General",
      created_at: asset.created_at,
      signedUrl: signedMap.get(asset.object_path) ?? null
    };
  });

  return (
    <StudioShell
      userEmail={user.email ?? ""}
      displayName={displayName}
      sectionTitle="Media Library"
      actions={
        <Link
          href="/projects?new=1"
          className="inline-flex h-8 items-center gap-1.5 rounded-md bg-[#c91522] px-3 text-[12.5px] font-medium text-white hover:bg-[#ed1c2b]"
        >
          <Plus className="h-3.5 w-3.5" />
          New project
        </Link>
      }
    >
      <MediaLibraryClient projects={projectList} initialAssets={hydrated} userId={user.id} />
    </StudioShell>
  );
}
