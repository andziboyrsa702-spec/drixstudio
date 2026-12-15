"use client";

import { useEffect, useRef } from "react";
import { drawSurfaceTextureOverlay, type SurfaceTextureKind } from "@/lib/canva-fonts-textures";

type VideoTextureOverlayProps = {
  texture?: SurfaceTextureKind;
  opacity?: number;
  accent?: string;
};

export function VideoTextureOverlay({ texture, opacity = 28, accent = "#f59e0b" }: VideoTextureOverlayProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !texture || texture === "none") return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    drawSurfaceTextureOverlay(ctx, texture, canvas.width, canvas.height, opacity, accent);
  }, [texture, opacity, accent]);

  if (!texture || texture === "none") return null;

  return (
    <canvas
      ref={canvasRef}
      width={640}
      height={360}
      className="pointer-events-none absolute inset-0 z-[12] h-full w-full object-cover"
    />
  );
}
