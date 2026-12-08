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

  const [{ data: media }, { data: session }, { data: allProjects }] = await Promise.all([
    supabase
      .from("media_assets")
      .select("id, original_filename, media_type, mime_type, object_path, size_bytes")
      .eq("project_id", projectId)
      .order("created_at", { ascending: false }),
    supabase.from("edit_sessions").select("timeline").eq("project_id", projectId).maybeSingle(),
    supabase
      .from("projects")
      .select("id, name")
      .order("updated_at", { ascending: false })
      .limit(20)
  ]);

  const assets = await Promise.all(
    (media ?? []).map(async a => {
      const { data } = await supabase.storage
        .from("project-media")
        .createSignedUrl(a.object_path, 3600);
      return {
        id: a.id,
        name: a.original_filename,
        type: a.media_type as "video" | "audio" | "image" | "other",
        mimeType: a.mime_type,
        sizeBytes: a.size_bytes,
        url: data?.signedUrl ?? null
      };
    })
  );

  const timeline = Array.isArray(session?.timeline)
    ? (session.timeline as SavedTimelineItem[])
    : [];
  const { specs } = parseProjectDescription(project.description);

  return (
    <VideoEditor
      projectId={project.id}
      projectName={project.name}
      projectSpecs={specs}
      otherProjects={allProjects ?? []}
      userId={user.id}
      initialAssets={assets}
      initialTimeline={timeline}
    />
  );
}
