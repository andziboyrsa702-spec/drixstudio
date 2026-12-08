import Link from "next/link";
import {
  AudioLines, ArrowUpRight, Clapperboard, Clock3, Film, FolderOpen,
  Layers3, Plus, Radio, Scissors, Settings2, Sparkles, Upload, Video,
  WandSparkles, Waveform
} from "lucide-react";

const tools = [
  { name: "Video editor", detail: "Build a cut from your source footage.", icon: Film, href: "/projects", state: "AVAILABLE", tone: "live" },
  { name: "Media library", detail: "Keep footage, audio and brand assets together.", icon: FolderOpen, href: "/media", state: "AVAILABLE", tone: "live" },
  { name: "Podcast studio", detail: "A dedicated multicam and recording workflow.", icon: Radio, href: "/projects", state: "IN DEVELOPMENT", tone: "soon" },
  { name: "Audio engineering", detail: "Mixing, cleanup and mastering tools.", icon: AudioLines, href: "/projects", state: "IN DEVELOPMENT", tone: "soon" },
  { name: "Shorts factory", detail: "Turn long-form footage into vertical edits.", icon: Scissors, href: "/projects", state: "IN DEVELOPMENT", tone: "soon" },
  { name: "Creative toolkit", detail: "A home for titles, overlays and finishing tools.", icon: WandSparkles, href: "/projects", state: "IN DEVELOPMENT", tone: "soon" }
];

export default function HomePage() {
  return (
    <main className="studio-shell studio-home">
      <aside className="sidebar">
        <Link className="brand" href="/"><span className="brand-mark">D</span><span>DRIX<span className="brand-light">STUDIO</span></span></Link>
        <div className="workspace-label">YOUR WORKSPACE</div>
        <nav className="nav-list">
          <Link className="nav-item active" href="/"><Layers3 size={17}/> Studio overview</Link>
          <Link className="nav-item" href="/projects"><Film size={17}/> Projects</Link>
          <Link className="nav-item" href="/media"><Upload size={17}/> Media library</Link>
          <a className="nav-item" href="#toolkit"><Clapperboard size={17}/> Production tools</a>
        </nav>
        <div className="sidebar-bottom">
          <a className="nav-item" href="#toolkit"><Settings2 size={17}/> Workspace guide</a>
          <div className="account-card"><div className="avatar">D</div><div><strong>DRIX STUDIO</strong><small>Production workspace</small></div></div>
        </div>
      </aside>

      <section className="main-panel">
        <header className="topbar">
          <div className="breadcrumb">Studio <span>/</span> Overview</div>
          <div className="top-actions"><span className="system-status"><i/> STUDIO WORKSPACE</span><Link className="workspace-link" href="/login">Open workspace <ArrowUpRight size={13}/></Link></div>
        </header>

        <div className="content studio-content">
          <section className="studio-hero">
            <div className="studio-hero-copy">
              <div className="eyebrow"><span className="eyebrow-line"/> THE CREATOR'S PRODUCTION DESK</div>
              <h1>Make every frame<br/><em>mean something.</em></h1>
              <p>One focused workspace for shaping video, building podcasts and finishing sound. Bring your media in, build your edit, and deliver work you are proud to publish.</p>
              <div className="hero-actions">
                <Link className="primary-button" href="/projects"><Plus size={16}/> Create a project</Link>
                <Link className="secondary-button" href="/media"><Upload size={15}/> Import media</Link>
              </div>
            </div>
            <div className="hero-console" aria-label="DRIX Studio production workspace illustration">
              <div className="console-top"><span>DRIX / CONTROL ROOM</span><span className="console-live"><i/> READY</span></div>
              <div className="console-screen">
                <div className="console-crosshair"><span/><span/></div>
                <div className="console-play"><Video size={25}/></div>
                <div className="console-time">00:00:00:00</div>
              </div>
              <div className="console-track-label"><span>VIDEO 01</span><span>AUDIO 01</span><span>MASTER</span></div>
              <div className="console-wave"><i/><i/><i/><i/><i/><i/><i/><i/><i/><i/><i/><i/><i/><i/><i/><i/><i/><i/><i/><i/><i/><i/><i/><i/></div>
              <div className="console-footer"><span>EDITING ENVIRONMENT</span><span>01 — 06</span></div>
            </div>
          </section>

          <section className="studio-start">
            <div className="studio-section-heading"><div><span className="section-kicker">START HERE</span><h2>Move from idea to edit.</h2></div><span className="section-aside">YOUR NEXT PRODUCTION</span></div>
            <div className="studio-start-grid">
              <Link className="studio-start-card studio-start-primary" href="/projects">
                <span className="studio-card-icon"><Plus size={19}/></span>
                <span className="studio-card-copy"><strong>Start a new project</strong><small>Create a dedicated space for your next production.</small><b>OPEN PROJECTS <ArrowUpRight size={13}/></b></span>
                <span className="studio-card-number">01</span>
              </Link>
              <Link className="studio-start-card" href="/media">
                <span className="studio-card-icon"><Upload size={19}/></span>
                <span className="studio-card-copy"><strong>Bring in your media</strong><small>Upload video, audio, images and brand assets.</small><b>OPEN MEDIA LIBRARY <ArrowUpRight size={13}/></b></span>
                <span className="studio-card-number">02</span>
              </Link>
            </div>
          </section>

          <section className="studio-toolkit" id="toolkit">
            <div className="studio-section-heading"><div><span className="section-kicker">THE PRODUCTION SUITE</span><h2>Tools for the whole process.</h2></div><span className="section-aside">BUILT IN STAGES</span></div>
            <div className="studio-tool-grid">
              {tools.map(({name,detail,icon:Icon,href,state,tone},index) => (
                <Link className="studio-tool-card" href={href} key={name}>
                  <div className="studio-tool-top"><span className="studio-tool-icon"><Icon size={18}/></span><span className={`studio-tool-status ${tone}`}>{state}</span></div>
                  <strong>{name}</strong><p>{detail}</p>
                  <span className="studio-tool-bottom"><span>{tone === "live" ? "OPEN WORKSPACE" : "VIEW WORKFLOW"}</span><ArrowUpRight size={14}/></span>
                  <span className="studio-tool-index">0{index + 1}</span>
                </Link>
              ))}
            </div>
          </section>

          <section className="studio-principles">
            <div><Clock3 size={17}/><span><strong>Built for focused work</strong><small>Keep the creative process clear and organised.</small></span></div>
            <div><Sparkles size={17}/><span><strong>Practical tools first</strong><small>No decorative controls pretending to be features.</small></span></div>
            <div><Waveform size={17}/><span><strong>From picture to sound</strong><small>A production workflow designed to grow.</small></span></div>
          </section>
          <footer>DRIX STUDIO <span>·</span> Serious tools for serious production.</footer>
        </div>
      </section>
    </main>
  );
}
