"use client";

import { useEffect, useRef, useState } from "react";
import {
  Activity,
  AudioWaveform,
  Captions,
  ChevronDown,
  ChevronUp,
  Crosshair,
  Download,
  Image as ImageIcon,
  Languages,
  Play,
  Plus,
  Square,
  UploadCloud,
  X
} from "lucide-react";
import type {
  CaptionStylePreset,
  ClipCameraTrack,
  ClipStabilization,
  ProjectCoverMeta,
  StabilizationStrength,
  StickerLayer,
  TextLayer
} from "@/lib/types";
import {
  CAPCUT_CAPTION_STYLES,
  CAPTION_LANGUAGES,
  DRIX_AUDIO_GENERATOR_PRESETS,
  generateStudioAudioTrackWav,
  matchAudioPresetFromPrompt,
  type StudioAudioGenPresetId
} from "@/lib/capcut-engine";

// ── 1. AUTO CAPTIONS STUDIO MODAL ──────────────────────────────────────────
export type AutoCaptionOptions = {
  source: "video" | "audio" | "both";
  language: string;
  preset: CaptionStylePreset;
  maxWordsPerCue: number; // 0 = full sentence
  clearExisting: boolean;
  removeFillers: boolean;
  karaokeHighlight: boolean;
  uppercase: boolean;
};

export function AutoCaptionsStudioModal({
  open,
  onClose,
  transcribing,
  hasVideoClip,
  hasVoiceoverTrack,
  currentPreset,
  onGenerate
}: {
  open: boolean;
  onClose: () => void;
  transcribing: boolean;
  hasVideoClip: boolean;
  hasVoiceoverTrack: boolean;
  currentPreset: CaptionStylePreset;
  onGenerate: (opts: AutoCaptionOptions) => void;
}) {
  const [source, setSource] = useState<"video" | "audio" | "both">("video");
  const [language, setLanguage] = useState("auto");
  const [preset, setPreset] = useState<CaptionStylePreset>(currentPreset);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [maxWordsPerCue, setMaxWordsPerCue] = useState(3);
  const [clearExisting, setClearExisting] = useState(true);
  const [removeFillers, setRemoveFillers] = useState(true);
  const [karaokeHighlight, setKaraokeHighlight] = useState(true);
  const [uppercase, setUppercase] = useState(false);

  useEffect(() => {
    if (open) setPreset(currentPreset);
  }, [open, currentPreset]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[540px] rounded-[6px] border border-[#2c313c] bg-[#14171d] shadow-2xl"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#252932] px-4 py-3">
          <div className="flex items-center gap-2">
            <Captions className="h-4 w-4 text-[#ed1c2b]" />
            <h3 className="text-[13px] font-semibold text-white">Auto Captions</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Auto Captions"
            className="rounded p-1 text-[#8a92a1] hover:bg-[#22262f] hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[74vh] space-y-3 overflow-y-auto p-4">
          {/* Generate From */}
          <div className="flex items-center justify-between gap-3 rounded-[4px] border border-[#262b35] bg-[#1a1d24] px-3 py-2.5">
            <span className="text-[12px] font-medium text-[#e6eaf0]">Generate from</span>
            <select
              value={source}
              onChange={e => setSource(e.target.value as "video" | "audio" | "both")}
              className="h-7 rounded-[3px] border border-[#323845] bg-[#101217] px-2 text-[11px] text-white cursor-pointer"
            >
              <option value="video">Video audio</option>
              <option value="audio" disabled={!hasVoiceoverTrack}>
                Voiceover / A2 track
              </option>
              <option value="both" disabled={!hasVoiceoverTrack}>
                Video + Voiceover
              </option>
            </select>
          </div>

          {/* Spoken Language */}
          <div className="flex items-center justify-between gap-3 rounded-[4px] border border-[#262b35] bg-[#1a1d24] px-3 py-2.5">
            <span className="inline-flex items-center gap-2 text-[12px] font-medium text-[#e6eaf0]">
              <Languages className="h-3.5 w-3.5 text-[#9ca4b2]" /> Spoken language
            </span>
            <select
              value={language}
              onChange={e => setLanguage(e.target.value)}
              className="h-7 rounded-[3px] border border-[#323845] bg-[#101217] px-2 text-[11px] text-white cursor-pointer"
            >
              {CAPTION_LANGUAGES.map(lang => (
                <option key={lang.code} value={lang.code}>
                  {lang.label}
                </option>
              ))}
            </select>
          </div>

          {/* Visual Templates Grid */}
          <div className="space-y-2 rounded-[4px] border border-[#262b35] bg-[#1a1d24] p-3">
            <div className="flex items-center justify-between">
              <span className="text-[12px] font-medium text-[#e6eaf0]">Caption templates</span>
              <span className="text-[10px] text-[#8a92a1]">{CAPCUT_CAPTION_STYLES.length} styles</span>
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {CAPCUT_CAPTION_STYLES.map(cs => {
                const active = preset === cs.id;
                return (
                  <button
                    key={cs.id}
                    type="button"
                    onClick={() => {
                      setPreset(cs.id);
                      setUppercase(cs.uppercase);
                      setKaraokeHighlight(cs.karaoke);
                    }}
                    className={`flex flex-col justify-between rounded-[4px] border p-2 text-left cursor-pointer ${
                      active
                        ? "border-[#ed1c2b] bg-[#24161a]"
                        : "border-[#2c323e] bg-[#12151b] hover:border-[#495162]"
                    }`}
                  >
                    <div
                      className="flex h-11 w-full items-center justify-center rounded-[3px] px-1.5 text-center"
                      style={{
                        backgroundColor: cs.bgColor === "transparent" ? "#0b0d11" : cs.bgColor,
                        fontFamily: cs.fontFamily
                      }}
                    >
                      <span
                        className="truncate text-[11px] font-bold tracking-tight"
                        style={{
                          color: cs.textColor,
                          textShadow: cs.strokeColor !== "transparent" ? `0 1px 3px ${cs.strokeColor}` : undefined
                        }}
                      >
                        {cs.uppercase ? "DRIX " : "Drix "}
                        <span style={{ color: cs.highlightColor }}>
                          {cs.uppercase ? "STUDIO" : "Studio"}
                        </span>
                      </span>
                    </div>
                    <span className="mt-1.5 truncate text-[10px] font-medium text-[#d4dae5]">{cs.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Collapsible Advanced Options */}
          <div className="rounded-[4px] border border-[#262b35] bg-[#1a1d24]">
            <button
              type="button"
              onClick={() => setShowAdvanced(v => !v)}
              className="flex w-full items-center justify-between px-3 py-2.5 text-[12px] font-medium text-[#d8dfe9] hover:text-white cursor-pointer"
            >
              <span>Advanced options</span>
              {showAdvanced ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            </button>
            {showAdvanced && (
              <div className="space-y-2.5 border-t border-[#262b35] p-3 text-[11px] text-[#c0c8d6]">
                <div className="flex items-center justify-between gap-2">
                  <span>Words per caption line</span>
                  <div className="flex gap-1">
                    {(
                      [
                        [2, "2"],
                        [3, "3"],
                        [5, "5"],
                        [0, "Full"]
                      ] as const
                    ).map(([val, lbl]) => (
                      <button
                        key={val}
                        type="button"
                        onClick={() => setMaxWordsPerCue(val)}
                        className={`rounded-[3px] border px-2 py-0.5 text-[10px] font-medium cursor-pointer ${
                          maxWordsPerCue === val
                            ? "border-[#ed1c2b] bg-[#2a171b] text-white"
                            : "border-[#313744] bg-[#11141a] text-[#9aa2b1]"
                        }`}
                      >
                        {lbl}
                      </button>
                    ))}
                  </div>
                </div>
                <label className="flex items-center justify-between cursor-pointer">
                  <span>Remove filler words (um, uh, erm)</span>
                  <input
                    type="checkbox"
                    checked={removeFillers}
                    onChange={e => setRemoveFillers(e.target.checked)}
                    className="accent-[#ed1c2b]"
                  />
                </label>
                <label className="flex items-center justify-between cursor-pointer">
                  <span>Highlight active spoken word</span>
                  <input
                    type="checkbox"
                    checked={karaokeHighlight}
                    onChange={e => setKaraokeHighlight(e.target.checked)}
                    className="accent-[#ed1c2b]"
                  />
                </label>
                <label className="flex items-center justify-between cursor-pointer">
                  <span>Clear existing captions first</span>
                  <input
                    type="checkbox"
                    checked={clearExisting}
                    onChange={e => setClearExisting(e.target.checked)}
                    className="accent-[#ed1c2b]"
                  />
                </label>
                <label className="flex items-center justify-between cursor-pointer">
                  <span>Uppercase text</span>
                  <input
                    type="checkbox"
                    checked={uppercase}
                    onChange={e => setUppercase(e.target.checked)}
                    className="accent-[#ed1c2b]"
                  />
                </label>
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-[#252932] px-4 py-3">
          <button
            type="button"
            onClick={onClose}
            className="h-9 rounded-[4px] border border-[#313744] bg-[#1b1f27] px-3.5 text-[12px] font-medium text-[#cfd6e3] hover:text-white cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={!hasVideoClip || transcribing}
            onClick={() =>
              onGenerate({
                source,
                language,
                preset,
                maxWordsPerCue,
                clearExisting,
                removeFillers,
                karaokeHighlight,
                uppercase
              })
            }
            className="h-9 flex-1 rounded-[4px] bg-[#c91522] px-4 text-[12px] font-semibold text-white hover:bg-[#ed1c2b] disabled:opacity-40 cursor-pointer"
          >
            {transcribing ? "Generating captions…" : "Generate Captions"}
          </button>
        </div>
      </div>
    </div>
  );
}

// ── 2. COVER / THUMBNAIL PICKER MODAL ──────────────────────────────────────
export function CoverThumbnailModal({
  open,
  onClose,
  videoUrl,
  durationSec,
  initialCover,
  onSaveCover
}: {
  open: boolean;
  onClose: () => void;
  videoUrl?: string;
  durationSec: number;
  initialCover?: ProjectCoverMeta;
  onSaveCover: (cover: ProjectCoverMeta) => void;
}) {
  const previewVideoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const uploadRef = useRef<HTMLInputElement>(null);
  const [scrubSec, setScrubSec] = useState(initialCover?.timeSec ?? 0);
  const [customImgUrl, setCustomImgUrl] = useState<string | null>(null);
  const [coverTitle, setCoverTitle] = useState(initialCover?.title ?? "");
  const [titlePos, setTitlePos] = useState<"top" | "center" | "bottom">("bottom");
  const [dataUrl, setDataUrl] = useState<string>(initialCover?.dataUrl ?? "");

  const renderCoverCanvas = (sourceEl?: HTMLVideoElement | HTMLImageElement | null) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const w = canvas.width;
    const h = canvas.height;
    ctx.fillStyle = "#0b0d11";
    ctx.fillRect(0, 0, w, h);

    if (sourceEl) {
      const sw = sourceEl instanceof HTMLVideoElement ? sourceEl.videoWidth : sourceEl.naturalWidth;
      const sh = sourceEl instanceof HTMLVideoElement ? sourceEl.videoHeight : sourceEl.naturalHeight;
      if (sw > 0 && sh > 0) {
        const scale = Math.max(w / sw, h / sh);
        const dw = sw * scale;
        const dh = sh * scale;
        ctx.drawImage(sourceEl, (w - dw) / 2, (h - dh) / 2, dw, dh);
      }
    }

    if (coverTitle.trim()) {
      const y = titlePos === "top" ? h * 0.16 : titlePos === "center" ? h * 0.52 : h * 0.84;
      ctx.fillStyle = "rgba(9,10,13,0.72)";
      ctx.fillRect(0, y - 34, w, 68);
      ctx.font = "700 32px Inter, sans-serif";
      ctx.fillStyle = "#ffffff";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(coverTitle.trim().slice(0, 48), w / 2, y);
    }

    try {
      setDataUrl(canvas.toDataURL("image/png"));
    } catch {
      // Cross-origin frame fallback
    }
  };

  useEffect(() => {
    if (!open || customImgUrl || !videoUrl) return;
    const v = previewVideoRef.current;
    if (!v) return;
    const onSeeked = () => renderCoverCanvas(v);
    v.addEventListener("seeked", onSeeked);
    v.addEventListener("loadeddata", onSeeked);
    if (v.readyState >= 2) {
      v.currentTime = Math.max(0, Math.min(durationSec || 0, scrubSec));
    }
    return () => {
      v.removeEventListener("seeked", onSeeked);
      v.removeEventListener("loadeddata", onSeeked);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, videoUrl, scrubSec, coverTitle, titlePos, customImgUrl]);

  useEffect(() => {
    if (!open || !customImgUrl) return;
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => renderCoverCanvas(img);
    img.src = customImgUrl;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, customImgUrl, coverTitle, titlePos]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[540px] rounded-[6px] border border-[#2c313c] bg-[#14171d] shadow-2xl"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#252932] px-4 py-3">
          <div className="flex items-center gap-2">
            <ImageIcon className="h-4 w-4 text-[#ed1c2b]" />
            <h3 className="text-[13px] font-semibold text-white">Video Cover &amp; Thumbnail</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Cover Picker"
            className="rounded p-1 text-[#8a92a1] hover:bg-[#22262f] hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-3 p-4">
          {videoUrl && (
            <video
              ref={previewVideoRef}
              src={videoUrl}
              crossOrigin="anonymous"
              muted
              playsInline
              preload="auto"
              className="hidden"
            />
          )}
          <div className="overflow-hidden rounded-[4px] border border-[#2b303a] bg-[#0a0c10]">
            <canvas ref={canvasRef} width={640} height={360} className="aspect-video w-full object-contain" />
          </div>

          <div className="flex items-center gap-2">
            <label className="flex-1 space-y-1">
              <div className="flex justify-between text-[11px]">
                <span className="text-[#9ca4b2]">Select video frame</span>
                <span className="font-mono text-white">{scrubSec.toFixed(2)}s</span>
              </div>
              <input
                type="range"
                min={0}
                max={Math.max(0.1, durationSec)}
                step={0.05}
                value={scrubSec}
                onChange={e => {
                  setCustomImgUrl(null);
                  setScrubSec(Number(e.target.value));
                }}
                className="studio-slider w-full"
              />
            </label>
            <button
              type="button"
              onClick={() => uploadRef.current?.click()}
              className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-[3px] border border-[#343b48] bg-[#1c2028] px-2.5 text-[11px] font-medium text-[#e6eaf0] hover:border-[#555e70] cursor-pointer"
            >
              <UploadCloud className="h-3.5 w-3.5" /> Upload Image
            </button>
            <input
              ref={uploadRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="hidden"
              onChange={e => {
                const file = e.target.files?.[0];
                e.target.value = "";
                if (!file) return;
                const reader = new FileReader();
                reader.onload = () => {
                  if (typeof reader.result === "string") setCustomImgUrl(reader.result);
                };
                reader.readAsDataURL(file);
              }}
            />
          </div>

          <div className="grid grid-cols-[1fr_auto] gap-2">
            <input
              value={coverTitle}
              onChange={e => setCoverTitle(e.target.value)}
              placeholder="Optional cover title overlay…"
              className="h-8 rounded-[3px] border border-[#313744] bg-[#101217] px-2.5 text-[11px] text-white"
            />
            <div className="flex gap-1">
              {(["top", "center", "bottom"] as const).map(pos => (
                <button
                  key={pos}
                  type="button"
                  onClick={() => setTitlePos(pos)}
                  className={`rounded-[3px] border px-2 text-[10px] font-medium capitalize cursor-pointer ${
                    titlePos === pos
                      ? "border-[#ed1c2b] bg-[#2a171b] text-white"
                      : "border-[#2e3440] bg-[#1a1d24] text-[#9aa2b1]"
                  }`}
                >
                  {pos}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 border-t border-[#252932] px-4 py-3">
          {dataUrl ? (
            <a
              href={dataUrl}
              download="drix-studio-cover.png"
              className="inline-flex h-8 items-center gap-1.5 rounded-[3px] border border-[#323845] bg-[#1c2028] px-3 text-[11px] font-medium text-[#dce2ec] hover:text-white"
            >
              <Download className="h-3.5 w-3.5" /> Download PNG
            </a>
          ) : (
            <span />
          )}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="h-8 rounded-[3px] border border-[#313744] bg-[#1b1f27] px-3 text-[11px] font-medium text-[#cfd6e3] hover:text-white cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                onSaveCover({ dataUrl: dataUrl || undefined, timeSec: scrubSec, title: coverTitle.trim() || undefined });
                onClose();
              }}
              className="h-8 rounded-[3px] bg-[#c91522] px-4 text-[11px] font-semibold text-white hover:bg-[#ed1c2b] cursor-pointer"
            >
              Save Cover
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── 3. STABILIZE & CAMERA TRACKING MODAL ───────────────────────────────────
export function StabilizeTrackModal({
  open,
  initialTab,
  onClose,
  hasSelected,
  clipName,
  stabilization,
  cameraTrack,
  textLayers,
  stickers,
  busy,
  progressPct,
  onRunStabilize,
  onClearStabilize,
  onRunCameraTrack,
  onClearCameraTrack
}: {
  open: boolean;
  initialTab: "stabilize" | "track";
  onClose: () => void;
  hasSelected: boolean;
  clipName?: string;
  stabilization?: ClipStabilization;
  cameraTrack?: ClipCameraTrack;
  textLayers: TextLayer[];
  stickers: StickerLayer[];
  busy: boolean;
  progressPct: number;
  onRunStabilize: (strength: StabilizationStrength) => void;
  onClearStabilize: () => void;
  onRunCameraTrack: (opts: {
    targetX: number;
    targetY: number;
    mode: "lock-camera" | "attach-overlay";
    attachedItemKind?: "text" | "sticker";
    attachedItemId?: string;
  }) => void;
  onClearCameraTrack: () => void;
}) {
  const [tab, setTab] = useState<"stabilize" | "track">(initialTab);
  const [strength, setStrength] = useState<StabilizationStrength>(stabilization?.strength ?? "recommended");
  const [targetX, setTargetX] = useState(cameraTrack?.targetX ?? 50);
  const [targetY, setTargetY] = useState(cameraTrack?.targetY ?? 45);
  const [trackMode, setTrackMode] = useState<"lock-camera" | "attach-overlay">(cameraTrack?.mode ?? "lock-camera");
  const [attachedValue, setAttachedValue] = useState<string>("");

  useEffect(() => {
    if (open) {
      setTab(initialTab);
      if (stabilization?.strength) setStrength(stabilization.strength);
      if (cameraTrack) {
        setTargetX(cameraTrack.targetX);
        setTargetY(cameraTrack.targetY);
        setTrackMode(cameraTrack.mode);
      }
    }
  }, [open, initialTab, stabilization, cameraTrack]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[500px] rounded-[6px] border border-[#2c313c] bg-[#14171d] shadow-2xl"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#252932] px-4 py-3">
          <div className="flex items-center gap-2">
            {tab === "stabilize" ? (
              <Activity className="h-4 w-4 text-[#ed1c2b]" />
            ) : (
              <Crosshair className="h-4 w-4 text-[#ed1c2b]" />
            )}
            <h3 className="text-[13px] font-semibold text-white">
              {tab === "stabilize" ? "Optical Video Stabilization" : "Camera & Subject Tracking"}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Stabilize and Tracking"
            className="rounded p-1 text-[#8a92a1] hover:bg-[#22262f] hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-3 p-4">
          <div className="grid grid-cols-2 gap-1 rounded-[4px] border border-[#282d37] bg-[#0f1116] p-0.5 text-[11px]">
            <button
              type="button"
              onClick={() => setTab("stabilize")}
              className={`rounded-[3px] py-1.5 font-medium cursor-pointer ${
                tab === "stabilize" ? "bg-[#c91522] text-white" : "text-[#949cab] hover:text-white"
              }`}
            >
              Stabilize
            </button>
            <button
              type="button"
              onClick={() => setTab("track")}
              className={`rounded-[3px] py-1.5 font-medium cursor-pointer ${
                tab === "track" ? "bg-[#c91522] text-white" : "text-[#949cab] hover:text-white"
              }`}
            >
              Camera Tracking
            </button>
          </div>

          {!hasSelected ? (
            <p className="py-8 text-center text-[12px] text-[#8a92a1]">
              Select a video clip on the timeline to analyze.
            </p>
          ) : tab === "stabilize" ? (
            <div className="space-y-3">
              <p className="text-[11px] leading-relaxed text-[#969fae]">
                Analyzes frame-to-frame camera motion on <strong className="text-white">{clipName}</strong> and applies smoothed counter-shake compensation during playback and MP4 export.
              </p>
              <div className="grid grid-cols-2 gap-1.5">
                {(
                  [
                    { id: "off", label: "Off", note: "Original camera motion" },
                    { id: "minimal", label: "Minimal Crop", note: "1.05× safety zoom · gentle" },
                    { id: "recommended", label: "Recommended", note: "1.10× zoom · balanced" },
                    { id: "most-stable", label: "Most Stable", note: "1.15× zoom · maximum lock" }
                  ] as const
                ).map(opt => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setStrength(opt.id)}
                    className={`rounded-[4px] border p-2.5 text-left cursor-pointer ${
                      strength === opt.id
                        ? "border-[#ed1c2b] bg-[#29171b] text-white"
                        : "border-[#2a2f39] bg-[#1a1d24] text-[#cfd6e3] hover:border-[#464e5e]"
                    }`}
                  >
                    <div className="text-[11px] font-semibold">{opt.label}</div>
                    <div className="mt-0.5 text-[10px] text-[#8a92a1]">{opt.note}</div>
                  </button>
                ))}
              </div>

              {stabilization?.enabled && (
                <div className="flex items-center justify-between rounded-[4px] border border-[#2a2f39] bg-[#181b22] px-3 py-2 text-[11px]">
                  <span className="text-[#c5cdd9]">
                    Active: <strong>{stabilization.strength}</strong> ·{" "}
                    <span className="font-mono">{stabilization.samples.length}</span> frames ·{" "}
                    <span className="font-mono">{stabilization.zoomScale.toFixed(2)}×</span> zoom
                  </span>
                  <button
                    type="button"
                    onClick={onClearStabilize}
                    className="text-[10px] text-[#ed1c2b] hover:underline cursor-pointer"
                  >
                    Reset
                  </button>
                </div>
              )}

              {busy && (
                <div className="space-y-1">
                  <div className="flex justify-between text-[10px] text-[#9ca4b2]">
                    <span>Scanning frames…</span>
                    <span className="font-mono">{progressPct}%</span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded bg-[#1f232c]">
                    <div className="h-full bg-[#ed1c2b] transition-all" style={{ width: `${progressPct}%` }} />
                  </div>
                </div>
              )}

              <button
                type="button"
                disabled={busy}
                onClick={() => onRunStabilize(strength)}
                className="h-9 w-full rounded-[4px] bg-[#c91522] text-[12px] font-semibold text-white hover:bg-[#ed1c2b] disabled:opacity-40 cursor-pointer"
              >
                {busy ? `Stabilizing (${progressPct}%)…` : strength === "off" ? "Disable Stabilization" : "Analyze & Stabilize Clip"}
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              <p className="text-[11px] leading-relaxed text-[#969fae]">
                Click anywhere on the frame grid to set the subject target, then lock the camera on that target or pin a text/overlay graphic to follow its movement.
              </p>

              {/* Interactive Target Reticle Placement Pad */}
              <div
                role="button"
                tabIndex={0}
                onClick={e => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  const x = Math.max(10, Math.min(90, Math.round(((e.clientX - rect.left) / rect.width) * 100)));
                  const y = Math.max(10, Math.min(90, Math.round(((e.clientY - rect.top) / rect.height) * 100)));
                  setTargetX(x);
                  setTargetY(y);
                }}
                onKeyDown={e => {
                  if (e.key === "Enter" || e.key === " ") {
                    setTargetX(50);
                    setTargetY(45);
                  }
                }}
                className="relative h-32 w-full cursor-crosshair overflow-hidden rounded-[4px] border border-[#313744] bg-[#0c0e13]"
                style={{
                  backgroundImage:
                    "linear-gradient(to right, rgba(255,255,255,0.05) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.05) 1px, transparent 1px)",
                  backgroundSize: "20% 25%"
                }}
              >
                <div
                  className="pointer-events-none absolute -ml-4 -mt-4 flex h-8 w-8 items-center justify-center rounded-full border border-[#ed1c2b] bg-[#ed1c2b]/15"
                  style={{ left: `${targetX}%`, top: `${targetY}%` }}
                >
                  <Crosshair className="h-4 w-4 text-[#ed1c2b]" />
                </div>
                <span className="pointer-events-none absolute bottom-1.5 right-2 font-mono text-[10px] text-[#98a0ae]">
                  Target X {targetX}% · Y {targetY}%
                </span>
              </div>

              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => setTrackMode("lock-camera")}
                  className={`rounded-[4px] border p-2 text-left cursor-pointer ${
                    trackMode === "lock-camera"
                      ? "border-[#ed1c2b] bg-[#29171b] text-white"
                      : "border-[#2a2f39] bg-[#1a1d24] text-[#cfd6e3]"
                  }`}
                >
                  <div className="text-[11px] font-semibold">Lock Camera</div>
                  <div className="text-[10px] text-[#8a92a1]">Keep subject centered</div>
                </button>
                <button
                  type="button"
                  onClick={() => setTrackMode("attach-overlay")}
                  className={`rounded-[4px] border p-2 text-left cursor-pointer ${
                    trackMode === "attach-overlay"
                      ? "border-[#ed1c2b] bg-[#29171b] text-white"
                      : "border-[#2a2f39] bg-[#1a1d24] text-[#cfd6e3]"
                  }`}
                >
                  <div className="text-[11px] font-semibold">Pin Graphic</div>
                  <div className="text-[10px] text-[#8a92a1]">Text / overlay follows subject</div>
                </button>
              </div>

              {trackMode === "attach-overlay" && (
                <select
                  value={attachedValue}
                  onChange={e => setAttachedValue(e.target.value)}
                  className="h-8 w-full rounded-[3px] border border-[#313744] bg-[#101217] px-2 text-[11px] text-white"
                >
                  <option value="">Select text layer or overlay to attach…</option>
                  {textLayers.map(t => (
                    <option key={t.id} value={`text:${t.id}`}>
                      Text: {t.text.slice(0, 28)}
                    </option>
                  ))}
                  {stickers.map(s => (
                    <option key={s.id} value={`sticker:${s.id}`}>
                      Overlay: {s.label}
                    </option>
                  ))}
                </select>
              )}

              {cameraTrack?.enabled && (
                <div className="flex items-center justify-between rounded-[4px] border border-[#2a2f39] bg-[#181b22] px-3 py-2 text-[11px]">
                  <span className="text-[#c5cdd9]">
                    Tracked <span className="font-mono">{cameraTrack.points.length}</span> keyframes ({cameraTrack.mode})
                  </span>
                  <button
                    type="button"
                    onClick={onClearCameraTrack}
                    className="text-[10px] text-[#ed1c2b] hover:underline cursor-pointer"
                  >
                    Clear
                  </button>
                </div>
              )}

              {busy && (
                <div className="space-y-1">
                  <div className="flex justify-between text-[10px] text-[#9ca4b2]">
                    <span>Tracking target across frames…</span>
                    <span className="font-mono">{progressPct}%</span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded bg-[#1f232c]">
                    <div className="h-full bg-[#ed1c2b] transition-all" style={{ width: `${progressPct}%` }} />
                  </div>
                </div>
              )}

              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  const [kind, id] = attachedValue ? attachedValue.split(":") : [undefined, undefined];
                  onRunCameraTrack({
                    targetX,
                    targetY,
                    mode: trackMode,
                    attachedItemKind: kind === "text" || kind === "sticker" ? kind : undefined,
                    attachedItemId: id || undefined
                  });
                }}
                className="h-9 w-full rounded-[4px] bg-[#c91522] text-[12px] font-semibold text-white hover:bg-[#ed1c2b] disabled:opacity-40 cursor-pointer"
              >
                {busy ? `Tracking (${progressPct}%)…` : "Start Camera Tracking"}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ── 4. STUDIO AUDIO GENERATOR MODAL ────────────────────────────────────────
export function StudioAudioGeneratorModal({
  open,
  onClose,
  onInsertTrack
}: {
  open: boolean;
  onClose: () => void;
  onInsertTrack: (wavBytes: Uint8Array, label: string, durationSec: number, lane: "A2" | "A3") => void;
}) {
  const [prompt, setPrompt] = useState("");
  const [presetId, setPresetId] = useState<StudioAudioGenPresetId>("lofi-beat");
  const [durationSec, setDurationSec] = useState(8);
  const [bpm, setBpm] = useState(96);
  const [tone, setTone] = useState<"dark" | "neutral" | "bright">("neutral");
  const [lane, setLane] = useState<"A2" | "A3">("A2");
  const [playingPreview, setPlayingPreview] = useState(false);
  const previewAudioRef = useRef<HTMLAudioElement | null>(null);

  const stopPreview = () => {
    if (previewAudioRef.current) {
      previewAudioRef.current.pause();
      previewAudioRef.current.src = "";
      previewAudioRef.current = null;
    }
    setPlayingPreview(false);
  };

  useEffect(() => {
    if (!open) stopPreview();
    return () => stopPreview();
  }, [open]);

  if (!open) return null;

  const activePreset = DRIX_AUDIO_GENERATOR_PRESETS.find(p => p.id === presetId) ?? DRIX_AUDIO_GENERATOR_PRESETS[0];

  const handlePreview = () => {
    if (playingPreview) {
      stopPreview();
      return;
    }
    const wav = generateStudioAudioTrackWav(presetId, { durationSec, bpm, tone });
    const blob = new Blob([wav.buffer as ArrayBuffer], { type: "audio/wav" });
    const url = URL.createObjectURL(blob);
    const audio = new Audio(url);
    previewAudioRef.current = audio;
    setPlayingPreview(true);
    audio.onended = () => {
      URL.revokeObjectURL(url);
      setPlayingPreview(false);
    };
    void audio.play().catch(() => {
      URL.revokeObjectURL(url);
      setPlayingPreview(false);
    });
  };

  const handleInsert = () => {
    stopPreview();
    const wav = generateStudioAudioTrackWav(presetId, { durationSec, bpm, tone });
    const title = prompt.trim() ? prompt.trim().slice(0, 32) : activePreset.label;
    onInsertTrack(wav, title, durationSec, lane);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[540px] rounded-[6px] border border-[#2c313c] bg-[#14171d] shadow-2xl"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#252932] px-4 py-3">
          <div className="flex items-center gap-2">
            <AudioWaveform className="h-4 w-4 text-[#ed1c2b]" />
            <h3 className="text-[13px] font-semibold text-white">DRIX Studio Audio Generator</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Studio Audio Generator"
            className="rounded p-1 text-[#8a92a1] hover:bg-[#22262f] hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[72vh] space-y-3 overflow-y-auto p-4">
          <div className="space-y-1">
            <label className="text-[11px] font-medium text-[#b5bcc9]">Describe sound or pick a studio preset</label>
            <input
              value={prompt}
              onChange={e => {
                const next = e.target.value;
                setPrompt(next);
                if (next.trim().length >= 3) {
                  setPresetId(matchAudioPresetFromPrompt(next));
                }
              }}
              placeholder="e.g. broadcast news bed, warm lo-fi groove, cinema drone, soft rain…"
              className="h-8 w-full rounded-[3px] border border-[#313744] bg-[#0f1116] px-2.5 text-[11px] text-white"
            />
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            {DRIX_AUDIO_GENERATOR_PRESETS.map(p => (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  setPresetId(p.id);
                  setBpm(p.defaultBpm);
                  setDurationSec(p.defaultDuration);
                }}
                className={`rounded-[4px] border p-2 text-left cursor-pointer ${
                  presetId === p.id
                    ? "border-[#ed1c2b] bg-[#29171b] text-white"
                    : "border-[#2a2f39] bg-[#1a1d24] text-[#d4dae5] hover:border-[#464e5e]"
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="truncate text-[11px] font-medium">{p.label}</span>
                  <span className="text-[9px] text-[#8a92a1]">{p.category}</span>
                </div>
                <div className="mt-0.5 truncate text-[10px] text-[#7f8896]">{p.desc}</div>
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-3 rounded-[4px] border border-[#262b35] bg-[#1a1d24] p-3">
            <label className="space-y-1">
              <div className="flex justify-between text-[11px]">
                <span className="text-[#9ca4b2]">Duration</span>
                <span className="font-mono text-white">{durationSec}s</span>
              </div>
              <input
                type="range"
                min={2}
                max={16}
                step={1}
                value={durationSec}
                onChange={e => setDurationSec(Number(e.target.value))}
                className="studio-slider w-full"
              />
            </label>
            <label className="space-y-1">
              <div className="flex justify-between text-[11px]">
                <span className="text-[#9ca4b2]">Tempo</span>
                <span className="font-mono text-white">{bpm} BPM</span>
              </div>
              <input
                type="range"
                min={70}
                max={150}
                step={2}
                value={bpm}
                onChange={e => setBpm(Number(e.target.value))}
                className="studio-slider w-full"
              />
            </label>
            <div className="space-y-1">
              <span className="text-[11px] text-[#9ca4b2]">Tone character</span>
              <div className="grid grid-cols-3 gap-1">
                {(["dark", "neutral", "bright"] as const).map(t => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setTone(t)}
                    className={`rounded-[3px] border py-1 text-[10px] font-medium capitalize cursor-pointer ${
                      tone === t
                        ? "border-[#ed1c2b] bg-[#2a171b] text-white"
                        : "border-[#313744] bg-[#11141a] text-[#9aa2b1]"
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>
            <div className="space-y-1">
              <span className="text-[11px] text-[#9ca4b2]">Target track</span>
              <div className="grid grid-cols-2 gap-1">
                {(["A2", "A3"] as const).map(l => (
                  <button
                    key={l}
                    type="button"
                    onClick={() => setLane(l)}
                    className={`rounded-[3px] border py-1 text-[10px] font-medium cursor-pointer ${
                      lane === l
                        ? "border-[#ed1c2b] bg-[#2a171b] text-white"
                        : "border-[#313744] bg-[#11141a] text-[#9aa2b1]"
                    }`}
                  >
                    {l === "A2" ? "A2 Music" : "A3 SFX"}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 border-t border-[#252932] px-4 py-3">
          <button
            type="button"
            onClick={handlePreview}
            className="inline-flex h-9 items-center gap-1.5 rounded-[4px] border border-[#343b48] bg-[#1c2028] px-3.5 text-[11px] font-medium text-white hover:border-[#555e70] cursor-pointer"
          >
            {playingPreview ? <Square className="h-3.5 w-3.5 text-[#ed1c2b]" /> : <Play className="h-3.5 w-3.5" />}
            {playingPreview ? "Stop Preview" : "Preview WAV"}
          </button>
          <button
            type="button"
            onClick={handleInsert}
            className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-[4px] bg-[#c91522] px-4 text-[12px] font-semibold text-white hover:bg-[#ed1c2b] cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" /> Generate &amp; Insert on {lane}
          </button>
        </div>
      </div>
    </div>
  );
}
