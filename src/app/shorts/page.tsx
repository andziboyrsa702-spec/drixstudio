import { notFound } from "next/navigation";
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
      .select("id, project_id, object_path, original_filename, media_type, size_bytes, mime_type,duration_ms")
      .in("media_type", ["video", "audio", "image"])
      .order("created_at", { ascending: false })
      .limit(150)
  ]);

  const requestedProject=(projects??[]).find(p=>p.id===params.project)?.id;
  if(params.project&&!requestedProject)notFound();
  const projectMedia=requestedProject?await supabase.from("media_assets").select("id, project_id, object_path, original_filename, media_type, size_bytes, mime_type,duration_ms").eq("project_id",requestedProject).in("media_type",["video","audio","image"]).order("created_at",{ascending:false}).limit(150):null;
  const items=Array.from(new Map([...(projectMedia?.data??[]),...(media??[])].map(a=>[a.id,a])).values());
  const paths = items.map(item => item.object_path);
  const signedMap = new Map<string, string>();

  // Single batch signing request instead of up to 150 individual round-trips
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

  const videos: ShortsSourceVideo[] = items
    .filter(item => item.media_type === "video")
    .map(item => ({
      id: item.id,
      project_id: item.project_id,
      name: item.original_filename,
      url: signedMap.get(item.object_path) ?? null,
      sizeBytes: typeof item.size_bytes === "number" ? item.size_bytes : null,
      mimeType: item.mime_type ?? "video/mp4", durationSec:typeof item.duration_ms==="number"?item.duration_ms/1000:0
    }));

  const assets: ShortsFactoryAsset[] = items
    .filter(item => item.media_type === "audio" || item.media_type === "image")
    .map(item => ({
      id: item.id,
      project_id: item.project_id,
      name: item.original_filename,
      media_type: item.media_type as "audio" | "image",
      url: signedMap.get(item.object_path) ?? null
    }));

  return (
    <StudioShell
      userEmail={user.email ?? ""}
      displayName={displayName}
      sectionTitle="Shorts Factory"
      sectionSubtitle="Editorial highlight analysis, word-level captions, adaptive reframing, batch production and durable exports"
    >
      <ShortsFactoryClient
        projects={projects ?? []}
        videos={videos}
        assets={assets}
        initialProjectId={requestedProject}
        userId={user.id}
      />
    </StudioShell>
  );
}
