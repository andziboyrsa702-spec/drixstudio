import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowUpRight, Film, FolderOpen, Plus, Settings2, Upload } from "lucide-react";
import { createClient } from "@/lib/supabase/server";

export default async function HomePage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return (
    <main className="studio-shell studio-home">
      <section className="main-panel">
        <header className="topbar"><div className="brand"><span className="brand-mark">D</span><span>DRIX<span className="brand-light">STUDIO</span></span></div><Link className="workspace-link" href="/login">Sign in <ArrowUpRight size={13}/></Link></header>
        <div className="content studio-content"><section className="dashboard-heading"><div><div className="eyebrow">DRIX STUDIO / PRODUCTION WORKSPACE</div><h1>Production workspace</h1><p>Video, podcast and audio production in one place.</p></div><Link className="primary-button" href="/login">Open workspace</Link></section></div>
      </section>
    </main>
  );
  const { data: projects, error } = await supabase
    .from("projects")
    .select("id,name,status,updated_at")
    .order("updated_at", { ascending: false })
    .limit(8);

  return (
    <main className="studio-shell studio-home">
      <aside className="sidebar">
        <Link className="brand" href="/"><span className="brand-mark">D</span><span>DRIX<span className="brand-light">STUDIO</span></span></Link>
        <div className="workspace-label">WORKSPACE</div>
        <nav className="nav-list">
          <Link className="nav-item active" href="/"><FolderOpen size={16}/> Overview</Link>
          <Link className="nav-item" href="/projects"><Film size={16}/> Projects</Link>
          <Link className="nav-item" href="/media"><Upload size={16}/> Media library</Link>
        </nav>
        <div className="sidebar-bottom">
          <div className="account-card"><div className="avatar">D</div><div><strong>DRIX STUDIO</strong><small>{user.email}</small></div></div>
        </div>
      </aside>
      <section className="main-panel">
        <header className="topbar">
          <div className="breadcrumb">Workspace <span>/</span> Overview</div>
          <div className="top-actions"><span className="system-status">SIGNED IN</span><Link className="workspace-link" href="/projects">All projects <ArrowUpRight size={13}/></Link></div>
        </header>
        <div className="content studio-content">
          <section className="dashboard-heading">
            <div><div className="eyebrow">DRIX STUDIO / PRODUCTION WORKSPACE</div><h1>Projects</h1><p>Your productions, source media and editing sessions in one workspace.</p></div>
            <Link className="primary-button" href="/projects"><Plus size={15}/> New project</Link>
          </section>
          <section className="dashboard-section">
            <div className="dashboard-section-head"><h2>Recent projects</h2><Link href="/projects">View all <ArrowUpRight size={13}/></Link></div>
            {error ? <div className="dashboard-empty">Projects could not be loaded: {error.message}</div> : projects?.length ? (
              <div className="project-table">
                <div className="project-table-row project-table-header"><span>NAME</span><span>STATUS</span><span>LAST MODIFIED</span><span></span></div>
                {projects.map(project => <Link className="project-table-row" href={`/editor/${project.id}`} key={project.id}>
                  <span className="project-table-name"><Film size={15}/><strong>{project.name}</strong></span>
                  <span className="project-table-status">{project.status}</span>
                  <span className="project-table-date">{new Date(project.updated_at).toLocaleDateString()}</span>
                  <span className="project-table-open">Open <ArrowUpRight size={13}/></span>
                </Link>)}
              </div>
            ) : <div className="dashboard-empty"><strong>No projects yet</strong><span>Create a project to start importing footage and editing.</span><Link href="/projects">Create your first project <ArrowUpRight size={13}/></Link></div>}
          </section>
          <section className="dashboard-section">
            <div className="dashboard-section-head"><h2>Production resources</h2><span>AVAILABLE WORKSPACES</span></div>
            <div className="resource-list">
              <Link href="/projects"><Film size={17}/><span><strong>Video editing</strong><small>Open a project to work with source media, preview, trim and arrange clips.</small></span><ArrowUpRight size={14}/></Link>
              <Link href="/media"><Upload size={17}/><span><strong>Media library</strong><small>Upload and manage project footage, audio and graphic assets.</small></span><ArrowUpRight size={14}/></Link>
              <div className="resource-disabled"><Settings2 size={17}/><span><strong>Podcast, audio and publishing tools</strong><small>Not implemented yet — these remain on the engineering roadmap.</small></span><span className="resource-state">PLANNED</span></div>
            </div>
          </section>
          <footer>DRIX STUDIO <span>·</span> Production workspace</footer>
        </div>
      </section>
    </main>
  );
}
