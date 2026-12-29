"use client";

import { useEffect, useRef } from "react";
import { getBufferPeakCaches, sampleChannelPeak } from "@/lib/audio-waveform-cache";

function fmtTime(sec: number): string {
  const safe = Math.max(0, Number.isFinite(sec) ? sec : 0);
  const mins = Math.floor(safe / 60);
  const rem = (safe % 60).toFixed(3).padStart(6, "0");
  return `${mins}:${rem}`;
}

export function ClipWaveformEditor({
  name,
  buffer,
  color,
  trimStart,
  trimEnd,
  offset,
  clipGainDb = 0,
  fadeInSec = 0,
  fadeOutSec = 0,
  playhead,
  onSeek
}: {
  name: string;
  buffer: AudioBuffer;
  color: string;
  trimStart: number;
  trimEnd: number;
  offset: number;
  clipGainDb?: number;
  fadeInSec?: number;
  fadeOutSec?: number;
  playhead: number;
  onSeek: (timeSec: number) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const draggingRef = useRef(false);
  const len = Math.max(0.05, trimEnd - trimStart);
  const leftPad = 36;

  useEffect(() => {
    const c = canvasRef.current;
    if (!c) return;

    const paint = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const W = c.clientWidth || 720;
      const H = c.clientHeight || 168;
      const pw = Math.max(1, Math.round(W * dpr));
      const ph = Math.max(1, Math.round(H * dpr));
      if (c.width !== pw || c.height !== ph) {
        c.width = pw;
        c.height = ph;
      }
      const g = c.getContext("2d");
      if (!g) return;

      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, W, H);

      const topPad = 24;
      const drawW = Math.max(10, W - leftPad - 8);
      const caches = getBufferPeakCaches(buffer);
      const numCh = caches.length > 1 && H >= 110 ? 2 : 1;
      const chH = (H - topPad - 8) / numCh;
      const sr = buffer.sampleRate;
      const gainLin = Math.pow(10, clipGainDb / 20);
      const step = 1 / dpr;

      // Top metadata row (matches prototype screenshot)
      g.fillStyle = "#f5f5f7";
      g.font = "600 11.5px Inter, system-ui, sans-serif";
      g.textAlign = "left";
      g.fillText(name, leftPad, 15);
      g.fillStyle = "rgba(255,255,255,0.45)";
      g.font = "10.5px ui-monospace, monospace";
      g.textAlign = "right";
      g.fillText(
        `${buffer.numberOfChannels > 1 ? "Stereo" : "Mono"} · ${(sr / 1000).toFixed(sr % 1000 === 0 ? 0 : 1)} kHz · ${fmtTime(len)}`,
        W - 12,
        15
      );
      g.textAlign = "left";

      // Draw each channel row with dB guide hairlines, outer peak bar, and bright white RMS core
      for (let ch = 0; ch < numCh; ch++) {
        const mid = topPad + chH * ch + chH / 2;
        const amp = Math.max(8, chH / 2 - 5);

        // Subtle horizontal dB scale guides
        for (const [v, lbl] of [
          [1, "0"],
          [0.5, "−6"],
          [0.25, "−12"]
        ] as const) {
          for (const s of [1, -1]) {
            g.fillStyle = "rgba(255,255,255,0.045)";
            g.fillRect(leftPad, mid - s * v * amp, drawW, 1);
            if (chH > 54) {
              g.fillStyle = "rgba(255,255,255,0.32)";
              g.font = "9px ui-monospace, monospace";
              g.fillText(lbl, 7, mid - s * v * amp + 3);
            }
          }
        }

        // Center zero-crossing hairline
        g.fillStyle = "rgba(255,255,255,0.20)";
        g.fillRect(leftPad, mid, drawW, 1);

        // Subtle divider between stereo channels
        if (numCh === 2 && ch === 0) {
          g.fillStyle = "rgba(255,255,255,0.07)";
          g.fillRect(leftPad, topPad + chH, drawW, 1);
        }

        const cache = caches[ch];

        // Layer 1: crisp device-pixel outer peak envelope in track wave color
        g.fillStyle = color;
        for (let x = 0; x < drawW; x += step) {
          const frac0 = x / drawW;
          const frac1 = (x + step) / drawW;
          const lt = frac0 * len;
          let env = gainLin;
          if (fadeInSec > 0 && lt < fadeInSec) env *= Math.max(0, lt / fadeInSec);
          if (fadeOutSec > 0 && lt > len - fadeOutSec) env *= Math.max(0, (len - lt) / fadeOutSec);

          const [lo, hi] = sampleChannelPeak(cache, (trimStart + frac0 * len) * sr, (trimStart + frac1 * len) * sr);
          const cLo = Math.max(-1, Math.min(1, lo * env));
          const cHi = Math.max(-1, Math.min(1, hi * env));
          const top = mid - cHi * amp;
          const barH = Math.max(0.8, (cHi - cLo) * amp);
          g.fillRect(leftPad + x, top, step + 0.05, barH);
        }

        // Layer 2: bright white RMS inner core (matches prototype screenshot)
        g.fillStyle = "rgba(255,255,255,0.72)";
        for (let x = 0; x < drawW; x += step) {
          const frac0 = x / drawW;
          const frac1 = (x + step) / drawW;
          const lt = frac0 * len;
          let env = gainLin;
          if (fadeInSec > 0 && lt < fadeInSec) env *= Math.max(0, lt / fadeInSec);
          if (fadeOutSec > 0 && lt > len - fadeOutSec) env *= Math.max(0, (len - lt) / fadeOutSec);

          const [, , rms] = sampleChannelPeak(cache, (trimStart + frac0 * len) * sr, (trimStart + frac1 * len) * sr);
          const r = Math.min(1, rms * env) * amp;
          if (r > 0.6) {
            g.fillRect(leftPad + x, mid - r, step + 0.05, r * 2);
          }
        }
      }

      // Crisp vertical white playhead line
      const rel = playhead - offset;
      if (rel >= 0 && rel <= len) {
        const px = leftPad + (rel / len) * drawW;
        g.fillStyle = "#ffffff";
        g.fillRect(px, topPad - 4, 1.5, H - topPad + 4);
      }
    };

    paint();
    const ro = new ResizeObserver(paint);
    ro.observe(c);
    return () => ro.disconnect();
  }, [name, buffer, color, trimStart, trimEnd, len, offset, clipGainDb, fadeInSec, fadeOutSec, playhead]);

  const seekAt = (clientX: number, rect: DOMRect) => {
    const drawW = Math.max(1, rect.width - leftPad - 8);
    const frac = Math.max(0, Math.min(1, (clientX - rect.left - leftPad) / drawW));
    onSeek(offset + frac * len);
  };

  return (
    <canvas
      ref={canvasRef}
      onPointerDown={e => {
        draggingRef.current = true;
        e.currentTarget.setPointerCapture(e.pointerId);
        seekAt(e.clientX, e.currentTarget.getBoundingClientRect());
      }}
      onPointerMove={e => {
        if (!draggingRef.current) return;
        seekAt(e.clientX, e.currentTarget.getBoundingClientRect());
      }}
      onPointerUp={e => {
        draggingRef.current = false;
        if (e.currentTarget.hasPointerCapture(e.pointerId)) {
          e.currentTarget.releasePointerCapture(e.pointerId);
        }
      }}
      onPointerCancel={() => {
        draggingRef.current = false;
      }}
      className="block h-full w-full touch-none cursor-ew-resize rounded-[12px] bg-[#08080a]/75"
      aria-label={`Close-up waveform editor for ${name}`}
    />
  );
}
