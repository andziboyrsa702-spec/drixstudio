import Link from "next/link";
import { notFound } from "next/navigation";
import { Activity, ArrowLeft, ArrowUpRight, AudioLines, CheckCircle2, Film, FolderOpen, Mic2, Radio, Scissors } from "lucide-react";
import { requireStudioUser } from "@/lib/studio-data";
import { StudioShell } from "@/components/studio-shell";
import { parseProjectDescription, PROJECT_TYPE_LABELS } from "@/lib/types";
import { formatBytes } from "@/lib/timecode";
import { PROJECT_ID_RE, studioProjectHref, type StudioModule } from "@/lib/production-core";

const studios = [
  {id:"live", title:"Live Studio", icon:Radio, detail:"Capture and save programme recordings"},
  {id:"audio",title:"Audio Engineering",icon:AudioLines,detail:"Mix and master project audio"},
  {id:"editor",title:"Video Editor",icon:Film,detail:"Edit the project timeline"},
  {id:"podcast",title:"Podcast Studio",icon:Mic2,detail:"Produce multicamera episodes"},
  {id:"shorts",title:"Shorts Factory",icon:Scissors,detail:"Review and reframe highlights"},
  {id:"media",title:"Media Library",icon:FolderOpen,detail:"Manage the project’s original media"}
] as const;
const panel="rounded-2xl border border-white/[0.12] bg-[rgba(18,18,24,0.68)] shadow-[0_20px_50px_rgba(0,0,0,0.2)] p-5";

export default async function ProductionWorkspace({params}:{params:Promise<{projectId:string}>}) {
  const { projectId } = await params;
  if(!PROJECT_ID_RE.test(projectId)) notFound();
  const {supabase,user,displayName}=await requireStudioUser();
  const project = await supabase.from("projects").select("id,name,description,status,updated_at").eq("id",projectId).maybeSingle();
  if(project.error) throw Error("Project could not be loaded.");
  if(!project.data) notFound();
  const data=project.data;
  const {summary,specs}=parseProjectDescription(data.description);
  const [media,jobs,timeline,counts]=await Promise.all([
    supabase.from("media_assets").select("id,original_filename,media_type,size_bytes,created_at").eq("project_id",projectId).order("created_at",{ascending:false}).limit(12),
    supabase.from("render_jobs").select("id,status,progress,error_message,created_at,output_size_bytes").neq("job_type","proxy").eq("project_id",projectId).order("created_at",{ascending:false}).limit(10),
    supabase.from("edit_sessions").select("updated_at").eq("project_id",projectId).maybeSingle(),
    supabase.from("media_assets").select("id",{count:"exact",head:true}).eq("project_id",projectId)
  ]);
  return <StudioShell userEmail={user.email??""} displayName={displayName} sectionTitle="Production Workspace" sectionSubtitle={data.name}
    actions={<Link href="/projects" className="studio-keycap inline-flex items-center gap-2 rounded-lg px-3 py-2 text-xs"><ArrowLeft size={14}/>Projects</Link>}>
    <div className="mx-auto max-w-[1400px] space-y-5">
      <section className="relative overflow-hidden rounded-2xl border border-[#ff5468]/20 bg-gradient-to-br from-[#39121d] via-[#19151e] to-[#0b0b10] p-6">
        <div className="relative flex flex-wrap items-end justify-between gap-5">
          <div><p className="text-xs text-[#e6a4b0]">{PROJECT_TYPE_LABELS[specs.type]} · {data.status}</p><h1 className="mt-2 text-3xl font-semibold tracking-tight text-white">{data.name}</h1>
          {summary&&<p className="mt-2 text-sm text-zinc-300">{summary}</p>}
          <p className="mt-3 text-sm text-zinc-300">{specs.resolution.toUpperCase()} · {specs.fps} fps · {specs.aspectRatio}</p></div>
          <Link href={studioProjectHref("editor",projectId)} className="inline-flex items-center gap-2 rounded-full bg-gradient-to-b from-[#ff5468] to-[#c4122f] px-4 py-2.5 text-sm font-semibold text-white">Open timeline <ArrowUpRight size={16}/></Link>
        </div>
      </section>
      <div className="grid gap-3 sm:grid-cols-3">
        <div className={panel}><p className="text-xs text-zinc-400">Project assets</p><p className="mt-1 text-2xl font-semibold text-white">{counts.error?"Unavailable":counts.count??0}</p></div>
        <div className={panel}><p className="text-xs text-zinc-400">Saved video timeline</p><p className="mt-1 text-lg font-medium text-white">{timeline.error?"Unavailable":timeline.data?new Date(timeline.data.updated_at).toLocaleDateString():"Not created"}</p></div>
        <div className={panel}><p className="text-xs text-zinc-400">Latest export</p><p className="mt-1 text-lg font-medium capitalize text-white">{jobs.error?"Unavailable":jobs.data?.[0]?.status??"No exports"}</p></div>
      </div>
      <section aria-labelledby="studios"><h2 id="studios" className="mb-3 text-lg font-semibold text-white">Studios</h2>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{studios.map(s=><Link key={s.id} href={studioProjectHref(s.id as StudioModule,projectId)} className={panel+" group flex items-center gap-4 transition hover:border-[#ff5468]/50"}>
        <s.icon className="h-7 w-7 shrink-0 text-[#ff8292]"/><div className="min-w-0 flex-1"><h3 className="font-semibold text-white">{s.title}</h3><p className="mt-1 text-xs text-zinc-400">{s.detail}</p></div><ArrowUpRight size={16} className="text-zinc-500 group-hover:text-white"/></Link>)}</div></section>
      <div className="grid gap-4 lg:grid-cols-2">
        <section className={panel}><h2 className="mb-3 flex items-center gap-2 text-lg font-semibold text-white"><FolderOpen size={19}/>Recent media</h2>
          {media.error?<p role="alert" className="text-sm text-rose-300">Media could not be loaded. Refresh to retry.</p>:!media.data?.length?<p className="text-sm text-zinc-400">No project media. Import files or save a studio recording.</p>:<ul className="divide-y divide-white/10">{media.data.map(a=><li key={a.id} className="flex items-center justify-between gap-3 py-2 text-sm"><span className="min-w-0 truncate text-white">{a.original_filename}</span><span className="shrink-0 text-xs text-zinc-400">{a.media_type} · {formatBytes(a.size_bytes)}</span></li>)}</ul>}
          <Link href={studioProjectHref("media",projectId)} className="mt-4 inline-flex text-sm text-[#ff8292] hover:text-white">Open Media Library</Link>
        </section>
        <section className={panel}><h2 className="mb-3 flex items-center gap-2 text-lg font-semibold text-white"><Activity size={19}/>Recent render jobs</h2>
          {jobs.error?<p role="alert" className="text-sm text-rose-300">Render service data is unavailable.</p>:!jobs.data?.length?<p className="text-sm text-zinc-400">Nothing queued yet.</p>:<ul className="divide-y divide-white/10">{jobs.data.map(j=><li key={j.id} className="py-2 text-sm"><div className="flex justify-between gap-2"><span className="flex items-center gap-2 capitalize text-white">{j.status==="succeeded"&&<CheckCircle2 size={15} className="text-emerald-400"/>}{j.status}</span><span className="text-xs tabular-nums text-zinc-400">{j.progress}% · {new Date(j.created_at).toLocaleDateString()}</span></div>{j.error_message&&<p className="mt-1 text-xs text-rose-300">{j.error_message}</p>}</li>)}</ul>}
          <Link href={studioProjectHref("editor",projectId)} className="mt-4 inline-flex text-sm text-[#ff8292] hover:text-white">Manage video exports</Link>
        </section>
      </div>
    </div>
  </StudioShell>;
}
