"use client";

import Link from "next/link";
import {
  Activity,
  AudioLines,
  Check,
  Copy,
  Download,
  Film,
  Plus,
  Scissors,
  Sliders,
  Trash2,
  UserCheck
} from "lucide-react";
import { formatTimecode } from "@/lib/timecode";
import type { AudioFingerprint } from "@/lib/audio-intelligence";
import type {
  PodcastCameraProfile,
  PodcastCutItem,
  PodcastSkipRange,
  PodcastSlotNumber,
  SpeakerFaceBox
} from "@/lib/podcast-engine";

export type PodcastDockTab = "cuts" | "faces" | "transcript" | "notes" | "audio";

export type PodcastTranscriptCue = {
  id: string;
  start: number;
  end: number;
  speaker: string;
  text: string;
  words?: Array<{ word: string; start: number; end: number }>;
};

export type PodcastAiShowNotes = {
  provider: string;
  model: string;
  titles: string[];
  summary: string;
  takeaways: string[];
  chapters: Array<{ timeSec: number; title: string }>;
  viralClips: Array<{ start: number; end: number; title: string; hook: string; reason: string }>;
};

export type PodcastAiDockProps = {
  activeTab: PodcastDockTab;
  onTabChange: (tab: PodcastDockTab) => void;
  projectId: string;
  cameras: PodcastCameraProfile[];
  activeCamera: PodcastCameraProfile;
  cuts: PodcastCutItem[];
  onSwitchAndSeek: (slot: PodcastSlotNumber, seekTime: number) => void;
  onLogCut: () => void;
  onChangeCutSlot: (cutId: string, nextSlot: PodcastSlotNumber) => void;
  onDeleteCut: (cutId: string) => void;
  onClearCuts: () => void;
  onCopyChapters: () => void;
  copiedChapters: boolean;
  onDownloadCutSheet: () => void;

  // AI Speaker Face Director
  faceCropMode: "off" | "auto" | "closeup";
  onFaceCropModeChange: (mode: "off" | "auto" | "closeup") => void;
  targetAspect: "16:9" | "9:16";
  onTargetAspectChange: (aspect: "16:9" | "9:16") => void;
  detectedFaces: SpeakerFaceBox[];
  selectedFaceId: string | null;
  onSelectFace: (face: SpeakerFaceBox) => void;
  onRemoveFace: (faceId: string) => void;
  onClearFaces: () => void;
  detectingFaces: boolean;
  onRunAiFaceDetection: () => void;
  onAutoSplitWideShot: () => void;
  pinFaceMode: boolean;
  onTogglePinFaceMode: () => void;
  faceProviderLabel: string;

  // Transcript & Cleanup
  transcript: PodcastTranscriptCue[];
  transcribing: boolean;
  onRunTranscribe: () => void;
  onDeleteTranscriptCue: (cue: PodcastTranscriptCue) => void;
  skipRanges: PodcastSkipRange[];
  skipFillersEnabled: boolean;
  onToggleSkipFillers: (next: boolean) => void;
  pauseThresholdSec: number;
  onPauseThresholdChange: (sec: number) => void;
  captionStyle: "off" | "clean" | "bold" | "yellow" | "red";
  onCaptionStyleChange: (style: "off" | "clean" | "bold" | "yellow" | "red") => void;
  onDownloadSrt: () => void;
  onDownloadVtt: () => void;
  onSeek: (sec: number) => void;

  // AI Show Notes & Viral Clips
  showNotes: PodcastAiShowNotes | null;
  generatingNotes: boolean;
  onGenerateShowNotes: () => void;
  onDownloadShowNotesMd: () => void;
  onDownloadRssXml: () => void;
  onExportViralClip: (clip: { start: number; end: number; title: string }) => void;
  onExportAllViralClips: () => void;
  batchClipStatus: string;
  exportingMp4: boolean;

  // Color & Exposure Match
  matchingColors: boolean;
  onMatchCameraColors: () => void;
  colorMatchCount: number;

  // Audio Lab, Music Bed & Auto-Sync
  musicAssets: Array<{ id: string; name: string }>;
  musicAssetId: string;
  onMusicAssetChange: (id: string) => void;
  musicVolume: number;
  onMusicVolumeChange: (v: number) => void;
  musicDuckEnabled: boolean;
  onToggleMusicDuck: (next: boolean) => void;
  syncingCameras: boolean;
  onAutoSyncCameras: () => void;
  voiceChainEnabled: boolean;
  onToggleVoiceChain: (next: boolean) => void;
  denoiseEnabled: boolean;
  onToggleDenoise: (next: boolean) => void;
  loudnessTarget: -16 | -14 | -19;
  onLoudnessTargetChange: (lufs: -16 | -14 | -19) => void;
  analyzingAudio: boolean;
  onAnalyzeAudio: () => void;
  audioFingerprint: AudioFingerprint | null;
  audioRecommendations: string[];

  // Optional Readiness pills rendered at the bottom of the right inspector
  readinessSection?: React.ReactNode;
};

const TABS: ReadonlyArray<{ id: PodcastDockTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: "cuts", label: "Cuts", icon: Scissors },
  { id: "faces", label: "Faces", icon: UserCheck },
  { id: "transcript", label: "Text", icon: AudioLines },
  { id: "notes", label: "Notes", icon: Sliders },
  { id: "audio", label: "Audio", icon: Activity }
];

export function PodcastAiDock(props: PodcastAiDockProps) {
  const { activeTab, onTabChange } = props;
  const fillerCount = props.skipRanges.filter(s => s.reason === "filler").length;
  const pauseCount = props.skipRanges.filter(s => s.reason === "dead-air").length;
  const totalSkipSec = props.skipRanges.reduce((acc, s) => acc + Math.max(0, s.end - s.start), 0);

  return (
    <aside className="glass-panel flex h-full min-h-0 flex-col overflow-hidden rounded-xl">
      {/* 5-Tab Engineering Switcher */}
      <div className="grid shrink-0 grid-cols-5 gap-0.5 border-b border-white/[0.08] bg-white/[0.025] p-1.5">
        {TABS.map(tab => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onTabChange(tab.id)}
              className={`flex flex-col items-center justify-center gap-0.5 rounded-lg py-1.5 text-[10.5px] font-medium cursor-pointer transition-colors ${
                active ? "bg-[#d11a2a]/24 text-white" : "text-[#a1a1aa] hover:bg-white/[0.05] hover:text-white"
              }`}
            >
              <Icon className={`h-3.5 w-3.5 ${active ? "text-[#ff4d63]" : ""}`} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Panel Body */}
      <div className="flex-1 space-y-2.5 overflow-y-auto p-3">
        {activeTab === "cuts" && (
          <>
            <div className="flex items-center justify-between gap-2 border-b border-white/[0.08] pb-2">
              <div>
                <div className="text-[12.5px] font-semibold text-white">Cut list ({props.cuts.length})</div>
                <p className="text-[10.5px] text-[#a1a1aa]">Click a timestamp to jump &amp; preview</p>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={props.onLogCut}
                  disabled={!props.activeCamera.assetId}
                  className="inline-flex h-7 items-center gap-1 rounded border border-white/[0.11] bg-white/[0.06] px-2 text-[11px] font-medium text-white hover:bg-white/[0.06] disabled:opacity-40 cursor-pointer"
                >
                  <Plus className="h-3 w-3" /> Log cut
                </button>
                {props.cuts.length > 0 && (
                  <button
                    type="button"
                    onClick={props.onClearCuts}
                    title="Clear all cuts"
                    aria-label="Clear all cuts"
                    className="inline-flex h-7 w-7 items-center justify-center rounded border border-white/[0.11] bg-[rgba(18,18,24,0.58)] text-[#a1a1aa] hover:text-[#ff453a] cursor-pointer"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                )}
              </div>
            </div>

            <div className="space-y-1.5 max-h-[390px] overflow-y-auto pr-0.5">
              {props.cuts.length > 0 ? (
                props.cuts.map((cut, idx) => {
                  const camColor = props.cameras.find(c => c.slot === cut.slot)?.color ?? "#64748b";
                  return (
                    <div
                      key={cut.id}
                      className="flex items-center justify-between gap-2 rounded border border-white/[0.11] bg-[rgba(18,18,24,0.58)] px-2.5 py-1.5"
                      style={{ borderLeftWidth: 3, borderLeftColor: camColor }}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span className="tabular-nums text-[10px] text-[#a1a1aa]">
                            {String(idx + 1).padStart(2, "0")}
                          </span>
                          <select
                            value={cut.slot}
                            onChange={e => props.onChangeCutSlot(cut.id, Number(e.target.value) as PodcastSlotNumber)}
                            className="h-6 rounded border border-white/[0.11] bg-[rgba(18,18,24,0.58)] px-1.5 text-[11px] text-white"
                          >
                            {props.cameras.map(c => (
                              <option key={c.slot} value={c.slot}>
                                {c.label}
                              </option>
                            ))}
                          </select>
                          {cut.auto && (
                            <span className="rounded bg-white/[0.06] px-1 py-0.5 text-[9px] font-medium text-[#a1a1aa]">
                              {cut.reason === "crosstalk" ? "WIDE" : "AUTO"}
                            </span>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => props.onSwitchAndSeek(cut.slot, cut.start)}
                          className="mt-0.5 tabular-nums text-[10.5px] text-[#a1a1aa] hover:text-white cursor-pointer"
                        >
                          {formatTimecode(cut.start, 30)} → {formatTimecode(cut.end, 30)}
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => props.onDeleteCut(cut.id)}
                        aria-label="Delete cut"
                        className="text-[#71717a] hover:text-[#ff453a] cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  );
                })
              ) : (
                <div className="rounded border border-dashed border-white/[0.11] bg-[rgba(18,18,24,0.58)] p-4 text-center text-[11.5px] text-[#a1a1aa]">
                  Click <strong>Auto-Switch</strong> to cut between cameras by speaker voice, or press{" "}
                  <strong>1–4</strong> while playing.
                </div>
              )}
            </div>

            <div className="space-y-1.5 border-t border-white/[0.08] pt-2.5">
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  disabled={props.cuts.length === 0}
                  onClick={props.onCopyChapters}
                  className="inline-flex h-7 items-center justify-center gap-1 rounded border border-white/[0.11] bg-white/[0.06] text-[11px] font-medium text-[#f5f5f7] hover:text-white disabled:opacity-40 cursor-pointer"
                >
                  {props.copiedChapters ? <Check className="h-3 w-3 text-[#f5f5f7]" /> : <Copy className="h-3 w-3" />}
                  {props.copiedChapters ? "Copied!" : "Copy Chapters"}
                </button>
                <button
                  type="button"
                  disabled={props.cuts.length === 0}
                  onClick={props.onDownloadCutSheet}
                  className="inline-flex h-7 items-center justify-center gap-1 rounded border border-white/[0.11] bg-white/[0.06] text-[11px] font-medium text-[#f5f5f7] hover:text-white disabled:opacity-40 cursor-pointer"
                >
                  <Download className="h-3 w-3" /> Cut Sheet
                </button>
              </div>
              {props.projectId && (
                <Link
                  href={`/editor/${props.projectId}`}
                  className="flex h-8 w-full items-center justify-center gap-1.5 rounded border border-white/[0.11] bg-white/[0.06] text-[11.5px] font-medium text-[#f5f5f7] hover:text-white"
                >
                  <Film className="h-3.5 w-3.5" />
                  Open timeline in Editor
                </Link>
              )}
            </div>
          </>
        )}

        {activeTab === "faces" && (
          <div className="space-y-2.5">
            <div className="rounded border border-white/[0.11] bg-[rgba(18,18,24,0.58)] p-2.5 space-y-1">
              <div className="flex items-center justify-between text-[12px] font-semibold text-white">
                <span>Speaker Framing</span>
                {props.faceProviderLabel && (
                  <span className="rounded bg-[rgba(18,18,24,0.58)] px-1.5 py-0.5 text-[9px] text-[#a1a1aa]">
                    {props.faceProviderLabel}
                  </span>
                )}
              </div>
              <p className="text-[10.5px] leading-relaxed text-[#a1a1aa]">
                Automatically finds every speaker&apos;s face and zooms in to show{" "}
                <strong className="text-white">only the speaking person&apos;s face</strong> — even from a single wide-angle podcast camera.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                disabled={props.detectingFaces || !props.activeCamera.assetId}
                onClick={props.onRunAiFaceDetection}
                className="inline-flex h-8 items-center justify-center gap-1.5 rounded bg-[#d11a2a] px-2 text-[11px] font-semibold text-white hover:bg-[#d11a2a] disabled:opacity-40 cursor-pointer"
              >
                <UserCheck className="h-3.5 w-3.5" />
                {props.detectingFaces ? "Scanning…" : "Detect Faces"}
              </button>
              <button
                type="button"
                disabled={!props.activeCamera.assetId}
                onClick={props.onTogglePinFaceMode}
                className={`inline-flex h-8 items-center justify-center gap-1.5 rounded border px-2 text-[11px] font-medium cursor-pointer disabled:opacity-40 ${
                  props.pinFaceMode
                    ? "border-white/[0.16] bg-[rgba(18,18,24,0.58)] text-[#f5f5f7]"
                    : "border-white/[0.11] bg-white/[0.06] text-[#f5f5f7] hover:text-white"
                }`}
              >
                <UserCheck className="h-3.5 w-3.5" />
                {props.pinFaceMode ? "Click Face Now…" : "Pin Face Manually"}
              </button>
            </div>
            {props.detectedFaces.length > 0 && (
              <button
                type="button"
                onClick={props.onAutoSplitWideShot}
                className="inline-flex h-7 w-full items-center justify-center gap-1.5 rounded border border-white/[0.11] bg-[rgba(18,18,24,0.58)] px-2 text-[11px] font-semibold text-[#f5f5f7] hover:bg-white/[0.06] cursor-pointer"
              >
                <Scissors className="h-3 w-3" /> Auto-Split Wide Shot by Speaker Faces
              </button>
            )}
            <button
              type="button"
              disabled={props.matchingColors}
              onClick={props.onMatchCameraColors}
              className="inline-flex h-7 w-full items-center justify-center gap-1.5 rounded border border-white/[0.11] bg-[rgba(18,18,24,0.58)] px-2 text-[11px] font-medium text-[#f5f5f7] hover:text-white disabled:opacity-40 cursor-pointer"
            >
              <Sliders className="h-3 w-3" />
              {props.matchingColors
                ? "Matching camera exposure & color…"
                : props.colorMatchCount > 0
                  ? `Camera Colors Matched (${props.colorMatchCount})`
                  : "Match Camera Colors (CAM A Ref)"}
            </button>

            <div className="grid grid-cols-2 gap-2">
              <label className="block space-y-1">
                <span className="text-[10.5px] text-[#a1a1aa]">Face-Only Crop</span>
                <select
                  value={props.faceCropMode}
                  onChange={e => props.onFaceCropModeChange(e.target.value as "off" | "auto" | "closeup")}
                  className="h-7 w-full rounded border border-white/[0.11] bg-[rgba(18,18,24,0.58)] px-2 text-[11px] text-white"
                >
                  <option value="off">Full Frame (Off)</option>
                  <option value="auto">Auto Face Focus</option>
                  <option value="closeup">Strict Close-Up</option>
                </select>
              </label>
              <label className="block space-y-1">
                <span className="text-[10.5px] text-[#a1a1aa]">Output Aspect</span>
                <select
                  value={props.targetAspect}
                  onChange={e => props.onTargetAspectChange(e.target.value as "16:9" | "9:16")}
                  className="h-7 w-full rounded border border-white/[0.11] bg-[rgba(18,18,24,0.58)] px-2 text-[11px] text-white"
                >
                  <option value="16:9">16:9 YouTube</option>
                  <option value="9:16">9:16 Shorts / Reels</option>
                </select>
              </label>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-medium text-[#f5f5f7]">
                  Detected speaker faces ({props.detectedFaces.length})
                </span>
                {props.detectedFaces.length > 0 && (
                  <button
                    type="button"
                    onClick={props.onClearFaces}
                    className="text-[10.5px] text-[#a1a1aa] hover:text-[#ff453a] cursor-pointer"
                  >
                    Clear
                  </button>
                )}
              </div>

              {props.detectedFaces.length > 0 ? (
                <div className="space-y-1 max-h-[280px] overflow-y-auto pr-0.5">
                  {props.detectedFaces.map(face => {
                    const selected = props.selectedFaceId === face.id;
                    return (
                      <div
                        key={face.id}
                        className={`flex items-center justify-between gap-2 rounded border px-2.5 py-1.5 ${
                          selected
                            ? "border-[#ff3746]/45 bg-[rgba(18,18,24,0.58)]"
                            : "border-white/[0.11] bg-[rgba(18,18,24,0.58)] hover:border-white/[0.16]"
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => props.onSelectFace(face)}
                          className="min-w-0 flex-1 text-left cursor-pointer"
                        >
                          <div className="flex items-center gap-1.5 text-[11.5px] font-medium text-white">
                            <span className="truncate">{face.label}</span>
                            <span className="rounded bg-[rgba(18,18,24,0.58)] px-1 py-0.5 tabular-nums text-[9px] text-[#f5f5f7]">
                              {Math.round(face.speakingScore * 100)}% active
                            </span>
                          </div>
                          <div className="tabular-nums text-[10px] text-[#a1a1aa]">
                            Face X:{Math.round(face.cx * 100)}% · Y:{Math.round(face.cy * 100)}%
                            {typeof face.timeSec === "number" ? ` · @ ${formatTimecode(face.timeSec, 30)}` : ""}
                          </div>
                        </button>
                        <button
                          type="button"
                          onClick={() => props.onRemoveFace(face.id)}
                          aria-label={`Remove ${face.label}`}
                          className="text-[#71717a] hover:text-[#ff453a] cursor-pointer"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="rounded border border-dashed border-white/[0.11] bg-[rgba(18,18,24,0.58)] p-4 text-center text-[11px] text-[#a1a1aa]">
                  Click <strong>Detect Faces</strong> to scan the active video with Face Detection, or click{" "}
                  <strong>Pin Face Manually</strong> and tap a person&apos;s face directly on the monitor.
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === "transcript" && (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                disabled={props.transcribing || !props.activeCamera.assetId}
                onClick={props.onRunTranscribe}
                className="inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded bg-white/[0.06] px-3 text-[11.5px] font-semibold text-white hover:bg-white/[0.06] disabled:opacity-40 cursor-pointer"
              >
                <AudioLines className="h-3.5 w-3.5" />
                {props.transcribing ? "Transcribing…" : "Transcribe Episode"}
              </button>
              <select
                value={props.pauseThresholdSec}
                onChange={e => props.onPauseThresholdChange(Number(e.target.value))}
                aria-label="Dead air threshold"
                className="h-8 rounded border border-white/[0.11] bg-[rgba(18,18,24,0.58)] px-2 text-[11px] text-white"
              >
                <option value={0.6}>Pause &gt; 0.6s</option>
                <option value={0.85}>Pause &gt; 0.85s</option>
                <option value={1.2}>Pause &gt; 1.2s</option>
                <option value={2}>Pause &gt; 2.0s</option>
              </select>
            </div>

            {props.skipRanges.length > 0 && (
              <div className="rounded border border-white/[0.11] bg-[rgba(18,18,24,0.58)] p-2.5 space-y-2">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-[#f5f5f7] font-medium">
                    {fillerCount} fillers · {pauseCount} pauses ({totalSkipSec.toFixed(1)}s cut)
                  </span>
                </div>
                <label className="flex items-center gap-2 text-[11px] text-[#f5f5f7] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={props.skipFillersEnabled}
                    onChange={e => props.onToggleSkipFillers(e.target.checked)}
                    className="accent-[#d11a2a]"
                  />
                  Auto-skip fillers &amp; dead air on playback &amp; export
                </label>
              </div>
            )}

            {props.transcript.length > 0 && (
              <div className="grid grid-cols-[1fr_auto_auto] gap-1.5 items-center">
                <select
                  value={props.captionStyle}
                  onChange={e => props.onCaptionStyleChange(e.target.value as "off" | "clean" | "bold" | "yellow" | "red")}
                  aria-label="Live caption style"
                  className="h-7 rounded border border-white/[0.11] bg-[rgba(18,18,24,0.58)] px-2 text-[11px] text-white"
                >
                  <option value="off">Captions: Off</option>
                  <option value="clean">Captions: Clean</option>
                  <option value="bold">Captions: Bold Karaoke</option>
                  <option value="yellow">Captions: Yellow Punch</option>
                  <option value="red">Captions: Red Pop</option>
                </select>
                <button
                  type="button"
                  onClick={props.onDownloadSrt}
                  className="h-7 rounded border border-white/[0.11] bg-white/[0.06] px-2 text-[10.5px] font-medium text-[#f5f5f7] hover:text-white cursor-pointer"
                >
                  .SRT
                </button>
                <button
                  type="button"
                  onClick={props.onDownloadVtt}
                  className="h-7 rounded border border-white/[0.11] bg-white/[0.06] px-2 text-[10.5px] font-medium text-[#f5f5f7] hover:text-white cursor-pointer"
                >
                  .VTT
                </button>
              </div>
            )}

            <div className="space-y-1.5 max-h-[380px] overflow-y-auto pr-0.5">
              {props.transcript.length > 0 ? (
                props.transcript.map(cue => (
                  <div
                    key={cue.id}
                    className="flex items-start gap-1.5 rounded border border-white/[0.11] bg-[rgba(18,18,24,0.58)] px-2.5 py-2 hover:border-white/[0.16]"
                  >
                    <button
                      type="button"
                      onClick={() => props.onSeek(cue.start)}
                      className="min-w-0 flex-1 text-left cursor-pointer"
                    >
                      <div className="mb-0.5 flex items-center justify-between text-[10px] text-[#a1a1aa]">
                        <span className="tabular-nums">{formatTimecode(cue.start, 30)}</span>
                        {cue.speaker && <span className="font-medium text-[#a1a1aa]">{cue.speaker}</span>}
                      </div>
                      <p className="text-[11.5px] leading-snug text-[#f5f5f7]">{cue.text}</p>
                    </button>
                    <button
                      type="button"
                      onClick={() => props.onDeleteTranscriptCue(cue)}
                      title="Delete sentence & cut from video"
                      aria-label="Delete sentence and cut video"
                      className="mt-0.5 shrink-0 rounded p-1 text-[#71717a] hover:bg-[rgba(18,18,24,0.58)] hover:text-[#ff453a] cursor-pointer"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                ))
              ) : (
                <div className="rounded border border-dashed border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-4 text-center text-[11px] text-[#a1a1aa]">
                  Transcribe your episode to edit by text, strip{" "}
                  <strong>um/uh/dead air</strong>, and draft structured Show Notes.
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === "notes" && (
          <div className="space-y-2.5">
            <button
              type="button"
              disabled={props.generatingNotes || props.transcript.length === 0}
              onClick={props.onGenerateShowNotes}
              className="inline-flex h-8 w-full items-center justify-center gap-1.5 rounded bg-[#d11a2a] px-3 text-[11.5px] font-semibold text-white hover:bg-[#d11a2a] disabled:opacity-40 cursor-pointer"
            >
              <Sliders className="h-3.5 w-3.5" />
              {props.generatingNotes ? "Drafting Notes & Clips…" : "Draft Titles, Notes & Highlight Clips"}
            </button>

            {props.showNotes ? (
              <div className="space-y-3 text-[11.5px]">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] text-[#a1a1aa]">
                    {props.showNotes.provider} · {props.showNotes.model}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={props.onDownloadShowNotesMd}
                      className="inline-flex h-6 items-center gap-1 rounded border border-white/[0.11] bg-white/[0.06] px-2 text-[10px] font-medium text-[#f5f5f7] hover:text-white cursor-pointer"
                    >
                      <Download className="h-2.5 w-2.5" /> .MD
                    </button>
                    <button
                      type="button"
                      onClick={props.onDownloadRssXml}
                      className="inline-flex h-6 items-center gap-1 rounded border border-white/[0.11] bg-white/[0.06] px-2 text-[10px] font-medium text-[#f5f5f7] hover:text-white cursor-pointer"
                    >
                      <Download className="h-2.5 w-2.5" /> RSS
                    </button>
                  </div>
                </div>

                {props.showNotes.titles.length > 0 && (
                  <div className="space-y-1">
                    <div className="text-[11px] font-semibold text-white">Title Ideas</div>
                    <ul className="space-y-1">
                      {props.showNotes.titles.map((t, i) => (
                        <li key={i} className="rounded border border-white/[0.11] bg-[rgba(18,18,24,0.58)] px-2 py-1 text-[#f5f5f7]">
                          {t}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {props.showNotes.summary && (
                  <div className="space-y-1">
                    <div className="text-[11px] font-semibold text-white">Episode Summary</div>
                    <p className="rounded border border-white/[0.11] bg-[rgba(18,18,24,0.58)] p-2 text-[#f5f5f7] leading-relaxed">
                      {props.showNotes.summary}
                    </p>
                  </div>
                )}

                {props.showNotes.viralClips.length > 0 && (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold text-white">Highlight Clip Moments</span>
                      <div className="flex items-center gap-2">
                        {props.showNotes.viralClips.length > 1 && (
                          <button
                            type="button"
                            disabled={props.exportingMp4}
                            onClick={props.onExportAllViralClips}
                            className="inline-flex h-6 items-center gap-1 rounded bg-white/[0.06] px-2 text-[10px] font-semibold text-white hover:bg-white/[0.06] disabled:opacity-40 cursor-pointer"
                          >
                            <Download className="h-2.5 w-2.5" /> Export All ({props.showNotes.viralClips.length})
                          </button>
                        )}
                        <Link href="/shorts" className="text-[10.5px] text-[#f5f5f7] hover:underline">
                          Shorts →
                        </Link>
                      </div>
                    </div>
                    {props.batchClipStatus && (
                      <div className="rounded bg-[rgba(18,18,24,0.58)] border border-white/[0.11] px-2 py-1 text-[10.5px] text-[#f5f5f7]">
                        {props.batchClipStatus}
                      </div>
                    )}
                    {props.showNotes.viralClips.map((clip, i) => (
                      <div key={i} className="rounded border border-white/[0.11] bg-[rgba(18,18,24,0.58)] p-2 space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-white">{clip.title}</span>
                          <button
                            type="button"
                            onClick={() => props.onSeek(clip.start)}
                            className="shrink-0 rounded bg-white/[0.06] px-1.5 py-0.5 tabular-nums text-[9.5px] font-semibold text-white cursor-pointer"
                          >
                            {formatTimecode(clip.start, 30)}
                          </button>
                        </div>
                        {clip.hook && <div className="text-[10.5px] text-[#f5f5f7]">&ldquo;{clip.hook}&rdquo;</div>}
                        {clip.reason && <div className="text-[10px] text-[#a1a1aa]">{clip.reason}</div>}
                        <div className="flex items-center justify-between gap-2 pt-0.5">
                          <span className="tabular-nums text-[9.5px] text-[#a1a1aa]">
                            {formatTimecode(clip.start, 30)} → {formatTimecode(clip.end, 30)} ({Math.round(clip.end - clip.start)}s)
                          </span>
                          <button
                            type="button"
                            disabled={props.exportingMp4}
                            onClick={() => props.onExportViralClip(clip)}
                            className="inline-flex h-6 items-center gap-1 rounded bg-white/[0.06] px-2 text-[10px] font-semibold text-white hover:bg-white/[0.06] disabled:opacity-40 cursor-pointer"
                          >
                            <Download className="h-2.5 w-2.5" /> Export 9:16 Clip
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {props.showNotes.takeaways.length > 0 && (
                  <div className="space-y-1">
                    <div className="text-[11px] font-semibold text-white">Key Takeaways</div>
                    <ul className="list-disc space-y-1 pl-4 text-[#f5f5f7]">
                      {props.showNotes.takeaways.map((item, i) => (
                        <li key={i}>{item}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            ) : (
              <div className="rounded border border-dashed border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-4 text-center text-[11px] text-[#a1a1aa]">
                {props.transcript.length === 0
                  ? "First transcribe your episode in the Text tab to draft titles, summaries, chapters, and highlight clip picks."
                  : "Transcript ready — click above to draft titles, summary, takeaways, and highlight clip picks."}
              </div>
            )}
          </div>
        )}

        {activeTab === "audio" && (
          <div className="space-y-2.5">
            <div className="rounded border border-white/[0.11] bg-[rgba(18,18,24,0.58)] p-2.5 space-y-2">
              <div className="text-[11.5px] font-semibold text-white">Background Music Bed &amp; Auto-Ducking</div>
              <select
                value={props.musicAssetId}
                onChange={e => props.onMusicAssetChange(e.target.value)}
                aria-label="Background music track"
                className="h-7 w-full rounded border border-white/[0.11] bg-[rgba(18,18,24,0.58)] px-2 text-[11px] text-white"
              >
                <option value="">No music bed</option>
                {props.musicAssets.map(a => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </select>
              {props.musicAssetId && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[10.5px] text-[#f5f5f7]">
                    <span>Music level</span>
                    <span className="tabular-nums">{Math.round(props.musicVolume * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0.05}
                    max={0.6}
                    step={0.01}
                    value={props.musicVolume}
                    onChange={e => props.onMusicVolumeChange(Number(e.target.value))}
                    className="h-1.5 w-full accent-[#a1a1aa] cursor-pointer"
                  />
                  <label className="flex items-center gap-2 text-[11px] text-[#f5f5f7] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={props.musicDuckEnabled}
                      onChange={e => props.onToggleMusicDuck(e.target.checked)}
                      className="accent-[#a1a1aa]"
                    />
                    Auto-duck under voices (sidechaincompress)
                  </label>
                </div>
              )}
              {props.musicAssets.length === 0 && (
                <p className="text-[10px] text-[#a1a1aa]">Upload an MP3/WAV track in Media Library to add a music bed.</p>
              )}
            </div>

            <div className="rounded border border-white/[0.11] bg-[rgba(18,18,24,0.58)] p-2.5 space-y-2">
              <div className="text-[11.5px] font-semibold text-white">Cross-Camera Waveform Auto-Sync</div>
              <p className="text-[10.5px] text-[#a1a1aa]">
                Aligns 2+ camera angles automatically using normalized audio cross-correlation and fills each camera&apos;s sync offset (ms).
              </p>
              <button
                type="button"
                disabled={props.syncingCameras}
                onClick={props.onAutoSyncCameras}
                className="inline-flex h-8 w-full items-center justify-center gap-1.5 rounded bg-white/[0.06] px-3 text-[11.5px] font-semibold text-white hover:bg-white/[0.06] disabled:opacity-40 cursor-pointer"
              >
                <Activity className="h-3.5 w-3.5" />
                {props.syncingCameras ? "Aligning waveforms…" : "Auto-Sync Cameras"}
              </button>
            </div>

            <div className="rounded border border-white/[0.11] bg-[rgba(18,18,24,0.58)] p-2.5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11.5px] font-semibold text-white">Broadcast Voice Chain</span>
                <label className="inline-flex items-center gap-1.5 text-[11px] text-[#f5f5f7] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={props.voiceChainEnabled}
                    onChange={e => props.onToggleVoiceChain(e.target.checked)}
                    className="accent-[#d11a2a]"
                  />
                  {props.voiceChainEnabled ? "Active" : "Off"}
                </label>
              </div>
              <p className="text-[10.5px] text-[#a1a1aa]">
                80 Hz rumble filter · +2.5 dB presence EQ (3.5 kHz) · 4:1 vocal leveler compressor.
              </p>
              <label className="flex items-center gap-2 text-[11px] text-[#f5f5f7] cursor-pointer">
                <input
                  type="checkbox"
                  checked={props.denoiseEnabled}
                  onChange={e => props.onToggleDenoise(e.target.checked)}
                  className="accent-[#a1a1aa]"
                />
                FFmpeg Denoiser (afftdn hiss / fan cut on export)
              </label>
              <label className="block space-y-1">
                <span className="text-[10.5px] text-[#a1a1aa]">Loudness target</span>
                <select
                  value={props.loudnessTarget}
                  onChange={e => props.onLoudnessTargetChange(Number(e.target.value) as -16 | -14 | -19)}
                  className="h-7 w-full rounded border border-white/[0.11] bg-[rgba(18,18,24,0.58)] px-2 text-[11px] text-white"
                >
                  <option value={-16}>-16 LUFS · Stereo Podcast (Apple/Spotify)</option>
                  <option value={-14}>-14 LUFS · YouTube Video Podcast</option>
                  <option value={-19}>-19 LUFS · Mono Voice Broadcast</option>
                </select>
              </label>
            </div>

            <div className="rounded border border-white/[0.11] bg-[rgba(18,18,24,0.58)] p-2.5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11.5px] font-semibold text-white">Audio Diagnostics</span>
                <button
                  type="button"
                  disabled={props.analyzingAudio || !props.activeCamera.assetId}
                  onClick={props.onAnalyzeAudio}
                  className="rounded border border-white/[0.11] bg-white/[0.06] px-2 py-1 text-[10.5px] font-medium text-white hover:bg-white/[0.06] disabled:opacity-40 cursor-pointer"
                >
                  {props.analyzingAudio ? "Checking…" : "Run Check"}
                </button>
              </div>

              {props.audioFingerprint ? (
                <div className="space-y-2">
                  <div className="grid grid-cols-2 gap-1.5 text-[10.5px]">
                    <div className="rounded bg-[rgba(18,18,24,0.58)] p-1.5">
                      <div className="text-[#a1a1aa]">Peak</div>
                      <div className="tabular-nums font-semibold text-white">{props.audioFingerprint.peakDbfs.toFixed(1)} dBFS</div>
                    </div>
                    <div className="rounded bg-[rgba(18,18,24,0.58)] p-1.5">
                      <div className="text-[#a1a1aa]">Avg RMS</div>
                      <div className="tabular-nums font-semibold text-white">{props.audioFingerprint.rmsDbfs.toFixed(1)} dBFS</div>
                    </div>
                    <div className="rounded bg-[rgba(18,18,24,0.58)] p-1.5">
                      <div className="text-[#a1a1aa]">Silence</div>
                      <div className="tabular-nums font-semibold text-white">{Math.round(props.audioFingerprint.silenceRatio * 100)}%</div>
                    </div>
                    <div className="rounded bg-[rgba(18,18,24,0.58)] p-1.5">
                      <div className="text-[#a1a1aa]">Crest</div>
                      <div className="tabular-nums font-semibold text-white">{props.audioFingerprint.crestFactorDb.toFixed(1)} dB</div>
                    </div>
                  </div>
                  <ul className="space-y-1 text-[10.5px] text-[#f5f5f7]">
                    {props.audioRecommendations.map((note, idx) => (
                      <li key={idx} className="rounded bg-[rgba(18,18,24,0.58)] px-2 py-1">
                        {note}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : (
                <p className="text-[10.5px] text-[#a1a1aa]">
                  Inspects peak headroom, clipping, DC offset, silence ratio, and stereo correlation before publishing.
                </p>
              )}
            </div>
          </div>
        )}
      </div>
      {props.readinessSection && (
        <div className="shrink-0 border-t border-white/[0.08] bg-white/[0.02] p-3">
          {props.readinessSection}
        </div>
      )}
    </aside>
  );
}
