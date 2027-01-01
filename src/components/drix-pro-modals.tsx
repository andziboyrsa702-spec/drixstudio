"use client";

import { useEffect, useRef, useState } from "react";
import {
  CheckCircle2,
  ClipboardCopy,
  ClipboardPaste,
  Download,
  EyeOff,
  Keyboard,
  Mic,
  Plus,
  ShieldAlert,
  Sliders,
  Square,
  Trash2,
  UploadCloud,
  X
} from "lucide-react";
import {
  DEFAULT_CLIP_EQ5,
  DEFAULT_COLOR_WHEELS,
  type ClipColorWheels,
  type ClipEq5,
  type LetterboxKind,
  type MosaicBlurBox,
  type PipFrameKind
} from "@/lib/types";
import {
  KEN_BURNS_PRESETS,
  LETTERBOX_PRESETS,
  PIP_FRAME_PRESETS,
  type KenBurnsPresetId,
  type ProjectDiagnosticItem
} from "@/lib/drix-pro-nle";

// ── 1. LIVE VOICEOVER MICROPHONE RECORDER MODAL ────────────────────────────
export function VoiceoverRecorderModal({
  open,
  onClose,
  playheadLabel,
  onStartPlayback,
  onStopPlayback,
  onInsertRecording
}: {
  open: boolean;
  onClose: () => void;
  playheadLabel: string;
  onStartPlayback: () => void;
  onStopPlayback: () => void;
  onInsertRecording: (blob: Blob, durationSec: number, name: string) => void;
}) {
  const [recording, setRecording] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [levelPct, setLevelPct] = useState(0);
  const [syncWithVideo, setSyncWithVideo] = useState(true);
  const [recordedBlob, setRecordedBlob] = useState<Blob | null>(null);
  const [recordedUrl, setRecordedUrl] = useState<string | null>(null);
  const [label, setLabel] = useState("Voiceover Take 1");
  const [errMsg, setErrMsg] = useState("");
  const mediaRecRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number>(0);
  const startTimeRef = useRef<number>(0);
  const audioCtxRef = useRef<AudioContext | null>(null);

  const cleanupCapture = () => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = 0;
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop());
      streamRef.current = null;
    }
    if (audioCtxRef.current) {
      void audioCtxRef.current.close().catch(() => undefined);
      audioCtxRef.current = null;
    }
    setLevelPct(0);
  };

  useEffect(() => {
    if (!open) {
      if (mediaRecRef.current && mediaRecRef.current.state !== "inactive") {
        mediaRecRef.current.stop();
      }
      cleanupCapture();
      setRecording(false);
    }
    return () => {
      cleanupCapture();
    };
  }, [open]);

  const startRec = async () => {
    setErrMsg("");
    if (recordedUrl) {
      URL.revokeObjectURL(recordedUrl);
      setRecordedUrl(null);
      setRecordedBlob(null);
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const ctx = new AudioContext();
      audioCtxRef.current = ctx;
      const src = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      src.connect(analyser);
      const data = new Uint8Array(analyser.frequencyBinCount);

      const chunks: BlobPart[] = [];
      const mr = new MediaRecorder(stream);
      mediaRecRef.current = mr;
      mr.ondataavailable = e => {
        if (e.data.size > 0) chunks.push(e.data);
      };
      mr.onstop = () => {
        const blob = new Blob(chunks, { type: mr.mimeType || "audio/webm" });
        const url = URL.createObjectURL(blob);
        setRecordedBlob(blob);
        setRecordedUrl(url);
        cleanupCapture();
        if (syncWithVideo) onStopPlayback();
      };

      startTimeRef.current = performance.now();
      mr.start();
      setRecording(true);
      if (syncWithVideo) onStartPlayback();

      const meterLoop = () => {
        analyser.getByteTimeDomainData(data);
        let peak = 0;
        for (let i = 0; i < data.length; i++) {
          const v = Math.abs((data[i] - 128) / 128);
          if (v > peak) peak = v;
        }
        setLevelPct(Math.min(100, Math.round(peak * 145)));
        setElapsedSec(Number(((performance.now() - startTimeRef.current) / 1000).toFixed(1)));
        rafRef.current = requestAnimationFrame(meterLoop);
      };
      rafRef.current = requestAnimationFrame(meterLoop);
    } catch (err) {
      setErrMsg(err instanceof Error ? err.message : "Microphone access denied.");
      cleanupCapture();
    }
  };

  const stopRec = () => {
    if (mediaRecRef.current && mediaRecRef.current.state !== "inactive") {
      mediaRecRef.current.stop();
    }
    setRecording(false);
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[440px] rounded-[6px] border border-white/[0.09] bg-[rgba(8,8,12,0.68)] shadow-2xl"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-white/[0.09] px-4 py-3">
          <div className="flex items-center gap-2">
            <Mic className="h-4 w-4 text-[#ff453a]" />
            <h3 className="text-[13px] font-semibold text-white">Voiceover Recorder (Track A2)</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 text-[#a1a1aa] hover:bg-[rgba(18,18,24,0.58)] hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-3 p-4">
          <div className="flex items-center justify-between text-[11px] text-[#a1a1aa]">
            <span>Insert at playhead</span>
            <span className="font-mono text-white">{playheadLabel}</span>
          </div>

          <input
            value={label}
            onChange={e => setLabel(e.target.value)}
            className="h-8 w-full rounded-[3px] border border-white/[0.09] bg-[rgba(8,8,12,0.68)] px-2.5 text-[11px] text-white"
            placeholder="Voiceover take label"
          />

          <label className="flex items-center justify-between text-[11px] text-[#f5f5f7] cursor-pointer">
            <span>Play video in sync while recording</span>
            <input
              type="checkbox"
              checked={syncWithVideo}
              onChange={e => setSyncWithVideo(e.target.checked)}
              className="accent-[#d11a2a]"
            />
          </label>

          {/* Live VU Input Meter */}
          <div className="space-y-1.5 rounded-[4px] border border-white/[0.09] bg-[rgba(8,8,12,0.68)] p-3">
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-[#a1a1aa]">{recording ? "Recording live…" : "Input Level"}</span>
              <span className="tabular-nums text-white">{elapsedSec.toFixed(1)}s</span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-[2px] bg-[rgba(8,8,12,0.68)]">
              <div
                className="h-full transition-all duration-75"
                style={{
                  width: `${levelPct}%`,
                  backgroundColor: levelPct > 82 ? "#ed1c2b" : levelPct > 55 ? "#d97706" : "#22c55e"
                }}
              />
            </div>
          </div>

          {errMsg && (
            <div className="rounded-[3px] border border-white/[0.09] bg-[rgba(18,18,24,0.58)] px-3 py-2 text-[11px] text-[#ff453a]">
              {errMsg}
            </div>
          )}

          {recordedUrl && (
            <audio src={recordedUrl} controls className="h-9 w-full" />
          )}

          <div className="flex items-center gap-2 pt-1">
            {recording ? (
              <button
                type="button"
                onClick={stopRec}
                className="flex h-9 flex-1 items-center justify-center gap-1.5 rounded-[4px] bg-[#d11a2a] text-[12px] font-semibold text-white cursor-pointer"
              >
                <Square className="h-3.5 w-3.5" /> Stop Recording
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void startRec()}
                className="flex h-9 flex-1 items-center justify-center gap-1.5 rounded-[4px] bg-[#d11a2a] text-[12px] font-semibold text-white hover:bg-[#d11a2a] cursor-pointer"
              >
                <Mic className="h-3.5 w-3.5" /> {recordedBlob ? "Record Again" : "Start Recording"}
              </button>
            )}
            {recordedBlob && !recording && (
              <button
                type="button"
                onClick={() => {
                  onInsertRecording(recordedBlob, Math.max(0.5, elapsedSec), label.trim() || "Voiceover");
                  onClose();
                }}
                className="flex h-9 items-center gap-1.5 rounded-[4px] border border-white/[0.09] bg-[rgba(18,18,24,0.58)] px-3.5 text-[11px] font-semibold text-white hover:bg-[rgba(18,18,24,0.58)] cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" /> Add to A2
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// ── 2. COPY & PASTE ATTRIBUTES MODAL ───────────────────────────────────────
export type AttributeCopyFlags = {
  color: boolean;
  effects: boolean;
  transform: boolean;
  crop: boolean;
  speed: boolean;
  audio: boolean;
};

export function CopyPasteAttributesModal({
  open,
  onClose,
  sourceClipName,
  hasCopiedSource,
  clipCount,
  onCopyFromSelected,
  onPasteToSelected,
  onPasteToAll
}: {
  open: boolean;
  onClose: () => void;
  sourceClipName?: string;
  hasCopiedSource: boolean;
  clipCount: number;
  onCopyFromSelected: () => void;
  onPasteToSelected: (flags: AttributeCopyFlags) => void;
  onPasteToAll: (flags: AttributeCopyFlags) => void;
}) {
  const [flags, setFlags] = useState<AttributeCopyFlags>({
    color: true,
    effects: true,
    transform: true,
    crop: true,
    speed: false,
    audio: true
  });

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[440px] rounded-[6px] border border-white/[0.09] bg-[rgba(8,8,12,0.68)] shadow-2xl"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-white/[0.09] px-4 py-3">
          <div className="flex items-center gap-2">
            <ClipboardPaste className="h-4 w-4 text-[#ff453a]" />
            <h3 className="text-[13px] font-semibold text-white">Copy &amp; Paste Clip Attributes</h3>
          </div>
          <button type="button" onClick={onClose} className="rounded p-1 text-[#a1a1aa] hover:text-white cursor-pointer">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-3 p-4">
          <div className="flex items-center justify-between rounded-[4px] border border-white/[0.09] bg-[rgba(8,8,12,0.68)] p-2.5">
            <div className="min-w-0">
              <div className="text-[10px] text-[#a1a1aa]">Copied Source Clip</div>
              <div className="truncate text-[11.5px] font-medium text-white">
                {hasCopiedSource ? sourceClipName : "Nothing copied yet"}
              </div>
            </div>
            <button
              type="button"
              onClick={onCopyFromSelected}
              className="inline-flex h-7 shrink-0 items-center gap-1 rounded-[3px] border border-white/[0.09] bg-[rgba(18,18,24,0.58)] px-2.5 text-[11px] font-medium text-white hover:bg-[rgba(18,18,24,0.58)] cursor-pointer"
            >
              <ClipboardCopy className="h-3 w-3" /> Copy Selected
            </button>
          </div>

          <div className="space-y-2 rounded-[4px] border border-white/[0.09] bg-[rgba(8,8,12,0.68)] p-3 text-[11px] text-[#f5f5f7]">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-[#a1a1aa]">
              Attributes to Paste
            </div>
            {(
              [
                ["color", "Color Grade & 3-Way Color Wheels"],
                ["effects", "Optical Effects & Retouch"],
                ["transform", "Scale, Position, Rotation, Flip & Blend"],
                ["crop", "Precision Crop & Video Mask"],
                ["speed", "Speed Multiplier & Speed Ramp Curve"],
                ["audio", "Volume, 5-Band EQ, Voice FX & Noise Reduction"]
              ] as Array<[keyof AttributeCopyFlags, string]>
            ).map(([key, lbl]) => (
              <label key={key} className="flex items-center justify-between cursor-pointer">
                <span>{lbl}</span>
                <input
                  type="checkbox"
                  checked={flags[key]}
                  onChange={e => setFlags(f => ({ ...f, [key]: e.target.checked }))}
                  className="accent-[#d11a2a]"
                />
              </label>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={!hasCopiedSource}
              onClick={() => {
                onPasteToSelected(flags);
                onClose();
              }}
              className="h-9 rounded-[4px] border border-white/[0.09] bg-[rgba(18,18,24,0.58)] text-[11px] font-semibold text-white hover:bg-[rgba(18,18,24,0.58)] disabled:opacity-40 cursor-pointer"
            >
              Paste to Selected
            </button>
            <button
              type="button"
              disabled={!hasCopiedSource || clipCount < 2}
              onClick={() => {
                onPasteToAll(flags);
                onClose();
              }}
              className="h-9 rounded-[4px] bg-[#d11a2a] text-[11px] font-semibold text-white hover:bg-[#d11a2a] disabled:opacity-40 cursor-pointer"
            >
              Paste to All ({clipCount}) Clips
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── 3. KEYBOARD SHORTCUTS REFERENCE MODAL ──────────────────────────────────
export function KeyboardShortcutsModal({
  open,
  onClose
}: {
  open: boolean;
  onClose: () => void;
}) {
  if (!open) return null;

  const groups: Array<{ title: string; items: Array<[string, string]> }> = [
    {
      title: "Transport & Playback",
      items: [
        ["Space", "Play / Pause"],
        ["J / K / L", "Reverse / Stop / Fast-Forward Shuttle"],
        ["← / →", "Step 1 Frame Back / Forward"],
        ["I / O", "Mark Work Area In / Out"],
        ["\\", "Zoom Timeline to Fit Sequence"],
        ["F", "Expand / Restore Big Video Stage"]
      ]
    },
    {
      title: "Pro Timeline Tool Palette",
      items: [
        ["V", "Selection & Marquee Box Tool"],
        ["A", "Track Select Forward Tool"],
        ["B", "Ripple Edit Tool"],
        ["N", "Rolling Edit Tool"],
        ["R", "Rate Stretch (Speed Drag) Tool"],
        ["C", "Razor Blade Cut Tool"],
        ["Y", "Slip Source Window Tool"],
        ["T", "Type / Title Overlay Tool"],
        ["H", "Hand Scroll Pan Tool"],
        ["S", "Toggle Magnetic Snap"]
      ]
    },
    {
      title: "Timeline Editing & Tracks",
      items: [
        ["Ctrl + K", "Split All Unlocked Tracks at Playhead"],
        ["Q / W", "Ripple Trim Clip Start / End to Playhead"],
        ["Shift + E", "Enable / Disable Selected Clip(s)"],
        ["Shift + Del", "Ripple Delete Selected Clip(s)"],
        ["M", "Add Timeline Marker at Playhead"],
        ["Ctrl + Wheel", "Zoom Timeline In / Out"]
      ]
    },
    {
      title: "Workspace & Project",
      items: [
        ["[ / ]", "Toggle Left Drawer / Right Inspector"],
        ["Ctrl + Z", "Undo"],
        ["Ctrl + Shift + Z", "Redo"],
        ["Ctrl + S", "Save Project"],
        ["?", "Open Keyboard Shortcuts"]
      ]
    }
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[540px] rounded-[6px] border border-white/[0.09] bg-[rgba(8,8,12,0.68)] shadow-2xl"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-white/[0.09] px-4 py-3">
          <div className="flex items-center gap-2">
            <Keyboard className="h-4 w-4 text-[#ff453a]" />
            <h3 className="text-[13px] font-semibold text-white">DRIX STUDIO Keyboard Shortcuts</h3>
          </div>
          <button type="button" onClick={onClose} className="rounded p-1 text-[#a1a1aa] hover:text-white cursor-pointer">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[70vh] space-y-4 overflow-y-auto p-4">
          {groups.map(g => (
            <div key={g.title} className="space-y-1.5">
              <div className="text-[10px] font-semibold uppercase tracking-[0.06em] text-[#a1a1aa]">{g.title}</div>
              <div className="grid grid-cols-1 gap-1 sm:grid-cols-2">
                {g.items.map(([key, desc]) => (
                  <div
                    key={key}
                    className="flex items-center justify-between gap-2 rounded-[3px] border border-white/[0.09] bg-[rgba(8,8,12,0.68)] px-2.5 py-1.5 text-[11px]"
                  >
                    <span className="text-[#f5f5f7]">{desc}</span>
                    <kbd className="shrink-0 rounded border border-white/[0.09] bg-[rgba(8,8,12,0.68)] px-1.5 py-0.5 font-mono text-[10px] text-white">
                      {key}
                    </kbd>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ── 4. PROJECT DIAGNOSTICS, BACKUP & AUDIO-ONLY EXPORT MODAL ───────────────
export function ProjectDiagnosticsModal({
  open,
  onClose,
  diagnostics,
  onCloseGaps,
  onExportBackupJson,
  onImportBackupJson,
  onExportAudioOnly
}: {
  open: boolean;
  onClose: () => void;
  diagnostics: ProjectDiagnosticItem[];
  onCloseGaps: () => void;
  onExportBackupJson: () => void;
  onImportBackupJson: (file: File) => void;
  onExportAudioOnly: () => void;
}) {
  const importRef = useRef<HTMLInputElement>(null);
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[500px] rounded-[6px] border border-white/[0.09] bg-[rgba(8,8,12,0.68)] shadow-2xl"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-white/[0.09] px-4 py-3">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-[#ff453a]" />
            <h3 className="text-[13px] font-semibold text-white">Project Diagnostics &amp; Backup</h3>
          </div>
          <button type="button" onClick={onClose} className="rounded p-1 text-[#a1a1aa] hover:text-white cursor-pointer">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-3 p-4">
          <div className="space-y-1.5">
            {diagnostics.map(item => (
              <div
                key={item.id}
                className="flex items-start gap-2.5 rounded-[4px] border border-white/[0.09] bg-[rgba(8,8,12,0.68)] px-3 py-2"
              >
                {item.severity === "ok" ? (
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#30d158]" />
                ) : (
                  <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#ffd60a]" />
                )}
                <div className="min-w-0">
                  <div className="text-[11px] font-semibold text-white">{item.title}</div>
                  <div className="text-[10px] text-[#a1a1aa]">{item.detail}</div>
                </div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-1.5 border-t border-white/[0.09] pt-3">
            <button
              type="button"
              onClick={onCloseGaps}
              className="h-8 rounded-[3px] border border-white/[0.09] bg-[rgba(8,8,12,0.68)] text-[11px] font-medium text-white hover:border-[#ff3746]/50 cursor-pointer"
            >
              Close All V1 Gaps
            </button>
            <button
              type="button"
              onClick={onExportAudioOnly}
              className="inline-flex h-8 items-center justify-center gap-1.5 rounded-[3px] border border-white/[0.09] bg-[rgba(8,8,12,0.68)] text-[11px] font-medium text-white hover:border-[#ff3746]/50 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" /> Export Audio WAV
            </button>
            <button
              type="button"
              onClick={onExportBackupJson}
              className="inline-flex h-8 items-center justify-center gap-1.5 rounded-[3px] border border-white/[0.09] bg-[rgba(8,8,12,0.68)] text-[11px] font-medium text-white hover:border-[#ff3746]/50 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" /> Export .drix.json
            </button>
            <button
              type="button"
              onClick={() => importRef.current?.click()}
              className="inline-flex h-8 items-center justify-center gap-1.5 rounded-[3px] border border-white/[0.09] bg-[rgba(8,8,12,0.68)] text-[11px] font-medium text-white hover:border-[#ff3746]/50 cursor-pointer"
            >
              <UploadCloud className="h-3.5 w-3.5" /> Import .drix.json
            </button>
            <input
              ref={importRef}
              type="file"
              accept=".json,.drix.json,application/json"
              className="hidden"
              onChange={e => {
                const f = e.target.files?.[0];
                e.target.value = "";
                if (f) {
                  onImportBackupJson(f);
                  onClose();
                }
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

// ── 5. 3-WAY COLOR WHEELS + WHITE BALANCE + MATCH COLOR PANEL ──────────────
export function ProColorWheelsPanel({
  wheels,
  showZebras,
  hasMultipleClips,
  onChangeWheels,
  onAutoWhiteBalance,
  onMatchPreviousClip,
  onToggleZebras
}: {
  wheels?: ClipColorWheels;
  showZebras: boolean;
  hasMultipleClips: boolean;
  onChangeWheels: (next: ClipColorWheels) => void;
  onAutoWhiteBalance: () => void;
  onMatchPreviousClip: () => void;
  onToggleZebras: () => void;
}) {
  const w: ClipColorWheels = { ...DEFAULT_COLOR_WHEELS, ...wheels };
  const [activeWheel, setActiveWheel] = useState<"lift" | "gamma" | "gain">("gamma");

  const rKey = `${activeWheel}R` as keyof ClipColorWheels;
  const gKey = `${activeWheel}G` as keyof ClipColorWheels;
  const bKey = `${activeWheel}B` as keyof ClipColorWheels;

  return (
    <div className="space-y-2.5 rounded-[4px] border border-white/[0.09] bg-[rgba(8,8,12,0.68)] p-2.5">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-semibold text-white">3-Way Color Wheels</span>
        <button
          type="button"
          onClick={() => onChangeWheels({ ...DEFAULT_COLOR_WHEELS })}
          className="text-[10px] text-[#a1a1aa] hover:text-white cursor-pointer"
        >
          Reset
        </button>
      </div>

      <div className="grid grid-cols-3 gap-1 rounded-[3px] border border-white/[0.09] bg-[rgba(8,8,12,0.68)] p-0.5 text-[10px]">
        {(
          [
            ["lift", "Lift (Shadows)"],
            ["gamma", "Gamma (Mids)"],
            ["gain", "Gain (Highs)"]
          ] as const
        ).map(([id, lbl]) => (
          <button
            key={id}
            type="button"
            onClick={() => setActiveWheel(id)}
            className={`rounded-[2px] py-1 font-medium cursor-pointer ${
              activeWheel === id ? "bg-[#d11a2a] text-white" : "text-[#a1a1aa] hover:text-white"
            }`}
          >
            {lbl.split(" ")[0]}
          </button>
        ))}
      </div>

      <div className="space-y-1.5">
        {(
          [
            [rKey, "Red"],
            [gKey, "Green"],
            [bKey, "Blue"]
          ] as Array<[keyof ClipColorWheels, string]>
        ).map(([key, lbl]) => (
          <label key={key} className="block space-y-0.5">
            <div className="flex justify-between text-[10px]">
              <span className="text-[#a1a1aa]">{lbl}</span>
              <span className="tabular-nums text-[#f5f5f7]">{w[key]}</span>
            </div>
            <input
              type="range"
              min={-50}
              max={50}
              value={w[key]}
              onChange={e => onChangeWheels({ ...w, [key]: Number(e.target.value) })}
              className="studio-slider w-full"
            />
          </label>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-1.5 pt-1">
        <button
          type="button"
          onClick={onAutoWhiteBalance}
          className="h-7 rounded-[3px] border border-white/[0.09] bg-[rgba(8,8,12,0.68)] text-[10px] font-medium text-white hover:border-[#ff3746]/50 cursor-pointer"
        >
          Auto White Balance
        </button>
        <button
          type="button"
          disabled={!hasMultipleClips}
          onClick={onMatchPreviousClip}
          className="h-7 rounded-[3px] border border-white/[0.09] bg-[rgba(8,8,12,0.68)] text-[10px] font-medium text-white hover:border-[#ff3746]/50 disabled:opacity-35 cursor-pointer"
        >
          Match Prev Clip
        </button>
      </div>
      <label className="flex items-center justify-between text-[10.5px] text-[#a1a1aa] cursor-pointer">
        <span>Overexposure Zebra Warning</span>
        <input type="checkbox" checked={showZebras} onChange={onToggleZebras} className="accent-[#d11a2a]" />
      </label>
    </div>
  );
}

// ── 6. 5-BAND PARAMETRIC EQ + PAN + PITCH PANEL ────────────────────────────
export function ProAudioEqPanel({
  eq5,
  pan,
  pitchSemitones,
  onChangeEq5,
  onChangePan,
  onChangePitch
}: {
  eq5?: ClipEq5;
  pan: number;
  pitchSemitones?: number;
  onChangeEq5: (next: ClipEq5) => void;
  onChangePan: (pan: number) => void;
  onChangePitch: (semi: number) => void;
}) {
  const eq: ClipEq5 = { ...DEFAULT_CLIP_EQ5, ...eq5 };

  return (
    <div className="space-y-2.5 rounded-[4px] border border-white/[0.09] bg-[rgba(8,8,12,0.68)] p-2.5">
      <div className="flex items-center justify-between">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-white">
          <Sliders className="h-3.5 w-3.5 text-[#a1a1aa]" /> 5-Band Live Parametric EQ
        </span>
        <button
          type="button"
          onClick={() => onChangeEq5({ ...DEFAULT_CLIP_EQ5 })}
          className="text-[10px] text-[#a1a1aa] hover:text-white cursor-pointer"
        >
          Flat
        </button>
      </div>

      <div className="grid grid-cols-3 gap-1">
        {(
          [
            { label: "Vocal Crisp", eq: { sub80: -4, warm250: 1, mid1k: 2, pres4k: 4, air10k: 3 } },
            { label: "Broadcast", eq: { sub80: -6, warm250: 3, mid1k: 1, pres4k: 3, air10k: 2 } },
            { label: "Bass Boost", eq: { sub80: 6, warm250: 3, mid1k: -1, pres4k: 0, air10k: 1 } }
          ] as const
        ).map(p => (
          <button
            key={p.label}
            type="button"
            onClick={() => onChangeEq5({ ...p.eq })}
            className="rounded-[3px] border border-white/[0.09] bg-[rgba(8,8,12,0.68)] py-1 text-[10px] font-medium text-[#f5f5f7] hover:border-[#ff3746]/50 hover:text-white cursor-pointer"
          >
            {p.label}
          </button>
        ))}
      </div>

      <div className="space-y-1.5">
        {(
          [
            ["sub80", "80 Hz Sub"],
            ["warm250", "250 Hz Warmth"],
            ["mid1k", "1 kHz Body"],
            ["pres4k", "4 kHz Clarity"],
            ["air10k", "10 kHz Air"]
          ] as Array<[keyof ClipEq5, string]>
        ).map(([band, lbl]) => (
          <label key={band} className="block space-y-0.5">
            <div className="flex justify-between text-[10px]">
              <span className="text-[#a1a1aa]">{lbl}</span>
              <span className="tabular-nums text-[#f5f5f7]">{eq[band] > 0 ? `+${eq[band]}` : eq[band]} dB</span>
            </div>
            <input
              type="range"
              min={-12}
              max={12}
              step={1}
              value={eq[band]}
              onChange={e => onChangeEq5({ ...eq, [band]: Number(e.target.value) })}
              className="studio-slider w-full"
            />
          </label>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-2 border-t border-white/[0.09] pt-2">
        <label className="block space-y-0.5">
          <div className="flex justify-between text-[10px]">
            <span className="text-[#a1a1aa]">Stereo Pan</span>
            <span className="tabular-nums text-white">
              {pan === 0 ? "C" : pan < 0 ? `L${Math.round(Math.abs(pan) * 100)}` : `R${Math.round(pan * 100)}`}
            </span>
          </div>
          <input
            type="range"
            min={-1}
            max={1}
            step={0.05}
            value={pan}
            onChange={e => onChangePan(Number(e.target.value))}
            className="studio-slider w-full"
          />
        </label>
        <label className="block space-y-0.5">
          <div className="flex justify-between text-[10px]">
            <span className="text-[#a1a1aa]">Pitch Shift</span>
            <span className="tabular-nums text-white">{pitchSemitones ?? 0} st</span>
          </div>
          <input
            type="range"
            min={-8}
            max={8}
            step={1}
            value={pitchSemitones ?? 0}
            onChange={e => onChangePitch(Number(e.target.value))}
            className="studio-slider w-full"
          />
        </label>
      </div>
    </div>
  );
}

// ── 7. PRO NLE POWER TOOLBOX PANEL (KEN BURNS, LETTERBOX, BLUR BOX, BATCH) ─
export function ProNleToolboxPanel({
  hasSelected,
  hasClips,
  hasBeats,
  pipFrame,
  letterbox,
  timecodeBurnIn,
  mosaicBoxes,
  onApplyKenBurns,
  onSelectPipFrame,
  onSelectLetterbox,
  onToggleTimecodeBurnIn,
  onAddMosaicBox,
  onUpdateMosaicBox,
  onDeleteMosaicBox,
  onRippleDelete,
  onTrimStartToPlayhead,
  onTrimEndToPlayhead,
  onExtractAudio,
  onCloseAllGaps,
  onSplitAllTracks,
  onInsertFreezeFrame,
  onInsertColorMatte,
  onEqualizeDurations,
  onReverseClipOrder,
  onAlignToBeats,
  onOpenCopyPaste,
  onOpenVoiceover,
  onOpenDiagnostics
}: {
  hasSelected: boolean;
  hasClips: boolean;
  hasBeats: boolean;
  pipFrame?: PipFrameKind;
  letterbox: LetterboxKind;
  timecodeBurnIn: boolean;
  mosaicBoxes: MosaicBlurBox[];
  onApplyKenBurns: (preset: KenBurnsPresetId) => void;
  onSelectPipFrame: (frame: PipFrameKind) => void;
  onSelectLetterbox: (lb: LetterboxKind) => void;
  onToggleTimecodeBurnIn: () => void;
  onAddMosaicBox: () => void;
  onUpdateMosaicBox: (id: string, patch: Partial<MosaicBlurBox>) => void;
  onDeleteMosaicBox: (id: string) => void;
  onRippleDelete: () => void;
  onTrimStartToPlayhead: () => void;
  onTrimEndToPlayhead: () => void;
  onExtractAudio: () => void;
  onCloseAllGaps: () => void;
  onSplitAllTracks: () => void;
  onInsertFreezeFrame: () => void;
  onInsertColorMatte: (hex: string, label: string) => void;
  onEqualizeDurations: (sec: number) => void;
  onReverseClipOrder: () => void;
  onAlignToBeats: () => void;
  onOpenCopyPaste: () => void;
  onOpenVoiceover: () => void;
  onOpenDiagnostics: () => void;
}) {
  return (
    <div className="space-y-3">
      {/* Timeline Power Actions */}
      <div className="space-y-2 rounded-[4px] border border-white/[0.09] bg-[rgba(8,8,12,0.68)] p-2.5">
        <div className="text-[11px] font-semibold text-white">Precision Timeline Editing</div>
        <div className="grid grid-cols-2 gap-1.5 text-[10px]">
          <button type="button" disabled={!hasSelected} onClick={onTrimStartToPlayhead} className="h-7 rounded-[3px] border border-white/[0.09] bg-[rgba(8,8,12,0.68)] px-2 text-left text-[#f5f5f7] hover:border-[#ff3746]/50 disabled:opacity-35 cursor-pointer">
            Trim Start Here (Q)
          </button>
          <button type="button" disabled={!hasSelected} onClick={onTrimEndToPlayhead} className="h-7 rounded-[3px] border border-white/[0.09] bg-[rgba(8,8,12,0.68)] px-2 text-left text-[#f5f5f7] hover:border-[#ff3746]/50 disabled:opacity-35 cursor-pointer">
            Trim End Here (W)
          </button>
          <button type="button" disabled={!hasSelected} onClick={onRippleDelete} className="h-7 rounded-[3px] border border-white/[0.09] bg-[rgba(8,8,12,0.68)] px-2 text-left text-[#f5f5f7] hover:border-[#ff3746]/50 disabled:opacity-35 cursor-pointer">
            Ripple Delete
          </button>
          <button type="button" disabled={!hasClips} onClick={onCloseAllGaps} className="h-7 rounded-[3px] border border-white/[0.09] bg-[rgba(8,8,12,0.68)] px-2 text-left text-[#f5f5f7] hover:border-[#ff3746]/50 disabled:opacity-35 cursor-pointer">
            Close All Gaps
          </button>
          <button type="button" disabled={!hasSelected} onClick={onExtractAudio} className="h-7 rounded-[3px] border border-white/[0.09] bg-[rgba(8,8,12,0.68)] px-2 text-left text-[#f5f5f7] hover:border-[#ff3746]/50 disabled:opacity-35 cursor-pointer">
            Extract Audio → A2
          </button>
          <button type="button" disabled={!hasClips} onClick={onSplitAllTracks} className="h-7 rounded-[3px] border border-white/[0.09] bg-[rgba(8,8,12,0.68)] px-2 text-left text-[#f5f5f7] hover:border-[#ff3746]/50 disabled:opacity-35 cursor-pointer">
            Split All Tracks
          </button>
          <button type="button" disabled={!hasSelected} onClick={onInsertFreezeFrame} className="h-7 rounded-[3px] border border-white/[0.09] bg-[rgba(8,8,12,0.68)] px-2 text-left text-[#f5f5f7] hover:border-[#ff3746]/50 disabled:opacity-35 cursor-pointer">
            Insert Freeze Frame
          </button>
          <button type="button" onClick={onOpenCopyPaste} className="h-7 rounded-[3px] border border-white/[0.09] bg-[rgba(8,8,12,0.68)] px-2 text-left text-[#f5f5f7] hover:border-[#ff3746]/50 cursor-pointer">
            Copy / Paste FX
          </button>
          <button type="button" onClick={onOpenVoiceover} className="h-7 rounded-[3px] border border-white/[0.09] bg-[rgba(8,8,12,0.68)] px-2 text-left text-[#f5f5f7] hover:border-[#ff3746]/50 cursor-pointer">
            Record Voiceover
          </button>
          <button type="button" onClick={onOpenDiagnostics} className="h-7 rounded-[3px] border border-white/[0.09] bg-[rgba(8,8,12,0.68)] px-2 text-left text-[#f5f5f7] hover:border-[#ff3746]/50 cursor-pointer">
            Diagnostics &amp; Backup
          </button>
        </div>

        <div className="space-y-1 border-t border-white/[0.09] pt-2">
          <div className="text-[10px] text-[#a1a1aa]">Fast Montage &amp; Sequencing</div>
          <div className="grid grid-cols-3 gap-1 text-[10px]">
            <button type="button" disabled={!hasClips} onClick={() => onEqualizeDurations(1.5)} className="rounded-[3px] border border-white/[0.09] bg-[rgba(8,8,12,0.68)] py-1 text-[#f5f5f7] hover:border-[#ff3746]/50 disabled:opacity-35 cursor-pointer">
              1.5s Cuts
            </button>
            <button type="button" disabled={!hasClips} onClick={() => onEqualizeDurations(2.5)} className="rounded-[3px] border border-white/[0.09] bg-[rgba(8,8,12,0.68)] py-1 text-[#f5f5f7] hover:border-[#ff3746]/50 disabled:opacity-35 cursor-pointer">
              2.5s Cuts
            </button>
            <button type="button" disabled={!hasClips} onClick={onReverseClipOrder} className="rounded-[3px] border border-white/[0.09] bg-[rgba(8,8,12,0.68)] py-1 text-[#f5f5f7] hover:border-[#ff3746]/50 disabled:opacity-35 cursor-pointer">
              Reverse Order
            </button>
          </div>
          <div className="grid grid-cols-2 gap-1 text-[10px]">
            <button type="button" disabled={!hasBeats} onClick={onAlignToBeats} className="rounded-[3px] border border-white/[0.09] bg-[rgba(8,8,12,0.68)] py-1 text-[#f5f5f7] hover:border-[#ff3746]/50 disabled:opacity-35 cursor-pointer">
              Align Clips to Beats
            </button>
            <button type="button" onClick={() => onInsertColorMatte("rgba(10,10,14,0.58)", "Black Title Slate")} className="rounded-[3px] border border-white/[0.09] bg-[rgba(8,8,12,0.68)] py-1 text-[#f5f5f7] hover:border-[#ff3746]/50 cursor-pointer">
              + Title Matte Card
            </button>
          </div>
        </div>
      </div>

      {/* 1-Click Ken Burns Keyframe Presets */}
      <div className="space-y-2 rounded-[4px] border border-white/[0.09] bg-[rgba(8,8,12,0.68)] p-2.5">
        <div className="text-[11px] font-semibold text-white">1-Click Ken Burns Motion Presets</div>
        <div className="grid grid-cols-2 gap-1">
          {KEN_BURNS_PRESETS.map(kb => (
            <button
              key={kb.id}
              type="button"
              disabled={!hasSelected}
              onClick={() => onApplyKenBurns(kb.id)}
              title={kb.desc}
              className="rounded-[3px] border border-white/[0.09] bg-[rgba(8,8,12,0.68)] px-2 py-1.5 text-left text-[10px] font-medium text-[#f5f5f7] hover:border-[#ff3746]/50 hover:text-white disabled:opacity-35 cursor-pointer"
            >
              <div className="truncate">{kb.label}</div>
              <div className="truncate text-[9px] text-[#a1a1aa]">{kb.desc}</div>
            </button>
          ))}
        </div>
      </div>

      {/* PIP Shape Frame & Cinema Letterbox */}
      <div className="space-y-2 rounded-[4px] border border-white/[0.09] bg-[rgba(8,8,12,0.68)] p-2.5">
        <div className="text-[11px] font-semibold text-white">Cinema Letterbox &amp; PIP Frames</div>
        <div className="grid grid-cols-5 gap-1">
          {LETTERBOX_PRESETS.map(lb => (
            <button
              key={lb.id}
              type="button"
              onClick={() => onSelectLetterbox(lb.id)}
              className={`truncate rounded-[3px] border py-1 text-[9.5px] font-medium cursor-pointer ${
                letterbox === lb.id
                  ? "border-[#ff3746]/50 bg-[rgba(209,26,42,0.16)] text-white"
                  : "border-white/[0.09] bg-[rgba(8,8,12,0.68)] text-[#a1a1aa] hover:text-white"
              }`}
            >
              {lb.id === "none" ? "Off" : lb.id}
            </button>
          ))}
        </div>
        <label className="flex items-center justify-between text-[10.5px] text-[#f5f5f7] cursor-pointer">
          <span>Burn-In SMPTE Timecode Stamp</span>
          <input type="checkbox" checked={timecodeBurnIn} onChange={onToggleTimecodeBurnIn} className="accent-[#d11a2a]" />
        </label>
        <div className="border-t border-white/[0.09] pt-2">
          <div className="mb-1 text-[10px] text-[#a1a1aa]">Clip / PIP Frame Shape</div>
          <div className="grid grid-cols-4 gap-1">
            {PIP_FRAME_PRESETS.map(pf => (
              <button
                key={pf.id}
                type="button"
                disabled={!hasSelected}
                onClick={() => onSelectPipFrame(pf.id)}
                className={`truncate rounded-[3px] border px-1 py-1 text-[9.5px] font-medium cursor-pointer disabled:opacity-35 ${
                  (pipFrame ?? "none") === pf.id
                    ? "border-[#ff3746]/50 bg-[rgba(209,26,42,0.16)] text-white"
                    : "border-white/[0.09] bg-[rgba(8,8,12,0.68)] text-[#a1a1aa] hover:text-white"
                }`}
              >
                {pf.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Privacy Mosaic / Blur Censor Box */}
      <div className="space-y-2 rounded-[4px] border border-white/[0.09] bg-[rgba(8,8,12,0.68)] p-2.5">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-white">
            <EyeOff className="h-3.5 w-3.5 text-[#a1a1aa]" /> Privacy Blur / Mosaic ({mosaicBoxes.length})
          </span>
          <button
            type="button"
            onClick={onAddMosaicBox}
            className="inline-flex items-center gap-1 rounded-[3px] bg-[#d11a2a] px-2 py-0.5 text-[10px] font-medium text-white hover:bg-[#d11a2a] cursor-pointer"
          >
            <Plus className="h-3 w-3" /> Add Box
          </button>
        </div>
        {mosaicBoxes.map(box => (
          <div key={box.id} className="space-y-1.5 rounded-[3px] border border-white/[0.09] bg-[rgba(8,8,12,0.68)] p-2 text-[10px]">
            <div className="flex items-center justify-between">
              <span className="font-medium text-white">{box.label}</span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onUpdateMosaicBox(box.id, { mode: box.mode === "blur" ? "pixelate" : box.mode==="pixelate"?"solid":"blur" })}
                  className="rounded border border-white/[0.09] bg-[rgba(8,8,12,0.68)] px-1.5 py-0.5 text-[9.5px] capitalize text-[#f5f5f7] cursor-pointer"
                >
                  {box.mode}
                </button>
                <button type="button" onClick={() => onDeleteMosaicBox(box.id)} className="text-[#a1a1aa] hover:text-[#ff453a] cursor-pointer">
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              <label className="block">
                <div className="flex justify-between text-[#a1a1aa]"><span>X</span><span className="tabular-nums">{box.x}%</span></div>
                <input type="range" min={10} max={90} value={box.x} onChange={e => onUpdateMosaicBox(box.id, { x: Number(e.target.value) })} className="studio-slider w-full" />
              </label>
              <label className="block">
                <div className="flex justify-between text-[#a1a1aa]"><span>Y</span><span className="tabular-nums">{box.y}%</span></div>
                <input type="range" min={10} max={90} value={box.y} onChange={e => onUpdateMosaicBox(box.id, { y: Number(e.target.value) })} className="studio-slider w-full" />
              </label>
              <label className="block">
                <div className="flex justify-between text-[#a1a1aa]"><span>Size</span><span className="tabular-nums">{box.width}%</span></div>
                <input type="range" min={8} max={60} value={box.width} onChange={e => onUpdateMosaicBox(box.id, { width: Number(e.target.value), height: Number(e.target.value) })} className="studio-slider w-full" />
              </label>
              <label className="block">
                <div className="flex justify-between text-[#a1a1aa]"><span>Blur</span><span className="tabular-nums">{box.strength}px</span></div>
                <input type="range" min={6} max={30} value={box.strength} onChange={e => onUpdateMosaicBox(box.id, { strength: Number(e.target.value) })} className="studio-slider w-full" />
              </label>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
