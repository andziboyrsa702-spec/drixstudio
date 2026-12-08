"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useRef, useState } from "react";
import {
  Activity,
  Check,
  Film,
  Pause,
  Play,
  Plus,
  Save,
  Scissors,
  Trash2,
  X
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { formatDuration } from "@/lib/timecode";
import type { AspectRatio, SavedTimelineItem } from "@/lib/types";

export type ShortsSourceVideo = {
  id: string;
  project_id: string;
  name: string;
  url: string | null;
};

type CandidateShort = {
  id: string;
  title: string;
  hook: string;
  start: number;
  end: number;
  energyScore: number;
  status: "pending" | "approved" | "rejected";
  panX: number;
  zoom: number;
};

export function ShortsFactoryClient({
  projects,
  videos,
  initialProjectId
}: {
  projects: { id: string; name: string }[];
  videos: ShortsSourceVideo[];
  initialProjectId?: string;
}) {
  const router = useRouter();
  const videoRef = useRef<HTMLVideoElement>(null);

  const [projectId, setProjectId] = useState(initialProjectId || projects[0]?.id || "");
  const projectVideos = useMemo(
    () => videos.filter(v => v.project_id === projectId && v.url),
    [videos, projectId]
  );
  const [sourceAssetId, setSourceAssetId] = useState(projectVideos[0]?.id ?? "");
  const activeVideo =
    projectVideos.find(v => v.id === sourceAssetId) ?? projectVideos[0] ?? null;

  const [aspect, setAspect] = useState<AspectRatio>("9:16");
  const [candidates, setCandidates] = useState<CandidateShort[]>([]);
  const [activeCandId, setActiveCandId] = useState<string>("");
  const [scanning, setScanning] = useState(false);
  const [saving, setSaving] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [statusMsg, setStatusMsg] = useState(
    "Scan source audio peaks or mark custom highlights to generate vertical shorts."
  );

  const activeCandidate = candidates.find(c => c.id === activeCandId) ?? candidates[0] ?? null;

  // Real Web Audio RMS energy peak scanner for candidate highlight boundaries
  async function scanHighlights() {
    if (!activeVideo?.url) return;
    setScanning(true);
    setStatusMsg("Decoding audio track to detect high-energy discussion peaks…");
    try {
      const res = await fetch(activeVideo.url);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const ab = await res.arrayBuffer();
      const ctx = new AudioContext();
      const decoded = await ctx.decodeAudioData(ab);
      await ctx.close();

      const data = decoded.getChannelData(0);
      const sr = decoded.sampleRate;
      const totalSec = decoded.duration;
      const windowSec = Math.min(20, Math.max(8, Math.floor(totalSec / 4)));
      const stepSec = Math.max(4, Math.floor(windowSec / 2));

      const windows: { start: number; end: number; rms: number }[] = [];
      for (let start = 0; start + 4 < totalSec; start += stepSec) {
        const end = Math.min(totalSec, start + windowSec);
        const sIdx = Math.floor(start * sr);
        const eIdx = Math.min(data.length, Math.floor(end * sr));
        let sumSq = 0;
        const stride = Math.max(1, Math.floor((eIdx - sIdx) / 4000));
        let count = 0;
        for (let i = sIdx; i < eIdx; i += stride) {
          sumSq += data[i] * data[i];
          count += 1;
        }
        windows.push({ start, end, rms: Math.sqrt(sumSq / Math.max(1, count)) });
      }

      const maxRms = Math.max(...windows.map(w => w.rms), 0.0001);
      const top = [...windows]
        .sort((a, b) => b.rms - a.rms)
        .slice(0, 4)
        .sort((a, b) => a.start - b.start);

      const generated: CandidateShort[] = top.map((w, idx) => ({
        id: crypto.randomUUID(),
        title: `Highlight Clip #${idx + 1}`,
        hook: `Key Moment ${idx + 1}`,
        start: Number(w.start.toFixed(1)),
        end: Number(w.end.toFixed(1)),
        energyScore: Math.round((w.rms / maxRms) * 100),
        status: "pending",
        panX: 0,
        zoom: 125
      }));

      setCandidates(generated);
      setActiveCandId(generated[0]?.id ?? "");
      setStatusMsg(
        `Identified ${generated.length} high-energy audio segments. Review, reframe and approve clips below.`
      );
    } catch (err) {
      setStatusMsg(
        `Audio scan unavailable for this codec (${err instanceof Error ? err.message : "decode error"}). Use "+ Add Clip" to create clips manually.`
      );
    } finally {
      setScanning(false);
    }
  }

  function addManualClip() {
    const start = Number(currentTime.toFixed(1));
    const end = Number(Math.min(duration || start + 25, start + 25).toFixed(1));
    const clip: CandidateShort = {
      id: crypto.randomUUID(),
      title: `Short #${candidates.length + 1}`,
      hook: "Watch this breakdown",
      start,
      end: Math.max(end, start + 3),
      energyScore: 100,
      status: "approved",
      panX: 0,
      zoom: 120
    };
    setCandidates(prev => [...prev, clip]);
    setActiveCandId(clip.id);
  }

  function updateCandidate(id: string, patch: Partial<CandidateShort>) {
    setCandidates(prev => prev.map(c => (c.id === id ? { ...c, ...patch } : c)));
  }

  async function saveApprovedToEditor() {
    if (!activeVideo || !projectId) return;
    const chosen = candidates.filter(c => c.status === "approved");
    const list = chosen.length > 0 ? chosen : activeCandidate ? [activeCandidate] : [];
    if (!list.length) {
      setStatusMsg("Approve or create at least one short clip first.");
      return;
    }

    setSaving(true);
    try {
      const supabase = createClient();
      const {
        data: { user }
      } = await supabase.auth.getUser();

      const timeline: SavedTimelineItem[] = list.map((clip, idx) => ({
        assetId: activeVideo.id,
        trimStart: clip.start,
        trimEnd: Math.max(clip.end, clip.start + 0.5),
        label: clip.title,
        transform: {
          scale: clip.zoom,
          x: clip.panX,
          y: 0,
          rotation: 0,
          opacity: 100,
          flipH: false
        },
        ...(idx === 0
          ? {
              sequenceMeta: {
                aspectRatio: aspect,
                captions: [
                  {
                    id: crypto.randomUUID(),
                    start: 0,
                    end: Math.min(4, clip.end - clip.start),
                    speaker: "",
                    text: clip.hook
                  }
                ]
              }
            }
          : {})
      }));

      const { error } = await supabase.from("edit_sessions").upsert(
        {
          project_id: projectId,
          timeline,
          updated_by: user?.id
        },
        { onConflict: "project_id" }
      );
      if (error) throw error;
      router.push(`/editor/${projectId}`);
    } catch (err) {
      setStatusMsg(`Save failed: ${err instanceof Error ? err.message : "Error"}`);
      setSaving(false);
    }
  }

  const aspectFrame: Record<AspectRatio, string> = {
    "9:16": "aspect-[9/16] w-[250px]",
    "4:5": "aspect-[4/5] w-[300px]",
    "1:1": "aspect-square w-[320px]",
    "16:9": "aspect-video w-full max-w-[520px]"
  };

  return (
    <div className="mx-auto max-w-[1440px] space-y-5">
      {/* Top Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[4px] border border-[#222730] bg-[#111317] px-4 py-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={projectId}
            onChange={e => {
              setProjectId(e.target.value);
              setCandidates([]);
            }}
            aria-label="Project"
            className="h-8 rounded-[3px] border border-[#2c323e] bg-[#0a0b0d] px-2.5 text-[12px] text-[#eceef2]"
          >
            {projects.map(p => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>

          <select
            value={activeVideo?.id ?? ""}
            onChange={e => setSourceAssetId(e.target.value)}
            aria-label="Long-form source video"
            className="h-8 max-w-[240px] rounded-[3px] border border-[#2c323e] bg-[#0a0b0d] px-2.5 text-[12px] text-[#eceef2]"
          >
            {projectVideos.length ? (
              projectVideos.map(v => (
                <option key={v.id} value={v.id}>
                  {v.name}
                </option>
              ))
            ) : (
              <option value="">No video uploaded in project</option>
            )}
          </select>

          <div className="flex items-center rounded-[3px] border border-[#262b34] bg-[#0c0e11] p-0.5 font-mono text-[11px]">
            {(["9:16", "4:5", "1:1", "16:9"] as AspectRatio[]).map(r => (
              <button
                key={r}
                type="button"
                onClick={() => setAspect(r)}
                className={`rounded-[2px] px-2 py-1 cursor-pointer ${
                  aspect === r ? "bg-[#1e232c] text-[#f0b94e]" : "text-[#7c8494]"
                }`}
              >
                {r}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={!activeVideo || scanning}
            onClick={() => void scanHighlights()}
            className="inline-flex h-8 items-center gap-1.5 rounded-[3px] border border-[#343b49] bg-[#181b21] px-3 text-[12px] font-medium text-[#eceef2] hover:border-[#e0a130] disabled:opacity-45 cursor-pointer"
          >
            <Activity className="h-3.5 w-3.5 text-[#3fc194]" />
            {scanning ? "Scanning Audio…" : "Detect Audio Highlights"}
          </button>
          <button
            type="button"
            disabled={!activeVideo}
            onClick={addManualClip}
            className="inline-flex h-8 items-center gap-1 rounded-[3px] border border-[#343b49] bg-[#181b21] px-3 text-[12px] text-[#eceef2] hover:border-[#e0a130] disabled:opacity-45 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" /> Add Clip
          </button>
          <button
            type="button"
            disabled={saving || !candidates.length}
            onClick={() => void saveApprovedToEditor()}
            className="inline-flex h-8 items-center gap-1.5 rounded-[3px] bg-[#e0a130] px-3.5 text-[12px] font-semibold text-[#0b0c0e] hover:bg-[#f0b94e] disabled:opacity-45 cursor-pointer"
          >
            <Save className="h-3.5 w-3.5" />
            {saving ? "Saving…" : "Open in Editor & Export"}
          </button>
        </div>
      </div>

      {/* Main Reframe Stage + Candidate Review Queue */}
      <div className="grid gap-5 xl:grid-cols-[1.05fr_0.95fr]">
        {/* Left: Vertical Reframing Preview */}
        <section className="rounded-[4px] border border-[#222730] bg-[#111317] p-5">
          <div className="mb-3 flex items-center justify-between font-mono text-[10px] text-[#8d96a5]">
            <span>VERTICAL REFRAME MONITOR ({aspect})</span>
            <span>{statusMsg}</span>
          </div>

          <div className="flex min-h-[450px] flex-col items-center justify-center rounded-[3px] border border-[#1f242e] bg-[#07080a] p-4">
            <div
              className={`relative overflow-hidden rounded-[3px] border border-[#353d4c] bg-black ${aspectFrame[aspect]}`}
            >
              {activeVideo?.url ? (
                <video
                  ref={videoRef}
                  src={activeVideo.url}
                  onLoadedMetadata={e => setDuration(e.currentTarget.duration || 0)}
                  onTimeUpdate={e => {
                    const t = e.currentTarget.currentTime;
                    setCurrentTime(t);
                    if (activeCandidate && t >= activeCandidate.end) {
                      e.currentTarget.pause();
                      setPlaying(false);
                    }
                  }}
                  playsInline
                  className="h-full w-full object-cover"
                  style={{
                    transform: activeCandidate
                      ? `translateX(${activeCandidate.panX}%) scale(${activeCandidate.zoom / 100})`
                      : undefined
                  }}
                />
              ) : (
                <div className="flex h-full flex-col items-center justify-center p-6 text-center text-[#7c8494]">
                  <Scissors className="h-7 w-7 text-[#3a4252]" />
                  <p className="mt-2 text-[12px]">
                    Upload a long-form video in the Media Library to cut vertical shorts.
                  </p>
                  <Link href="/media" className="mt-2 text-[11.5px] text-[#e0a130] hover:underline">
                    Go to Media Library →
                  </Link>
                </div>
              )}

              {activeCandidate?.hook && (
                <div className="pointer-events-none absolute inset-x-3 top-5 text-center">
                  <span className="inline-block rounded-[2px] bg-[#0a0b0d]/85 px-2.5 py-1 text-[12px] font-bold uppercase tracking-wide text-[#f0b94e]">
                    {activeCandidate.hook}
                  </span>
                </div>
              )}
            </div>

            {activeVideo && (
              <div className="mt-4 flex w-full max-w-md items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    const v = videoRef.current;
                    if (!v) return;
                    if (v.paused) {
                      if (activeCandidate && (v.currentTime < activeCandidate.start || v.currentTime >= activeCandidate.end)) {
                        v.currentTime = activeCandidate.start;
                      }
                      void v.play().then(() => setPlaying(true));
                    } else {
                      v.pause();
                      setPlaying(false);
                    }
                  }}
                  className="flex h-8 w-8 items-center justify-center rounded-[3px] bg-[#e0a130] text-[#0b0c0e] cursor-pointer"
                >
                  {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5 fill-current" />}
                </button>
                <input
                  type="range"
                  min={0}
                  max={duration || 1}
                  step={0.1}
                  value={currentTime}
                  onChange={e => {
                    const t = Number(e.target.value);
                    if (videoRef.current) videoRef.current.currentTime = t;
                    setCurrentTime(t);
                  }}
                  className="studio-slider flex-1"
                />
                <span className="font-mono text-[11px] text-[#9aa2b1]">
                  {formatDuration(currentTime)} / {formatDuration(duration)}
                </span>
              </div>
            )}
          </div>
        </section>

        {/* Right: Candidate Clips & Individual Controls */}
        <section className="rounded-[4px] border border-[#222730] bg-[#111317] p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-[#222730] pb-3">
            <div>
              <h2 className="text-[13.5px] font-semibold text-[#eceef2]">
                Candidate Clips ({candidates.length})
              </h2>
              <p className="text-[11px] text-[#7c8494]">
                Approve, reject and fine-tune framing for each short before export
              </p>
            </div>
            <span className="font-mono text-[10.5px] text-[#4ad0a0]">
              {candidates.filter(c => c.status === "approved").length} APPROVED
            </span>
          </div>

          {candidates.length > 0 ? (
            <div className="space-y-3 max-h-[520px] overflow-y-auto pr-1">
              {candidates.map(cand => {
                const isSelected = activeCandidate?.id === cand.id;
                return (
                  <div
                    key={cand.id}
                    onClick={() => {
                      setActiveCandId(cand.id);
                      if (videoRef.current) {
                        videoRef.current.currentTime = cand.start;
                        setCurrentTime(cand.start);
                      }
                    }}
                    className={`cursor-pointer rounded-[3px] border p-3.5 space-y-3 transition-colors ${
                      isSelected
                        ? "border-[#e0a130] bg-[#171613]"
                        : "border-[#252a33] bg-[#14171c] hover:border-[#374050]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <input
                        value={cand.title}
                        onClick={e => e.stopPropagation()}
                        onChange={e => updateCandidate(cand.id, { title: e.target.value })}
                        className="h-7 flex-1 rounded-[2px] border border-transparent bg-transparent text-[13px] font-semibold text-[#eceef2] focus:border-[#e0a130] focus:bg-[#0a0b0d] focus:px-2 focus:outline-none"
                      />
                      <span className="rounded-[2px] border border-[#2a303c] bg-[#0e1014] px-1.5 py-0.5 font-mono text-[10px] text-[#9aa2b1]">
                        {formatDuration(Math.max(0, cand.end - cand.start))} · PEAK {cand.energyScore}%
                      </span>
                      <div className="flex items-center gap-1" onClick={e => e.stopPropagation()}>
                        <button
                          type="button"
                          onClick={() => updateCandidate(cand.id, { status: "approved" })}
                          title="Approve clip"
                          className={`rounded p-1 cursor-pointer ${
                            cand.status === "approved"
                              ? "bg-[#12261f] text-[#4ad0a0]"
                              : "text-[#767f90] hover:text-[#4ad0a0]"
                          }`}
                        >
                          <Check className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => updateCandidate(cand.id, { status: "rejected" })}
                          title="Reject clip"
                          className={`rounded p-1 cursor-pointer ${
                            cand.status === "rejected"
                              ? "bg-[#2a1718] text-[#ea6868]"
                              : "text-[#767f90] hover:text-[#ea6868]"
                          }`}
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setCandidates(prev => prev.filter(item => item.id !== cand.id))
                          }
                          title="Delete clip"
                          className="rounded p-1 text-[#767f90] hover:text-[#ea6868] cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2" onClick={e => e.stopPropagation()}>
                      <label className="space-y-1">
                        <span className="font-mono text-[9.5px] text-[#8d96a5]">START (s)</span>
                        <input
                          type="number"
                          step="0.5"
                          min={0}
                          value={cand.start}
                          onChange={e => updateCandidate(cand.id, { start: Number(e.target.value) })}
                          className="h-7 w-full rounded-[2px] border border-[#2c323e] bg-[#0a0b0d] px-2 font-mono text-[11px]"
                        />
                      </label>
                      <label className="space-y-1">
                        <span className="font-mono text-[9.5px] text-[#8d96a5]">END (s)</span>
                        <input
                          type="number"
                          step="0.5"
                          min={cand.start + 1}
                          value={cand.end}
                          onChange={e => updateCandidate(cand.id, { end: Number(e.target.value) })}
                          className="h-7 w-full rounded-[2px] border border-[#2c323e] bg-[#0a0b0d] px-2 font-mono text-[11px]"
                        />
                      </label>
                      <label className="space-y-1">
                        <span className="font-mono text-[9.5px] text-[#8d96a5]">HOOK TEXT</span>
                        <input
                          value={cand.hook}
                          onChange={e => updateCandidate(cand.id, { hook: e.target.value })}
                          className="h-7 w-full rounded-[2px] border border-[#2c323e] bg-[#0a0b0d] px-2 text-[11px]"
                        />
                      </label>
                    </div>

                    <div className="grid grid-cols-2 gap-3" onClick={e => e.stopPropagation()}>
                      <label className="space-y-1">
                        <div className="flex justify-between text-[10.5px] text-[#9aa2b1]">
                          <span>Focal Pan X</span>
                          <span className="font-mono">{cand.panX}%</span>
                        </div>
                        <input
                          type="range"
                          min={-40}
                          max={40}
                          value={cand.panX}
                          onChange={e => updateCandidate(cand.id, { panX: Number(e.target.value) })}
                          className="studio-slider w-full"
                        />
                      </label>
                      <label className="space-y-1">
                        <div className="flex justify-between text-[10.5px] text-[#9aa2b1]">
                          <span>Crop Zoom</span>
                          <span className="font-mono">{cand.zoom}%</span>
                        </div>
                        <input
                          type="range"
                          min={100}
                          max={220}
                          value={cand.zoom}
                          onChange={e => updateCandidate(cand.id, { zoom: Number(e.target.value) })}
                          className="studio-slider w-full"
                        />
                      </label>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="rounded-[3px] border border-dashed border-[#2d3340] bg-[#0d0f13] px-5 py-12 text-center">
              <Film className="mx-auto h-7 w-7 text-[#4d5668]" />
              <p className="mt-3 text-[13px] font-medium text-[#dce0e8]">
                No short-form candidates yet
              </p>
              <p className="mt-1 text-[11.5px] text-[#7c8494]">
                Click <strong>Detect Audio Highlights</strong> to scan real energy peaks in your
                video, or click <strong>Add Clip</strong> to cut a custom segment.
              </p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
