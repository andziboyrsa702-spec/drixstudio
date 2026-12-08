import Link from "next/link";
import { redirect } from "next/navigation";
import { Film, FolderPlus, LogOut, Plus } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { createProject, signOut } from "@/app/auth/actions";

type Props = { searchParams: Promise<{ error?: string; created?: string }> };

export default async function ProjectsPage({ searchParams }: Props) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const [{ data: projects, error }, params] = await Promise.all([
    supabase.from("projects").select("id,name,description,status,updated_at").order("updated_at", { ascending: false }),
    searchParams
  ]);
  return (
    <main className="projects-page">
      <header className="projects-top"><Link className="brand" href="/"><span className="brand-mark">D</span><span>DRIX<span className="brand-light">STUDIO</span></span></Link><div className="projects-user"><span>{user.email}</span><form action={signOut}><button className="signout-button" type="submit"><LogOut size={15}/> Sign out</button></form></div></header>
      <section className="projects-content">
        <div className="eyebrow">PRODUCTION WORKSPACE</div><h1>Your projects.</h1><p className="projects-lead">Every production starts with a project. Keep your footage, edits and deliverables organised in one place.</p>
        <div className="project-create-panel"><div className="create-icon"><FolderPlus size={22}/></div><div className="create-copy"><h2>Create a project</h2><p>Set up a home for your next production.</p></div><form action={createProject} className="project-create-form"><input name="name" placeholder="Project name" aria-label="Project name" maxLength={120} required/><input name="description" placeholder="Description (optional)" aria-label="Project description" maxLength={500}/><button className="primary-button" type="submit"><Plus size={16}/> Create project</button></form></div>
        {params.error && <p className="form-alert">{params.error}</p>}
        {params.created && <p className="form-success">Project created successfully.</p>}
        <div className="projects-heading"><h2>All projects</h2><span>{projects?.length ?? 0} projects</span></div>
        {error ? <div className="empty-state"><h3>Could not load projects</h3><p>{error.message}</p><p>Check that the Supabase migration has been applied to your project.</p></div> : projects?.length ? <div className="projects-grid">{projects.map(project=><article className="project-card" key={project.id}><div className="project-card-top"><span className="project-icon"><Film size={19}/></span><span className="project-status">{project.status}</span></div><h3>{project.name}</h3><p>{project.description || "No description added."}</p><div className="project-card-bottom"><span>Updated {new Date(project.updated_at).toLocaleDateString()}</span><Link className="project-open-editor" href={`/editor/${project.id}`}>Open editor →</Link></div></article>)}</div> : <div className="empty-state"><div className="empty-icon"><FolderPlus size={24}/></div><h3>Your production space is ready.</h3><p>Create your first project above. Your project library will appear here.</p></div>}
      </section>
    </main>
  );
}