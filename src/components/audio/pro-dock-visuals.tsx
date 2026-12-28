"use client";

import { useEffect, useRef } from "react";
import type { EqBandConfig } from "@/lib/audio-dsp-engine";

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

export function MasterOscilloscope({
  playing,
  samples,
  height = 60
}: {
  playing: boolean;
  samples: Array<{ left: number; right: number }>;
  height?: number;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const c = canvasRef.current;
    if (!c) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const W = c.clientWidth || 210;
    const H = height;
    if (c.width !== Math.round(W * dpr) || c.height !== Math.round(H * dpr)) {
      c.width = Math.round(W * dpr);
      c.height = Math.round(H * dpr);
    }
    const g = c.getContext("2d");
    if (!g) return;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, W, H);
    g.fillStyle = "rgba(255,255,255,0.10)";
    g.fillRect(0, H / 2, W, 1);

    if (!playing || samples.length < 4) return;
    let zero = 0;
    const limit = Math.min(samples.length - 2, Math.floor(samples.length * 0.45));
    for (let i = 1; i < limit; i++) {
      if (samples[i - 1].left < 0 && samples[i].left >= 0) {
        zero = i;
        break;
      }
    }
    const avail = samples.length - zero;
    g.strokeStyle = "#ff6b81";
    g.lineWidth = 1.25;
    g.beginPath();
    for (let x = 0; x < W; x++) {
      const idx = zero + Math.floor((x / W) * avail);
      const v = samples[idx]?.left ?? 0;
      const y = H / 2 - clamp(v, -1, 1) * (H * 0.44);
      if (x === 0) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    g.stroke();
  }, [playing, samples, height]);

  return (
    <canvas
      ref={canvasRef}
      aria-label="Master waveform oscilloscope"
      className="block w-full rounded-[6px] bg-[#060609]"
      style={{ height }}
    />
  );
}

export function CompressorCurveCanvas({
  thresholdDb,
  ratio,
  makeupDb,
  inputDb,
  enabled
}: {
  thresholdDb: number;
  ratio: number;
  makeupDb: number;
  inputDb: number;
  enabled: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const c = canvasRef.current;
    if (!c) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const W = c.clientWidth || 180;
    const H = c.clientHeight || 110;
    if (c.width !== Math.round(W * dpr) || c.height !== Math.round(H * dpr)) {
      c.width = Math.round(W * dpr);
      c.height = Math.round(H * dpr);
    }
    const g = c.getContext("2d");
    if (!g) return;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, W, H);
    const P = (x: number, y: number): [number, number] => [((x + 60) / 60) * W, H - ((y + 60) / 60) * H];

    g.strokeStyle = "rgba(255,255,255,0.12)";
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(...P(-60, -60));
    g.lineTo(...P(0, 0));
    g.stroke();

    g.beginPath();
    const effRatio = enabled ? Math.max(1, ratio) : 1;
    for (let x = -60; x <= 0; x += 2) {
      const y = x < thresholdDb ? x : thresholdDb + (x - thresholdDb) / effRatio;
      const [px, py] = P(x, clamp(y + (enabled ? makeupDb : 0), -60, 0));
      if (x === -60) g.moveTo(px, py);
      else g.lineTo(px, py);
    }
    g.strokeStyle = enabled ? "#ff375f" : "#71717a";
    g.lineWidth = 2.2;
    g.stroke();

    if (enabled && inputDb > -60) {
      const y = inputDb < thresholdDb ? inputDb : thresholdDb + (inputDb - thresholdDb) / effRatio;
      const [dx, dy] = P(clamp(inputDb, -60, 0), clamp(y + makeupDb, -60, 0));
      g.fillStyle = "#4fd1c5";
      g.beginPath();
      g.arc(dx, dy, 4.5, 0, Math.PI * 2);
      g.fill();
    }
  }, [thresholdDb, ratio, makeupDb, inputDb, enabled]);

  return <canvas ref={canvasRef} className="block h-[108px] w-full rounded-[8px] bg-[#0b0a0d]" aria-label="Compressor transfer curve" />;
}

const EQ_NODE_PALETTE = ["#f59e0b", "#ff375f", "#4fd1c5", "#a78bfa", "#34d399", "#fb7185"] as const;

export function DraggableEqNodeStrip({
  bands,
  onChangeBand,
  onReset
}: {
  bands: EqBandConfig[];
  onChangeBand: (bandId: string, patch: Partial<EqBandConfig>) => void;
  onReset: () => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const dragBandRef = useRef<string | null>(null);
  const editable = bands.filter(b => b.type !== "highpass" && b.type !== "lowpass").slice(0, 5);

  const toX = (hz: number, W: number) => (Math.log(clamp(hz, 20, 20000) / 20) / Math.log(1000)) * W;
  const toY = (db: number, H: number) => H / 2 - (clamp(db, -18, 18) / 18) * (H * 0.42);
  const fromX = (x: number, W: number) => 20 * Math.pow(1000, clamp(x / Math.max(1, W), 0, 1));
  const fromY = (y: number, H: number) => clamp(((H / 2 - y) / Math.max(1, H * 0.42)) * 18, -18, 18);

  useEffect(() => {
    const visible = bands.filter(b => b.type !== "highpass" && b.type !== "lowpass").slice(0, 5);
    const c = canvasRef.current;
    if (!c) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const W = c.clientWidth || 520;
    const H = c.clientHeight || 110;
    if (c.width !== Math.round(W * dpr) || c.height !== Math.round(H * dpr)) {
      c.width = Math.round(W * dpr);
      c.height = Math.round(H * dpr);
    }
    const g = c.getContext("2d");
    if (!g) return;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, W, H);
    g.font = "9px ui-monospace, monospace";

    for (const hz of [50, 100, 200, 500, 1000, 2000, 5000, 10000]) {
      const x = toX(hz, W);
      g.fillStyle = "rgba(255,255,255,0.06)";
      g.fillRect(x, 0, 1, H);
      g.fillStyle = "rgba(255,255,255,0.38)";
      g.fillText(hz >= 1000 ? `${hz / 1000}k` : String(hz), x + 2, H - 4);
    }
    for (const db of [-12, -6, 0, 6, 12]) {
      const y = toY(db, H);
      g.fillStyle = db === 0 ? "rgba(255,255,255,0.18)" : "rgba(255,255,255,0.05)";
      g.fillRect(0, y, W, 1);
    }

    // Approximate visual response sum curve for instant drag feedback
    g.beginPath();
    for (let px = 0; px <= W; px += 4) {
      const hz = fromX(px, W);
      let gainSum = 0;
      for (const b of visible) {
        const oct = Math.log2(hz / Math.max(20, b.freq));
        const bw = 1 / Math.max(0.25, b.q || 1);
        gainSum += b.gain * Math.exp(-(oct * oct) / (2 * bw * bw));
      }
      const py = toY(gainSum, H);
      if (px === 0) g.moveTo(px, py);
      else g.lineTo(px, py);
    }
    g.strokeStyle = "#ffffff";
    g.lineWidth = 2;
    g.stroke();

    visible.forEach((b, i) => {
      const col = EQ_NODE_PALETTE[i % EQ_NODE_PALETTE.length];
      const cx = toX(b.freq, W);
      const cy = toY(b.gain, H);
      g.fillStyle = col;
      g.beginPath();
      g.arc(cx, cy, 7, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = "#09080a";
      g.font = "bold 9px sans-serif";
      g.textAlign = "center";
      g.fillText(String(i + 1), cx, cy + 3);
      g.textAlign = "left";
    });
  }, [bands]);

  return (
    <canvas
      ref={canvasRef}
      onDoubleClick={onReset}
      onPointerDown={e => {
        const rect = e.currentTarget.getBoundingClientRect();
        const mx = e.clientX - rect.left;
        const my = e.clientY - rect.top;
        let closest: { id: string; dist: number } | null = null;
        for (const b of editable) {
          const dist = Math.hypot(toX(b.freq, rect.width) - mx, toY(b.gain, rect.height) - my);
          if (!closest || dist < closest.dist) closest = { id: b.id, dist };
        }
        if (closest && closest.dist < 36) {
          dragBandRef.current = closest.id;
          e.currentTarget.setPointerCapture(e.pointerId);
          onChangeBand(closest.id, {
            freq: Math.round(fromX(mx, rect.width)),
            gain: Number(fromY(my, rect.height).toFixed(1))
          });
        }
      }}
      onPointerMove={e => {
        if (!dragBandRef.current) return;
        const rect = e.currentTarget.getBoundingClientRect();
        onChangeBand(dragBandRef.current, {
          freq: Math.round(fromX(e.clientX - rect.left, rect.width)),
          gain: Number(fromY(e.clientY - rect.top, rect.height).toFixed(1))
        });
      }}
      onPointerUp={e => {
        dragBandRef.current = null;
        if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
      }}
      title="Drag numbered EQ nodes to sculpt frequency & gain · Double-click to reset flat"
      className="block h-[112px] w-full cursor-crosshair touch-none rounded-[10px] border border-white/[0.08] bg-[#0b0a0d]"
    />
  );
}
