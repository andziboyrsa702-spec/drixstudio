"use client";

import { useEffect, useRef, useState } from "react";
import {
  drawLiveGraphicTemplate,
  getAspectDimensions,
  subscribeTemplateImages,
  type LiveGraphicTemplate,
  type LiveTextSlotBoundsMap
} from "@/lib/live-graphic-template";
import { subscribeDRIXFonts } from "@/lib/drix-fonts-textures";
import { renderDocumentToCanvas2D, type RenderAssetMap } from "@/lib/engine/graphics-renderer";
import {
  createWebGlFxPipeline,
  createWebGpuCompositor,
  DEFAULT_SHADER_FX,
  type GpuCompositorHandle,
  type RenderBackendId,
  type ShaderFxUniforms,
  type WebGlFxPipelineHandle
} from "@/lib/engine/gpu-wasm-backends";
import { isSafeMediaSrc, type DrixTemplateDocument } from "@/lib/engine/template-document";

export type CanvasBackdropMode = "studio" | "alpha" | "stage" | "dark";
export type CanvasRenderEngineMode = "auto" | "v2";

type LiveGraphicCanvasProps = {
  template: LiveGraphicTemplate;
  v2Document?: DrixTemplateDocument;
  renderEngine?: CanvasRenderEngineMode;
  fx?: ShaderFxUniforms;
  enableGpuPipeline?: boolean;
  onBackendChange?: (backend: RenderBackendId) => void;
  onTextBounds?: (bounds: LiveTextSlotBoundsMap) => void;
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

const v2ImageCache = new Map<string, HTMLImageElement>();

function loadV2Assets(doc: DrixTemplateDocument, onReady: () => void): RenderAssetMap {
  const assets: RenderAssetMap = {};
  for (const ref of doc.mediaRefs) {
    if (ref.kind !== "image" || !isSafeMediaSrc(ref.src)) continue;
    const cached = v2ImageCache.get(ref.src);
    if (cached && cached.complete && cached.naturalWidth > 0) {
      assets[ref.id] = cached;
      continue;
    }
    if (!cached && typeof Image !== "undefined") {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = onReady;
      img.src = ref.src;
      v2ImageCache.set(ref.src, img);
    }
  }
  return assets;
}

function isNeutralFx(fx: ShaderFxUniforms | undefined): boolean {
  if (!fx) return true;
  return (
    Math.abs((fx.exposure ?? 1) - 1) < 0.005 &&
    Math.abs((fx.contrast ?? 1) - 1) < 0.005 &&
    Math.abs((fx.saturation ?? 1) - 1) < 0.005 &&
    Math.abs(fx.vignette ?? 0) < 0.005 &&
    Math.abs(fx.tiltXDeg ?? 0) < 0.1 &&
    Math.abs(fx.tiltYDeg ?? 0) < 0.1
  );
}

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
    const bg = ctx.createLinearGradient(0, 0, width, height);
    bg.addColorStop(0, "#19191b");
    bg.addColorStop(0.54, "#101012");
    bg.addColorStop(1, "#060607");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, height);

    const keyLight = ctx.createRadialGradient(width * 0.25, height * 0.22, 10, width * 0.25, height * 0.22, width * 0.52);
    keyLight.addColorStop(0, "rgba(255, 255, 255, 0.08)");
    keyLight.addColorStop(1, "rgba(255, 255, 255, 0)");
    ctx.fillStyle = keyLight;
    ctx.fillRect(0, 0, width, height);

    ctx.strokeStyle = "rgba(255,255,255,0.03)";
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

  const grad = ctx.createLinearGradient(0, 0, width, height);
  grad.addColorStop(0, "#141416");
  grad.addColorStop(1, "#070708");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  const halo = ctx.createRadialGradient(width * 0.82, height * 0.18, 4, width * 0.82, height * 0.18, width * 0.42);
  halo.addColorStop(0, `${accent}18`);
  halo.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, width, height);
}

export function LiveGraphicCanvas({
  template,
  v2Document,
  renderEngine = "auto",
  fx,
  enableGpuPipeline = false,
  onBackendChange,
  onTextBounds,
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
  const displayCanvasRef = useRef<HTMLCanvasElement>(null);
  const offscreenCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const gpuRef = useRef<GpuCompositorHandle | WebGlFxPipelineHandle | null>(null);
  const activeBackendRef = useRef<RenderBackendId>("canvas2d");
  const gpuFailedRef = useRef(false);

  const [inView, setInView] = useState(animated);
  const dims = getAspectDimensions(template.aspectRatio);
  const targetW = width ?? Math.round(dims.width * scale);
  const targetH = height ?? Math.round(dims.height * scale);
  const useGpu = enableGpuPipeline && animated && backdrop !== "alpha" && !isNeutralFx(fx);

  // Lazy IntersectionObserver for gallery thumbnails
  useEffect(() => {
    if (animated || inView) return;
    const el = displayCanvasRef.current;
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

  // Real GPU post-process lifecycle: WebGPU -> WebGL2/WebGL -> Canvas 2D fallback
  useEffect(() => {
    if (!useGpu) {
      gpuRef.current?.dispose();
      gpuRef.current = null;
      gpuFailedRef.current = false;
      activeBackendRef.current = "canvas2d";
      onBackendChange?.("canvas2d");
      return;
    }

    const canvas = displayCanvasRef.current;
    if (!canvas) return;
    let disposed = false;

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      gpuRef.current?.dispose();
      gpuRef.current = null;
      gpuFailedRef.current = true;
      activeBackendRef.current = "canvas2d";
      onBackendChange?.("canvas2d");
    };
    canvas.addEventListener("webglcontextlost", handleContextLost);

    void (async () => {
      const wgpu = await createWebGpuCompositor(canvas);
      if (disposed) {
        wgpu?.dispose();
        return;
      }
      if (wgpu) {
        gpuRef.current = wgpu;
        activeBackendRef.current = "webgpu";
        onBackendChange?.("webgpu");
        return;
      }
      const wgl = createWebGlFxPipeline(canvas);
      if (disposed) {
        wgl?.dispose();
        return;
      }
      if (wgl) {
        gpuRef.current = wgl;
        activeBackendRef.current = wgl.backend;
        onBackendChange?.(wgl.backend);
        return;
      }
      gpuFailedRef.current = true;
      activeBackendRef.current = "canvas2d";
      onBackendChange?.("canvas2d");
    })();

    return () => {
      disposed = true;
      canvas.removeEventListener("webglcontextlost", handleContextLost);
      gpuRef.current?.dispose();
      gpuRef.current = null;
    };
  }, [useGpu, onBackendChange]);

  // Main render loop (drives BOTH legacy visual templates and native v2 DrixTemplateDocument)
  useEffect(() => {
    if (!animated && !inView) return;
    const displayCanvas = displayCanvasRef.current;
    if (!displayCanvas) return;

    const effectiveGpu = useGpu && !gpuFailedRef.current ? gpuRef.current : null;
    let drawCanvas: HTMLCanvasElement = displayCanvas;
    if (useGpu && effectiveGpu) {
      if (!offscreenCanvasRef.current) {
        offscreenCanvasRef.current = document.createElement("canvas");
      }
      if (offscreenCanvasRef.current.width !== targetW || offscreenCanvasRef.current.height !== targetH) {
        offscreenCanvasRef.current.width = targetW;
        offscreenCanvasRef.current.height = targetH;
      }
      drawCanvas = offscreenCanvasRef.current;
    }

    const ctx = drawCanvas.getContext("2d");
    if (!ctx) return;

    let raf = 0;
    let cancelled = false;

    const paint = () => {
      if (cancelled) return;
      const now = Date.now();
      const elapsedSec = Math.max(0, (now - (animated ? changedAt : now - 10_000)) / 1000);
      drawBackdrop(ctx, backdrop, targetW, targetH, template.accent);

      if (renderEngine === "v2" && v2Document) {
        const assets = loadV2Assets(v2Document, () => {
          if (!cancelled && !animated) paint();
        });
        const scaleX = v2Document.dimensions.width > 0 ? targetW / v2Document.dimensions.width : 1;
        const scaleY = v2Document.dimensions.height > 0 ? targetH / v2Document.dimensions.height : 1;
        ctx.save();
        ctx.scale(scaleX, scaleY);
        renderDocumentToCanvas2D(ctx, v2Document, {
          timeSec: animated ? elapsedSec : v2Document.durationSec * 0.25,
          assets,
          clear: false
        });
        ctx.restore();
      } else {
        drawLiveGraphicTemplate(
          ctx,
          {
            active,
            template: animated ? template : { ...template, animation: "none" },
            changedAt: animated ? changedAt : now - 10_000
          },
          targetW,
          targetH,
          now,
          onTextBounds ? { onTextBounds } : undefined
        );
      }

      if (safeGuides) {
        ctx.save();
        ctx.strokeStyle = "rgba(255,255,255,0.44)";
        ctx.lineWidth = 1;
        ctx.setLineDash([6, 4]);
        ctx.strokeRect(targetW * 0.05, targetH * 0.05, targetW * 0.9, targetH * 0.9);
        ctx.strokeStyle = "rgba(255,255,255,0.22)";
        ctx.strokeRect(targetW * 0.1, targetH * 0.1, targetW * 0.8, targetH * 0.8);
        ctx.restore();
      }

      // Route through live GPU compositor (WebGPU or WebGL2/WebGL) when active
      if (effectiveGpu && drawCanvas !== displayCanvas) {
        try {
          effectiveGpu.render(drawCanvas, fx ?? DEFAULT_SHADER_FX);
        } catch {
          gpuFailedRef.current = true;
          activeBackendRef.current = "canvas2d";
          onBackendChange?.("canvas2d");
          const fallbackCtx = displayCanvas.getContext("2d");
          fallbackCtx?.drawImage(drawCanvas, 0, 0);
        }
      }

      if (animated) {
        raf = window.requestAnimationFrame(paint);
      }
    };

    const repaintStatic = () => {
      if (!cancelled && !animated) paint();
    };

    paint();
    const unsubImages = subscribeTemplateImages(repaintStatic);
    const unsubFonts = subscribeDRIXFonts(repaintStatic);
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
  }, [template, v2Document, renderEngine, fx, useGpu, animated, inView, active, changedAt, backdrop, safeGuides, targetW, targetH, onBackendChange, onTextBounds]);

  return (
    <canvas
      key={useGpu ? "gpu-canvas" : "2d-canvas"}
      ref={displayCanvasRef}
      width={targetW}
      height={targetH}
      className={`block h-full w-full object-contain ${backdrop === "alpha" ? "checkerboard" : ""} ${className}`}
    />
  );
}
