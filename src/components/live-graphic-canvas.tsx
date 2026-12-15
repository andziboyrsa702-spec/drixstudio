"use client";

import { useEffect, useRef } from "react";
import { drawLiveGraphicTemplate, type LiveGraphicTemplate } from "@/lib/live-graphic-template";

export type CanvasBackdropMode = "studio" | "alpha" | "stage" | "dark";

type LiveGraphicCanvasProps = {
  template: LiveGraphicTemplate;
  animated?: boolean;
  active?: boolean;
  changedAt?: number;
  backdrop?: CanvasBackdropMode;
  safeGuides?: boolean;
  width?: number;
  height?: number;
  className?: string;
};

function drawBackdrop(
  ctx: CanvasRenderingContext2D,
  mode: CanvasBackdropMode,
  width: number,
  height: number,
  accent: string
) {
  ctx.clearRect(0, 0, width, height);
  if (mode === "alpha") return;

  if (mode === "dark") {
    ctx.fillStyle = "#090b0f";
    ctx.fillRect(0, 0, width, height);
    return;
  }

  if (mode === "stage") {
    // Simulated studio camera feed backdrop (warm rim light + depth vignette) so lower-thirds read like live broadcast
    const bg = ctx.createLinearGradient(0, 0, width, height);
    bg.addColorStop(0, "#1c222d");
    bg.addColorStop(0.5, "#11161f");
    bg.addColorStop(1, "#090c12");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, height);

    const glow1 = ctx.createRadialGradient(width * 0.25, height * 0.22, 10, width * 0.25, height * 0.22, width * 0.45);
    glow1.addColorStop(0, "rgba(255, 198, 138, 0.16)");
    glow1.addColorStop(1, "rgba(255, 198, 138, 0)");
    ctx.fillStyle = glow1;
    ctx.fillRect(0, 0, width, height);

    const glow2 = ctx.createRadialGradient(width * 0.78, height * 0.3, 10, width * 0.78, height * 0.3, width * 0.45);
    glow2.addColorStop(0, "rgba(86, 156, 255, 0.16)");
    glow2.addColorStop(1, "rgba(86, 156, 255, 0)");
    ctx.fillStyle = glow2;
    ctx.fillRect(0, 0, width, height);

    // Subtle studio floor grid lines
    ctx.strokeStyle = "rgba(255,255,255,0.035)";
    ctx.lineWidth = 1;
    const step = Math.max(24, Math.round(width / 24));
    for (let x = 0; x < width; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
    return;
  }

  // Default "studio" thumbnail/canvas backdrop
  const grad = ctx.createLinearGradient(0, 0, width, height);
  grad.addColorStop(0, "#131720");
  grad.addColorStop(1, "#080a0e");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  const halo = ctx.createRadialGradient(width * 0.82, height * 0.18, 4, width * 0.82, height * 0.18, width * 0.42);
  halo.addColorStop(0, `${accent}26`);
  halo.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, width, height);
}

export function LiveGraphicCanvas({
  template,
  animated = false,
  active = true,
  changedAt = 0,
  backdrop = "studio",
  safeGuides = false,
  width = 960,
  height = 540,
  className = ""
}: LiveGraphicCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let raf = 0;
    const paint = () => {
      const now = Date.now();
      drawBackdrop(ctx, backdrop, width, height, template.accent);
      drawLiveGraphicTemplate(
        ctx,
        {
          active,
          template: animated ? template : { ...template, animation: "none" },
          changedAt: animated ? changedAt : now - 10_000
        },
        width,
        height,
        now
      );

      if (safeGuides) {
        ctx.save();
        ctx.strokeStyle = "rgba(59,155,255,0.45)";
        ctx.lineWidth = 1;
        ctx.setLineDash([6, 4]);
        ctx.strokeRect(width * 0.05, height * 0.05, width * 0.9, height * 0.9);
        ctx.strokeStyle = "rgba(255,255,255,0.28)";
        ctx.strokeRect(width * 0.1, height * 0.1, width * 0.8, height * 0.8);
        ctx.restore();
      }

      if (animated) {
        raf = window.requestAnimationFrame(paint);
      }
    };

    paint();
    // Re-paint once shortly after mount in case an uploaded logo image just finished decoding
    const logoRefresh = !animated && template.logoDataUrl ? window.setTimeout(paint, 180) : 0;
    return () => {
      if (raf) window.cancelAnimationFrame(raf);
      if (logoRefresh) window.clearTimeout(logoRefresh);
    };
  }, [template, animated, active, changedAt, backdrop, safeGuides, width, height]);

  return (
    <canvas
      ref={canvasRef}
      width={width}
      height={height}
      className={`block h-full w-full ${backdrop === "alpha" ? "checkerboard" : ""} ${className}`}
    />
  );
}
