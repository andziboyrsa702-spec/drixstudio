"use client";

import { useEffect, useRef } from "react";
import { applyBackgroundRemovalToImageData } from "@/lib/background-removal";
import type { ClipChromaKey } from "@/lib/types";

type VideoBgRemovalCanvasProps = {
  videoRef: React.RefObject<HTMLVideoElement | null>;
  chromaKey: ClipChromaKey;
  filterCss: string;
  transformCss: string;
  opacity: number;
};

/**
 * Renders live alpha-transparent background removal (Smart Auto or Chroma Key)
 * over the Video Editor Program Monitor so users immediately see the real cutout
 * composited over Studio Photos, Blur Fill, Colors, or Gradients before exporting.
 */
export function VideoBgRemovalCanvas({
  videoRef,
  chromaKey,
  filterCss,
  transformCss,
  opacity
}: VideoBgRemovalCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!chromaKey.enabled) return;
    let raf = 0;
    let lastDraw = 0;

    const tick = (ts: number) => {
      raf = window.requestAnimationFrame(tick);
      if (ts - lastDraw < 40) return; // smooth ~25fps real-time cutout preview
      lastDraw = ts;
      const video = videoRef.current;
      const canvas = canvasRef.current;
      if (!video || !canvas || video.readyState < 2) return;
      const vw = video.videoWidth || 640;
      const vh = video.videoHeight || 360;
      // Keep live preview resolution crisp yet fast (~480px wide)
      const targetW = Math.min(480, vw);
      const targetH = Math.max(1, Math.round((vh / Math.max(1, vw)) * targetW));
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      if (!ctx) return;
      try {
        ctx.clearRect(0, 0, targetW, targetH);
        ctx.drawImage(video, 0, 0, targetW, targetH);
        const imgData = ctx.getImageData(0, 0, targetW, targetH);
        applyBackgroundRemovalToImageData(imgData, {
          mode: chromaKey.mode ?? "chroma",
          keyColor: chromaKey.color || "#00b140",
          sensitivity: chromaKey.similarity ?? 0.24,
          smoothness: chromaKey.blend ?? 0.12,
          spillSuppression: chromaKey.spillSuppression ?? 0.55
        });
        ctx.putImageData(imgData, 0, 0);
      } catch {
        // Cross-origin tainted frame fallback: keep silent and avoid console spam
      }
    };

    raf = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(raf);
  }, [videoRef, chromaKey]);

  if (!chromaKey.enabled) return null;

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none absolute inset-0 z-[5] h-full w-full object-contain"
      style={{
        opacity,
        filter: filterCss,
        transform: transformCss
      }}
    />
  );
}
