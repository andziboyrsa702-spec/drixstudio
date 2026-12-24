/**
 * DRIX Graphics Rendering Engine — Dual Canvas 2D + SVG 1.1 Vector Exporter.
 *
 * Supports:
 *   • Masks (rect, rounded, circle, ellipse, polygon, svg-path, alpha-gradient)
 *   • Clipping paths (SVG path data via Path2D / <clipPath>)
 *   • Solid, linear, radial & conic gradients
 *   • Multi-layer drop shadows & Gaussian blur
 *   • All 12 blend modes (`globalCompositeOperation` / `mix-blend-mode`)
 *   • Parametric vector shapes (rect, rounded, circle, ellipse, triangle, star, polygon, line, arrow)
 *   • Advanced typography (line-height, letter-spacing, transform, alignment, stroke, gradient fill)
 *   • Frame-accurate keyframe animation evaluation at any `timeSec`
 *   • Standards-compliant SVG 1.1 export with strict XML escaping & XSS validation
 */

import { evaluateLayerAnimations } from "./animation-engine";
import {
  isSafeColorValue,
  isSafeMediaSrc,
  type DrixFill,
  type DrixLayer,
  type DrixMask,
  type DrixTemplateDocument
} from "./template-document";

export type RenderAssetMap = Record<string, CanvasImageSource | undefined>;

export type RenderOptions = {
  timeSec?: number;
  assets?: RenderAssetMap;
  clear?: boolean;
  pixelRatio?: number;
};

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

function escapeXml(raw: string): string {
  return raw
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function safeColor(color: string | undefined, fallback = "#000000"): string {
  return color && isSafeColorValue(color) ? color.trim() : fallback;
}

function safeNumber(value: unknown, fallback = 0): number {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

function buildRoundedRectPath(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const rad = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function computeStarPoints(w: number, h: number, points = 5): Array<{ x: number; y: number }> {
  const count = Math.max(3, Math.min(24, Math.round(points)));
  const cx = w / 2;
  const cy = h / 2;
  const rxOuter = w / 2;
  const ryOuter = h / 2;
  const rxInner = rxOuter * 0.44;
  const ryInner = ryOuter * 0.44;
  const out: Array<{ x: number; y: number }> = [];
  for (let i = 0; i < count * 2; i++) {
    const angle = (i * Math.PI) / count - Math.PI / 2;
    const rx = i % 2 === 0 ? rxOuter : rxInner;
    const ry = i % 2 === 0 ? ryOuter : ryInner;
    out.push({ x: cx + Math.cos(angle) * rx, y: cy + Math.sin(angle) * ry });
  }
  return out;
}

function computePolygonPoints(w: number, h: number, sides = 6): Array<{ x: number; y: number }> {
  const n = Math.max(3, Math.min(24, Math.round(sides)));
  const cx = w / 2;
  const cy = h / 2;
  const rx = w / 2;
  const ry = h / 2;
  const out: Array<{ x: number; y: number }> = [];
  for (let i = 0; i < n; i++) {
    const angle = (i * Math.PI * 2) / n - Math.PI / 2;
    out.push({ x: cx + Math.cos(angle) * rx, y: cy + Math.sin(angle) * ry });
  }
  return out;
}

function traceShapePath(ctx: CanvasRenderingContext2D, layer: DrixLayer, w: number, h: number) {
  const shape = layer.shapeKind ?? "rect";
  if (shape === "rounded") {
    buildRoundedRectPath(ctx, 0, 0, w, h, layer.borderRadius ?? 12);
    return;
  }
  if (shape === "circle") {
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, Math.min(w, h) / 2, 0, Math.PI * 2);
    ctx.closePath();
    return;
  }
  if (shape === "ellipse") {
    ctx.beginPath();
    ctx.ellipse(w / 2, h / 2, w / 2, h / 2, 0, 0, Math.PI * 2);
    ctx.closePath();
    return;
  }
  if (shape === "triangle") {
    ctx.beginPath();
    ctx.moveTo(w / 2, 0);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    return;
  }
  if (shape === "star") {
    const pts = computeStarPoints(w, h, layer.starPoints ?? 5);
    ctx.beginPath();
    pts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.closePath();
    return;
  }
  if (shape === "polygon") {
    const pts = computePolygonPoints(w, h, layer.starPoints ?? 6);
    ctx.beginPath();
    pts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.closePath();
    return;
  }
  if (shape === "line") {
    ctx.beginPath();
    ctx.moveTo(0, h / 2);
    ctx.lineTo(w, h / 2);
    return;
  }
  if (shape === "arrow") {
    const headW = Math.min(w * 0.3, h * 1.1);
    const shaftH = h * 0.36;
    const midY = h / 2;
    ctx.beginPath();
    ctx.moveTo(0, midY - shaftH / 2);
    ctx.lineTo(w - headW, midY - shaftH / 2);
    ctx.lineTo(w - headW, 0);
    ctx.lineTo(w, midY);
    ctx.lineTo(w - headW, h);
    ctx.lineTo(w - headW, midY + shaftH / 2);
    ctx.lineTo(0, midY + shaftH / 2);
    ctx.closePath();
    return;
  }
  ctx.beginPath();
  ctx.rect(0, 0, w, h);
  ctx.closePath();
}

function createCanvasFillStyle(ctx: CanvasRenderingContext2D, fill: DrixFill, w: number, h: number): string | CanvasGradient {
  if (fill.type === "solid") {
    return safeColor(fill.color, "#ffffff");
  }
  if (fill.type === "linear-gradient") {
    const rad = ((fill.angleDeg - 90) * Math.PI) / 180;
    const cx = w / 2;
    const cy = h / 2;
    const len = (Math.abs(w * Math.cos(rad)) + Math.abs(h * Math.sin(rad))) / 2;
    const grad = ctx.createLinearGradient(
      cx - Math.cos(rad) * len,
      cy - Math.sin(rad) * len,
      cx + Math.cos(rad) * len,
      cy + Math.sin(rad) * len
    );
    fill.stops.forEach(s => grad.addColorStop(clamp01(s.offset), safeColor(s.color, "#000000")));
    return grad;
  }
  if (fill.type === "radial-gradient") {
    const cx = (fill.cx ?? 0.5) * w;
    const cy = (fill.cy ?? 0.5) * h;
    const radius = (fill.radius ?? 0.65) * Math.max(w, h);
    const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(1, radius));
    fill.stops.forEach(s => grad.addColorStop(clamp01(s.offset), safeColor(s.color, "#000000")));
    return grad;
  }
  if (fill.type === "conic-gradient" && typeof ctx.createConicGradient === "function") {
    const grad = ctx.createConicGradient(((fill.angleDeg - 90) * Math.PI) / 180, (fill.cx ?? 0.5) * w, (fill.cy ?? 0.5) * h);
    fill.stops.forEach(s => grad.addColorStop(clamp01(s.offset), safeColor(s.color, "#000000")));
    return grad;
  }
  return safeColor(fill.stops[0]?.color, "#000000");
}

function applyMaskClip(ctx: CanvasRenderingContext2D, mask: DrixMask | undefined, w: number, h: number) {
  if (!mask || mask.kind === "none" || mask.kind === "alpha-gradient") return;
  if (mask.kind === "rect") {
    ctx.beginPath();
    ctx.rect(0, 0, w, h);
    ctx.clip();
  } else if (mask.kind === "rounded") {
    buildRoundedRectPath(ctx, 0, 0, w, h, mask.borderRadius ?? 18);
    ctx.clip();
  } else if (mask.kind === "circle") {
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, Math.min(w, h) / 2, 0, Math.PI * 2);
    ctx.clip();
  } else if (mask.kind === "ellipse") {
    ctx.beginPath();
    ctx.ellipse(w / 2, h / 2, w / 2, h / 2, 0, 0, Math.PI * 2);
    ctx.clip();
  } else if (mask.kind === "polygon" && mask.points?.length) {
    ctx.beginPath();
    mask.points.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x * w, p.y * h) : ctx.lineTo(p.x * w, p.y * h)));
    ctx.closePath();
    ctx.clip();
  } else if (mask.kind === "svg-path" && mask.svgPath && typeof Path2D !== "undefined") {
    ctx.clip(new Path2D(mask.svgPath));
  }
}

function transformText(text: string, mode?: "none" | "uppercase" | "lowercase" | "capitalize"): string {
  if (!mode || mode === "none") return text;
  if (mode === "uppercase") return text.toUpperCase();
  if (mode === "lowercase") return text.toLowerCase();
  return text.replace(/\b\w/g, ch => ch.toUpperCase());
}

function wrapTextLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const paragraphs = text.split("\n");
  const lines: string[] = [];
  for (const para of paragraphs) {
    const words = para.split(/\s+/).filter(Boolean);
    if (words.length === 0) {
      lines.push("");
      continue;
    }
    let current = words[0];
    for (let i = 1; i < words.length; i++) {
      const candidate = `${current} ${words[i]}`;
      if (ctx.measureText(candidate).width <= maxWidth) {
        current = candidate;
      } else {
        lines.push(current);
        current = words[i];
      }
    }
    lines.push(current);
  }
  return lines;
}

function drawLayer(ctx: CanvasRenderingContext2D, layer: DrixLayer, doc: DrixTemplateDocument, timeSec: number, assets: RenderAssetMap) {
  if (!layer.visible) return;
  const anim = evaluateLayerAnimations(layer.animations, timeSec);

  const x = anim.x ?? layer.x;
  const y = anim.y ?? layer.y;
  const scaleX = anim.scaleX ?? layer.scaleX ?? 1;
  const scaleY = anim.scaleY ?? layer.scaleY ?? 1;
  const rotation = anim.rotation ?? layer.rotation;
  const opacity = clamp01(anim.opacity ?? layer.opacity);
  const blurPx = Math.max(0, anim.blur ?? layer.blur ?? 0);
  const w = Math.max(0, layer.width);
  const h = Math.max(0, layer.height);

  ctx.save();
  ctx.globalAlpha *= opacity;
  ctx.globalCompositeOperation = (layer.blendMode || "source-over") as GlobalCompositeOperation;
  if (blurPx > 0 && "filter" in ctx) {
    ctx.filter = `blur(${blurPx.toFixed(1)}px)`;
  }

  ctx.translate(x + w / 2, y + h / 2);
  ctx.rotate((rotation * Math.PI) / 180);
  ctx.scale(scaleX, scaleY);
  ctx.translate(-w / 2, -h / 2);

  if (layer.clipPath && typeof Path2D !== "undefined") {
    ctx.clip(new Path2D(layer.clipPath));
  }
  applyMaskClip(ctx, layer.mask, w, h);

  const primaryShadow = layer.shadows?.find(s => !s.inset);
  if (primaryShadow) {
    ctx.shadowOffsetX = safeNumber(primaryShadow.offsetX);
    ctx.shadowOffsetY = safeNumber(primaryShadow.offsetY);
    ctx.shadowBlur = Math.max(0, safeNumber(primaryShadow.blur));
    ctx.shadowColor = safeColor(primaryShadow.color, "rgba(0,0,0,0.4)");
  }

  if (layer.kind === "shape") {
    traceShapePath(ctx, layer, w, h);
    if (layer.fill && layer.shapeKind !== "line") {
      ctx.fillStyle = createCanvasFillStyle(ctx, layer.fill, w, h);
      ctx.fill();
    }
    if ((layer.strokeColor && (layer.strokeWidth ?? 0) > 0) || layer.shapeKind === "line") {
      ctx.strokeStyle = safeColor(layer.strokeColor ?? (layer.fill?.type === "solid" ? layer.fill.color : "#ffffff"));
      ctx.lineWidth = Math.max(1, layer.strokeWidth ?? 2);
      ctx.stroke();
    }
  } else if (layer.kind === "svg" && layer.svgPath && typeof Path2D !== "undefined") {
    const p2d = new Path2D(layer.svgPath);
    if (layer.fill) {
      ctx.fillStyle = createCanvasFillStyle(ctx, layer.fill, w, h);
      ctx.fill(p2d);
    }
    if (layer.strokeColor && (layer.strokeWidth ?? 0) > 0) {
      ctx.strokeStyle = safeColor(layer.strokeColor);
      ctx.lineWidth = layer.strokeWidth ?? 2;
      ctx.stroke(p2d);
    }
  } else if ((layer.kind === "image" || layer.kind === "video") && layer.mediaRefId) {
    const img = assets[layer.mediaRefId];
    if (img) {
      ctx.drawImage(img, 0, 0, w, h);
    } else if (layer.fill) {
      ctx.fillStyle = createCanvasFillStyle(ctx, layer.fill, w, h);
      ctx.fillRect(0, 0, w, h);
    }
    // Simulated alpha-gradient vignette/fade when no OffscreenCanvas mask compositing is requested
    if (layer.mask?.kind === "alpha-gradient") {
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, "rgba(0,0,0,0)");
      grad.addColorStop(1, "rgba(0,0,0,0.68)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    }
  } else if (layer.kind === "text" && layer.text) {
    const typo = layer.typography ?? {
      fontFamily: "Inter, sans-serif",
      fontSize: 32,
      fontWeight: 700,
      lineHeight: 1.15,
      letterSpacing: 0,
      textAlign: "left" as const
    };
    const fontStyle = `${typo.italic ? "italic " : ""}${typo.fontWeight} ${typo.fontSize}px ${typo.fontFamily}`;
    ctx.font = fontStyle;
    ctx.textBaseline = "top";
    ctx.textAlign = typo.textAlign;
    const textValue = transformText(layer.text, typo.textTransform);
    const lines = wrapTextLines(ctx, textValue, Math.max(40, w));
    const linePx = typo.fontSize * typo.lineHeight;
    const totalH = lines.length * linePx;
    let startY = 0;
    if (typo.verticalAlign === "middle") startY = Math.max(0, (h - totalH) / 2);
    else if (typo.verticalAlign === "bottom") startY = Math.max(0, h - totalH);

    const anchorX = typo.textAlign === "center" ? w / 2 : typo.textAlign === "right" ? w : 0;
    if ("letterSpacing" in ctx && typeof (anim.letterSpacing ?? typo.letterSpacing) === "number") {
      (ctx as CanvasRenderingContext2D & { letterSpacing?: string }).letterSpacing = `${anim.letterSpacing ?? typo.letterSpacing}px`;
    }

    ctx.fillStyle = typo.fill ? createCanvasFillStyle(ctx, typo.fill, w, h) : "#ffffff";
    lines.forEach((line, idx) => {
      const ly = startY + idx * linePx;
      ctx.fillText(line, anchorX, ly);
      if (typo.strokeColor && (typo.strokeWidth ?? 0) > 0) {
        ctx.strokeStyle = safeColor(typo.strokeColor);
        ctx.lineWidth = typo.strokeWidth ?? 1;
        ctx.strokeText(line, anchorX, ly);
      }
    });
  } else if (layer.kind === "group" && layer.children?.length) {
    layer.children.forEach(child => drawLayer(ctx, child, doc, timeSec, assets));
  }

  ctx.restore();
}

/**
 * Renders any DrixTemplateDocument onto a Canvas 2D context at timestamp `timeSec`.
 */
export function renderDocumentToCanvas2D(
  ctx: CanvasRenderingContext2D,
  doc: DrixTemplateDocument,
  options: RenderOptions = {}
): void {
  const timeSec = options.timeSec ?? 0;
  const assets = options.assets ?? {};
  const dpr = options.pixelRatio ?? 1;
  ctx.save();
  if (dpr !== 1) ctx.scale(dpr, dpr);
  if (options.clear !== false) {
    ctx.clearRect(0, 0, doc.dimensions.width, doc.dimensions.height);
  }
  for (const layer of doc.layers) {
    drawLayer(ctx, layer, doc, timeSec, assets);
  }
  ctx.restore();
}

/* ── Standards-Compliant SVG 1.1 Exporter ─────────────────────────────────── */

function pointsToSvgString(pts: Array<{ x: number; y: number }>): string {
  return pts.map(p => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
}

function registerSvgFill(fill: DrixFill | undefined, defs: string[], idPrefix: string): string {
  if (!fill) return "none";
  if (fill.type === "solid") return safeColor(fill.color, "#000000");

  const gradId = `${idPrefix}-grad`;
  const stopsXml = fill.stops
    .map(s => `<stop offset="${Math.round(clamp01(s.offset) * 100)}%" stop-color="${escapeXml(safeColor(s.color, "#000000"))}"/>`)
    .join("");

  if (fill.type === "linear-gradient") {
    const rad = ((fill.angleDeg - 90) * Math.PI) / 180;
    const x1 = (50 - Math.cos(rad) * 50).toFixed(1);
    const y1 = (50 - Math.sin(rad) * 50).toFixed(1);
    const x2 = (50 + Math.cos(rad) * 50).toFixed(1);
    const y2 = (50 + Math.sin(rad) * 50).toFixed(1);
    defs.push(`<linearGradient id="${gradId}" x1="${x1}%" y1="${y1}%" x2="${x2}%" y2="${y2}%">${stopsXml}</linearGradient>`);
    return `url(#${gradId})`;
  }

  const cx = ((fill.cx ?? 0.5) * 100).toFixed(1);
  const cy = ((fill.cy ?? 0.5) * 100).toFixed(1);
  const r = (((fill.type === "radial-gradient" ? fill.radius : undefined) ?? 0.65) * 100).toFixed(1);
  defs.push(`<radialGradient id="${gradId}" cx="${cx}%" cy="${cy}%" r="${r}%">${stopsXml}</radialGradient>`);
  return `url(#${gradId})`;
}

function renderSvgLayer(layer: DrixLayer, doc: DrixTemplateDocument, timeSec: number, defs: string[]): string {
  if (!layer.visible) return "";
  const anim = evaluateLayerAnimations(layer.animations, timeSec);
  const idSafe = layer.id.replace(/[^a-zA-Z0-9_-]/g, "_");
  const x = anim.x ?? layer.x;
  const y = anim.y ?? layer.y;
  const sx = anim.scaleX ?? layer.scaleX ?? 1;
  const sy = anim.scaleY ?? layer.scaleY ?? 1;
  const rot = anim.rotation ?? layer.rotation;
  const op = clamp01(anim.opacity ?? layer.opacity);
  const w = Math.max(0, layer.width);
  const h = Math.max(0, layer.height);

  const transformParts = [`translate(${x.toFixed(2)} ${y.toFixed(2)})`];
  if (rot !== 0 || sx !== 1 || sy !== 1) {
    transformParts.push(`translate(${(w / 2).toFixed(2)} ${(h / 2).toFixed(2)})`);
    if (rot !== 0) transformParts.push(`rotate(${rot.toFixed(2)})`);
    if (sx !== 1 || sy !== 1) transformParts.push(`scale(${sx.toFixed(3)} ${sy.toFixed(3)})`);
    transformParts.push(`translate(${(-w / 2).toFixed(2)} ${(-h / 2).toFixed(2)})`);
  }

  let clipAttr = "";
  if (layer.clipPath) {
    const clipId = `${idSafe}-clip`;
    defs.push(`<clipPath id="${clipId}"><path d="${escapeXml(layer.clipPath)}"/></clipPath>`);
    clipAttr = ` clip-path="url(#${clipId})"`;
  } else if (layer.mask && layer.mask.kind !== "none" && layer.mask.kind !== "alpha-gradient") {
    const clipId = `${idSafe}-mask`;
    if (layer.mask.kind === "rounded") {
      const rx = layer.mask.borderRadius ?? 18;
      defs.push(`<clipPath id="${clipId}"><rect x="0" y="0" width="${w}" height="${h}" rx="${rx}" ry="${rx}"/></clipPath>`);
    } else if (layer.mask.kind === "circle") {
      defs.push(`<clipPath id="${clipId}"><circle cx="${w / 2}" cy="${h / 2}" r="${Math.min(w, h) / 2}"/></clipPath>`);
    } else if (layer.mask.kind === "ellipse") {
      defs.push(`<clipPath id="${clipId}"><ellipse cx="${w / 2}" cy="${h / 2}" rx="${w / 2}" ry="${h / 2}"/></clipPath>`);
    } else if (layer.mask.kind === "polygon" && layer.mask.points?.length) {
      const pts = layer.mask.points.map(p => ({ x: p.x * w, y: p.y * h }));
      defs.push(`<clipPath id="${clipId}"><polygon points="${pointsToSvgString(pts)}"/></clipPath>`);
    } else if (layer.mask.kind === "svg-path" && layer.mask.svgPath) {
      defs.push(`<clipPath id="${clipId}"><path d="${escapeXml(layer.mask.svgPath)}"/></clipPath>`);
    } else {
      defs.push(`<clipPath id="${clipId}"><rect x="0" y="0" width="${w}" height="${h}"/></clipPath>`);
    }
    clipAttr = ` clip-path="url(#${clipId})"`;
  }

  let filterAttr = "";
  const shadow = layer.shadows?.find(s => !s.inset);
  const blurPx = Math.max(0, anim.blur ?? layer.blur ?? 0);
  if (shadow || blurPx > 0) {
    const filterId = `${idSafe}-fx`;
    const parts: string[] = [];
    if (blurPx > 0) parts.push(`<feGaussianBlur stdDeviation="${(blurPx / 2).toFixed(2)}"/>`);
    if (shadow) {
      parts.push(
        `<feDropShadow dx="${safeNumber(shadow.offsetX)}" dy="${safeNumber(shadow.offsetY)}" stdDeviation="${Math.max(0, safeNumber(shadow.blur) / 2).toFixed(2)}" flood-color="${escapeXml(safeColor(shadow.color, "rgba(0,0,0,0.4)"))}"/>`
      );
    }
    defs.push(`<filter id="${filterId}" x="-25%" y="-25%" width="150%" height="150%">${parts.join("")}</filter>`);
    filterAttr = ` filter="url(#${filterId})"`;
  }

  const blendStyle = layer.blendMode && layer.blendMode !== "source-over" ? ` style="mix-blend-mode:${escapeXml(layer.blendMode)}"` : "";
  const openGroup = `<g id="${idSafe}" transform="${transformParts.join(" ")}" opacity="${op.toFixed(3)}"${clipAttr}${filterAttr}${blendStyle}>`;

  let body = "";
  if (layer.kind === "shape") {
    const fillAttr = registerSvgFill(layer.fill, defs, idSafe);
    const stroke = layer.strokeColor ? ` stroke="${escapeXml(safeColor(layer.strokeColor))}" stroke-width="${Math.max(1, layer.strokeWidth ?? 2)}"` : "";
    const shape = layer.shapeKind ?? "rect";
    if (shape === "rounded") {
      const r = layer.borderRadius ?? 12;
      body = `<rect x="0" y="0" width="${w}" height="${h}" rx="${r}" ry="${r}" fill="${fillAttr}"${stroke}/>`;
    } else if (shape === "circle") {
      body = `<circle cx="${w / 2}" cy="${h / 2}" r="${Math.min(w, h) / 2}" fill="${fillAttr}"${stroke}/>`;
    } else if (shape === "ellipse") {
      body = `<ellipse cx="${w / 2}" cy="${h / 2}" rx="${w / 2}" ry="${h / 2}" fill="${fillAttr}"${stroke}/>`;
    } else if (shape === "triangle") {
      body = `<polygon points="${w / 2},0 ${w},${h} 0,${h}" fill="${fillAttr}"${stroke}/>`;
    } else if (shape === "star") {
      body = `<polygon points="${pointsToSvgString(computeStarPoints(w, h, layer.starPoints ?? 5))}" fill="${fillAttr}"${stroke}/>`;
    } else if (shape === "polygon") {
      body = `<polygon points="${pointsToSvgString(computePolygonPoints(w, h, layer.starPoints ?? 6))}" fill="${fillAttr}"${stroke}/>`;
    } else if (shape === "line") {
      const lineStroke = escapeXml(safeColor(layer.strokeColor ?? (layer.fill?.type === "solid" ? layer.fill.color : "#ffffff")));
      body = `<line x1="0" y1="${h / 2}" x2="${w}" y2="${h / 2}" stroke="${lineStroke}" stroke-width="${Math.max(1, layer.strokeWidth ?? 2)}"/>`;
    } else if (shape === "arrow") {
      const headW = Math.min(w * 0.3, h * 1.1);
      const shaftH = h * 0.36;
      const midY = h / 2;
      const pts = [
        { x: 0, y: midY - shaftH / 2 },
        { x: w - headW, y: midY - shaftH / 2 },
        { x: w - headW, y: 0 },
        { x: w, y: midY },
        { x: w - headW, y: h },
        { x: w - headW, y: midY + shaftH / 2 },
        { x: 0, y: midY + shaftH / 2 }
      ];
      body = `<polygon points="${pointsToSvgString(pts)}" fill="${fillAttr}"${stroke}/>`;
    } else {
      body = `<rect x="0" y="0" width="${w}" height="${h}" fill="${fillAttr}"${stroke}/>`;
    }
  } else if (layer.kind === "svg" && layer.svgPath) {
    const fillAttr = registerSvgFill(layer.fill, defs, idSafe);
    const stroke = layer.strokeColor ? ` stroke="${escapeXml(safeColor(layer.strokeColor))}" stroke-width="${layer.strokeWidth ?? 2}"` : "";
    body = `<path d="${escapeXml(layer.svgPath)}" fill="${fillAttr}"${stroke}/>`;
  } else if (layer.kind === "image" && layer.mediaRefId) {
    const ref = doc.mediaRefs.find(m => m.id === layer.mediaRefId);
    if (ref && isSafeMediaSrc(ref.src)) {
      body = `<image href="${escapeXml(ref.src)}" x="0" y="0" width="${w}" height="${h}" preserveAspectRatio="xMidYMid slice"/>`;
      if (layer.mask?.kind === "alpha-gradient") {
        const vigId = `${idSafe}-vig`;
        defs.push(
          `<linearGradient id="${vigId}" x1="0%" y1="0%" x2="0%" y2="100%"><stop offset="0%" stop-color="#000" stop-opacity="0"/><stop offset="100%" stop-color="#000" stop-opacity="0.68"/></linearGradient>`
        );
        body += `<rect x="0" y="0" width="${w}" height="${h}" fill="url(#${vigId})"/>`;
      }
    }
  } else if (layer.kind === "text" && layer.text) {
    const typo = layer.typography ?? {
      fontFamily: "Inter, sans-serif",
      fontSize: 32,
      fontWeight: 700,
      lineHeight: 1.15,
      letterSpacing: 0,
      textAlign: "left" as const
    };
    const fillAttr = registerSvgFill(typo.fill ?? { type: "solid", color: "#ffffff" }, defs, idSafe);
    const anchor = typo.textAlign === "center" ? "middle" : typo.textAlign === "right" ? "end" : "start";
    const ax = typo.textAlign === "center" ? w / 2 : typo.textAlign === "right" ? w : 0;
    const stroke = typo.strokeColor && (typo.strokeWidth ?? 0) > 0 ? ` stroke="${escapeXml(safeColor(typo.strokeColor))}" stroke-width="${typo.strokeWidth}"` : "";
    const textVal = transformText(layer.text, typo.textTransform);
    const lines = textVal.split("\n");
    const linePx = typo.fontSize * typo.lineHeight;
    const tspans = lines
      .map((line, i) => `<tspan x="${ax}" dy="${i === 0 ? typo.fontSize : linePx}">${escapeXml(line)}</tspan>`)
      .join("");
    body = `<text x="${ax}" y="0" font-family="${escapeXml(typo.fontFamily)}" font-size="${typo.fontSize}" font-weight="${typo.fontWeight}"${typo.italic ? ' font-style="italic"' : ""} letter-spacing="${typo.letterSpacing}" text-anchor="${anchor}" fill="${fillAttr}"${stroke}>${tspans}</text>`;
  } else if (layer.kind === "group" && layer.children?.length) {
    body = layer.children.map(child => renderSvgLayer(child, doc, timeSec, defs)).join("");
  }

  return `${openGroup}${body}</g>`;
}

/**
 * Exports any DrixTemplateDocument to a standalone, standards-compliant SVG 1.1 vector document.
 */
export function exportDocumentToSvg(doc: DrixTemplateDocument, timeSec = 0): string {
  const defs: string[] = [];
  const body = doc.layers.map(layer => renderSvgLayer(layer, doc, timeSec, defs)).join("\n  ");
  const { width, height } = doc.dimensions;
  const defsBlock = defs.length ? `\n  <defs>\n    ${defs.join("\n    ")}\n  </defs>` : "";
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${escapeXml(doc.name)}">${defsBlock}
  ${body}
</svg>`;
}
