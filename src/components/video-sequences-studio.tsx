"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Download, Music, Pause, Play, RotateCcw, Search, Upload, Volume2, VolumeX } from "lucide-react";
import {
  drawVideoSequenceFrame,
  playVideoSoundtrack,
  subscribeVideoImages,
  VIDEO_CHOREOGRAPHIES,
  VIDEO_SOUNDTRACKS,
  type VideoChoreographyId,
  type VideoSoundtrackId,
  type VideoTemplateItem
} from "@/lib/video-motion-audio-engine";
import { VIDEO_CATALOG_30 } from "@/lib/video-catalog-30";
import { STUDIO_TEMPLATE_PHOTOS } from "@/lib/live-graphic-template";
import { DeezerMusicPicker, type DeezerTrack } from "@/components/deezer-music-picker";

export function MiniVideoThumb({ item }: { item: VideoTemplateItem }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const paint = () => {
      const c = ref.current;
      if (!c) return;
      const ctx = c.getContext("2d");
      if (!ctx) return;
      drawVideoSequenceFrame(ctx, item, c.width, c.height, Math.max(4.5, item.durationSec * 0.68));
    };
    paint();
    return subscribeVideoImages(paint);
  }, [item]);
  return <canvas ref={ref} width={480} height={270} className="block aspect-video w-full object-cover" />;
}

export function VideoSequencesStudio({ initialVideoId }: { initialVideoId?: string } = {}) {
  const [selected, setSelected] = useState<VideoTemplateItem>(() => {
    const found = initialVideoId ? VIDEO_CATALOG_30.find(v => v.id === initialVideoId) : undefined;
    return { ...(found ?? VIDEO_CATALOG_30[0]) };
  });
  const [kindFilter, setKindFilter] = useState<"all" | "intro" | "outro">("all");
  const [search, setSearch] = useState("");
  const [playing, setPlaying] = useState(true);
  const [soundOn, setSoundOn] = useState(true);
  const [audioVol, setAudioVol] = useState(0.88);
  const [customAudioName, setCustomAudioName] = useState<string>("");
  const [activeDeezerId, setActiveDeezerId] = useState<string | undefined>(undefined);
  const customAudioBufRef = useRef<AudioBuffer | null>(null);
  const activeSourceRef = useRef<AudioBufferSourceNode | null>(null);
  const playTokenRef = useRef<number>(0);
  const [tSec, setTSec] = useState(0);
  const [exporting, setExporting] = useState(false);
  const [status, setStatus] = useState("Select any 10–20s broadcast sequence — plays real studio SA & creator music MP3s, or upload your own commentary/track.");

  useEffect(() => {
    if (!initialVideoId) return;
    const found = VIDEO_CATALOG_30.find(v => v.id === initialVideoId);
    if (found) {
      setSelected({ ...found });
      setTSec(0);
      setPlaying(true);
    }
  }, [initialVideoId]);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const startWallRef = useRef<number>(0);

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return VIDEO_CATALOG_30.filter(v => {
      if (kindFilter !== "all" && v.kind !== kindFilter) return false;
      if (!q) return true;
      return v.name.toLowerCase().includes(q) || v.topic.toLowerCase().includes(q) || v.choreography.toLowerCase().includes(q);
    });
  }, [kindFilter, search]);

  const getSharedAudioCtx = useCallback(() => {
    if (typeof window === "undefined") return null;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!audioCtxRef.current || audioCtxRef.current.state === "closed") {
      audioCtxRef.current = new AudioCtx();
    }
    return audioCtxRef.current;
  }, []);

  const stopAudio = useCallback(() => {
    playTokenRef.current += 1;
    try {
      activeSourceRef.current?.stop();
      activeSourceRef.current?.disconnect();
    } catch {
      // already stopped
    }
    activeSourceRef.current = null;
  }, []);

  const triggerSound = useCallback(
    async (item: VideoTemplateItem) => {
      stopAudio();
      if (!soundOn || item.soundtrack === "none" || typeof window === "undefined") return;
      const myToken = playTokenRef.current;
      try {
        const ctx = getSharedAudioCtx();
        if (!ctx) return;
        if (ctx.state === "suspended") await ctx.resume();
        const ok = await playVideoSoundtrack(
          ctx,
          item.soundtrack,
          item.durationSec,
          undefined,
          customAudioBufRef.current,
          audioVol,
          src => {
            if (playTokenRef.current !== myToken) {
              try { src.stop(); } catch {}
              return;
            }
            activeSourceRef.current = src;
          }
        );
        if (playTokenRef.current !== myToken) return;
        if (!ok) {
          if (item.soundtrack === "custom-upload") {
            setStatus("Pick a live Deezer track or upload an MP3/WAV/M4A file first.");
          } else {
            setStatus(`Could not load audio track "${item.soundtrack}". Click Preview w/ Sound to retry or pick a Deezer track.`);
          }
        } else {
          const trackLabel = item.soundtrack === "custom-upload"
            ? customAudioName || "Custom Audio"
            : VIDEO_SOUNDTRACKS.find(s => s.id === item.soundtrack)?.label || item.soundtrack;
          setStatus(`♪ Playing "${item.name}" · Audio: ${trackLabel}`);
        }
      } catch {
        setStatus("Audio playback paused by browser — click Preview w/ Sound to unlock audio.");
      }
    },
    [soundOn, stopAudio, audioVol, getSharedAudioCtx, customAudioName]
  );

  async function handleSelectDeezerTrack(track: DeezerTrack) {
    try {
      setStatus(`Loading real preview: "${track.title}" by ${track.artist}…`);
      const res = await fetch(`/api/music/deezer/stream?url=${encodeURIComponent(track.previewUrl)}`);
      if (!res.ok) {
        const err = (await res.json().catch(() => ({}))) as { error?: string };
        setStatus(err.error || "Could not load that Deezer preview.");
        return;
      }
      const bytes = await res.arrayBuffer();
      const ctx = getSharedAudioCtx();
      if (!ctx) return;
      if (ctx.state === "suspended") await ctx.resume();
      const decoded = await ctx.decodeAudioData(bytes.slice(0));
      customAudioBufRef.current = decoded;
      setActiveDeezerId(track.id);
      setCustomAudioName(`${track.title} — ${track.artist} (Deezer)`);
      const next: VideoTemplateItem = { ...selected, soundtrack: "custom-upload" };
      setSelected(next);
      setTSec(0);
      startWallRef.current = performance.now();
      setPlaying(true);
      await triggerSound(next);
    } catch {
      setStatus("Could not decode that Deezer preview. Please try another track.");
    }
  }

  async function handleCustomAudioUpload(file?: File) {
    if (!file) return;
    if (file.size > 25_000_000) {
      setStatus("Audio file must be under 25 MB.");
      return;
    }
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const tmp = new AudioCtx();
      const buf = await tmp.decodeAudioData(await file.arrayBuffer());
      await tmp.close().catch(() => {});
      customAudioBufRef.current = buf;
      setCustomAudioName(file.name);
      const next: VideoTemplateItem = { ...selected, soundtrack: "custom-upload" };
      setSelected(next);
      setStatus(`Loaded custom audio: "${file.name}" (${buf.duration.toFixed(1)}s). Press Preview or Export Video!`);
      void triggerSound(next);
    } catch {
      setStatus("Could not decode that audio file. Use MP3, WAV, OGG or M4A.");
    }
  }

  useEffect(
    () => () => {
      stopAudio();
      void audioCtxRef.current?.close().catch(() => {});
      audioCtxRef.current = null;
    },
    [stopAudio]
  );

  // Real-time 60fps canvas animation loop
  useEffect(() => {
    const c = canvasRef.current;
    if (!c) return;
    const ctx = c.getContext("2d");
    if (!ctx) return;

    if (!playing) {
      drawVideoSequenceFrame(ctx, selected, c.width, c.height, tSec);
      return;
    }

    startWallRef.current = performance.now() - tSec * 1000;
    let raf = 0;
    const tick = (now: number) => {
      const elapsed = ((now - startWallRef.current) / 1000) % selected.durationSec;
      setTSec(elapsed);
      drawVideoSequenceFrame(ctx, selected, c.width, c.height, elapsed);
      raf = window.requestAnimationFrame(tick);
    };
    raf = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing, selected]);

  function replayWithSound() {
    setTSec(0);
    startWallRef.current = performance.now();
    setPlaying(true);
    triggerSound(selected);
    setStatus(`Playing "${selected.name}" with ${selected.soundtrack} soundtrack.`);
  }

  async function exportVideoWithAudio() {
    if (exporting) return;
    if (typeof document === "undefined" || typeof MediaRecorder === "undefined") {
      setStatus("Video export requires MediaRecorder support.");
      return;
    }
    stopAudio();
    const W = 1280;
    const H = 720;
    const off = document.createElement("canvas");
    off.width = W;
    off.height = H;
    const ctx = off.getContext("2d");
    if (!ctx || typeof off.captureStream !== "function") {
      setStatus("Canvas video stream capture is unavailable in this environment.");
      return;
    }

    const stream = off.captureStream(30);
    let audioCtx: AudioContext | null = null;
    if (selected.soundtrack !== "none") {
      try {
        const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        audioCtx = new AudioCtx();
        if (audioCtx.state === "suspended") await audioCtx.resume();
        const dest = audioCtx.createMediaStreamDestination();
        dest.stream.getAudioTracks().forEach(tr => stream.addTrack(tr));
        await playVideoSoundtrack(audioCtx, selected.soundtrack, selected.durationSec, dest, customAudioBufRef.current, audioVol);
      } catch {
        audioCtx = null;
      }
    }

    const mimeCandidates = ["video/mp4", "video/webm;codecs=vp9,opus", "video/webm;codecs=vp8,opus", "video/webm"];
    const mimeType = mimeCandidates.find(m => MediaRecorder.isTypeSupported(m)) || "";
    const recorder = new MediaRecorder(stream, mimeType ? { mimeType, videoBitsPerSecond: 5_000_000 } : { videoBitsPerSecond: 5_000_000 });
    const chunks: BlobPart[] = [];
    recorder.ondataavailable = ev => {
      if (ev.data && ev.data.size > 0) chunks.push(ev.data);
    };

    const durMs = selected.durationSec * 1000;
    const startMs = performance.now();
    setExporting(true);
    setStatus(`Rendering ${selected.durationSec}s HD video (1280×720 · 30fps · stereo audio)…`);

    let raf = 0;
    const renderFrame = (now: number) => {
      const elapsedSec = Math.min(selected.durationSec, (now - startMs) / 1000);
      drawVideoSequenceFrame(ctx, selected, W, H, elapsedSec);
      if (now - startMs < durMs) raf = window.requestAnimationFrame(renderFrame);
    };

    recorder.onstop = () => {
      if (raf) window.cancelAnimationFrame(raf);
      if (audioCtx) void audioCtx.close().catch(() => {});
      const isMp4 = mimeType.includes("mp4");
      const ext = isMp4 ? "mp4" : "webm";
      const blob = new Blob(chunks, { type: mimeType || "video/webm" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${selected.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${selected.durationSec}s.${ext}`;
      a.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 4000);
      setExporting(false);
      setStatus(`Exported ${ext.toUpperCase()} with embedded audio (${(blob.size / 1024 / 1024).toFixed(2)} MB).`);
    };

    recorder.start(200);
    raf = window.requestAnimationFrame(renderFrame);
    window.setTimeout(() => {
      if (recorder.state !== "inactive") recorder.stop();
    }, durMs + 120);
  }

  return (
    <div className="space-y-2.5">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-lg border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-3.5 py-2.5">
        <div>
          <div className="text-[13.5px] font-semibold text-white">Video Intros &amp; Outros Studio</div>
          <p className="text-[11px] text-[#a1a1aa]">30 multi-scene packages (10–20s) · Real SA &amp; studio MP3 music · Custom commentary/audio upload</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSoundOn(v => !v)}
            className="inline-flex h-8 items-center gap-1.5 rounded border border-white/[0.08] bg-[rgba(18,18,24,0.58)] px-2.5 text-[11px] text-[#f5f5f7] hover:text-white cursor-pointer"
          >
            {soundOn ? <Volume2 className="h-3.5 w-3.5 text-[#30d158]" /> : <VolumeX className="h-3.5 w-3.5 text-[#a1a1aa]" />}
            {soundOn ? "Sound On" : "Muted"}
          </button>
          <button
            type="button"
            onClick={replayWithSound}
            className="inline-flex h-8 items-center gap-1.5 rounded border border-white/[0.11] bg-[rgba(18,18,24,0.58)] px-3 text-[11.5px] font-medium text-white hover:border-white cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Preview w/ Sound
          </button>
          <button
            type="button"
            disabled={exporting}
            onClick={() => void exportVideoWithAudio()}
            className="inline-flex h-8 items-center gap-1.5 rounded bg-[#d11a2a] px-3.5 text-[11.5px] font-semibold text-white hover:bg-[#d11a2a] disabled:opacity-60 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" /> {exporting ? "Rendering…" : "Export Video (w/ Audio)"}
          </button>
        </div>
      </div>

      {/* 3-Zone Studio */}
      <div className="grid items-start gap-2.5 xl:grid-cols-[276px_minmax(0,1fr)_284px]">
        {/* Left: 30 Video Library */}
        <aside className="flex max-h-[calc(100vh-175px)] flex-col rounded-lg border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-3 space-y-2.5">
          <div className="flex gap-1">
            {(["all", "intro", "outro"] as const).map(k => (
              <button
                key={k}
                type="button"
                onClick={() => setKindFilter(k)}
                className={`flex-1 rounded py-1 text-[10.5px] font-semibold capitalize cursor-pointer ${kindFilter === k ? "bg-[#d11a2a] text-white" : "bg-[rgba(18,18,24,0.58)] text-[#a1a1aa] hover:text-white"}`}
              >
                {k === "all" ? `All (${VIDEO_CATALOG_30.length})` : k === "intro" ? "Intros (15)" : "Outros (15)"}
              </button>
            ))}
          </div>
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#71717a]" />
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search 30 videos…" className="h-8 w-full rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] pl-8 pr-2 text-[11.5px] text-white" />
          </div>
          <div className="flex-1 space-y-2 overflow-y-auto pr-1">
            {visible.map(v => (
              <button
                key={v.id}
                type="button"
                onClick={() => {
                  setSelected({ ...v });
                  setTSec(0);
                  startWallRef.current = performance.now();
                  setPlaying(true);
                  void triggerSound(v);
                  setStatus(`Loaded ${v.kind.toUpperCase()}: "${v.name}" (${v.choreography} · ${v.soundtrack}).`);
                }}
                className={`w-full overflow-hidden rounded-md border text-left transition cursor-pointer ${selected.id === v.id ? "border-[#ff3746]/45 bg-[rgba(18,18,24,0.58)]" : "border-white/[0.08] bg-[rgba(18,18,24,0.58)] hover:border-white/[0.11]"}`}
              >
                <div className="relative">
                  <MiniVideoThumb item={v} />
                  <span className="absolute left-1.5 top-1.5 rounded bg-black/80 px-1.5 py-0.5 font-mono text-[8px] font-bold uppercase text-white">
                    {v.kind} · {v.durationSec}s
                  </span>
                </div>
                <div className="p-2">
                  <div className="truncate text-[11.5px] font-semibold text-white">{v.name}</div>
                  <div className="mt-0.5 flex items-center justify-between text-[9.5px] text-[#a1a1aa]">
                    <span>{v.topic}</span>
                    <span className="font-mono">{v.soundtrack}</span>
                  </div>
                </div>
              </button>
            ))}
          </div>
        </aside>

        {/* Center: Live 16:9 Broadcast Monitor */}
        <section className="space-y-2.5 min-w-0">
          <div className="overflow-hidden rounded-lg border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-4 sm:p-6">
            <canvas ref={canvasRef} width={1280} height={720} className="block aspect-video w-full rounded-[2px] border border-white/[0.08] shadow-2xl" />
            <div className="mt-3 flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  const next = !playing;
                  setPlaying(next);
                  if (next) triggerSound(selected);
                  else stopAudio();
                }}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded border border-white/[0.11] bg-[rgba(18,18,24,0.58)] text-white hover:border-white cursor-pointer"
              >
                {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              </button>
              <input
                type="range"
                min={0}
                max={selected.durationSec}
                step={0.05}
                value={tSec}
                onChange={e => {
                  setPlaying(false);
                  stopAudio();
                  setTSec(Number(e.target.value));
                }}
                className="flex-1 accent-[#d11a2a]"
              />
              <span className="w-20 text-right font-mono text-[10.5px] text-[#a1a1aa]">
                {tSec.toFixed(1)}s / {selected.durationSec}.0s
              </span>
            </div>
          </div>
          <div className="rounded-lg border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-3 py-2 text-[11px] text-[#a1a1aa]">
            {status}
          </div>
        </section>

        {/* Right: Video & Sound Inspector */}
        <aside className="max-h-[calc(100vh-175px)] space-y-3 overflow-y-auto rounded-lg border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-3.5">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[#a1a1aa]">Sequence Inspector</div>

          <label className="block space-y-1 text-[10px] text-[#a1a1aa]">
            Motion Choreography (10 Styles)
            <select
              value={selected.choreography}
              onChange={e => setSelected(curr => ({ ...curr, choreography: e.target.value as VideoChoreographyId }))}
              className="h-8 w-full rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2 text-[11.5px] text-white"
            >
              {VIDEO_CHOREOGRAPHIES.map(c => <option key={c.id} value={c.id}>{c.label}</option>)}
            </select>
          </label>

          <label className="block space-y-1 text-[10px] text-[#a1a1aa]">
            Real Studio Soundtrack (MP3 · CC BY 4.0)
            <select
              value={selected.soundtrack}
              onChange={e => {
                const next = { ...selected, soundtrack: e.target.value as VideoSoundtrackId };
                setSelected(next);
                void triggerSound(next);
              }}
              className="h-8 w-full rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2 text-[11.5px] text-white"
            >
              {VIDEO_SOUNDTRACKS.map(s => <option key={s.id} value={s.id}>{s.label} — {s.desc}</option>)}
            </select>
          </label>

          <label className="flex h-8 w-full cursor-pointer items-center justify-center gap-1.5 rounded border border-dashed border-white/[0.11] bg-[rgba(18,18,24,0.58)] text-[11px] font-medium text-[#f5f5f7] hover:border-[#ff3746]/45">
            <Upload className="h-3.5 w-3.5" />
            {customAudioName ? `Replace: ${customAudioName.slice(0, 18)}` : "Upload SA Music / Commentary (.mp3)"}
            <input
              type="file"
              accept="audio/mpeg,audio/wav,audio/ogg,audio/mp4,audio/x-m4a,audio/*"
              className="hidden"
              onChange={e => {
                void handleCustomAudioUpload(e.target.files?.[0]);
                e.currentTarget.value = "";
              }}
            />
          </label>

          <DeezerMusicPicker activeTrackId={activeDeezerId} onSelectTrack={handleSelectDeezerTrack} />

          <label className="block space-y-1 text-[10px] text-[#a1a1aa]">
            Audio Volume · {Math.round(audioVol * 100)}%
            <input type="range" min={0.1} max={1} step={0.05} value={audioVol} onChange={e => setAudioVol(Number(e.target.value))} className="w-full accent-[#d11a2a]" />
          </label>

          {(selected.choreography === "football-pitch-broadcast" || selected.choreography === "football-fulltime-board") && (
            <div className="space-y-2 rounded border border-white/[0.08] bg-[rgba(18,18,24,0.58)] p-2.5">
              <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#f5f5f7]">
                <Music className="h-3 w-3 text-[#30d158]" /> Football Broadcast Overlays
              </div>
              <label className="block space-y-1 text-[10px] text-[#a1a1aa]">
                Scoreboard Bar
                <input value={selected.scoreboard ?? ""} onChange={e => setSelected(curr => ({ ...curr, scoreboard: e.target.value }))} className="h-7 w-full rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2 text-[11px] text-white" />
              </label>
              <label className="block space-y-1 text-[10px] text-[#a1a1aa]">
                Commentator Lower Third
                <input value={selected.commentatorLine ?? ""} onChange={e => setSelected(curr => ({ ...curr, commentatorLine: e.target.value }))} className="h-7 w-full rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2 text-[11px] text-white" />
              </label>
            </div>
          )}

          <label className="block space-y-1 text-[10px] text-[#a1a1aa]">
            Background Photo Plate
            <select
              value={selected.photoSrc ?? ""}
              onChange={e => setSelected(curr => ({ ...curr, photoSrc: e.target.value || undefined }))}
              className="h-8 w-full rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2 text-[11px] text-white"
            >
              <option value="">Solid matte background (no photo)</option>
              {STUDIO_TEMPLATE_PHOTOS.slice(0, 60).map(ph => (
                <option key={ph.id} value={ph.src}>{ph.name} ({ph.category})</option>
              ))}
            </select>
          </label>

          <label className="block space-y-1 text-[10px] text-[#a1a1aa]">
            Duration · {selected.durationSec}s (10–20s standard)
            <input type="range" min={10} max={20} value={selected.durationSec} onChange={e => setSelected(curr => ({ ...curr, durationSec: Number(e.target.value) }))} className="w-full accent-[#d11a2a]" />
          </label>

          <label className="block space-y-1 text-[10px] text-[#a1a1aa]">
            Eyebrow / Kicker
            <input value={selected.eyebrow} onChange={e => setSelected(curr => ({ ...curr, eyebrow: e.target.value }))} className="h-8 w-full rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2 text-[11.5px] text-white" />
          </label>

          <label className="block space-y-1 text-[10px] text-[#a1a1aa]">
            Main Title
            <input value={selected.title} onChange={e => setSelected(curr => ({ ...curr, title: e.target.value }))} className="h-8 w-full rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2 text-[12px] font-semibold text-white" />
          </label>

          <label className="block space-y-1 text-[10px] text-[#a1a1aa]">
            Subtitle
            <input value={selected.subtitle} onChange={e => setSelected(curr => ({ ...curr, subtitle: e.target.value }))} className="h-8 w-full rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2 text-[11.5px] text-white" />
          </label>

          <label className="block space-y-1 text-[10px] text-[#a1a1aa]">
            Brand / Channel Tag
            <input value={selected.brand} onChange={e => setSelected(curr => ({ ...curr, brand: e.target.value }))} className="h-8 w-full rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2 text-[11.5px] text-white" />
          </label>

          <div className="grid grid-cols-2 gap-2">
            {(
              [
                ["background", "Background"],
                ["accent", "Accent"],
                ["foreground", "Title"],
                ["muted", "Subtitle"]
              ] as const
            ).map(([k, lbl]) => (
              <label key={k} className="space-y-1 text-[10px] text-[#a1a1aa]">
                {lbl}
                <input type="color" value={selected[k]} onChange={e => setSelected(curr => ({ ...curr, [k]: e.target.value }))} className="h-8 w-full cursor-pointer rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-1" />
              </label>
            ))}
          </div>

          <button
            type="button"
            onClick={() => void triggerSound(selected)}
            className="inline-flex h-8 w-full items-center justify-center gap-1.5 rounded border border-white/[0.11] bg-[rgba(18,18,24,0.58)] text-[11px] font-medium text-white hover:border-[#ff3746]/45 cursor-pointer"
          >
            <Volume2 className="h-3.5 w-3.5" /> Test Soundtrack Audio
          </button>
          <p className="text-[9.5px] leading-relaxed text-[#71717a]">
            Bundled studio music: CC BY 4.0 (Kevin MacLeod · incompetech.com). Attribution saved in <code className="font-mono">/audio/tracks/CREDITS.json</code>.
          </p>
        </aside>
      </div>
    </div>
  );
}
