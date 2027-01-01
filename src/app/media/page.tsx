import { notFound } from "next/navigation";
import Link from "next/link";
import { Plus } from "lucide-react";
import { requireStudioUser } from "@/lib/studio-data";
import { StudioShell } from "@/components/studio-shell";
import { formatBytes } from "@/lib/timecode";
import { MediaLibraryClient, MediaUploadHeaderButton, type LibraryAsset } from "./media-library-client";

export default async function MediaPage({searchParams}:{searchParams:Promise<{project?:string}>}) {
  const { supabase, user, displayName } = await requireStudioUser();

  const params=await searchParams;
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

  const selectedProject=projectList.find(p=>p.id===params.project)?.id;
  if(params.project&&!selectedProject)notFound();
  const extra=selectedProject?await supabase.from("media_assets").select("id,project_id,object_path,original_filename,media_type,mime_type,size_bytes,metadata,created_at").eq("project_id",selectedProject).order("created_at",{ascending:false}).limit(200):null;
  const assetList = Array.from(new Map([...(extra?.data??[]),...(assets??[])].map(a=>[a.id,a])).values());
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

  const totalBytes = hydrated.reduce((sum, a) => sum + (a.size_bytes ?? 0), 0);

  return (
    <StudioShell
      userEmail={user.email ?? ""}
      displayName={displayName}
      sectionTitle="Media Library"
      sectionSubtitle={`${hydrated.length} file${hydrated.length === 1 ? "" : "s"} · ${formatBytes(totalBytes)} across your projects`}
      actions={
        <div className="flex items-center gap-2">
          <Link
            href="/projects?new=1"
            className="inline-flex h-8 items-center gap-1.5 rounded-[9px] border border-white/[0.15] bg-white/[0.06] px-3 text-[12px] font-medium text-[#f6f2f3] transition hover:bg-white/[0.10]"
          >
            <Plus className="h-3.5 w-3.5 text-[#aea1a5]" />
            New project
          </Link>
          <MediaUploadHeaderButton />
        </div>
      }
    >
      <MediaLibraryClient projects={projectList} initialAssets={hydrated} userId={user.id} initialProjectId={selectedProject} />
    </StudioShell>
  );
}
