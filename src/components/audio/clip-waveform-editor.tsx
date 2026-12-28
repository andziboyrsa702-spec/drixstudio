"use client";

import { useEffect, useRef } from "react";

function fmtTime(sec: number): string {
  const safe = Math.max(0, Number.isFinite(sec) ? sec : 0);
  const mins = Math.floor(safe / 60);
  const rem = (safe % 60).toFixed(3).padStart(6, "0");
  return `${mins}:${rem}`;
}

export function ClipWaveformEditor({
  name,
  peaks,
  color,
  channels,
  sampleRate,
  trimStart,
  trimEnd,
  offset,
  playhead,
  onSeek
}: {
  name: string;
  peaks: number[];
  color: string;
  channels: number;
  sampleRate: number;
  trimStart: number;
  trimEnd: number;
  offset: number;
  playhead: number;
  onSeek: (timeSec: number) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const len = Math.max(0.05, trimEnd - trimStart);

  useEffect(() => {
    const c = canvasRef.current;
    if (!c) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const W = c.clientWidth || 720;
    const H = c.clientHeight || 168;
    if (c.width !== Math.round(W * dpr) || c.height !== Math.round(H * dpr)) {
      c.width = Math.round(W * dpr);
      c.height = Math.round(H * dpr);
    }
    const g = c.getContext("2d");
    if (!g) return;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, W, H);

    const leftPad = 38;
    const topPad = 22;
    const drawW = Math.max(10, W - leftPad);
    const numCh = channels > 1 && H > 120 ? 2 : 1;
    const chH = (H - topPad - 6) / numCh;

    g.fillStyle = "#f5f5f7";
    g.font = "600 11px Inter, system-ui, sans-serif";
    g.fillText(name, leftPad, 14);
    g.fillStyle = "rgba(255,255,255,0.45)";
    g.font = "10px ui-monospace, monospace";
    g.textAlign = "right";
    g.fillText(`${channels > 1 ? "Stereo" : "Mono"} · ${(sampleRate / 1000).toFixed(1)} kHz · ${fmtTime(len)}`, W - 10, 14);
    g.textAlign = "left";

    for (let ch = 0; ch < numCh; ch++) {
      const mid = topPad + chH * ch + chH / 2;
      const amp = chH / 2 - 4;
      for (const [v, lbl] of [
        [1, "0"],
        [0.5, "−6"],
        [0.25, "−12"]
      ] as const) {
        for (const s of [1, -1]) {
          g.fillStyle = "rgba(255,255,255,0.06)";
          g.fillRect(leftPad, mid - s * v * amp, drawW, 1);
          if (chH > 62) {
            g.fillStyle = "rgba(255,255,255,0.34)";
            g.font = "9px ui-monospace, monospace";
            g.fillText(lbl, 8, mid - s * v * amp + 3);
          }
        }
      }
      g.fillStyle = "rgba(255,255,255,0.18)";
      g.fillRect(leftPad, mid, drawW, 1);

      if (peaks.length) {
        const count = peaks.length;
        const barW = Math.max(1, drawW / count);
        g.fillStyle = color;
        for (let i = 0; i < count; i++) {
          const val = Math.min(1, Math.max(0, peaks[i] || 0));
          const h = Math.max(1, val * amp * 2);
          g.fillRect(leftPad + (i / count) * drawW, mid - h / 2, barW, h);
        }
      }
    }

    const rel = playhead - offset;
    if (rel >= 0 && rel <= len) {
      g.fillStyle = "#ffffff";
      g.fillRect(leftPad + (rel / len) * drawW, topPad - 4, 1.5, H - topPad + 4);
    }
  }, [name, peaks, color, channels, sampleRate, len, offset, playhead]);

  return (
    <canvas
      ref={canvasRef}
      onClick={e => {
        const rect = e.currentTarget.getBoundingClientRect();
        const frac = Math.max(0, Math.min(1, (e.clientX - rect.left - 38) / Math.max(1, rect.width - 38)));
        onSeek(offset + frac * len);
      }}
      className="block h-full w-full cursor-ew-resize rounded-[12px] bg-[#08080a]/75"
      aria-label={`Close-up waveform editor for ${name}`}
    />
  );
}
