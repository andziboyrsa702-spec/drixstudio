"use client";

import { useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";
import type { TransitionKind } from "@/lib/types";
import { evaluateDualTransitionLayers } from "@/lib/drix-engine";

type TransitionLivePreviewProps = {
  kind: TransitionKind;
  durationSec?: number;
  /** Real thumbnail data URL from outgoing Clip A (optional — falls back to crisp studio scene A) */
  frameAUrl?: string | null;
  /** Real thumbnail data URL from incoming Clip B (optional — falls back to crisp studio scene B) */
  frameBUrl?: string | null;
  labelA?: string;
  labelB?: string;
  /** Compact thumbnail mode (e.g. inside grid cards) vs full interactive inspector stage */
  compact?: boolean;
  /** Whether the preview animates automatically (in compact mode, pass true only on hover/active for 60fps perf) */
  animate?: boolean;
  /** Optional external controlled progress 0..1 */
  controlledProgress?: number | null;
  className?: string;
};

/**
 * Pure-black broadcast scene fallback frames (Scene A: warm golden studio key light,
 * Scene B: cool night cinema frame) so every transition visually demonstrates unmistakable
 * A -> B motion even before two clips are adjacent on the timeline.
 */
function SceneFallback({
  scene,
  label
}: {
  scene: "A" | "B";
  label?: string;
}) {
  if (scene === "A") {
    return (
      <div
        className="relative h-full w-full overflow-hidden select-none"
        style={{
          background:
            "radial-gradient(circle at 28% 32%, #f59e0b 0%, #92400e 38%, #1c1008 75%, #070504 100%)"
        }}
      >
        <div
          className="absolute inset-0 opacity-30"
          style={{
            backgroundImage:
              "repeating-linear-gradient(120deg, rgba(255,255,255,0.14) 0px, rgba(255,255,255,0.14) 1px, transparent 1px, transparent 14px)"
          }}
        />
        {/* Studio subject silhouette */}
        <div className="absolute bottom-0 left-[26%] h-[54%] w-[26%] rounded-t-full bg-black/55 blur-[0.5px]" />
        <div className="absolute bottom-[50%] left-[32%] h-[24%] w-[14%] rounded-full bg-black/60" />
        <span className="absolute left-1.5 top-1.5 rounded-[2px] bg-black/75 px-1.5 py-0.5 text-[9px] font-bold tracking-wider text-[#ffd60a]">
          {label ? `A · ${label}` : "CLIP A"}
        </span>
      </div>
    );
  }
  return (
    <div
      className="relative h-full w-full overflow-hidden select-none"
      style={{
        background:
          "radial-gradient(circle at 72% 30%, #ef4444 0%, #7f1d1d 36%, #14080a 74%, #050507 100%)"
      }}
    >
      <div
        className="absolute inset-0 opacity-25"
        style={{
          backgroundImage:
            "linear-gradient(90deg, rgba(255,255,255,0.12) 1px, transparent 1px), linear-gradient(rgba(255,255,255,0.12) 1px, transparent 1px)",
          backgroundSize: "18px 18px"
        }}
      />
      {/* Cinema skyline / horizon blocks */}
      <div className="absolute bottom-0 left-[12%] h-[36%] w-[16%] bg-black/65" />
      <div className="absolute bottom-0 left-[32%] h-[58%] w-[18%] bg-black/70" />
      <div className="absolute bottom-0 left-[54%] h-[44%] w-[20%] bg-black/60" />
      <div className="absolute bottom-0 left-[78%] h-[30%] w-[14%] bg-black/65" />
      <span className="absolute right-1.5 top-1.5 rounded-[2px] bg-[#d11a2a]/90 px-1.5 py-0.5 text-[9px] font-bold tracking-wider text-white">
        {label ? `B · ${label}` : "CLIP B"}
      </span>
    </div>
  );
}

function LayerMedia({
  url,
  scene,
  label,
  compact
}: {
  url?: string | null;
  scene: "A" | "B";
  label?: string;
  compact?: boolean;
}) {
  if (url) {
    return (
      <div className="relative h-full w-full overflow-hidden bg-black">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={url} alt={`Scene ${scene}`} className="h-full w-full object-cover" draggable={false} />
        {!compact && (
          <span
            className={`absolute top-1.5 rounded-[2px] px-1.5 py-0.5 text-[9px] font-bold tracking-wider ${
              scene === "A"
                ? "left-1.5 bg-black/80 text-[#ffd60a]"
                : "right-1.5 bg-[#d11a2a]/90 text-white"
            }`}
          >
            {scene === "A" ? `A · ${label || "Outgoing"}` : `B · ${label || "Incoming"}`}
          </span>
        )}
      </div>
    );
  }
  return <SceneFallback scene={scene} label={compact ? undefined : label} />;
}

/**
 * Real-life animated A -> B Transition Preview Engine.
 * Demonstrates the exact CSS transform, clip-path, twin split doors, blur, glitch,
 * and flash physics of any of the 31 DRIX transitions in real time.
 */
export function TransitionLivePreview({
  kind,
  durationSec = 0.8,
  frameAUrl,
  frameBUrl,
  labelA,
  labelB,
  compact = false,
  animate = true,
  controlledProgress = null,
  className = ""
}: TransitionLivePreviewProps) {
  const [phase, setPhase] = useState(0.5);
  const [paused, setPaused] = useState(false);
  const rafRef = useRef(0);

  useEffect(() => {
    if (controlledProgress !== null && Number.isFinite(controlledProgress)) {
      setPhase(Math.max(0, Math.min(1, controlledProgress)));
      return;
    }
    if (!animate || paused) {
      // Static illustrative mid-transition frame (48%) so users immediately see how the transition looks even at rest
      if (!animate) setPhase(kind === "none" ? 0.5 : 0.46);
      return;
    }

    const holdMs = compact ? 380 : 520;
    const transMs = Math.max(450, Math.min(2200, durationSec * 1000));
    const cycleMs = holdMs + transMs + holdMs;
    const startTs = performance.now();

    const tick = (now: number) => {
      const elapsed = (now - startTs) % cycleMs;
      if (elapsed < holdMs) {
        setPhase(0);
      } else if (elapsed < holdMs + transMs) {
        setPhase((elapsed - holdMs) / transMs);
      } else {
        setPhase(1);
      }
      rafRef.current = window.requestAnimationFrame(tick);
    };
    rafRef.current = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafRef.current);
  }, [animate, paused, durationSec, compact, controlledProgress, kind]);

  const dual = evaluateDualTransitionLayers(kind, phase);
  const { outgoing, incoming } = dual;

  const outTransform = `translate(${outgoing.translateXPct.toFixed(2)}%, ${outgoing.translateYPct.toFixed(2)}%) scale(${outgoing.scale.toFixed(3)}) rotate(${outgoing.rotateDeg.toFixed(2)}deg)`;
  const inTransform = `translate(${incoming.translateXPct.toFixed(2)}%, ${incoming.translateYPct.toFixed(2)}%) scale(${incoming.scale.toFixed(3)}) rotate(${incoming.rotateDeg.toFixed(2)}deg)`;

  const isSplitDoors = outgoing.splitDoors !== "none";

  return (
    <div
      className={`relative overflow-hidden bg-black select-none ${
        compact ? "aspect-video w-full rounded-[2px]" : "aspect-video w-full rounded-[3px] border border-white/[0.08]"
      } ${className}`}
    >
      {/* For split doors (Curtain Split / Split Open), Incoming Clip B sits behind while Clip A parts open as twin doors! */}
      {isSplitDoors ? (
        <>
          <div
            className="absolute inset-0"
            style={{
              transform: inTransform,
              opacity: incoming.opacity,
              filter: incoming.blurPx > 0.2 ? `blur(${incoming.blurPx.toFixed(1)}px)` : undefined
            }}
          >
            <LayerMedia url={frameBUrl} scene="B" label={labelB} compact={compact} />
          </div>
          {outgoing.splitDoors === "vertical" ? (
            <>
              <div
                className="pointer-events-none absolute inset-0"
                style={{
                  clipPath: "inset(0 50% 0 0)",
                  transform: `translateX(${(-outgoing.splitOpenPct * 2).toFixed(2)}%)`,
                  opacity: outgoing.opacity
                }}
              >
                <LayerMedia url={frameAUrl} scene="A" label={labelA} compact={compact} />
              </div>
              <div
                className="pointer-events-none absolute inset-0"
                style={{
                  clipPath: "inset(0 0 0 50%)",
                  transform: `translateX(${(outgoing.splitOpenPct * 2).toFixed(2)}%)`,
                  opacity: outgoing.opacity
                }}
              >
                <LayerMedia url={frameAUrl} scene="A" label={labelA} compact={compact} />
              </div>
            </>
          ) : (
            <>
              <div
                className="pointer-events-none absolute inset-0"
                style={{
                  clipPath: "inset(0 0 50% 0)",
                  transform: `translateY(${(-outgoing.splitOpenPct * 2).toFixed(2)}%)`,
                  opacity: outgoing.opacity
                }}
              >
                <LayerMedia url={frameAUrl} scene="A" label={labelA} compact={compact} />
              </div>
              <div
                className="pointer-events-none absolute inset-0"
                style={{
                  clipPath: "inset(50% 0 0 0)",
                  transform: `translateY(${(outgoing.splitOpenPct * 2).toFixed(2)}%)`,
                  opacity: outgoing.opacity
                }}
              >
                <LayerMedia url={frameAUrl} scene="A" label={labelA} compact={compact} />
              </div>
            </>
          )}
        </>
      ) : (
        <>
          {/* Outgoing Clip A Base Layer */}
          {(kind === "none" ? phase < 0.5 : outgoing.opacity > 0.01) && (
            <div
              className="absolute inset-0"
              style={{
                transform: outTransform,
                opacity: kind === "none" ? 1 : outgoing.opacity,
                filter: outgoing.blurPx > 0.2 ? `blur(${outgoing.blurPx.toFixed(1)}px)` : undefined,
                clipPath: outgoing.clipPathCss ?? undefined
              }}
            >
              <LayerMedia url={frameAUrl} scene="A" label={labelA} compact={compact} />
            </div>
          )}

          {/* Incoming Clip B Top Layer */}
          {(kind === "none" ? phase >= 0.5 : phase > 0) && (
            <div
              className="absolute inset-0"
              style={{
                transform: inTransform,
                opacity: kind === "none" ? 1 : incoming.opacity,
                filter: incoming.blurPx > 0.2 ? `blur(${incoming.blurPx.toFixed(1)}px)` : undefined,
                clipPath: incoming.clipPathCss ?? undefined
              }}
            >
              <LayerMedia url={frameBUrl} scene="B" label={labelB} compact={compact} />
            </div>
          )}
        </>
      )}

      {/* Optical Flash / Light Leak / Film Burn Layer */}
      {incoming.flashAlpha > 0.01 && (
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            backgroundColor: incoming.flashColor || "#ffffff",
            opacity: Math.min(1, incoming.flashAlpha)
          }}
        />
      )}

      {/* Chromatic RGB Glitch Overlay */}
      {incoming.glitchPx > 1 && (
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "linear-gradient(90deg, rgba(255,0,90,0.34), transparent 24%, transparent 76%, rgba(0,220,255,0.34))",
            transform: `translateX(${incoming.glitchPx}px)`,
            mixBlendMode: "screen"
          }}
        />
      )}

      {/* Bottom Progress Bar & Optional Interactive Play/Pause */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[3px] bg-black/70">
        <div
          className="h-full bg-[#d11a2a]"
          style={{ width: `${Math.round(phase * 100)}%` }}
        />
      </div>

      {!compact && controlledProgress === null && (
        <div className="absolute bottom-2 left-2 right-2 flex items-center justify-between">
          <button
            type="button"
            onClick={e => {
              e.stopPropagation();
              setPaused(p => !p);
            }}
            className="inline-flex h-5 items-center gap-1 rounded-[2px] border border-white/15 bg-black/80 px-1.5 text-[9.5px] font-medium text-white hover:border-[#ff3746]/45 cursor-pointer"
          >
            {paused ? <Play className="h-2.5 w-2.5 fill-current" /> : <Pause className="h-2.5 w-2.5" />}
            <span>{paused ? "Play" : "Live"}</span>
          </button>
          <span className="rounded-[2px] bg-black/80 px-1.5 py-0.5 tabular-nums text-[9.5px] font-semibold text-[#f5f5f7]">
            A → B · {Math.round(phase * 100)}%
          </span>
        </div>
      )}
    </div>
  );
}
