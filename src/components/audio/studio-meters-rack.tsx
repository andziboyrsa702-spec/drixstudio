"use client";

import { useEffect, useRef, useState } from "react";
import { MasterOscilloscope } from "@/components/audio/pro-dock-visuals";

export type ChainItem = {
  label: string;
  active: boolean;
  onClick: () => void;
};

export function StudioMetersRack({
  playing,
  lufs,
  truePeakDb,
  phase,
  leftDb,
  rightDb,
  trackName,
  chainItems,
  spectrumCanvasRef,
  oscSamples
}: {
  playing: boolean;
  lufs: number;
  truePeakDb: number;
  phase: number;
  leftDb: number;
  rightDb: number;
  trackName: string;
  chainItems: ChainItem[];
  spectrumCanvasRef: React.RefObject<HTMLCanvasElement | null>;
  oscSamples: Array<{ left: number; right: number }>;
}) {
  const [scopeMode, setScopeMode] = useState<"wave" | "spec">("wave");
  const leftCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const rightCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const holdRef = useRef<{ l: number; r: number; tp: number; tpAt: number }>({
    l: 0,
    r: 0,
    tp: -99,
    tpAt: 0
  });

  useEffect(() => {
    const drawVu = (canvas: HTMLCanvasElement | null, db: number, key: "l" | "r", label: string) => {
      if (!canvas) return;
      const g = canvas.getContext("2d");
      if (!g) return;
      const level = playing && Number.isFinite(db) ? Math.max(0, Math.min(1, (db + 36) / 36)) : 0;
      holdRef.current[key] = Math.max(level, holdRef.current[key] - 0.018);
      const hold = holdRef.current[key];

      g.clearRect(0, 0, 220, 150);
      for (let s = 0; s < 30; s++) {
        const y = 132 - s * 4.3;
        const q = s / 30;
        g.fillStyle = q < level ? (q > 0.9 ? "#ff453a" : q > 0.72 ? "#ffd60a" : "#30d158") : "rgba(255,255,255,0.08)";
        g.fillRect(70, y, 80, 3);
      }
      if (hold > 0.01) {
        g.fillStyle = "#f5f5f7";
        g.fillRect(70, 132 - Math.floor(hold * 29) * 4.3, 80, 2);
      }
      g.font = "17px Inter, system-ui, sans-serif";
      g.textAlign = "center";
      g.fillStyle = "rgba(255,255,255,0.52)";
      g.fillText(label, 110, 149);
      g.textAlign = "right";
      for (const [v, t] of [
        [1, "0"],
        [0.67, "−12"],
        [0.33, "−24"],
        [0, "−36"]
      ] as const) {
        g.fillText(t, 58, 137 - v * 124);
      }
    };

    drawVu(leftCanvasRef.current, leftDb, "l", "L");
    drawVu(rightCanvasRef.current, rightDb, "r", "R");

    const nowMs = performance.now();
    if (playing && (truePeakDb > holdRef.current.tp || nowMs - holdRef.current.tpAt > 2500)) {
      holdRef.current.tp = truePeakDb;
      holdRef.current.tpAt = nowMs;
    }
  }, [playing, leftDb, rightDb, truePeakDb]);

  const lufsText = !playing || !Number.isFinite(lufs) || lufs <= -70 ? "-inf" : `${lufs.toFixed(1)} LUFS`;
  const tpVal = playing ? Math.max(truePeakDb, holdRef.current.tp) : -99;
  const tpText = !Number.isFinite(tpVal) || tpVal <= -70 ? "-inf" : `${tpVal.toFixed(1)} dBFS`;
  const corrPct = playing ? Math.max(0, Math.min(96, (phase + 1) * 48)) : 48;

  return (
    <aside
      aria-label="Meters and FX Chain"
      className="flex w-[238px] shrink-0 flex-col gap-2 overflow-y-auto border-l border-white/[0.09] bg-[rgba(255,255,255,0.025)] p-2 backdrop-blur-md"
    >
      {/* Twin 30-segment LED VU Peak Meters */}
      <div className="flex gap-1.5">
        <canvas ref={leftCanvasRef} width={220} height={150} className="h-[75px] w-[108px] rounded-[7px] bg-black/50" />
        <canvas ref={rightCanvasRef} width={220} height={150} className="h-[75px] w-[108px] rounded-[7px] bg-black/50" />
      </div>

      {/* Loudness / True Peak / Correlation */}
      <div className="flex flex-col gap-1.5 rounded-[14px] border border-white/[0.08] bg-gradient-to-b from-white/[0.08] to-white/[0.03] px-3 py-2.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_10px_24px_rgba(0,0,0,0.3)]">
        <span className="text-[9px] font-semibold uppercase tracking-[0.06em] text-[#a1a1a8]">Loudness (momentary)</span>
        <b className="font-mono text-[24px] font-semibold leading-none text-[#f5f5f7] tabular-nums">{lufsText}</b>
        <span className="mt-1 text-[9px] font-semibold uppercase tracking-[0.06em] text-[#a1a1a8]">True peak hold</span>
        <b className={`font-mono text-[13px] font-semibold tabular-nums ${tpVal >= -1 ? "text-[#ff453a]" : "text-[#f5f5f7]"}`}>{tpText}</b>
        <span className="mt-1 text-[9px] font-semibold uppercase tracking-[0.06em] text-[#a1a1a8]">Phase correlation</span>
        <div className="relative h-2 rounded-[4px] bg-[#09080a]">
          <i
            className="absolute -top-0.5 h-3 w-1 rounded-[1px] bg-[#f5f5f7] transition-all duration-75"
            style={{ left: `${corrPct}%` }}
          />
        </div>
      </div>

      {/* Live Master Waveform Oscilloscope / Spectrum */}
      <div className="flex flex-col gap-1.5 rounded-[14px] border border-white/[0.08] bg-gradient-to-b from-white/[0.08] to-white/[0.03] px-2.5 py-2 shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_10px_24px_rgba(0,0,0,0.3)]">
        <div className="flex items-center justify-between">
          <span className="text-[9px] font-semibold uppercase tracking-[0.06em] text-[#a1a1a8]">
            {scopeMode === "wave" ? "Master waveform" : "Master spectrum"}
          </span>
          <div className="inline-flex rounded-[5px] bg-black/45 p-[1px] text-[8.5px]">
            <button
              type="button"
              onClick={() => setScopeMode("wave")}
              className={`rounded-[4px] px-1.5 py-0.5 cursor-pointer ${scopeMode === "wave" ? "bg-white/[0.16] text-white" : "text-[#a1a1a8]"}`}
            >
              Wave
            </button>
            <button
              type="button"
              onClick={() => setScopeMode("spec")}
              className={`rounded-[4px] px-1.5 py-0.5 cursor-pointer ${scopeMode === "spec" ? "bg-white/[0.16] text-white" : "text-[#a1a1a8]"}`}
            >
              Spec
            </button>
          </div>
        </div>
        <div className={scopeMode === "wave" ? "block" : "hidden"}>
          <MasterOscilloscope playing={playing} samples={oscSamples} height={60} />
        </div>
        <canvas
          ref={spectrumCanvasRef}
          width={320}
          height={96}
          aria-label="Live master spectrum analyser"
          className={scopeMode === "spec" ? "block h-[60px] w-full rounded-[6px] bg-[#060609]" : "hidden"}
        />
      </div>

      {/* Active Track Signal Chain Quick Switches */}
      <div className="flex flex-col gap-1.5 rounded-[14px] border border-white/[0.08] bg-gradient-to-b from-white/[0.08] to-white/[0.03] px-2.5 py-2.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_10px_24px_rgba(0,0,0,0.3)]">
        <span className="truncate text-[9px] font-semibold uppercase tracking-[0.06em] text-[#a1a1a8]">
          Chain · {trackName}
        </span>
        <div className="flex flex-col gap-1">
          {chainItems.map(item => (
            <button
              key={item.label}
              type="button"
              onClick={item.onClick}
              className={`flex h-7 items-center gap-2 rounded-[8px] border px-2.5 text-left text-[11px] font-medium transition cursor-pointer ${
                item.active
                  ? "border-[#30d158]/40 bg-[#30d158]/15 text-[#63e884]"
                  : "border-white/[0.08] bg-white/[0.04] text-[#d4d4d8] hover:bg-white/[0.10] hover:text-white"
              }`}
            >
              <span className="text-[10px] leading-none">{item.active ? "●" : "○"}</span>
              <span className="truncate">{item.label}</span>
            </button>
          ))}
        </div>
      </div>
    </aside>
  );
}
