"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeftRight,
  ArrowRightToLine,
  AudioWaveform,
  Bookmark,
  Camera,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ClipboardCopy,
  ClipboardPaste,
  Copy,
  CopyPlus,
  Diamond,
  Eye,
  EyeOff,
  Film,
  Flag,
  Gauge,
  Hand,
  Image as ImageIcon,
  Layers,
  Link2,
  Lock,
  Magnet,
  Mic,
  MousePointer2,
  MoveHorizontal,
  Play,
  Plus,
  Redo2,
  RefreshCw,
  Repeat,
  RotateCcw,
  Scissors,
  SlidersHorizontal,
  Trash2,
  Type,
  Undo2,
  Unlock,
  Volume2,
  VolumeX,
  X,
  ZoomIn,
  ZoomOut
} from "lucide-react";
import { DRIX_TRANSITIONS, type TransitionCategory } from "@/lib/drix-engine";
import { TransitionLivePreview } from "@/components/drix-transition-preview";
import {
  computeMagneticSnap,
  getAssetFilmstripSlice,
  getClipSequenceLength,
  selectTrackForward
} from "@/lib/drix-pro-nle";
import { formatDuration, formatTimecode } from "@/lib/timecode";
import type {
  AudioTrackClip,
  CaptionCue,
  ClipLabelColor,
  OverlayLayer,
  TextLayer,
  TimelineMarker,
  TransitionKind
} from "@/lib/types";

export type ProTimelineTool =
  | "select"
  | "track-forward"
  | "ripple"
  | "roll"
  | "rate-stretch"
  | "razor"
  | "slip"
  | "text"
  | "hand";

export type ProTimelineVideoClip = {
  id: string;
  assetId: string;
  trackId: "V1" | "V2" | "V3";
  startTime: number;
  name: string;
  url: string;
  trimStart: number;
  trimEnd: number;
  duration: number;
  speed: number;
  reversed: boolean;
  transitionIn: TransitionKind;
  transitionDuration: number;
  matteColor?: string;
  labelColor?: ClipLabelColor;
  disabled?: boolean;
  transform: {
    opacity: number;
  };
  keyframes: {
    points?: Array<{ id: string; time: number; scale: number }>;
  };
  audio: {
    volume: number;
    muted: boolean;
    fadeIn?: number;
    fadeOut?: number;
  };
};

export type ProTimelineAssetOption = {
  id: string;
  name: string;
  type: "video" | "audio" | "image" | "other";
  url: string | null;
};

export type ProTimelineTrackState = {
  v3Visible: boolean;
  v3Locked: boolean;
  v2Visible: boolean;
  v2Locked: boolean;
  v1Visible: boolean;
  v1Locked: boolean;
  a1Muted: boolean;
  a2Muted: boolean;
  a3Muted: boolean;
  a1Solo: boolean;
  a2Solo: boolean;
  a3Solo: boolean;
  ccVisible: boolean;
  g1Visible: boolean;
  g1Locked: boolean;
};

type ContextMenuTarget =
  | { kind: "video"; clipId: string; timeSec: number; x: number; y: number }
  | { kind: "multi-video"; clipIds: string[]; x: number; y: number }
  | { kind: "audio"; trackId: string; x: number; y: number }
  | { kind: "caption"; cueId: string; x: number; y: number }
  | { kind: "text"; textId: string; x: number; y: number }
  | { kind: "marker"; markerId: string; x: number; y: number }
  | { kind: "overlay"; x: number; y: number }
  | { kind: "empty"; timeSec: number; x: number; y: number };

type DragSession =
  | {
      kind: "video-move";
      clipId: string;
      groupIds: string[];
      startClientX: number;
      startClientY: number;
      lastDeltaSec: number;
      origStart: number;
      origTrack: "V1" | "V2" | "V3";
      clipLen: number;
    }
  | {
      kind: "video-trim";
      clipId: string;
      edge: "trimStart" | "trimEnd";
      mode: "normal" | "ripple" | "roll" | "rate-stretch";
      adjacentClipId?: string;
      startClientX: number;
      lastClientX: number;
      origTrimStart: number;
      origTrimEnd: number;
      origStartTime: number;
      origClipLen: number;
      duration: number;
      speed: number;
    }
  | {
      kind: "video-slip";
      clipId: string;
      lastClientX: number;
      speed: number;
    }
  | {
      kind: "video-opacity";
      clipId: string;
      startClientY: number;
      origOpacity: number;
    }
  | {
      kind: "a1-gain";
      clipId: string;
      startClientY: number;
      origVolume: number;
    }
  | {
      kind: "a1-fade";
      clipId: string;
      edge: "fadeIn" | "fadeOut";
      startClientX: number;
      origFade: number;
    }
  | {
      kind: "audio-move";
      audioId: string;
      startClientX: number;
      origStart: number;
      origLane: "A2" | "A3";
    }
  | {
      kind: "audio-trim";
      audioId: string;
      startClientX: number;
      origDur: number;
    }
  | {
      kind: "audio-gain";
      audioId: string;
      startClientY: number;
      origVolume: number;
    }
  | {
      kind: "audio-fade";
      audioId: string;
      edge: "fadeIn" | "fadeOut";
      startClientX: number;
      origFade: number;
    }
  | {
      kind: "caption-move";
      cueId: string;
      startClientX: number;
      origStart: number;
      origEnd: number;
    }
  | {
      kind: "caption-trim";
      cueId: string;
      edge: "start" | "end";
      startClientX: number;
      origStart: number;
      origEnd: number;
    }
  | {
      kind: "text-move";
      textId: string;
      startClientX: number;
      origStart: number;
      origEnd: number;
    }
  | {
      kind: "text-trim";
      textId: string;
      edge: "start" | "end";
      startClientX: number;
      origStart: number;
      origEnd: number;
    }
  | {
      kind: "overlay-move";
      startClientX: number;
      origStart: number;
      origEnd: number;
    }
  | {
      kind: "marker-move";
      markerId: string;
      startClientX: number;
      origTime: number;
    }
  | {
      kind: "work-range";
      edge: "start" | "end";
      startClientX: number;
      origStart: number;
      origEnd: number;
    }
  | {
      kind: "marquee";
      startX: number;
      startY: number;
      currX: number;
      currY: number;
    }
  | {
      kind: "hand-pan";
      startClientX: number;
      startClientY: number;
      origScrollLeft: number;
      origScrollTop: number;
    };

const LABEL_SWATCHES: Array<{
  id: ClipLabelColor;
  label: string;
  headerBg: string;
  border: string;
  dot: string;
}> = [
  { id: "graphite", label: "Graphite", headerBg: "#171717", border: "#2f2f2f", dot: "#737373" },
  { id: "crimson", label: "Crimson", headerBg: "#2e0d12", border: "#8f1f2a", dot: "#ed1c2b" },
  { id: "amber", label: "Amber", headerBg: "#2a1f0a", border: "#855814", dot: "#f59e0b" },
  { id: "emerald", label: "Emerald", headerBg: "#0a251a", border: "#1a6b4a", dot: "#22c55e" },
  { id: "teal", label: "Teal", headerBg: "#0b2426", border: "#1b676e", dot: "#14b8a6" },
  { id: "steel", label: "Steel", headerBg: "#1c1f22", border: "#485159", dot: "#9ca3af" },
  { id: "sand", label: "Sand", headerBg: "#262119", border: "#736348", dot: "#d6b888" },
  { id: "rose", label: "Rose", headerBg: "#2a121b", border: "#852d4e", dot: "#fb7185" }
];

const SPEED_PRESETS = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 2, 4] as const;

const TOOL_BUTTONS: Array<{
  id: ProTimelineTool;
  keyCap: string;
  label: string;
  desc: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: "select", keyCap: "V", label: "Select", desc: "Select, grab, drag, swap, or marquee box (V)", icon: MousePointer2 },
  { id: "track-forward", keyCap: "A", label: "Track Forward", desc: "Select clip & all clips to its right (A)", icon: ArrowRightToLine },
  { id: "ripple", keyCap: "B", label: "Ripple Edit", desc: "Trim edges and auto-shift downstream clips (B)", icon: MoveHorizontal },
  { id: "roll", keyCap: "N", label: "Roll Edit", desc: "Roll shared cut point between adjacent clips (N)", icon: ArrowLeftRight },
  { id: "rate-stretch", keyCap: "R", label: "Rate Stretch", desc: "Drag clip edge to stretch or compress speed (R)", icon: Gauge },
  { id: "razor", keyCap: "C", label: "Razor Blade", desc: "Click clip to cut at exact cursor · Shift+Click cuts all tracks (C)", icon: Scissors },
  { id: "slip", keyCap: "Y", label: "Slip Source", desc: "Drag inside clip to slip source In/Out without moving clip (Y)", icon: SlidersHorizontal },
  { id: "text", keyCap: "T", label: "Text / Sub", desc: "Click G1 or C1 lane to drop title or caption at cursor (T)", icon: Type },
  { id: "hand", keyCap: "H", label: "Hand Pan", desc: "Drag to smoothly pan across zoomed timeline (H)", icon: Hand }
];

export function DrixProTimeline({
  projectName,
  status,
  fps,
  clips,
  selectedId,
  selectedClipIds,
  selectedAudioId,
  selectedCaptionId,
  musicTracks,
  captions,
  textLayers,
  markers,
  detectedBeats,
  workRange,
  activeOverlay,
  assets,
  waveformCache,
  assetThumbCache,
  trackState,
  sequenceTime,
  sequenceDuration,
  clipTime,
  playing,
  masterMuted,
  loopEnabled,
  activeTool,
  snapEnabled,
  magneticMode,
  linkedSelection,
  timelineZoom,
  timelineHeight,
  canUndo,
  canRedo,
  hasCopiedClip,
  analyzingAudio,
  hasCover,
  onSelectClip,
  onSelectClips,
  onSelectAudio,
  onSelectCaption,
  onSetActiveTool,
  onToggleSnap,
  onToggleMagneticMode,
  onToggleLinkedSelection,
  onToggleLoop,
  onSetZoom,
  onSetHeight,
  onSeek,
  onUndo,
  onRedo,
  onToggleTrackState,
  onSplitAtPlayhead,
  onSplitClipAt,
  onSplitAllAt,
  onSplitAllTracks,
  onRippleTrimStart,
  onRippleTrimEnd,
  onRippleTrimClip,
  onRollEdit,
  onSlipClip,
  onRateStretchClip,
  onDuplicateClip,
  onDeleteClip,
  onRippleDeleteClip,
  onDeleteSelectedGroup,
  onMoveSelectedGroup,
  onCloseAllGaps,
  onMoveClip,
  onTrimClip,
  onSwapClips,
  onReorderClipDirection,
  onReplaceClipMedia,
  onSetClipTransition,
  onPreviewTransitionCut,
  onApplyTransitionToAll,
  onSetClipSpeed,
  onSetClipLabelColor,
  onToggleClipDisabled,
  onSetClipAudioVolume,
  onSetClipAudioFade,
  onSetClipOpacity,
  onToggleClipMute,
  onToggleClipReverse,
  onExtractAudioToA2,
  onCopyClipAttributes,
  onOpenCopyPasteModal,
  onUpdateAudioTrack,
  onDeleteAudioTrack,
  onDuplicateAudioTrack,
  onReplaceAudioMedia,
  onUpdateCaption,
  onDeleteCaption,
  onDuplicateCaption,
  onAddCaptionAt,
  onAddTextAt,
  onUpdateTextLayer,
  onDeleteTextLayer,
  onDuplicateTextLayer,
  onAddMarkerAt,
  onUpdateMarker,
  onDeleteMarker,
  onSetWorkRange,
  onExtractWorkRange,
  onUpdateOverlayTiming,
  onDeleteOverlay,
  onDropAssetOnTrack,
  onDropDesktopFiles,
  onInsertMatteAt,
  onInsertFreezeFrame,
  onAlignToBeats,
  onEqualizeDurations,
  onReverseClipOrder,
  onStampKeyframe,
  onDeleteKeyframe,
  onOpenSmartClipper,
  onOpenCoverModal,
  onOpenVoiceoverModal,
  onOpenAudioGenModal,
  onFocusInspectorTab
}: {
  projectName: string;
  status: string;
  fps: number;
  clips: ProTimelineVideoClip[];
  selectedId: string;
  selectedClipIds: string[];
  selectedAudioId: string;
  selectedCaptionId: string;
  musicTracks: AudioTrackClip[];
  captions: CaptionCue[];
  textLayers: TextLayer[];
  markers: TimelineMarker[];
  detectedBeats: number[];
  workRange: { start: number; end: number } | null;
  activeOverlay: OverlayLayer | null;
  assets: ProTimelineAssetOption[];
  waveformCache: Record<string, number[]>;
  assetThumbCache: Record<string, string[]>;
  trackState: ProTimelineTrackState;
  sequenceTime: number;
  sequenceDuration: number;
  clipTime: number;
  playing: boolean;
  masterMuted: boolean;
  loopEnabled: boolean;
  activeTool: ProTimelineTool;
  snapEnabled: boolean;
  magneticMode: boolean;
  linkedSelection: boolean;
  timelineZoom: number;
  timelineHeight: number;
  canUndo: boolean;
  canRedo: boolean;
  hasCopiedClip: boolean;
  analyzingAudio: boolean;
  hasCover: boolean;
  onSelectClip: (id: string) => void;
  onSelectClips: (ids: string[], primaryId?: string) => void;
  onSelectAudio: (id: string) => void;
  onSelectCaption: (id: string) => void;
  onSetActiveTool: (tool: ProTimelineTool) => void;
  onToggleSnap: () => void;
  onToggleMagneticMode: () => void;
  onToggleLinkedSelection: () => void;
  onToggleLoop: () => void;
  onSetZoom: (next: number) => void;
  onSetHeight: (next: number) => void;
  onSeek: (sec: number) => void;
  onUndo: () => void;
  onRedo: () => void;
  onToggleTrackState: (key: keyof ProTimelineTrackState) => void;
  onSplitAtPlayhead: () => void;
  onSplitClipAt: (clipId: string, sec: number) => void;
  onSplitAllAt: (sec: number) => void;
  onSplitAllTracks: () => void;
  onRippleTrimStart: () => void;
  onRippleTrimEnd: () => void;
  onRippleTrimClip: (clipId: string, edge: "trimStart" | "trimEnd", nextTrimValue: number) => void;
  onRollEdit: (leftClipId: string, rightClipId: string, deltaSec: number) => void;
  onSlipClip: (clipId: string, deltaSourceSec: number) => void;
  onRateStretchClip: (clipId: string, targetLenSec: number) => void;
  onDuplicateClip: (clipId: string) => void;
  onDeleteClip: (clipId: string) => void;
  onRippleDeleteClip: (clipId: string) => void;
  onDeleteSelectedGroup: (ids: string[], ripple: boolean) => void;
  onMoveSelectedGroup: (ids: string[], deltaSec: number, finalize?: boolean) => void;
  onCloseAllGaps: () => void;
  onMoveClip: (clipId: string, startTime: number, trackId: "V1" | "V2" | "V3", finalize?: boolean) => void;
  onTrimClip: (clipId: string, trimStart: number, trimEnd: number, startTime?: number) => void;
  onSwapClips: (idA: string, idB: string) => void;
  onReorderClipDirection: (clipId: string, dir: -1 | 1) => void;
  onReplaceClipMedia: (clipId: string, asset: ProTimelineAssetOption) => void;
  onSetClipTransition: (clipId: string, kind: TransitionKind, duration?: number) => void;
  onPreviewTransitionCut?: (clipId: string) => void;
  onApplyTransitionToAll: (kind: TransitionKind, duration: number) => void;
  onSetClipSpeed: (clipId: string, speed: number) => void;
  onSetClipLabelColor: (ids: string[], color: ClipLabelColor) => void;
  onToggleClipDisabled: (ids: string[]) => void;
  onSetClipAudioVolume: (clipId: string, volume: number) => void;
  onSetClipAudioFade: (clipId: string, edge: "fadeIn" | "fadeOut", sec: number) => void;
  onSetClipOpacity: (clipId: string, opacity: number) => void;
  onToggleClipMute: (clipId: string) => void;
  onToggleClipReverse: (clipId: string) => void;
  onExtractAudioToA2: (clipId: string) => void;
  onCopyClipAttributes: (clipId: string) => void;
  onOpenCopyPasteModal: () => void;
  onUpdateAudioTrack: (audioId: string, patch: Partial<AudioTrackClip>) => void;
  onDeleteAudioTrack: (audioId: string) => void;
  onDuplicateAudioTrack: (audioId: string) => void;
  onReplaceAudioMedia: (audioId: string, asset: ProTimelineAssetOption) => void;
  onUpdateCaption: (cueId: string, patch: Partial<CaptionCue>) => void;
  onDeleteCaption: (cueId: string) => void;
  onDuplicateCaption: (cueId: string) => void;
  onAddCaptionAt: (sec?: number) => void;
  onAddTextAt: (sec?: number) => void;
  onUpdateTextLayer: (id: string, patch: Partial<TextLayer>) => void;
  onDeleteTextLayer: (id: string) => void;
  onDuplicateTextLayer: (id: string) => void;
  onAddMarkerAt: (sec?: number) => void;
  onUpdateMarker: (markerId: string, patch: Partial<TimelineMarker>) => void;
  onDeleteMarker: (markerId: string) => void;
  onSetWorkRange: (range: { start: number; end: number } | null) => void;
  onExtractWorkRange: (ripple: boolean) => void;
  onUpdateOverlayTiming: (startTime: number, endTime: number) => void;
  onDeleteOverlay: () => void;
  onDropAssetOnTrack: (assetId: string, trackId: "V1" | "V2" | "V3" | "A2" | "A3", startTimeSec: number) => void;
  onDropDesktopFiles: (files: File[], trackId: "V1" | "V2" | "V3" | "A2" | "A3", startTimeSec: number) => void;
  onInsertMatteAt: () => void;
  onInsertFreezeFrame: () => void;
  onAlignToBeats: () => void;
  onEqualizeDurations: (sec: number) => void;
  onReverseClipOrder: () => void;
  onStampKeyframe: () => void;
  onDeleteKeyframe: (clipId: string, keyframeId: string) => void;
  onOpenSmartClipper: () => void;
  onOpenCoverModal: () => void;
  onOpenVoiceoverModal: () => void;
  onOpenAudioGenModal: () => void;
  onFocusInspectorTab: (tab: "video" | "color" | "overlay" | "audio" | "captions" | "pro") => void;
}) {
  const scrollBodyRef = useRef<HTMLDivElement>(null);
  const lanesContainerRef = useRef<HTMLDivElement>(null);
  const scrubbingRulerRef = useRef(false);
  const dragRef = useRef<DragSession | null>(null);

  const [trackDensity, setTrackDensity] = useState<"compact" | "standard" | "tall">(() =>
    timelineHeight <= 210 ? "compact" : "standard"
  );
  const [snapGuideSec, setSnapGuideSec] = useState<number | null>(null);
  const [razorHoverSec, setRazorHoverSec] = useState<number | null>(null);
  const [draggingClipId, setDraggingClipId] = useState<string | null>(null);
  const [swapTargetClipId, setSwapTargetClipId] = useState<string | null>(null);
  const [hoverTrackDrop, setHoverTrackDrop] = useState<"V1" | "V2" | "V3" | "A2" | "A3" | null>(null);
  const [externalDropHover, setExternalDropHover] = useState<{
    track: "V1" | "V2" | "V3" | "A2" | "A3";
    timeSec: number;
  } | null>(null);
  const [dragHud, setDragHud] = useState<{ x: number; y: number; text: string } | null>(null);
  const [marqueeBox, setMarqueeBox] = useState<{ left: number; top: number; width: number; height: number } | null>(null);
  const [contextMenu, setContextMenu] = useState<ContextMenuTarget | null>(null);
  const [swapMediaSubmenuOpen, setSwapMediaSubmenuOpen] = useState(false);
  const [batchMenuOpen, setBatchMenuOpen] = useState(false);
  const [speedPopoverClipId, setSpeedPopoverClipId] = useState<string | null>(null);
  const [editingMarkerId, setEditingMarkerId] = useState<string | null>(null);
  const [editingMarkerDraft, setEditingMarkerDraft] = useState("");
  const [scrollState, setScrollState] = useState({ leftPct: 0, widthPct: 100 });
  const [peakHold, setPeakHold] = useState<[number, number]>([0, 0]);
  const [transitionPopover, setTransitionPopover] = useState<{
    clipId: string;
    category: "All" | TransitionCategory;
  } | null>(null);
  const [hoveredPopoverTransition, setHoveredPopoverTransition] = useState<TransitionKind | null>(null);
  const [popoverScrub, setPopoverScrub] = useState<number | null>(null);

  const selected = useMemo(() => clips.find(c => c.id === selectedId) ?? null, [clips, selectedId]);
  const activeSelectedSet = useMemo(() => {
    const s = new Set(selectedClipIds);
    if (selectedId) s.add(selectedId);
    return s;
  }, [selectedClipIds, selectedId]);
  const videoAssets = useMemo(() => assets.filter(a => a.type === "video" && a.url), [assets]);
  const audioAssets = useMemo(() => assets.filter(a => a.type === "audio" && a.url), [assets]);

  // Dynamic lane heights from track density
  const laneH = useMemo(() => {
    if (trackDensity === "compact") {
      return { g1: 22, c1: 22, v3: 24, v2: 26, v1: 48, a1: 30, a2: 24, a3: 24 };
    }
    if (trackDensity === "tall") {
      return { g1: 34, c1: 32, v3: 44, v2: 46, v1: 90, a1: 58, a2: 42, a3: 42 };
    }
    return { g1: 26, c1: 26, v3: 32, v2: 34, v1: 68, a1: 44, a2: 32, a3: 32 };
  }, [trackDensity]);

  // Generous display span so clips never jam against the right edge
  const displaySpan = useMemo(() => Math.max(sequenceDuration * 1.08, 12), [sequenceDuration]);
  const playheadPercent = sequenceDuration > 0 ? Math.min(100, Math.max(0, (sequenceTime / displaySpan) * 100)) : 0;

  // Dynamic ruler tick count proportional to zoom
  const rulerTickCount = useMemo(() => {
    const count = Math.round(8 * Math.min(4, Math.max(1, timelineZoom)));
    return Math.max(8, Math.min(36, count));
  }, [timelineZoom]);

  const anyAudioSolo = trackState.a1Solo || trackState.a2Solo || trackState.a3Solo;

  // Update Stereo Meter Peak Hold smoothly
  useEffect(() => {
    if (!playing || masterMuted) {
      const decay = window.setTimeout(() => setPeakHold([0, 0]), 450);
      return () => window.clearTimeout(decay);
    }
    const peaks = selected ? waveformCache[selected.assetId] : undefined;
    const idx =
      peaks && selected && selected.duration > 0
        ? Math.min(peaks.length - 1, Math.max(0, Math.floor((clipTime / selected.duration) * peaks.length)))
        : 0;
    const l = !trackState.a1Muted && !selected?.audio.muted ? Math.min(100, (peaks?.[idx] ?? 24) * (selected?.audio.volume ?? 1)) : 0;
    const r = l * 0.94;
    setPeakHold(prev => [Math.max(l, prev[0] - 2.5), Math.max(r, prev[1] - 2.5)]);
  }, [playing, masterMuted, clipTime, selected, waveformCache, trackState.a1Muted]);

  // Close menus / popovers on outside click or Escape
  useEffect(() => {
    if (!contextMenu && !transitionPopover && !batchMenuOpen && !speedPopoverClipId && !editingMarkerId) return;
    const onDown = () => {
      setContextMenu(null);
      setSwapMediaSubmenuOpen(false);
      setBatchMenuOpen(false);
      setSpeedPopoverClipId(null);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setContextMenu(null);
        setTransitionPopover(null);
        setSwapMediaSubmenuOpen(false);
        setBatchMenuOpen(false);
        setSpeedPopoverClipId(null);
        setEditingMarkerId(null);
      }
    };
    window.addEventListener("pointerdown", onDown);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [contextMenu, transitionPopover, batchMenuOpen, speedPopoverClipId, editingMarkerId]);

  const syncScrollMinimap = () => {
    const el = scrollBodyRef.current;
    if (!el || el.scrollWidth <= 0) return;
    const leftPct = (el.scrollLeft / el.scrollWidth) * 100;
    const widthPct = Math.min(100, (el.clientWidth / el.scrollWidth) * 100);
    setScrollState({ leftPct, widthPct });
  };

  useEffect(() => {
    syncScrollMinimap();
  }, [timelineZoom, clips.length]);

  const isVideoTrackLocked = (t: "V1" | "V2" | "V3") =>
    t === "V1" ? trackState.v1Locked : t === "V2" ? trackState.v2Locked : trackState.v3Locked;

  const clientXToTime = (clientX: number): number => {
    const rect = lanesContainerRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0) return 0;
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    return Number((ratio * displaySpan).toFixed(3));
  };

  const collectSnapPoints = (excludeIds?: Set<string>): number[] => {
    const pts: number[] = [0, sequenceTime];
    if (workRange) pts.push(workRange.start, workRange.end);
    for (const m of markers) pts.push(m.time);
    for (const b of detectedBeats) pts.push(b);
    for (const c of clips) {
      if (excludeIds?.has(c.id)) continue;
      const len = getClipSequenceLength(c);
      pts.push(c.startTime, c.startTime + len);
    }
    for (const a of musicTracks) {
      pts.push(a.startTime, a.startTime + a.duration);
    }
    return pts;
  };

  // Unified global pointer handler for EVERY direct-manipulation gesture on the timeline
  useEffect(() => {
    const onPointerMove = (e: PointerEvent) => {
      const drag = dragRef.current;
      const container = lanesContainerRef.current;
      if (!drag || !container) return;

      const rect = container.getBoundingClientRect();
      const pxPerSec = Math.max(8, rect.width / displaySpan);
      const dxSec = (e.clientX - ("startClientX" in drag ? drag.startClientX : e.clientX)) / pxPerSec;

      if (drag.kind === "hand-pan") {
        const scroller = scrollBodyRef.current;
        if (scroller) {
          scroller.scrollLeft = Math.max(0, drag.origScrollLeft - (e.clientX - drag.startClientX));
          scroller.scrollTop = Math.max(0, drag.origScrollTop - (e.clientY - drag.startClientY));
          syncScrollMinimap();
        }
        return;
      }

      if (drag.kind === "marquee") {
        drag.currX = e.clientX;
        drag.currY = e.clientY;
        const left = Math.min(drag.startX, drag.currX) - rect.left;
        const top = Math.min(drag.startY, drag.currY) - rect.top;
        const width = Math.abs(drag.currX - drag.startX);
        const height = Math.abs(drag.currY - drag.startY);
        setMarqueeBox({ left, top, width, height });
        return;
      }

      if (drag.kind === "video-move") {
        // Multi-clip group move
        if (drag.groupIds.length > 1) {
          const stepDelta = dxSec - drag.lastDeltaSec;
          if (Math.abs(stepDelta) > 0.01) {
            drag.lastDeltaSec = dxSec;
            onMoveSelectedGroup(drag.groupIds, stepDelta, false);
            setDragHud({
              x: e.clientX,
              y: e.clientY,
              text: `Moving ${drag.groupIds.length} clips · ${dxSec >= 0 ? "+" : ""}${dxSec.toFixed(2)}s`
            });
          }
          return;
        }

        const rawStart = Math.max(0, drag.origStart + dxSec);
        let nextStart = rawStart;
        if (snapEnabled) {
          const pts = collectSnapPoints(new Set([drag.clipId]));
          const snapStart = computeMagneticSnap(rawStart, pts, Math.max(0.16, 10 / pxPerSec));
          const snapEnd = computeMagneticSnap(rawStart + drag.clipLen, pts, Math.max(0.16, 10 / pxPerSec));
          if (snapStart.guideSec !== null) {
            nextStart = snapStart.snappedSec;
            setSnapGuideSec(snapStart.guideSec);
          } else if (snapEnd.guideSec !== null) {
            nextStart = Math.max(0, Number((snapEnd.snappedSec - drag.clipLen).toFixed(3)));
            setSnapGuideSec(snapEnd.guideSec);
          } else {
            setSnapGuideSec(null);
          }
        } else {
          setSnapGuideSec(null);
        }

        const under = document.elementsFromPoint(e.clientX, e.clientY);
        let targetTrack: "V1" | "V2" | "V3" = drag.origTrack;
        let foundSwapId: string | null = null;
        for (const el of under) {
          const clipAttr = (el as HTMLElement).dataset?.clipId;
          if (clipAttr && clipAttr !== drag.clipId) foundSwapId = clipAttr;
          const trackAttr = (el as HTMLElement).dataset?.videoTrack as "V1" | "V2" | "V3" | undefined;
          if (trackAttr && !isVideoTrackLocked(trackAttr)) targetTrack = trackAttr;
        }
        setSwapTargetClipId(foundSwapId);
        setHoverTrackDrop(targetTrack !== drag.origTrack ? targetTrack : null);
        setDragHud({
          x: e.clientX,
          y: e.clientY,
          text: foundSwapId
            ? "Release to Swap Clips"
            : `${targetTrack} · ${formatTimecode(nextStart, fps)}`
        });

        if (!foundSwapId) {
          onMoveClip(drag.clipId, Number(nextStart.toFixed(3)), targetTrack, false);
        }
        return;
      }

      if (drag.kind === "video-trim") {
        if (drag.mode === "rate-stretch") {
          const targetLen = Math.max(0.25, drag.origClipLen + dxSec);
          onRateStretchClip(drag.clipId, targetLen);
          const srcSpan = Math.max(0.15, drag.origTrimEnd - drag.origTrimStart);
          const nextSpd = Math.max(0.25, Math.min(4, srcSpan / targetLen));
          setDragHud({
            x: e.clientX,
            y: e.clientY,
            text: `Rate Stretch · ${nextSpd.toFixed(2)}× (${targetLen.toFixed(2)}s)`
          });
          return;
        }

        if (drag.mode === "roll" && drag.adjacentClipId) {
          const incSec = (e.clientX - drag.lastClientX) / pxPerSec;
          if (Math.abs(incSec) >= 0.01) {
            drag.lastClientX = e.clientX;
            if (drag.edge === "trimEnd") {
              onRollEdit(drag.clipId, drag.adjacentClipId, incSec);
            } else {
              onRollEdit(drag.adjacentClipId, drag.clipId, incSec);
            }
            setDragHud({
              x: e.clientX,
              y: e.clientY,
              text: `Roll Edit · ${dxSec >= 0 ? "+" : ""}${dxSec.toFixed(2)}s`
            });
          }
          return;
        }

        const sourceDelta = dxSec * Math.max(0.1, drag.speed);
        if (drag.mode === "ripple") {
          const nextVal =
            drag.edge === "trimStart"
              ? Math.max(0, Math.min(drag.origTrimEnd - 0.15, drag.origTrimStart + sourceDelta))
              : Math.max(drag.origTrimStart + 0.15, Math.min(drag.duration || drag.origTrimEnd + 60, drag.origTrimEnd + sourceDelta));
          onRippleTrimClip(drag.clipId, drag.edge, Number(nextVal.toFixed(2)));
          setDragHud({
            x: e.clientX,
            y: e.clientY,
            text: `Ripple ${drag.edge === "trimStart" ? "In" : "Out"} · ${formatTimecode(nextVal, fps)}`
          });
          return;
        }

        // Standard trim
        if (drag.edge === "trimStart") {
          const nextIn = Math.max(0, Math.min(drag.origTrimEnd - 0.15, drag.origTrimStart + sourceDelta));
          const deltaSeq = (nextIn - drag.origTrimStart) / Math.max(0.1, drag.speed);
          onTrimClip(
            drag.clipId,
            Number(nextIn.toFixed(2)),
            drag.origTrimEnd,
            Number(Math.max(0, drag.origStartTime + deltaSeq).toFixed(3))
          );
          setDragHud({
            x: e.clientX,
            y: e.clientY,
            text: `Trim In · ${formatTimecode(nextIn, fps)} · Dur ${((drag.origTrimEnd - nextIn) / drag.speed).toFixed(2)}s`
          });
        } else {
          const maxEnd = drag.duration > 0 ? drag.duration : drag.origTrimEnd + 60;
          const nextOut = Math.max(drag.origTrimStart + 0.15, Math.min(maxEnd, drag.origTrimEnd + sourceDelta));
          onTrimClip(drag.clipId, drag.origTrimStart, Number(nextOut.toFixed(2)));
          setDragHud({
            x: e.clientX,
            y: e.clientY,
            text: `Trim Out · ${formatTimecode(nextOut, fps)} · Dur ${((nextOut - drag.origTrimStart) / drag.speed).toFixed(2)}s`
          });
        }
        return;
      }

      if (drag.kind === "video-slip") {
        const incSec = ((e.clientX - drag.lastClientX) / pxPerSec) * drag.speed;
        if (Math.abs(incSec) >= 0.02) {
          drag.lastClientX = e.clientX;
          onSlipClip(drag.clipId, incSec);
          setDragHud({ x: e.clientX, y: e.clientY, text: `Slipping source ${incSec >= 0 ? "+" : ""}${incSec.toFixed(2)}s` });
        }
        return;
      }

      if (drag.kind === "video-opacity") {
        const dy = drag.startClientY - e.clientY;
        const nextOp = Math.round(Math.max(0, Math.min(100, drag.origOpacity + dy * 1.8)));
        onSetClipOpacity(drag.clipId, nextOp);
        setDragHud({ x: e.clientX, y: e.clientY, text: `Opacity ${nextOp}%` });
        return;
      }

      if (drag.kind === "a1-gain") {
        const dy = drag.startClientY - e.clientY;
        const nextVol = Number(Math.max(0, Math.min(2, drag.origVolume + dy * 0.025)).toFixed(2));
        onSetClipAudioVolume(drag.clipId, nextVol);
        const db = nextVol <= 0.01 ? "-∞ dB" : `${(20 * Math.log10(nextVol)).toFixed(1)} dB`;
        setDragHud({ x: e.clientX, y: e.clientY, text: `A1 Gain ${Math.round(nextVol * 100)}% (${db})` });
        return;
      }

      if (drag.kind === "a1-fade") {
        const sign = drag.edge === "fadeIn" ? 1 : -1;
        const nextFade = Number(Math.max(0, Math.min(5, drag.origFade + sign * dxSec)).toFixed(2));
        onSetClipAudioFade(drag.clipId, drag.edge, nextFade);
        setDragHud({
          x: e.clientX,
          y: e.clientY,
          text: `${drag.edge === "fadeIn" ? "Fade In" : "Fade Out"} ${nextFade.toFixed(2)}s`
        });
        return;
      }

      if (drag.kind === "audio-move") {
        const rawStart = Math.max(0, drag.origStart + dxSec);
        let nextStart = rawStart;
        if (snapEnabled) {
          const snap = computeMagneticSnap(rawStart, collectSnapPoints(), Math.max(0.16, 10 / pxPerSec));
          nextStart = snap.snappedSec;
          setSnapGuideSec(snap.guideSec);
        }
        const under = document.elementsFromPoint(e.clientX, e.clientY);
        let nextLane: "A2" | "A3" = drag.origLane;
        for (const el of under) {
          const aTrack = (el as HTMLElement).dataset?.audioTrack as "A2" | "A3" | undefined;
          if (aTrack) nextLane = aTrack;
        }
        setHoverTrackDrop(nextLane !== drag.origLane ? nextLane : null);
        onUpdateAudioTrack(drag.audioId, { startTime: Number(nextStart.toFixed(2)), trackId: nextLane });
        setDragHud({ x: e.clientX, y: e.clientY, text: `${nextLane} · ${formatTimecode(nextStart, fps)}` });
        return;
      }

      if (drag.kind === "audio-trim") {
        const nextDur = Math.max(0.3, Number((drag.origDur + dxSec).toFixed(2)));
        onUpdateAudioTrack(drag.audioId, { duration: nextDur });
        setDragHud({ x: e.clientX, y: e.clientY, text: `Audio Dur ${nextDur.toFixed(2)}s` });
        return;
      }

      if (drag.kind === "audio-gain") {
        const dy = drag.startClientY - e.clientY;
        const nextVol = Number(Math.max(0, Math.min(2, drag.origVolume + dy * 0.025)).toFixed(2));
        onUpdateAudioTrack(drag.audioId, { volume: nextVol });
        setDragHud({ x: e.clientX, y: e.clientY, text: `Track Gain ${Math.round(nextVol * 100)}%` });
        return;
      }

      if (drag.kind === "audio-fade") {
        const sign = drag.edge === "fadeIn" ? 1 : -1;
        const nextFade = Number(Math.max(0, Math.min(5, drag.origFade + sign * dxSec)).toFixed(2));
        onUpdateAudioTrack(drag.audioId, { [drag.edge]: nextFade });
        setDragHud({
          x: e.clientX,
          y: e.clientY,
          text: `${drag.edge === "fadeIn" ? "Fade In" : "Fade Out"} ${nextFade.toFixed(2)}s`
        });
        return;
      }

      if (drag.kind === "caption-move") {
        const span = Math.max(0.25, drag.origEnd - drag.origStart);
        const rawStart = Math.max(0, drag.origStart + dxSec);
        const nextStart = snapEnabled
          ? computeMagneticSnap(rawStart, [0, sequenceTime], 0.15).snappedSec
          : rawStart;
        onUpdateCaption(drag.cueId, {
          start: Number(nextStart.toFixed(2)),
          end: Number((nextStart + span).toFixed(2))
        });
        return;
      }

      if (drag.kind === "caption-trim") {
        if (drag.edge === "start") {
          const nextStart = Math.max(0, Math.min(drag.origEnd - 0.2, drag.origStart + dxSec));
          onUpdateCaption(drag.cueId, { start: Number(nextStart.toFixed(2)) });
        } else {
          const nextEnd = Math.max(drag.origStart + 0.2, drag.origEnd + dxSec);
          onUpdateCaption(drag.cueId, { end: Number(nextEnd.toFixed(2)) });
        }
        return;
      }

      if (drag.kind === "text-move") {
        const span = Math.max(0.3, drag.origEnd - drag.origStart);
        const nextStart = Math.max(0, Number((drag.origStart + dxSec).toFixed(2)));
        onUpdateTextLayer(drag.textId, { startTime: nextStart, endTime: Number((nextStart + span).toFixed(2)) });
        return;
      }

      if (drag.kind === "text-trim") {
        if (drag.edge === "start") {
          const nextStart = Math.max(0, Math.min(drag.origEnd - 0.25, Number((drag.origStart + dxSec).toFixed(2))));
          onUpdateTextLayer(drag.textId, { startTime: nextStart });
        } else {
          const nextEnd = Math.max(drag.origStart + 0.25, Number((drag.origEnd + dxSec).toFixed(2)));
          onUpdateTextLayer(drag.textId, { endTime: nextEnd });
        }
        return;
      }

      if (drag.kind === "overlay-move") {
        const span = Math.max(0.4, drag.origEnd - drag.origStart);
        const nextStart = Math.max(0, Number((drag.origStart + dxSec).toFixed(2)));
        onUpdateOverlayTiming(nextStart, Number((nextStart + span).toFixed(2)));
        return;
      }

      if (drag.kind === "marker-move") {
        const nextT = Number(Math.max(0, Math.min(displaySpan, drag.origTime + dxSec)).toFixed(2));
        onUpdateMarker(drag.markerId, { time: nextT });
        setDragHud({ x: e.clientX, y: e.clientY, text: `Marker · ${formatTimecode(nextT, fps)}` });
        return;
      }

      if (drag.kind === "work-range") {
        if (drag.edge === "start") {
          const s = Number(Math.max(0, Math.min(drag.origEnd - 0.3, drag.origStart + dxSec)).toFixed(2));
          onSetWorkRange({ start: s, end: drag.origEnd });
          setDragHud({ x: e.clientX, y: e.clientY, text: `Work In · ${formatTimecode(s, fps)}` });
        } else {
          const en = Number(Math.max(drag.origStart + 0.3, Math.min(displaySpan, drag.origEnd + dxSec)).toFixed(2));
          onSetWorkRange({ start: drag.origStart, end: en });
          setDragHud({ x: e.clientX, y: e.clientY, text: `Work Out · ${formatTimecode(en, fps)}` });
        }
      }
    };

    const onPointerUp = () => {
      const drag = dragRef.current;
      if (!drag) return;
      if (drag.kind === "marquee" && lanesContainerRef.current) {
        const minX = Math.min(drag.startX, drag.currX);
        const maxX = Math.max(drag.startX, drag.currX);
        const minY = Math.min(drag.startY, drag.currY);
        const maxY = Math.max(drag.startY, drag.currY);
        if (maxX - minX > 8 || maxY - minY > 8) {
          const hitIds: string[] = [];
          const nodes = lanesContainerRef.current.querySelectorAll<HTMLElement>("[data-clip-id]");
          nodes.forEach(node => {
            const r = node.getBoundingClientRect();
            const intersects = !(r.right < minX || r.left > maxX || r.bottom < minY || r.top > maxY);
            if (intersects && node.dataset.clipId) hitIds.push(node.dataset.clipId);
          });
          if (hitIds.length > 0) onSelectClips(hitIds, hitIds[0]);
        }
      } else if (drag.kind === "video-move") {
        if (drag.groupIds.length > 1) {
          onMoveSelectedGroup(drag.groupIds, 0, true);
        } else if (swapTargetClipId && swapTargetClipId !== drag.clipId) {
          onSwapClips(drag.clipId, swapTargetClipId);
        } else {
          const curr = clips.find(c => c.id === drag.clipId);
          if (curr) onMoveClip(curr.id, curr.startTime, curr.trackId, true);
        }
      }
      dragRef.current = null;
      setDraggingClipId(null);
      setSwapTargetClipId(null);
      setHoverTrackDrop(null);
      setSnapGuideSec(null);
      setDragHud(null);
      setMarqueeBox(null);
    };

    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointercancel", onPointerUp);
    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerUp);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [displaySpan, snapEnabled, swapTargetClipId, clips, markers, musicTracks, detectedBeats, workRange, sequenceTime]);

  const openContextMenu = (e: React.MouseEvent, target: ContextMenuTarget) => {
    e.preventDefault();
    e.stopPropagation();
    const clampedX = Math.min(window.innerWidth - 248, Math.max(8, e.clientX));
    const clampedY = Math.min(window.innerHeight - 410, Math.max(8, e.clientY));
    setSwapMediaSubmenuOpen(false);
    setContextMenu({ ...target, x: clampedX, y: clampedY });
  };

  const handleRulerPointer = (clientX: number, targetEl: HTMLDivElement) => {
    const rect = targetEl.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / Math.max(1, rect.width)));
    onSeek(Math.min(sequenceDuration, ratio * displaySpan));
  };

  const handleTrackDrop = (
    e: React.DragEvent<HTMLDivElement>,
    trackId: "V1" | "V2" | "V3" | "A2" | "A3"
  ) => {
    e.preventDefault();
    setExternalDropHover(null);
    const dropSec = clientXToTime(e.clientX);
    const assetJson = e.dataTransfer.getData("application/x-drix-asset");
    if (assetJson) {
      try {
        const parsed = JSON.parse(assetJson) as { id?: string };
        if (parsed.id) {
          onDropAssetOnTrack(parsed.id, trackId, dropSec);
          return;
        }
      } catch {
        // ignore invalid drag payload
      }
    }
    const files = Array.from(e.dataTransfer.files ?? []);
    if (files.length > 0) {
      onDropDesktopFiles(files, trackId, dropSec);
    }
  };

  const handleTrackDragOver = (
    e: React.DragEvent<HTMLDivElement>,
    trackId: "V1" | "V2" | "V3" | "A2" | "A3"
  ) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "copy";
    setExternalDropHover({ track: trackId, timeSec: clientXToTime(e.clientX) });
  };

  const renderVideoTrack = (trackId: "V3" | "V2" | "V1") => {
    const isV1 = trackId === "V1";
    const rowHeight = isV1 ? laneH.v1 : trackId === "V2" ? laneH.v2 : laneH.v3;
    const visible = trackId === "V1" ? trackState.v1Visible : trackId === "V2" ? trackState.v2Visible : trackState.v3Visible;
    const locked = isVideoTrackLocked(trackId);
    const trackClips = clips
      .filter(c => c.trackId === trackId)
      .slice()
      .sort((a, b) => a.startTime - b.startTime);

    const isExternalTarget = externalDropHover?.track === trackId;

    return (
      <div
        key={trackId}
        data-video-track={trackId}
        onDragOver={e => handleTrackDragOver(e, trackId)}
        onDragLeave={() => setExternalDropHover(curr => (curr?.track === trackId ? null : curr))}
        onDrop={e => handleTrackDrop(e, trackId)}
        onPointerDown={e => {
          if (e.button !== 0 || (e.target as HTMLElement).closest("[data-clip-id]")) return;
          if (activeTool === "hand" && scrollBodyRef.current) {
            e.stopPropagation();
            dragRef.current = {
              kind: "hand-pan",
              startClientX: e.clientX,
              startClientY: e.clientY,
              origScrollLeft: scrollBodyRef.current.scrollLeft,
              origScrollTop: scrollBodyRef.current.scrollTop
            };
          } else if (activeTool === "select") {
            dragRef.current = {
              kind: "marquee",
              startX: e.clientX,
              startY: e.clientY,
              currX: e.clientX,
              currY: e.clientY
            };
          }
        }}
        onContextMenu={e => {
          const t = clientXToTime(e.clientX);
          openContextMenu(e, { kind: "empty", timeSec: Number(t.toFixed(2)), x: e.clientX, y: e.clientY });
        }}
        style={{ height: `${rowHeight}px`, opacity: visible ? 1 : 0.32 }}
        className={`relative border-b border-white/[0.08] transition-colors ${
          hoverTrackDrop === trackId || isExternalTarget
            ? "bg-[#d11a2a]/12 ring-1 ring-inset ring-[#ff3746]/45"
            : isV1
              ? "bg-[rgba(8,8,12,0.68)]"
              : "bg-[rgba(8,8,12,0.68)]"
        }`}
        aria-label={`Video track ${trackId}`}
      >
        {/* Live External Drop Insertion Line */}
        {isExternalTarget && externalDropHover && (
          <div
            className="pointer-events-none absolute inset-y-0 z-40 w-[2px] bg-[#d11a2a]"
            style={{ left: `${(externalDropHover.timeSec / displaySpan) * 100}%` }}
          >
            <span className="absolute left-1 top-1 rounded-[2px] bg-[#d11a2a] px-1.5 py-0.5 text-[9px] font-semibold text-white whitespace-nowrap">
              Drop on {trackId} @ {formatTimecode(externalDropHover.timeSec, fps)}
            </span>
          </div>
        )}

        {trackClips.map((clip, idx) => {
          const len = getClipSequenceLength(clip);
          const leftPct = (clip.startTime / displaySpan) * 100;
          const widthPct = Math.max(2.0, (len / displaySpan) * 100);
          const isSel = activeSelectedSet.has(clip.id);
          const isPrimarySel = clip.id === selectedId;
          const isDragging = draggingClipId === clip.id;
          const isSwapTarget = swapTargetClipId === clip.id;
          const trDef = clip.transitionIn !== "none" ? DRIX_TRANSITIONS.find(t => t.id === clip.transitionIn) : null;
          const swatch = LABEL_SWATCHES.find(s => s.id === (clip.labelColor ?? "graphite")) ?? LABEL_SWATCHES[0];
          const thumbs = isV1
            ? getAssetFilmstripSlice(assetThumbCache[clip.assetId], clip.trimStart, clip.trimEnd, clip.duration, Math.max(3, Math.min(8, Math.round(len / 2))))
            : [];
          const prevSib = idx > 0 ? trackClips[idx - 1] : null;
          const nextSib = idx < trackClips.length - 1 ? trackClips[idx + 1] : null;
          const isPrevAdjacent = Boolean(
            prevSib && Math.abs(prevSib.startTime + getClipSequenceLength(prevSib) - clip.startTime) < 0.15
          );
          const isNextAdjacent = Boolean(
            nextSib && Math.abs(clip.startTime + len - nextSib.startTime) < 0.15
          );

          const cursorClass = locked
            ? "cursor-not-allowed"
            : activeTool === "razor"
              ? "cursor-crosshair"
              : activeTool === "hand"
                ? "cursor-grab active:cursor-grabbing"
                : activeTool === "slip"
                  ? "cursor-ew-resize"
                  : activeTool === "track-forward"
                    ? "cursor-e-resize"
                    : "cursor-grab active:cursor-grabbing";

          return (
            <React.Fragment key={clip.id}>
              {/* Clip Block */}
              <div
                data-clip-id={clip.id}
                onPointerDown={e => {
                  if (e.button !== 0) return;
                  if ((e.target as HTMLElement).closest("[data-clip-action]")) return;
                  e.stopPropagation();

                  if (activeTool === "hand" && scrollBodyRef.current) {
                    dragRef.current = {
                      kind: "hand-pan",
                      startClientX: e.clientX,
                      startClientY: e.clientY,
                      origScrollLeft: scrollBodyRef.current.scrollLeft,
                      origScrollTop: scrollBodyRef.current.scrollTop
                    };
                    return;
                  }

                  if (activeTool === "razor") {
                    const cutSec = clientXToTime(e.clientX);
                    if (e.shiftKey) {
                      onSplitAllAt(cutSec);
                    } else {
                      onSplitClipAt(clip.id, cutSec);
                    }
                    return;
                  }

                  if (activeTool === "track-forward") {
                    const forwardIds = selectTrackForward(clips, clip.startTime, e.shiftKey ? undefined : clip.trackId);
                    onSelectClips(forwardIds, clip.id);
                    if (locked) return;
                    setDraggingClipId(clip.id);
                    dragRef.current = {
                      kind: "video-move",
                      clipId: clip.id,
                      groupIds: forwardIds,
                      startClientX: e.clientX,
                      startClientY: e.clientY,
                      lastDeltaSec: 0,
                      origStart: clip.startTime,
                      origTrack: clip.trackId,
                      clipLen: len
                    };
                    return;
                  }

                  if (activeTool === "slip") {
                    onSelectClip(clip.id);
                    if (locked) return;
                    dragRef.current = {
                      kind: "video-slip",
                      clipId: clip.id,
                      lastClientX: e.clientX,
                      speed: clip.speed || 1
                    };
                    return;
                  }

                  // Selection / Shift-Toggle Multi-Selection / Move / Swap
                  if (e.shiftKey) {
                    const nextSet = new Set(activeSelectedSet);
                    if (nextSet.has(clip.id) && nextSet.size > 1) nextSet.delete(clip.id);
                    else nextSet.add(clip.id);
                    onSelectClips(Array.from(nextSet), clip.id);
                    return;
                  }

                  const groupToMove = activeSelectedSet.has(clip.id) && activeSelectedSet.size > 1
                    ? Array.from(activeSelectedSet)
                    : [clip.id];
                  if (groupToMove.length === 1) onSelectClip(clip.id);
                  if (locked) return;

                  setDraggingClipId(clip.id);
                  dragRef.current = {
                    kind: "video-move",
                    clipId: clip.id,
                    groupIds: groupToMove,
                    startClientX: e.clientX,
                    startClientY: e.clientY,
                    lastDeltaSec: 0,
                    origStart: clip.startTime,
                    origTrack: clip.trackId,
                    clipLen: len
                  };
                }}
                onContextMenu={e => {
                  const t = clientXToTime(e.clientX);
                  if (activeSelectedSet.has(clip.id) && activeSelectedSet.size > 1) {
                    openContextMenu(e, { kind: "multi-video", clipIds: Array.from(activeSelectedSet), x: e.clientX, y: e.clientY });
                  } else {
                    onSelectClip(clip.id);
                    openContextMenu(e, { kind: "video", clipId: clip.id, timeSec: t, x: e.clientX, y: e.clientY });
                  }
                }}
                style={{
                  left: `${leftPct}%`,
                  width: `${widthPct}%`,
                  top: "2px",
                  height: `${Math.max(20, rowHeight - 5)}px`,
                  zIndex: isDragging ? 35 : isPrimarySel ? 22 : isSel ? 18 : 10,
                  borderColor: isSwapTarget || isSel ? "#ed1c2b" : swatch.border
                }}
                className={`group absolute flex flex-col overflow-hidden rounded-[3px] border select-none transition-shadow ${cursorClass} ${
                  clip.disabled ? "opacity-40 saturate-0" : ""
                } ${
                  isSwapTarget
                    ? "border-2 border-dashed ring-2 ring-[#ff3746]/45"
                    : isPrimarySel
                      ? "ring-1 ring-[#ff3746]/45 shadow-[0_2px_10px_rgba(0,0,0,0.85)]"
                      : isSel
                        ? "ring-1 ring-white/45"
                        : "hover:brightness-110"
                }`}
              >
                {/* Swap Drop Indicator Overlay */}
                {isSwapTarget && (
                  <div className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center bg-[#d11a2a]/35">
                    <span className="inline-flex items-center gap-1 rounded-[2px] bg-[#d11a2a] px-2 py-0.5 text-[9.5px] font-semibold text-white shadow">
                      <ArrowLeftRight className="h-3 w-3" /> Release to Swap
                    </span>
                  </div>
                )}

                {/* Disabled Hatch Overlay */}
                {clip.disabled && (
                  <div
                    className="pointer-events-none absolute inset-0 z-20"
                    style={{
                      backgroundImage: "repeating-linear-gradient(135deg, rgba(255,255,255,0.12) 0 2px, transparent 2px 8px)"
                    }}
                  />
                )}

                {/* Clip Header Bar */}
                <div
                  style={{
                    backgroundColor: isSel ? "#250b0e" : swatch.headerBg
                  }}
                  className={`relative z-10 flex shrink-0 items-center justify-between gap-1 px-1.5 ${
                    isV1 ? "h-[19px]" : "h-full"
                  } text-[#f5f5f7]`}
                >
                  <div className="flex min-w-0 items-center gap-1">
                    <span
                      className="h-2 w-2 shrink-0 rounded-full"
                      style={{ backgroundColor: clip.matteColor || swatch.dot }}
                    />
                    <span className="truncate text-[10px] font-medium">{clip.name}</span>
                    {clip.disabled && (
                      <span className="shrink-0 rounded-[2px] bg-white/[0.06] px-1 text-[8px] font-semibold text-[#a1a1aa]">
                        OFF
                      </span>
                    )}
                    <button
                      type="button"
                      data-clip-action="true"
                      onClick={e => {
                        e.stopPropagation();
                        onSelectClip(clip.id);
                        setSpeedPopoverClipId(curr => (curr === clip.id ? null : clip.id));
                      }}
                      title="Click to change clip playback speed"
                      className={`shrink-0 rounded-[2px] px-1 tabular-nums text-[8.5px] font-semibold cursor-pointer ${
                        clip.speed !== 1
                          ? "bg-[#d11a2a]/25 text-[#ff453a] hover:bg-[#d11a2a] hover:text-white"
                          : "hidden bg-white/10 text-[#a1a1aa] hover:bg-white/20 hover:text-white group-hover:inline-block"
                      }`}
                    >
                      {clip.speed}×
                    </button>
                    {clip.reversed && (
                      <span className="shrink-0 rounded-[2px] bg-[#d11a2a] px-1 text-[8px] font-bold text-white">
                        REV
                      </span>
                    )}
                    {clip.audio.muted && (
                      <VolumeX className="h-2.5 w-2.5 shrink-0 text-[#a1a1aa]" />
                    )}
                  </div>

                  {/* Quick Hover Actions (Transition pill + 1-Click Delete ×) */}
                  <div className="flex shrink-0 items-center gap-0.5">
                    {trDef && (
                      <button
                        type="button"
                        data-clip-action="true"
                        onClick={e => {
                          e.stopPropagation();
                          setTransitionPopover({ clipId: clip.id, category: "All" });
                        }}
                        title={`Transition: ${trDef.label} (${clip.transitionDuration.toFixed(1)}s)`}
                        className="rounded-[2px] bg-[#ffd60a] px-1 text-[8.5px] font-bold text-black hover:bg-[#ffd60a] cursor-pointer"
                      >
                        {trDef.short}
                      </button>
                    )}
                    <button
                      type="button"
                      data-clip-action="true"
                      onClick={e => {
                        e.stopPropagation();
                        onDeleteClip(clip.id);
                      }}
                      title="Delete clip"
                      className="flex h-4 w-4 items-center justify-center rounded-[2px] text-[#a1a1aa] opacity-0 transition-opacity hover:bg-[#d11a2a] hover:text-white group-hover:opacity-100 cursor-pointer"
                    >
                      <X className="h-2.5 w-2.5" />
                    </button>
                  </div>
                </div>

                {/* V1 Filmstrip Frames + Clickable Keyframe Diamonds */}
                {isV1 && (
                  <div
                    className="relative flex flex-1 overflow-hidden"
                    style={{ backgroundColor: clip.matteColor || "#090909" }}
                  >
                    {thumbs.length > 0 ? (
                      thumbs.map((src, frameIndex) => (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          key={frameIndex}
                          src={src}
                          alt=""
                          draggable={false}
                          className="h-full min-w-0 flex-1 object-cover opacity-90"
                        />
                      ))
                    ) : (
                      <div className="flex h-full w-full items-center justify-between bg-[rgba(8,8,12,0.68)] px-2 tabular-nums text-[9.5px] text-[#71717a]">
                        <span>{formatDuration(len)}</span>
                        <span className="hidden sm:inline">Right-click for tools</span>
                      </div>
                    )}
                    {(clip.keyframes.points ?? []).map(kfPt => {
                      const kfLeft = Math.max(2, Math.min(98, (kfPt.time / Math.max(0.1, len)) * 100));
                      return (
                        <button
                          key={kfPt.id}
                          type="button"
                          data-clip-action="true"
                          onClick={e => {
                            e.stopPropagation();
                            onSelectClip(clip.id);
                            onSeek(clip.startTime + kfPt.time);
                          }}
                          onContextMenu={e => {
                            e.preventDefault();
                            e.stopPropagation();
                            onDeleteKeyframe(clip.id, kfPt.id);
                          }}
                          title={`Keyframe @ ${kfPt.time.toFixed(2)}s (${Math.round(kfPt.scale)}%) — Click to seek, right-click to delete`}
                          style={{ left: `${kfLeft}%` }}
                          className="absolute bottom-1 z-25 -translate-x-1/2 text-[10px] leading-none text-[#ffd60a] hover:scale-125 cursor-pointer"
                        >
                          ◆
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* V2/V3 Direct Opacity Rubberband Line */}
                {!isV1 && !locked && (
                  <div
                    data-clip-action="true"
                    onPointerDown={e => {
                      if (e.button !== 0) return;
                      e.stopPropagation();
                      onSelectClip(clip.id);
                      dragRef.current = {
                        kind: "video-opacity",
                        clipId: clip.id,
                        startClientY: e.clientY,
                        origOpacity: clip.transform?.opacity ?? 100
                      };
                    }}
                    title={`Video Opacity: ${clip.transform?.opacity ?? 100}% — Drag vertically to adjust`}
                    style={{ top: `${Math.max(12, Math.min(88, 100 - (clip.transform?.opacity ?? 100)))}%` }}
                    className="absolute inset-x-2 z-20 h-[3px] -translate-y-1/2 cursor-ns-resize bg-white/45 opacity-0 transition-opacity hover:bg-[#d11a2a] group-hover:opacity-100"
                  />
                )}

                {/* Precision Left & Right Edge Handles (Standard Trim / Ripple B / Roll N / Rate Stretch R) */}
                {!locked && (
                  <>
                    <div
                      data-clip-action="true"
                      onPointerDown={e => {
                        if (e.button !== 0) return;
                        e.stopPropagation();
                        onSelectClip(clip.id);
                        const edgeMode =
                          activeTool === "ripple"
                            ? "ripple"
                            : activeTool === "roll" && isPrevAdjacent && prevSib
                              ? "roll"
                              : "normal";
                        dragRef.current = {
                          kind: "video-trim",
                          clipId: clip.id,
                          edge: "trimStart",
                          mode: edgeMode,
                          adjacentClipId: prevSib?.id,
                          startClientX: e.clientX,
                          lastClientX: e.clientX,
                          origTrimStart: clip.trimStart,
                          origTrimEnd: clip.trimEnd > clip.trimStart ? clip.trimEnd : clip.duration || 5,
                          origStartTime: clip.startTime,
                          origClipLen: len,
                          duration: clip.duration,
                          speed: clip.speed || 1
                        };
                      }}
                      title={
                        activeTool === "ripple"
                          ? "Ripple Trim In point"
                          : activeTool === "roll" && isPrevAdjacent
                            ? "Roll Edit shared cut"
                            : "Drag to trim clip In point"
                      }
                      className="absolute inset-y-0 left-0 z-25 flex w-2 cursor-ew-resize items-center justify-center bg-transparent hover:bg-[#d11a2a]/85"
                    >
                      <div className="h-5 w-[2px] rounded-full bg-white/25 group-hover:bg-white/80" />
                    </div>
                    <div
                      data-clip-action="true"
                      onPointerDown={e => {
                        if (e.button !== 0) return;
                        e.stopPropagation();
                        onSelectClip(clip.id);
                        const edgeMode =
                          activeTool === "rate-stretch"
                            ? "rate-stretch"
                            : activeTool === "ripple"
                              ? "ripple"
                              : activeTool === "roll" && isNextAdjacent && nextSib
                                ? "roll"
                                : "normal";
                        dragRef.current = {
                          kind: "video-trim",
                          clipId: clip.id,
                          edge: "trimEnd",
                          mode: edgeMode,
                          adjacentClipId: nextSib?.id,
                          startClientX: e.clientX,
                          lastClientX: e.clientX,
                          origTrimStart: clip.trimStart,
                          origTrimEnd: clip.trimEnd > clip.trimStart ? clip.trimEnd : clip.duration || 5,
                          origStartTime: clip.startTime,
                          origClipLen: len,
                          duration: clip.duration,
                          speed: clip.speed || 1
                        };
                      }}
                      title={
                        activeTool === "rate-stretch"
                          ? "Drag to Rate-Stretch playback speed"
                          : activeTool === "ripple"
                            ? "Ripple Trim Out point"
                            : activeTool === "roll" && isNextAdjacent
                              ? "Roll Edit shared cut"
                              : "Drag to trim clip Out point"
                      }
                      className="absolute inset-y-0 right-0 z-25 flex w-2 cursor-ew-resize items-center justify-center bg-transparent hover:bg-[#d11a2a]/85"
                    >
                      <div className="h-5 w-[2px] rounded-full bg-white/25 group-hover:bg-white/80" />
                    </div>
                  </>
                )}
              </div>

              {/* Direct On-Timeline Transition Junction Button on every V1 Cut */}
              {isV1 && (
                <button
                  type="button"
                  data-clip-action="true"
                  onClick={e => {
                    e.stopPropagation();
                    onSelectClip(clip.id);
                    setTransitionPopover(curr =>
                      curr?.clipId === clip.id ? null : { clipId: clip.id, category: "All" }
                    );
                  }}
                  title={
                    trDef
                      ? `Transition: ${trDef.label} (${clip.transitionDuration.toFixed(1)}s) — Click to change`
                      : idx > 0
                        ? "Add transition between clips"
                        : "Add intro transition"
                  }
                  style={{ left: `${leftPct}%` }}
                  className={`absolute top-1/2 z-30 flex h-5 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-[2px] border text-[8.5px] font-bold shadow transition-all cursor-pointer ${
                    trDef
                      ? "border-[#ffd60a]/40 bg-[#ffd60a] px-1 text-black hover:bg-[#ffd60a]"
                      : "w-5 border-white/[0.08] bg-[rgba(8,8,12,0.68)] text-[#a1a1aa] hover:border-[#ff3746]/45 hover:bg-[#d11a2a] hover:text-white"
                  }`}
                >
                  {trDef ? trDef.short : <Plus className="h-3 w-3" />}
                </button>
              )}
            </React.Fragment>
          );
        })}

        {/* V2 Brand Logo Overlay Bar */}
        {trackId === "V2" && activeOverlay && (
          <div
            onPointerDown={e => {
              if (e.button !== 0 || (e.target as HTMLElement).closest("[data-clip-action]")) return;
              e.stopPropagation();
              onFocusInspectorTab("overlay");
              dragRef.current = {
                kind: "overlay-move",
                startClientX: e.clientX,
                origStart: activeOverlay.startTime,
                origEnd: activeOverlay.endTime
              };
            }}
            onContextMenu={e => openContextMenu(e, { kind: "overlay", x: e.clientX, y: e.clientY })}
            style={{
              left: `${(activeOverlay.startTime / displaySpan) * 100}%`,
              width: `${Math.max(4, ((activeOverlay.endTime - activeOverlay.startTime) / displaySpan) * 100)}%`,
              height: `${Math.max(20, rowHeight - 6)}px`
            }}
            className="group absolute top-[3px] z-15 flex cursor-grab items-center justify-between gap-1 overflow-hidden rounded-[3px] border border-[#ff3746]/45 bg-[rgba(209,26,42,0.16)] px-2 text-[10px] font-medium text-[#ff453a] active:cursor-grabbing"
          >
            <span className="flex min-w-0 items-center gap-1">
              <ImageIcon className="h-3 w-3 shrink-0 text-[#ff453a]" />
              <span className="truncate">{activeOverlay.name}</span>
            </span>
            <button
              type="button"
              data-clip-action="true"
              onClick={e => {
                e.stopPropagation();
                onDeleteOverlay();
              }}
              title="Delete logo overlay"
              className="flex h-4 w-4 shrink-0 items-center justify-center rounded-[2px] text-[#ff453a] opacity-0 hover:bg-[#d11a2a] hover:text-white group-hover:opacity-100 cursor-pointer"
            >
              <X className="h-2.5 w-2.5" />
            </button>
          </div>
        )}

        {isV1 && trackClips.length === 0 && (
          <div className="flex h-full items-center px-3 text-[10.5px] text-[#71717a]">
            Drop video files directly here or double-click from Media Bin · Drag any clip onto another to swap · Right-click anywhere for tools
          </div>
        )}
      </div>
    );
  };

  const renderAudioLane = (lane: "A2" | "A3") => {
    const rowHeight = lane === "A2" ? laneH.a2 : laneH.a3;
    const laneTracks = musicTracks.filter(t => (t.trackId ?? "A2") === lane);
    const laneMuted = lane === "A2" ? trackState.a2Muted : trackState.a3Muted;
    const laneSolo = lane === "A2" ? trackState.a2Solo : trackState.a3Solo;
    const silencedByOtherSolo = anyAudioSolo && !laneSolo;
    const isExternalTarget = externalDropHover?.track === lane;

    return (
      <div
        key={lane}
        data-audio-track={lane}
        onDragOver={e => handleTrackDragOver(e, lane)}
        onDragLeave={() => setExternalDropHover(curr => (curr?.track === lane ? null : curr))}
        onDrop={e => handleTrackDrop(e, lane)}
        onContextMenu={e => {
          const t = clientXToTime(e.clientX);
          openContextMenu(e, { kind: "empty", timeSec: Number(t.toFixed(2)), x: e.clientX, y: e.clientY });
        }}
        style={{ height: `${rowHeight}px` }}
        className={`relative border-b border-white/[0.08] transition-colors ${
          hoverTrackDrop === lane || isExternalTarget
            ? "bg-[#30d158]/15 ring-1 ring-inset ring-[#30d158]/35"
            : "bg-[rgba(8,8,12,0.68)]"
        }`}
      >
        {laneTracks.map(track => {
          const isSel = track.id === selectedAudioId;
          const gainTopPct = Math.max(10, Math.min(92, 100 - (track.volume / 2) * 100));
          const fadeInPct = Math.min(45, ((track.fadeIn ?? 0) / Math.max(0.2, track.duration)) * 100);
          const fadeOutPct = Math.min(45, ((track.fadeOut ?? 0) / Math.max(0.2, track.duration)) * 100);
          return (
            <div
              key={track.id}
              onPointerDown={e => {
                if (e.button !== 0 || (e.target as HTMLElement).closest("[data-clip-action]")) return;
                e.stopPropagation();
                onSelectAudio(track.id);
                dragRef.current = {
                  kind: "audio-move",
                  audioId: track.id,
                  startClientX: e.clientX,
                  origStart: track.startTime,
                  origLane: lane
                };
              }}
              onContextMenu={e => {
                onSelectAudio(track.id);
                openContextMenu(e, { kind: "audio", trackId: track.id, x: e.clientX, y: e.clientY });
              }}
              style={{
                left: `${(track.startTime / displaySpan) * 100}%`,
                width: `${Math.max(4, (track.duration / displaySpan) * 100)}%`,
                height: `${Math.max(20, rowHeight - 6)}px`
              }}
              className={`group absolute top-[3px] flex cursor-grab items-center justify-between gap-1.5 overflow-hidden rounded-[3px] border px-2 text-[10px] select-none active:cursor-grabbing ${
                isSel
                  ? "border-white bg-[rgba(48,209,88,0.14)] text-white ring-1 ring-[#30d158]/35"
                  : "border-[#30d158]/35 bg-[rgba(48,209,88,0.14)] text-[#30d158] hover:border-[#30d158]/35"
              } ${track.muted || laneMuted || silencedByOtherSolo ? "opacity-35" : ""}`}
            >
              {/* Fade-In / Fade-Out Curve Overlays */}
              {fadeInPct > 0.5 && (
                <div
                  className="pointer-events-none absolute inset-y-0 left-0 bg-black/50"
                  style={{ width: `${fadeInPct}%`, clipPath: "polygon(0 0, 100% 0, 0 100%)" }}
                />
              )}
              {fadeOutPct > 0.5 && (
                <div
                  className="pointer-events-none absolute inset-y-0 right-0 bg-black/50"
                  style={{ width: `${fadeOutPct}%`, clipPath: "polygon(0 0, 100% 0, 100% 100%)" }}
                />
              )}

              {/* Direct Rubberband Gain Line */}
              <div
                data-clip-action="true"
                onPointerDown={e => {
                  if (e.button !== 0) return;
                  e.stopPropagation();
                  onSelectAudio(track.id);
                  dragRef.current = {
                    kind: "audio-gain",
                    audioId: track.id,
                    startClientY: e.clientY,
                    origVolume: track.volume
                  };
                }}
                title={`Audio Gain ${Math.round(track.volume * 100)}% — Drag vertically to adjust`}
                style={{ top: `${gainTopPct}%` }}
                className="absolute inset-x-2 z-20 h-[2px] -translate-y-1/2 cursor-ns-resize bg-[#30d158]/75 hover:h-[3px] hover:bg-white"
              />

              {/* Fade-In Corner Handle */}
              <div
                data-clip-action="true"
                onPointerDown={e => {
                  if (e.button !== 0) return;
                  e.stopPropagation();
                  onSelectAudio(track.id);
                  dragRef.current = {
                    kind: "audio-fade",
                    audioId: track.id,
                    edge: "fadeIn",
                    startClientX: e.clientX,
                    origFade: track.fadeIn ?? 0
                  };
                }}
                title={`Audio Fade In (${(track.fadeIn ?? 0).toFixed(1)}s) — Drag horizontally`}
                style={{ left: `${fadeInPct}%` }}
                className="absolute top-0 z-25 h-2.5 w-2.5 cursor-ew-resize rounded-br-[3px] bg-white/70 opacity-0 hover:bg-[#30d158] group-hover:opacity-100"
              />
              {/* Fade-Out Corner Handle */}
              <div
                data-clip-action="true"
                onPointerDown={e => {
                  if (e.button !== 0) return;
                  e.stopPropagation();
                  onSelectAudio(track.id);
                  dragRef.current = {
                    kind: "audio-fade",
                    audioId: track.id,
                    edge: "fadeOut",
                    startClientX: e.clientX,
                    origFade: track.fadeOut ?? 0
                  };
                }}
                title={`Audio Fade Out (${(track.fadeOut ?? 0).toFixed(1)}s) — Drag horizontally`}
                style={{ right: `${fadeOutPct}%` }}
                className="absolute top-0 z-25 h-2.5 w-2.5 cursor-ew-resize rounded-bl-[3px] bg-white/70 opacity-0 hover:bg-[#30d158] group-hover:opacity-100"
              />

              <span className="relative z-10 truncate font-medium">{track.name}</span>
              <div className="relative z-10 flex shrink-0 items-center gap-1">
                {track.duckOnSpeech && (
                  <span className="rounded bg-black/45 px-1 text-[8px] font-semibold text-[#30d158]">DUCK</span>
                )}
                <span className="tabular-nums text-[9px] text-[#30d158]">{Math.round(track.volume * 100)}%</span>
                <button
                  type="button"
                  data-clip-action="true"
                  onClick={e => {
                    e.stopPropagation();
                    onDeleteAudioTrack(track.id);
                  }}
                  title="Delete audio clip"
                  className="flex h-4 w-4 items-center justify-center rounded-[2px] text-[#30d158] opacity-0 hover:bg-[#d11a2a] hover:text-white group-hover:opacity-100 cursor-pointer"
                >
                  <X className="h-2.5 w-2.5" />
                </button>
              </div>
              {/* Audio Right Trim Handle */}
              <div
                data-clip-action="true"
                onPointerDown={e => {
                  if (e.button !== 0) return;
                  e.stopPropagation();
                  onSelectAudio(track.id);
                  dragRef.current = {
                    kind: "audio-trim",
                    audioId: track.id,
                    startClientX: e.clientX,
                    origDur: track.duration
                  };
                }}
                title="Drag to trim audio duration"
                className="absolute inset-y-0 right-0 z-20 w-2 cursor-ew-resize hover:bg-[#30d158]/75"
              />
            </div>
          );
        })}
      </div>
    );
  };

  const transitionTargetClip = transitionPopover
    ? clips.find(c => c.id === transitionPopover.clipId) ?? null
    : null;
  const speedTargetClip = speedPopoverClipId
    ? clips.find(c => c.id === speedPopoverClipId) ?? null
    : null;
  const activeToolMeta = TOOL_BUTTONS.find(t => t.id === activeTool) ?? TOOL_BUTTONS[0];

  return (
    <section
      className="video-timeline relative flex shrink-0 gap-[2px] bg-[#000000] px-[2px] pb-[2px]"
      style={{ height: `${timelineHeight}px` }}
    >
      {/* Far-Left Vertical DRIX Pro NLE Tool Palette (9 Real Tools) */}
      <div
        aria-label="Timeline editing tools"
        className="flex w-[34px] shrink-0 flex-col items-center gap-0.5 overflow-y-auto border border-white/[0.08] bg-[rgba(8,8,12,0.68)] py-1 select-none"
      >
        {TOOL_BUTTONS.map(tool => {
          const Icon = tool.icon;
          const isActive = activeTool === tool.id;
          return (
            <button
              key={tool.id}
              type="button"
              onClick={() => onSetActiveTool(tool.id)}
              title={tool.desc}
              className={`relative flex h-6 w-6 shrink-0 items-center justify-center rounded-[2px] cursor-pointer ${
                isActive
                  ? "bg-[#d11a2a] text-white"
                  : "text-[#a1a1aa] hover:bg-[rgba(18,18,24,0.58)] hover:text-white"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span className="pointer-events-none absolute bottom-0 right-0.5 font-mono text-[6.5px] leading-none opacity-65">
                {tool.keyCap}
              </span>
            </button>
          );
        })}
      </div>

      {/* Center Pure-Black Multi-Track Workstation Container */}
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden border border-white/[0.08] bg-[rgba(8,8,12,0.68)]">
        {/* Top Precision Timeline Toolbar */}
        <div className="flex h-8 shrink-0 items-center justify-between gap-2 border-b border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2">
          {/* Left Action Cluster */}
          <div className="flex min-w-0 items-center gap-1 overflow-x-auto">
            <button
              type="button"
              onClick={onUndo}
              disabled={!canUndo}
              title="Undo (Ctrl+Z)"
              className="flex h-6 w-6 shrink-0 items-center justify-center rounded-[2px] text-[#a1a1aa] hover:bg-[rgba(18,18,24,0.58)] hover:text-white disabled:opacity-25 cursor-pointer"
            >
              <Undo2 className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={onRedo}
              disabled={!canRedo}
              title="Redo (Ctrl+Shift+Z)"
              className="flex h-6 w-6 shrink-0 items-center justify-center rounded-[2px] text-[#a1a1aa] hover:bg-[rgba(18,18,24,0.58)] hover:text-white disabled:opacity-25 cursor-pointer"
            >
              <Redo2 className="h-3.5 w-3.5" />
            </button>

            <div className="h-4 w-px shrink-0 bg-[rgba(18,18,24,0.58)]" />

            <button
              type="button"
              onClick={onSplitAtPlayhead}
              disabled={!selected}
              title="Split Selected Clip at Playhead"
              className="inline-flex h-6 shrink-0 items-center gap-1 rounded-[2px] border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2 text-[10.5px] font-medium text-[#f5f5f7] hover:border-[#ff3746]/45 hover:text-white disabled:opacity-30 cursor-pointer"
            >
              <Scissors className="h-3 w-3" />
              <span>Cut</span>
            </button>

            <button
              type="button"
              onClick={onSplitAllTracks}
              disabled={!clips.length}
              title="Split All Tracks at Playhead (Ctrl+K)"
              className="hidden h-6 shrink-0 items-center gap-1 rounded-[2px] border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-1.5 text-[10px] font-medium text-[#a1a1aa] hover:border-[#ff3746]/45 hover:text-white disabled:opacity-30 xl:inline-flex cursor-pointer"
            >
              <span>Cut All</span>
            </button>

            <button
              type="button"
              onClick={onRippleTrimStart}
              disabled={!selected}
              title="Ripple Trim Clip Start to Playhead (Q)"
              className="hidden h-6 shrink-0 items-center rounded-[2px] border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-1.5 text-[10px] font-medium text-[#a1a1aa] hover:border-[#ff3746]/45 hover:text-white disabled:opacity-30 md:inline-flex cursor-pointer"
            >
              Trim In
            </button>
            <button
              type="button"
              onClick={onRippleTrimEnd}
              disabled={!selected}
              title="Ripple Trim Clip End to Playhead (W)"
              className="hidden h-6 shrink-0 items-center rounded-[2px] border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-1.5 text-[10px] font-medium text-[#a1a1aa] hover:border-[#ff3746]/45 hover:text-white disabled:opacity-30 md:inline-flex cursor-pointer"
            >
              Trim Out
            </button>

            <button
              type="button"
              disabled={!selected}
              onClick={() => {
                if (!selected) return;
                setTransitionPopover(curr =>
                  curr?.clipId === selected.id ? null : { clipId: selected.id, category: "All" }
                );
              }}
              title="Add or Edit Transition on Selected Clip (31 DRIX Transitions)"
              className={`inline-flex h-6 shrink-0 items-center gap-1 rounded-[2px] border px-2 text-[10.5px] font-medium disabled:opacity-30 cursor-pointer ${
                selected && selected.transitionIn !== "none"
                  ? "border-[#ffd60a]/40 bg-[rgba(255,214,10,0.14)] text-[#ffd60a]"
                  : "border-white/[0.08] bg-[rgba(8,8,12,0.68)] text-[#f5f5f7] hover:border-[#ff3746]/45 hover:text-white"
              }`}
            >
              <Layers className="h-3 w-3" />
              <span>Transition</span>
            </button>

            <button
              type="button"
              disabled={!selected}
              onClick={() => selected && onReorderClipDirection(selected.id, -1)}
              title="Swap Selected Clip Left"
              className="flex h-6 w-6 shrink-0 items-center justify-center rounded-[2px] border border-white/[0.08] bg-[rgba(8,8,12,0.68)] text-[#a1a1aa] hover:border-[#ff3746]/45 hover:text-white disabled:opacity-30 cursor-pointer"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              disabled={!selected}
              onClick={() => selected && onReorderClipDirection(selected.id, 1)}
              title="Swap Selected Clip Right"
              className="flex h-6 w-6 shrink-0 items-center justify-center rounded-[2px] border border-white/[0.08] bg-[rgba(8,8,12,0.68)] text-[#a1a1aa] hover:border-[#ff3746]/45 hover:text-white disabled:opacity-30 cursor-pointer"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              disabled={!selected}
              onClick={() => selected && onDuplicateClip(selected.id)}
              title="Duplicate Selected Clip"
              className="flex h-6 w-6 shrink-0 items-center justify-center rounded-[2px] text-[#a1a1aa] hover:bg-[rgba(18,18,24,0.58)] hover:text-white disabled:opacity-30 cursor-pointer"
            >
              <Copy className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              disabled={!selected}
              onClick={onStampKeyframe}
              title="Stamp / Remove Keyframe at Playhead"
              className="hidden h-6 w-6 shrink-0 items-center justify-center rounded-[2px] text-[#a1a1aa] hover:bg-[rgba(18,18,24,0.58)] hover:text-[#ffd60a] disabled:opacity-30 sm:flex cursor-pointer"
            >
              <Diamond className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              disabled={!selected}
              onClick={onInsertFreezeFrame}
              title="Insert 2s Freeze Frame at Playhead"
              className="hidden h-6 w-6 shrink-0 items-center justify-center rounded-[2px] text-[#a1a1aa] hover:bg-[rgba(18,18,24,0.58)] hover:text-white disabled:opacity-30 lg:flex cursor-pointer"
            >
              <Camera className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              disabled={activeSelectedSet.size === 0 && !selectedAudioId && !selectedCaptionId}
              onClick={() => {
                if (activeSelectedSet.size > 1) onDeleteSelectedGroup(Array.from(activeSelectedSet), true);
                else if (selected) onRippleDeleteClip(selected.id);
                else if (selectedAudioId) onDeleteAudioTrack(selectedAudioId);
                else if (selectedCaptionId) onDeleteCaption(selectedCaptionId);
              }}
              title="Delete Selected Item(s) & Close Gap (Shift+Del)"
              className="inline-flex h-6 shrink-0 items-center gap-1 rounded-[2px] border border-[#ff3746]/45 bg-[rgba(209,26,42,0.16)] px-2 text-[10.5px] font-medium text-[#ff453a] hover:border-[#ff3746]/45 hover:bg-[#d11a2a] hover:text-white disabled:opacity-30 cursor-pointer"
            >
              <Trash2 className="h-3 w-3" />
              <span className="hidden sm:inline">
                {activeSelectedSet.size > 1 ? `Delete (${activeSelectedSet.size})` : "Delete"}
              </span>
            </button>

            {/* Pro Sequence Operations Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={e => {
                  e.stopPropagation();
                  setBatchMenuOpen(v => !v);
                }}
                title="Sequence batch operations & quick inserts"
                className="inline-flex h-6 shrink-0 items-center gap-1 rounded-[2px] border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2 text-[10px] font-medium text-[#f5f5f7] hover:border-white/[0.11] hover:text-white cursor-pointer"
              >
                <span>Sequence</span>
                <ChevronDown className="h-3 w-3" />
              </button>
              {batchMenuOpen && (
                <div
                  onPointerDown={e => e.stopPropagation()}
                  className="absolute left-0 top-7 z-50 w-52 rounded-[3px] border border-white/[0.08] bg-[rgba(8,8,12,0.68)] py-1 text-[11px] text-[#f5f5f7] shadow-2xl"
                >
                  <button
                    type="button"
                    onClick={() => { onCloseAllGaps(); setBatchMenuOpen(false); }}
                    className="flex w-full items-center justify-between px-3 py-1.5 text-left hover:bg-[rgba(18,18,24,0.58)] cursor-pointer"
                  >
                    <span>Close All V1 Gaps</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => { onEqualizeDurations(1.5); setBatchMenuOpen(false); }}
                    className="flex w-full items-center justify-between px-3 py-1.5 text-left hover:bg-[rgba(18,18,24,0.58)] cursor-pointer"
                  >
                    <span>Fast Montage Cuts (1.5s)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => { onEqualizeDurations(2.5); setBatchMenuOpen(false); }}
                    className="flex w-full items-center justify-between px-3 py-1.5 text-left hover:bg-[rgba(18,18,24,0.58)] cursor-pointer"
                  >
                    <span>Balanced Cuts (2.5s)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => { onReverseClipOrder(); setBatchMenuOpen(false); }}
                    className="flex w-full items-center justify-between px-3 py-1.5 text-left hover:bg-[rgba(18,18,24,0.58)] cursor-pointer"
                  >
                    <span>Reverse Clip Order</span>
                  </button>
                  <button
                    type="button"
                    disabled={detectedBeats.length === 0}
                    onClick={() => { onAlignToBeats(); setBatchMenuOpen(false); }}
                    className="flex w-full items-center justify-between px-3 py-1.5 text-left hover:bg-[rgba(18,18,24,0.58)] disabled:opacity-35 cursor-pointer"
                  >
                    <span>Align Cuts to Beats</span>
                    <span className="tabular-nums text-[9.5px] text-[#ffd60a]">{detectedBeats.length}</span>
                  </button>
                  <div className="my-1 h-px bg-[rgba(18,18,24,0.58)]" />
                  <button
                    type="button"
                    onClick={() => { onInsertMatteAt(); setBatchMenuOpen(false); }}
                    className="flex w-full items-center justify-between px-3 py-1.5 text-left hover:bg-[rgba(18,18,24,0.58)] cursor-pointer"
                  >
                    <span>Insert Black Title Slate</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => { onAddTextAt(); setBatchMenuOpen(false); }}
                    className="flex w-full items-center justify-between px-3 py-1.5 text-left hover:bg-[rgba(18,18,24,0.58)] cursor-pointer"
                  >
                    <span>Add Title Graphic (G1)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => { onAddCaptionAt(); setBatchMenuOpen(false); }}
                    className="flex w-full items-center justify-between px-3 py-1.5 text-left hover:bg-[rgba(18,18,24,0.58)] cursor-pointer"
                  >
                    <span>Add Caption Cue (C1)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => { onOpenVoiceoverModal(); setBatchMenuOpen(false); }}
                    className="flex w-full items-center justify-between px-3 py-1.5 text-left hover:bg-[rgba(18,18,24,0.58)] cursor-pointer"
                  >
                    <span>Record Voiceover (A2)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => { onOpenAudioGenModal(); setBatchMenuOpen(false); }}
                    className="flex w-full items-center justify-between px-3 py-1.5 text-left hover:bg-[rgba(18,18,24,0.58)] cursor-pointer"
                  >
                    <span>Generate Studio Audio Bed</span>
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Right Toggle & Zoom Cluster */}
          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={onToggleSnap}
              title={snapEnabled ? "Magnetic Snap: ON (S)" : "Magnetic Snap: OFF (S)"}
              className={`flex h-6 w-6 items-center justify-center rounded-[2px] cursor-pointer ${
                snapEnabled ? "bg-[rgba(209,26,42,0.16)] text-[#ff453a]" : "text-[#71717a] hover:text-white"
              }`}
            >
              <Magnet className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={onToggleMagneticMode}
              title={magneticMode ? "Magnetic Auto-Ripple ON (V1 stays tightly packed)" : "Free Placement Mode (clips stay anywhere)"}
              className={`hidden h-6 items-center gap-1 rounded-[2px] border px-1.5 text-[10px] font-medium sm:inline-flex cursor-pointer ${
                magneticMode
                  ? "border-[#ff3746]/45 bg-[rgba(209,26,42,0.16)] text-white"
                  : "border-white/[0.08] bg-[rgba(8,8,12,0.68)] text-[#a1a1aa] hover:text-white"
              }`}
            >
              <span>{magneticMode ? "Magnetic" : "Free"}</span>
            </button>
            <button
              type="button"
              onClick={onToggleLinkedSelection}
              title={linkedSelection ? "Linked Video+Audio Selection: ON" : "Linked Selection: OFF"}
              className={`hidden h-6 w-6 items-center justify-center rounded-[2px] md:flex cursor-pointer ${
                linkedSelection ? "bg-[rgba(18,18,24,0.58)] text-white" : "text-[#71717a] hover:text-white"
              }`}
            >
              <Link2 className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={onToggleLoop}
              title={loopEnabled ? "Loop Playback / Work Area: ON" : "Loop Playback: OFF"}
              className={`hidden h-6 w-6 items-center justify-center rounded-[2px] md:flex cursor-pointer ${
                loopEnabled ? "bg-[rgba(209,26,42,0.16)] text-[#ff453a]" : "text-[#71717a] hover:text-white"
              }`}
            >
              <Repeat className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onAddMarkerAt()}
              disabled={!clips.length}
              title="Add Timeline Marker (M)"
              className="flex h-6 w-6 items-center justify-center rounded-[2px] text-[#a1a1aa] hover:bg-[rgba(18,18,24,0.58)] hover:text-[#30d158] disabled:opacity-30 cursor-pointer"
            >
              <Bookmark className="h-3.5 w-3.5" />
            </button>

            <div className="mx-0.5 h-4 w-px bg-[rgba(18,18,24,0.58)]" />

            {/* Track Height Density Switcher (S / M / L) */}
            <div className="hidden items-center rounded-[2px] border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-0.5 lg:flex">
              {(
                [
                  ["compact", "S"],
                  ["standard", "M"],
                  ["tall", "L"]
                ] as const
              ).map(([d, lbl]) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setTrackDensity(d)}
                  title={`Track height: ${d}`}
                  className={`h-4 w-5 rounded-[1px] text-[9px] font-semibold cursor-pointer ${
                    trackDensity === d ? "bg-[rgba(18,18,24,0.58)] text-white" : "text-[#71717a] hover:text-white"
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>

            <div className="mx-0.5 hidden h-4 w-px bg-[rgba(18,18,24,0.58)] lg:block" />

            {/* Zoom 0.25x .. 16x */}
            <button
              type="button"
              onClick={() => onSetZoom(Math.max(0.25, Number((timelineZoom * 0.75).toFixed(2))))}
              aria-label="Zoom out timeline"
              className="flex h-6 w-5 items-center justify-center text-[#a1a1aa] hover:text-white cursor-pointer"
            >
              <ZoomOut className="h-3.5 w-3.5" />
            </button>
            <input
              aria-label="Timeline zoom"
              type="range"
              min={0.25}
              max={16}
              step={0.25}
              value={timelineZoom}
              onChange={e => onSetZoom(Number(e.target.value))}
              className="hidden w-16 accent-[#d11a2a] md:block"
            />
            <button
              type="button"
              onClick={() => onSetZoom(Math.min(16, Number((timelineZoom * 1.35).toFixed(2))))}
              aria-label="Zoom in timeline"
              className="flex h-6 w-5 items-center justify-center text-[#a1a1aa] hover:text-white cursor-pointer"
            >
              <ZoomIn className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onSetZoom(1)}
              title="Zoom to Fit (\\)"
              className="rounded-[2px] border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-1.5 py-0.5 tabular-nums text-[9.5px] font-medium text-[#f5f5f7] hover:border-[#ff3746]/45 hover:text-white cursor-pointer"
            >
              {timelineZoom === 1 ? "Fit" : `${timelineZoom.toFixed(1)}×`}
            </button>
            <input
              aria-label="Timeline panel height"
              type="range"
              min={150}
              max={560}
              step={10}
              value={timelineHeight}
              onChange={e => onSetHeight(Number(e.target.value))}
              className="hidden w-12 accent-[#d11a2a] 2xl:block"
              title="Adjust timeline height (or drag top splitter)"
            />
          </div>
        </div>

        {/* Scrollable Multi-Track Body */}
        <div
          ref={scrollBodyRef}
          onScroll={syncScrollMinimap}
          onWheel={e => {
            if (e.ctrlKey || e.metaKey) {
              e.preventDefault();
              const factor = e.deltaY < 0 ? 1.25 : 0.8;
              onSetZoom(Math.max(0.25, Math.min(16, Number((timelineZoom * factor).toFixed(2)))));
            }
          }}
          className="flex min-h-0 flex-1 overflow-x-auto overflow-y-auto bg-[rgba(8,8,12,0.68)]"
        >
          {/* Sticky Left Track Headers Column (h-max + self-start + shrink-0 rows keep headers 1:1 pixel-locked to lanes!) */}
          <div className="sticky left-0 z-30 flex h-max w-[156px] shrink-0 self-start flex-col border-r border-white/[0.08] bg-[rgba(8,8,12,0.68)]">
            {/* SMPTE Timecode + Work Range Quick Controls */}
            <div className="sticky top-0 z-35 flex h-9 shrink-0 items-center justify-between border-b border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2">
              <span className="font-mono text-[11px] font-semibold tracking-wide text-white">
                {formatTimecode(sequenceTime, fps)}
              </span>
              <div className="flex items-center gap-0.5">
                <button
                  type="button"
                  onClick={() =>
                    onSetWorkRange({
                      start: Number(sequenceTime.toFixed(2)),
                      end: Math.max(Number((sequenceTime + 1).toFixed(2)), workRange?.end ?? sequenceDuration)
                    })
                  }
                  title="Mark Work Area In (I)"
                  className="rounded-[2px] px-1 text-[9.5px] font-semibold text-[#a1a1aa] hover:bg-[rgba(18,18,24,0.58)] hover:text-white cursor-pointer"
                >
                  I
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onSetWorkRange({
                      start: Math.min(workRange?.start ?? 0, Number(Math.max(0, sequenceTime - 1).toFixed(2))),
                      end: Number(sequenceTime.toFixed(2))
                    })
                  }
                  title="Mark Work Area Out (O)"
                  className="rounded-[2px] px-1 text-[9.5px] font-semibold text-[#a1a1aa] hover:bg-[rgba(18,18,24,0.58)] hover:text-white cursor-pointer"
                >
                  O
                </button>
                {workRange && (
                  <button
                    type="button"
                    onClick={() => onSetWorkRange(null)}
                    title="Clear Work Area Range"
                    className="rounded-[2px] px-0.5 text-[#ff453a] hover:bg-[rgba(209,26,42,0.16)] cursor-pointer"
                  >
                    <X className="h-3 w-3" />
                  </button>
                )}
              </div>
            </div>

            {/* G1 Titles & Graphics Header */}
            <div
              style={{ height: `${laneH.g1}px` }}
              className="flex shrink-0 items-center justify-between border-b border-white/[0.08] px-2 text-[10px]"
            >
              <div className="flex items-center gap-1.5">
                <span className="rounded-[2px] bg-[rgba(18,18,24,0.58)] px-1 text-[9px] font-bold text-[#ff453a]">G1</span>
                <span className="text-[#a1a1aa]">Titles</span>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => onAddTextAt()}
                  title="Add Title Graphic at Playhead"
                  className="text-[#71717a] hover:text-[#ff453a] cursor-pointer"
                >
                  <Plus className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  onClick={() => onToggleTrackState("g1Locked")}
                  title="Lock G1"
                  className="text-[#71717a] hover:text-white cursor-pointer"
                >
                  {trackState.g1Locked ? <Lock className="h-3 w-3 text-[#ff453a]" /> : <Unlock className="h-3 w-3" />}
                </button>
                <button
                  type="button"
                  onClick={() => onToggleTrackState("g1Visible")}
                  title="Toggle G1 Visibility"
                  className="text-[#71717a] hover:text-white cursor-pointer"
                >
                  {trackState.g1Visible ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3 text-[#ff453a]" />}
                </button>
              </div>
            </div>

            {/* C1 Captions Header */}
            <div
              style={{ height: `${laneH.c1}px` }}
              className="flex shrink-0 items-center justify-between border-b border-white/[0.08] px-2 text-[10px]"
            >
              <div className="flex items-center gap-1.5">
                <span className="rounded-[2px] bg-[rgba(255,214,10,0.14)] px-1 text-[9px] font-bold text-[#ffd60a]">C1</span>
                <span className="text-[#a1a1aa]">Captions</span>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => onAddCaptionAt()}
                  title="Add Caption at Playhead"
                  className="text-[#71717a] hover:text-[#ffd60a] cursor-pointer"
                >
                  <Plus className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  onClick={() => onToggleTrackState("ccVisible")}
                  title="Toggle Captions Visibility"
                  className="text-[#71717a] hover:text-white cursor-pointer"
                >
                  {trackState.ccVisible ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3 text-[#ff453a]" />}
                </button>
              </div>
            </div>

            {/* V3 Header */}
            <div
              style={{ height: `${laneH.v3}px` }}
              className="flex shrink-0 items-center justify-between border-b border-white/[0.08] px-2 text-[10px]"
            >
              <div className="flex items-center gap-1.5">
                <span className="font-semibold text-[#a1a1aa]">V3</span>
                <span className="text-[9px] text-[#71717a]">Overlay</span>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onToggleTrackState("v3Locked")}
                  title="Lock V3"
                  className="text-[#71717a] hover:text-white cursor-pointer"
                >
                  {trackState.v3Locked ? <Lock className="h-3 w-3 text-[#ff453a]" /> : <Unlock className="h-3 w-3" />}
                </button>
                <button
                  type="button"
                  onClick={() => onToggleTrackState("v3Visible")}
                  title="Toggle V3 Visibility"
                  className="text-[#71717a] hover:text-white cursor-pointer"
                >
                  {trackState.v3Visible ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3 text-[#ff453a]" />}
                </button>
              </div>
            </div>

            {/* V2 Header */}
            <div
              style={{ height: `${laneH.v2}px` }}
              className="flex shrink-0 items-center justify-between border-b border-white/[0.08] px-2 text-[10px]"
            >
              <div className="flex items-center gap-1.5">
                <span className="font-semibold text-[#a1a1aa]">V2</span>
                <span className="text-[9px] text-[#71717a]">PIP / Logo</span>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onToggleTrackState("v2Locked")}
                  title="Lock V2"
                  className="text-[#71717a] hover:text-white cursor-pointer"
                >
                  {trackState.v2Locked ? <Lock className="h-3 w-3 text-[#ff453a]" /> : <Unlock className="h-3 w-3" />}
                </button>
                <button
                  type="button"
                  onClick={() => onToggleTrackState("v2Visible")}
                  title="Toggle V2 Visibility"
                  className="text-[#71717a] hover:text-white cursor-pointer"
                >
                  {trackState.v2Visible ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3 text-[#ff453a]" />}
                </button>
              </div>
            </div>

            {/* V1 Main Video Header + Utility Strip */}
            <div
              style={{ height: `${laneH.v1}px` }}
              className="flex shrink-0 flex-col justify-between border-b border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2 py-1.5 text-[10px]"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <span className="rounded-[2px] bg-[#d11a2a] px-1.5 py-0.5 text-[9.5px] font-bold text-white">
                    V1
                  </span>
                  <span className="text-[10px] font-medium text-[#f5f5f7]">Program</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onToggleTrackState("v1Locked")}
                    title="Lock V1"
                    className="text-[#71717a] hover:text-white cursor-pointer"
                  >
                    {trackState.v1Locked ? <Lock className="h-3 w-3 text-[#ff453a]" /> : <Unlock className="h-3 w-3" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleTrackState("v1Visible")}
                    title="Toggle V1 Visibility"
                    className="text-[#71717a] hover:text-white cursor-pointer"
                  >
                    {trackState.v1Visible ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3 text-[#ff453a]" />}
                  </button>
                </div>
              </div>
              {trackDensity !== "compact" && (
                <div className="grid grid-cols-3 gap-1">
                  <button
                    type="button"
                    onClick={() => onToggleTrackState("a1Muted")}
                    title={trackState.a1Muted ? "Unmute Clip Audio" : "Mute Clip Audio"}
                    className={`flex h-5 items-center justify-center rounded-[2px] border cursor-pointer ${
                      trackState.a1Muted
                        ? "border-[#ff3746]/45 bg-[rgba(209,26,42,0.16)] text-[#ff453a]"
                        : "border-white/[0.08] bg-[rgba(8,8,12,0.68)] text-[#a1a1aa] hover:text-white"
                    }`}
                  >
                    {trackState.a1Muted ? <VolumeX className="h-3 w-3" /> : <Volume2 className="h-3 w-3" />}
                  </button>
                  <button
                    type="button"
                    disabled={analyzingAudio || !selected}
                    onClick={onOpenSmartClipper}
                    title="Smart Clipper — Remove Silent Pauses"
                    className="flex h-5 items-center justify-center rounded-[2px] border border-white/[0.08] bg-[rgba(8,8,12,0.68)] text-[#a1a1aa] hover:border-[#ff3746]/45 hover:text-white disabled:opacity-35 cursor-pointer"
                  >
                    <Scissors className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    onClick={onOpenCoverModal}
                    title="Project Cover Thumbnail"
                    className={`flex h-5 items-center justify-center rounded-[2px] border cursor-pointer ${
                      hasCover
                        ? "border-[#30d158]/35 bg-[rgba(48,209,88,0.14)] text-[#30d158]"
                        : "border-white/[0.08] bg-[rgba(8,8,12,0.68)] text-[#a1a1aa] hover:border-[#ff3746]/45 hover:text-white"
                    }`}
                  >
                    <ImageIcon className="h-3 w-3" />
                  </button>
                </div>
              )}
            </div>

            {/* A1 Embedded Audio Header (with Solo S & Mute M) */}
            <div
              style={{ height: `${laneH.a1}px` }}
              className="flex shrink-0 items-center justify-between border-b border-white/[0.08] px-2 text-[10px]"
            >
              <div className="flex items-center gap-1.5">
                <span className="rounded-[2px] bg-[rgba(48,209,88,0.14)] px-1.5 py-0.5 text-[9.5px] font-bold text-[#30d158]">
                  A1
                </span>
                <span className="text-[#a1a1aa]">Audio</span>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => onToggleTrackState("a1Solo")}
                  title="Solo A1"
                  className={`flex h-4 w-4 items-center justify-center rounded-[2px] text-[9px] font-bold cursor-pointer ${
                    trackState.a1Solo ? "bg-[#ffd60a] text-black" : "bg-[rgba(8,8,12,0.68)] text-[#71717a] hover:text-white"
                  }`}
                >
                  S
                </button>
                <button
                  type="button"
                  onClick={() => onToggleTrackState("a1Muted")}
                  title="Mute A1"
                  className={`flex h-4 w-4 items-center justify-center rounded-[2px] text-[9px] font-bold cursor-pointer ${
                    trackState.a1Muted ? "bg-[#d11a2a] text-white" : "bg-[rgba(8,8,12,0.68)] text-[#71717a] hover:text-white"
                  }`}
                >
                  M
                </button>
              </div>
            </div>

            {/* A2 Music / Voiceover Header */}
            <div
              style={{ height: `${laneH.a2}px` }}
              className="flex shrink-0 items-center justify-between border-b border-white/[0.08] px-2 text-[10px]"
            >
              <div className="flex items-center gap-1.5">
                <span className="font-semibold text-[#30d158]">A2</span>
                <span className="text-[#71717a]">VO / Music</span>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={onOpenVoiceoverModal}
                  title="Record Live Voiceover onto A2"
                  className="text-[#71717a] hover:text-[#ff453a] cursor-pointer"
                >
                  <Mic className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  onClick={() => onToggleTrackState("a2Solo")}
                  title="Solo A2"
                  className={`flex h-4 w-4 items-center justify-center rounded-[2px] text-[9px] font-bold cursor-pointer ${
                    trackState.a2Solo ? "bg-[#ffd60a] text-black" : "bg-[rgba(8,8,12,0.68)] text-[#71717a] hover:text-white"
                  }`}
                >
                  S
                </button>
                <button
                  type="button"
                  onClick={() => onToggleTrackState("a2Muted")}
                  title="Mute A2"
                  className={`flex h-4 w-4 items-center justify-center rounded-[2px] text-[9px] font-bold cursor-pointer ${
                    trackState.a2Muted ? "bg-[#d11a2a] text-white" : "bg-[rgba(8,8,12,0.68)] text-[#71717a] hover:text-white"
                  }`}
                >
                  M
                </button>
              </div>
            </div>

            {/* A3 SFX / Bed Header */}
            <div
              style={{ height: `${laneH.a3}px` }}
              className="flex shrink-0 items-center justify-between border-b border-white/[0.08] px-2 text-[10px]"
            >
              <div className="flex items-center gap-1.5">
                <span className="font-semibold text-[#30d158]">A3</span>
                <span className="text-[#71717a]">SFX / Bed</span>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={onOpenAudioGenModal}
                  title="Generate Studio Audio Bed / SFX"
                  className="text-[#71717a] hover:text-[#30d158] cursor-pointer"
                >
                  <AudioWaveform className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  onClick={() => onToggleTrackState("a3Solo")}
                  title="Solo A3"
                  className={`flex h-4 w-4 items-center justify-center rounded-[2px] text-[9px] font-bold cursor-pointer ${
                    trackState.a3Solo ? "bg-[#ffd60a] text-black" : "bg-[rgba(8,8,12,0.68)] text-[#71717a] hover:text-white"
                  }`}
                >
                  S
                </button>
                <button
                  type="button"
                  onClick={() => onToggleTrackState("a3Muted")}
                  title="Mute A3"
                  className={`flex h-4 w-4 items-center justify-center rounded-[2px] text-[9px] font-bold cursor-pointer ${
                    trackState.a3Muted ? "bg-[#d11a2a] text-white" : "bg-[rgba(8,8,12,0.68)] text-[#71717a] hover:text-white"
                  }`}
                >
                  M
                </button>
              </div>
            </div>
          </div>

          {/* Right Scrollable Multi-Track Lanes Canvas */}
          <div
            ref={lanesContainerRef}
            onPointerMove={e => {
              if (activeTool === "razor") {
                setRazorHoverSec(clientXToTime(e.clientX));
              } else if (razorHoverSec !== null) {
                setRazorHoverSec(null);
              }
            }}
            onPointerLeave={() => setRazorHoverSec(null)}
            className="relative h-max flex-1 self-start bg-[rgba(8,8,12,0.68)]"
            style={{ minWidth: `${Math.max(100, Math.round(timelineZoom * 100))}%` }}
          >
            {/* Full-Height Broadcast Crimson Playhead Needle */}
            <div
              className="pointer-events-none absolute top-0 bottom-0 z-40 w-[1.5px] bg-[#d11a2a]"
              style={{ left: `${playheadPercent}%` }}
            >
              <div
                className="absolute -left-[5px] top-0 h-3 w-[11px] bg-[#d11a2a]"
                style={{ clipPath: "polygon(0 0, 100% 0, 100% 58%, 50% 100%, 0 58%)" }}
              />
            </div>

            {/* Live Razor Blade Hover Guide Line */}
            {activeTool === "razor" && razorHoverSec !== null && (
              <div
                className="pointer-events-none absolute top-0 bottom-0 z-45 w-[1px] border-l border-dashed border-[#ff3746]/45"
                style={{ left: `${(razorHoverSec / displaySpan) * 100}%` }}
              >
                <span className="absolute left-1 top-1 rounded-[2px] bg-[#d11a2a] px-1 font-mono text-[8.5px] font-semibold text-white">
                  Cut {formatTimecode(razorHoverSec, fps)}
                </span>
              </div>
            )}

            {/* Live Magnetic Snap Guide Line */}
            {snapGuideSec !== null && (
              <div
                className="pointer-events-none absolute top-0 bottom-0 z-45 w-[1px] border-l border-dashed border-[#ffd60a]/40"
                style={{ left: `${(snapGuideSec / displaySpan) * 100}%` }}
              >
                <span className="absolute left-1 top-1 rounded-[2px] bg-[#ffd60a] px-1 font-mono text-[8.5px] font-bold text-black">
                  {formatTimecode(snapGuideSec, fps)}
                </span>
              </div>
            )}

            {/* Marquee Multi-Selection Box */}
            {marqueeBox && (
              <div
                style={{
                  left: `${marqueeBox.left}px`,
                  top: `${marqueeBox.top}px`,
                  width: `${marqueeBox.width}px`,
                  height: `${marqueeBox.height}px`
                }}
                className="pointer-events-none absolute z-45 border border-[#ff3746]/45 bg-[#d11a2a]/15"
              />
            )}

            {/* Timecode Ruler + Work Area Bar + Beat Grid + Draggable Markers */}
            <div
              role="slider"
              tabIndex={sequenceDuration > 0 ? 0 : -1}
              aria-label="Timeline playhead"
              aria-orientation="horizontal"
              aria-valuemin={0}
              aria-valuemax={Math.round(sequenceDuration)}
              aria-valuenow={Math.round(sequenceTime)}
              onPointerDown={e => {
                if (e.button !== 0 || !sequenceDuration) return;
                if ((e.target as HTMLElement).closest("[data-ruler-action]")) return;
                scrubbingRulerRef.current = true;
                e.currentTarget.setPointerCapture(e.pointerId);
                handleRulerPointer(e.clientX, e.currentTarget);
              }}
              onPointerMove={e => {
                if (!scrubbingRulerRef.current || !sequenceDuration) return;
                handleRulerPointer(e.clientX, e.currentTarget);
              }}
              onPointerUp={e => {
                scrubbingRulerRef.current = false;
                if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
              }}
              onPointerCancel={e => {
                scrubbingRulerRef.current = false;
                if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
              }}
              className="nle-ruler-ticks sticky top-0 z-30 flex h-9 touch-none cursor-ew-resize items-center justify-between border-b border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2 pb-2 font-mono text-[9.5px] text-[#71717a] select-none"
            >
              {Array.from({ length: rulerTickCount + 1 }, (_, i) => (
                <span key={i}>{formatTimecode((displaySpan / rulerTickCount) * i, fps)}</span>
              ))}

              {/* Active Sequence Coverage Bar */}
              {clips.length > 0 && (
                <div
                  className="pointer-events-none absolute bottom-0 left-0 h-[2px] bg-[#30d158]/75"
                  style={{ width: `${Math.min(100, (sequenceDuration / displaySpan) * 100)}%` }}
                />
              )}

              {/* Detected Audio Beat-Grid Ticks */}
              {detectedBeats.map((beatSec, bi) => (
                <div
                  key={`beat-${bi}`}
                  title={`Beat @ ${beatSec.toFixed(2)}s`}
                  style={{ left: `${(beatSec / displaySpan) * 100}%` }}
                  className="pointer-events-none absolute bottom-0 h-2 w-[1.5px] bg-[#ffd60a]/70"
                />
              ))}

              {/* Draggable Work Area In/Out Range Bar */}
              {workRange && (
                <div
                  data-ruler-action="true"
                  style={{
                    left: `${(workRange.start / displaySpan) * 100}%`,
                    width: `${Math.max(1.5, ((workRange.end - workRange.start) / displaySpan) * 100)}%`
                  }}
                  className="absolute bottom-0 top-[22px] z-30 flex items-center justify-between border-x-2 border-[#ff3746]/45 bg-[#d11a2a]/25"
                >
                  <div
                    data-ruler-action="true"
                    onPointerDown={e => {
                      e.stopPropagation();
                      dragRef.current = {
                        kind: "work-range",
                        edge: "start",
                        startClientX: e.clientX,
                        origStart: workRange.start,
                        origEnd: workRange.end
                      };
                    }}
                    title="Drag Work Area In"
                    className="h-full w-2 -translate-x-1 cursor-ew-resize bg-[#d11a2a]"
                  />
                  <div className="flex items-center gap-1 px-1">
                    <button
                      type="button"
                      data-ruler-action="true"
                      onClick={e => {
                        e.stopPropagation();
                        onExtractWorkRange(false);
                      }}
                      title="Lift Work Area (remove range leaving gap)"
                      className="rounded-[1px] bg-black/80 px-1 font-sans text-[8px] font-semibold text-white hover:bg-[#d11a2a] cursor-pointer"
                    >
                      Lift
                    </button>
                    <button
                      type="button"
                      data-ruler-action="true"
                      onClick={e => {
                        e.stopPropagation();
                        onExtractWorkRange(true);
                      }}
                      title="Ripple Extract Work Area (remove range & close gap)"
                      className="rounded-[1px] bg-black/80 px-1 font-sans text-[8px] font-semibold text-white hover:bg-[#d11a2a] cursor-pointer"
                    >
                      Extract
                    </button>
                  </div>
                  <div
                    data-ruler-action="true"
                    onPointerDown={e => {
                      e.stopPropagation();
                      dragRef.current = {
                        kind: "work-range",
                        edge: "end",
                        startClientX: e.clientX,
                        origStart: workRange.start,
                        origEnd: workRange.end
                      };
                    }}
                    title="Drag Work Area Out"
                    className="h-full w-2 translate-x-1 cursor-ew-resize bg-[#d11a2a]"
                  />
                </div>
              )}

              {/* Draggable & Editable Markers */}
              {markers.map(m => {
                const mColor =
                  m.color === "red"
                    ? "text-[#ff453a]"
                    : m.color === "amber"
                      ? "text-[#ffd60a]"
                      : m.color === "blue"
                        ? "text-[#f5f5f7]"
                        : "text-[#30d158]";
                return (
                  <button
                    key={m.id}
                    type="button"
                    data-ruler-action="true"
                    onPointerDown={e => {
                      if (e.button !== 0) return;
                      e.stopPropagation();
                      onSeek(m.time);
                      dragRef.current = {
                        kind: "marker-move",
                        markerId: m.id,
                        startClientX: e.clientX,
                        origTime: m.time
                      };
                    }}
                    onDoubleClick={e => {
                      e.stopPropagation();
                      setEditingMarkerId(m.id);
                      setEditingMarkerDraft(m.label);
                    }}
                    onContextMenu={e => openContextMenu(e, { kind: "marker", markerId: m.id, x: e.clientX, y: e.clientY })}
                    title={`${m.label} (${formatDuration(m.time)}) — Drag to move · Double-click to rename · Right-click to delete`}
                    className={`absolute bottom-1 z-35 -translate-x-1/2 hover:scale-125 cursor-grab active:cursor-grabbing ${mColor}`}
                    style={{ left: `${(m.time / displaySpan) * 100}%` }}
                  >
                    <Flag className="h-3 w-3 fill-current" />
                  </button>
                );
              })}
            </div>

            {/* G1 Titles & Graphics Lane (Interactive Move, Edge Trim, Duplicate & Delete!) */}
            <div
              style={{ height: `${laneH.g1}px`, opacity: trackState.g1Visible ? 1 : 0.3 }}
              onPointerDown={e => {
                if (e.button !== 0 || (e.target as HTMLElement).closest("[data-g1-item]")) return;
                if (activeTool === "text" && !trackState.g1Locked) {
                  e.stopPropagation();
                  onAddTextAt(clientXToTime(e.clientX));
                }
              }}
              onContextMenu={e => {
                const t = clientXToTime(e.clientX);
                openContextMenu(e, { kind: "empty", timeSec: Number(t.toFixed(2)), x: e.clientX, y: e.clientY });
              }}
              className="relative flex items-center border-b border-white/[0.08] bg-[rgba(8,8,12,0.68)]"
            >
              {textLayers.length > 0 ? (
                textLayers.map(layer => {
                  const leftPct = (layer.startTime / displaySpan) * 100;
                  const widthPct = Math.max(3, ((layer.endTime - layer.startTime) / displaySpan) * 100);
                  return (
                    <div
                      key={layer.id}
                      data-g1-item="true"
                      onPointerDown={e => {
                        if (e.button !== 0 || (e.target as HTMLElement).closest("[data-clip-action]") || trackState.g1Locked) return;
                        e.stopPropagation();
                        dragRef.current = {
                          kind: "text-move",
                          textId: layer.id,
                          startClientX: e.clientX,
                          origStart: layer.startTime,
                          origEnd: layer.endTime
                        };
                      }}
                      onDoubleClick={() => {
                        onSeek(layer.startTime);
                        onFocusInspectorTab("overlay");
                      }}
                      onContextMenu={e => openContextMenu(e, { kind: "text", textId: layer.id, x: e.clientX, y: e.clientY })}
                      style={{
                        left: `${leftPct}%`,
                        width: `${widthPct}%`,
                        height: `${Math.max(18, laneH.g1 - 6)}px`
                      }}
                      className="group absolute flex cursor-grab items-center justify-between gap-1 overflow-hidden rounded-[2px] border border-[#ff3746]/45 bg-[rgba(18,18,24,0.58)] px-1.5 text-[10px] font-medium text-[#ff453a] hover:border-[#ff3746]/45 select-none active:cursor-grabbing"
                    >
                      <span className="truncate">{layer.text || "Title Graphic"}</span>
                      <button
                        type="button"
                        data-clip-action="true"
                        onClick={e => {
                          e.stopPropagation();
                          onDeleteTextLayer(layer.id);
                        }}
                        title="Delete title graphic"
                        className="flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-[2px] text-[#ff453a] opacity-0 hover:bg-[#d11a2a] hover:text-white group-hover:opacity-100 cursor-pointer"
                      >
                        <X className="h-2.5 w-2.5" />
                      </button>
                      {!trackState.g1Locked && (
                        <>
                          <div
                            data-clip-action="true"
                            onPointerDown={e => {
                              if (e.button !== 0) return;
                              e.stopPropagation();
                              dragRef.current = {
                                kind: "text-trim",
                                textId: layer.id,
                                edge: "start",
                                startClientX: e.clientX,
                                origStart: layer.startTime,
                                origEnd: layer.endTime
                              };
                            }}
                            className="absolute inset-y-0 left-0 w-1.5 cursor-ew-resize hover:bg-white/40"
                          />
                          <div
                            data-clip-action="true"
                            onPointerDown={e => {
                              if (e.button !== 0) return;
                              e.stopPropagation();
                              dragRef.current = {
                                kind: "text-trim",
                                textId: layer.id,
                                edge: "end",
                                startClientX: e.clientX,
                                origStart: layer.startTime,
                                origEnd: layer.endTime
                              };
                            }}
                            className="absolute inset-y-0 right-0 w-1.5 cursor-ew-resize hover:bg-white/40"
                          />
                        </>
                      )}
                    </div>
                  );
                })
              ) : (
                <span className="px-2.5 text-[9.5px] text-[#71717a]">G1 Titles &amp; Graphics · Use Text tool (T) or + to drop titles here</span>
              )}
            </div>

            {/* C1 Captions Track */}
            <div
              style={{ height: `${laneH.c1}px`, opacity: trackState.ccVisible ? 1 : 0.3 }}
              onPointerDown={e => {
                if (e.button !== 0 || (e.target as HTMLElement).closest("[data-c1-item]")) return;
                if (activeTool === "text") {
                  e.stopPropagation();
                  onAddCaptionAt(clientXToTime(e.clientX));
                }
              }}
              onContextMenu={e => {
                const t = clientXToTime(e.clientX);
                openContextMenu(e, { kind: "empty", timeSec: Number(t.toFixed(2)), x: e.clientX, y: e.clientY });
              }}
              className="relative flex items-center border-b border-white/[0.08] bg-[rgba(8,8,12,0.68)]"
            >
              {captions.length > 0 ? (
                captions.map(cue => {
                  const leftPct = (cue.start / displaySpan) * 100;
                  const widthPct = Math.max(3, ((cue.end - cue.start) / displaySpan) * 100);
                  const isSel = cue.id === selectedCaptionId;
                  return (
                    <div
                      key={cue.id}
                      data-c1-item="true"
                      onPointerDown={e => {
                        if (e.button !== 0 || (e.target as HTMLElement).closest("[data-clip-action]")) return;
                        e.stopPropagation();
                        onSelectCaption(cue.id);
                        dragRef.current = {
                          kind: "caption-move",
                          cueId: cue.id,
                          startClientX: e.clientX,
                          origStart: cue.start,
                          origEnd: cue.end
                        };
                      }}
                      onDoubleClick={() => {
                        onSeek(cue.start);
                        onFocusInspectorTab("captions");
                      }}
                      onContextMenu={e => {
                        onSelectCaption(cue.id);
                        openContextMenu(e, { kind: "caption", cueId: cue.id, x: e.clientX, y: e.clientY });
                      }}
                      style={{
                        left: `${leftPct}%`,
                        width: `${widthPct}%`,
                        height: `${Math.max(18, laneH.c1 - 6)}px`
                      }}
                      className={`group absolute flex cursor-grab items-center justify-between gap-1 overflow-hidden rounded-[2px] border px-1.5 text-[10px] font-semibold select-none active:cursor-grabbing ${
                        isSel
                          ? "border-white bg-[#ffd60a] text-black"
                          : "border-[#ffd60a]/40 bg-[#ffd60a] text-[#71717a] hover:bg-[#ffd60a]"
                      }`}
                    >
                      <span className="truncate">{cue.text}</span>
                      <button
                        type="button"
                        data-clip-action="true"
                        onClick={e => {
                          e.stopPropagation();
                          onDeleteCaption(cue.id);
                        }}
                        title="Delete caption"
                        className="flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-[2px] text-[#71717a] opacity-0 hover:bg-[#d11a2a] hover:text-white group-hover:opacity-100 cursor-pointer"
                      >
                        <X className="h-2.5 w-2.5" />
                      </button>
                      <div
                        data-clip-action="true"
                        onPointerDown={e => {
                          if (e.button !== 0) return;
                          e.stopPropagation();
                          dragRef.current = {
                            kind: "caption-trim",
                            cueId: cue.id,
                            edge: "start",
                            startClientX: e.clientX,
                            origStart: cue.start,
                            origEnd: cue.end
                          };
                        }}
                        className="absolute inset-y-0 left-0 w-1.5 cursor-ew-resize hover:bg-black/35"
                      />
                      <div
                        data-clip-action="true"
                        onPointerDown={e => {
                          if (e.button !== 0) return;
                          e.stopPropagation();
                          dragRef.current = {
                            kind: "caption-trim",
                            cueId: cue.id,
                            edge: "end",
                            startClientX: e.clientX,
                            origStart: cue.start,
                            origEnd: cue.end
                          };
                        }}
                        className="absolute inset-y-0 right-0 w-1.5 cursor-ew-resize hover:bg-black/35"
                      />
                    </div>
                  );
                })
              ) : (
                <span className="px-2.5 text-[9.5px] text-[#71717a]">C1 Captions · Click with Text tool (T) or right-click to add</span>
              )}
            </div>

            {/* V3 / V2 / V1 Multi-Track Video Lanes */}
            {renderVideoTrack("V3")}
            {renderVideoTrack("V2")}
            {renderVideoTrack("V1")}

            {/* A1 Clip Audio Waveforms + Direct Gain Rubberband + Fade-In / Fade-Out Handles */}
            <div
              style={{ height: `${laneH.a1}px` }}
              className="relative border-b border-white/[0.08] bg-[rgba(8,8,12,0.68)]"
            >
              {clips.length > 0 ? (
                clips.map(clip => {
                  const len = getClipSequenceLength(clip);
                  const leftPct = (clip.startTime / displaySpan) * 100;
                  const widthPct = Math.max(2.0, (len / displaySpan) * 100);
                  const peaks = waveformCache[clip.assetId];
                  const ptsTop =
                    peaks?.map((v, i) => `${(i / Math.max(1, peaks.length - 1)) * 100},${50 - Math.min(47, v * 0.48)}`).join(" ") ?? "";
                  const ptsBot = peaks
                    ? [...peaks]
                        .reverse()
                        .map((v, i) => `${((peaks.length - 1 - i) / Math.max(1, peaks.length - 1)) * 100},${50 + Math.min(47, v * 0.48)}`)
                        .join(" ")
                    : "";
                  const a1Silenced = anyAudioSolo && !trackState.a1Solo;
                  const isMuted = clip.audio.muted || trackState.a1Muted || a1Silenced || Boolean(clip.disabled);
                  const gainTopPct = Math.max(10, Math.min(92, 100 - (clip.audio.volume / 2) * 100));
                  const fadeInPct = Math.min(45, ((clip.audio.fadeIn ?? 0) / Math.max(0.2, len)) * 100);
                  const fadeOutPct = Math.min(45, ((clip.audio.fadeOut ?? 0) / Math.max(0.2, len)) * 100);

                  return (
                    <div
                      key={`a1-${clip.id}`}
                      style={{
                        left: `${leftPct}%`,
                        width: `${widthPct}%`,
                        height: `${Math.max(22, laneH.a1 - 6)}px`
                      }}
                      onClick={() => {
                        onSelectClip(clip.id);
                        onFocusInspectorTab("audio");
                      }}
                      onContextMenu={e => {
                        onSelectClip(clip.id);
                        openContextMenu(e, { kind: "video", clipId: clip.id, timeSec: clientXToTime(e.clientX), x: e.clientX, y: e.clientY });
                      }}
                      className={`group absolute top-[3px] flex cursor-pointer flex-col overflow-hidden rounded-[3px] border ${
                        activeSelectedSet.has(clip.id)
                          ? "border-[#30d158]/35 bg-[rgba(48,209,88,0.14)]"
                          : "border-[#30d158]/35 bg-[rgba(48,209,88,0.14)]"
                      }`}
                    >
                      <div className="pointer-events-none absolute inset-x-0 top-1/2 h-px bg-[#30d158]/25" />

                      {/* Fade-In / Fade-Out Curve Wedges */}
                      {fadeInPct > 0.5 && (
                        <div
                          className="pointer-events-none absolute inset-y-0 left-0 z-10 bg-black/55"
                          style={{ width: `${fadeInPct}%`, clipPath: "polygon(0 0, 100% 0, 0 100%)" }}
                        />
                      )}
                      {fadeOutPct > 0.5 && (
                        <div
                          className="pointer-events-none absolute inset-y-0 right-0 z-10 bg-black/55"
                          style={{ width: `${fadeOutPct}%`, clipPath: "polygon(0 0, 100% 0, 100% 100%)" }}
                        />
                      )}

                      {peaks ? (
                        <svg
                          viewBox="0 0 100 100"
                          preserveAspectRatio="none"
                          className="h-full w-full"
                          aria-label={`Audio waveform for ${clip.name}`}
                        >
                          <polygon
                            points={`${ptsTop} ${ptsBot}`}
                            fill={isMuted ? "rgba(120,120,120,0.28)" : "#2ee09a"}
                          />
                        </svg>
                      ) : (
                        <div className="flex h-full items-center px-2 text-[9.5px] text-[#30d158]">
                          {clip.matteColor ? "Silent Matte" : "Audio Stream"}
                        </div>
                      )}

                      {/* Direct A1 Gain Rubberband Line */}
                      <div
                        data-clip-action="true"
                        onPointerDown={e => {
                          if (e.button !== 0) return;
                          e.stopPropagation();
                          onSelectClip(clip.id);
                          dragRef.current = {
                            kind: "a1-gain",
                            clipId: clip.id,
                            startClientY: e.clientY,
                            origVolume: clip.audio.volume
                          };
                        }}
                        title={`Clip Volume ${Math.round(clip.audio.volume * 100)}% — Drag vertically`}
                        style={{ top: `${gainTopPct}%` }}
                        className="absolute inset-x-1.5 z-20 h-[2px] -translate-y-1/2 cursor-ns-resize bg-[#30d158]/75 hover:h-[3px] hover:bg-white"
                      />

                      {/* Direct A1 Fade-In / Fade-Out Corner Handles */}
                      <div
                        data-clip-action="true"
                        onPointerDown={e => {
                          if (e.button !== 0) return;
                          e.stopPropagation();
                          onSelectClip(clip.id);
                          dragRef.current = {
                            kind: "a1-fade",
                            clipId: clip.id,
                            edge: "fadeIn",
                            startClientX: e.clientX,
                            origFade: clip.audio.fadeIn ?? 0
                          };
                        }}
                        title={`Fade In ${(clip.audio.fadeIn ?? 0).toFixed(1)}s — Drag right`}
                        style={{ left: `${fadeInPct}%` }}
                        className="absolute top-0 z-25 h-2.5 w-2.5 cursor-ew-resize rounded-br-[3px] bg-white/75 opacity-0 hover:bg-[#30d158] group-hover:opacity-100"
                      />
                      <div
                        data-clip-action="true"
                        onPointerDown={e => {
                          if (e.button !== 0) return;
                          e.stopPropagation();
                          onSelectClip(clip.id);
                          dragRef.current = {
                            kind: "a1-fade",
                            clipId: clip.id,
                            edge: "fadeOut",
                            startClientX: e.clientX,
                            origFade: clip.audio.fadeOut ?? 0
                          };
                        }}
                        title={`Fade Out ${(clip.audio.fadeOut ?? 0).toFixed(1)}s — Drag left`}
                        style={{ right: `${fadeOutPct}%` }}
                        className="absolute top-0 z-25 h-2.5 w-2.5 cursor-ew-resize rounded-bl-[3px] bg-white/75 opacity-0 hover:bg-[#30d158] group-hover:opacity-100"
                      />
                    </div>
                  );
                })
              ) : (
                <span className="px-2.5 text-[9.5px] leading-[44px] text-[#71717a]">A1 Embedded Clip Audio Waveform · Drag white line for gain · Drag top corners for fade</span>
              )}
            </div>

            {/* A2 & A3 Audio Tracks */}
            {renderAudioLane("A2")}
            {renderAudioLane("A3")}
          </div>
        </div>

        {/* Bottom Horizontal Timeline Overview Minimap & Live Workstation Footer Strip */}
        <div className="flex h-6 shrink-0 items-center justify-between gap-3 border-t border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2 text-[10px] text-[#a1a1aa]">
          {/* Selection & Active Tool Status */}
          <div className="flex min-w-0 items-center gap-2 truncate">
            <span className="inline-flex shrink-0 items-center gap-1 rounded-[2px] bg-[rgba(18,18,24,0.58)] px-1.5 py-0.5 text-[9.5px] font-medium text-[#f5f5f7]">
              <span>{activeToolMeta.label}</span>
              <span className="font-mono text-[8.5px] text-[#ff453a]">{activeToolMeta.keyCap}</span>
            </span>
            {activeSelectedSet.size > 1 ? (
              <span className="truncate font-medium text-white">
                {activeSelectedSet.size} clips selected
              </span>
            ) : selected ? (
              <span className="truncate text-[#a1a1aa]">
                <strong className="font-medium text-white">{selected.name}</strong> · {selected.trackId} ·{" "}
                <span className="tabular-nums">{formatDuration(getClipSequenceLength(selected))}</span> ·{" "}
                <span className="tabular-nums">{selected.speed}×</span>
              </span>
            ) : (
              <span className="truncate">{projectName} · {status}</span>
            )}
            {workRange && (
              <span className="hidden shrink-0 rounded-[2px] bg-[rgba(209,26,42,0.16)] px-1.5 py-0.5 tabular-nums text-[9px] text-[#ff453a] lg:inline">
                In→Out {formatDuration(workRange.end - workRange.start)}
              </span>
            )}
          </div>

          {/* Interactive Timeline Minimap Overview Scrubber */}
          <div
            onPointerDown={e => {
              const scroller = scrollBodyRef.current;
              if (!scroller || scroller.scrollWidth <= scroller.clientWidth) return;
              const rect = e.currentTarget.getBoundingClientRect();
              const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
              scroller.scrollLeft = Math.max(0, ratio * scroller.scrollWidth - scroller.clientWidth / 2);
              syncScrollMinimap();
            }}
            title="Timeline overview minimap — click to jump viewport"
            className="relative hidden h-3 w-44 shrink-0 cursor-pointer overflow-hidden rounded-[2px] border border-white/[0.08] bg-[rgba(8,8,12,0.68)] md:block"
          >
            {clips.map(c => (
              <div
                key={`mm-${c.id}`}
                style={{
                  left: `${(c.startTime / displaySpan) * 100}%`,
                  width: `${Math.max(1.5, (getClipSequenceLength(c) / displaySpan) * 100)}%`
                }}
                className="absolute bottom-[3px] top-[3px] rounded-[1px] bg-white/[0.06]"
              />
            ))}
            <div
              style={{ left: `${playheadPercent}%` }}
              className="pointer-events-none absolute inset-y-0 w-[1.5px] bg-[#d11a2a]"
            />
            <div
              style={{ left: `${scrollState.leftPct}%`, width: `${scrollState.widthPct}%` }}
              className="pointer-events-none absolute inset-y-0 border border-white/55 bg-white/10"
            />
          </div>
        </div>
      </div>

      {/* Right Docked Pure-Black Calibrated Stereo Peak Meter with Live Peak Hold */}
      <div
        aria-label="Master stereo audio meter"
        className="hidden w-11 shrink-0 flex-col border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-1 py-1.5 sm:flex"
      >
        <div className="flex min-h-0 flex-1 items-stretch gap-1">
          <div className="flex flex-1 gap-[2px]">
            {[0, 1].map(ch => {
              const peaks = selected ? waveformCache[selected.assetId] : undefined;
              const idx =
                peaks && selected && selected.duration > 0
                  ? Math.min(peaks.length - 1, Math.max(0, Math.floor((clipTime / selected.duration) * peaks.length)))
                  : 0;
              const rawLvl =
                playing && !masterMuted && !trackState.a1Muted && !selected?.audio.muted && !selected?.disabled
                  ? Math.min(100, (peaks?.[idx] ?? 24) * (selected?.audio.volume ?? 1) * (ch === 0 ? 1 : 0.94))
                  : 0;
              const hold = peakHold[ch];
              return (
                <div key={ch} className="relative h-full flex-1 overflow-hidden border border-white/[0.08] bg-[#000000]">
                  <div
                    className="absolute inset-x-0 bottom-0 transition-all duration-75"
                    style={{
                      height: `${rawLvl}%`,
                      background: "linear-gradient(180deg, #ed1c2b 0%, #eab308 18%, #22c55e 42%, #15803d 100%)"
                    }}
                  />
                  {hold > 2 && (
                    <div
                      style={{ bottom: `${Math.min(98, hold)}%` }}
                      className="absolute inset-x-0 h-[2px] bg-white/90"
                    />
                  )}
                </div>
              );
            })}
          </div>
          <div className="flex flex-col justify-between py-0.5 text-right tabular-nums text-[7.5px] leading-none text-[#71717a]">
            <span>0</span>
            <span>-6</span>
            <span>-12</span>
            <span>-18</span>
            <span>-24</span>
            <span>-36</span>
            <span>-48</span>
            <span>dB</span>
          </div>
        </div>
        <div className="mt-1 flex items-center justify-around border-t border-white/[0.08] pt-1 text-[8px] font-medium text-[#71717a]">
          <span>L</span>
          <span>R</span>
        </div>
      </div>

      {/* Live Floating Precision Drag HUD Badge */}
      {dragHud && (
        <div
          style={{ left: `${Math.min(window.innerWidth - 190, dragHud.x + 14)}px`, top: `${Math.max(8, dragHud.y - 32)}px` }}
          className="pointer-events-none fixed z-50 rounded-[3px] border border-[#ff3746]/45 bg-black/95 px-2 py-1 tabular-nums text-[10.5px] font-semibold text-white shadow-2xl"
        >
          {dragHud.text}
        </div>
      )}

      {/* Inline Marker Rename / Recolor Popover */}
      {editingMarkerId && (() => {
        const m = markers.find(mk => mk.id === editingMarkerId);
        if (!m) return null;
        return (
          <div
            onPointerDown={e => e.stopPropagation()}
            className="fixed bottom-[230px] left-1/2 z-50 w-72 -translate-x-1/2 space-y-2 rounded-[4px] border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-3 shadow-2xl"
          >
            <div className="flex items-center justify-between text-[11px] font-semibold text-white">
              <span>Edit Marker @ {formatTimecode(m.time, fps)}</span>
              <button
                type="button"
                onClick={() => setEditingMarkerId(null)}
                className="text-[#71717a] hover:text-white cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            <input
              type="text"
              value={editingMarkerDraft}
              onChange={e => setEditingMarkerDraft(e.target.value)}
              onKeyDown={e => {
                if (e.key === "Enter") {
                  onUpdateMarker(m.id, { label: editingMarkerDraft.trim() || m.label });
                  setEditingMarkerId(null);
                }
              }}
              className="h-7 w-full rounded-[2px] border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2 text-[11px] text-white"
              autoFocus
            />
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                {(["teal", "amber", "red", "blue"] as const).map(col => (
                  <button
                    key={col}
                    type="button"
                    onClick={() => onUpdateMarker(m.id, { color: col })}
                    className={`h-4 w-4 rounded-full border cursor-pointer ${
                      m.color === col ? "border-white scale-110" : "border-transparent opacity-70"
                    }`}
                    style={{
                      backgroundColor:
                        col === "red" ? "#ed1c2b" : col === "amber" ? "#f59e0b" : col === "blue" ? "#e5e5e5" : "#22c55e"
                    }}
                  />
                ))}
              </div>
              <button
                type="button"
                onClick={() => {
                  onUpdateMarker(m.id, { label: editingMarkerDraft.trim() || m.label });
                  setEditingMarkerId(null);
                }}
                className="rounded-[2px] bg-[#d11a2a] px-2.5 py-1 text-[10px] font-semibold text-white hover:bg-[#d11a2a] cursor-pointer"
              >
                Save
              </button>
            </div>
          </div>
        );
      })()}

      {/* Inline Clip Speed Popover */}
      {speedTargetClip && (
        <div
          onPointerDown={e => e.stopPropagation()}
          className="fixed bottom-[225px] left-1/2 z-50 w-72 -translate-x-1/2 space-y-2 rounded-[4px] border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-3 shadow-2xl"
        >
          <div className="flex items-center justify-between border-b border-white/[0.08] pb-1.5 text-[11px] font-semibold text-white">
            <span className="truncate">Speed — {speedTargetClip.name}</span>
            <button
              type="button"
              onClick={() => setSpeedPopoverClipId(null)}
              className="text-[#71717a] hover:text-white cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="grid grid-cols-4 gap-1">
            {SPEED_PRESETS.map(sp => (
              <button
                key={sp}
                type="button"
                onClick={() => {
                  onSetClipSpeed(speedTargetClip.id, sp);
                  setSpeedPopoverClipId(null);
                }}
                className={`rounded-[2px] border py-1 tabular-nums text-[10.5px] font-medium cursor-pointer ${
                  Math.abs(speedTargetClip.speed - sp) < 0.02
                    ? "border-[#ff3746]/45 bg-[rgba(209,26,42,0.16)] text-white"
                    : "border-white/[0.08] bg-[rgba(8,8,12,0.68)] text-[#f5f5f7] hover:border-white/[0.11] hover:text-white"
                }`}
              >
                {sp}×
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => {
              onToggleClipReverse(speedTargetClip.id);
              setSpeedPopoverClipId(null);
            }}
            className="flex h-7 w-full items-center justify-center gap-1.5 rounded-[2px] border border-white/[0.08] bg-[rgba(8,8,12,0.68)] text-[10.5px] font-medium text-[#f5f5f7] hover:border-[#ff3746]/45 hover:text-white cursor-pointer"
          >
            <RotateCcw className="h-3 w-3" />
            {speedTargetClip.reversed ? "Restore Forward Playback" : "Reverse Clip Direction"}
          </button>
        </div>
      )}

      {/* Floating Direct On-Timeline Transition Picker Popover with Real-Life Live A -> B Preview */}
      {transitionPopover && transitionTargetClip && (() => {
        const sameTrack = clips
          .filter(c => c.trackId === transitionTargetClip.trackId && !c.disabled)
          .sort((a, b) => a.startTime - b.startTime);
        const tIdx = sameTrack.findIndex(c => c.id === transitionTargetClip.id);
        const prevClip = tIdx > 0 ? sameTrack[tIdx - 1] : null;
        const prevThumbs = prevClip ? assetThumbCache[prevClip.assetId] : undefined;
        const currThumbs = assetThumbCache[transitionTargetClip.assetId];
        const previewKind: TransitionKind =
          hoveredPopoverTransition ??
          (transitionTargetClip.transitionIn && transitionTargetClip.transitionIn !== "none"
            ? transitionTargetClip.transitionIn
            : "cross-dissolve");
        const previewMeta = DRIX_TRANSITIONS.find(t => t.id === previewKind) ?? DRIX_TRANSITIONS[1];
        return (
        <div
          onPointerDown={e => e.stopPropagation()}
          className="fixed bottom-[196px] left-1/2 z-50 w-[640px] max-w-[96vw] -translate-x-1/2 rounded-[4px] border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-3 shadow-2xl"
        >
          <div className="mb-2 flex items-center justify-between border-b border-white/[0.08] pb-2">
            <div className="min-w-0">
              <div className="truncate text-[12px] font-semibold text-white">
                DRIX Transitions — <span className="text-[#ff453a]">{transitionTargetClip.name}</span>
              </div>
              <div className="text-[10px] text-[#71717a]">
                Hover any transition to watch how it occurs live ({DRIX_TRANSITIONS.length} real-time transitions)
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setTransitionPopover(null);
                setHoveredPopoverTransition(null);
                setPopoverScrub(null);
              }}
              className="rounded p-1 text-[#71717a] hover:bg-[rgba(18,18,24,0.58)] hover:text-white cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-[235px_1fr]">
            {/* Left: Real-Life Live Animated A -> B Preview Stage */}
            <div className="flex flex-col justify-between gap-2 rounded-[3px] border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-2">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-1 text-[10.5px]">
                  <span className="truncate font-semibold text-white">{previewMeta.label}</span>
                  <span className="shrink-0 rounded-[2px] bg-[rgba(18,18,24,0.58)] px-1.5 py-0.5 text-[9px] font-semibold text-[#ff453a]">
                    {previewMeta.short}
                  </span>
                </div>
                <TransitionLivePreview
                  kind={previewKind}
                  durationSec={transitionTargetClip.transitionDuration || 0.7}
                  frameAUrl={prevThumbs?.[prevThumbs.length - 1] ?? null}
                  frameBUrl={currThumbs?.[0] ?? null}
                  labelA={prevClip?.name}
                  labelB={transitionTargetClip.name}
                  animate={popoverScrub === null}
                  controlledProgress={popoverScrub}
                />
                <div className="text-[9.5px] leading-snug text-[#a1a1aa]">{previewMeta.desc}</div>
                <div className="flex items-center gap-1.5">
                  <span className="text-[9.5px] text-[#71717a]">Scrub</span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={popoverScrub !== null ? Math.round(popoverScrub * 100) : 50}
                    onChange={e => setPopoverScrub(Number(e.target.value) / 100)}
                    className="studio-slider flex-1"
                    title="Drag manually through Clip A -> Clip B"
                  />
                  {popoverScrub !== null && (
                    <button
                      type="button"
                      onClick={() => setPopoverScrub(null)}
                      className="rounded-[2px] border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-1.5 py-0.5 text-[9px] text-white cursor-pointer"
                    >
                      Auto
                    </button>
                  )}
                </div>
              </div>
              {onPreviewTransitionCut && (
                <button
                  type="button"
                  onClick={() => {
                    onPreviewTransitionCut(transitionTargetClip.id);
                    setTransitionPopover(null);
                  }}
                  className="flex h-7 w-full items-center justify-center gap-1.5 rounded-[2px] bg-[#d11a2a] text-[10.5px] font-semibold text-white hover:bg-[#d11a2a] cursor-pointer"
                >
                  <Play className="h-3 w-3 fill-current" />
                  Play Cut on Big Monitor
                </button>
              )}
            </div>

            {/* Right: Category Tabs + 31 Transitions Grid */}
            <div className="flex min-w-0 flex-col">
              <div className="mb-2 flex flex-wrap gap-1">
                {(["All", "Basic", "Camera", "Slide & Wipe", "Glitch & Blur", "Mask & Shape"] as const).map(cat => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setTransitionPopover({ ...transitionPopover, category: cat })}
                    className={`rounded-[2px] px-2 py-0.5 text-[10px] font-medium cursor-pointer ${
                      transitionPopover.category === cat
                        ? "bg-[#d11a2a] text-white"
                        : "bg-[rgba(8,8,12,0.68)] text-[#a1a1aa] hover:text-white"
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              <div className="grid max-h-[210px] grid-cols-2 gap-1 overflow-y-auto pr-0.5">
                {DRIX_TRANSITIONS.filter(
                  t => transitionPopover.category === "All" || t.category === transitionPopover.category
                ).map(tr => {
                  const active = transitionTargetClip.transitionIn === tr.id;
                  return (
                    <button
                      key={tr.id}
                      type="button"
                      onMouseEnter={() => {
                        setHoveredPopoverTransition(tr.id);
                        setPopoverScrub(null);
                      }}
                      onMouseLeave={() => setHoveredPopoverTransition(prev => (prev === tr.id ? null : prev))}
                      onClick={() =>
                        onSetClipTransition(transitionTargetClip.id, tr.id, transitionTargetClip.transitionDuration || 0.6)
                      }
                      className={`flex items-center justify-between rounded-[2px] border px-2 py-1.5 text-left text-[10px] font-medium cursor-pointer ${
                        active
                          ? "border-[#ff3746]/45 bg-[rgba(209,26,42,0.16)] text-white"
                          : "border-white/[0.08] bg-[rgba(8,8,12,0.68)] text-[#f5f5f7] hover:border-[#ff3746]/45 hover:text-white"
                      }`}
                    >
                      <span className="truncate">{tr.label}</span>
                      <span className="ml-1 shrink-0 tabular-nums text-[8.5px] text-[#71717a]">{tr.short}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.08] pt-2">
            <label className="flex items-center gap-2 text-[10.5px] text-[#a1a1aa]">
              <span>Duration</span>
              <input
                type="range"
                min={0.2}
                max={2.0}
                step={0.1}
                value={transitionTargetClip.transitionDuration || 0.6}
                onChange={e =>
                  onSetClipTransition(
                    transitionTargetClip.id,
                    transitionTargetClip.transitionIn === "none" ? "cross-dissolve" : transitionTargetClip.transitionIn,
                    Number(e.target.value)
                  )
                }
                className="w-24 accent-[#d11a2a]"
              />
              <span className="w-7 tabular-nums text-white">{(transitionTargetClip.transitionDuration || 0.6).toFixed(1)}s</span>
            </label>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => onSetClipTransition(transitionTargetClip.id, "none", 0.6)}
                className="h-7 rounded-[2px] border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2.5 text-[10px] font-medium text-[#f5f5f7] hover:text-white cursor-pointer"
              >
                Remove
              </button>
              <button
                type="button"
                onClick={() => {
                  const chosen =
                    transitionTargetClip.transitionIn === "none" ? "cross-dissolve" : transitionTargetClip.transitionIn;
                  onApplyTransitionToAll(chosen, transitionTargetClip.transitionDuration || 0.6);
                  setTransitionPopover(null);
                }}
                className="h-7 rounded-[2px] bg-[#d11a2a] px-2.5 text-[10px] font-semibold text-white hover:bg-[#d11a2a] cursor-pointer"
              >
                Apply to All Cuts
              </button>
            </div>
          </div>
        </div>
        );
      })()}

      {/* Rich Pure-Black Right-Click Context Menu */}
      {contextMenu && (
        <div
          onPointerDown={e => e.stopPropagation()}
          style={{ left: `${contextMenu.x}px`, top: `${contextMenu.y}px` }}
          className="fixed z-50 w-[240px] overflow-hidden rounded-[4px] border border-white/[0.08] bg-[rgba(8,8,12,0.68)] py-1 text-[11px] text-[#f5f5f7] shadow-2xl"
        >
          {contextMenu.kind === "multi-video" && (
            <>
              <div className="border-b border-white/[0.08] px-3 py-1.5 text-[10px] font-semibold text-[#a1a1aa]">
                {contextMenu.clipIds.length} Selected Clips
              </div>
              <button
                type="button"
                onClick={() => { onDeleteSelectedGroup(contextMenu.clipIds, false); setContextMenu(null); }}
                className="flex w-full items-center gap-2 px-3 py-1.5 text-left font-semibold text-[#ff453a] hover:bg-[#d11a2a] hover:text-white cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" /> Delete All Selected
              </button>
              <button
                type="button"
                onClick={() => { onDeleteSelectedGroup(contextMenu.clipIds, true); setContextMenu(null); }}
                className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-[#ff453a] hover:bg-[rgba(209,26,42,0.16)] hover:text-white cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" /> Ripple Delete &amp; Close Gaps
              </button>
              <button
                type="button"
                onClick={() => { onToggleClipDisabled(contextMenu.clipIds); setContextMenu(null); }}
                className="flex w-full items-center gap-2 px-3 py-1.5 text-left hover:bg-[rgba(18,18,24,0.58)] cursor-pointer"
              >
                <EyeOff className="h-3.5 w-3.5 text-[#a1a1aa]" /> Enable / Disable Group (Shift+E)
              </button>
              <div className="my-1 h-px bg-[rgba(18,18,24,0.58)]" />
              <div className="px-3 py-1.5">
                <div className="mb-1 text-[9.5px] text-[#71717a]">Label Color</div>
                <div className="flex items-center gap-1.5">
                  {LABEL_SWATCHES.map(sw => (
                    <button
                      key={sw.id}
                      type="button"
                      title={sw.label}
                      onClick={() => { onSetClipLabelColor(contextMenu.clipIds, sw.id); setContextMenu(null); }}
                      style={{ backgroundColor: sw.dot }}
                      className="h-4 w-4 rounded-full border border-white/25 hover:scale-115 cursor-pointer"
                    />
                  ))}
                </div>
              </div>
            </>
          )}

          {contextMenu.kind === "video" && (() => {
            const clip = clips.find(c => c.id === contextMenu.clipId);
            if (!clip) return null;
            return (
              <>
                <div className="truncate border-b border-white/[0.08] px-3 py-1.5 text-[10px] font-medium text-[#a1a1aa]">
                  {clip.name} · {clip.trackId}
                </div>
                <button
                  type="button"
                  onClick={() => { onDeleteClip(clip.id); setContextMenu(null); }}
                  className="flex w-full items-center gap-2 px-3 py-1.5 text-left font-semibold text-[#ff453a] hover:bg-[#d11a2a] hover:text-white cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Delete Clip
                </button>
                <button
                  type="button"
                  onClick={() => { onRippleDeleteClip(clip.id); setContextMenu(null); }}
                  className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-[#ff453a] hover:bg-[rgba(209,26,42,0.16)] hover:text-white cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Ripple Delete &amp; Close Gap
                </button>
                <div className="my-1 h-px bg-[rgba(18,18,24,0.58)]" />
                <button
                  type="button"
                  onClick={() => { onSplitClipAt(clip.id, contextMenu.timeSec); setContextMenu(null); }}
                  className="flex w-full items-center gap-2 px-3 py-1.5 text-left hover:bg-[rgba(18,18,24,0.58)] cursor-pointer"
                >
                  <Scissors className="h-3.5 w-3.5 text-[#a1a1aa]" /> Blade Cut Here
                </button>
                <button
                  type="button"
                  onClick={() => { onDuplicateClip(clip.id); setContextMenu(null); }}
                  className="flex w-full items-center gap-2 px-3 py-1.5 text-left hover:bg-[rgba(18,18,24,0.58)] cursor-pointer"
                >
                  <CopyPlus className="h-3.5 w-3.5 text-[#a1a1aa]" /> Duplicate Clip
                </button>
                <button
                  type="button"
                  onClick={() => { onToggleClipDisabled([clip.id]); setContextMenu(null); }}
                  className="flex w-full items-center gap-2 px-3 py-1.5 text-left hover:bg-[rgba(18,18,24,0.58)] cursor-pointer"
                >
                  {clip.disabled ? <Eye className="h-3.5 w-3.5 text-[#30d158]" /> : <EyeOff className="h-3.5 w-3.5 text-[#a1a1aa]" />}
                  {clip.disabled ? "Enable Clip (Shift+E)" : "Disable Clip (Shift+E)"}
                </button>
                <button
                  type="button"
                  onClick={() => { setTransitionPopover({ clipId: clip.id, category: "All" }); setContextMenu(null); }}
                  className="flex w-full items-center gap-2 px-3 py-1.5 text-left hover:bg-[rgba(18,18,24,0.58)] cursor-pointer"
                >
                  <Layers className="h-3.5 w-3.5 text-[#ffd60a]" /> Add / Change Transition…
                </button>
                <button
                  type="button"
                  onClick={() => { setSpeedPopoverClipId(clip.id); setContextMenu(null); }}
                  className="flex w-full items-center gap-2 px-3 py-1.5 text-left hover:bg-[rgba(18,18,24,0.58)] cursor-pointer"
                >
                  <Gauge className="h-3.5 w-3.5 text-[#a1a1aa]" /> Speed / Duration ({clip.speed}×)…
                </button>
                <div className="my-1 h-px bg-[rgba(18,18,24,0.58)]" />
                <div className="px-3 py-1">
                  <div className="mb-1 text-[9.5px] text-[#71717a]">Clip Label Color</div>
                  <div className="flex items-center gap-1.5">
                    {LABEL_SWATCHES.map(sw => (
                      <button
                        key={sw.id}
                        type="button"
                        title={sw.label}
                        onClick={() => { onSetClipLabelColor([clip.id], sw.id); setContextMenu(null); }}
                        style={{ backgroundColor: sw.dot }}
                        className={`h-3.5 w-3.5 rounded-full border cursor-pointer ${
                          (clip.labelColor ?? "graphite") === sw.id ? "border-white scale-115" : "border-white/20"
                        }`}
                      />
                    ))}
                  </div>
                </div>
                <div className="my-1 h-px bg-[rgba(18,18,24,0.58)]" />
                <button
                  type="button"
                  onClick={() => { onReorderClipDirection(clip.id, -1); setContextMenu(null); }}
                  className="flex w-full items-center gap-2 px-3 py-1.5 text-left hover:bg-[rgba(18,18,24,0.58)] cursor-pointer"
                >
                  <ArrowLeftRight className="h-3.5 w-3.5 text-[#a1a1aa]" /> Swap with Previous Clip
                </button>
                <button
                  type="button"
                  onClick={() => { onReorderClipDirection(clip.id, 1); setContextMenu(null); }}
                  className="flex w-full items-center gap-2 px-3 py-1.5 text-left hover:bg-[rgba(18,18,24,0.58)] cursor-pointer"
                >
                  <ArrowLeftRight className="h-3.5 w-3.5 text-[#a1a1aa]" /> Swap with Next Clip
                </button>
                <button
                  type="button"
                  onClick={() => setSwapMediaSubmenuOpen(v => !v)}
                  className="flex w-full items-center justify-between px-3 py-1.5 text-left hover:bg-[rgba(18,18,24,0.58)] cursor-pointer"
                >
                  <span className="flex items-center gap-2">
                    <RefreshCw className="h-3.5 w-3.5 text-[#ff453a]" /> Swap Media Source…
                  </span>
                  <ChevronRight className="h-3 w-3 text-[#71717a]" />
                </button>
                {swapMediaSubmenuOpen && (
                  <div className="max-h-32 overflow-y-auto border-y border-white/[0.08] bg-[rgba(8,8,12,0.68)] py-1">
                    {videoAssets.length > 0 ? (
                      videoAssets.map(a => (
                        <button
                          key={a.id}
                          type="button"
                          onClick={() => { onReplaceClipMedia(clip.id, a); setContextMenu(null); }}
                          className="flex w-full items-center gap-2 truncate px-4 py-1 text-left text-[10.5px] text-[#f5f5f7] hover:bg-[#d11a2a] hover:text-white cursor-pointer"
                        >
                          <Film className="h-3 w-3 shrink-0" />
                          <span className="truncate">{a.name}</span>
                        </button>
                      ))
                    ) : (
                      <div className="px-4 py-1 text-[10px] text-[#71717a]">Import more videos to swap</div>
                    )}
                  </div>
                )}
                <div className="my-1 h-px bg-[rgba(18,18,24,0.58)]" />
                <div className="flex items-center justify-between px-3 py-1 text-[10px] text-[#a1a1aa]">
                  <span>Move Track</span>
                  <div className="flex gap-1">
                    {(["V1", "V2", "V3"] as const).map(t => (
                      <button
                        key={t}
                        type="button"
                        disabled={isVideoTrackLocked(t)}
                        onClick={() => { onMoveClip(clip.id, clip.startTime, t, true); setContextMenu(null); }}
                        className={`rounded-[2px] px-1.5 py-0.5 text-[9.5px] font-semibold cursor-pointer ${
                          clip.trackId === t ? "bg-[#d11a2a] text-white" : "bg-[rgba(18,18,24,0.58)] text-[#f5f5f7] hover:text-white"
                        }`}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => { onToggleClipMute(clip.id); setContextMenu(null); }}
                  className="flex w-full items-center gap-2 px-3 py-1.5 text-left hover:bg-[rgba(18,18,24,0.58)] cursor-pointer"
                >
                  {clip.audio.muted ? <Volume2 className="h-3.5 w-3.5 text-[#30d158]" /> : <VolumeX className="h-3.5 w-3.5 text-[#a1a1aa]" />}
                  {clip.audio.muted ? "Unmute Clip Audio" : "Mute Clip Audio"}
                </button>
                <button
                  type="button"
                  onClick={() => { onExtractAudioToA2(clip.id); setContextMenu(null); }}
                  className="flex w-full items-center gap-2 px-3 py-1.5 text-left hover:bg-[rgba(18,18,24,0.58)] cursor-pointer"
                >
                  <AudioWaveform className="h-3.5 w-3.5 text-[#30d158]" /> Detach Audio → A2
                </button>
                <button
                  type="button"
                  onClick={() => { onCopyClipAttributes(clip.id); setContextMenu(null); }}
                  className="flex w-full items-center gap-2 px-3 py-1.5 text-left hover:bg-[rgba(18,18,24,0.58)] cursor-pointer"
                >
                  <ClipboardCopy className="h-3.5 w-3.5 text-[#a1a1aa]" /> Copy Clip FX &amp; Grade
                </button>
                <button
                  type="button"
                  disabled={!hasCopiedClip}
                  onClick={() => { onOpenCopyPasteModal(); setContextMenu(null); }}
                  className="flex w-full items-center gap-2 px-3 py-1.5 text-left hover:bg-[rgba(18,18,24,0.58)] disabled:opacity-35 cursor-pointer"
                >
                  <ClipboardPaste className="h-3.5 w-3.5 text-[#a1a1aa]" /> Paste FX Attributes…
                </button>
              </>
            );
          })()}

          {contextMenu.kind === "audio" && (() => {
            const tr = musicTracks.find(t => t.id === contextMenu.trackId);
            if (!tr) return null;
            const currentLane = tr.trackId ?? "A2";
            return (
              <>
                <div className="truncate border-b border-white/[0.08] px-3 py-1.5 text-[10px] font-medium text-[#a1a1aa]">
                  {tr.name} · {currentLane}
                </div>
                <button
                  type="button"
                  onClick={() => { onDeleteAudioTrack(tr.id); setContextMenu(null); }}
                  className="flex w-full items-center gap-2 px-3 py-1.5 text-left font-semibold text-[#ff453a] hover:bg-[#d11a2a] hover:text-white cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Delete Audio Clip
                </button>
                <button
                  type="button"
                  onClick={() => { onDuplicateAudioTrack(tr.id); setContextMenu(null); }}
                  className="flex w-full items-center gap-2 px-3 py-1.5 text-left hover:bg-[rgba(18,18,24,0.58)] cursor-pointer"
                >
                  <CopyPlus className="h-3.5 w-3.5 text-[#a1a1aa]" /> Duplicate Audio
                </button>
                <button
                  type="button"
                  onClick={() => { onUpdateAudioTrack(tr.id, { muted: !tr.muted }); setContextMenu(null); }}
                  className="flex w-full items-center gap-2 px-3 py-1.5 text-left hover:bg-[rgba(18,18,24,0.58)] cursor-pointer"
                >
                  {tr.muted ? <Volume2 className="h-3.5 w-3.5 text-[#30d158]" /> : <VolumeX className="h-3.5 w-3.5 text-[#a1a1aa]" />}
                  {tr.muted ? "Unmute Audio" : "Mute Audio"}
                </button>
                <button
                  type="button"
                  onClick={() => { onUpdateAudioTrack(tr.id, { duckOnSpeech: !tr.duckOnSpeech }); setContextMenu(null); }}
                  className="flex w-full items-center gap-2 px-3 py-1.5 text-left hover:bg-[rgba(18,18,24,0.58)] cursor-pointer"
                >
                  <SlidersHorizontal className="h-3.5 w-3.5 text-[#a1a1aa]" />
                  {tr.duckOnSpeech ? "Disable Auto-Duck" : "Enable Auto-Duck under Speech"}
                </button>
                <button
                  type="button"
                  onClick={() => { onUpdateAudioTrack(tr.id, { trackId: currentLane === "A2" ? "A3" : "A2" }); setContextMenu(null); }}
                  className="flex w-full items-center gap-2 px-3 py-1.5 text-left hover:bg-[rgba(18,18,24,0.58)] cursor-pointer"
                >
                  <ArrowLeftRight className="h-3.5 w-3.5 text-[#a1a1aa]" /> Move to {currentLane === "A2" ? "A3" : "A2"}
                </button>
                {audioAssets.length > 0 && (
                  <>
                    <button
                      type="button"
                      onClick={() => setSwapMediaSubmenuOpen(v => !v)}
                      className="flex w-full items-center justify-between px-3 py-1.5 text-left hover:bg-[rgba(18,18,24,0.58)] cursor-pointer"
                    >
                      <span className="flex items-center gap-2">
                        <RefreshCw className="h-3.5 w-3.5 text-[#30d158]" /> Swap Audio Source…
                      </span>
                      <ChevronRight className="h-3 w-3 text-[#71717a]" />
                    </button>
                    {swapMediaSubmenuOpen && (
                      <div className="max-h-32 overflow-y-auto border-t border-white/[0.08] bg-[rgba(8,8,12,0.68)] py-1">
                        {audioAssets.map(a => (
                          <button
                            key={a.id}
                            type="button"
                            onClick={() => { onReplaceAudioMedia(tr.id, a); setContextMenu(null); }}
                            className="flex w-full items-center gap-2 truncate px-4 py-1 text-left text-[10.5px] hover:bg-[rgba(48,209,88,0.14)] hover:text-white cursor-pointer"
                          >
                            <AudioWaveform className="h-3 w-3 shrink-0" />
                            <span className="truncate">{a.name}</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </>
                )}
              </>
            );
          })()}

          {contextMenu.kind === "text" && (() => {
            const layer = textLayers.find(t => t.id === contextMenu.textId);
            if (!layer) return null;
            return (
              <>
                <div className="truncate border-b border-white/[0.08] px-3 py-1.5 text-[10px] font-medium text-[#a1a1aa]">
                  Title: {layer.text}
                </div>
                <button
                  type="button"
                  onClick={() => { onDeleteTextLayer(layer.id); setContextMenu(null); }}
                  className="flex w-full items-center gap-2 px-3 py-1.5 text-left font-semibold text-[#ff453a] hover:bg-[#d11a2a] hover:text-white cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Delete Title Graphic
                </button>
                <button
                  type="button"
                  onClick={() => { onDuplicateTextLayer(layer.id); setContextMenu(null); }}
                  className="flex w-full items-center gap-2 px-3 py-1.5 text-left hover:bg-[rgba(18,18,24,0.58)] cursor-pointer"
                >
                  <CopyPlus className="h-3.5 w-3.5 text-[#a1a1aa]" /> Duplicate Title
                </button>
                <button
                  type="button"
                  onClick={() => { onFocusInspectorTab("overlay"); setContextMenu(null); }}
                  className="flex w-full items-center gap-2 px-3 py-1.5 text-left hover:bg-[rgba(18,18,24,0.58)] cursor-pointer"
                >
                  <Type className="h-3.5 w-3.5 text-[#ff453a]" /> Edit Style in Inspector
                </button>
              </>
            );
          })()}

          {contextMenu.kind === "caption" && (() => {
            const cue = captions.find(c => c.id === contextMenu.cueId);
            if (!cue) return null;
            return (
              <>
                <div className="truncate border-b border-white/[0.08] px-3 py-1.5 text-[10px] font-medium text-[#a1a1aa]">
                  Caption · {formatDuration(cue.start)}
                </div>
                <button
                  type="button"
                  onClick={() => { onDeleteCaption(cue.id); setContextMenu(null); }}
                  className="flex w-full items-center gap-2 px-3 py-1.5 text-left font-semibold text-[#ff453a] hover:bg-[#d11a2a] hover:text-white cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Delete Caption
                </button>
                <button
                  type="button"
                  onClick={() => { onDuplicateCaption(cue.id); setContextMenu(null); }}
                  className="flex w-full items-center gap-2 px-3 py-1.5 text-left hover:bg-[rgba(18,18,24,0.58)] cursor-pointer"
                >
                  <CopyPlus className="h-3.5 w-3.5 text-[#a1a1aa]" /> Duplicate Caption
                </button>
                <button
                  type="button"
                  onClick={() => { onFocusInspectorTab("captions"); setContextMenu(null); }}
                  className="flex w-full items-center gap-2 px-3 py-1.5 text-left hover:bg-[rgba(18,18,24,0.58)] cursor-pointer"
                >
                  <Type className="h-3.5 w-3.5 text-[#ffd60a]" /> Edit Text in Inspector
                </button>
              </>
            );
          })()}

          {contextMenu.kind === "marker" && (() => {
            const m = markers.find(mk => mk.id === contextMenu.markerId);
            return (
              <>
                <div className="border-b border-white/[0.08] px-3 py-1.5 text-[10px] font-medium text-[#a1a1aa]">
                  {m?.label ?? "Timeline Marker"}
                </div>
                {m && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingMarkerId(m.id);
                      setEditingMarkerDraft(m.label);
                      setContextMenu(null);
                    }}
                    className="flex w-full items-center gap-2 px-3 py-1.5 text-left hover:bg-[rgba(18,18,24,0.58)] cursor-pointer"
                  >
                    <Flag className="h-3.5 w-3.5 text-[#30d158]" /> Rename / Recolor Marker…
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => { onDeleteMarker(contextMenu.markerId); setContextMenu(null); }}
                  className="flex w-full items-center gap-2 px-3 py-1.5 text-left font-semibold text-[#ff453a] hover:bg-[#d11a2a] hover:text-white cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Delete Marker
                </button>
              </>
            );
          })()}

          {contextMenu.kind === "overlay" && (
            <>
              <div className="border-b border-white/[0.08] px-3 py-1.5 text-[10px] font-medium text-[#a1a1aa]">
                Brand Logo Overlay
              </div>
              <button
                type="button"
                onClick={() => { onDeleteOverlay(); setContextMenu(null); }}
                className="flex w-full items-center gap-2 px-3 py-1.5 text-left font-semibold text-[#ff453a] hover:bg-[#d11a2a] hover:text-white cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" /> Delete Logo Overlay
              </button>
              <button
                type="button"
                onClick={() => { onFocusInspectorTab("overlay"); setContextMenu(null); }}
                className="flex w-full items-center gap-2 px-3 py-1.5 text-left hover:bg-[rgba(18,18,24,0.58)] cursor-pointer"
              >
                <ImageIcon className="h-3.5 w-3.5 text-[#a1a1aa]" /> Edit Overlay in Inspector
              </button>
            </>
          )}

          {contextMenu.kind === "empty" && (
            <>
              <div className="border-b border-white/[0.08] px-3 py-1.5 font-mono text-[9.5px] text-[#a1a1aa]">
                Timeline @ {formatTimecode(contextMenu.timeSec, fps)}
              </div>
              <button
                type="button"
                onClick={() => { onAddTextAt(contextMenu.timeSec); setContextMenu(null); }}
                className="flex w-full items-center gap-2 px-3 py-1.5 text-left hover:bg-[rgba(18,18,24,0.58)] cursor-pointer"
              >
                <Type className="h-3.5 w-3.5 text-[#ff453a]" /> Add Title Graphic Here (G1)
              </button>
              <button
                type="button"
                onClick={() => { onAddCaptionAt(contextMenu.timeSec); setContextMenu(null); }}
                className="flex w-full items-center gap-2 px-3 py-1.5 text-left hover:bg-[rgba(18,18,24,0.58)] cursor-pointer"
              >
                <Type className="h-3.5 w-3.5 text-[#ffd60a]" /> Add Caption Here (C1)
              </button>
              <button
                type="button"
                onClick={() => { onAddMarkerAt(contextMenu.timeSec); setContextMenu(null); }}
                className="flex w-full items-center gap-2 px-3 py-1.5 text-left hover:bg-[rgba(18,18,24,0.58)] cursor-pointer"
              >
                <Bookmark className="h-3.5 w-3.5 text-[#30d158]" /> Add Marker Here (M)
              </button>
              <button
                type="button"
                onClick={() => { onSplitAllAt(contextMenu.timeSec); setContextMenu(null); }}
                className="flex w-full items-center gap-2 px-3 py-1.5 text-left hover:bg-[rgba(18,18,24,0.58)] cursor-pointer"
              >
                <Scissors className="h-3.5 w-3.5 text-[#a1a1aa]" /> Blade Cut All Tracks Here
              </button>
              <button
                type="button"
                onClick={() => { onInsertMatteAt(); setContextMenu(null); }}
                className="flex w-full items-center gap-2 px-3 py-1.5 text-left hover:bg-[rgba(18,18,24,0.58)] cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5 text-[#a1a1aa]" /> Insert Black Title Slate
              </button>
              <div className="my-1 h-px bg-[rgba(18,18,24,0.58)]" />
              <button
                type="button"
                onClick={() => { onCloseAllGaps(); setContextMenu(null); }}
                className="flex w-full items-center gap-2 px-3 py-1.5 text-left hover:bg-[rgba(18,18,24,0.58)] cursor-pointer"
              >
                <Layers className="h-3.5 w-3.5 text-[#a1a1aa]" /> Close All V1 Gaps
              </button>
              <button
                type="button"
                onClick={() => { onOpenVoiceoverModal(); setContextMenu(null); }}
                className="flex w-full items-center gap-2 px-3 py-1.5 text-left hover:bg-[rgba(18,18,24,0.58)] cursor-pointer"
              >
                <Mic className="h-3.5 w-3.5 text-[#ff453a]" /> Record Live Voiceover
              </button>
              <button
                type="button"
                onClick={() => { onOpenAudioGenModal(); setContextMenu(null); }}
                className="flex w-full items-center gap-2 px-3 py-1.5 text-left hover:bg-[rgba(18,18,24,0.58)] cursor-pointer"
              >
                <AudioWaveform className="h-3.5 w-3.5 text-[#30d158]" /> Generate Studio Audio Bed
              </button>
            </>
          )}
        </div>
      )}
    </section>
  );
}
