import Link from "next/link";
import { redirect, notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { VideoEditor } from "./video-editor";
type Props = { params: Promise<{ projectId: string }> };
type SavedClip = { assetId: string; trimStart: number; trimEnd: number };
export default async function EditorPage({ params }: Props) {
 const { projectId } = await params;
 const supabase = await createClient();
 const { data: { user } } = await supabase.auth.getUser();
 if (!user) redirect("/login");
 const { data: project } = await supabase.from("projects").select("id,name").eq("id",projectId).maybeSingle();
 if (!project) notFound();
 const [{data:media},{data:session}] = await Promise.all([
  supabase.from("media_assets").select("id,original_filename,media_type,mime_type,object_path").eq("project_id",projectId).order("created_at",{ascending:false}),
  supabase.from("edit_sessions").select("timeline").eq("project_id",projectId).maybeSingle()
 ]);
 const assets = await Promise.all((media ?? []).map(async a => {
  const {data} = await supabase.storage.from("project-media").createSignedUrl(a.object_path,3600);
  return {id:a.id,name:a.original_filename,type:a.media_type,mimeType:a.mime_type,url:data?.signedUrl ?? null};
 }));
 const timeline = Array.isArray(session?.timeline) ? session.timeline as SavedClip[] : [];
 return <main className="editor-page"><header className="editor-topbar"><Link className="brand" href="/"><span className="brand-mark">D</span><span>DRIX<span className="brand-light">STUDIO</span></span></Link><div className="editor-project-name"><span>VIDEO EDITOR</span><strong>{project.name}</strong></div><Link className="editor-exit" href="/projects"><ArrowLeft size={15}/> Projects</Link></header><VideoEditor projectId={project.id} assets={assets} initialTimeline={timeline}/></main>;
}
