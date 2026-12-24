"use client";

import { useEffect, useRef } from "react";
import { Redo2, Scissors, Undo2 } from "lucide-react";
import { formatTimecode } from "@/lib/timecode";
import {
  computeSpeakerTalkTime,
  computeTimelineSegments,
  type PodcastCameraProfile,
  type PodcastCutItem,
  type PodcastSkipRange,
  type PodcastSlotNumber
} from "@/lib/podcast-engine";

export type PodcastTimelineProps = {
  cameras: PodcastCameraProfile[];
  cuts: PodcastCutItem[];
  skipRanges: PodcastSkipRange[];
  skipFillersEnabled: boolean;
  waveformPeaks: number[];
  loadingWaveform: boolean;
  playhead: number;
  totalDuration: number;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onSplitAtPlayhead: () => void;
  onSeek: (sec: number) => void;
  onSelectCut: (slot: PodcastSlotNumber, sec: number) => void;
};

export function PodcastTimeline({
  cameras,
  cuts,
  skipRanges,
  skipFillersEnabled,
  waveformPeaks,
  loadingWaveform,
  playhead,
  totalDuration,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onSplitAtPlayhead,
  onSeek,
  onSelectCut
}: PodcastTimelineProps) {
  const waveCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const safeTotal = Math.max(1, totalDuration);
  const segments = computeTimelineSegments(cuts, safeTotal);
  const talkTime = computeSpeakerTalkTime(cuts, cameras);
  const playheadPct = Math.min(100, Math.max(0, (playhead / safeTotal) * 100));

  useEffect(() => {
    const canvas = waveCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    if (waveformPeaks.length === 0) return;

    const barGap = 1.5;
    const barW = Math.max(1, (w - barGap * waveformPeaks.length) / waveformPeaks.length);
    const midY = h / 2;

    for (let i = 0; i < waveformPeaks.length; i++) {
      const peak = waveformPeaks[i];
      const barH = Math.max(2, peak * (h - 6));
      const x = i * (barW + barGap);
      const pct = (i / waveformPeaks.length) * 100;
      ctx.fillStyle = pct <= playheadPct ? "rgba(237, 28, 43, 0.72)" : "rgba(148, 163, 184, 0.36)";
      ctx.fillRect(x, midY - barH / 2, barW, barH);
    }
  }, [waveformPeaks, playheadPct]);

  function handleScrub(e: React.MouseEvent<HTMLDivElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0) return;
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    onSeek(ratio * safeTotal);
  }

  return (
    <div className="space-y-1.5">
      {/* Timeline Edit Controls + Talk-Time Balance */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-[10.5px]">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onSplitAtPlayhead}
            disabled={cuts.length === 0}
            title="Split cut at playhead (X)"
            className="inline-flex h-6 items-center gap-1 rounded border border-white/[0.11] bg-[rgba(18,18,24,0.58)] px-2 font-medium text-[#f5f5f7] hover:text-white disabled:opacity-35 cursor-pointer"
          >
            <Scissors className="h-3 w-3 text-[#ff453a]" /> Split (X)
          </button>
          <button
            type="button"
            onClick={onUndo}
            disabled={!canUndo}
            title="Undo (Ctrl+Z)"
            aria-label="Undo cut edit"
            className="inline-flex h-6 w-6 items-center justify-center rounded border border-white/[0.11] bg-[rgba(18,18,24,0.58)] text-[#f5f5f7] hover:text-white disabled:opacity-35 cursor-pointer"
          >
            <Undo2 className="h-3 w-3" />
          </button>
          <button
            type="button"
            onClick={onRedo}
            disabled={!canRedo}
            title="Redo (Ctrl+Shift+Z)"
            aria-label="Redo cut edit"
            className="inline-flex h-6 w-6 items-center justify-center rounded border border-white/[0.11] bg-[rgba(18,18,24,0.58)] text-[#f5f5f7] hover:text-white disabled:opacity-35 cursor-pointer"
          >
            <Redo2 className="h-3 w-3" />
          </button>
          {loadingWaveform && (
            <span className="ml-1 text-[#a1a1aa]">Drawing waveform…</span>
          )}
        </div>

        {/* Talk-Time Balance Meter */}
        {talkTime.length > 0 && (
          <div className="flex items-center gap-2 min-w-0">
            <div className="hidden sm:flex h-2 w-24 overflow-hidden rounded-full bg-[rgba(18,18,24,0.58)]">
              {talkTime.map(item => (
                <div
                  key={item.slot}
                  style={{ width: `${item.pct}%`, backgroundColor: item.color }}
                  title={`${item.name}: ${item.pct}% (${item.seconds}s)`}
                />
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-1.5 text-[10px] text-[#a1a1aa]">
              {talkTime.slice(0, 3).map(item => (
                <span key={item.slot} className="inline-flex items-center gap-1 tabular-nums">
                  <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: item.color }} />
                  {item.name} {item.pct}%
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Main Waveform + Speaker Cut Track */}
      <div
        onClick={handleScrub}
        title="Click anywhere to scrub playhead"
        className="relative h-12 w-full overflow-hidden rounded border border-white/[0.11] bg-[rgba(8,8,12,0.68)] cursor-pointer"
      >
        <canvas
          ref={waveCanvasRef}
          width={960}
          height={48}
          className="pointer-events-none absolute inset-0 h-full w-full"
        />

        {segments.map(seg => {
          const cam = cameras.find(c => c.slot === seg.slot);
          return (
            <div
              key={seg.id}
              onClick={e => {
                e.stopPropagation();
                onSelectCut(seg.slot, seg.start);
              }}
              style={{
                left: `${seg.leftPct}%`,
                width: `${seg.widthPct}%`,
                backgroundColor: `${cam?.color ?? "#475569"}28`,
                borderTopColor: cam?.color ?? "#64748b",
                borderLeftColor: cam?.color ?? "#64748b"
              }}
              title={`${cam?.label ?? seg.label} (${formatTimecode(seg.start, 30)} → ${formatTimecode(seg.end, 30)})`}
              className="absolute inset-x-0 top-0 bottom-0 border-l border-t-2 px-1 pt-0.5 flex items-start overflow-hidden hover:brightness-125"
            >
              <span className="truncate text-[9px] font-semibold text-white/90 drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]">
                {cam?.speakerName || seg.label}
              </span>
            </div>
          );
        })}

        {skipFillersEnabled &&
          skipRanges.map(skip => {
            const leftPct = (skip.start / safeTotal) * 100;
            const widthPct = Math.max(0.4, ((skip.end - skip.start) / safeTotal) * 100);
            return (
              <div
                key={skip.id}
                style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                className="pointer-events-none absolute inset-y-0 bg-[#d11a2a]/45 border-x border-[#ff3746]/45"
                title={`Auto-skip: ${skip.text || skip.reason}`}
              />
            );
          })}

        <div
          className="pointer-events-none absolute inset-y-0 w-0.5 bg-white shadow-[0_0_8px_rgba(255,255,255,0.95)]"
          style={{ left: `${playheadPct}%` }}
        />
      </div>

      {/* Compact Speaker Lanes Overview (when cuts exist) */}
      {segments.length > 0 && (
        <div className="grid gap-0.5">
          {cameras
            .filter(cam => segments.some(s => s.slot === cam.slot))
            .map(cam => (
              <div
                key={cam.slot}
                className="relative h-2 w-full overflow-hidden rounded-sm bg-[rgba(18,18,24,0.58)]"
                title={`${cam.label} lane`}
              >
                {segments
                  .filter(s => s.slot === cam.slot)
                  .map(s => (
                    <div
                      key={s.id}
                      style={{
                        left: `${s.leftPct}%`,
                        width: `${s.widthPct}%`,
                        backgroundColor: cam.color
                      }}
                      className="absolute inset-y-0 opacity-75"
                    />
                  ))}
              </div>
            ))}
        </div>
      )}
    </div>
  );
}
