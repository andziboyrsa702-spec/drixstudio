"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeftRight,
  AudioWaveform,
  Bookmark,
  ChevronLeft,
  ChevronRight,
  ClipboardCopy,
  ClipboardPaste,
  Copy,
  CopyPlus,
  Eye,
  EyeOff,
  Film,
  Flag,
  Image as ImageIcon,
  Layers,
  Lock,
  Magnet,
  Mic,
  MousePointer2,
  Plus,
  Redo2,
  RefreshCw,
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
import {
  DRIX_TRANSITIONS,
  type TransitionCategory
} from "@/lib/drix-engine";
import {
  computeMagneticSnap,
  getClipSequenceLength
} from "@/lib/drix-pro-nle";
import { formatDuration, formatTimecode } from "@/lib/timecode";
import type {
  AudioTrackClip,
  CaptionCue,
  OverlayLayer,
  TimelineMarker,
  TransitionKind
} from "@/lib/types";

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
  keyframes: {
    points?: Array<{ id: string; time: number; scale: number }>;
  };
  audio: {
    volume: number;
    muted: boolean;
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
  ccVisible: boolean;
};

type ContextMenuTarget =
  | { kind: "video"; clipId: string; x: number; y: number }
  | { kind: "audio"; trackId: string; x: number; y: number }
  | { kind: "caption"; cueId: string; x: number; y: number }
  | { kind: "marker"; markerId: string; x: number; y: number }
  | { kind: "overlay"; x: number; y: number }
  | { kind: "empty"; timeSec: number; x: number; y: number };

type DragSession =
  | {
      kind: "video-move";
      clipId: string;
      startClientX: number;
      startClientY: number;
      origStart: number;
      origTrack: "V1" | "V2" | "V3";
      clipLen: number;
    }
  | {
      kind: "video-trim";
      clipId: string;
      edge: "trimStart" | "trimEnd";
      startClientX: number;
      origTrimStart: number;
      origTrimEnd: number;
      origStartTime: number;
      duration: number;
      speed: number;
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
      kind: "overlay-move";
      startClientX: number;
      origStart: number;
      origEnd: number;
    };

export function DrixProTimeline({
  projectName,
  status,
  fps,
  clips,
  selectedId,
  selectedAudioId,
  selectedCaptionId,
  musicTracks,
  captions,
  markers,
  activeOverlay,
  assets,
  waveformCache,
  videoThumbnailCache,
  trackState,
  sequenceTime,
  sequenceDuration,
  clipTime,
  playing,
  masterMuted,
  activeTool,
  snapEnabled,
  magneticMode,
  timelineZoom,
  timelineHeight,
  canUndo,
  canRedo,
  hasCopiedClip,
  analyzingAudio,
  hasCover,
  onSelectClip,
  onSelectAudio,
  onSelectCaption,
  onSetActiveTool,
  onToggleSnap,
  onToggleMagneticMode,
  onSetZoom,
  onSetHeight,
  onSeek,
  onUndo,
  onRedo,
  onToggleTrackState,
  onSplitAtPlayhead,
  onSplitAllTracks,
  onRippleTrimStart,
  onRippleTrimEnd,
  onDuplicateClip,
  onDeleteClip,
  onRippleDeleteClip,
  onCloseAllGaps,
  onMoveClip,
  onTrimClip,
  onSwapClips,
  onReorderClipDirection,
  onReplaceClipMedia,
  onSetClipTransition,
  onApplyTransitionToAll,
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
  onAddMarkerAt,
  onDeleteMarker,
  onUpdateOverlayTiming,
  onDeleteOverlay,
  onInsertMatteAt,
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
  selectedAudioId: string;
  selectedCaptionId: string;
  musicTracks: AudioTrackClip[];
  captions: CaptionCue[];
  markers: TimelineMarker[];
  activeOverlay: OverlayLayer | null;
  assets: ProTimelineAssetOption[];
  waveformCache: Record<string, number[]>;
  videoThumbnailCache: Record<string, string[]>;
  trackState: ProTimelineTrackState;
  sequenceTime: number;
  sequenceDuration: number;
  clipTime: number;
  playing: boolean;
  masterMuted: boolean;
  activeTool: "select" | "razor";
  snapEnabled: boolean;
  magneticMode: boolean;
  timelineZoom: number;
  timelineHeight: number;
  canUndo: boolean;
  canRedo: boolean;
  hasCopiedClip: boolean;
  analyzingAudio: boolean;
  hasCover: boolean;
  onSelectClip: (id: string) => void;
  onSelectAudio: (id: string) => void;
  onSelectCaption: (id: string) => void;
  onSetActiveTool: (tool: "select" | "razor") => void;
  onToggleSnap: () => void;
  onToggleMagneticMode: () => void;
  onSetZoom: (next: number) => void;
  onSetHeight: (next: number) => void;
  onSeek: (sec: number) => void;
  onUndo: () => void;
  onRedo: () => void;
  onToggleTrackState: (key: keyof ProTimelineTrackState) => void;
  onSplitAtPlayhead: () => void;
  onSplitAllTracks: () => void;
  onRippleTrimStart: () => void;
  onRippleTrimEnd: () => void;
  onDuplicateClip: (clipId: string) => void;
  onDeleteClip: (clipId: string) => void;
  onRippleDeleteClip: (clipId: string) => void;
  onCloseAllGaps: () => void;
  onMoveClip: (clipId: string, startTime: number, trackId: "V1" | "V2" | "V3", finalize?: boolean) => void;
  onTrimClip: (clipId: string, trimStart: number, trimEnd: number, startTime?: number) => void;
  onSwapClips: (idA: string, idB: string) => void;
  onReorderClipDirection: (clipId: string, dir: -1 | 1) => void;
  onReplaceClipMedia: (clipId: string, asset: ProTimelineAssetOption) => void;
  onSetClipTransition: (clipId: string, kind: TransitionKind, duration?: number) => void;
  onApplyTransitionToAll: (kind: TransitionKind, duration: number) => void;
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
  onAddMarkerAt: (sec?: number) => void;
  onDeleteMarker: (markerId: string) => void;
  onUpdateOverlayTiming: (startTime: number, endTime: number) => void;
  onDeleteOverlay: () => void;
  onInsertMatteAt: () => void;
  onOpenSmartClipper: () => void;
  onOpenCoverModal: () => void;
  onOpenVoiceoverModal: () => void;
  onOpenAudioGenModal: () => void;
  onFocusInspectorTab: (tab: "video" | "color" | "overlay" | "audio" | "captions" | "pro") => void;
}) {
  const lanesContainerRef = useRef<HTMLDivElement>(null);
  const scrubbingRulerRef = useRef(false);
  const dragRef = useRef<DragSession | null>(null);

  const [snapGuideSec, setSnapGuideSec] = useState<number | null>(null);
  const [draggingClipId, setDraggingClipId] = useState<string | null>(null);
  const [swapTargetClipId, setSwapTargetClipId] = useState<string | null>(null);
  const [hoverTrackDrop, setHoverTrackDrop] = useState<"V1" | "V2" | "V3" | "A2" | "A3" | null>(null);
  const [contextMenu, setContextMenu] = useState<ContextMenuTarget | null>(null);
  const [swapMediaSubmenuOpen, setSwapMediaSubmenuOpen] = useState(false);

  // Direct On-Timeline Transition Popover state
  const [transitionPopover, setTransitionPopover] = useState<{
    clipId: string;
    category: "All" | TransitionCategory;
  } | null>(null);

  const selected = useMemo(() => clips.find(c => c.id === selectedId) ?? null, [clips, selectedId]);
  const videoAssets = useMemo(() => assets.filter(a => a.type === "video" && a.url), [assets]);
  const audioAssets = useMemo(() => assets.filter(a => a.type === "audio" && a.url), [assets]);

  // Display span guarantees generous editing canvas even on short/empty projects
  const displaySpan = useMemo(() => Math.max(sequenceDuration, 10), [sequenceDuration]);
  const playheadPercent = sequenceDuration > 0 ? Math.min(100, Math.max(0, (sequenceTime / displaySpan) * 100)) : 0;

  // Close context menu on outside click or Escape
  useEffect(() => {
    if (!contextMenu && !transitionPopover) return;
    const onDown = () => {
      setContextMenu(null);
      setSwapMediaSubmenuOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setContextMenu(null);
        setTransitionPopover(null);
        setSwapMediaSubmenuOpen(false);
      }
    };
    window.addEventListener("pointerdown", onDown);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [contextMenu, transitionPopover]);

  const isVideoTrackLocked = (t: "V1" | "V2" | "V3") =>
    t === "V1" ? trackState.v1Locked : t === "V2" ? trackState.v2Locked : trackState.v3Locked;

  const collectSnapPoints = (excludeClipId?: string): number[] => {
    const pts: number[] = [0, sequenceTime];
    for (const m of markers) pts.push(m.time);
    for (const c of clips) {
      if (c.id === excludeClipId) continue;
      const len = getClipSequenceLength(c);
      pts.push(c.startTime, c.startTime + len);
    }
    for (const a of musicTracks) {
      pts.push(a.startTime, a.startTime + a.duration);
    }
    return pts;
  };

  // Unified smooth global pointer move/up for ALL timeline dragging, swapping & trimming
  useEffect(() => {
    const onPointerMove = (e: PointerEvent) => {
      const drag = dragRef.current;
      const container = lanesContainerRef.current;
      if (!drag || !container) return;

      const rect = container.getBoundingClientRect();
      const pxPerSec = Math.max(8, rect.width / displaySpan);
      const dxSec = (e.clientX - drag.startClientX) / pxPerSec;

      if (drag.kind === "video-move") {
        const rawStart = Math.max(0, drag.origStart + dxSec);
        let nextStart = rawStart;
        if (snapEnabled) {
          const pts = collectSnapPoints(drag.clipId);
          const snapStart = computeMagneticSnap(rawStart, pts, Math.max(0.18, 10 / pxPerSec));
          const snapEnd = computeMagneticSnap(rawStart + drag.clipLen, pts, Math.max(0.18, 10 / pxPerSec));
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

        // Detect hovered track lane AND hovered sibling clip for Drag-to-Swap!
        const under = document.elementsFromPoint(e.clientX, e.clientY);
        let targetTrack: "V1" | "V2" | "V3" = drag.origTrack;
        let foundSwapId: string | null = null;
        for (const el of under) {
          const clipAttr = (el as HTMLElement).dataset?.clipId;
          if (clipAttr && clipAttr !== drag.clipId) {
            foundSwapId = clipAttr;
          }
          const trackAttr = (el as HTMLElement).dataset?.videoTrack as "V1" | "V2" | "V3" | undefined;
          if (trackAttr && !isVideoTrackLocked(trackAttr)) {
            targetTrack = trackAttr;
          }
        }
        setSwapTargetClipId(foundSwapId);
        setHoverTrackDrop(targetTrack !== drag.origTrack ? targetTrack : null);

        // Only live-move start position when NOT hovering squarely over another clip to swap
        if (!foundSwapId) {
          onMoveClip(drag.clipId, Number(nextStart.toFixed(3)), targetTrack, false);
        }
        return;
      }

      if (drag.kind === "video-trim") {
        const sourceDelta = dxSec * Math.max(0.1, drag.speed);
        if (drag.edge === "trimStart") {
          const nextIn = Math.max(0, Math.min(drag.origTrimEnd - 0.15, drag.origTrimStart + sourceDelta));
          const deltaSeq = (nextIn - drag.origTrimStart) / Math.max(0.1, drag.speed);
          onTrimClip(
            drag.clipId,
            Number(nextIn.toFixed(2)),
            drag.origTrimEnd,
            Number(Math.max(0, drag.origStartTime + deltaSeq).toFixed(3))
          );
        } else {
          const maxEnd = drag.duration > 0 ? drag.duration : drag.origTrimEnd + 60;
          const nextOut = Math.max(drag.origTrimStart + 0.15, Math.min(maxEnd, drag.origTrimEnd + sourceDelta));
          onTrimClip(drag.clipId, drag.origTrimStart, Number(nextOut.toFixed(2)));
        }
        return;
      }

      if (drag.kind === "audio-move") {
        const rawStart = Math.max(0, drag.origStart + dxSec);
        let nextStart = rawStart;
        if (snapEnabled) {
          const snap = computeMagneticSnap(rawStart, collectSnapPoints(), Math.max(0.18, 10 / pxPerSec));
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
        return;
      }

      if (drag.kind === "audio-trim") {
        const nextDur = Math.max(0.3, Number((drag.origDur + dxSec).toFixed(2)));
        onUpdateAudioTrack(drag.audioId, { duration: nextDur });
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

      if (drag.kind === "overlay-move") {
        const span = Math.max(0.4, drag.origEnd - drag.origStart);
        const nextStart = Math.max(0, Number((drag.origStart + dxSec).toFixed(2)));
        onUpdateOverlayTiming(nextStart, Number((nextStart + span).toFixed(2)));
      }
    };

    const onPointerUp = () => {
      const drag = dragRef.current;
      if (!drag) return;
      if (drag.kind === "video-move") {
        if (swapTargetClipId && swapTargetClipId !== drag.clipId) {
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
  }, [displaySpan, snapEnabled, swapTargetClipId, clips, markers, musicTracks, sequenceTime]);

  const openContextMenu = (e: React.MouseEvent, target: ContextMenuTarget) => {
    e.preventDefault();
    e.stopPropagation();
    const clampedX = Math.min(window.innerWidth - 236, Math.max(8, e.clientX));
    const clampedY = Math.min(window.innerHeight - 360, Math.max(8, e.clientY));
    setSwapMediaSubmenuOpen(false);
    setContextMenu({ ...target, x: clampedX, y: clampedY });
  };

  const handleRulerPointer = (clientX: number, targetEl: HTMLDivElement) => {
    const rect = targetEl.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / Math.max(1, rect.width)));
    onSeek(Math.min(sequenceDuration, ratio * displaySpan));
  };

  const renderVideoTrack = (trackId: "V3" | "V2" | "V1") => {
    const isV1 = trackId === "V1";
    const visible = trackId === "V1" ? trackState.v1Visible : trackId === "V2" ? trackState.v2Visible : trackState.v3Visible;
    const locked = isVideoTrackLocked(trackId);
    const trackClips = clips
      .filter(c => c.trackId === trackId)
      .slice()
      .sort((a, b) => a.startTime - b.startTime);

    return (
      <div
        key={trackId}
        data-video-track={trackId}
        onContextMenu={e => {
          const rect = lanesContainerRef.current?.getBoundingClientRect();
          const t = rect ? Math.max(0, ((e.clientX - rect.left) / Math.max(1, rect.width)) * displaySpan) : sequenceTime;
          openContextMenu(e, { kind: "empty", timeSec: Number(t.toFixed(2)), x: e.clientX, y: e.clientY });
        }}
        style={{ opacity: visible ? 1 : 0.38 }}
        className={`relative border-b border-[#222731] transition-colors ${
          isV1 ? "h-[68px]" : "h-[34px]"
        } ${hoverTrackDrop === trackId ? "bg-[#ed1c2b]/10 ring-1 ring-inset ring-[#ed1c2b]/50" : "bg-[#13161c]"}`}
        aria-label={`Video track ${trackId}`}
      >
        {trackClips.map((clip, idx) => {
          const len = getClipSequenceLength(clip);
          const leftPct = (clip.startTime / displaySpan) * 100;
          const widthPct = Math.max(2.4, (len / displaySpan) * 100);
          const isSel = clip.id === selectedId;
          const isDragging = draggingClipId === clip.id;
          const isSwapTarget = swapTargetClipId === clip.id;
          const trDef = clip.transitionIn !== "none" ? DRIX_TRANSITIONS.find(t => t.id === clip.transitionIn) : null;
          const thumbKey = `${clip.id}:${clip.trimStart.toFixed(3)}:${clip.trimEnd.toFixed(3)}`;
          const thumbs = videoThumbnailCache[thumbKey] ?? [];
          const hasPrevAdjacent = idx > 0;

          return (
            <React.Fragment key={clip.id}>
              {/* Clip Block */}
              <div
                data-clip-id={clip.id}
                onPointerDown={e => {
                  if (e.button !== 0) return;
                  if ((e.target as HTMLElement).closest("[data-clip-action]")) return;
                  e.stopPropagation();
                  onSelectClip(clip.id);
                  if (activeTool === "razor") {
                    onSplitAtPlayhead();
                    return;
                  }
                  if (locked) return;
                  setDraggingClipId(clip.id);
                  dragRef.current = {
                    kind: "video-move",
                    clipId: clip.id,
                    startClientX: e.clientX,
                    startClientY: e.clientY,
                    origStart: clip.startTime,
                    origTrack: clip.trackId,
                    clipLen: len
                  };
                }}
                onContextMenu={e => {
                  onSelectClip(clip.id);
                  openContextMenu(e, { kind: "video", clipId: clip.id, x: e.clientX, y: e.clientY });
                }}
                style={{
                  left: `${leftPct}%`,
                  width: `${widthPct}%`,
                  top: isV1 ? "3px" : "2px",
                  zIndex: isDragging ? 35 : isSel ? 20 : 10
                }}
                className={`group absolute flex flex-col overflow-hidden rounded-[4px] border select-none transition-shadow ${
                  isV1 ? "h-[62px]" : "h-[29px]"
                } ${locked ? "cursor-not-allowed" : activeTool === "razor" ? "cursor-crosshair" : "cursor-grab active:cursor-grabbing"} ${
                  isSwapTarget
                    ? "border-2 border-dashed border-[#ed1c2b] ring-2 ring-[#ed1c2b]/60 shadow-[0_0_16px_rgba(237,28,43,0.45)]"
                    : isSel
                      ? "border-[#ed1c2b] ring-1 ring-[#ed1c2b]/60 shadow-[0_2px_10px_rgba(0,0,0,0.65)]"
                      : isV1
                        ? "border-[#384252] hover:border-[#637085]"
                        : "border-[#4b5568] hover:border-[#8896ad]"
                }`}
              >
                {/* Swap Drop Indicator Overlay */}
                {isSwapTarget && (
                  <div className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center bg-[#ed1c2b]/35 backdrop-blur-[1px]">
                    <span className="inline-flex items-center gap-1 rounded-[3px] bg-[#ed1c2b] px-2 py-0.5 font-mono text-[9.5px] font-bold uppercase tracking-wider text-white shadow">
                      <ArrowLeftRight className="h-3 w-3" /> Drop to Swap
                    </span>
                  </div>
                )}

                {/* Clip Header Strip */}
                <div
                  className={`relative z-10 flex shrink-0 items-center justify-between gap-1 px-1.5 ${
                    isV1 ? "h-[19px]" : "h-full"
                  } ${
                    isSel
                      ? "bg-[#2a1a1e] text-white"
                      : isV1
                        ? "bg-[#1f2632] text-[#dce3ef]"
                        : "bg-[#242936] text-[#d5dce8]"
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-1">
                    {clip.matteColor && (
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-[2px] border border-white/25"
                        style={{ backgroundColor: clip.matteColor }}
                      />
                    )}
                    <span className="truncate text-[10px] font-medium">{clip.name}</span>
                    {clip.speed !== 1 && (
                      <span className="shrink-0 rounded-[2px] bg-[#303847] px-1 font-mono text-[8px] text-[#cfd6e3]">
                        {clip.speed}×
                      </span>
                    )}
                    {clip.reversed && (
                      <span className="shrink-0 rounded-[2px] bg-[#ed1c2b] px-1 font-mono text-[7.5px] font-bold text-white">
                        REV
                      </span>
                    )}
                    {clip.audio.muted && (
                      <VolumeX className="h-2.5 w-2.5 shrink-0 text-[#9aa2b1]" />
                    )}
                  </div>

                  {/* Quick Hover Actions (Swap + 1-Click Delete ×) */}
                  <div className="flex shrink-0 items-center gap-0.5">
                    {trDef && (
                      <button
                        type="button"
                        data-clip-action="true"
                        onClick={e => {
                          e.stopPropagation();
                          setTransitionPopover({ clipId: clip.id, category: "All" });
                        }}
                        title={`Transition: ${trDef.label} (${clip.transitionDuration.toFixed(1)}s) — click to edit`}
                        className="rounded-[2px] bg-[#d97706] px-1 font-mono text-[8px] font-bold text-[#111] hover:bg-[#f59e0b] cursor-pointer"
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
                      title="Delete clip (or right-click for more options)"
                      className="flex h-4 w-4 items-center justify-center rounded-[2px] text-[#8d96a6] opacity-0 transition-opacity hover:bg-[#ed1c2b] hover:text-white group-hover:opacity-100 cursor-pointer"
                    >
                      <X className="h-2.5 w-2.5" />
                    </button>
                  </div>
                </div>

                {/* V1 Filmstrip Frames + Keyframe Diamonds */}
                {isV1 && (
                  <div
                    className="relative flex flex-1 overflow-hidden"
                    style={{ backgroundColor: clip.matteColor || "#0d1016" }}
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
                      <div className="flex h-full w-full items-center justify-between bg-gradient-to-r from-[#12161e] via-[#191f2a] to-[#12161e] px-2 font-mono text-[9px] text-[#6d7687]">
                        <span>{formatDuration(len)}</span>
                        <span>Right-click for options</span>
                      </div>
                    )}
                    {(clip.keyframes.points ?? []).map(kfPt => {
                      const kfLeft = Math.max(2, Math.min(98, (kfPt.time / Math.max(0.1, len)) * 100));
                      return (
                        <span
                          key={kfPt.id}
                          title={`Keyframe @ ${kfPt.time.toFixed(2)}s (${Math.round(kfPt.scale)}%)`}
                          style={{ left: `${kfLeft}%` }}
                          className="pointer-events-none absolute bottom-1 z-20 -translate-x-1/2 text-[9px] leading-none text-[#facc15] drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]"
                        >
                          ◆
                        </span>
                      );
                    })}
                  </div>
                )}

                {/* Precision Left & Right Trim Handles */}
                {!locked && (
                  <>
                    <div
                      data-clip-action="true"
                      onPointerDown={e => {
                        if (e.button !== 0) return;
                        e.stopPropagation();
                        onSelectClip(clip.id);
                        dragRef.current = {
                          kind: "video-trim",
                          clipId: clip.id,
                          edge: "trimStart",
                          startClientX: e.clientX,
                          origTrimStart: clip.trimStart,
                          origTrimEnd: clip.trimEnd > clip.trimStart ? clip.trimEnd : clip.duration || 5,
                          origStartTime: clip.startTime,
                          duration: clip.duration,
                          speed: clip.speed || 1
                        };
                      }}
                      title="Drag to trim clip In point"
                      className="absolute inset-y-0 left-0 z-25 flex w-2 cursor-ew-resize items-center justify-center bg-transparent hover:bg-[#ed1c2b]/80"
                    >
                      <div className="h-5 w-[2px] rounded-full bg-white/30 group-hover:bg-white/80" />
                    </div>
                    <div
                      data-clip-action="true"
                      onPointerDown={e => {
                        if (e.button !== 0) return;
                        e.stopPropagation();
                        onSelectClip(clip.id);
                        dragRef.current = {
                          kind: "video-trim",
                          clipId: clip.id,
                          edge: "trimEnd",
                          startClientX: e.clientX,
                          origTrimStart: clip.trimStart,
                          origTrimEnd: clip.trimEnd > clip.trimStart ? clip.trimEnd : clip.duration || 5,
                          origStartTime: clip.startTime,
                          duration: clip.duration,
                          speed: clip.speed || 1
                        };
                      }}
                      title="Drag to trim clip Out point"
                      className="absolute inset-y-0 right-0 z-25 flex w-2 cursor-ew-resize items-center justify-center bg-transparent hover:bg-[#ed1c2b]/80"
                    >
                      <div className="h-5 w-[2px] rounded-full bg-white/30 group-hover:bg-white/80" />
                    </div>
                  </>
                )}
              </div>

              {/* Direct On-Timeline Transition Junction Button right on every cut point! */}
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
                      : hasPrevAdjacent
                        ? "Add transition between clips"
                        : "Add intro transition"
                  }
                  style={{ left: `${leftPct}%` }}
                  className={`absolute top-1/2 z-30 flex h-5 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-[3px] border font-mono text-[8.5px] font-bold shadow-md transition-all cursor-pointer ${
                    trDef
                      ? "border-[#f59e0b] bg-[#d97706] px-1 text-[#111] hover:bg-[#f59e0b]"
                      : "w-5 border-[#3a4252] bg-[#1a1e27]/95 text-[#aeb6c4] hover:border-[#ed1c2b] hover:bg-[#c91522] hover:text-white"
                  }`}
                >
                  {trDef ? trDef.short : <Plus className="h-3 w-3" />}
                </button>
              )}
            </React.Fragment>
          );
        })}

        {/* V2 Brand Logo Overlay Bar (Draggable + 1-click Delete) */}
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
              width: `${Math.max(4, ((activeOverlay.endTime - activeOverlay.startTime) / displaySpan) * 100)}%`
            }}
            className="group absolute top-[3px] z-15 flex h-[27px] cursor-grab items-center justify-between gap-1 overflow-hidden rounded-[4px] border border-[#c91522]/70 bg-[#2e171c] px-2 text-[10px] font-medium text-[#f5d0d4] active:cursor-grabbing"
          >
            <span className="flex min-w-0 items-center gap-1">
              <ImageIcon className="h-3 w-3 shrink-0 text-[#ed1c2b]" />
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
              className="flex h-4 w-4 shrink-0 items-center justify-center rounded-[2px] text-[#d4a3a8] opacity-0 hover:bg-[#ed1c2b] hover:text-white group-hover:opacity-100 cursor-pointer"
            >
              <X className="h-2.5 w-2.5" />
            </button>
          </div>
        )}

        {isV1 && trackClips.length === 0 && (
          <div className="flex h-full items-center px-3 text-[10.5px] text-[#5e6675]">
            Drop or double-click videos from the Media Pool · Drag any clip onto another to swap · Right-click anywhere for tools
          </div>
        )}
      </div>
    );
  };

  const renderAudioLane = (lane: "A2" | "A3") => {
    const laneTracks = musicTracks.filter(t => (t.trackId ?? "A2") === lane);
    const laneMuted = lane === "A2" ? trackState.a2Muted : trackState.a3Muted;
    return (
      <div
        key={lane}
        data-audio-track={lane}
        onContextMenu={e => {
          const rect = lanesContainerRef.current?.getBoundingClientRect();
          const t = rect ? Math.max(0, ((e.clientX - rect.left) / Math.max(1, rect.width)) * displaySpan) : sequenceTime;
          openContextMenu(e, { kind: "empty", timeSec: Number(t.toFixed(2)), x: e.clientX, y: e.clientY });
        }}
        className={`relative h-[32px] border-b border-[#222731] transition-colors ${
          hoverTrackDrop === lane ? "bg-[#22c55e]/15 ring-1 ring-inset ring-[#22c55e]/50" : "bg-[#121619]"
        }`}
      >
        {laneTracks.map(track => {
          const isSel = track.id === selectedAudioId;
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
                width: `${Math.max(4, (track.duration / displaySpan) * 100)}%`
              }}
              className={`group absolute top-[3px] flex h-[25px] cursor-grab items-center justify-between gap-1.5 overflow-hidden rounded-[4px] border px-2 font-mono text-[9.5px] select-none active:cursor-grabbing ${
                isSel
                  ? "border-white bg-[#176e4b] text-white ring-1 ring-[#34d399]"
                  : "border-[#22855c] bg-[#124d36] text-[#bdf5de] hover:border-[#34d399]"
              } ${track.muted || laneMuted ? "opacity-40" : ""}`}
            >
              <span className="truncate font-sans text-[10px] font-medium">{track.name}</span>
              <div className="flex shrink-0 items-center gap-1">
                {track.duckOnSpeech && (
                  <span className="rounded bg-black/35 px-1 text-[8px] text-[#86efac]">DUCK</span>
                )}
                <span>{Math.round(track.volume * 100)}%</span>
                <button
                  type="button"
                  data-clip-action="true"
                  onClick={e => {
                    e.stopPropagation();
                    onDeleteAudioTrack(track.id);
                  }}
                  title="Delete audio track"
                  className="flex h-4 w-4 items-center justify-center rounded-[2px] text-[#9ee8c8] opacity-0 hover:bg-[#ed1c2b] hover:text-white group-hover:opacity-100 cursor-pointer"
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
                className="absolute inset-y-0 right-0 z-20 w-2 cursor-ew-resize hover:bg-[#34d399]/70"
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

  return (
    <section
      className="video-timeline relative flex shrink-0 gap-[3px] bg-[#0e1015] px-[3px] pb-[3px]"
      style={{ height: `${timelineHeight}px` }}
    >
      {/* Center Premium Multi-Track Timeline Shell */}
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden rounded-[4px] border border-[#282d38] bg-[#13161d]">
        {/* Top Advanced Timeline Action Toolbar */}
        <div className="flex h-8 shrink-0 items-center justify-between gap-2 border-b border-[#252a35] bg-[#181c24] px-2">
          {/* Left: Tool Mode + Quick Edit Actions */}
          <div className="flex min-w-0 items-center gap-1 overflow-x-auto">
            <div className="flex items-center rounded-[3px] border border-[#2b313e] bg-[#11141a] p-0.5">
              <button
                type="button"
                onClick={() => onSetActiveTool("select")}
                title="Select / Grab / Drag / Swap Tool (V)"
                className={`inline-flex h-5 items-center gap-1 rounded-[2px] px-1.5 text-[10px] font-medium cursor-pointer ${
                  activeTool === "select" ? "bg-[#c91522] text-white" : "text-[#9ca5b4] hover:text-white"
                }`}
              >
                <MousePointer2 className="h-3 w-3" />
                <span className="hidden xl:inline">Select</span>
              </button>
              <button
                type="button"
                onClick={() => onSetActiveTool("razor")}
                title="Razor Split Tool (C) — Click any clip to split"
                className={`inline-flex h-5 items-center gap-1 rounded-[2px] px-1.5 text-[10px] font-medium cursor-pointer ${
                  activeTool === "razor" ? "bg-[#c91522] text-white" : "text-[#9ca5b4] hover:text-white"
                }`}
              >
                <Scissors className="h-3 w-3" />
                <span className="hidden xl:inline">Split</span>
              </button>
            </div>

            <div className="h-4 w-px bg-[#2c3240]" />

            <button
              type="button"
              onClick={onUndo}
              disabled={!canUndo}
              title="Undo (Ctrl+Z)"
              className="flex h-6 w-6 items-center justify-center rounded-[3px] text-[#aeb6c4] hover:bg-[#252b36] hover:text-white disabled:opacity-25 cursor-pointer"
            >
              <Undo2 className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={onRedo}
              disabled={!canRedo}
              title="Redo (Ctrl+Shift+Z)"
              className="flex h-6 w-6 items-center justify-center rounded-[3px] text-[#aeb6c4] hover:bg-[#252b36] hover:text-white disabled:opacity-25 cursor-pointer"
            >
              <Redo2 className="h-3.5 w-3.5" />
            </button>

            <div className="h-4 w-px bg-[#2c3240]" />

            <button
              type="button"
              onClick={onSplitAtPlayhead}
              disabled={!selected}
              title="Split Selected Clip at Playhead (C)"
              className="inline-flex h-6 items-center gap-1 rounded-[3px] border border-[#2d3340] bg-[#1d222c] px-2 text-[10px] font-medium text-[#dce2ec] hover:border-[#ed1c2b] hover:text-white disabled:opacity-30 cursor-pointer"
            >
              <Scissors className="h-3 w-3" />
              <span>Cut</span>
            </button>

            <button
              type="button"
              onClick={onRippleTrimStart}
              disabled={!selected}
              title="Ripple Trim Clip Start to Playhead (Q)"
              className="hidden h-6 items-center rounded-[3px] border border-[#2d3340] bg-[#1d222c] px-1.5 font-mono text-[9.5px] text-[#c5cdd9] hover:border-[#ed1c2b] hover:text-white disabled:opacity-30 md:inline-flex cursor-pointer"
            >
              [Q
            </button>
            <button
              type="button"
              onClick={onRippleTrimEnd}
              disabled={!selected}
              title="Ripple Trim Clip End to Playhead (W)"
              className="hidden h-6 items-center rounded-[3px] border border-[#2d3340] bg-[#1d222c] px-1.5 font-mono text-[9.5px] text-[#c5cdd9] hover:border-[#ed1c2b] hover:text-white disabled:opacity-30 md:inline-flex cursor-pointer"
            >
              W]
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
              title="Add or Edit Transition on Selected Clip"
              className={`inline-flex h-6 items-center gap-1 rounded-[3px] border px-2 text-[10px] font-medium disabled:opacity-30 cursor-pointer ${
                selected && selected.transitionIn !== "none"
                  ? "border-[#d97706] bg-[#2c2112] text-[#fbbf24]"
                  : "border-[#2d3340] bg-[#1d222c] text-[#dce2ec] hover:border-[#ed1c2b] hover:text-white"
              }`}
            >
              <Layers className="h-3 w-3" />
              <span>Transition</span>
            </button>

            <button
              type="button"
              disabled={!selected}
              onClick={() => selected && onReorderClipDirection(selected.id, -1)}
              title="Swap Selected Clip with Previous Clip"
              className="flex h-6 w-6 items-center justify-center rounded-[3px] border border-[#2d3340] bg-[#1d222c] text-[#c5cdd9] hover:border-[#ed1c2b] hover:text-white disabled:opacity-30 cursor-pointer"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              disabled={!selected}
              onClick={() => selected && onReorderClipDirection(selected.id, 1)}
              title="Swap Selected Clip with Next Clip"
              className="flex h-6 w-6 items-center justify-center rounded-[3px] border border-[#2d3340] bg-[#1d222c] text-[#c5cdd9] hover:border-[#ed1c2b] hover:text-white disabled:opacity-30 cursor-pointer"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              disabled={!selected}
              onClick={() => selected && onDuplicateClip(selected.id)}
              title="Duplicate Selected Clip"
              className="flex h-6 w-6 items-center justify-center rounded-[3px] text-[#aeb6c4] hover:bg-[#252b36] hover:text-white disabled:opacity-30 cursor-pointer"
            >
              <Copy className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              disabled={!selected && !selectedAudioId && !selectedCaptionId}
              onClick={() => {
                if (selected) onRippleDeleteClip(selected.id);
                else if (selectedAudioId) onDeleteAudioTrack(selectedAudioId);
                else if (selectedCaptionId) onDeleteCaption(selectedCaptionId);
              }}
              title="Delete Selected Item & Close Gap (Shift+Del)"
              className="inline-flex h-6 items-center gap-1 rounded-[3px] border border-[#44252a] bg-[#241518] px-2 text-[10px] font-medium text-[#f5b4ba] hover:border-[#ed1c2b] hover:bg-[#c91522] hover:text-white disabled:opacity-30 cursor-pointer"
            >
              <Trash2 className="h-3 w-3" />
              <span className="hidden sm:inline">Delete</span>
            </button>

            <button
              type="button"
              disabled={clips.length < 2}
              onClick={onCloseAllGaps}
              title="Close All Empty Gaps on V1"
              className="hidden h-6 items-center gap-1 rounded-[3px] border border-[#2d3340] bg-[#1d222c] px-2 text-[10px] text-[#c5cdd9] hover:border-[#ed1c2b] hover:text-white disabled:opacity-30 lg:inline-flex cursor-pointer"
            >
              <Layers className="h-3 w-3" />
              <span>Close Gaps</span>
            </button>
          </div>

          {/* Center Status Pill */}
          <div className="hidden min-w-0 items-center gap-1.5 truncate text-[10px] text-[#838b9a] 2xl:flex" role="status">
            <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#22c55e]" />
            <span className="truncate font-medium text-[#d5dce8]">{projectName}</span>
            <span className="truncate">· {status}</span>
          </div>

          {/* Right: Snap, Magnetic Auto-Ripple, Markers/Captions, Zoom */}
          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={onToggleSnap}
              title={snapEnabled ? "Magnetic Snap: ON" : "Magnetic Snap: OFF"}
              className={`flex h-6 w-6 items-center justify-center rounded-[3px] cursor-pointer ${
                snapEnabled ? "bg-[#2a171b] text-[#ed1c2b]" : "text-[#7d8696] hover:text-white"
              }`}
            >
              <Magnet className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={onToggleMagneticMode}
              title={magneticMode ? "Auto-Ripple Track Packing: ON (clips stay tightly joined)" : "Free Placement Mode (clips can sit anywhere)"}
              className={`hidden h-6 items-center gap-1 rounded-[3px] border px-1.5 text-[9.5px] font-medium sm:inline-flex cursor-pointer ${
                magneticMode
                  ? "border-[#ed1c2b]/60 bg-[#2a171b] text-white"
                  : "border-[#2c3240] bg-[#161a22] text-[#8d96a6] hover:text-white"
              }`}
            >
              <ArrowLeftRight className="h-3 w-3" />
              <span>{magneticMode ? "Magnetic" : "Free"}</span>
            </button>
            <button
              type="button"
              onClick={() => onAddMarkerAt()}
              disabled={!clips.length}
              title="Add Timeline Marker (M)"
              className="flex h-6 w-6 items-center justify-center rounded-[3px] text-[#aeb6c4] hover:bg-[#252b36] hover:text-[#22c55e] disabled:opacity-30 cursor-pointer"
            >
              <Bookmark className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onAddCaptionAt()}
              title="Add Subtitle Cue at Playhead (T)"
              className="flex h-6 w-6 items-center justify-center rounded-[3px] text-[#aeb6c4] hover:bg-[#252b36] hover:text-[#f59e0b] cursor-pointer"
            >
              <Type className="h-3.5 w-3.5" />
            </button>

            <div className="mx-0.5 h-4 w-px bg-[#2c3240]" />

            <button
              type="button"
              onClick={() => onSetZoom(Math.max(0.5, Number((timelineZoom - 0.5).toFixed(1))))}
              aria-label="Zoom out timeline"
              className="flex h-6 w-5 items-center justify-center text-[#9ca5b4] hover:text-white cursor-pointer"
            >
              <ZoomOut className="h-3.5 w-3.5" />
            </button>
            <input
              aria-label="Timeline zoom"
              type="range"
              min={0.5}
              max={6}
              step={0.25}
              value={timelineZoom}
              onChange={e => onSetZoom(Number(e.target.value))}
              className="hidden w-16 accent-[#ed1c2b] md:block"
            />
            <button
              type="button"
              onClick={() => onSetZoom(Math.min(6, Number((timelineZoom + 0.5).toFixed(1))))}
              aria-label="Zoom in timeline"
              className="flex h-6 w-5 items-center justify-center text-[#9ca5b4] hover:text-white cursor-pointer"
            >
              <ZoomIn className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onSetZoom(1)}
              title="Reset timeline zoom to Fit (1.0×)"
              className="rounded-[2px] border border-[#2d3340] bg-[#161a22] px-1.5 py-0.5 font-mono text-[9px] text-[#c5cdd9] hover:text-white cursor-pointer"
            >
              {timelineZoom === 1 ? "Fit" : `${timelineZoom.toFixed(1)}×`}
            </button>

            <input
              aria-label="Timeline panel height"
              type="range"
              min={130}
              max={460}
              step={10}
              value={timelineHeight}
              onChange={e => onSetHeight(Number(e.target.value))}
              className="hidden w-12 accent-[#ed1c2b] xl:block"
              title="Adjust timeline height (or drag top splitter)"
            />
          </div>
        </div>

        {/* Scrollable Multi-Track Body */}
        <div
          onWheel={e => {
            if (e.ctrlKey || e.metaKey) {
              e.preventDefault();
              const delta = e.deltaY < 0 ? 0.5 : -0.5;
              onSetZoom(Math.max(0.5, Math.min(6, Number((timelineZoom + delta).toFixed(2)))));
            }
          }}
          className="flex min-h-0 flex-1 overflow-x-auto overflow-y-auto"
        >
          {/* Left Track Headers Column */}
          <div className="sticky left-0 z-30 flex w-[138px] shrink-0 flex-col border-r border-[#252a35] bg-[#171b22]">
            {/* Timecode Readout Header (Aligned with Ruler) */}
            <div className="flex h-9 items-center justify-between border-b border-[#252a35] bg-[#1b2029] px-2">
              <span className="font-mono text-[11px] font-semibold tracking-wide text-white">
                {formatTimecode(sequenceTime, fps)}
              </span>
              <span className="font-mono text-[9px] text-[#7f8896]">{fps}p</span>
            </div>

            {/* C1 Subtitles Header */}
            <div className="flex h-[28px] items-center justify-between border-b border-[#222731] px-2 text-[10px]">
              <div className="flex items-center gap-1.5">
                <span className="rounded-[2px] bg-[#d97706]/20 px-1 font-mono text-[9px] font-bold text-[#fbbf24]">C1</span>
                <span className="text-[#9ca5b4]">Captions</span>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => onAddCaptionAt()}
                  title="Add Caption at Playhead"
                  className="text-[#838c9c] hover:text-[#fbbf24] cursor-pointer"
                >
                  <Plus className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  onClick={() => onToggleTrackState("ccVisible")}
                  title="Toggle Captions Visibility"
                  className="text-[#838c9c] hover:text-white cursor-pointer"
                >
                  {trackState.ccVisible ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3 text-[#ed1c2b]" />}
                </button>
              </div>
            </div>

            {/* V3 Header */}
            <div className="flex h-[34px] items-center justify-between border-b border-[#222731] px-2 text-[10px]">
              <span className="font-mono font-semibold text-[#8d96a6]">V3</span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onToggleTrackState("v3Locked")}
                  title="Lock V3"
                  className="text-[#788294] hover:text-white cursor-pointer"
                >
                  {trackState.v3Locked ? <Lock className="h-3 w-3 text-[#ed1c2b]" /> : <Unlock className="h-3 w-3" />}
                </button>
                <button
                  type="button"
                  onClick={() => onToggleTrackState("v3Visible")}
                  title="Toggle V3 Visibility"
                  className="text-[#788294] hover:text-white cursor-pointer"
                >
                  {trackState.v3Visible ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3 text-[#ed1c2b]" />}
                </button>
              </div>
            </div>

            {/* V2 Header */}
            <div className="flex h-[34px] items-center justify-between border-b border-[#222731] px-2 text-[10px]">
              <div className="flex items-center gap-1">
                <span className="font-mono font-semibold text-[#adb6c4]">V2</span>
                <span className="text-[9px] text-[#6d7687]">PIP / FX</span>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onToggleTrackState("v2Locked")}
                  title="Lock V2"
                  className="text-[#788294] hover:text-white cursor-pointer"
                >
                  {trackState.v2Locked ? <Lock className="h-3 w-3 text-[#ed1c2b]" /> : <Unlock className="h-3 w-3" />}
                </button>
                <button
                  type="button"
                  onClick={() => onToggleTrackState("v2Visible")}
                  title="Toggle V2 Visibility"
                  className="text-[#788294] hover:text-white cursor-pointer"
                >
                  {trackState.v2Visible ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3 text-[#ed1c2b]" />}
                </button>
              </div>
            </div>

            {/* V1 Primary Video Header + Compact Utility Strip */}
            <div className="flex h-[68px] flex-col justify-between border-b border-[#222731] bg-[#1a1f28] px-2 py-1.5 text-[10px]">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <span className="rounded-[2px] bg-[#c91522] px-1.5 py-0.5 font-mono text-[9.5px] font-bold text-white">
                    V1
                  </span>
                  <span className="text-[9.5px] font-medium text-[#cfd6e3]">Main</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onToggleTrackState("v1Locked")}
                    title="Lock V1"
                    className="text-[#838c9c] hover:text-white cursor-pointer"
                  >
                    {trackState.v1Locked ? <Lock className="h-3 w-3 text-[#ed1c2b]" /> : <Unlock className="h-3 w-3" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleTrackState("v1Visible")}
                    title="Toggle V1 Visibility"
                    className="text-[#838c9c] hover:text-white cursor-pointer"
                  >
                    {trackState.v1Visible ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3 text-[#ed1c2b]" />}
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-1">
                <button
                  type="button"
                  onClick={() => onToggleTrackState("a1Muted")}
                  title={trackState.a1Muted ? "Unmute Clip Audio" : "Mute Clip Audio"}
                  className={`flex h-5 items-center justify-center rounded-[2px] border cursor-pointer ${
                    trackState.a1Muted
                      ? "border-[#ed1c2b] bg-[#2a171b] text-[#ed1c2b]"
                      : "border-[#2c3340] bg-[#13171f] text-[#9ca5b4] hover:text-white"
                  }`}
                >
                  {trackState.a1Muted ? <VolumeX className="h-3 w-3" /> : <Volume2 className="h-3 w-3" />}
                </button>
                <button
                  type="button"
                  disabled={analyzingAudio || !selected}
                  onClick={onOpenSmartClipper}
                  title="Smart Clipper — Remove Silent Pauses"
                  className="flex h-5 items-center justify-center rounded-[2px] border border-[#2c3340] bg-[#13171f] text-[#9ca5b4] hover:border-[#ed1c2b] hover:text-white disabled:opacity-35 cursor-pointer"
                >
                  <Scissors className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  onClick={onOpenCoverModal}
                  title="Project Cover Thumbnail"
                  className={`flex h-5 items-center justify-center rounded-[2px] border cursor-pointer ${
                    hasCover
                      ? "border-[#22c55e]/60 bg-[#13271d] text-[#4ade80]"
                      : "border-[#2c3340] bg-[#13171f] text-[#9ca5b4] hover:border-[#ed1c2b] hover:text-white"
                  }`}
                >
                  <ImageIcon className="h-3 w-3" />
                </button>
              </div>
            </div>

            {/* A1 Audio Header */}
            <div className="flex h-[42px] items-center justify-between border-b border-[#222731] px-2 text-[10px]">
              <div className="flex items-center gap-1.5">
                <span className="rounded-[2px] bg-[#156544] px-1.5 py-0.5 font-mono text-[9.5px] font-bold text-[#a7f3d0]">
                  A1
                </span>
                <span className="text-[#9ca5b4]">Video Audio</span>
              </div>
              <button
                type="button"
                onClick={() => onToggleTrackState("a1Muted")}
                title="Mute A1"
                className={`rounded px-1 font-mono text-[9.5px] font-bold cursor-pointer ${
                  trackState.a1Muted ? "bg-[#c91522] text-white" : "text-[#7d8696] hover:text-white"
                }`}
              >
                M
              </button>
            </div>

            {/* A2 Music / Voiceover Header */}
            <div className="flex h-[32px] items-center justify-between border-b border-[#222731] px-2 text-[10px]">
              <div className="flex items-center gap-1.5">
                <span className="font-mono font-semibold text-[#34d399]">A2</span>
                <span className="text-[#838c9c]">VO / Music</span>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={onOpenVoiceoverModal}
                  title="Record Live Voiceover onto A2"
                  className="text-[#838c9c] hover:text-[#ed1c2b] cursor-pointer"
                >
                  <Mic className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  onClick={() => onToggleTrackState("a2Muted")}
                  title="Mute A2"
                  className={`rounded px-1 font-mono text-[9.5px] font-bold cursor-pointer ${
                    trackState.a2Muted ? "bg-[#c91522] text-white" : "text-[#7d8696] hover:text-white"
                  }`}
                >
                  M
                </button>
              </div>
            </div>

            {/* A3 SFX Header */}
            <div className="flex h-[32px] items-center justify-between border-b border-[#222731] px-2 text-[10px]">
              <div className="flex items-center gap-1.5">
                <span className="font-mono font-semibold text-[#34d399]">A3</span>
                <span className="text-[#838c9c]">SFX / Bed</span>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={onOpenAudioGenModal}
                  title="Generate Studio Audio Bed / SFX"
                  className="text-[#838c9c] hover:text-[#34d399] cursor-pointer"
                >
                  <AudioWaveform className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  onClick={() => onToggleTrackState("a3Muted")}
                  title="Mute A3"
                  className={`rounded px-1 font-mono text-[9.5px] font-bold cursor-pointer ${
                    trackState.a3Muted ? "bg-[#c91522] text-white" : "text-[#7d8696] hover:text-white"
                  }`}
                >
                  M
                </button>
              </div>
            </div>
          </div>

          {/* Right Scrollable Multi-Track Lanes */}
          <div
            ref={lanesContainerRef}
            className="relative flex-1 bg-[#11141a]"
            style={{ minWidth: `${Math.max(100, Math.round(timelineZoom * 100))}%` }}
          >
            {/* Full-Height Broadcast Crimson Playhead Needle */}
            <div
              className="pointer-events-none absolute top-0 bottom-0 z-40 w-[1.5px] bg-[#ed1c2b] shadow-[0_0_8px_rgba(237,28,43,0.75)]"
              style={{ left: `${playheadPercent}%` }}
            >
              <div
                className="absolute -left-[5px] top-0 h-3 w-[11px] bg-[#ed1c2b]"
                style={{ clipPath: "polygon(0 0, 100% 0, 100% 58%, 50% 100%, 0 58%)" }}
              />
            </div>

            {/* Live Magnetic Snap Guide Line */}
            {snapGuideSec !== null && (
              <div
                className="pointer-events-none absolute top-0 bottom-0 z-45 w-[1px] border-l border-dashed border-[#facc15]"
                style={{ left: `${(snapGuideSec / displaySpan) * 100}%` }}
              >
                <span className="absolute left-1 top-1 rounded bg-[#facc15] px-1 font-mono text-[8.5px] font-bold text-[#111]">
                  {formatTimecode(snapGuideSec, fps)}
                </span>
              </div>
            )}

            {/* Timecode Ruler + Clickable / Right-Clickable Markers */}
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
                if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                  e.currentTarget.releasePointerCapture(e.pointerId);
                }
              }}
              onPointerCancel={e => {
                scrubbingRulerRef.current = false;
                if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                  e.currentTarget.releasePointerCapture(e.pointerId);
                }
              }}
              className="nle-ruler-ticks relative flex h-9 touch-none cursor-ew-resize items-center justify-between border-b border-[#252a35] bg-[#181c24] px-2 pb-1.5 font-mono text-[9.5px] text-[#7f8896] select-none"
            >
              {Array.from({ length: 9 }, (_, i) => (
                <span key={i}>{formatTimecode((displaySpan / 8) * i, fps)}</span>
              ))}
              {clips.length > 0 && (
                <div
                  className="pointer-events-none absolute bottom-0 left-0 h-[2px] bg-[#22c55e]/75"
                  style={{ width: `${Math.min(100, (sequenceDuration / displaySpan) * 100)}%` }}
                />
              )}
              {markers.map(m => (
                <button
                  key={m.id}
                  type="button"
                  onClick={e => {
                    e.stopPropagation();
                    onSeek(m.time);
                  }}
                  onContextMenu={e => openContextMenu(e, { kind: "marker", markerId: m.id, x: e.clientX, y: e.clientY })}
                  title={`${m.label} (${formatDuration(m.time)}) — Right-click to delete`}
                  className="absolute bottom-1 z-35 -translate-x-1/2 text-[#22c55e] hover:scale-125 cursor-pointer"
                  style={{ left: `${(m.time / displaySpan) * 100}%` }}
                >
                  <Flag className="h-3 w-3 fill-current" />
                </button>
              ))}
            </div>

            {/* C1 Captions Track (Draggable + Edge Trimmable + 1-Click Delete) */}
            <div
              style={{ opacity: trackState.ccVisible ? 1 : 0.35 }}
              onContextMenu={e => {
                const rect = lanesContainerRef.current?.getBoundingClientRect();
                const t = rect ? Math.max(0, ((e.clientX - rect.left) / Math.max(1, rect.width)) * displaySpan) : sequenceTime;
                openContextMenu(e, { kind: "empty", timeSec: Number(t.toFixed(2)), x: e.clientX, y: e.clientY });
              }}
              className="relative flex h-[28px] items-center border-b border-[#222731] bg-[#12151b]"
            >
              {captions.length > 0 ? (
                captions.map(cue => {
                  const leftPct = (cue.start / displaySpan) * 100;
                  const widthPct = Math.max(3, ((cue.end - cue.start) / displaySpan) * 100);
                  const isSel = cue.id === selectedCaptionId;
                  return (
                    <div
                      key={cue.id}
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
                      style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                      className={`group absolute flex h-[21px] cursor-grab items-center justify-between gap-1 overflow-hidden rounded-[3px] border px-1.5 text-[10px] font-semibold select-none active:cursor-grabbing ${
                        isSel
                          ? "border-white bg-[#f59e0b] text-[#111]"
                          : "border-[#f59e0b]/80 bg-[#d99726] text-[#141414] hover:bg-[#e8a835]"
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
                        className="flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-[2px] text-[#141414] opacity-0 hover:bg-[#c91522] hover:text-white group-hover:opacity-100 cursor-pointer"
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
                <span className="px-2.5 text-[9.5px] text-[#4b5363]">C1 Captions · Press T or right-click to add</span>
              )}
            </div>

            {/* V3 / V2 / V1 Video Tracks */}
            {renderVideoTrack("V3")}
            {renderVideoTrack("V2")}
            {renderVideoTrack("V1")}

            {/* A1 Clip Audio Waveforms */}
            <div className="relative h-[42px] border-b border-[#222731] bg-[#111618]">
              {clips.length > 0 ? (
                clips.map(clip => {
                  const len = getClipSequenceLength(clip);
                  const leftPct = (clip.startTime / displaySpan) * 100;
                  const widthPct = Math.max(2.4, (len / displaySpan) * 100);
                  const peaks = waveformCache[clip.assetId];
                  const ptsTop =
                    peaks?.map((v, i) => `${(i / Math.max(1, peaks.length - 1)) * 100},${50 - Math.min(47, v * 0.48)}`).join(" ") ?? "";
                  const ptsBot = peaks
                    ? [...peaks]
                        .reverse()
                        .map((v, i) => `${((peaks.length - 1 - i) / Math.max(1, peaks.length - 1)) * 100},${50 + Math.min(47, v * 0.48)}`)
                        .join(" ")
                    : "";
                  const isMuted = clip.audio.muted || trackState.a1Muted;
                  return (
                    <div
                      key={`a1-${clip.id}`}
                      style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                      onClick={() => {
                        onSelectClip(clip.id);
                        onFocusInspectorTab("audio");
                      }}
                      onContextMenu={e => {
                        onSelectClip(clip.id);
                        openContextMenu(e, { kind: "video", clipId: clip.id, x: e.clientX, y: e.clientY });
                      }}
                      className={`absolute top-[3px] flex h-[36px] cursor-pointer flex-col overflow-hidden rounded-[4px] border ${
                        clip.id === selectedId
                          ? "border-[#34d399] bg-[#104732]"
                          : "border-[#1f7553] bg-[#0e3b2a]"
                      }`}
                    >
                      <div className="pointer-events-none absolute inset-x-0 top-1/2 h-px bg-[#47f0a8]/30" />
                      {peaks ? (
                        <svg
                          viewBox="0 0 100 100"
                          preserveAspectRatio="none"
                          className="h-full w-full"
                          aria-label={`Audio waveform for ${clip.name}`}
                        >
                          <polygon
                            points={`${ptsTop} ${ptsBot}`}
                            fill={isMuted ? "rgba(140,150,165,0.28)" : "#2ee09a"}
                          />
                        </svg>
                      ) : (
                        <div className="flex h-full items-center px-2 font-mono text-[9px] text-[#6ce8b8]">
                          {clip.matteColor ? "Silent Matte" : "Analyzing audio…"}
                        </div>
                      )}
                    </div>
                  );
                })
              ) : (
                <span className="px-2.5 text-[9.5px] leading-[42px] text-[#454f5e]">A1 Embedded Clip Audio Waveform</span>
              )}
            </div>

            {/* A2 & A3 Draggable / Trimmable Audio Lanes */}
            {renderAudioLane("A2")}
            {renderAudioLane("A3")}
          </div>
        </div>
      </div>

      {/* Right Docked Calibrated Stereo Master Meter */}
      <div
        aria-label="Master stereo audio meter"
        className="hidden w-12 shrink-0 flex-col rounded-[4px] border border-[#282d38] bg-[#161920] px-1.5 py-1.5 sm:flex"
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
                playing && !masterMuted && !trackState.a1Muted && !selected?.audio.muted
                  ? Math.min(100, (peaks?.[idx] ?? 26) * (selected?.audio.volume ?? 1) * (ch === 0 ? 1 : 0.94))
                  : 0;
              return (
                <div key={ch} className="relative h-full flex-1 overflow-hidden border border-[#252a35] bg-[#0c0e13]">
                  <div
                    className="absolute inset-x-0 bottom-0 transition-all duration-75"
                    style={{
                      height: `${rawLvl}%`,
                      background: "linear-gradient(180deg, #ed1c2b 0%, #eab308 18%, #22c55e 42%, #16a34a 100%)"
                    }}
                  />
                </div>
              );
            })}
          </div>
          <div className="flex flex-col justify-between py-0.5 text-right font-mono text-[7.5px] leading-none text-[#788294]">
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
        <div className="mt-1 flex items-center justify-around border-t border-[#252a35] pt-1 font-mono text-[8px] text-[#7a8394]">
          <span>L</span>
          <span>R</span>
        </div>
      </div>

      {/* Floating Direct On-Timeline Transition Picker Popover */}
      {transitionPopover && transitionTargetClip && (
        <div
          onPointerDown={e => e.stopPropagation()}
          className="fixed bottom-[210px] left-1/2 z-50 w-[460px] max-w-[94vw] -translate-x-1/2 rounded-[6px] border border-[#343b4a] bg-[#14171f] p-3 shadow-2xl"
        >
          <div className="mb-2 flex items-center justify-between border-b border-[#252a35] pb-2">
            <div>
              <div className="text-[12px] font-semibold text-white">
                DRIX Transitions — <span className="text-[#ed1c2b]">{transitionTargetClip.name}</span>
              </div>
              <div className="text-[10px] text-[#8a92a1]">
                Click any transition to apply live on this cut ({DRIX_TRANSITIONS.length} transitions)
              </div>
            </div>
            <button
              type="button"
              onClick={() => setTransitionPopover(null)}
              className="rounded p-1 text-[#8a92a1] hover:bg-[#232833] hover:text-white cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="mb-2 flex flex-wrap gap-1">
            {(["All", "Basic", "Camera", "Slide & Wipe", "Glitch & Blur", "Mask & Shape"] as const).map(cat => (
              <button
                key={cat}
                type="button"
                onClick={() => setTransitionPopover({ ...transitionPopover, category: cat })}
                className={`rounded-[3px] px-2 py-0.5 text-[10px] font-medium cursor-pointer ${
                  transitionPopover.category === cat
                    ? "bg-[#c91522] text-white"
                    : "bg-[#1d222c] text-[#9ca5b4] hover:text-white"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="grid max-h-[190px] grid-cols-3 gap-1 overflow-y-auto pr-0.5">
            {DRIX_TRANSITIONS.filter(
              t => transitionPopover.category === "All" || t.category === transitionPopover.category
            ).map(tr => {
              const active = transitionTargetClip.transitionIn === tr.id;
              return (
                <button
                  key={tr.id}
                  type="button"
                  onClick={() =>
                    onSetClipTransition(transitionTargetClip.id, tr.id, transitionTargetClip.transitionDuration || 0.6)
                  }
                  className={`flex items-center justify-between rounded-[3px] border px-2 py-1.5 text-left text-[10px] font-medium cursor-pointer ${
                    active
                      ? "border-[#ed1c2b] bg-[#2a171b] text-white"
                      : "border-[#2a303d] bg-[#1a1e27] text-[#cfd6e3] hover:border-[#4b5568] hover:text-white"
                  }`}
                >
                  <span className="truncate">{tr.label}</span>
                  <span className="ml-1 shrink-0 font-mono text-[8.5px] text-[#8d96a6]">{tr.short}</span>
                </button>
              );
            })}
          </div>

          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-[#252a35] pt-2">
            <label className="flex items-center gap-2 text-[10.5px] text-[#aeb6c4]">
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
                className="w-24 accent-[#ed1c2b]"
              />
              <span className="w-7 font-mono text-white">{(transitionTargetClip.transitionDuration || 0.6).toFixed(1)}s</span>
            </label>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  onSetClipTransition(transitionTargetClip.id, "none", 0.6);
                }}
                className="h-7 rounded-[3px] border border-[#343b48] bg-[#1c2028] px-2.5 text-[10px] font-medium text-[#cfd6e3] hover:text-white cursor-pointer"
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
                className="h-7 rounded-[3px] bg-[#c91522] px-2.5 text-[10px] font-semibold text-white hover:bg-[#ed1c2b] cursor-pointer"
              >
                Apply to All Cuts
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Rich Right-Click Context Menu for Every Timeline Item */}
      {contextMenu && (
        <div
          onPointerDown={e => e.stopPropagation()}
          style={{ left: `${contextMenu.x}px`, top: `${contextMenu.y}px` }}
          className="fixed z-50 w-[228px] overflow-hidden rounded-[6px] border border-[#353d4d] bg-[#151820] py-1 text-[11px] text-[#dce2ec] shadow-2xl"
        >
          {contextMenu.kind === "video" && (() => {
            const clip = clips.find(c => c.id === contextMenu.clipId);
            if (!clip) return null;
            return (
              <>
                <div className="truncate border-b border-[#252a35] px-3 py-1.5 font-mono text-[9.5px] text-[#8a92a1]">
                  {clip.name} · {clip.trackId}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onDeleteClip(clip.id);
                    setContextMenu(null);
                  }}
                  className="flex w-full items-center gap-2 px-3 py-1.5 text-left font-semibold text-[#ff6b74] hover:bg-[#c91522] hover:text-white cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Delete Clip
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onRippleDeleteClip(clip.id);
                    setContextMenu(null);
                  }}
                  className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-[#f5b4ba] hover:bg-[#2a171b] hover:text-white cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Ripple Delete &amp; Close Gap
                </button>
                <div className="my-1 h-px bg-[#252a35]" />
                <button
                  type="button"
                  onClick={() => {
                    onSplitAtPlayhead();
                    setContextMenu(null);
                  }}
                  className="flex w-full items-center gap-2 px-3 py-1.5 text-left hover:bg-[#222733] cursor-pointer"
                >
                  <Scissors className="h-3.5 w-3.5 text-[#9ca5b4]" /> Split at Playhead (C)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onDuplicateClip(clip.id);
                    setContextMenu(null);
                  }}
                  className="flex w-full items-center gap-2 px-3 py-1.5 text-left hover:bg-[#222733] cursor-pointer"
                >
                  <CopyPlus className="h-3.5 w-3.5 text-[#9ca5b4]" /> Duplicate Clip
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTransitionPopover({ clipId: clip.id, category: "All" });
                    setContextMenu(null);
                  }}
                  className="flex w-full items-center gap-2 px-3 py-1.5 text-left hover:bg-[#222733] cursor-pointer"
                >
                  <Layers className="h-3.5 w-3.5 text-[#f59e0b]" /> Add / Change Transition…
                </button>
                <div className="my-1 h-px bg-[#252a35]" />
                <button
                  type="button"
                  onClick={() => {
                    onReorderClipDirection(clip.id, -1);
                    setContextMenu(null);
                  }}
                  className="flex w-full items-center gap-2 px-3 py-1.5 text-left hover:bg-[#222733] cursor-pointer"
                >
                  <ArrowLeftRight className="h-3.5 w-3.5 text-[#9ca5b4]" /> Swap with Previous Clip
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onReorderClipDirection(clip.id, 1);
                    setContextMenu(null);
                  }}
                  className="flex w-full items-center gap-2 px-3 py-1.5 text-left hover:bg-[#222733] cursor-pointer"
                >
                  <ArrowLeftRight className="h-3.5 w-3.5 text-[#9ca5b4]" /> Swap with Next Clip
                </button>
                <button
                  type="button"
                  onClick={() => setSwapMediaSubmenuOpen(v => !v)}
                  className="flex w-full items-center justify-between px-3 py-1.5 text-left hover:bg-[#222733] cursor-pointer"
                >
                  <span className="flex items-center gap-2">
                    <RefreshCw className="h-3.5 w-3.5 text-[#ed1c2b]" /> Swap Media Source…
                  </span>
                  <ChevronRight className="h-3 w-3 text-[#7f8896]" />
                </button>
                {swapMediaSubmenuOpen && (
                  <div className="max-h-36 overflow-y-auto border-y border-[#252a35] bg-[#10131a] py-1">
                    {videoAssets.length > 0 ? (
                      videoAssets.map(a => (
                        <button
                          key={a.id}
                          type="button"
                          onClick={() => {
                            onReplaceClipMedia(clip.id, a);
                            setContextMenu(null);
                          }}
                          className="flex w-full items-center gap-2 truncate px-4 py-1 text-left text-[10.5px] text-[#cfd6e3] hover:bg-[#c91522] hover:text-white cursor-pointer"
                        >
                          <Film className="h-3 w-3 shrink-0" />
                          <span className="truncate">{a.name}</span>
                        </button>
                      ))
                    ) : (
                      <div className="px-4 py-1 text-[10px] text-[#788294]">Upload more videos to swap</div>
                    )}
                  </div>
                )}
                <div className="my-1 h-px bg-[#252a35]" />
                <div className="flex items-center justify-between px-3 py-1 text-[10px] text-[#8a92a1]">
                  <span>Move Track</span>
                  <div className="flex gap-1">
                    {(["V1", "V2", "V3"] as const).map(t => (
                      <button
                        key={t}
                        type="button"
                        disabled={isVideoTrackLocked(t)}
                        onClick={() => {
                          onMoveClip(clip.id, clip.startTime, t, true);
                          setContextMenu(null);
                        }}
                        className={`rounded px-1.5 py-0.5 font-mono text-[9.5px] cursor-pointer ${
                          clip.trackId === t ? "bg-[#c91522] text-white" : "bg-[#222733] text-[#c5cdd9] hover:text-white"
                        }`}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onToggleClipMute(clip.id);
                    setContextMenu(null);
                  }}
                  className="flex w-full items-center gap-2 px-3 py-1.5 text-left hover:bg-[#222733] cursor-pointer"
                >
                  {clip.audio.muted ? <Volume2 className="h-3.5 w-3.5 text-[#34d399]" /> : <VolumeX className="h-3.5 w-3.5 text-[#9ca5b4]" />}
                  {clip.audio.muted ? "Unmute Clip Audio" : "Mute Clip Audio"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onExtractAudioToA2(clip.id);
                    setContextMenu(null);
                  }}
                  className="flex w-full items-center gap-2 px-3 py-1.5 text-left hover:bg-[#222733] cursor-pointer"
                >
                  <AudioWaveform className="h-3.5 w-3.5 text-[#34d399]" /> Detach Audio → A2
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onToggleClipReverse(clip.id);
                    setContextMenu(null);
                  }}
                  className="flex w-full items-center gap-2 px-3 py-1.5 text-left hover:bg-[#222733] cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5 text-[#9ca5b4]" /> {clip.reversed ? "Normal Forward Playback" : "Reverse Clip"}
                </button>
                <div className="my-1 h-px bg-[#252a35]" />
                <button
                  type="button"
                  onClick={() => {
                    onCopyClipAttributes(clip.id);
                    setContextMenu(null);
                  }}
                  className="flex w-full items-center gap-2 px-3 py-1.5 text-left hover:bg-[#222733] cursor-pointer"
                >
                  <ClipboardCopy className="h-3.5 w-3.5 text-[#9ca5b4]" /> Copy Clip FX &amp; Grade
                </button>
                <button
                  type="button"
                  disabled={!hasCopiedClip}
                  onClick={() => {
                    onOpenCopyPasteModal();
                    setContextMenu(null);
                  }}
                  className="flex w-full items-center gap-2 px-3 py-1.5 text-left hover:bg-[#222733] disabled:opacity-35 cursor-pointer"
                >
                  <ClipboardPaste className="h-3.5 w-3.5 text-[#9ca5b4]" /> Paste FX Attributes…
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
                <div className="truncate border-b border-[#252a35] px-3 py-1.5 font-mono text-[9.5px] text-[#8a92a1]">
                  {tr.name} · {currentLane}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onDeleteAudioTrack(tr.id);
                    setContextMenu(null);
                  }}
                  className="flex w-full items-center gap-2 px-3 py-1.5 text-left font-semibold text-[#ff6b74] hover:bg-[#c91522] hover:text-white cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Delete Audio Clip
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onDuplicateAudioTrack(tr.id);
                    setContextMenu(null);
                  }}
                  className="flex w-full items-center gap-2 px-3 py-1.5 text-left hover:bg-[#222733] cursor-pointer"
                >
                  <CopyPlus className="h-3.5 w-3.5 text-[#9ca5b4]" /> Duplicate Audio
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onUpdateAudioTrack(tr.id, { muted: !tr.muted });
                    setContextMenu(null);
                  }}
                  className="flex w-full items-center gap-2 px-3 py-1.5 text-left hover:bg-[#222733] cursor-pointer"
                >
                  {tr.muted ? <Volume2 className="h-3.5 w-3.5 text-[#34d399]" /> : <VolumeX className="h-3.5 w-3.5 text-[#9ca5b4]" />}
                  {tr.muted ? "Unmute Audio" : "Mute Audio"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onUpdateAudioTrack(tr.id, { duckOnSpeech: !tr.duckOnSpeech });
                    setContextMenu(null);
                  }}
                  className="flex w-full items-center gap-2 px-3 py-1.5 text-left hover:bg-[#222733] cursor-pointer"
                >
                  <SlidersHorizontal className="h-3.5 w-3.5 text-[#9ca5b4]" />
                  {tr.duckOnSpeech ? "Disable Auto-Duck" : "Enable Auto-Duck under Speech"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onUpdateAudioTrack(tr.id, { trackId: currentLane === "A2" ? "A3" : "A2" });
                    setContextMenu(null);
                  }}
                  className="flex w-full items-center gap-2 px-3 py-1.5 text-left hover:bg-[#222733] cursor-pointer"
                >
                  <ArrowLeftRight className="h-3.5 w-3.5 text-[#9ca5b4]" /> Move to {currentLane === "A2" ? "A3" : "A2"}
                </button>
                {audioAssets.length > 0 && (
                  <>
                    <button
                      type="button"
                      onClick={() => setSwapMediaSubmenuOpen(v => !v)}
                      className="flex w-full items-center justify-between px-3 py-1.5 text-left hover:bg-[#222733] cursor-pointer"
                    >
                      <span className="flex items-center gap-2">
                        <RefreshCw className="h-3.5 w-3.5 text-[#34d399]" /> Swap Audio Source…
                      </span>
                      <ChevronRight className="h-3 w-3 text-[#7f8896]" />
                    </button>
                    {swapMediaSubmenuOpen && (
                      <div className="max-h-32 overflow-y-auto border-t border-[#252a35] bg-[#10131a] py-1">
                        {audioAssets.map(a => (
                          <button
                            key={a.id}
                            type="button"
                            onClick={() => {
                              onReplaceAudioMedia(tr.id, a);
                              setContextMenu(null);
                            }}
                            className="flex w-full items-center gap-2 truncate px-4 py-1 text-left text-[10.5px] hover:bg-[#156544] hover:text-white cursor-pointer"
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

          {contextMenu.kind === "caption" && (() => {
            const cue = captions.find(c => c.id === contextMenu.cueId);
            if (!cue) return null;
            return (
              <>
                <div className="truncate border-b border-[#252a35] px-3 py-1.5 font-mono text-[9.5px] text-[#fbbf24]">
                  Caption · {cue.start.toFixed(1)}s–{cue.end.toFixed(1)}s
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onDeleteCaption(cue.id);
                    setContextMenu(null);
                  }}
                  className="flex w-full items-center gap-2 px-3 py-1.5 text-left font-semibold text-[#ff6b74] hover:bg-[#c91522] hover:text-white cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Delete Caption
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onDuplicateCaption(cue.id);
                    setContextMenu(null);
                  }}
                  className="flex w-full items-center gap-2 px-3 py-1.5 text-left hover:bg-[#222733] cursor-pointer"
                >
                  <CopyPlus className="h-3.5 w-3.5 text-[#9ca5b4]" /> Duplicate Caption
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onSeek(cue.start);
                    onFocusInspectorTab("captions");
                    setContextMenu(null);
                  }}
                  className="flex w-full items-center gap-2 px-3 py-1.5 text-left hover:bg-[#222733] cursor-pointer"
                >
                  <Type className="h-3.5 w-3.5 text-[#fbbf24]" /> Jump &amp; Edit Text
                </button>
              </>
            );
          })()}

          {contextMenu.kind === "marker" && (
            <>
              <button
                type="button"
                onClick={() => {
                  onDeleteMarker(contextMenu.markerId);
                  setContextMenu(null);
                }}
                className="flex w-full items-center gap-2 px-3 py-1.5 text-left font-semibold text-[#ff6b74] hover:bg-[#c91522] hover:text-white cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" /> Delete Marker
              </button>
            </>
          )}

          {contextMenu.kind === "overlay" && (
            <>
              <button
                type="button"
                onClick={() => {
                  onDeleteOverlay();
                  setContextMenu(null);
                }}
                className="flex w-full items-center gap-2 px-3 py-1.5 text-left font-semibold text-[#ff6b74] hover:bg-[#c91522] hover:text-white cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" /> Delete Logo Overlay
              </button>
              <button
                type="button"
                onClick={() => {
                  onFocusInspectorTab("overlay");
                  setContextMenu(null);
                }}
                className="flex w-full items-center gap-2 px-3 py-1.5 text-left hover:bg-[#222733] cursor-pointer"
              >
                <ImageIcon className="h-3.5 w-3.5 text-[#9ca5b4]" /> Edit in Graphics Panel
              </button>
            </>
          )}

          {contextMenu.kind === "empty" && (
            <>
              <div className="border-b border-[#252a35] px-3 py-1.5 font-mono text-[9.5px] text-[#8a92a1]">
                Timeline @ {formatTimecode(contextMenu.timeSec, fps)}
              </div>
              <button
                type="button"
                onClick={() => {
                  onAddCaptionAt(contextMenu.timeSec);
                  setContextMenu(null);
                }}
                className="flex w-full items-center gap-2 px-3 py-1.5 text-left hover:bg-[#222733] cursor-pointer"
              >
                <Type className="h-3.5 w-3.5 text-[#fbbf24]" /> Add Caption Here
              </button>
              <button
                type="button"
                onClick={() => {
                  onAddMarkerAt(contextMenu.timeSec);
                  setContextMenu(null);
                }}
                className="flex w-full items-center gap-2 px-3 py-1.5 text-left hover:bg-[#222733] cursor-pointer"
              >
                <Flag className="h-3.5 w-3.5 text-[#22c55e]" /> Add Marker Here
              </button>
              <button
                type="button"
                onClick={() => {
                  onOpenVoiceoverModal();
                  setContextMenu(null);
                }}
                className="flex w-full items-center gap-2 px-3 py-1.5 text-left hover:bg-[#222733] cursor-pointer"
              >
                <Mic className="h-3.5 w-3.5 text-[#ed1c2b]" /> Record Voiceover (A2)
              </button>
              <button
                type="button"
                onClick={() => {
                  onInsertMatteAt();
                  setContextMenu(null);
                }}
                className="flex w-full items-center gap-2 px-3 py-1.5 text-left hover:bg-[#222733] cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5 text-[#9ca5b4]" /> Insert Black Title Slate
              </button>
              <button
                type="button"
                onClick={() => {
                  onSplitAllTracks();
                  setContextMenu(null);
                }}
                className="flex w-full items-center gap-2 px-3 py-1.5 text-left hover:bg-[#222733] cursor-pointer"
              >
                <Scissors className="h-3.5 w-3.5 text-[#9ca5b4]" /> Split All Tracks at Playhead
              </button>
              <button
                type="button"
                onClick={() => {
                  onCloseAllGaps();
                  setContextMenu(null);
                }}
                className="flex w-full items-center gap-2 px-3 py-1.5 text-left hover:bg-[#222733] cursor-pointer"
              >
                <Layers className="h-3.5 w-3.5 text-[#9ca5b4]" /> Close All Gaps on V1
              </button>
            </>
          )}
        </div>
      )}
    </section>
  );
}
