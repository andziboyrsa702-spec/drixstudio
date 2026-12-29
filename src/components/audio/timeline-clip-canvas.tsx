"use client";

import { memo, useEffect, useRef } from "react";
import { drawOverviewWaveform, drawTimelineClipWaveform } from "@/lib/audio-waveform-cache";

export const TimelineClipCanvas = memo(function TimelineClipCanvas({
  buffer,
  waveColor,
  trimStart,
  trimEnd,
  fadeInSec,
  fadeOutSec,
  clipGainDb,
  muted
}: {
  buffer: AudioBuffer;
  waveColor: string;
  trimStart: number;
  trimEnd: number;
  fadeInSec: number;
  fadeOutSec: number;
  clipGainDb: number;
  muted: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const c = canvasRef.current;
    if (!c) return;
    let rafId = 0;

    const paint = () => {
      rafId = 0;
      const w = c.clientWidth;
      const h = c.clientHeight;
      if (w <= 0 || h <= 0) return;
      const dpr = Math.min(1.5, window.devicePixelRatio || 1);
      const pw = Math.max(1, Math.round(w * dpr));
      const ph = Math.max(1, Math.round(h * dpr));
      if (c.width !== pw || c.height !== ph) {
        c.width = pw;
        c.height = ph;
      }
      const ctx = c.getContext("2d");
      if (!ctx) return;
      drawTimelineClipWaveform(ctx, {
        buffer,
        width: w,
        height: h,
        dpr,
        waveColor,
        trimStart,
        trimEnd,
        fadeInSec,
        fadeOutSec,
        clipGainDb,
        muted
      });
    };

    const schedulePaint = () => {
      if (rafId) return;
      rafId = requestAnimationFrame(paint);
    };

    paint();
    const ro = new ResizeObserver(schedulePaint);
    ro.observe(c);
    return () => {
      ro.disconnect();
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [buffer, waveColor, trimStart, trimEnd, fadeInSec, fadeOutSec, clipGainDb, muted]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none block h-[calc(100%-15px)] w-full will-change-transform"
    />
  );
});

export const OverviewWaveformCanvas = memo(function OverviewWaveformCanvas({
  tracks,
  duration
}: {
  tracks: Array<{
    buffer: AudioBuffer;
    offset: number;
    trimStart: number;
    trimEnd: number;
    muted: boolean;
    color: string;
    clipGainDb: number;
  }>;
  duration: number;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const c = canvasRef.current;
    if (!c) return;
    let rafId = 0;

    const paint = () => {
      rafId = 0;
      const w = c.clientWidth;
      const h = c.clientHeight;
      if (w <= 0 || h <= 0) return;
      const dpr = Math.min(1.5, window.devicePixelRatio || 1);
      const pw = Math.max(1, Math.round(w * dpr));
      const ph = Math.max(1, Math.round(h * dpr));
      if (c.width !== pw || c.height !== ph) {
        c.width = pw;
        c.height = ph;
      }
      const ctx = c.getContext("2d");
      if (!ctx) return;
      drawOverviewWaveform(ctx, { tracks, duration, width: w, height: h, dpr });
    };

    const schedulePaint = () => {
      if (rafId) return;
      rafId = requestAnimationFrame(paint);
    };

    paint();
    const ro = new ResizeObserver(schedulePaint);
    ro.observe(c);
    return () => {
      ro.disconnect();
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [tracks, duration]);

  return <canvas ref={canvasRef} aria-hidden="true" className="block h-full w-full" />;
});
