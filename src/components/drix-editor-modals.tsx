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
  Mic,
  Play,
  Plus,
  Square,
  UploadCloud,
  X
} from "lucide-react";
import type {
  CaptionCue,
  CaptionStylePreset,
  ClipCameraTrack,
  ClipStabilization,
  ProjectCoverMeta,
  StabilizationStrength,
  StickerLayer,
  TextLayer
} from "@/lib/types";
import {
  DRIX_CAPTION_STYLES,
  CAPTION_LANGUAGES,
  DRIX_AUDIO_GENERATOR_PRESETS,
  estimateCaptionWordTimings,
  generateStudioAudioTrackWav,
  matchAudioPresetFromPrompt,
  type StudioAudioGenPresetId
} from "@/lib/drix-engine";
import { DrixCaptionTemplateGallery } from "@/components/drix-caption-renderer";

// ── 1. AUTO CAPTIONS STUDIO MODAL (CLOUD + OFFLINE AUDIO SYNC + LIVE VOICE) ─
export type AutoCaptionOptions = {
  mode: "auto" | "local-script" | "dictate";
  source: "video" | "audio" | "both";
  language: string;
  preset: CaptionStylePreset;
  maxWordsPerCue: number; // 0 = full sentence
  clearExisting: boolean;
  removeFillers: boolean;
  karaokeHighlight: boolean;
  uppercase: boolean;
  scriptText?: string;
};

type BrowserSpeechRecognition = {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((ev: { resultIndex: number; results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal?: boolean }> }) => void) | null;
  onerror: ((ev: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};

export function AutoCaptionsStudioModal({
  open,
  onClose,
  transcribing,
  feedbackMessage,
  hasVideoClip,
  hasVoiceoverTrack,
  currentPreset,
  currentSeqSec,
  sampleText,
  onGenerate,
  onAppendDictatedCues
}: {
  open: boolean;
  onClose: () => void;
  transcribing: boolean;
  feedbackMessage?: string;
  hasVideoClip: boolean;
  hasVoiceoverTrack: boolean;
  currentPreset: CaptionStylePreset;
  currentSeqSec: number;
  sampleText?: string;
  onGenerate: (opts: AutoCaptionOptions) => void;
  onAppendDictatedCues: (cues: CaptionCue[], opts: AutoCaptionOptions) => void;
}) {
  const [mode, setMode] = useState<"auto" | "local-script" | "dictate">("auto");
  const [source, setSource] = useState<"video" | "audio" | "both">("video");
  const [language, setLanguage] = useState("auto");
  const [preset, setPreset] = useState<CaptionStylePreset>(currentPreset);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [maxWordsPerCue, setMaxWordsPerCue] = useState(3);
  const [clearExisting, setClearExisting] = useState(true);
  const [removeFillers, setRemoveFillers] = useState(true);
  const [karaokeHighlight, setKaraokeHighlight] = useState(true);
  const [uppercase, setUppercase] = useState(false);
  const [scriptText, setScriptText] = useState("");
  const [dictating, setDictating] = useState(false);
  const [dictateStatus, setDictateStatus] = useState("");
  const [dictatedCues, setDictatedCues] = useState<CaptionCue[]>([]);
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const dictateStartRef = useRef<number>(0);

  useEffect(() => {
    if (open) {
      setPreset(currentPreset);
      setDictateStatus("");
    } else if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
      recognitionRef.current = null;
      setDictating(false);
    }
  }, [open, currentPreset]);

  const stopDictation = () => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
      recognitionRef.current = null;
    }
    setDictating(false);
  };

  const toggleDictation = () => {
    if (dictating) {
      stopDictation();
      return;
    }
    const win = window as unknown as {
      SpeechRecognition?: new () => BrowserSpeechRecognition;
      webkitSpeechRecognition?: new () => BrowserSpeechRecognition;
    };
    const SR = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SR) {
      setDictateStatus("Live browser dictation is unavailable in this browser. Use Auto Speech-to-Text or Script Sync.");
      return;
    }
    const rec = new SR();
    rec.continuous = true;
    rec.interimResults = true;
    rec.lang = language === "auto" ? "en-US" : language;
    dictateStartRef.current = performance.now();
    setDictatedCues([]);
    setDictateStatus("Listening… speak clearly into your microphone to capture live timestamped captions.");
    rec.onresult = ev => {
      const elapsed = (performance.now() - dictateStartRef.current) / 1000;
      for (let i = ev.resultIndex; i < ev.results.length; i++) {
        const res = ev.results[i];
        const transcript = res[0]?.transcript?.trim();
        if (res.isFinal && transcript) {
          const endSec = Number((currentSeqSec + elapsed).toFixed(2));
          const startSec = Number(Math.max(0, endSec - Math.max(1.2, transcript.split(/\s+/).length * 0.42)).toFixed(2));
          setDictatedCues(prev => [
            ...prev,
            {
              id: `drix-dict-${Date.now()}-${i}`,
              start: startSec,
              end: endSec,
              speaker: "",
              text: transcript,
              words: estimateCaptionWordTimings(transcript, startSec, endSec)
            }
          ]);
        }
      }
    };
    rec.onerror = ev => {
      setDictateStatus(`Microphone dictation stopped (${ev.error || "permission denied"}).`);
      setDictating(false);
    };
    rec.onend = () => setDictating(false);
    recognitionRef.current = rec;
    setDictating(true);
    try {
      rec.start();
    } catch {
      setDictateStatus("Could not start microphone dictation. Check browser mic permissions.");
      setDictating(false);
    }
  };

  if (!open) return null;

  const currentOpts: AutoCaptionOptions = {
    mode,
    source,
    language,
    preset,
    maxWordsPerCue,
    clearExisting,
    removeFillers,
    karaokeHighlight,
    uppercase,
    scriptText
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[780px] rounded-[6px] border border-white/[0.08] bg-[rgba(8,8,12,0.68)] shadow-2xl"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-white/[0.08] px-4 py-3">
          <div className="flex items-center gap-2">
            <Captions className="h-4 w-4 text-[#ff453a]" />
            <h3 className="text-[13px] font-semibold text-white">Auto Captions Studio</h3>
            <span className="rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-1.5 py-0.5 text-[9.5px] font-medium text-[#a1a1aa]">
              {DRIX_CAPTION_STYLES.length} Pro Templates · Word-Level Sync
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Auto Captions"
            className="rounded p-1 text-[#a1a1aa] hover:bg-[rgba(18,18,24,0.58)] hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[75vh] space-y-3 overflow-y-auto p-4">
          {/* 3 Real Working Caption Modes */}
          <div className="grid grid-cols-3 gap-1 rounded-[4px] border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-0.5 text-[11px]">
            {(
              [
                ["auto", "Auto Transcribe"],
                ["local-script", "Audio / Script Sync"],
                ["dictate", "Live Dictation"]
              ] as const
            ).map(([id, lbl]) => (
              <button
                key={id}
                type="button"
                onClick={() => setMode(id)}
                className={`rounded-[3px] py-1.5 font-medium cursor-pointer ${
                  mode === id ? "bg-[#d11a2a] text-white" : "text-[#a1a1aa] hover:text-white"
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>

          {feedbackMessage && (
            <div className="rounded-[4px] border border-[#ff3746]/45 bg-[rgba(18,18,24,0.58)] px-3 py-2 text-[11px] leading-relaxed text-[#ff453a]">
              {feedbackMessage}
            </div>
          )}

          {mode === "auto" && (
            <>
              <div className="flex items-center justify-between gap-3 rounded-[4px] border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-3 py-2.5">
                <span className="text-[12px] font-medium text-[#f5f5f7]">Generate from</span>
                <select
                  value={source}
                  onChange={e => setSource(e.target.value as "video" | "audio" | "both")}
                  className="h-7 rounded-[3px] border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2 text-[11px] text-white cursor-pointer"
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

              <div className="flex items-center justify-between gap-3 rounded-[4px] border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-3 py-2.5">
                <span className="inline-flex items-center gap-2 text-[12px] font-medium text-[#f5f5f7]">
                  <Languages className="h-3.5 w-3.5 text-[#a1a1aa]" /> Spoken language
                </span>
                <select
                  value={language}
                  onChange={e => setLanguage(e.target.value)}
                  className="h-7 rounded-[3px] border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2 text-[11px] text-white cursor-pointer"
                >
                  {CAPTION_LANGUAGES.map(lang => (
                    <option key={lang.code} value={lang.code}>
                      {lang.label}
                    </option>
                  ))}
                </select>
              </div>
            </>
          )}

          {mode === "local-script" && (
            <div className="space-y-2 rounded-[4px] border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-3">
              <div className="text-[11px] font-medium text-[#f5f5f7]">
                Offline Audio Speech-Timing &amp; Script Sync
              </div>
              <p className="text-[10.5px] leading-relaxed text-[#a1a1aa]">
                Scans your clip&apos;s actual Web Audio waveform to detect every spoken phrase. Paste your script below to sync every word automatically, or leave blank to stamp timed cues across each spoken burst.
              </p>
              <textarea
                rows={4}
                value={scriptText}
                onChange={e => setScriptText(e.target.value)}
                placeholder="Optional: paste your spoken script here to align words onto detected audio speech segments…"
                className="w-full rounded-[3px] border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-2 text-[11px] text-white"
              />
            </div>
          )}

          {mode === "dictate" && (
            <div className="space-y-2.5 rounded-[4px] border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-3">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-medium text-[#f5f5f7]">Live Microphone Speech-to-Captions</span>
                <button
                  type="button"
                  onClick={toggleDictation}
                  className={`inline-flex h-7 items-center gap-1.5 rounded-[3px] px-2.5 text-[11px] font-semibold text-white cursor-pointer ${
                    dictating ? "bg-[#d11a2a]" : "border border-white/[0.08] bg-[rgba(18,18,24,0.58)] hover:bg-[rgba(18,18,24,0.58)]"
                  }`}
                >
                  {dictating ? <Square className="h-3 w-3" /> : <Mic className="h-3 w-3" />}
                  {dictating ? "Stop Listening" : "Start Listening"}
                </button>
              </div>
              {dictateStatus && <p className="text-[10.5px] text-[#a1a1aa]">{dictateStatus}</p>}
              {dictatedCues.length > 0 && (
                <div className="max-h-28 space-y-1 overflow-y-auto rounded-[3px] border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-2">
                  {dictatedCues.map(c => (
                    <div key={c.id} className="flex justify-between gap-2 text-[10.5px]">
                      <span className="truncate text-white">{c.text}</span>
                      <span className="shrink-0 tabular-nums text-[#a1a1aa]">
                        {c.start.toFixed(1)}s–{c.end.toFixed(1)}s
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* 54 Live Animated Studio Caption Templates */}
          <div className="space-y-2 rounded-[5px] border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-3">
            <div className="flex items-center justify-between">
              <span className="text-[12px] font-semibold text-[#f5f5f7]">Caption Templates</span>
              <span className="text-[10px] text-[#a1a1aa]">
                {DRIX_CAPTION_STYLES.length} styles · Live animated word sync preview
              </span>
            </div>
            <DrixCaptionTemplateGallery
              variant="modal"
              selectedPreset={preset}
              sampleText={sampleText}
              onSelectPreset={cs => {
                setPreset(cs.id);
                setUppercase(cs.uppercase);
                setKaraokeHighlight(cs.karaoke);
              }}
            />
          </div>

          {/* Collapsible Advanced Options */}
          <div className="rounded-[4px] border border-white/[0.08] bg-[rgba(8,8,12,0.68)]">
            <button
              type="button"
              onClick={() => setShowAdvanced(v => !v)}
              className="flex w-full items-center justify-between px-3 py-2.5 text-[12px] font-medium text-[#f5f5f7] hover:text-white cursor-pointer"
            >
              <span>Advanced options</span>
              {showAdvanced ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            </button>
            {showAdvanced && (
              <div className="space-y-2.5 border-t border-white/[0.08] p-3 text-[11px] text-[#f5f5f7]">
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
                            ? "border-[#ff3746]/45 bg-[rgba(209,26,42,0.16)] text-white"
                            : "border-white/[0.08] bg-[rgba(8,8,12,0.68)] text-[#a1a1aa]"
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
                    className="accent-[#d11a2a]"
                  />
                </label>
                <label className="flex items-center justify-between cursor-pointer">
                  <span>Highlight active spoken word</span>
                  <input
                    type="checkbox"
                    checked={karaokeHighlight}
                    onChange={e => setKaraokeHighlight(e.target.checked)}
                    className="accent-[#d11a2a]"
                  />
                </label>
                <label className="flex items-center justify-between cursor-pointer">
                  <span>Clear existing captions first</span>
                  <input
                    type="checkbox"
                    checked={clearExisting}
                    onChange={e => setClearExisting(e.target.checked)}
                    className="accent-[#d11a2a]"
                  />
                </label>
                <label className="flex items-center justify-between cursor-pointer">
                  <span>Uppercase text</span>
                  <input
                    type="checkbox"
                    checked={uppercase}
                    onChange={e => setUppercase(e.target.checked)}
                    className="accent-[#d11a2a]"
                  />
                </label>
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-white/[0.08] px-4 py-3">
          <button
            type="button"
            onClick={onClose}
            className="h-9 rounded-[4px] border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-3.5 text-[12px] font-medium text-[#f5f5f7] hover:text-white cursor-pointer"
          >
            Cancel
          </button>
          {mode === "dictate" ? (
            <button
              type="button"
              disabled={dictatedCues.length === 0}
              onClick={() => {
                stopDictation();
                onAppendDictatedCues(dictatedCues, currentOpts);
                onClose();
              }}
              className="h-9 flex-1 rounded-[4px] bg-[#d11a2a] px-4 text-[12px] font-semibold text-white hover:bg-[#d11a2a] disabled:opacity-40 cursor-pointer"
            >
              Apply {dictatedCues.length} Dictated Cue(s)
            </button>
          ) : (
            <button
              type="button"
              disabled={!hasVideoClip || transcribing}
              onClick={() => onGenerate(currentOpts)}
              className="h-9 flex-1 rounded-[4px] bg-[#d11a2a] px-4 text-[12px] font-semibold text-white hover:bg-[#d11a2a] disabled:opacity-40 cursor-pointer"
            >
              {transcribing
                ? "Generating captions…"
                : mode === "local-script"
                  ? "Sync Captions From Audio"
                  : "Generate Captions"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

// ── 2. COVER / THUMBNAIL PICKER MODAL (INSTANT FRAME 0 + QUICK STRIP) ──────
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
      ctx.fillStyle = "rgba(9,10,13,0.74)";
      ctx.fillRect(0, y - 34, w, 68);
      ctx.fillStyle = "#ed1c2b";
      ctx.fillRect(0, y - 34, 6, 68);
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
    const drawNow = () => renderCoverCanvas(v);
    v.addEventListener("seeked", drawNow);
    v.addEventListener("loadeddata", drawNow);
    v.addEventListener("canplay", drawNow);
    const target = Math.max(0, Math.min(durationSec || 0, scrubSec));
    if (v.readyState >= 2) {
      if (Math.abs(v.currentTime - target) < 0.03) {
        drawNow();
      } else {
        v.currentTime = target;
      }
    }
    return () => {
      v.removeEventListener("seeked", drawNow);
      v.removeEventListener("loadeddata", drawNow);
      v.removeEventListener("canplay", drawNow);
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
        className="w-full max-w-[540px] rounded-[6px] border border-white/[0.08] bg-[rgba(8,8,12,0.68)] shadow-2xl"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-white/[0.08] px-4 py-3">
          <div className="flex items-center gap-2">
            <ImageIcon className="h-4 w-4 text-[#ff453a]" />
            <h3 className="text-[13px] font-semibold text-white">Video Cover &amp; Thumbnail</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Cover Picker"
            className="rounded p-1 text-[#a1a1aa] hover:bg-[rgba(18,18,24,0.58)] hover:text-white cursor-pointer"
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
          <div className="overflow-hidden rounded-[4px] border border-white/[0.08] bg-[rgba(8,8,12,0.68)]">
            <canvas ref={canvasRef} width={640} height={360} className="aspect-video w-full object-contain" />
          </div>

          <div className="grid grid-cols-6 gap-1">
            {[0, 0.2, 0.4, 0.6, 0.8, 0.95].map(pct => {
              const t = Number((Math.max(0.1, durationSec) * pct).toFixed(2));
              return (
                <button
                  key={pct}
                  type="button"
                  onClick={() => {
                    setCustomImgUrl(null);
                    setScrubSec(t);
                  }}
                  className={`rounded-[3px] border py-1 tabular-nums text-[10px] cursor-pointer ${
                    Math.abs(scrubSec - t) < 0.15
                      ? "border-[#ff3746]/45 bg-[rgba(209,26,42,0.16)] text-white"
                      : "border-white/[0.08] bg-[rgba(8,8,12,0.68)] text-[#a1a1aa] hover:text-white"
                  }`}
                >
                  {t.toFixed(1)}s
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            <label className="flex-1 space-y-1">
              <div className="flex justify-between text-[11px]">
                <span className="text-[#a1a1aa]">Fine frame scrub</span>
                <span className="tabular-nums text-white">{scrubSec.toFixed(2)}s</span>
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
              className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-[3px] border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2.5 text-[11px] font-medium text-[#f5f5f7] hover:border-white/[0.16] cursor-pointer"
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
              className="h-8 rounded-[3px] border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2.5 text-[11px] text-white"
            />
            <div className="flex gap-1">
              {(["top", "center", "bottom"] as const).map(pos => (
                <button
                  key={pos}
                  type="button"
                  onClick={() => setTitlePos(pos)}
                  className={`rounded-[3px] border px-2 text-[10px] font-medium capitalize cursor-pointer ${
                    titlePos === pos
                      ? "border-[#ff3746]/45 bg-[rgba(209,26,42,0.16)] text-white"
                      : "border-white/[0.08] bg-[rgba(8,8,12,0.68)] text-[#a1a1aa]"
                  }`}
                >
                  {pos}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 border-t border-white/[0.08] px-4 py-3">
          {dataUrl ? (
            <a
              href={dataUrl}
              download="drix-studio-cover.png"
              className="inline-flex h-8 items-center gap-1.5 rounded-[3px] border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-3 text-[11px] font-medium text-[#f5f5f7] hover:text-white"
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
              className="h-8 rounded-[3px] border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-3 text-[11px] font-medium text-[#f5f5f7] hover:text-white cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                onSaveCover({ dataUrl: dataUrl || undefined, timeSec: scrubSec, title: coverTitle.trim() || undefined });
                onClose();
              }}
              className="h-8 rounded-[3px] bg-[#d11a2a] px-4 text-[11px] font-semibold text-white hover:bg-[#d11a2a] cursor-pointer"
            >
              Save Cover
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── 3. STABILIZE & CAMERA TRACKING MODAL (REAL FRAME RETICLE PREVIEW) ──────
export function StabilizeTrackModal({
  open,
  initialTab,
  onClose,
  hasSelected,
  clipName,
  previewFrameUrl,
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
  previewFrameUrl?: string;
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
        className="w-full max-w-[520px] rounded-[6px] border border-white/[0.08] bg-[rgba(8,8,12,0.68)] shadow-2xl"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-white/[0.08] px-4 py-3">
          <div className="flex items-center gap-2">
            {tab === "stabilize" ? (
              <Activity className="h-4 w-4 text-[#ff453a]" />
            ) : (
              <Crosshair className="h-4 w-4 text-[#ff453a]" />
            )}
            <h3 className="text-[13px] font-semibold text-white">
              {tab === "stabilize" ? "Optical Video Stabilization" : "Camera & Subject Tracking"}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Stabilize and Tracking"
            className="rounded p-1 text-[#a1a1aa] hover:bg-[rgba(18,18,24,0.58)] hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-3 p-4">
          <div className="grid grid-cols-2 gap-1 rounded-[4px] border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-0.5 text-[11px]">
            <button
              type="button"
              onClick={() => setTab("stabilize")}
              className={`rounded-[3px] py-1.5 font-medium cursor-pointer ${
                tab === "stabilize" ? "bg-[#d11a2a] text-white" : "text-[#a1a1aa] hover:text-white"
              }`}
            >
              Stabilize
            </button>
            <button
              type="button"
              onClick={() => setTab("track")}
              className={`rounded-[3px] py-1.5 font-medium cursor-pointer ${
                tab === "track" ? "bg-[#d11a2a] text-white" : "text-[#a1a1aa] hover:text-white"
              }`}
            >
              Camera Tracking
            </button>
          </div>

          {!hasSelected ? (
            <p className="py-8 text-center text-[12px] text-[#a1a1aa]">
              Select a video clip on the timeline to analyze.
            </p>
          ) : tab === "stabilize" ? (
            <div className="space-y-3">
              <p className="text-[11px] leading-relaxed text-[#a1a1aa]">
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
                        ? "border-[#ff3746]/45 bg-[rgba(209,26,42,0.16)] text-white"
                        : "border-white/[0.08] bg-[rgba(8,8,12,0.68)] text-[#f5f5f7] hover:border-white/[0.11]"
                    }`}
                  >
                    <div className="text-[11px] font-semibold">{opt.label}</div>
                    <div className="mt-0.5 text-[10px] text-[#a1a1aa]">{opt.note}</div>
                  </button>
                ))}
              </div>

              {stabilization?.enabled && (
                <div className="flex items-center justify-between rounded-[4px] border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-3 py-2 text-[11px]">
                  <span className="text-[#f5f5f7]">
                    Active: <strong>{stabilization.strength}</strong> ·{" "}
                    <span className="tabular-nums">{stabilization.samples.length}</span> frames ·{" "}
                    <span className="tabular-nums">{stabilization.zoomScale.toFixed(2)}×</span> zoom
                  </span>
                  <button
                    type="button"
                    onClick={onClearStabilize}
                    className="text-[10px] text-[#ff453a] hover:underline cursor-pointer"
                  >
                    Reset
                  </button>
                </div>
              )}

              {busy && (
                <div className="space-y-1">
                  <div className="flex justify-between text-[10px] text-[#a1a1aa]">
                    <span>Scanning frames…</span>
                    <span className="tabular-nums">{progressPct}%</span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded bg-[rgba(18,18,24,0.58)]">
                    <div className="h-full bg-[#d11a2a] transition-all" style={{ width: `${progressPct}%` }} />
                  </div>
                </div>
              )}

              <button
                type="button"
                disabled={busy}
                onClick={() => onRunStabilize(strength)}
                className="h-9 w-full rounded-[4px] bg-[#d11a2a] text-[12px] font-semibold text-white hover:bg-[#d11a2a] disabled:opacity-40 cursor-pointer"
              >
                {busy ? `Stabilizing (${progressPct}%)…` : strength === "off" ? "Disable Stabilization" : "Analyze & Stabilize Clip"}
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              <p className="text-[11px] leading-relaxed text-[#a1a1aa]">
                Click directly on the subject in the frame below to place the tracking reticle, then lock the camera or pin a text/overlay graphic to follow its motion.
              </p>

              {/* Interactive Target Reticle over actual video frame */}
              <div
                role="button"
                tabIndex={0}
                onClick={e => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  const x = Math.max(8, Math.min(92, Math.round(((e.clientX - rect.left) / rect.width) * 100)));
                  const y = Math.max(8, Math.min(92, Math.round(((e.clientY - rect.top) / rect.height) * 100)));
                  setTargetX(x);
                  setTargetY(y);
                }}
                onKeyDown={e => {
                  if (e.key === "Enter" || e.key === " ") {
                    setTargetX(50);
                    setTargetY(45);
                  }
                }}
                className="relative aspect-video w-full cursor-crosshair overflow-hidden rounded-[4px] border border-white/[0.08] bg-[rgba(8,8,12,0.68)]"
                style={{
                  backgroundImage:
                    "linear-gradient(to right, rgba(255,255,255,0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.06) 1px, transparent 1px)",
                  backgroundSize: "20% 25%"
                }}
              >
                {previewFrameUrl && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={previewFrameUrl}
                    alt="Current video frame"
                    className="pointer-events-none absolute inset-0 h-full w-full object-contain opacity-90"
                  />
                )}
                <div
                  className="pointer-events-none absolute -ml-5 -mt-5 flex h-10 w-10 items-center justify-center rounded-full border-2 border-[#ff3746]/45 bg-[#d11a2a]/15 shadow"
                  style={{ left: `${targetX}%`, top: `${targetY}%` }}
                >
                  <Crosshair className="h-5 w-5 text-[#ff453a]" />
                </div>
                <span className="pointer-events-none absolute bottom-1.5 right-2 rounded bg-black/75 px-1.5 py-0.5 tabular-nums text-[10px] text-white">
                  Target X {targetX}% · Y {targetY}%
                </span>
              </div>

              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => setTrackMode("lock-camera")}
                  className={`rounded-[4px] border p-2 text-left cursor-pointer ${
                    trackMode === "lock-camera"
                      ? "border-[#ff3746]/45 bg-[rgba(209,26,42,0.16)] text-white"
                      : "border-white/[0.08] bg-[rgba(8,8,12,0.68)] text-[#f5f5f7]"
                  }`}
                >
                  <div className="text-[11px] font-semibold">Lock Camera</div>
                  <div className="text-[10px] text-[#a1a1aa]">Keep subject centered</div>
                </button>
                <button
                  type="button"
                  onClick={() => setTrackMode("attach-overlay")}
                  className={`rounded-[4px] border p-2 text-left cursor-pointer ${
                    trackMode === "attach-overlay"
                      ? "border-[#ff3746]/45 bg-[rgba(209,26,42,0.16)] text-white"
                      : "border-white/[0.08] bg-[rgba(8,8,12,0.68)] text-[#f5f5f7]"
                  }`}
                >
                  <div className="text-[11px] font-semibold">Pin Graphic</div>
                  <div className="text-[10px] text-[#a1a1aa]">Text / overlay follows subject</div>
                </button>
              </div>

              {trackMode === "attach-overlay" && (
                <select
                  value={attachedValue}
                  onChange={e => setAttachedValue(e.target.value)}
                  className="h-8 w-full rounded-[3px] border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2 text-[11px] text-white"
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
                <div className="flex items-center justify-between rounded-[4px] border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-3 py-2 text-[11px]">
                  <span className="text-[#f5f5f7]">
                    Tracked <span className="tabular-nums">{cameraTrack.points.length}</span> keyframes ({cameraTrack.mode})
                  </span>
                  <button
                    type="button"
                    onClick={onClearCameraTrack}
                    className="text-[10px] text-[#ff453a] hover:underline cursor-pointer"
                  >
                    Clear
                  </button>
                </div>
              )}

              {busy && (
                <div className="space-y-1">
                  <div className="flex justify-between text-[10px] text-[#a1a1aa]">
                    <span>Tracking target across frames…</span>
                    <span className="tabular-nums">{progressPct}%</span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded bg-[rgba(18,18,24,0.58)]">
                    <div className="h-full bg-[#d11a2a] transition-all" style={{ width: `${progressPct}%` }} />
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
                className="h-9 w-full rounded-[4px] bg-[#d11a2a] text-[12px] font-semibold text-white hover:bg-[#d11a2a] disabled:opacity-40 cursor-pointer"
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
        className="w-full max-w-[540px] rounded-[6px] border border-white/[0.08] bg-[rgba(8,8,12,0.68)] shadow-2xl"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-white/[0.08] px-4 py-3">
          <div className="flex items-center gap-2">
            <AudioWaveform className="h-4 w-4 text-[#ff453a]" />
            <h3 className="text-[13px] font-semibold text-white">DRIX Studio Audio Generator</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Studio Audio Generator"
            className="rounded p-1 text-[#a1a1aa] hover:bg-[rgba(18,18,24,0.58)] hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[72vh] space-y-3 overflow-y-auto p-4">
          <div className="space-y-1">
            <label className="text-[11px] font-medium text-[#a1a1aa]">Describe sound or pick a studio preset</label>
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
              className="h-8 w-full rounded-[3px] border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2.5 text-[11px] text-white"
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
                    ? "border-[#ff3746]/45 bg-[rgba(209,26,42,0.16)] text-white"
                    : "border-white/[0.08] bg-[rgba(8,8,12,0.68)] text-[#f5f5f7] hover:border-white/[0.11]"
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="truncate text-[11px] font-medium">{p.label}</span>
                  <span className="text-[9px] text-[#a1a1aa]">{p.category}</span>
                </div>
                <div className="mt-0.5 truncate text-[10px] text-[#a1a1aa]">{p.desc}</div>
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-3 rounded-[4px] border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-3">
            <label className="space-y-1">
              <div className="flex justify-between text-[11px]">
                <span className="text-[#a1a1aa]">Duration</span>
                <span className="tabular-nums text-white">{durationSec}s</span>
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
                <span className="text-[#a1a1aa]">Tempo</span>
                <span className="tabular-nums text-white">{bpm} BPM</span>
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
              <span className="text-[11px] text-[#a1a1aa]">Tone character</span>
              <div className="grid grid-cols-3 gap-1">
                {(["dark", "neutral", "bright"] as const).map(t => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setTone(t)}
                    className={`rounded-[3px] border py-1 text-[10px] font-medium capitalize cursor-pointer ${
                      tone === t
                        ? "border-[#ff3746]/45 bg-[rgba(209,26,42,0.16)] text-white"
                        : "border-white/[0.08] bg-[rgba(8,8,12,0.68)] text-[#a1a1aa]"
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>
            <div className="space-y-1">
              <span className="text-[11px] text-[#a1a1aa]">Target track</span>
              <div className="grid grid-cols-2 gap-1">
                {(["A2", "A3"] as const).map(l => (
                  <button
                    key={l}
                    type="button"
                    onClick={() => setLane(l)}
                    className={`rounded-[3px] border py-1 text-[10px] font-medium cursor-pointer ${
                      lane === l
                        ? "border-[#ff3746]/45 bg-[rgba(209,26,42,0.16)] text-white"
                        : "border-white/[0.08] bg-[rgba(8,8,12,0.68)] text-[#a1a1aa]"
                    }`}
                  >
                    {l === "A2" ? "A2 Music" : "A3 SFX"}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 border-t border-white/[0.08] px-4 py-3">
          <button
            type="button"
            onClick={handlePreview}
            className="inline-flex h-9 items-center gap-1.5 rounded-[4px] border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-3.5 text-[11px] font-medium text-white hover:border-white/[0.16] cursor-pointer"
          >
            {playingPreview ? <Square className="h-3.5 w-3.5 text-[#ff453a]" /> : <Play className="h-3.5 w-3.5" />}
            {playingPreview ? "Stop Preview" : "Preview WAV"}
          </button>
          <button
            type="button"
            onClick={handleInsert}
            className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-[4px] bg-[#d11a2a] px-4 text-[12px] font-semibold text-white hover:bg-[#d11a2a] cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" /> Generate &amp; Insert on {lane}
          </button>
        </div>
      </div>
    </div>
  );
}
