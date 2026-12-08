"use client";

import { useEffect, useRef, useState } from "react";
import {
  AudioLines, Copy, Film, Image as ImageIcon, MoveLeft, MoveRight,
  Pause, Play, Plus, Redo2, Save, Scissors, Trash2, Undo2, Video
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type Asset = { id: string; name: string; type: string; mimeType: string | null; url: string | null };
type SavedClip = { assetId: string; trimStart: number; trimEnd: number };
type Clip = SavedClip & { id: string; name: string; url: string; duration: number };

export function VideoEditor({
  projectId,
  assets,
  initialTimeline
}: {
  projectId: string;
  assets: Asset[];
  initialTimeline: SavedClip[];
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [clips, setClips] = useState<Clip[]>([]);
  const [past, setPast] = useState<Clip[][]>([]);
  const [future, setFuture] = useState<Clip[][]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [status, setStatus] = useState("Timeline ready");
  const [saving, setSaving] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [exportJob, setExportJob] = useState<{
    id: string;
    status: string;
    progress: number;
    downloadUrl?: string | null;
    errorMessage?: string | null;
  } | null>(null);

  const selected = clips.find(clip => clip.id === selectedId) ?? null;
  const sequenceDuration = clips.reduce(
    (total, clip) => total + Math.max(0, clip.trimEnd - clip.trimStart),
    0
  );
  const fmt = (value: number) => {
    const seconds = Math.max(0, Math.floor(Number.isFinite(value) ? value : 0));
    return String(Math.floor(seconds / 60)).padStart(2, "0") + ":" +
      String(seconds % 60).padStart(2, "0");
  };

  useEffect(() => {
    const restored = initialTimeline.flatMap((item, index) => {
      const asset = assets.find(candidate => candidate.id === item.assetId);
      return asset?.url && asset.type === "video"
        ? [{
            id: asset.id + "-" + index,
            assetId: asset.id,
            name: asset.name,
            url: asset.url,
            trimStart: item.trimStart || 0,
            trimEnd: item.trimEnd || 0,
            duration: 0
          }]
        : [];
    });
    setClips(restored);
    setPast([]);
    setFuture([]);
    setSelectedId(restored[0]?.id ?? "");
  }, [initialTimeline, assets]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !selected) return;
    video.pause();
    setPlaying(false);
    video.src = selected.url;
    video.load();

    const loaded = () => {
      const mediaDuration = Number.isFinite(video.duration) ? video.duration : 0;
      setDuration(mediaDuration);
      setClips(old => old.map(clip => clip.id === selected.id
        ? {
            ...clip,
            duration: mediaDuration,
            trimStart: Math.min(clip.trimStart, mediaDuration),
            trimEnd: clip.trimEnd > clip.trimStart && clip.trimEnd <= mediaDuration
              ? clip.trimEnd
              : mediaDuration
          }
        : clip
      ));
      video.currentTime = Math.min(selected.trimStart, mediaDuration || selected.trimStart);
      setTime(video.currentTime);
    };

    video.addEventListener("loadedmetadata", loaded);
    return () => video.removeEventListener("loadedmetadata", loaded);
  }, [selectedId, selected?.url]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const tick = () => {
      setTime(video.currentTime);
      if (selected && selected.trimEnd > selected.trimStart && video.currentTime >= selected.trimEnd) {
        video.pause();
        video.currentTime = selected.trimEnd;
        setPlaying(false);
      }
    };
    const ended = () => setPlaying(false);
    video.addEventListener("timeupdate", tick);
    video.addEventListener("ended", ended);
    return () => {
      video.removeEventListener("timeupdate", tick);
      video.removeEventListener("ended", ended);
    };
  }, [selectedId, selected?.trimStart, selected?.trimEnd]);

  function commit(next: Clip[], nextSelectedId = selectedId) {
    setPast(old => [...old.slice(-49), clips]);
    setFuture([]);
    setClips(next);
    setSelectedId(nextSelectedId);
    setStatus("Unsaved changes");
  }

  function undo() {
    if (!past.length) return;
    const previous = past[past.length - 1];
    setFuture(old => [clips, ...old].slice(0, 50));
    setPast(old => old.slice(0, -1));
    setClips(previous);
    setSelectedId(previous.some(clip => clip.id === selectedId) ? selectedId : previous[0]?.id ?? "");
    setStatus("Undo applied · Unsaved changes");
  }

  function redo() {
    if (!future.length) return;
    const next = future[0];
    setPast(old => [...old, clips].slice(-50));
    setFuture(old => old.slice(1));
    setClips(next);
    setSelectedId(next.some(clip => clip.id === selectedId) ? selectedId : next[0]?.id ?? "");
    setStatus("Redo applied · Unsaved changes");
  }

  function add(asset: Asset) {
    if (!asset.url) return;
    const clip: Clip = {
      id: crypto.randomUUID(),
      assetId: asset.id,
      name: asset.name,
      url: asset.url,
      trimStart: 0,
      trimEnd: 0,
      duration: 0
    };
    commit([...clips, clip], clip.id);
  }

  function trim(field: "trimStart" | "trimEnd", value: number) {
    if (!selected) return;
    const nextValue = Math.max(0, Math.min(duration || Number.MAX_SAFE_INTEGER, value));
    const updated = clips.map(clip => {
      if (clip.id !== selected.id) return clip;
      if (field === "trimStart") {
        return { ...clip, trimStart: Math.min(nextValue, Math.max(0, clip.trimEnd - 0.05)) };
      }
      return { ...clip, trimEnd: Math.max(nextValue, clip.trimStart + 0.05) };
    });
    commit(updated);
  }

  function move(direction: -1 | 1) {
    if (!selected) return;
    const index = clips.findIndex(clip => clip.id === selected.id);
    const destination = index + direction;
    if (destination < 0 || destination >= clips.length) return;
    const next = [...clips];
    [next[index], next[destination]] = [next[destination], next[index]];
    commit(next);
  }

  function splitSelected() {
    if (!selected) return;
    const cut = videoRef.current?.currentTime ?? time;
    if (cut <= selected.trimStart + 0.05 || cut >= selected.trimEnd - 0.05) {
      setStatus("Move the playhead inside the selected clip before splitting.");
      return;
    }
    const index = clips.findIndex(clip => clip.id === selected.id);
    const first = { ...selected, id: crypto.randomUUID(), trimEnd: cut };
    const second = { ...selected, id: crypto.randomUUID(), trimStart: cut };
    const next = [...clips];
    next.splice(index, 1, first, second);
    commit(next, second.id);
    setStatus("Clip split at playhead · Unsaved changes");
  }

  function duplicateSelected() {
    if (!selected) return;
    const index = clips.findIndex(clip => clip.id === selected.id);
    const duplicate = { ...selected, id: crypto.randomUUID(), name: selected.name + " copy" };
    const next = [...clips];
    next.splice(index + 1, 0, duplicate);
    commit(next, duplicate.id);
  }

  function removeSelected() {
    if (!selected) return;
    const next = clips.filter(clip => clip.id !== selected.id);
    commit(next, next[Math.min(clips.findIndex(clip => clip.id === selected.id), next.length - 1)]?.id ?? "");
  }

  async function save(): Promise<boolean> {
    setSaving(true);
    setStatus("Saving timeline…");
    try {
      const db = createClient();
      const { data: { user } } = await db.auth.getUser();
      const { error } = await db.from("edit_sessions").upsert({
        project_id: projectId,
        timeline: clips.map(({ assetId, trimStart, trimEnd }) => ({ assetId, trimStart, trimEnd })),
        updated_by: user?.id
      }, { onConflict: "project_id" });
      if (error) throw error;
      setStatus("Timeline saved");
      return true;
    } catch (error) {
      setStatus("Save failed: " + (error instanceof Error ? error.message : "Unknown error"));
      return false;
    } finally {
      setSaving(false);
    }
  }

  async function queueExport() {
    if (!clips.length || exporting) return;
    const saved = await save();
    if (!saved) return;
    setExporting(true);
    setExportJob(null);
    try {
      const response = await fetch("/api/render-jobs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ projectId })
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not queue export.");
      setExportJob({ id: result.job.id, status: result.job.status, progress: 0 });
      setStatus("Export added to the render queue.");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Could not queue export.");
    } finally {
      setExporting(false);
    }
  }

  useEffect(() => {
    let active = true;
    void fetch("/api/render-jobs?projectId=" + encodeURIComponent(projectId), { cache: "no-store" })
      .then(async response => {
        const result = await response.json();
        if (active && response.ok && result.job) setExportJob(result.job);
      })
      .catch(() => {});
    return () => { active = false; };
  }, [projectId]);

  useEffect(() => {
    if (!exportJob || !["queued", "running"].includes(exportJob.status)) return;
    let active = true;
    const refresh = async () => {
      try {
        const response = await fetch("/api/render-jobs?projectId=" + encodeURIComponent(projectId), { cache: "no-store" });
        const result = await response.json();
        if (active && response.ok && result.job) setExportJob(result.job);
      } catch {}
    };
    void refresh();
    const timer = setInterval(() => void refresh(), 2500);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [exportJob?.id, exportJob?.status, projectId]);

  function play() {
    const video = videoRef.current;
    if (!video || !selected) return;
    if (video.paused) {
      if (video.currentTime < selected.trimStart || video.currentTime >= selected.trimEnd) {
        video.currentTime = selected.trimStart;
      }
      void video.play()
        .then(() => setPlaying(true))
        .catch(() => setStatus("Could not play this source format."));
    } else {
      video.pause();
      setPlaying(false);
    }
  }

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target;
      if (target instanceof HTMLElement && target.closest("input, textarea, select, [contenteditable='true']")) return;
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "z") {
        event.preventDefault();
        if (event.shiftKey) redo();
        else undo();
      } else if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "y") {
        event.preventDefault();
        redo();
      } else if (event.code === "Space") {
        event.preventDefault();
        play();
      } else if (event.key.toLowerCase() === "s" && !event.ctrlKey && !event.metaKey) {
        event.preventDefault();
        splitSelected();
      } else if (event.key === "Delete" || event.key === "Backspace") {
        event.preventDefault();
        removeSelected();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  return (
    <div className="editor-layout">
      <aside className="editor-media-panel">
        <div className="editor-panel-title">
          <div><span>PROJECT MEDIA</span><strong>Source files</strong></div>
          <span className="editor-count">{assets.length}</span>
        </div>
        {assets.length ? (
          <div className="editor-asset-list">
            {assets.map(asset => (
              <div className="editor-asset" key={asset.id}>
                <span className="editor-asset-icon">
                  {asset.type === "video" ? <Film size={16}/> : asset.type === "audio" ? <AudioLines size={16}/> : <ImageIcon size={16}/>}
                </span>
                <div className="editor-asset-copy">
                  <strong title={asset.name}>{asset.name}</strong>
                  <small>{asset.type} · {asset.mimeType || "Unknown format"}</small>
                </div>
                {asset.type === "video" && asset.url && (
                  <button className="editor-add" title="Add to timeline" aria-label={"Add " + asset.name + " to timeline"} onClick={() => add(asset)}>
                    <Plus size={15}/>
                  </button>
                )}
              </div>
            ))}
          </div>
        ) : (
          <div className="editor-empty">Upload video in the <a href="/media">Media Library</a> first.</div>
        )}
      </aside>

      <section className="editor-workspace">
        <div className="editor-preview-area">
          <div className="editor-preview-label"><span>PREVIEW MONITOR</span><span>Source clip preview</span></div>
          <div className="editor-monitor">
            {selected ? (
              <video ref={videoRef} className="editor-video" playsInline preload="metadata"/>
            ) : (
              <div className="editor-no-preview">
                <Video size={35}/><strong>Your preview monitor</strong><span>Add a video source to begin.</span>
              </div>
            )}
          </div>
          <div className="editor-transport">
            <button className="transport-play" onClick={play} disabled={!selected} aria-label={playing ? "Pause preview" : "Play preview"}>
              {playing ? <Pause size={16}/> : <Play size={16}/>}
            </button>
            <span className="editor-timecode">{fmt(time)} <i>/</i> {fmt(duration)}</span>
            <input
              className="editor-seek"
              aria-label="Preview position"
              type="range"
              min={selected?.trimStart ?? 0}
              max={Math.max(selected?.trimEnd ?? 0, 0.1)}
              step=".05"
              value={Math.min(time, selected?.trimEnd ?? 0)}
              onChange={event => {
                if (videoRef.current) {
                  videoRef.current.currentTime = Number(event.target.value);
                  setTime(Number(event.target.value));
                }
              }}
              disabled={!selected}
            />
          </div>
        </div>

        <div className="editor-timeline-panel">
          <div className="editor-timeline-head">
            <div>
              <span>EDIT TIMELINE</span>
              <strong>{clips.length} clips · {fmt(sequenceDuration)} sequence</strong>
            </div>
            <div className="editor-head-actions">
              <button className="editor-tool-button" onClick={undo} disabled={!past.length} title="Undo (Ctrl/Cmd + Z)"><Undo2 size={14}/></button>
              <button className="editor-tool-button" onClick={redo} disabled={!future.length} title="Redo (Ctrl/Cmd + Shift + Z)"><Redo2 size={14}/></button>
              <button className="editor-save" onClick={() => void save()} disabled={saving}><Save size={14}/>{saving ? "Saving…" : "Save timeline"}</button>
              <button className="editor-export" onClick={() => void queueExport()} disabled={saving || exporting || clips.length === 0}>
                <Video size={14}/>{exporting ? "Queueing…" : "Export MP4"}
              </button>
            </div>
          </div>

          <div className="editor-edit-toolbar">
            <button onClick={splitSelected} disabled={!selected}><Scissors size={13}/> Split at playhead <kbd>S</kbd></button>
            <button onClick={duplicateSelected} disabled={!selected}><Copy size={13}/> Duplicate</button>
            <button onClick={removeSelected} disabled={!selected}><Trash2 size={13}/> Delete <kbd>Del</kbd></button>
            <span>Space: play / pause</span>
          </div>

          <div className="editor-ruler">
            {Array.from({ length: Math.max(2, Math.ceil(sequenceDuration / 10) + 1) }, (_, index) => (
              <span key={index}>{fmt(index * 10)}</span>
            ))}
          </div>
          <div className="editor-track-label"><Film size={14}/> VIDEO 1 <span>MAIN TRACK · {clips.length} CLIPS</span></div>
          <div className="editor-track">
            {clips.length ? clips.map((clip, index) => (
              <button
                key={clip.id}
                className={"editor-clip " + (clip.id === selectedId ? "selected" : "")}
                style={{ width: Math.max(9, sequenceDuration ? ((clip.trimEnd - clip.trimStart) / sequenceDuration) * 100 : 12) + "%" }}
                onClick={() => setSelectedId(clip.id)}
                title={clip.name + " · " + fmt(clip.trimEnd - clip.trimStart)}
              >
                <span>{String(index + 1).padStart(2, "0")}</span>
                <strong>{clip.name}</strong>
                <small>{fmt(Math.max(0, clip.trimEnd - clip.trimStart))}</small>
              </button>
            )) : <div className="editor-track-empty">Add video clips from Source files</div>}
          </div>

          <div className="editor-track-label audio-track-label"><AudioLines size={14}/> AUDIO 1 <span>AUDIO TRACK · NOT YET EDITABLE</span></div>
          <div className="editor-track audio-track"><span className="editor-track-empty">Dedicated multitrack audio editing is a planned milestone.</span></div>

          {selected ? (
            <div className="editor-clip-controls">
              <div className="editor-selected-title">
                <Scissors size={15}/><strong>Selected clip</strong><span>{selected.name}</span>
              </div>
              <label>IN
                <input type="number" min="0" max={duration || undefined} step=".1" value={selected.trimStart.toFixed(1)} onChange={event => trim("trimStart", Number(event.target.value))}/>
              </label>
              <label>OUT
                <input type="number" min={selected.trimStart} max={duration || undefined} step=".1" value={selected.trimEnd.toFixed(1)} onChange={event => trim("trimEnd", Number(event.target.value))}/>
              </label>
              <div className="editor-clip-actions">
                <button title="Move earlier" aria-label="Move clip earlier" onClick={() => move(-1)}><MoveLeft size={15}/></button>
                <button title="Move later" aria-label="Move clip later" onClick={() => move(1)}><MoveRight size={15}/></button>
                <button title="Duplicate clip" aria-label="Duplicate clip" onClick={duplicateSelected}><Copy size={14}/></button>
                <button title="Remove clip" aria-label="Remove clip" onClick={removeSelected}><Trash2 size={15}/></button>
              </div>
            </div>
          ) : <p className="editor-hint">Select a clip to edit its in and out points.</p>}

          <div className="editor-save-status" role="status" aria-live="polite">{status}</div>
          {exportJob && (
            <div className="editor-export-status">
              <span>EXPORT · {exportJob.status.toUpperCase()} · {exportJob.progress}%</span>
              {exportJob.errorMessage && <p>{exportJob.errorMessage}</p>}
              {exportJob.downloadUrl && <a href={exportJob.downloadUrl} target="_blank" rel="noreferrer">Download MP4</a>}
            </div>
          )}
        </div>
        <p className="editor-disclaimer">
          Current editing operations are source preview, clip ordering, trimming, splitting, duplication, deletion, undo/redo and saved timeline metadata. Export is processed by the FFmpeg worker. Dedicated audio mixing, transitions, captions, effects and multi-track compositing remain outstanding.
        </p>
      </section>
    </div>
  );
}
