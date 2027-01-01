"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AudioLines, ChevronLeft, Download, Maximize, Minimize, CloudDownload, CloudUpload, History } from "lucide-react";

export type StudioMode = "record" | "edit" | "mix" | "master";

/** Which dock tabs belong to each mode. */
export const MODE_TABS: Record<StudioMode, string[]> = {
  record: ["capture"],
  edit: ["editor", "comp"],
  mix: ["mixer", "eq", "dyn", "tune", "fx", "plugins"],
  master: ["master", "analysis"]
};

export function modeForDockKey(key: string): StudioMode | null {
  return (Object.keys(MODE_TABS) as StudioMode[]).find(mode => MODE_TABS[mode].includes(key)) ?? null;
}

const LABELS: Record<StudioMode, string> = { record: "Record", edit: "Edit", mix: "Mix", master: "Master" };

export function StudioModeBar({
  mode, onMode, mixer, onEngineering, onExport, canExport, onError, projects, projectId, onProject, busy, onSave, onOpen, onVersions, onOpenRevision
}: {
  mixer:React.ReactNode;
  onEngineering: () => void;
  onExport: () => void;
  canExport: boolean;
  onError: (message: string) => void;
  mode: StudioMode;
  onMode: (mode: StudioMode) => void;
  projects: Array<{ id: string; name: string }>;
  projectId: string;
  onProject: (id: string) => void;
  busy: boolean;
  onSave: () => void;
  onOpen: () => void;
  onVersions:()=>Promise<Array<{id:string;created_at:string}>>;
  onOpenRevision:(id:string)=>void;
}) {
  const [versions,setVersions]=useState<Array<{id:string;created_at:string}>>([]);
  const [historyOpen,setHistoryOpen]=useState(false);
  const [historyBusy,setHistoryBusy]=useState(false);
  useEffect(()=>{setHistoryOpen(false);setVersions([]);},[projectId]);
  const [full, setFull] = useState(false);
  const [supported, setSupported] = useState(false);
  useEffect(() => {
    const sync = () => setFull(!!document.fullscreenElement);
    setSupported(document.fullscreenEnabled);
    sync();
    document.addEventListener("fullscreenchange", sync);
    return () => document.removeEventListener("fullscreenchange", sync);
  }, []);
  async function toggleFullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch { onError("Full screen is unavailable in this window."); }
  }
  const action = "inline-flex h-8 items-center gap-1.5 rounded-full border border-white/[0.14] bg-white/[0.08] px-3.5 text-[11.5px] font-medium text-white hover:bg-white/[0.15] disabled:opacity-40 cursor-pointer";
  return (
    <header className="studio-titlebar">
      <Link href="/" aria-label="Back to Overview" title="Back to Overview" className="studio-brand">
        <ChevronLeft size={16}/><AudioLines size={23}/><span>Audio Studio</span>
      </Link>
      <div className="flex gap-1 rounded-full border border-white/[0.10] bg-black/30 p-1" role="group" aria-label="Studio mode">
        {(Object.keys(LABELS) as StudioMode[]).map(id => (
          <button
            key={id}
            type="button"
            aria-pressed={mode === id}
            onClick={() => onMode(id)}
            className={`h-7 rounded-full px-4 text-[12px] font-semibold cursor-pointer ${mode === id ? "bg-gradient-to-b from-[#ff5468] to-[#c4122f] text-white" : "text-[#b3aab6] hover:text-white"}`}
          >
            {LABELS[id]}
          </button>
        ))}
      </div>
      <div className="studio-session">
        {projects.length > 0 && (
          <>
            <select
              aria-label="Cloud session project"
              value={projectId}
              disabled={busy||historyBusy}
              onChange={event => {setHistoryOpen(false);onProject(event.target.value);}}
              className="h-8 max-w-[200px] rounded-full border border-white/[0.14] bg-black/30 px-3 text-[11.5px] text-white"
            >
              {projects.map(project => <option key={project.id} value={project.id}>{project.name}</option>)}
            </select>
            <button type="button" disabled={busy} onClick={onSave} className={action}><CloudUpload className="h-3.5 w-3.5" /> Save</button>
            <button type="button" disabled={busy} onClick={onOpen} className={action}><CloudDownload className="h-3.5 w-3.5" /> Open</button>
            <button type="button" disabled={busy||historyBusy} className={action} onClick={async()=>{setHistoryBusy(true);try{setVersions(await onVersions());setHistoryOpen(true);}catch(e){onError(String(e));}finally{setHistoryBusy(false);}}}><History size={14}/>Versions</button>
            {historyOpen&&<div role="dialog" aria-label="Saved audio revisions" className="absolute right-4 top-14 z-50 w-72 rounded-xl border border-white/15 bg-[#18151d] p-3 shadow-2xl">
              <div className="flex justify-between"><b className="text-xs text-white">Project revisions</b><button onClick={()=>setHistoryOpen(false)} className="text-xs text-zinc-300">Close</button></div>
              <div className="mt-2 max-h-64 overflow-y-auto">{versions.length===0?<p className="text-xs text-zinc-400">No immutable versions yet.</p>:versions.map(v=><button key={v.id} type="button" disabled={busy} onClick={()=>{setHistoryOpen(false);onOpenRevision(v.id);}} className="block w-full rounded-md p-2 text-left text-xs text-white hover:bg-white/10">{new Date(v.created_at).toLocaleString()}</button>)}</div>
            </div>}
          </>
        )}
        {mixer}
        <button type="button" className={action} onClick={onEngineering}>Engineering</button>
        <button type="button" className="studio-export" disabled={!canExport} onClick={onExport}><Download size={15}/>Export</button>
        {supported && <button type="button" className="studio-focus" title={full ? "Exit full screen" : "Full screen"} aria-label={full ? "Exit full screen" : "Full screen"} onClick={toggleFullscreen}>
          {full ? <Minimize size={16}/> : <Maximize size={16}/>}
        </button>}
      </div>
    </header>
  );
}
