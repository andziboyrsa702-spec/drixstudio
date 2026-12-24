"use client";

import { useEffect, useMemo, useRef } from "react";

type Track = { id: string; name: string; buffer: AudioBuffer };

type Props = {
  tracks: Track[];
  analyser?: AnalyserNode | null;
  isPlaying: boolean;
};

export function SonicField3D({ tracks, analyser, isPlaying }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const selected = tracks[0];

  // Static view is a real analysis of the selected source buffer, not an animated
  // placeholder. During playback the same surface is driven by the master analyser.
  const sourceSpectrum = useMemo(() => {
    if (!selected?.buffer) return [];
    const data = selected.buffer.getChannelData(0);
    const sampleRate = selected.buffer.sampleRate;
    const bins = 72;
    const size = 512;
    const result: number[] = [];
    const windows = Math.max(1, Math.min(6, Math.floor(data.length / size)));
    for (let bin = 0; bin < bins; bin++) {
      const frequency = 20 * Math.pow(Math.max(1, (sampleRate * 0.48) / 20), bin / (bins - 1));
      const omega = (2 * Math.PI * frequency) / sampleRate;
      const coefficient = 2 * Math.cos(omega);
      let magnitude = 0;
      for (let window = 0; window < windows; window++) {
        const offset = Math.floor((window * Math.max(0, data.length - size)) / Math.max(1, windows - 1));
        let s1 = 0;
        let s2 = 0;
        for (let index = 0; index < size; index++) {
          const sample = data[offset + index] || 0;
          const s0 = sample + coefficient * s1 - s2;
          s2 = s1;
          s1 = s0;
        }
        const power = Math.max(0, s1 * s1 + s2 * s2 - coefficient * s1 * s2);
        magnitude += Math.sqrt(power) / size;
      }
      result.push(Math.min(1, (magnitude / windows) * 7));
    }
    return result;
  }, [selected?.id, selected?.buffer]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const context = canvas.getContext("2d");
    if (!context) return;

    let animationFrame = 0;
    let alive = true;
    const liveBins = analyser ? new Uint8Array(analyser.frequencyBinCount) : null;
    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      canvas.height = Math.max(1, Math.floor(rect.height * dpr));
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw();
    };

    const draw = () => {
      if (!alive) return;
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      const centerX = width * 0.5;
      const centerY = height * 0.56;
      const liveSpectrum = isPlaying && analyser && liveBins
        ? (() => {
            analyser.getByteFrequencyData(liveBins);
            const nyquist = analyser.context.sampleRate / 2;
            const hzPerBin = analyser.context.sampleRate / analyser.fftSize;
            return Array.from({ length: 72 }, (_, index) => {
              const frequency = 20 * Math.pow(Math.max(1, (nyquist * 0.96) / 20), index / 71);
              const sourceBin = Math.min(liveBins.length - 1, Math.max(0, Math.round(frequency / hzPerBin)));
              return Math.max(0, Math.min(1, (liveBins[sourceBin] - 58) / 190));
            });
          })()
        : sourceSpectrum;

      context.clearRect(0, 0, width, height);
      const background = context.createLinearGradient(0, 0, width, height);
      background.addColorStop(0, "#07111c");
      background.addColorStop(0.55, "#101a2c");
      background.addColorStop(1, "#080d18");
      context.fillStyle = background;
      context.fillRect(0, 0, width, height);

      const project = (x: number, y: number, z: number) => {
        const depth = 5.5 + z;
        const scale = 3.8 / depth;
        return {
          x: centerX + x * scale * width * 0.34,
          y: centerY - y * scale * height * 0.32 + z * 5,
        };
      };

      context.lineWidth = 0.65;
      context.strokeStyle = "rgba(111,153,201,.18)";
      for (let row = 0; row <= 12; row++) {
        context.beginPath();
        for (let column = 0; column <= 48; column++) {
          const point = project((column / 48 - 0.5) * 4.5, -0.25, (row / 12 - 0.5) * 3);
          if (column === 0) context.moveTo(point.x, point.y);
          else context.lineTo(point.x, point.y);
        }
        context.stroke();
      }
      for (let column = 0; column <= 48; column += 2) {
        context.beginPath();
        for (let row = 0; row <= 12; row++) {
          const point = project((column / 48 - 0.5) * 4.5, -0.25, (row / 12 - 0.5) * 3);
          if (row === 0) context.moveTo(point.x, point.y);
          else context.lineTo(point.x, point.y);
        }
        context.stroke();
      }

      const surface: { x: number; y: number; value: number }[][] = [];
      for (let row = 0; row < 13; row++) {
        const line = [];
        const depth = row / 12;
        for (let column = 0; column < 73; column++) {
          const value = liveSpectrum[column] || 0;
          const ridge = value * (0.34 + Math.sin(depth * Math.PI) * 0.85);
          line.push({ ...project((column / 72 - 0.5) * 4.5, ridge, (depth - 0.5) * 3), value });
        }
        surface.push(line);
      }

      for (let row = 12; row >= 0; row--) {
        context.beginPath();
        for (let column = 0; column < 73; column++) {
          const point = surface[row][column];
          if (column === 0) context.moveTo(point.x, point.y);
          else context.lineTo(point.x, point.y);
        }
        const hue = 190 + row * 4;
        context.strokeStyle = `hsla(${hue},92%,${55 + row * 0.8}%,${0.28 + row * 0.035})`;
        context.lineWidth = row === 6 ? 1.6 : 0.8;
        context.shadowBlur = row === 6 ? 12 : 4;
        context.shadowColor = "rgba(62,190,255,.45)";
        context.stroke();
      }
      context.shadowBlur = 0;

      const front = surface[12];
      for (let column = 0; column < front.length; column += 3) {
        const point = front[column];
        context.beginPath();
        context.arc(point.x, point.y, 1.1 + point.value * 1.4, 0, Math.PI * 2);
        context.fillStyle = "rgba(126,222,255,.8)";
        context.fill();
      }

      context.fillStyle = "rgba(184,202,229,.72)";
      context.font = "9px ui-monospace,monospace";
      context.fillText("20 Hz", 12, height - 12);
      context.fillText(isPlaying && analyser ? "LIVE MASTER SPECTRUM" : "SOURCE SPECTRUM ANALYSIS", Math.max(12, width * 0.34), height - 12);
      context.fillText("20 kHz", width - 54, height - 12);

      if (isPlaying && analyser) animationFrame = requestAnimationFrame(draw);
    };

    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    resize();
    return () => {
      alive = false;
      cancelAnimationFrame(animationFrame);
      observer.disconnect();
    };
  }, [sourceSpectrum, analyser, isPlaying]);

  return (
    <section className="mt-4 overflow-hidden rounded-xl border border-white/[0.14] bg-white/[0.05] shadow-[0_16px_60px_rgba(0,0,0,.35)]">
      <div className="flex items-center justify-between gap-3 border-b border-white/[0.14] px-4 py-3">
        <div>
          <h3 className="text-[12px] font-semibold tracking-[.18em] text-[#f5f5f7]">DRIX SONIC FIELD · 3D</h3>
          <p className="mt-1 text-[9px] text-[#f5f5f7]">Measured source spectrum at rest · live master spectrum during playback</p>
        </div>
        <span className="rounded-full border border-white/[0.14] px-2 py-1 text-[8px] tracking-wider text-[#f5f5f7]">
          {isPlaying && analyser ? "LIVE ANALYSER" : "SOURCE ANALYSIS"}
        </span>
      </div>
      <canvas ref={canvasRef} className="block h-[230px] w-full sm:h-[300px]" aria-label="Three-dimensional frequency spectrum from the selected source or live master output" />
      <div className="flex flex-wrap justify-between gap-2 border-t border-white/[0.14] px-4 py-2 text-[8px] text-[#a1a1aa]">
        <span>{selected?.name || "No track selected"}</span>
        <span>Logarithmic frequency · measured amplitude · perspective projection</span>
      </div>
    </section>
  );
}
