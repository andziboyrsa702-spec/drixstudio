import { notFound } from "next/navigation";
import { requireStudioUser } from "@/lib/studio-data";
import { parseProjectDescription, type SavedTimelineItem } from "@/lib/types";
import { VideoEditor } from "./video-editor";

type Props = { params: Promise<{ projectId: string }> };

export default async function EditorPage({ params }: Props) {
  const { projectId } = await params;
  const { supabase, user } = await requireStudioUser();

  const { data: project } = await supabase
    .from("projects")
    .select("id, name, description")
    .eq("id", projectId)
    .maybeSingle();

  if (!project) notFound();

  const [{ data: media }, { data: sharedLogos }, { data: session }, { data: allProjects }, { data: preferenceRow }, { data: brandKitRows }] = await Promise.all([
    supabase
      .from("media_assets")
      .select("id, original_filename, media_type, mime_type, object_path, size_bytes")
      .eq("project_id", projectId)
      .order("created_at", { ascending: false }),
    supabase
      .from("media_assets")
      .select("id, original_filename, media_type, mime_type, object_path, size_bytes")
      .eq("media_type", "image")
      .order("created_at", { ascending: false })
      .limit(40),
    supabase.from("edit_sessions").select("timeline,updated_at").eq("project_id", projectId).maybeSingle(),
    supabase
      .from("projects")
      .select("id, name")
      .order("updated_at", { ascending: false })
      .limit(20),
    supabase.from("user_preferences").select("preferences").eq("user_id", user.id).maybeSingle(),
    supabase
      .from("brand_kits")
      .select("id, name, identity")
      .order("updated_at", { ascending: false })
      .limit(12)
  ]);

  const seenAssetIds = new Set<string>();
  const combinedMedia = [...(media ?? []), ...(sharedLogos ?? [])].filter(asset => {
    if (seenAssetIds.has(asset.id)) return false;
    seenAssetIds.add(asset.id);
    return true;
  });

  // Single batched signed-URL RPC instead of N sequential storage round-trips (eliminates multi-second load stall)
  const signedMap = new Map<string, string>();
  if (combinedMedia.length > 0) {
    const paths = combinedMedia.map(a => a.object_path);
    const { data: batchSigned } = await supabase.storage
      .from("project-media")
      .createSignedUrls(paths, 3600);
    if (Array.isArray(batchSigned)) {
      for (const item of batchSigned) {
        if (item.path && item.signedUrl) {
          signedMap.set(item.path, item.signedUrl);
        }
      }
    }
  }

  const assets = combinedMedia.map(a => ({
    id: a.id,
    name: a.original_filename,
    type: a.media_type as "video" | "audio" | "image" | "other",
    mimeType: a.mime_type,
    sizeBytes: a.size_bytes,
    url: signedMap.get(a.object_path) ?? null
  }));

  const preferenceData = preferenceRow?.preferences && typeof preferenceRow.preferences === "object" ? preferenceRow.preferences as Record<string, unknown> : {};
  const autosaveSeconds = Math.max(5, Math.min(120, Number(preferenceData.autosaveSeconds) || 15));

  const timeline = Array.isArray(session?.timeline)
    ? (session.timeline as SavedTimelineItem[])
    : [];
  const { specs } = parseProjectDescription(project.description);

  const brandKits = (brandKitRows ?? []).map(row => {
    const idObj = row.identity && typeof row.identity === "object" ? (row.identity as Record<string, unknown>) : {};
    return {
      id: String(row.id),
      name: String(row.name || "Brand Kit"),
      primaryColor: typeof idObj.primaryColor === "string" ? idObj.primaryColor : "#f5f6f8",
      accentColor: typeof idObj.accentColor === "string" ? idObj.accentColor : "#c91522",
      surfaceColor: typeof idObj.surfaceColor === "string" ? idObj.surfaceColor : "#101216"
    };
  });

  return (
    <VideoEditor
      projectId={project.id}
      projectName={project.name}
      projectSpecs={specs}
      otherProjects={allProjects ?? []}
      brandKits={brandKits}
      userId={user.id}
      autosaveSeconds={autosaveSeconds}
      initialAssets={assets}
      initialTimeline={timeline}
      initialUpdatedAt={session?.updated_at??null}
    />
  );
}
