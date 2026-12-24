import { NextResponse } from "next/server";
import path from "node:path";
import fs from "node:fs/promises";
import { createClient } from "@/lib/supabase/server";
import { getSlideTheme, validateSlideDeck, type SlideDeck } from "@/lib/slides-engine";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const stripHash = (hex: string) => hex.replace(/^#/, "").toUpperCase();

async function loadSafeLocalPhotoDataUri(photoSrc?: string): Promise<string | null> {
  if (!photoSrc || !/^\/templates\/photos\/[a-zA-Z0-9._-]+\.(jpg|jpeg|png|webp)$/.test(photoSrc)) {
    return null;
  }
  const safeBase = path.basename(photoSrc);
  const fullPath = path.join(process.cwd(), "public", "templates", "photos", safeBase);
  try {
    const data = await fs.readFile(fullPath);
    const ext = path.extname(safeBase).toLowerCase().replace(".", "");
    const mime = ext === "png" ? "image/png" : ext === "webp" ? "image/webp" : "image/jpeg";
    return `data:${mime};base64,${data.toString("base64")}`;
  } catch {
    return null;
  }
}

async function buildPptxBuffer(deck: SlideDeck): Promise<Buffer> {
  const PptxGenMod = await import("pptxgenjs");
  type PptxConstructor = new () => {
    layout: string;
    title: string;
    author: string;
    subject: string;
    company: string;
    ShapeType: { rect: string; ellipse: string };
    addSlide: () => {
      background: { color: string };
      addNotes: (text: string) => void;
      addShape: (type: string, opts: Record<string, unknown>) => void;
      addText: (text: unknown, opts: Record<string, unknown>) => void;
      addTable: (rows: unknown, opts: Record<string, unknown>) => void;
      addImage: (opts: Record<string, unknown>) => void;
    };
    write: (opts: { outputType: "nodebuffer" }) => Promise<Buffer>;
  };
  const PptxGenJS = (
    (PptxGenMod as { default?: unknown }).default ?? PptxGenMod
  ) as unknown as PptxConstructor;
  const pptx = new PptxGenJS();
  const theme = getSlideTheme(deck.themeId);
  const coverPhotoData = await loadSafeLocalPhotoDataUri(deck.coverPhotoSrc || deck.slides[0]?.photoSrc);

  pptx.layout = "LAYOUT_WIDE";
  pptx.title = deck.name;
  pptx.author = deck.author || "DRIX Studio";
  pptx.subject = deck.category;
  pptx.company = "DRIX Studio";

  const bg = stripHash(theme.background);
  const surf = stripHash(theme.surface);
  const fg = stripHash(theme.foreground);
  const mut = stripHash(theme.muted);
  const acc = stripHash(theme.accent);
  const brd = stripHash(theme.border);
  const hFont = theme.pptxHeadingFont;
  const bFont = theme.pptxBodyFont;
  const coverStyle = deck.coverVariant ?? theme.defaultCover;

  const W = 13.333;
  const H = 7.5;
  const padX = 0.78;

  deck.slides.forEach((slide, idx) => {
    const s = pptx.addSlide();
    s.background = { color: slide.layout === "section" ? acc : bg };
    if (slide.notes?.trim()) s.addNotes(slide.notes.trim());

    const isSection = slide.layout === "section";
    const slideFg = isSection ? "FFFFFF" : fg;
    const slideMut = isSection ? "F2F2F2" : mut;

    if (slide.layout !== "title" && !isSection) {
      s.addShape(pptx.ShapeType.rect, { x: padX, y: 0.42, w: 0.42, h: 0.055, fill: { color: acc }, line: { type: "none" } });
      s.addText((slide.kicker || "").toUpperCase(), { x: padX + 0.56, y: 0.28, w: 8.5, h: 0.34, fontFace: bFont, fontSize: 10, bold: true, color: mut, charSpacing: 1.5 });
      s.addText(`${String(idx + 1).padStart(2, "0")} / ${String(deck.slides.length).padStart(2, "0")}`, { x: W - padX - 1.5, y: 0.28, w: 1.5, h: 0.34, fontFace: bFont, fontSize: 10, bold: true, color: mut, align: "right" });
      s.addShape(pptx.ShapeType.rect, { x: padX, y: 0.72, w: W - padX * 2, h: 0.015, fill: { color: brd }, line: { type: "none" } });
    }

    if (slide.layout === "title") {
      if (coverStyle === "centered-editorial") {
        if (coverPhotoData) {
          s.addImage({ data: coverPhotoData, x: 0, y: 0, w: W, h: H * 0.44, sizing: { type: "cover", w: W, h: H * 0.44 } });
          s.addText((slide.kicker || deck.category).toUpperCase(), { x: 1.2, y: 3.65, w: W - 2.4, h: 0.36, fontFace: bFont, fontSize: 10.5, bold: true, color: acc, align: "center", charSpacing: 2.5 });
          s.addText(slide.title, { x: 1.0, y: 4.1, w: W - 2.0, h: 1.4, fontFace: hFont, fontSize: 44, bold: true, color: fg, align: "center", valign: "middle" });
          s.addText(slide.subtitle || "", { x: 1.8, y: 5.55, w: W - 3.6, h: 0.65, fontFace: bFont, fontSize: 16, color: mut, align: "center" });
          s.addText(`${deck.author.toUpperCase()}  ·  ${deck.category.toUpperCase()}`, { x: 1.2, y: 6.55, w: W - 2.4, h: 0.3, fontFace: bFont, fontSize: 9.5, color: mut, align: "center", charSpacing: 1.8 });
        } else {
          s.addShape(pptx.ShapeType.rect, { x: 0.45, y: 0.42, w: W - 0.9, h: H - 0.84, fill: { color: bg }, line: { color: brd, width: 1.2 } });
          s.addText((slide.kicker || deck.category).toUpperCase(), { x: 1.2, y: 1.85, w: W - 2.4, h: 0.4, fontFace: bFont, fontSize: 11, bold: true, color: acc, align: "center", charSpacing: 2.5 });
          s.addText(slide.title, { x: 1.2, y: 2.45, w: W - 2.4, h: 2.0, fontFace: hFont, fontSize: 50, bold: true, color: fg, align: "center", valign: "middle" });
          s.addShape(pptx.ShapeType.rect, { x: W / 2 - 0.75, y: 4.55, w: 1.5, h: 0.04, fill: { color: acc }, line: { type: "none" } });
          s.addText(slide.subtitle || "", { x: 1.8, y: 4.82, w: W - 3.6, h: 0.8, fontFace: bFont, fontSize: 18, color: mut, align: "center" });
          s.addText(`${deck.author.toUpperCase()}  ·  ${deck.name.toUpperCase()}`, { x: 1.2, y: 6.3, w: W - 2.4, h: 0.35, fontFace: bFont, fontSize: 10, color: mut, align: "center", charSpacing: 1.8 });
        }
      } else if (coverStyle === "split-block") {
        s.addShape(pptx.ShapeType.rect, { x: W * 0.58, y: 0, w: W * 0.42, h: H, fill: { color: acc }, line: { type: "none" } });
        if (coverPhotoData) {
          s.addImage({ data: coverPhotoData, x: W * 0.58, y: 0, w: W * 0.42, h: H, sizing: { type: "cover", w: W * 0.42, h: H } });
        } else {
          s.addText("01", { x: W * 0.62, y: 2.5, w: W * 0.34, h: 2.2, fontFace: hFont, fontSize: 82, bold: true, color: "FFFFFF", align: "center", transparency: 55 });
        }
        s.addShape(pptx.ShapeType.rect, { x: padX, y: 0.9, w: 0.85, h: 0.07, fill: { color: acc }, line: { type: "none" } });
        s.addText((slide.kicker || deck.category).toUpperCase(), { x: padX, y: 1.2, w: W * 0.48, h: 0.4, fontFace: bFont, fontSize: 11, bold: true, color: acc, charSpacing: 2 });
        s.addText(slide.title, { x: padX, y: 2.1, w: W * 0.48, h: 2.5, fontFace: hFont, fontSize: 42, bold: true, color: fg, valign: "middle" });
        s.addText(slide.subtitle || "", { x: padX, y: 4.75, w: W * 0.46, h: 1.0, fontFace: bFont, fontSize: 16, color: mut });
        s.addShape(pptx.ShapeType.rect, { x: padX, y: 6.18, w: W * 0.46, h: 0.015, fill: { color: brd }, line: { type: "none" } });
        s.addText(`${deck.author}  ·  ${deck.category}`, { x: padX, y: 6.35, w: W * 0.46, h: 0.35, fontFace: bFont, fontSize: 10.5, bold: true, color: mut });
      } else if (coverStyle === "oversized-index") {
        if (coverPhotoData) {
          s.addImage({ data: coverPhotoData, x: W - padX - 4.9, y: 0.72, w: 4.9, h: 3.1, sizing: { type: "cover", w: 4.9, h: 3.1 } });
        }
        s.addText("01", { x: padX - 0.1, y: -0.25, w: 4.5, h: 3.1, fontFace: hFont, fontSize: 175, bold: true, color: fg, transparency: 90 });
        s.addShape(pptx.ShapeType.rect, { x: padX, y: 0.75, w: 1.1, h: 0.075, fill: { color: acc }, line: { type: "none" } });
        s.addText((slide.kicker || deck.category).toUpperCase(), { x: padX, y: 1.08, w: 6.2, h: 0.38, fontFace: bFont, fontSize: 11, bold: true, color: acc, charSpacing: 2.2 });
        s.addText(slide.title, { x: padX, y: 3.45, w: 11.4, h: 1.8, fontFace: hFont, fontSize: 48, bold: true, color: fg, valign: "bottom" });
        s.addShape(pptx.ShapeType.rect, { x: padX, y: 5.45, w: W - padX * 2, h: 0.02, fill: { color: brd }, line: { type: "none" } });
        s.addText(slide.subtitle || "", { x: padX, y: 5.68, w: 7.8, h: 0.8, fontFace: bFont, fontSize: 17, color: mut });
        s.addText(deck.author, { x: W - padX - 3.6, y: 5.75, w: 3.6, h: 0.4, fontFace: bFont, fontSize: 11, bold: true, color: fg, align: "right" });
      } else if (coverStyle === "bold-poster") {
        if (coverPhotoData) {
          s.addImage({ data: coverPhotoData, x: 0, y: 0, w: W, h: H, sizing: { type: "cover", w: W, h: H } });
          s.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: W, h: H, fill: { color: theme.dark ? "0A0A0C" : "F4F1EA", transparency: theme.dark ? 32 : 25 }, line: { type: "none" } });
        }
        s.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: W, h: 0.22, fill: { color: acc }, line: { type: "none" } });
        s.addText((slide.kicker || deck.category).toUpperCase(), { x: padX, y: 1.0, w: 9, h: 0.4, fontFace: bFont, fontSize: 12, bold: true, color: acc, charSpacing: 2.5 });
        s.addText(slide.title.toUpperCase(), { x: padX, y: 1.75, w: W - padX * 2, h: 2.9, fontFace: hFont, fontSize: 52, bold: true, color: theme.dark ? "FFFFFF" : fg, valign: "middle" });
        s.addShape(pptx.ShapeType.rect, { x: padX, y: 5.15, w: W - padX * 2, h: 0.05, fill: { color: acc }, line: { type: "none" } });
        s.addText(slide.subtitle || "", { x: padX, y: 5.45, w: 8.6, h: 0.8, fontFace: bFont, fontSize: 17, color: theme.dark ? "E5E5E5" : mut });
        s.addText(deck.author.toUpperCase(), { x: W - padX - 3.2, y: 5.5, w: 3.2, h: 0.4, fontFace: bFont, fontSize: 11, bold: true, color: acc, align: "right" });
      } else {
        s.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: 0.24, h: H, fill: { color: acc }, line: { type: "none" } });
        if (coverPhotoData) {
          s.addImage({ data: coverPhotoData, x: W * 0.66, y: 0, w: W * 0.34, h: H, sizing: { type: "cover", w: W * 0.34, h: H } });
        }
        const textW = coverPhotoData ? 7.4 : 10.6;
        s.addText((slide.kicker || deck.category).toUpperCase(), { x: padX + 0.15, y: 1.55, w: textW, h: 0.4, fontFace: bFont, fontSize: 11.5, bold: true, color: acc, charSpacing: 2.2 });
        s.addText(slide.title, { x: padX + 0.15, y: 2.1, w: textW, h: 2.3, fontFace: hFont, fontSize: 44, bold: true, color: fg, valign: "middle" });
        s.addText(slide.subtitle || "", { x: padX + 0.15, y: 4.5, w: textW, h: 0.9, fontFace: bFont, fontSize: 18, color: mut });
        s.addShape(pptx.ShapeType.rect, { x: padX + 0.15, y: 6.18, w: textW, h: 0.02, fill: { color: brd }, line: { type: "none" } });
        s.addText(`${deck.author}  ·  ${deck.category}`, { x: padX + 0.15, y: 6.36, w: textW, h: 0.4, fontFace: bFont, fontSize: 10.5, bold: true, color: mut });
      }
    } else if (isSection) {
      if (coverPhotoData) {
        s.addImage({ data: coverPhotoData, x: 0, y: 0, w: W * 0.42, h: H, sizing: { type: "cover", w: W * 0.42, h: H } });
        s.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: W * 0.42, h: H, fill: { color: acc, transparency: 65 }, line: { type: "none" } });
      }
      const sx = coverPhotoData ? W * 0.47 : padX;
      s.addText(String(idx + 1).padStart(2, "0"), { x: sx, y: 1.35, w: 5, h: 1.5, fontFace: hFont, fontSize: 82, bold: true, color: "FFFFFF", transparency: 65 });
      s.addText((slide.kicker || "SECTION").toUpperCase(), { x: sx, y: 3.1, w: 6.2, h: 0.4, fontFace: bFont, fontSize: 12, bold: true, color: slideMut, charSpacing: 2.4 });
      s.addText(slide.title, { x: sx, y: 3.55, w: W - sx - padX, h: 1.5, fontFace: hFont, fontSize: 40, bold: true, color: slideFg });
      s.addText(slide.subtitle || "", { x: sx, y: 5.05, w: W - sx - padX, h: 0.8, fontFace: bFont, fontSize: 16, color: slideMut });
    } else if (slide.layout === "agenda") {
      s.addText(slide.title, { x: padX, y: 1.35, w: 4.5, h: 2.2, fontFace: hFont, fontSize: 34, bold: true, color: fg });
      if (slide.subtitle) s.addText(slide.subtitle, { x: padX, y: 3.65, w: 4.4, h: 0.9, fontFace: bFont, fontSize: 14, color: mut });
      s.addShape(pptx.ShapeType.rect, { x: 5.55, y: 1.2, w: 0.015, h: 5.1, fill: { color: brd }, line: { type: "none" } });
      (slide.bullets ?? []).slice(0, 6).forEach((item, i) => {
        const y = 1.45 + i * 0.88;
        s.addText(`0${i + 1}`, { x: 5.95, y, w: 0.75, h: 0.56, fontFace: hFont, fontSize: 19, bold: true, color: acc });
        s.addText(item, { x: 6.75, y, w: 5.8, h: 0.56, fontFace: bFont, fontSize: 18, color: fg });
        s.addShape(pptx.ShapeType.rect, { x: 5.95, y: y + 0.68, w: 6.6, h: 0.015, fill: { color: brd }, line: { type: "none" } });
      });
    } else if (slide.layout === "metrics") {
      s.addText(slide.title, { x: padX, y: 0.95, w: 11.4, h: 0.85, fontFace: hFont, fontSize: 34, bold: true, color: fg });
      if (slide.subtitle) s.addText(slide.subtitle, { x: padX, y: 1.72, w: 10.4, h: 0.45, fontFace: bFont, fontSize: 14, color: mut });
      s.addShape(pptx.ShapeType.rect, { x: padX, y: 2.35, w: W - padX * 2, h: 0.02, fill: { color: brd }, line: { type: "none" } });
      const metrics = (slide.metrics ?? []).slice(0, 4);
      const gap = 0.34;
      const cw = (W - padX * 2 - gap * (Math.max(1, metrics.length) - 1)) / Math.max(1, metrics.length);
      const barPcts = [0.92, 0.78, 0.66, 0.84];
      metrics.forEach((m, i) => {
        const x = padX + i * (cw + gap);
        s.addText(m.value, { x, y: 2.8, w: cw, h: 1.0, fontFace: hFont, fontSize: 40, bold: true, color: i === 0 ? acc : fg });
        s.addText(m.label, { x, y: 3.9, w: cw, h: 0.65, fontFace: bFont, fontSize: 14.5, bold: true, color: fg });
        s.addShape(pptx.ShapeType.rect, { x, y: 4.85, w: cw - 0.15, h: 0.08, fill: { color: brd }, line: { type: "none" } });
        s.addShape(pptx.ShapeType.rect, { x, y: 4.85, w: (cw - 0.15) * barPcts[i % 4], h: 0.08, fill: { color: i === 0 ? acc : fg }, line: { type: "none" } });
        if (m.delta) s.addText(m.delta, { x, y: 5.08, w: cw, h: 0.35, fontFace: bFont, fontSize: 11, color: mut });
        if (i < metrics.length - 1) s.addShape(pptx.ShapeType.rect, { x: x + cw + gap / 2, y: 2.75, w: 0.012, h: 2.8, fill: { color: brd }, line: { type: "none" } });
      });
      s.addShape(pptx.ShapeType.rect, { x: padX, y: 5.95, w: W - padX * 2, h: 0.5, fill: { color: surf }, line: { color: brd, width: 0.75 } });
      s.addText(`SOURCE · ${deck.author.toUpperCase()}`, { x: padX + 0.25, y: 6.06, w: 7, h: 0.28, fontFace: bFont, fontSize: 10, color: mut });
    } else if (slide.layout === "comparison") {
      s.addText(slide.title, { x: padX, y: 0.95, w: 11.4, h: 0.85, fontFace: hFont, fontSize: 34, bold: true, color: fg });
      s.addShape(pptx.ShapeType.rect, { x: padX, y: 1.92, w: W - padX * 2, h: 0.02, fill: { color: brd }, line: { type: "none" } });
      const colW = (W - padX * 2) / 2;
      for (const [colIdx, num, heading, list] of [
        [0, "01", slide.leftHeading || "Current", slide.leftItems ?? []],
        [1, "02", slide.rightHeading || "Target", slide.rightItems ?? []]
      ] as const) {
        const x = padX + colIdx * colW;
        if (colIdx === 1) s.addShape(pptx.ShapeType.rect, { x, y: 2.0, w: colW, h: 4.35, fill: { color: surf }, line: { type: "none" } });
        s.addText(heading.toUpperCase(), { x: x + (colIdx === 1 ? 0.35 : 0), y: 2.35, w: colW - 1.2, h: 0.4, fontFace: bFont, fontSize: 12, bold: true, color: colIdx === 1 ? acc : mut, charSpacing: 1.8 });
        s.addText(num, { x: x + colW - 1.15, y: 2.15, w: 0.85, h: 0.6, fontFace: hFont, fontSize: 32, bold: true, color: colIdx === 1 ? acc : fg, align: "right", transparency: 78 });
        const body = list.map(txt => ({ text: `${colIdx === 1 ? "→" : "—"}  ${txt}`, options: { breakLine: true } }));
        s.addText(body, { x: x + (colIdx === 1 ? 0.35 : 0), y: 3.05, w: colW - 0.65, h: 3.0, fontFace: bFont, fontSize: 16, color: fg, lineSpacingMultiple: 1.6 });
      }
      s.addShape(pptx.ShapeType.rect, { x: padX + colW, y: 2.0, w: 0.015, h: 4.35, fill: { color: brd }, line: { type: "none" } });
    } else if (slide.layout === "timeline") {
      s.addText(slide.title, { x: padX, y: 0.95, w: 11.4, h: 0.85, fontFace: hFont, fontSize: 34, bold: true, color: fg });
      const stages = (slide.bullets ?? []).slice(0, 4);
      s.addShape(pptx.ShapeType.rect, { x: padX, y: 3.6, w: W - padX * 2, h: 0.035, fill: { color: brd }, line: { type: "none" } });
      s.addShape(pptx.ShapeType.rect, { x: padX, y: 3.6, w: (W - padX * 2) * 0.25, h: 0.05, fill: { color: acc }, line: { type: "none" } });
      const sw = (W - padX * 2) / Math.max(1, stages.length);
      stages.forEach((st, i) => {
        const x = padX + i * sw;
        s.addShape(pptx.ShapeType.ellipse, { x: x + 0.05, y: 3.4, w: 0.44, h: 0.44, fill: { color: i === 0 ? acc : bg }, line: { color: i === 0 ? acc : fg, width: 1.5 } });
        s.addText(String(i + 1), { x: x + 0.05, y: 3.4, w: 0.44, h: 0.44, fontFace: bFont, fontSize: 11, bold: true, color: i === 0 ? "FFFFFF" : fg, align: "center", valign: "middle" });
        s.addText(`STEP 0${i + 1}`, { x: x + 0.05, y: 2.8, w: sw - 0.25, h: 0.4, fontFace: bFont, fontSize: 11, bold: true, color: i === 0 ? acc : mut });
        s.addText(st, { x: x + 0.05, y: 4.15, w: sw - 0.3, h: 1.6, fontFace: bFont, fontSize: 15.5, bold: true, color: fg });
      });
    } else if (slide.layout === "table") {
      s.addText(slide.title, { x: padX, y: 0.95, w: 11.4, h: 0.85, fontFace: hFont, fontSize: 34, bold: true, color: fg });
      const headers = (slide.tableHeaders ?? ["Item", "Owner", "Target", "Status"]).map(text => ({
        text: text.toUpperCase(),
        options: { bold: true, color: mut, fill: { color: bg }, fontFace: bFont, fontSize: 11 }
      }));
      const rows = (slide.tableRows ?? []).map((r, rIdx) =>
        r.map((cell, cIdx) => ({
          text: cell,
          options: { bold: cIdx === 0, color: fg, fill: { color: rIdx % 2 === 1 ? surf : bg }, fontFace: bFont, fontSize: 13 }
        }))
      );
      s.addShape(pptx.ShapeType.rect, { x: padX, y: 2.1, w: W - padX * 2, h: 0.03, fill: { color: fg }, line: { type: "none" } });
      s.addTable([headers, ...rows], { x: padX, y: 2.16, w: W - padX * 2, rowH: 0.62, border: { type: "solid", pt: 0.5, color: brd }, valign: "middle" });
    } else if (slide.layout === "quote") {
      if (coverPhotoData) {
        s.addImage({ data: coverPhotoData, x: 0, y: 0, w: W * 0.29, h: H, sizing: { type: "cover", w: W * 0.29, h: H } });
      }
      const qx = coverPhotoData ? W * 0.34 : padX;
      s.addText("“", { x: qx, y: 1.35, w: 1.2, h: 1.2, fontFace: "Georgia", fontSize: 92, bold: true, color: acc });
      s.addText(slide.title, { x: qx, y: 2.5, w: W - qx - padX, h: 2.6, fontFace: hFont, fontSize: 36, italic: true, bold: true, color: fg, valign: "middle" });
      s.addShape(pptx.ShapeType.rect, { x: qx, y: 5.35, w: 1.15, h: 0.045, fill: { color: acc }, line: { type: "none" } });
      s.addText((slide.quoteAuthor || slide.subtitle || deck.author).toUpperCase(), { x: qx, y: 5.55, w: W - qx - padX, h: 0.45, fontFace: bFont, fontSize: 12, bold: true, color: mut, charSpacing: 1.5 });
    } else if (slide.layout === "closing") {
      if (coverPhotoData) {
        s.addImage({ data: coverPhotoData, x: 0, y: 0, w: W, h: H, sizing: { type: "cover", w: W, h: H } });
        s.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: W, h: H, fill: { color: theme.dark ? "0A0A0C" : "F4F1EA", transparency: theme.dark ? 22 : 16 }, line: { type: "none" } });
      }
      s.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: W, h: 0.16, fill: { color: acc }, line: { type: "none" } });
      s.addText((slide.kicker || "THANK YOU").toUpperCase(), { x: padX, y: 2.1, w: 9, h: 0.4, fontFace: bFont, fontSize: 12, bold: true, color: acc, charSpacing: 2.2 });
      s.addText(slide.title, { x: padX, y: 2.6, w: 11, h: 1.5, fontFace: hFont, fontSize: 48, bold: true, color: theme.dark ? "FFFFFF" : fg });
      s.addText(slide.subtitle || "", { x: padX, y: 4.15, w: 8.6, h: 0.7, fontFace: bFont, fontSize: 17, color: theme.dark ? "DCDCDC" : mut });
      (slide.bullets ?? []).slice(0, 4).forEach((line, i) => {
        s.addText(line, { x: padX + i * 3.05, y: 5.75, w: 2.9, h: 0.45, fontFace: bFont, fontSize: 12.5, bold: true, color: theme.dark ? "FFFFFF" : fg });
      });
    } else {
      s.addText(slide.title, { x: padX, y: 0.95, w: 7.0, h: 1.1, fontFace: hFont, fontSize: 32, bold: true, color: fg });
      const items = (slide.bullets ?? []).map((t, bi) => ({ text: `0${bi + 1}   ${t}`, options: { breakLine: true } }));
      s.addText(items, { x: padX, y: 2.45, w: 6.8, h: 3.9, fontFace: bFont, fontSize: 16.5, color: fg, lineSpacingMultiple: 1.65 });
      if (coverPhotoData) {
        s.addImage({ data: coverPhotoData, x: 8.05, y: 1.15, w: 4.5, h: 4.05, sizing: { type: "cover", w: 4.5, h: 4.05 } });
        s.addShape(pptx.ShapeType.rect, { x: 8.05, y: 5.2, w: 4.5, h: 1.15, fill: { color: surf }, line: { color: brd, width: 0.75 } });
        s.addText(`PLATE · ${deck.category.toUpperCase()}`, { x: 8.28, y: 5.36, w: 4.0, h: 0.3, fontFace: bFont, fontSize: 9.5, bold: true, color: acc, charSpacing: 1.6 });
        s.addText(slide.notes || slide.subtitle || deck.name, { x: 8.28, y: 5.66, w: 4.0, h: 0.6, fontFace: bFont, fontSize: 11.5, color: mut });
      } else {
        s.addShape(pptx.ShapeType.rect, { x: 8.2, y: 2.25, w: 4.3, h: 3.65, fill: { color: surf }, line: { color: brd, width: 1 } });
        s.addText("KEY FOCUS", { x: 8.5, y: 2.65, w: 3.7, h: 0.35, fontFace: bFont, fontSize: 10, bold: true, color: acc, charSpacing: 1.5 });
        s.addText(slide.notes || slide.subtitle || deck.name, { x: 8.5, y: 3.15, w: 3.7, h: 2.4, fontFace: bFont, fontSize: 14, color: mut });
      }
    }

    if (slide.layout !== "title" && !isSection) {
      s.addShape(pptx.ShapeType.rect, { x: padX, y: H - 0.56, w: W - padX * 2, h: 0.015, fill: { color: brd }, line: { type: "none" } });
      s.addText(deck.name, { x: padX, y: H - 0.48, w: 8, h: 0.32, fontFace: bFont, fontSize: 9.5, color: mut });
      s.addText(deck.author, { x: W - padX - 4, y: H - 0.48, w: 4, h: 0.32, fontFace: bFont, fontSize: 9.5, color: mut, align: "right" });
    }
  });

  return pptx.write({ outputType: "nodebuffer" });
}

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Please sign in to export presentations." }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid presentation payload." }, { status: 400 });
  }

  if (!validateSlideDeck(body)) {
    return NextResponse.json({ error: "This presentation deck is incomplete or invalid." }, { status: 400 });
  }

  try {
    const buffer = await buildPptxBuffer(body);
    const safeName = body.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "drix-presentation";
    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.presentationml.presentation",
        "Content-Disposition": `attachment; filename="${safeName}.pptx"`,
        "Cache-Control": "no-store"
      }
    });
  } catch {
    return NextResponse.json({ error: "We couldn't generate the PowerPoint file right now. Please try again." }, { status: 500 });
  }
}
