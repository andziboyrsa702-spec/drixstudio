"use client";

import { useEffect, useRef, useState } from "react";
import {
  drawLiveGraphicTemplate,
  getAspectDimensions,
  subscribeTemplateImages,
  type LiveGraphicTemplate
} from "@/lib/live-graphic-template";
import { subscribeCanvaFonts } from "@/lib/canva-fonts-textures";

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
  scale?: number;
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
    // Rich simulated studio camera backdrop (warm key light + cool fill light + soft stage horizon)
    const bg = ctx.createLinearGradient(0, 0, width, height);
    bg.addColorStop(0, "#1c2330");
    bg.addColorStop(0.52, "#111620");
    bg.addColorStop(1, "#080b10");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, height);

    const keyLight = ctx.createRadialGradient(width * 0.24, height * 0.24, 10, width * 0.24, height * 0.24, width * 0.48);
    keyLight.addColorStop(0, "rgba(255, 200, 145, 0.18)");
    keyLight.addColorStop(1, "rgba(255, 200, 145, 0)");
    ctx.fillStyle = keyLight;
    ctx.fillRect(0, 0, width, height);

    const rimLight = ctx.createRadialGradient(width * 0.78, height * 0.26, 10, width * 0.78, height * 0.26, width * 0.46);
    rimLight.addColorStop(0, "rgba(86, 156, 255, 0.18)");
    rimLight.addColorStop(1, "rgba(86, 156, 255, 0)");
    ctx.fillStyle = rimLight;
    ctx.fillRect(0, 0, width, height);

    ctx.strokeStyle = "rgba(255,255,255,0.035)";
    ctx.lineWidth = 1;
    const step = Math.max(24, Math.round(width / 20));
    for (let x = 0; x < width; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
    return;
  }

  const grad = ctx.createLinearGradient(0, 0, width, height);
  grad.addColorStop(0, "#131720");
  grad.addColorStop(1, "#080a0e");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  const halo = ctx.createRadialGradient(width * 0.82, height * 0.18, 4, width * 0.82, height * 0.18, width * 0.42);
  halo.addColorStop(0, `${accent}28`);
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
  width,
  height,
  scale = 1,
  className = ""
}: LiveGraphicCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [inView, setInView] = useState(animated);
  const dims = getAspectDimensions(template.aspectRatio);
  const targetW = width ?? Math.round(dims.width * scale);
  const targetH = height ?? Math.round(dims.height * scale);

  useEffect(() => {
    if (animated || inView) return;
    const el = canvasRef.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setInView(true);
      return;
    }
    const observer = new IntersectionObserver(
      entries => {
        if (entries.some(e => e.isIntersecting)) {
          setInView(true);
          observer.disconnect();
        }
      },
      { rootMargin: "320px 0px" }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [animated, inView]);

  useEffect(() => {
    if (!animated && !inView) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let raf = 0;
    const paint = () => {
      const now = Date.now();
      drawBackdrop(ctx, backdrop, targetW, targetH, template.accent);
      drawLiveGraphicTemplate(
        ctx,
        {
          active,
          template: animated ? template : { ...template, animation: "none" },
          changedAt: animated ? changedAt : now - 10_000
        },
        targetW,
        targetH,
        now
      );

      if (safeGuides) {
        ctx.save();
        ctx.strokeStyle = "rgba(59,155,255,0.45)";
        ctx.lineWidth = 1.5;
        ctx.setLineDash([8, 5]);
        ctx.strokeRect(targetW * 0.05, targetH * 0.05, targetW * 0.9, targetH * 0.9);
        ctx.strokeStyle = "rgba(255,255,255,0.28)";
        ctx.strokeRect(targetW * 0.1, targetH * 0.1, targetW * 0.8, targetH * 0.8);
        ctx.restore();
      }

      if (animated) {
        raf = window.requestAnimationFrame(paint);
      }
    };

    let cancelled = false;
    const repaintStatic = () => {
      if (!cancelled && !animated) paint();
    };

    paint();
    const unsubImages = subscribeTemplateImages(repaintStatic);
    const unsubFonts = subscribeCanvaFonts(repaintStatic);
    if (typeof document !== "undefined" && "fonts" in document && document.fonts) {
      const families = [template.fontFamily, template.bodyFontFamily]
        .filter(Boolean)
        .map(f => String(f).split(",")[0].trim().replace(/['"]/g, ""))
        .filter(name => name && name !== "Inter" && name !== "system-ui");
      if (families.length && typeof document.fonts.load === "function") {
        void Promise.all(
          families.flatMap(name => [
            document.fonts.load(`700 48px "${name}"`).catch(() => []),
            document.fonts.load(`800 48px "${name}"`).catch(() => []),
            document.fonts.load(`400 48px "${name}"`).catch(() => [])
          ])
        ).then(repaintStatic);
      }
      if (document.fonts.ready) {
        void document.fonts.ready.then(repaintStatic);
      }
    }
    const assetRefresh = !animated ? window.setTimeout(repaintStatic, 350) : 0;
    return () => {
      cancelled = true;
      unsubImages();
      unsubFonts();
      if (raf) window.cancelAnimationFrame(raf);
      if (assetRefresh) window.clearTimeout(assetRefresh);
    };
  }, [template, animated, inView, active, changedAt, backdrop, safeGuides, targetW, targetH]);

  return (
    <canvas
      ref={canvasRef}
      width={targetW}
      height={targetH}
      className={`block h-full w-full object-contain ${backdrop === "alpha" ? "checkerboard" : ""} ${className}`}
    />
  );
}
