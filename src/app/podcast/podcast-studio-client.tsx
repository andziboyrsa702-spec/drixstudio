"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import {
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
};

type SwitchCut = {
  id: string;
  slot: 1 | 2 | 3;
  assetId: string;
  label: string;
  start: number;
  end: number;
};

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
    { slot: 1, label: "CAM A · Host", speakerName: "Host", speakerRole: "Lead Anchor", assetId: "" },
    { slot: 2, label: "CAM B · Guest", speakerName: "Guest", speakerRole: "Featured Guest", assetId: "" },
    { slot: 3, label: "CAM C · Wide", speakerName: "Studio Wide", speakerRole: "Two-Shot", assetId: "" }
  ]);
  const [activeSlot, setActiveSlot] = useState<1 | 2 | 3>(1);
  const [layoutMode, setLayoutMode] = useState<"active" | "split" | "pip">("active");
  const [showLowerThird, setShowLowerThird] = useState(true);
  const [playing, setPlaying] = useState(false);
  const [playhead, setPlayhead] = useState(0);
  const [cuts, setCuts] = useState<SwitchCut[]>([]);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState("Assign camera angles to begin multi-cam switching.");

  // Auto-bind available videos when project changes
  useEffect(() => {
    setCameras(prev =>
      prev.map((cam, idx) => ({
        ...cam,
        assetId: projectVideos[idx]?.id ?? projectVideos[0]?.id ?? ""
      }))
    );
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
    setStatus(`Switched program feed to ${targetCam.label} at ${formatTimecode(now, 30)}`);
  }

  // Keyboard 1 / 2 / 3 multi-cam live switching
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
    const sequenceItems: SavedTimelineItem[] = (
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
    ).map(cut => ({
      assetId: cut.assetId,
      trimStart: cut.start,
      trimEnd: Math.max(cut.end, cut.start + 0.5),
      label: cut.label
    }));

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
      setStatus(`Failed to save podcast cut list: ${err instanceof Error ? err.message : "Error"}`);
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-[1440px] space-y-5">
      {/* Top Switcher Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[4px] border border-[#222730] bg-[#111317] px-4 py-3">
        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 text-[12px] text-[#9aa2b1]">
            <span>Project:</span>
            <select
              value={projectId}
              onChange={e => setProjectId(e.target.value)}
              className="h-8 rounded-[3px] border border-[#2c323e] bg-[#0a0b0d] px-2.5 text-[12px] text-[#eceef2]"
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
          </label>

          <div className="flex items-center rounded-[3px] border border-[#262b34] bg-[#0c0e11] p-0.5 text-[11px]">
            {(
              [
                { id: "active", label: "Active Speaker", icon: UserCheck },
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
                  className={`inline-flex items-center gap-1 rounded-[2px] px-2.5 py-1 cursor-pointer ${
                    layoutMode === mode.id
                      ? "bg-[#1e232c] font-medium text-[#f0b94e]"
                      : "text-[#8d96a5] hover:text-white"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {mode.label}
                </button>
              );
            })}
          </div>
        </div>

        <button
          type="button"
          disabled={saving || !projectVideos.length}
          onClick={() => void sendToVideoEditor()}
          className="inline-flex h-8 items-center gap-1.5 rounded-[3px] bg-[#e0a130] px-4 text-[12px] font-semibold text-[#0b0c0e] hover:bg-[#f0b94e] disabled:opacity-45 cursor-pointer"
        >
          <Save className="h-3.5 w-3.5" />
          {saving ? "Saving Sequence…" : "Send Cut List to Video Editor"}
        </button>
      </div>

      {/* Main Switcher Deck */}
      <div className="grid gap-5 xl:grid-cols-[1.35fr_0.65fr]">
        {/* Program Output Monitor & Camera Angles */}
        <div className="space-y-4">
          <section className="rounded-[4px] border border-[#222730] bg-[#111317] p-4">
            <div className="mb-2.5 flex items-center justify-between font-mono text-[10px] text-[#8d96a5]">
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-[#d64545]" />
                PROGRAM OUTPUT · {activeCamera.label}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowLowerThird(v => !v)}
                  className={`rounded-[2px] border px-2 py-0.5 cursor-pointer ${
                    showLowerThird
                      ? "border-[#e0a130] text-[#f0b94e]"
                      : "border-[#2c323e] text-[#767f90]"
                  }`}
                >
                  LOWER THIRD
                </button>
                <span>KEYS 1 / 2 / 3 TO CUT LIVE</span>
              </div>
            </div>

            <div className="relative aspect-video w-full overflow-hidden rounded-[3px] border border-[#2a303c] bg-black">
              {activeVideoAsset?.url ? (
                layoutMode === "split" && secondaryVideoAsset?.url ? (
                  <div className="grid h-full w-full grid-cols-2 gap-1 bg-[#0a0b0d]">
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
                      <div className="absolute bottom-4 right-4 aspect-video w-[28%] overflow-hidden rounded-[2px] border border-[#e0a130]/70 bg-black shadow-xl">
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
                <div className="flex h-full flex-col items-center justify-center gap-2 text-center text-[#7c8494]">
                  <Mic2 className="h-8 w-8 text-[#3e4656]" />
                  <p className="text-[13px] font-medium text-[#b8bfcc]">
                    No camera angles assigned for this project
                  </p>
                  <Link href="/media" className="text-[12px] text-[#e0a130] hover:underline">
                    Upload camera footage in Media Library →
                  </Link>
                </div>
              )}

              {/* Live Speaker Lower Third */}
              {showLowerThird && activeVideoAsset && (
                <div className="pointer-events-none absolute bottom-5 left-5 flex items-stretch overflow-hidden rounded-[2px] border border-white/10 bg-[#11141a]/90">
                  <div className="w-1.5 bg-[#e0a130]" />
                  <div className="px-3 py-1.5">
                    <div className="text-[13px] font-semibold text-white">
                      {activeCamera.speakerName}
                    </div>
                    <div className="text-[10.5px] text-[#f0b94e]">{activeCamera.speakerRole}</div>
                  </div>
                </div>
              )}
            </div>

            <div className="mt-3 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={!activeVideoAsset}
                  onClick={togglePlay}
                  className="inline-flex h-8 items-center gap-1.5 rounded-[3px] bg-[#e0a130] px-3.5 text-[12px] font-semibold text-[#0b0c0e] disabled:opacity-40 cursor-pointer"
                >
                  {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5 fill-current" />}
                  {playing ? "Pause" : "Play Switcher"}
                </button>
                <span className="font-mono text-[12px] text-[#eceef2]">
                  TC {formatTimecode(playhead, 30)}
                </span>
              </div>
              <span className="font-mono text-[10.5px] text-[#8d96a5]">{status}</span>
            </div>
          </section>

          {/* 3-Camera Assignment & Live Tally Switcher */}
          <section className="grid gap-3 md:grid-cols-3">
            {cameras.map(cam => {
              const isLive = activeSlot === cam.slot;
              return (
                <div
                  key={cam.slot}
                  className={`rounded-[4px] border p-3.5 transition-colors ${
                    isLive
                      ? "border-[#d64545] bg-[#1a1315]"
                      : "border-[#222730] bg-[#111317]"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 font-mono text-[10.5px] font-semibold text-[#eceef2]">
                      <Camera className="h-3.5 w-3.5 text-[#e0a130]" />
                      {cam.label}
                    </span>
                    <button
                      type="button"
                      onClick={() => switchCamera(cam.slot)}
                      disabled={!cam.assetId}
                      className={`rounded-[2px] px-2 py-0.5 font-mono text-[9.5px] font-semibold cursor-pointer ${
                        isLive
                          ? "bg-[#d64545] text-white"
                          : "border border-[#323846] bg-[#191d24] text-[#c7cdd8] hover:border-[#e0a130]"
                      }`}
                    >
                      {isLive ? "ON AIR" : `CUT [${cam.slot}]`}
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
                      className="h-8 w-full rounded-[2px] border border-[#2c323e] bg-[#0a0b0d] px-2 text-[11.5px] text-[#dce0e8]"
                    >
                      <option value="">Unassigned camera</option>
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
                      className="h-7 w-full rounded-[2px] border border-[#262b34] bg-[#0a0b0d] px-2 text-[11.5px] text-[#eceef2]"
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
                      placeholder="Lower-third title"
                      className="h-7 w-full rounded-[2px] border border-[#262b34] bg-[#0a0b0d] px-2 text-[11px] text-[#9aa2b1]"
                    />
                  </div>
                </div>
              );
            })}
          </section>
        </div>

        {/* Right: Recorded Multi-Cam Cut List */}
        <aside className="rounded-[4px] border border-[#222730] bg-[#111317] p-4 space-y-3">
          <div className="flex items-center justify-between border-b border-[#222730] pb-2.5">
            <div>
              <div className="font-mono text-[10px] uppercase tracking-wider text-[#e0a130]">
                MULTI-CAM CUT LIST ({cuts.length})
              </div>
              <p className="text-[11px] text-[#7c8494]">
                Every camera switch records an editable cut segment
              </p>
            </div>
            <button
              type="button"
              onClick={() => switchCamera(activeSlot)}
              disabled={!activeCamera.assetId}
              className="inline-flex items-center gap-1 rounded-[2px] border border-[#323846] bg-[#181b21] px-2 py-1 text-[11px] text-[#eceef2] hover:border-[#e0a130] cursor-pointer"
            >
              <Plus className="h-3 w-3" /> Log Cut
            </button>
          </div>

          <div className="space-y-2 max-h-[460px] overflow-y-auto">
            {cuts.length > 0 ? (
              cuts.map((cut, idx) => (
                <div
                  key={cut.id}
                  className="flex items-center justify-between gap-2 rounded-[3px] border border-[#252a33] bg-[#14171c] px-3 py-2"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[10px] text-[#e0a130]">
                        #{String(idx + 1).padStart(2, "0")}
                      </span>
                      <span className="text-[12px] font-medium text-[#eceef2]">{cut.label}</span>
                    </div>
                    <div className="font-mono text-[10px] text-[#767f90]">
                      {formatTimecode(cut.start, 30)} → {formatTimecode(cut.end, 30)}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setCuts(prev => prev.filter(c => c.id !== cut.id))}
                    className="text-[#767f90] hover:text-[#ea6868] cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))
            ) : (
              <div className="rounded-[3px] border border-dashed border-[#2c323e] bg-[#0e1014] p-5 text-center text-[11.5px] text-[#7c8494]">
                Press <strong>Play Switcher</strong> and click <strong>CUT [1/2/3]</strong> (or
                press keys 1, 2, 3) to record camera switches into an editable podcast timeline.
              </div>
            )}
          </div>

          {projectId && (
            <Link
              href={`/editor/${projectId}`}
              className="flex h-8 w-full items-center justify-center gap-1.5 rounded-[3px] border border-[#2c323e] bg-[#16191e] text-[11.5px] text-[#c7cdd8] hover:text-white"
            >
              <Film className="h-3.5 w-3.5 text-[#5e96cc]" />
              Open Full Project Timeline
            </Link>
          )}
        </aside>
      </div>
    </div>
  );
}
