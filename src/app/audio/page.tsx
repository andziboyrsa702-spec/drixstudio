import { notFound } from "next/navigation";
import { requireStudioUser } from "@/lib/studio-data";
import "./studio.css";
import { AudioStudioClient, type StudioAudioAsset } from "./audio-studio-client";

type Props = { searchParams: Promise<{ project?: string }> };

export default async function AudioStudioPage({ searchParams }: Props) {
  const { supabase, user } = await requireStudioUser();
  const params = await searchParams;

  const [{ data: projects }, { data: media }, { data: preferenceRow }] = await Promise.all([
    supabase.from("projects").select("id, name").order("updated_at", { ascending: false }),
    supabase
      .from("media_assets")
      .select("id, project_id, object_path, original_filename, media_type")
      .in("media_type", ["audio", "video"])
      .order("created_at", { ascending: false })
      .limit(100),
    supabase.from("user_preferences").select("preferences").eq("user_id", user.id).maybeSingle()
  ]);

  const rawPreferences = preferenceRow?.preferences && typeof preferenceRow.preferences === "object" ? preferenceRow.preferences as Record<string, unknown> : {};
  const initialSampleRate = [44100, 48000, 96000].includes(Number(rawPreferences.defaultSampleRate)) ? Number(rawPreferences.defaultSampleRate) as 44100 | 48000 | 96000 : 48000;
  const projectMap = new Map((projects ?? []).map(p => [p.id, p.name]));
  const requestedProject=(projects??[]).find(p=>p.id===params.project)?.id;
  if(params.project&&!requestedProject)notFound();
  const projectMedia=requestedProject?await supabase.from("media_assets").select("id, project_id, object_path, original_filename, media_type").eq("project_id",requestedProject).in("media_type",["audio","video"]).order("created_at",{ascending:false}).limit(100):null;
  const mediaList=Array.from(new Map([...(projectMedia?.data??[]),...(media??[])].map(a=>[a.id,a])).values());
  const signedMap = new Map<string, string>();
  const paths = mediaList.map(m => m.object_path).filter((p): p is string => Boolean(p));
  if (paths.length > 0) {
    const { data: batch } = await supabase.storage.from("project-media").createSignedUrls(paths, 3600);
    for (const entry of batch ?? []) {
      if (entry.path && entry.signedUrl) signedMap.set(entry.path, entry.signedUrl);
    }
  }
  const assets: StudioAudioAsset[] = mediaList.map(item => ({
    id: item.id,
    project_id: item.project_id,
    projectName: projectMap.get(item.project_id) ?? "Project",
    name: item.original_filename,
    media_type: item.media_type,
    url: signedMap.get(item.object_path) ?? null
  }));

  return (
    <AudioStudioClient key={requestedProject??"unassigned"} userId={user.id} assets={assets} initialProjectId={requestedProject} initialSampleRate={initialSampleRate} projects={projects ?? []} />
  );
}
