"use client";

import { useEffect, useState } from "react";

type DesktopState = {
  appVersion: string;
  platform: string;
  state: {
    recentWorkspaces: string[];
    recentProjects: { route: string; name: string; lastOpenedAt?: string }[];
    preferences: { launchAtLogin: boolean; checkForUpdates: boolean };
  };
};
type DesktopApi = {
  isDesktop: true;
  getDesktopState: () => Promise<{ ok: boolean; state: DesktopState["state"]; appVersion: string; platform: string }>;
  chooseWorkspaceFolder: () => Promise<{ ok: boolean; folder?: string; state?: DesktopState["state"] }>;
  openLocalFolder: (folder: string) => Promise<{ ok: boolean; error?: string }>;
  openRecentProject: (route: string) => Promise<{ ok: boolean; error?: string }>;
  chooseMediaFiles: () => Promise<{ ok: boolean; files: string[] }>;
  updatePreferences: (preferences: Partial<DesktopState["state"]["preferences"]>) => Promise<{ ok: boolean; state?: DesktopState["state"] }>;
  checkForUpdates: () => Promise<{ ok: boolean; version?: string | null; error?: string }>;
  onUpdateStatus: (callback: (status: { status: string; version?: string; percent?: number; message?: string }) => void) => () => void;
  encodeStereo?: (pcm:ArrayBuffer,rate:number,format:string)=>Promise<{ok:boolean;data?:ArrayBuffer;rate?:number;error?:string}>;
  getAudioEngineStatus: () => Promise<{ ok: boolean; running?: boolean; ready?: boolean }>;
  startAudioEngine: () => Promise<{ ok: boolean; unavailable?: boolean; error?: string }>;
  sendAudioEngineCommand: (command: string, args?: Record<string, unknown>) => Promise<Record<string, unknown>>;
  stopAudioEngine: () => Promise<{ ok: boolean }>;
  onAudioEngineStatus: (callback: (status: { status: string; detail: string; at: string }) => void) => () => void;
};
declare global {
  interface Window { drixDesktop?: DesktopApi }
}

export function DesktopWorkspacePanel() {
  const [data, setData] = useState<DesktopState | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [isDesktop, setIsDesktop] = useState(false);

  useEffect(() => {
    const desktop = window.drixDesktop;
    if (!desktop?.isDesktop) return;
    setIsDesktop(true);
    void desktop.getDesktopState().then(result => {
      if (result.ok) setData({ appVersion: result.appVersion, platform: result.platform, state: result.state });
    });
    return desktop.onUpdateStatus(status => {
      if (status.status === "available") setMessage(`Version ${status.version} is available. Use Help → Check for Updates.`);
      else if (status.status === "current") setMessage(`DRIX STUDIO ${status.version} is up to date.`);
      else if (status.status === "downloading") setMessage(`Downloading update: ${status.percent ?? 0}%`);
      else if (status.status === "downloaded") setMessage(`Version ${status.version} is ready to install.`);
      else if (status.status === "error") setMessage(status.message || "Update check failed.");
    });
  }, []);

  const api = typeof window !== "undefined" ? window.drixDesktop : undefined;
  const chooseFolder = async () => {
    if (!api) return;
    setBusy(true);
    try {
      const result = await api.chooseWorkspaceFolder();
      if (result.ok && result.state && data) setData({ ...data, state: result.state });
      if (result.ok) setMessage("Workspace folder added to Recent Workspaces.");
    } finally { setBusy(false); }
  };
  const chooseMedia = async () => {
    if (!api) return;
    const result = await api.chooseMediaFiles();
    setMessage(result.ok ? `${result.files.length} media file(s) selected. Import them into a project using Media Library upload.` : "Media selection cancelled.");
  };
  const updatePreference = async (key: "launchAtLogin" | "checkForUpdates", value: boolean) => {
    if (!api || !data) return;
    const result = await api.updatePreferences({ [key]: value });
    if (result.ok && result.state) setData({ ...data, state: result.state });
  };

  if (!isDesktop || !api?.isDesktop) return (
    <div className="rounded-lg border border-white/[0.11] bg-[rgba(18,18,24,0.58)] p-5">
      <h4 className="text-sm font-semibold text-white">Native desktop workspace manager</h4>
      <p className="mt-2 text-sm leading-6 text-[#a1a1aa]">Install and open the DRIX STUDIO desktop application to manage local workspace folders, recent locations, media file selection and desktop preferences here.</p>
    </div>
  );

  return (
    <section className="rounded-lg border border-white/[0.11] bg-[rgba(18,18,24,0.58)] p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><h4 className="text-sm font-semibold text-white">Native desktop workspace manager</h4><p className="mt-1 text-xs text-[#a1a1aa]">Version {data?.appVersion ?? "Loading…"} · {data?.platform ?? "Desktop"}</p></div>
        <button type="button" disabled={busy} onClick={() => void chooseFolder()} className="rounded-md bg-[#d11a2a] px-3 py-2 text-xs font-semibold text-white disabled:opacity-50">Add workspace folder</button>
      </div>
      <div className="mt-4">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#a1a1aa]">Recent local workspaces</p>
        {data?.state.recentWorkspaces.length ? <ul className="mt-2 space-y-2">{data.state.recentWorkspaces.map(folder => <li key={folder} className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-white/[0.11] px-3 py-2"><span className="min-w-0 break-all text-xs text-[#f5f5f7]">{folder}</span><button type="button" onClick={() => void api.openLocalFolder(folder)} className="text-xs font-medium text-[#ff453a] hover:text-white">Open folder</button></li>)}</ul> : <p className="mt-2 text-sm text-[#a1a1aa]">No folders added yet. Add a folder to keep it in your recent list.</p>}
      </div>
      <div className="mt-5">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#a1a1aa]">Recent cloud projects</p>
        {data?.state.recentProjects.length ? <ul className="mt-2 space-y-2">{data.state.recentProjects.map(project => <li key={project.route} className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-white/[0.11] px-3 py-2"><span className="text-xs text-[#f5f5f7]">{project.name}</span><button type="button" onClick={() => void api.openRecentProject(project.route)} className="text-xs font-medium text-[#ff453a] hover:text-white">Open project</button></li>)}</ul> : <p className="mt-2 text-sm text-[#a1a1aa]">Projects you open in the desktop editor appear here automatically.</p>}
      </div>
      <div className="mt-5 flex flex-wrap gap-2"><button type="button" onClick={() => void chooseMedia()} className="rounded-md border border-white/[0.11] px-3 py-2 text-xs text-[#f5f5f7] hover:bg-white/5">Choose local media</button><button type="button" onClick={() => void api.checkForUpdates().then(result => setMessage(result.ok ? `Update check started${result.version ? `: ${result.version}` : ""}.` : result.error || "Update check unavailable."))} className="rounded-md border border-white/[0.11] px-3 py-2 text-xs text-[#f5f5f7] hover:bg-white/5">Check for updates</button></div>
      <div className="mt-4 space-y-3 border-t border-white/[0.11] pt-4">
        <label className="flex items-center justify-between gap-4 text-sm text-[#f5f5f7]"><span>Launch DRIX STUDIO when I sign in (Windows/macOS)</span><input type="checkbox" disabled={data?.platform === "linux"} checked={data?.state.preferences.launchAtLogin ?? false} onChange={event => void updatePreference("launchAtLogin", event.target.checked)} /></label>
        <label className="flex items-center justify-between gap-4 text-sm text-[#f5f5f7]"><span>Check for application updates</span><input type="checkbox" checked={data?.state.preferences.checkForUpdates ?? true} onChange={event => void updatePreference("checkForUpdates", event.target.checked)} /></label>
      </div>
      {message ? <p role="status" className="mt-4 text-xs text-[#ff453a]">{message}</p> : null}
    </section>
  );
}
