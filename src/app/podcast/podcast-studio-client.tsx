"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Activity,
  Camera,
  Columns2,
  Film,
  Mic2,
  Pause,
  PictureInPicture2,
  Play,
  Plus,
  Save,
  Trash2,
  UserCheck
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { formatTimecode } from "@/lib/timecode";
import type { SavedTimelineItem } from "@/lib/types";

export type PodcastVideoAsset = {
  id: string;
  project_id: string;
  name: string;
  url: string | null;
};

type CameraSlot = {
  slot: 1 | 2 | 3;
  label: string;
  speakerName: string;
  speakerRole: string;
  assetId: string;
  syncOffsetMs: number;
};

type SwitchCut = {
  id: string;
  slot: 1 | 2 | 3;
  assetId: string;
  label: string;
  start: number;
  end: number;
  auto?: boolean;
};

async function computeRmsProfile(url: string, stepSec = 1.0): Promise<{ duration: number; rms: number[] }> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const ab = await res.arrayBuffer();
  const ctx = new AudioContext();
  let decoded: AudioBuffer;
  try {
    decoded = await ctx.decodeAudioData(ab);
  } finally {
    await ctx.close();
  }
  const data = decoded.getChannelData(0);
  const sr = decoded.sampleRate;
  const win = Math.max(1, Math.floor(sr * stepSec));
  const rms: number[] = [];
  for (let i = 0; i < data.length; i += win) {
    const end = Math.min(data.length, i + win);
    let sumSq = 0;
    const stride = Math.max(1, Math.floor((end - i) / 512));
    let count = 0;
    for (let j = i; j < end; j += stride) {
      sumSq += data[j] * data[j];
      count += 1;
    }
    rms.push(Math.sqrt(sumSq / Math.max(1, count)));
  }
  return { duration: decoded.duration, rms };
}

export function PodcastStudioClient({
  projects,
  videos,
  initialProjectId
}: {
  projects: { id: string; name: string }[];
  videos: PodcastVideoAsset[];
  initialProjectId?: string;
}) {
  const router = useRouter();
  const mainVideoRef = useRef<HTMLVideoElement>(null);

  const [projectId, setProjectId] = useState(initialProjectId || projects[0]?.id || "");
  const projectVideos = useMemo(
    () => videos.filter(v => v.project_id === projectId && v.url),
    [videos, projectId]
  );

  const [cameras, setCameras] = useState<CameraSlot[]>([
    { slot: 1, label: "CAM A · Host", speakerName: "Host", speakerRole: "Lead Anchor", assetId: "", syncOffsetMs: 0 },
    { slot: 2, label: "CAM B · Guest", speakerName: "Guest", speakerRole: "Featured Guest", assetId: "", syncOffsetMs: 0 },
    { slot: 3, label: "CAM C · Wide", speakerName: "Studio Wide", speakerRole: "Two-Shot", assetId: "", syncOffsetMs: 0 }
  ]);
  const [introAssetId, setIntroAssetId] = useState("");
  const [outroAssetId, setOutroAssetId] = useState("");
  const [minShotSec, setMinShotSec] = useState(3);
  const [autoSwitching, setAutoSwitching] = useState(false);

  const [activeSlot, setActiveSlot] = useState<1 | 2 | 3>(1);
  const [layoutMode, setLayoutMode] = useState<"active" | "split" | "pip">("active");
  const [showLowerThird, setShowLowerThird] = useState(true);
  const [playing, setPlaying] = useState(false);
  const [playhead, setPlayhead] = useState(0);
  const [cuts, setCuts] = useState<SwitchCut[]>([]);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState("Assign camera feeds or run Voice-Activity Auto-Switch. Press 1/2/3 to cut angles live.");

  // Persist podcast cut list per project so navigating to Audio Studio never erases cuts
  useEffect(() => {
    if (!projectId) return;
    try {
      const raw = localStorage.getItem(`drix_podcast_cuts_${projectId}`);
      if (raw) {
        const parsed = JSON.parse(raw) as SwitchCut[];
        if (Array.isArray(parsed)) setCuts(parsed);
      }
    } catch {
      // ignore
    }
  }, [projectId]);

  useEffect(() => {
    if (!projectId || cuts.length === 0) return;
    try {
      localStorage.setItem(`drix_podcast_cuts_${projectId}`, JSON.stringify(cuts));
    } catch {
      // ignore
    }
  }, [projectId, cuts]);

  useEffect(() => {
    setCameras(prev =>
      prev.map((cam, idx) => ({
        ...cam,
        assetId: projectVideos[idx]?.id ?? projectVideos[0]?.id ?? "",
        syncOffsetMs: 0
      }))
    );
    setIntroAssetId("");
    setOutroAssetId("");
    setCuts([]);
    setPlayhead(0);
    setPlaying(false);
  }, [projectId, projectVideos]);

  const activeCamera = cameras.find(c => c.slot === activeSlot) ?? cameras[0];
  const activeVideoAsset = projectVideos.find(v => v.id === activeCamera.assetId) ?? null;
  const secondaryVideoAsset =
    projectVideos.find(v => v.id === (cameras[1]?.assetId || cameras[0]?.assetId)) ?? null;

  function switchCamera(slot: 1 | 2 | 3) {
    const targetCam = cameras.find(c => c.slot === slot);
    if (!targetCam || !targetCam.assetId) return;
    const now = mainVideoRef.current?.currentTime ?? playhead;
    setActiveSlot(slot);

    setCuts(prev => {
      const updated = prev.map((c, idx) =>
        idx === prev.length - 1 ? { ...c, end: Math.max(c.start + 0.5, Number(now.toFixed(2))) } : c
      );
      return [
        ...updated,
        {
          id: crypto.randomUUID(),
          slot,
          assetId: targetCam.assetId,
          label: targetCam.label,
          start: Number(now.toFixed(2)),
          end: Number((now + 5).toFixed(2))
        }
      ];
    });
    setStatus(`Manual cut to ${targetCam.label} at ${formatTimecode(now, 30)}`);
  }

  // Real Voice-Activity Auto-Switcher comparing decoded RMS energy across cameras
  async function runVoiceActivityAutoSwitch() {
    const assigned = cameras
      .map(cam => ({ cam, asset: projectVideos.find(v => v.id === cam.assetId) }))
      .filter((x): x is { cam: CameraSlot; asset: PodcastVideoAsset } => Boolean(x.asset?.url));
    if (assigned.length === 0) {
      setStatus("Assign at least one camera video before running auto-switch.");
      return;
    }

    setAutoSwitching(true);
    setStatus("Analyzing speaker audio levels across camera feeds…");
    try {
      const profiles = await Promise.all(
        assigned.map(async item => ({
          cam: item.cam,
          profile: await computeRmsProfile(item.asset.url!, 1.0)
        }))
      );

      const maxSteps = Math.max(...profiles.map(p => p.profile.rms.length));
      const totalDur = Math.max(...profiles.map(p => p.profile.duration));
      const generated: SwitchCut[] = [];
      let currentSlot = profiles[0].cam.slot;
      let segStart = 0;

      for (let sec = 0; sec < maxSteps; sec++) {
        let bestCam = profiles[0].cam;
        let bestEnergy = -1;
        for (const p of profiles) {
          const offsetBins = Math.round(p.cam.syncOffsetMs / 1000);
          const idx = Math.max(0, Math.min(p.profile.rms.length - 1, sec + offsetBins));
          const energy = p.profile.rms[idx] ?? 0;
          if (energy > bestEnergy) {
            bestEnergy = energy;
            bestCam = p.cam;
          }
        }
        // Apply minimum shot duration hysteresis to prevent rapid flickering
        if (bestCam.slot !== currentSlot && sec - segStart >= minShotSec) {
          const prevCam = profiles.find(p => p.cam.slot === currentSlot)!.cam;
          generated.push({
            id: crypto.randomUUID(),
            slot: prevCam.slot,
            assetId: prevCam.assetId,
            label: prevCam.label,
            start: segStart,
            end: sec,
            auto: true
          });
          currentSlot = bestCam.slot;
          segStart = sec;
        }
      }

      const finalCam = profiles.find(p => p.cam.slot === currentSlot)!.cam;
      if (totalDur - segStart >= 0.5) {
        generated.push({
          id: crypto.randomUUID(),
          slot: finalCam.slot,
          assetId: finalCam.assetId,
          label: finalCam.label,
          start: segStart,
          end: Number(totalDur.toFixed(2)),
          auto: true
        });
      }

      setCuts(generated);
      setStatus(
        `Generated ${generated.length} speaker-driven camera cuts. Override any cut below before sending to editor.`
      );
    } catch (err) {
      setStatus(`Auto-switch failed: ${err instanceof Error ? err.message : "Audio decode error"}`);
    } finally {
      setAutoSwitching(false);
    }
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target;
      if (t instanceof HTMLElement && t.closest("input, textarea, select")) return;
      if (e.key === "1") switchCamera(1);
      if (e.key === "2") switchCamera(2);
      if (e.key === "3") switchCamera(3);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  function togglePlay() {
    const v = mainVideoRef.current;
    if (!v || !activeVideoAsset?.url) return;
    if (v.paused) {
      void v
        .play()
        .then(() => setPlaying(true))
        .catch(() => {});
    } else {
      v.pause();
      setPlaying(false);
    }
  }

  async function sendToVideoEditor() {
    if (!projectId) return;
    const bodyCuts: SavedTimelineItem[] = (
      cuts.length > 0
        ? cuts
        : activeVideoAsset
          ? [
              {
                id: "default",
                slot: activeSlot,
                assetId: activeVideoAsset.id,
                label: activeCamera.label,
                start: 0,
                end: Math.max(5, Math.round(mainVideoRef.current?.duration || 10))
              }
            ]
          : []
    ).map(cut => {
      const cam = cameras.find(c => c.slot === cut.slot);
      const offsetSec = (cam?.syncOffsetMs ?? 0) / 1000;
      const trimStart = Math.max(0, Number((cut.start + offsetSec).toFixed(2)));
      const trimEnd = Math.max(trimStart + 0.5, Number((cut.end + offsetSec).toFixed(2)));
      return { assetId: cut.assetId, trimStart, trimEnd, label: cut.label };
    });

    const sequenceItems: SavedTimelineItem[] = [];
    if (introAssetId) {
      sequenceItems.push({ assetId: introAssetId, trimStart: 0, trimEnd: 5, label: "Podcast Intro" });
    }
    sequenceItems.push(...bodyCuts);
    if (outroAssetId) {
      sequenceItems.push({ assetId: outroAssetId, trimStart: 0, trimEnd: 5, label: "Podcast Outro" });
    }

    if (!sequenceItems.length) {
      setStatus("Upload at least one video source to this project first.");
      return;
    }

    setSaving(true);
    try {
      const supabase = createClient();
      const {
        data: { user }
      } = await supabase.auth.getUser();
      const { error } = await supabase.from("edit_sessions").upsert(
        {
          project_id: projectId,
          timeline: sequenceItems,
          updated_by: user?.id
        },
        { onConflict: "project_id" }
      );
      if (error) throw error;
      router.push(`/editor/${projectId}`);
    } catch (err) {
      setStatus(`Failed to save cut list: ${err instanceof Error ? err.message : "Error"}`);
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-[1380px] space-y-5">
      {/* Top Switcher Bar */}
      <div className="studio-toolbar flex flex-wrap items-center justify-between gap-3 rounded-md border border-[#2c3442] px-4 py-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={projectId}
            onChange={e => setProjectId(e.target.value)}
            aria-label="Project"
            className="h-8 rounded-md border border-[#374053] bg-[#11141a] px-2.5 text-[12px] text-[#f2f2f2]"
          >
            {projects.length ? (
              projects.map(p => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))
            ) : (
              <option value="">No projects</option>
            )}
          </select>

          <div className="flex items-center rounded-md border border-[#2e3645] bg-[#13171e] p-0.5 text-[11.5px]">
            {(
              [
                { id: "active", label: "Speaker", icon: UserCheck },
                { id: "split", label: "2-Up Split", icon: Columns2 },
                { id: "pip", label: "PiP", icon: PictureInPicture2 }
              ] as const
            ).map(mode => {
              const Icon = mode.icon;
              return (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => setLayoutMode(mode.id)}
                  className={`inline-flex items-center gap-1 rounded px-2.5 py-1 cursor-pointer ${
                    layoutMode === mode.id
                      ? "bg-[#2e3647] font-medium text-white"
                      : "text-[#8a8a8a] hover:text-white"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {mode.label}
                </button>
              );
            })}
          </div>

          <label className="flex items-center gap-1.5 text-[11.5px] text-[#8a8a8a]">
            <span>Min shot</span>
            <select
              value={minShotSec}
              onChange={e => setMinShotSec(Number(e.target.value))}
              className="h-8 rounded-md border border-[#343d4f] bg-[#11141a] px-2 font-mono text-[11px] text-white"
            >
              <option value={2}>2s</option>
              <option value={3}>3s</option>
              <option value={5}>5s</option>
              <option value={8}>8s</option>
            </select>
          </label>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={autoSwitching || !projectVideos.length}
            onClick={() => void runVoiceActivityAutoSwitch()}
            className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[#333333] bg-[#252b38] px-3 text-[12px] font-medium text-white hover:border-[#555555] disabled:opacity-40 cursor-pointer"
          >
            <Activity className="h-3.5 w-3.5" />
            {autoSwitching ? "Analyzing audio…" : "Auto-switch cameras"}
          </button>
          <button
            type="button"
            disabled={saving || !projectVideos.length}
            onClick={() => void sendToVideoEditor()}
            className="inline-flex h-8 items-center gap-1.5 rounded-md bg-[#b83b44] px-4 text-[12px] font-medium text-white hover:bg-[#ca4a53] disabled:opacity-40 cursor-pointer"
          >
            <Save className="h-3.5 w-3.5" />
            {saving ? "Saving…" : "Send to Video Editor"}
          </button>
        </div>
      </div>

      <div className="grid gap-5 xl:grid-cols-[1.35fr_0.65fr]">
        <div className="space-y-4">
          <section className="rounded-md border border-[#2a313f] bg-[#1b2028] p-4">
            <div className="mb-2.5 flex items-center justify-between text-[11px] text-[#8a8a8a]">
              <span className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-[#e5484d]" />
                Program · {activeCamera.label}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowLowerThird(v => !v)}
                  className={`rounded border px-2 py-0.5 cursor-pointer ${
                    showLowerThird
                      ? "border-[#ca4a53] text-white"
                      : "border-[#374053] text-[#707070]"
                  }`}
                >
                  Lower third
                </button>
                <span className="font-mono text-[10.5px]">Keys 1 / 2 / 3</span>
              </div>
            </div>

            <div className="relative aspect-video w-full overflow-hidden rounded-lg border border-[#2c3442] bg-black">
              {activeVideoAsset?.url ? (
                layoutMode === "split" && secondaryVideoAsset?.url ? (
                  <div className="grid h-full w-full grid-cols-2 gap-1 bg-[#11141a]">
                    <video
                      ref={mainVideoRef}
                      src={activeVideoAsset.url}
                      onTimeUpdate={e => setPlayhead(e.currentTarget.currentTime)}
                      playsInline
                      className="h-full w-full object-cover"
                    />
                    <video
                      src={secondaryVideoAsset.url}
                      muted
                      playsInline
                      className="h-full w-full object-cover"
                    />
                  </div>
                ) : (
                  <>
                    <video
                      ref={mainVideoRef}
                      src={activeVideoAsset.url}
                      onTimeUpdate={e => setPlayhead(e.currentTarget.currentTime)}
                      playsInline
                      className="h-full w-full object-contain"
                    />
                    {layoutMode === "pip" && secondaryVideoAsset?.url && (
                      <div className="absolute bottom-4 right-4 aspect-video w-[28%] overflow-hidden rounded border border-white/40 bg-black shadow-xl">
                        <video
                          src={secondaryVideoAsset.url}
                          muted
                          playsInline
                          className="h-full w-full object-cover"
                        />
                      </div>
                    )}
                  </>
                )
              ) : (
                <div className="flex h-full flex-col items-center justify-center gap-2 text-center text-[#7a7a7a]">
                  <Mic2 className="h-7 w-7 text-[#3d3d3d]" />
                  <p className="text-[13px] font-medium text-[#b5b5b5]">No camera footage assigned</p>
                  <Link href="/media" className="text-[12px] text-[#f2f2f2] underline">
                    Upload camera files in Media Library
                  </Link>
                </div>
              )}

              {showLowerThird && activeVideoAsset && (
                <div className="pointer-events-none absolute bottom-5 left-5 flex items-stretch overflow-hidden rounded border border-white/10 bg-[#1b2028]/90">
                  <div className="w-1 bg-white" />
                  <div className="px-3.5 py-2">
                    <div className="text-[13px] font-medium text-white">
                      {activeCamera.speakerName}
                    </div>
                    <div className="text-[11px] text-[#a1a1a1]">{activeCamera.speakerRole}</div>
                  </div>
                </div>
              )}
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  disabled={!activeVideoAsset}
                  onClick={togglePlay}
                  className="inline-flex h-8 items-center gap-1.5 rounded-md bg-[#b83b44] px-3.5 text-[12px] font-medium text-white hover:bg-[#ca4a53] disabled:opacity-35 cursor-pointer"
                >
                  {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5 fill-current" />}
                  {playing ? "Pause" : "Play"}
                </button>
                <span className="font-mono text-[12px] text-white">
                  {formatTimecode(playhead, 30)}
                </span>
              </div>
              <span className="text-[11.5px] text-[#8a8a8a]">{status}</span>
            </div>
          </section>

          {/* 3-Camera Deck with Sync Offset */}
          <section className="grid gap-3 md:grid-cols-3">
            {cameras.map(cam => {
              const isLive = activeSlot === cam.slot;
              return (
                <div
                  key={cam.slot}
                  className={`rounded-md border p-3.5 transition-colors ${
                    isLive ? "border-[#e5484d] bg-[#1a1313]" : "border-[#2a313f] bg-[#1b2028]"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-white">
                      <Camera className="h-3.5 w-3.5 text-[#a1a1a1]" />
                      {cam.label}
                    </span>
                    <button
                      type="button"
                      onClick={() => switchCamera(cam.slot)}
                      disabled={!cam.assetId}
                      className={`rounded px-2 py-0.5 font-mono text-[10px] font-medium cursor-pointer ${
                        isLive
                          ? "bg-[#e5484d] text-white"
                          : "border border-[#333333] bg-[#272e3c] text-[#cccccc] hover:text-white"
                      }`}
                    >
                      {isLive ? "LIVE" : `CUT [${cam.slot}]`}
                    </button>
                  </div>

                  <div className="mt-3 space-y-2">
                    <select
                      value={cam.assetId}
                      onChange={e =>
                        setCameras(prev =>
                          prev.map(c => (c.slot === cam.slot ? { ...c, assetId: e.target.value } : c))
                        )
                      }
                      className="h-8 w-full rounded border border-[#374053] bg-[#11141a] px-2 text-[11.5px] text-[#dedede]"
                    >
                      <option value="">Unassigned</option>
                      {projectVideos.map(v => (
                        <option key={v.id} value={v.id}>
                          {v.name}
                        </option>
                      ))}
                    </select>
                    <input
                      value={cam.speakerName}
                      onChange={e =>
                        setCameras(prev =>
                          prev.map(c =>
                            c.slot === cam.slot ? { ...c, speakerName: e.target.value } : c
                          )
                        )
                      }
                      placeholder="Speaker name"
                      className="h-7 w-full rounded border border-[#2e3645] bg-[#11141a] px-2 text-[11.5px] text-white"
                    />
                    <input
                      value={cam.speakerRole}
                      onChange={e =>
                        setCameras(prev =>
                          prev.map(c =>
                            c.slot === cam.slot ? { ...c, speakerRole: e.target.value } : c
                          )
                        )
                      }
                      placeholder="Title line"
                      className="h-7 w-full rounded border border-[#2e3645] bg-[#11141a] px-2 text-[11px] text-[#9a9a9a]"
                    />
                    <label className="flex items-center justify-between text-[11px] text-[#8a8a8a]">
                      <span>Audio sync offset</span>
                      <input
                        type="number"
                        step={50}
                        value={cam.syncOffsetMs}
                        onChange={e =>
                          setCameras(prev =>
                            prev.map(c =>
                              c.slot === cam.slot
                                ? { ...c, syncOffsetMs: Number(e.target.value) }
                                : c
                            )
                          )
                        }
                        className="h-6 w-20 rounded border border-[#343d4f] bg-[#11141a] px-1.5 text-right font-mono text-[10.5px] text-white"
                      />
                    </label>
                  </div>
                </div>
              );
            })}
          </section>

          {/* Intro & Outro Assignment */}
          <section className="grid gap-3 rounded-md border border-[#2a313f] bg-[#1b2028] p-4 sm:grid-cols-2">
            <label className="block space-y-1">
              <span className="text-[12px] font-medium text-[#b5b5b5]">Episode intro clip</span>
              <select
                value={introAssetId}
                onChange={e => setIntroAssetId(e.target.value)}
                className="h-8 w-full rounded-md border border-[#343d4f] bg-[#11141a] px-2.5 text-[12px] text-white"
              >
                <option value="">None</option>
                {projectVideos.map(v => (
                  <option key={v.id} value={v.id}>
                    {v.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="block space-y-1">
              <span className="text-[12px] font-medium text-[#b5b5b5]">Episode outro clip</span>
              <select
                value={outroAssetId}
                onChange={e => setOutroAssetId(e.target.value)}
                className="h-8 w-full rounded-md border border-[#343d4f] bg-[#11141a] px-2.5 text-[12px] text-white"
              >
                <option value="">None</option>
                {projectVideos.map(v => (
                  <option key={v.id} value={v.id}>
                    {v.name}
                  </option>
                ))}
              </select>
            </label>
          </section>
        </div>

        {/* Right: Multi-Cam Cut List with Manual Override */}
        <aside className="rounded-md border border-[#2a313f] bg-[#1b2028] p-4 space-y-3">
          <div className="flex items-center justify-between border-b border-[#272e3b] pb-2.5">
            <div>
              <div className="text-[13px] font-medium text-white">Cut list ({cuts.length})</div>
              <p className="text-[11px] text-[#7a7a7a]">
                Override any automatic or manual angle switch
              </p>
            </div>
            <button
              type="button"
              onClick={() => switchCamera(activeSlot)}
              disabled={!activeCamera.assetId}
              className="inline-flex items-center gap-1 rounded border border-[#333333] bg-[#252b38] px-2 py-1 text-[11px] text-white cursor-pointer"
            >
              <Plus className="h-3 w-3" /> Log cut
            </button>
          </div>

          <div className="space-y-2 max-h-[520px] overflow-y-auto">
            {cuts.length > 0 ? (
              cuts.map((cut, idx) => (
                <div
                  key={cut.id}
                  className="flex items-center justify-between gap-2 rounded-md border border-[#2c3442] bg-[#202530] px-3 py-2"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[10px] text-[#8a8a8a]">
                        #{String(idx + 1).padStart(2, "0")}
                      </span>
                      <select
                        value={cut.slot}
                        onChange={e => {
                          const nextSlot = Number(e.target.value) as 1 | 2 | 3;
                          const nextCam = cameras.find(c => c.slot === nextSlot);
                          if (!nextCam || !nextCam.assetId) return;
                          setCuts(prev =>
                            prev.map(item =>
                              item.id === cut.id
                                ? {
                                    ...item,
                                    slot: nextSlot,
                                    assetId: nextCam.assetId,
                                    label: nextCam.label,
                                    auto: false
                                  }
                                : item
                            )
                          );
                        }}
                        className="h-6 rounded border border-[#374053] bg-[#11141a] px-1.5 text-[11.5px] text-white"
                      >
                        {cameras.map(c => (
                          <option key={c.slot} value={c.slot}>
                            {c.label}
                          </option>
                        ))}
                      </select>
                      {cut.auto && <span className="font-mono text-[9.5px] text-[#707070]">AUTO</span>}
                    </div>
                    <div className="mt-0.5 font-mono text-[10px] text-[#707070]">
                      {formatTimecode(cut.start, 30)} → {formatTimecode(cut.end, 30)}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setCuts(prev => prev.filter(c => c.id !== cut.id))}
                    className="text-[#707070] hover:text-[#e56b6f] cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))
            ) : (
              <div className="rounded-md border border-dashed border-[#343d4f] bg-[#151921] p-5 text-center text-[12px] text-[#7a7a7a]">
                Click <strong>Auto-switch cameras</strong> to analyze speaker voices automatically,
                or press keys <strong>1 / 2 / 3</strong> while playing to cut live.
              </div>
            )}
          </div>

          {projectId && (
            <Link
              href={`/editor/${projectId}`}
              className="flex h-8 w-full items-center justify-center gap-1.5 rounded-md border border-[#374053] bg-[#222834] text-[12px] text-[#cccccc] hover:text-white"
            >
              <Film className="h-3.5 w-3.5" />
              Open timeline
            </Link>
          )}
        </aside>
      </div>
    </div>
  );
}
