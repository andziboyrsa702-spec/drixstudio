import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, AudioLines, FileImage, Film, FolderOpen, Image as ImageIcon } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { MediaUploader } from "./media-uploader";

type MediaAsset = {
  id: string;
  project_id: string;
  object_path: string;
  original_filename: string;
  media_type: "video" | "audio" | "image" | "other";
  mime_type: string | null;
  size_bytes: number | null;
  created_at: string;
};

function formatBytes(bytes: number | null) {
  if (bytes === null) return "Size unavailable";
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function MediaIcon({ type }: { type: MediaAsset["media_type"] }) {
  if (type === "video") return <Film size={18}/>;
  if (type === "audio") return <AudioLines size={18}/>;
  if (type === "image") return <ImageIcon size={18}/>;
  return <FileImage size={18}/>;
}

export default async function MediaPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const [{ data: projects, error: projectsError }, { data: assets, error: assetsError }] = await Promise.all([
    supabase.from("projects").select("id,name").order("name"),
    supabase.from("media_assets").select("id,project_id,object_path,original_filename,media_type,mime_type,size_bytes,created_at").order("created_at", { ascending: false }).limit(200)
  ]);

  const projectList = projects ?? [];
  const projectNames = new Map(projectList.map(project => [project.id, project.name]));
  const media = (assets ?? []) as MediaAsset[];
  const signed = await Promise.all(media.map(async asset => {
    const { data } = await supabase.storage.from("project-media").createSignedUrl(asset.object_path, 60 * 60);
    return [asset.id, data?.signedUrl ?? null] as const;
  }));
  const signedUrls = new Map(signed);

  return (
    <main className="media-page">
      <header className="projects-top">
        <Link className="brand" href="/"><span className="brand-mark">D</span><span>DRIX<span className="brand-light">STUDIO</span></span></Link>
        <Link className="media-back-link" href="/projects"><ArrowLeft size={15}/> Projects</Link>
      </header>
      <section className="media-content">
        <div className="eyebrow">ASSET MANAGEMENT</div>
        <h1>Media library.</h1>
        <p className="projects-lead">A private home for the source footage, recordings and images used in your productions.</p>
        {projectsError && <p className="form-alert">Could not load projects: {projectsError.message}</p>}
        {assetsError && <p className="form-alert">Could not load media records: {assetsError.message}. Apply the Supabase database migrations first.</p>}
        <MediaUploader projects={projectList} userId={user.id}/>
        <div className="media-library-heading"><div><span className="section-kicker">YOUR ASSETS</span><h2>Library files</h2></div><span>{media.length} files shown · latest 200</span></div>
        {media.length ? (
          <div className="media-list">
            {media.map(asset => {
              const url = signedUrls.get(asset.id);
              return <article className="media-row" key={asset.id}>
                <span className="media-file-icon"><MediaIcon type={asset.media_type}/></span>
                <div className="media-file-main"><strong title={asset.original_filename}>{asset.original_filename}</strong><span>{projectNames.get(asset.project_id) ?? "Project"} · {asset.mime_type || asset.media_type}</span></div>
                <span className="media-file-size">{formatBytes(asset.size_bytes)}</span>
                <span className="media-file-date">{new Date(asset.created_at).toLocaleDateString()}</span>
                {url ? <a className="media-open-link" href={url} target="_blank" rel="noreferrer">Open file</a> : <span className="media-unavailable">Unavailable</span>}
              </article>;
            })}
          </div>
        ) : !assetsError ? (
          <div className="empty-state media-empty-state"><div className="empty-icon"><FolderOpen size={23}/></div><h3>Your media library is empty.</h3><p>Choose a project above and upload your first source files. They will remain private to authorised project members.</p></div>
        ) : null}
      </section>
    </main>
  );
}
