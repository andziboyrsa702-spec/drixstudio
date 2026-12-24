"use client";

import { useEffect, useRef } from "react";

type StereoSample = { left: number; right: number };

export function StereoFieldMonitor({
  samples,
  phaseCorrelation,
  monoCompatibilityDb
}: {
  samples: StereoSample[];
  phaseCorrelation: number;
  monoCompatibilityDb: number;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;
    const width = canvas.width;
    const height = canvas.height;
    const cx = width / 2;
    const cy = height / 2;
    context.clearRect(0, 0, width, height);

    const background = context.createLinearGradient(0, 0, 0, height);
    background.addColorStop(0, "#0b1d2c");
    background.addColorStop(1, "#07111b");
    context.fillStyle = background;
    context.fillRect(0, 0, width, height);

    // Perspective stage grid.
    context.strokeStyle = "rgba(111,166,199,.2)";
    context.lineWidth = 1;
    for (let row = 0; row <= 6; row++) {
      const y = 42 + row * 28;
      context.beginPath();
      context.moveTo(22 + row * 10, y);
      context.lineTo(width - 22 - row * 10, y);
      context.stroke();
    }
    for (let column = 0; column <= 8; column++) {
      const x = 22 + column * (width - 44) / 8;
      context.beginPath();
      context.moveTo(cx + (x - cx) * 0.25, 34);
      context.lineTo(x, height - 20);
      context.stroke();
    }

    context.setLineDash([5, 5]);
    context.strokeStyle = "rgba(147,197,222,.45)";
    context.beginPath();
    context.moveTo(cx, 28);
    context.lineTo(cx, height - 18);
    context.stroke();
    context.setLineDash([]);

    // Left/right speaker markers and center image anchor.
    const speakers: Array<[number, string]> = [[42, "L"], [width - 42, "R"]];
    for (const [x, label] of speakers) {
      context.fillStyle = "#8bc9e8";
      context.fillRect(x - 5, 22, 10, 17);
      context.strokeStyle = "rgba(139,201,232,.65)";
      context.strokeRect(x - 8, 18, 16, 25);
      context.fillStyle = "#9bb7ca";
      context.font = "10px ui-monospace, monospace";
      context.textAlign = "center";
      context.fillText(label, x, 57);
    }

    // L/R samples are transformed into Mid/Side coordinates. This is a live
    // stereo-image projection, not a claim of physical room localization.
    const count = Math.max(1, samples.length);
    samples.forEach((sample, index) => {
      const mid = (sample.left + sample.right) * 0.5;
      const side = (sample.right - sample.left) * 0.5;
      const x = cx + Math.max(-1, Math.min(1, side * 1.8)) * (width * 0.38);
      const y = cy - Math.max(-1, Math.min(1, mid * 1.8)) * (height * 0.32);
      const depth = index / count;
      context.beginPath();
      context.arc(x, y, 1.2 + depth * 1.5, 0, Math.PI * 2);
      context.fillStyle = `rgba(98,211,255,${0.18 + depth * 0.72})`;
      context.fill();
    });

    context.beginPath();
    context.arc(cx, cy, 5, 0, Math.PI * 2);
    context.fillStyle = "#eafaff";
    context.fill();
    context.strokeStyle = "rgba(98,211,255,.65)";
    context.beginPath();
    context.arc(cx, cy, 13, 0, Math.PI * 2);
    context.stroke();
  }, [samples]);

  const monoWarning = phaseCorrelation < -0.15 || monoCompatibilityDb < -6;
  return (
    <section className="rounded-md border border-white/[0.14] bg-white/[0.05] p-3" aria-label="Live stereo field monitor">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-[11px] font-semibold tracking-wider text-[#f5f5f7]">DRIX 3D STEREO FIELD</h3>
          <p className="mt-1 text-[9px] text-[#a1a1aa]">Live Mid/Side image projection · stereo and mono checks</p>
        </div>
        <span className={`rounded border px-2 py-1 font-mono text-[8px] ${monoWarning ? "border-amber-700 text-amber-300" : "border-emerald-800 text-emerald-300"}`}>
          {monoWarning ? "CHECK MONO" : "STABLE"}
        </span>
      </div>
      <canvas ref={canvasRef} width={640} height={230} className="block h-[190px] w-full rounded border border-white/[0.14]" aria-label="Live stereo position cloud between left and right speakers"/>
      <div className="mt-2 grid grid-cols-2 gap-2 text-[9px] font-mono">
        <div className="rounded bg-[rgba(18,18,24,0.58)] px-2 py-1.5 text-[#f5f5f7]">CORRELATION <strong className="ml-1 text-white">{phaseCorrelation.toFixed(2)}</strong></div>
        <div className="rounded bg-[rgba(18,18,24,0.58)] px-2 py-1.5 text-[#f5f5f7]">MONO / STEREO <strong className="ml-1 text-white">{monoCompatibilityDb.toFixed(1)} dB</strong></div>
      </div>
    </section>
  );
}
