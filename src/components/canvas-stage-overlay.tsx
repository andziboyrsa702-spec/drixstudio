"use client";

import { useEffect, useRef, useState } from "react";
import { AlignCenter, Copy, Trash2 } from "lucide-react";
import type { CanvasShape, OverlayLayer, StickerLayer, TextLayer, VideoTemplateOverlay } from "@/lib/types";
import { buildCssForTextEffect, ensureDRIXFontLoaded } from "@/lib/drix-fonts-textures";
import { evaluateStickerAnimation, resolveStickerIconKind } from "@/lib/drix-engine";
import { DrixVectorIcon } from "@/components/drix-vector-graphic";
import { LiveGraphicCanvas } from "@/components/live-graphic-canvas";

export type SelectedCanvasItem =
  | { kind: "text"; id: string }
  | { kind: "shape"; id: string }
  | { kind: "sticker"; id: string }
  | { kind: "template"; id: string }
  | { kind: "logo" }
  | null;

type CanvasStageOverlayProps = {
  sequenceTime: number;
  textLayers: TextLayer[];
  canvasShapes: CanvasShape[];
  stickers?: StickerLayer[];
  templateOverlays?: VideoTemplateOverlay[];
  activeOverlay: OverlayLayer | null;
  activeOverlayUrl: string | null;
  otherOverlays?:Array<{layer:OverlayLayer;url:string;index:number}>;
  overlayIndex?:number;
  showV2: boolean;
  selectedItem: SelectedCanvasItem;
  onSelectItem: (item: SelectedCanvasItem) => void;
  onUpdateText: (id: string, patch: Partial<TextLayer>) => void;
  onDuplicateText: (id: string) => void;
  onDeleteText: (id: string) => void;
  onUpdateShape: (id: string, patch: Partial<CanvasShape>) => void;
  onDuplicateShape: (id: string) => void;
  onDeleteShape: (id: string) => void;
  onUpdateSticker?: (id: string, patch: Partial<StickerLayer>) => void;
  onDuplicateSticker?: (id: string) => void;
  onDeleteSticker?: (id: string) => void;
  onUpdateOverlay: (patch: Partial<OverlayLayer>) => void;
  onDeleteOverlay: () => void;
};

/**
 * Interactive DRIX / DRIX direct-manipulation stage layered directly over the
 * Program Monitor. Supports drag-to-reposition with magnetic 50% center snap guides,
 * corner drag-to-scale, and floating quick actions.
 */
export function CanvasStageOverlay({
  sequenceTime,
  textLayers,
  canvasShapes,
  stickers = [],
  templateOverlays = [],
  activeOverlay,
  activeOverlayUrl,
  otherOverlays=[],
  overlayIndex=0,
  showV2,
  selectedItem,
  onSelectItem,
  onUpdateText,
  onDuplicateText,
  onDeleteText,
  onUpdateShape,
  onDuplicateShape,
  onDeleteShape,
  onUpdateSticker,
  onDuplicateSticker,
  onDeleteSticker,
  onUpdateOverlay,
  onDeleteOverlay
}: CanvasStageOverlayProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const [snapX, setSnapX] = useState(false);
  const [snapY, setSnapY] = useState(false);

  useEffect(() => {
    for (const t of textLayers) ensureDRIXFontLoaded(t.fontFamily);
  }, [textLayers]);

  const visibleTemplates = showV2
    ? templateOverlays.filter(t => sequenceTime >= t.startTime && sequenceTime <= t.endTime)
    : [];

  const visibleShapes = showV2
    ? canvasShapes.filter(s => sequenceTime >= s.startTime && sequenceTime <= s.endTime)
    : [];
  const visibleTexts = showV2
    ? textLayers.filter(t => sequenceTime >= t.startTime && sequenceTime <= t.endTime)
    : [];
  const visibleStickers = showV2
    ? stickers.filter(st => sequenceTime >= st.startTime && sequenceTime <= st.endTime)
    : [];

  function startDrag(
    e: React.PointerEvent,
    startX: number,
    startY: number,
    onMove: (x: number, y: number) => void
  ) {
    e.stopPropagation();
    const stage = stageRef.current;
    if (!stage) return;
    const rect = stage.getBoundingClientRect();
    const originX = e.clientX;
    const originY = e.clientY;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);

    const handleMove = (ev: PointerEvent) => {
      const dxPct = ((ev.clientX - originX) / Math.max(1, rect.width)) * 100;
      const dyPct = ((ev.clientY - originY) / Math.max(1, rect.height)) * 100;
      let nextX = Math.max(4, Math.min(96, startX + dxPct));
      let nextY = Math.max(4, Math.min(96, startY + dyPct));

      // Magnetic center alignment snap (within 2.2% of 50%)
      if (Math.abs(nextX - 50) < 2.2) {
        nextX = 50;
        setSnapX(true);
      } else {
        setSnapX(false);
      }
      if (Math.abs(nextY - 50) < 2.2) {
        nextY = 50;
        setSnapY(true);
      } else {
        setSnapY(false);
      }
      onMove(Number(nextX.toFixed(1)), Number(nextY.toFixed(1)));
    };

    const handleUp = () => {
      setSnapX(false);
      setSnapY(false);
      window.removeEventListener("pointermove", handleMove);
      window.removeEventListener("pointerup", handleUp);
    };

    window.addEventListener("pointermove", handleMove);
    window.addEventListener("pointerup", handleUp);
  }

  function startResize(
    e: React.PointerEvent,
    startVal: number,
    minVal: number,
    maxVal: number,
    onResize: (nextVal: number) => void
  ) {
    e.stopPropagation();
    const originX = e.clientX;
    const handleMove = (ev: PointerEvent) => {
      const delta = (ev.clientX - originX) * 0.45;
      const next = Math.max(minVal, Math.min(maxVal, Math.round(startVal + delta)));
      onResize(next);
    };
    const handleUp = () => {
      window.removeEventListener("pointermove", handleMove);
      window.removeEventListener("pointerup", handleUp);
    };
    window.addEventListener("pointermove", handleMove);
    window.addEventListener("pointerup", handleUp);
  }

  return (
    <div
      ref={stageRef}
      onPointerDown={() => onSelectItem(null)}
      className="absolute inset-0 z-20 overflow-hidden"
    >
      {/* Magnetic Center Alignment Guides */}
      {snapX && (
        <div className="pointer-events-none absolute inset-y-0 left-1/2 z-40 w-px -translate-x-1/2 bg-white/[0.11] shadow-[0_0_6px_#2d8cff]" />
      )}
      {snapY && (
        <div className="pointer-events-none absolute inset-x-0 top-1/2 z-40 h-px -translate-y-1/2 bg-white/[0.11] shadow-[0_0_6px_#2d8cff]" />
      )}

      {/* Video Template Overlays (100+ DRIX Broadcast & Video Templates live over video!) */}
      {visibleTemplates.map(tplItem => {
        const isSelected = selectedItem?.kind === "template" && selectedItem.id === tplItem.id;
        return (
          <div
            key={tplItem.id}
            onPointerDown={e => {
              e.stopPropagation();
              onSelectItem({ kind: "template", id: tplItem.id });
            }}
            style={{ opacity: (tplItem.opacity ?? 100) / 100 }}
            className={`absolute inset-0 z-10 cursor-pointer ${isSelected ? "ring-2 ring-inset ring-[#ff3746]/45" : ""}`}
          >
            <LiveGraphicCanvas
              template={tplItem.template}
              animated
              active
              changedAt={Date.now() - Math.max(0, sequenceTime - tplItem.startTime) * 1000}
              backdrop="alpha"
              scale={0.65}
            />
          </div>
        );
      })}

      {/* DRIX-Style Draggable Graphic Elements */}
      {visibleShapes.map(shape => {
        const isSelected = selectedItem?.kind === "shape" && selectedItem.id === shape.id;
        return (
          <div
            key={shape.id}
            onPointerDown={e => {
              onSelectItem({ kind: "shape", id: shape.id });
              startDrag(e, shape.x, shape.y, (x, y) => onUpdateShape(shape.id, { x, y }));
            }}
            style={{
              left: `${shape.x}%`,
              top: `${shape.y}%`,
              width: `${shape.width}%`,
              height: `${shape.height}%`,
              opacity: shape.opacity / 100,
              borderRadius: `${shape.borderRadius}px`,
              backgroundColor: shape.kind === "frame" ? "transparent" : shape.fill,
              border:
                shape.kind === "frame"
                  ? `3px solid ${shape.accent}`
                  : isSelected
                    ? "1.5px solid #2d8cff"
                    : "1px solid rgba(255,255,255,0.12)"
            }}
            className="absolute flex -translate-x-1/2 -translate-y-1/2 cursor-move items-center justify-center select-none"
          >
            {shape.kind === "lower-bar" && (
              <div
                style={{ backgroundColor: shape.accent }}
                className="absolute inset-y-0 left-0 w-1.5"
              />
            )}
            {shape.label && (
              <span
                style={{ color: shape.textColor }}
                className="truncate px-2 text-[11px] font-bold tracking-wide"
              >
                {shape.label}
              </span>
            )}
            {isSelected && (
              <>
                <div className="absolute -top-7 left-1/2 flex -translate-x-1/2 items-center gap-0.5 rounded-[3px] border border-white/[0.11] bg-[rgba(18,18,24,0.58)] px-1 py-0.5 shadow-lg">
                  <button
                    type="button"
                    onPointerDown={e => e.stopPropagation()}
                    onClick={() => onUpdateShape(shape.id, { x: 50, y: 50 })}
                    title="Center on canvas"
                    className="p-0.5 text-[#f5f5f7] hover:text-[#a1a1aa] cursor-pointer"
                  >
                    <AlignCenter className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    onPointerDown={e => e.stopPropagation()}
                    onClick={() => onDuplicateShape(shape.id)}
                    title="Duplicate element"
                    className="p-0.5 text-[#f5f5f7] hover:text-white cursor-pointer"
                  >
                    <Copy className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    onPointerDown={e => e.stopPropagation()}
                    onClick={() => onDeleteShape(shape.id)}
                    title="Delete element"
                    className="p-0.5 text-[#f5f5f7] hover:text-[#ff453a] cursor-pointer"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
                <div
                  onPointerDown={e =>
                    startResize(e, shape.width, 8, 96, width => onUpdateShape(shape.id, { width }))
                  }
                  title="Drag to resize"
                  className="absolute -bottom-1.5 -right-1.5 h-3 w-3 cursor-nwse-resize rounded-full border border-white/[0.14] bg-white"
                />
              </>
            )}
          </div>
        );
      })}

      {/* Draggable / Resizable V2 Logo Overlay */}
      {showV2&&otherOverlays.filter(({layer})=>sequenceTime>=layer.startTime&&sequenceTime<=layer.endTime).map(({layer,url,index})=>(
        // eslint-disable-next-line @next/next/no-img-element
        <img key={index} src={url} alt={layer.name} draggable={false} className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2" style={{left:`${layer.x}%`,top:`${layer.y}%`,width:`${layer.scale}%`,opacity:layer.opacity/100,zIndex:index+1}}/>
      ))}
      {showV2 && activeOverlay && activeOverlayUrl && sequenceTime>=activeOverlay.startTime && sequenceTime<=activeOverlay.endTime && (
        <div
          onPointerDown={e => {
            onSelectItem({ kind: "logo" });
            startDrag(e, activeOverlay.x, activeOverlay.y, (x, y) => onUpdateOverlay({ x, y }));
          }}
          style={{
            left: `${activeOverlay.x}%`,
            top: `${activeOverlay.y}%`,
            width: `${activeOverlay.scale}%`,
            opacity: activeOverlay.opacity / 100,
            zIndex:overlayIndex+1
          }}
          className={`absolute -translate-x-1/2 -translate-y-1/2 cursor-move select-none ${
            selectedItem?.kind === "logo" ? "ring-1 ring-white/[0.14]" : ""
          }`}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={activeOverlayUrl}
            alt={activeOverlay.name}
            draggable={false}
            className="pointer-events-none h-auto w-full object-contain"
          />
          {selectedItem?.kind === "logo" && (
            <>
              <div className="absolute -top-7 left-1/2 flex -translate-x-1/2 items-center gap-0.5 rounded-[3px] border border-white/[0.11] bg-[rgba(18,18,24,0.58)] px-1 py-0.5 shadow-lg">
                <button
                  type="button"
                  onPointerDown={e => e.stopPropagation()}
                  onClick={() => onUpdateOverlay({ x: 50, y: 50 })}
                  title="Center logo"
                  className="p-0.5 text-[#f5f5f7] hover:text-[#a1a1aa] cursor-pointer"
                >
                  <AlignCenter className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  onPointerDown={e => e.stopPropagation()}
                  onClick={onDeleteOverlay}
                  title="Remove logo"
                  className="p-0.5 text-[#f5f5f7] hover:text-[#ff453a] cursor-pointer"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
              <div
                onPointerDown={e =>
                  startResize(e, activeOverlay.scale, 5, 65, scale => onUpdateOverlay({ scale }))
                }
                title="Drag to resize logo"
                className="absolute -bottom-1.5 -right-1.5 h-3 w-3 cursor-nwse-resize rounded-full border border-white/[0.14] bg-white"
              />
            </>
          )}
        </div>
      )}

      {/* Rich Animated Text / Title / Lower-Third Layers */}
      {visibleTexts.map(layer => {
        const isSelected = selectedItem?.kind === "text" && selectedItem.id === layer.id;
        const elapsed = Math.max(0, sequenceTime - layer.startTime);
        const animP = Math.min(1, elapsed / 0.35);
        const effOpacity =
          (layer.opacity / 100) *
          (layer.animation === "fade" || layer.animation === "slide-up" ? animP : 1);
        const yOffset = layer.animation === "slide-up" ? (1 - animP) * 14 : 0;
        const popScale = layer.animation === "pop" ? 0.78 + 0.22 * Math.min(1, animP * 1.15) : 1;

        return (
          <div
            key={layer.id}
            onPointerDown={e => {
              onSelectItem({ kind: "text", id: layer.id });
              startDrag(e, layer.x, layer.y, (x, y) => onUpdateText(layer.id, { x, y }));
            }}
            style={{
              left: `${layer.x}%`,
              top: `${layer.y}%`,
              opacity: effOpacity,
              transform: `translate(-50%, calc(-50% + ${yOffset}px)) scale(${(layer.scale / 100) * popScale})`
            }}
            className={`absolute max-w-[88%] cursor-move rounded-[3px] px-2.5 py-1 text-center select-none ${
              isSelected ? "ring-1.5 ring-white/[0.14]" : "hover:ring-1 hover:ring-white/35"
            }`}
          >
            <div
              style={{
                backgroundColor:
                  layer.bgOpacity > 0
                    ? `${layer.bgColor}${Math.round((layer.bgOpacity / 100) * 255)
                        .toString(16)
                        .padStart(2, "0")}`
                    : "transparent",
                fontFamily: layer.fontFamily,
                fontSize: `${layer.fontSize}px`,
                textTransform: layer.uppercase ? "uppercase" : undefined,
                WebkitTextStroke:
                  layer.strokeWidth > 0 && layer.textEffect !== "hollow" && layer.textEffect !== "splice"
                    ? `${layer.strokeWidth * 0.5}px ${layer.strokeColor}`
                    : undefined,
                ...buildCssForTextEffect(layer.textEffect, layer.color, layer.bgColor || "#ed1c2b")
              }}
              className="rounded-[3px] px-2.5 py-0.5 font-bold leading-tight"
            >
              <div>{layer.text}</div>
              {layer.subtitle && (
                <div className="mt-0.5 text-[0.55em] font-medium text-white/90" style={{ WebkitTextStroke: "0px" }}>
                  {layer.subtitle}
                </div>
              )}
            </div>

            {isSelected && (
              <>
                <div className="absolute -top-7 left-1/2 flex -translate-x-1/2 items-center gap-0.5 rounded-[3px] border border-white/[0.11] bg-[rgba(18,18,24,0.58)] px-1 py-0.5 shadow-lg">
                  <button
                    type="button"
                    onPointerDown={e => e.stopPropagation()}
                    onClick={() => onUpdateText(layer.id, { x: 50, y: 50 })}
                    title="Center text"
                    className="p-0.5 text-[#f5f5f7] hover:text-[#a1a1aa] cursor-pointer"
                  >
                    <AlignCenter className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    onPointerDown={e => e.stopPropagation()}
                    onClick={() => onDuplicateText(layer.id)}
                    title="Duplicate text"
                    className="p-0.5 text-[#f5f5f7] hover:text-white cursor-pointer"
                  >
                    <Copy className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    onPointerDown={e => e.stopPropagation()}
                    onClick={() => onDeleteText(layer.id)}
                    title="Delete text"
                    className="p-0.5 text-[#f5f5f7] hover:text-[#ff453a] cursor-pointer"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
                <div
                  onPointerDown={e =>
                    startResize(e, layer.scale, 50, 220, scale => onUpdateText(layer.id, { scale }))
                  }
                  title="Drag to scale text"
                  className="absolute -bottom-1.5 -right-1.5 h-3 w-3 cursor-nwse-resize rounded-full border border-white/[0.14] bg-white"
                />
              </>
            )}
          </div>
        );
      })}
      {/* Broadcast Vector Overlays & Studio Callouts */}
      {visibleStickers.map(stk => {
        const isSelected = selectedItem?.kind === "sticker" && selectedItem.id === stk.id;
        const anim = evaluateStickerAnimation(stk.animation, Math.max(0, sequenceTime - stk.startTime));
        const iconKind = resolveStickerIconKind(stk.stickerId, stk.iconKind);
        return (
          <div
            key={stk.id}
            onPointerDown={e => {
              onSelectItem({ kind: "sticker", id: stk.id });
              if (onUpdateSticker) {
                startDrag(e, stk.x, stk.y, (x, y) => onUpdateSticker(stk.id, { x, y }));
              }
            }}
            style={{
              left: `${stk.x}%`,
              top: `${stk.y}%`,
              opacity: (stk.opacity ?? 100) / 100,
              transform: `translate(-50%, calc(-50% + ${anim.dyPx.toFixed(1)}px)) scale(${((stk.scale || 100) / 100) * anim.scale}) rotate(${(stk.rotation || 0) + anim.rotDeg}deg)`
            }}
            className={`absolute cursor-move select-none ${
              isSelected ? "ring-1.5 ring-[#ff3746]/45 rounded-md" : "hover:ring-1 hover:ring-white/35 rounded-md"
            }`}
          >
            {stk.badgeText ? (
              <div
                style={{
                  backgroundColor: stk.bgColor || "#c91522",
                  color: stk.textColor || "#ffffff"
                }}
                className="inline-flex items-center gap-2 rounded-[4px] border border-white/15 px-3 py-1.5 text-[12px] font-semibold tracking-[0.06em] shadow-[0_6px_20px_rgba(0,0,0,0.48)]"
              >
                <DrixVectorIcon kind={iconKind} className="h-3.5 w-3.5 shrink-0" color={stk.textColor || "#ffffff"} />
                <span>{stk.badgeText}</span>
              </div>
            ) : (
              <div
                style={{ color: stk.textColor || "#ffffff" }}
                className="flex items-center justify-center p-1 drop-shadow-[0_4px_12px_rgba(0,0,0,0.65)]"
              >
                <DrixVectorIcon kind={iconKind} className="h-11 w-11" color={stk.textColor || "#ffffff"} />
              </div>
            )}

            {isSelected && onUpdateSticker && (
              <>
                <div className="absolute -top-7 left-1/2 flex -translate-x-1/2 items-center gap-0.5 rounded-[3px] border border-white/[0.11] bg-[rgba(18,18,24,0.58)] px-1 py-0.5 shadow-lg">
                  <button
                    type="button"
                    onPointerDown={e => e.stopPropagation()}
                    onClick={() => onUpdateSticker(stk.id, { x: 50, y: 50 })}
                    title="Center sticker"
                    className="p-0.5 text-[#f5f5f7] hover:text-[#a1a1aa] cursor-pointer"
                  >
                    <AlignCenter className="h-3 w-3" />
                  </button>
                  {onDuplicateSticker && (
                    <button
                      type="button"
                      onPointerDown={e => e.stopPropagation()}
                      onClick={() => onDuplicateSticker(stk.id)}
                      title="Duplicate sticker"
                      className="p-0.5 text-[#f5f5f7] hover:text-white cursor-pointer"
                    >
                      <Copy className="h-3 w-3" />
                    </button>
                  )}
                  {onDeleteSticker && (
                    <button
                      type="button"
                      onPointerDown={e => e.stopPropagation()}
                      onClick={() => onDeleteSticker(stk.id)}
                      title="Delete sticker"
                      className="p-0.5 text-[#f5f5f7] hover:text-[#ff453a] cursor-pointer"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  )}
                </div>
                <div
                  onPointerDown={e =>
                    startResize(e, stk.scale, 35, 240, scale => onUpdateSticker(stk.id, { scale }))
                  }
                  title="Drag to scale sticker"
                  className="absolute -bottom-1.5 -right-1.5 h-3 w-3 cursor-nwse-resize rounded-full border border-white/[0.14] bg-white"
                />
              </>
            )}
          </div>
        );
      })}
    </div>
  );
}
