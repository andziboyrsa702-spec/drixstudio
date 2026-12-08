import Link from "next/link";
import { AudioLines, Clapperboard, Film, FolderOpen, Plus, Radio, Scissors, Settings2, Sparkles, Upload, Video } from "lucide-react";

const modules = [
  { name: "Video Editor", detail: "Multitrack editing workspace", icon: Film, status: "Foundation" },
  { name: "Podcast Studio", detail: "Multicam recording and sync", icon: Radio, status: "Planned" },
  { name: "Audio Studio", detail: "Mixing, cleanup and mastering", icon: AudioLines, status: "Planned" },
  { name: "Shorts Factory", detail: "Create vertical edits from long-form video", icon: Scissors, status: "Planned" }
];

export default function HomePage() {
  return (
    <main className="studio-shell">
      <aside className="sidebar">
        <Link className="brand" href="/"><span className="brand-mark">D</span><span>DRIX<span className="brand-light">STUDIO</span></span></Link>
        <div className="workspace-label">WORKSPACE</div>
        <nav className="nav-list">
          <a className="nav-item active" href="#overview"><FolderOpen size={17}/> Overview</a>
          <a className="nav-item" href="#projects"><Film size={17}/> Projects</a>\n          <Link className="nav-item" href="/media"><Upload size={17}/> Media library</Link>
          <a className="nav-item" href="#modules"><Clapperboard size={17}/> Production tools</a>
        </nav>
        <div className="sidebar-bottom"><a className="nav-item" href="#settings"><Settings2 size={17}/> Settings</a><div className="account-card"><div className="avatar">DS</div><div><strong>Studio workspace</strong><small>Local preview</small></div></div></div>
      </aside>
      <section className="main-panel" id="overview">
        <header className="topbar"><div className="breadcrumb">Workspace <span>/</span> Overview</div><div className="top-actions"><span className="system-status"><i/> Workspace foundation</span><Link className="workspace-link" href="/login">Sign in / Open workspace</Link></div></header>
        <div className="content">
          <section className="welcome-row"><div><div className="eyebrow">PRODUCTION WORKSPACE</div><h1>Make something<br/><em>worth watching.</em></h1><p>Your production desk for video, podcasts and sound. Start a project and build from raw footage to final delivery.</p></div><div className="welcome-art" aria-hidden="true"><div className="art-ring ring-one"/><div className="art-ring ring-two"/><div className="art-core"><Video size={34}/></div><span className="art-tag">REC <i/></span></div></section>
          <section className="quick-actions" id="projects"><div><span className="section-kicker">GET STARTED</span><h2>Start a production</h2></div><Link className="primary-button" href="/login"><Plus size={17}/> Start a project</Link></section>
          <div className="start-grid"><article className="start-card upload-card"><div className="card-icon"><Upload size={20}/></div><div><h3>Bring in your media</h3><p>Footage, audio recordings, images and brand assets will live in one organised media library.</p><Link className="text-link" href="/media">Open media library</Link></div></article><article className="start-card"><div className="card-icon"><Sparkles size={20}/></div><div><h3>Build your first project</h3><p>Organise your edit, manage versions and move from rough cut to final export.</p><span className="text-link">Project workspace · Coming next</span></div></article></div>
          <section className="modules-section" id="modules"><div className="section-heading"><div><span className="section-kicker">THE TOOLKIT</span><h2>Production modules</h2></div><span className="muted">Built in focused stages</span></div><div className="module-grid">{modules.map(({name,detail,icon:Icon,status})=><article className="module-card" key={name}><div className="module-top"><span className="module-icon"><Icon size={19}/></span><span className={status === "Foundation" ? "status status-live" : "status"}>{status}</span></div><h3>{name}</h3><p>{detail}</p></article>)}</div></section>
          <footer>DRIX STUDIO <span>·</span> Built for serious production.</footer>
        </div>
      </section>
    </main>
  );
}