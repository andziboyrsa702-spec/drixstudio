"use client";

import { CloudDownload, CloudUpload } from "lucide-react";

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
  mode, onMode, projects, projectId, onProject, busy, onSave, onOpen
}: {
  mode: StudioMode;
  onMode: (mode: StudioMode) => void;
  projects: Array<{ id: string; name: string }>;
  projectId: string;
  onProject: (id: string) => void;
  busy: boolean;
  onSave: () => void;
  onOpen: () => void;
}) {
  const action = "inline-flex h-8 items-center gap-1.5 rounded-full border border-white/[0.14] bg-white/[0.08] px-3.5 text-[11.5px] font-medium text-white hover:bg-white/[0.15] disabled:opacity-40 cursor-pointer";
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.10] bg-white/[0.04] px-3 py-2">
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
      <div className="flex flex-wrap items-center gap-2">
        {projects.length === 0 ? (
          <span className="text-[11.5px] text-[#b3aab6]">Create a project to save sessions to the cloud</span>
        ) : (
          <>
            <select
              aria-label="Cloud session project"
              value={projectId}
              onChange={event => onProject(event.target.value)}
              className="h-8 max-w-[200px] rounded-full border border-white/[0.14] bg-black/30 px-3 text-[11.5px] text-white"
            >
              {projects.map(project => <option key={project.id} value={project.id}>{project.name}</option>)}
            </select>
            <button type="button" disabled={busy} onClick={onSave} className={action}><CloudUpload className="h-3.5 w-3.5" /> Save session</button>
            <button type="button" disabled={busy} onClick={onOpen} className={action}><CloudDownload className="h-3.5 w-3.5" /> Open saved</button>
          </>
        )}
      </div>
    </div>
  );
}
