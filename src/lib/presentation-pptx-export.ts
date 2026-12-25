import type { PresentationDeck10, PresentationDeckSlide } from "./presentation-decks-220";

function normalizeHex(color: string | undefined | null, fallback = "14141F"): string {
  if (!color) return fallback;
  const s = color.trim();
  const hexMatch = s.match(/#([0-9a-fA-F]{3,8})/);
  if (hexMatch) {
    const h = hexMatch[1];
    if (h.length === 3) {
      return `${h[0]}${h[0]}${h[1]}${h[1]}${h[2]}${h[2]}`.toUpperCase();
    }
    if (h.length >= 6) return h.slice(0, 6).toUpperCase();
  }
  const rgbMatch = s.match(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i);
  if (rgbMatch) {
    return [rgbMatch[1], rgbMatch[2], rgbMatch[3]]
      .map(n => Math.max(0, Math.min(255, Number(n))).toString(16).padStart(2, "0"))
      .join("")
      .toUpperCase();
  }
  return fallback;
}

/**
 * Exports any of the 22 editable 10-slide HTML presentation decks to a real native
 * widescreen PowerPoint (.pptx) file using pptxgenjs, preserving exact background,
 * positioned shapes, fonts, colors, weights, alignments and live user edits.
 */
export async function exportHtmlDeckToPptx(
  deck: PresentationDeck10,
  slidesOverride?: PresentationDeckSlide[]
): Promise<string> {
  const { default: PptxGenJS } = await import("pptxgenjs");
  const pptx = new PptxGenJS();
  pptx.layout = "LAYOUT_WIDE"; // 13.333 x 7.5 in
  pptx.title = deck.name;
  pptx.author = "DRIX STUDIO";

  const W = 13.333;
  const H = 7.5;
  const slides = slidesOverride ?? deck.slides;

  // Off-screen measurement host matching 1280×720 16:9 aspect ratio so cqw computes accurately
  const host = document.createElement("div");
  host.style.cssText =
    "position:fixed;left:-10000px;top:0;width:1280px;height:720px;visibility:hidden;pointer-events:none;";
  const styleEl = document.createElement("style");
  styleEl.textContent =
    ".s{position:relative;width:1280px;height:720px;overflow:hidden;container-type:inline-size}.s>div{position:absolute;box-sizing:border-box}";
  host.appendChild(styleEl);
  document.body.appendChild(host);

  try {
    for (const sl of slides) {
      const slideHost = document.createElement("div");
      slideHost.innerHTML = sl.html;
      host.appendChild(slideHost);
      const root = (slideHost.querySelector(".s") as HTMLElement | null) ?? slideHost;
      const rootRect = root.getBoundingClientRect();
      const csRoot = getComputedStyle(root);

      const pSlide = pptx.addSlide();
      pSlide.background = {
        color: normalizeHex(root.style.background || csRoot.backgroundColor, normalizeHex(deck.bg, "14141F"))
      };

      const children = Array.from(root.querySelectorAll("div, span, p, h1, h2, h3, h4"));
      for (const el of children) {
        const htmlEl = el as HTMLElement;
        if (htmlEl.closest("span") && htmlEl.tagName !== "SPAN") continue;
        // Skip wrapper nodes that contain child divs
        if (htmlEl.tagName === "DIV" && htmlEl.querySelector("div")) continue;

        const rect = htmlEl.getBoundingClientRect();
        if (rect.width < 2 || rect.height < 2) continue;

        const x = Math.max(-0.5, ((rect.left - rootRect.left) / Math.max(1, rootRect.width)) * W);
        const y = Math.max(-0.5, ((rect.top - rootRect.top) / Math.max(1, rootRect.height)) * H);
        const w = Math.min(W + 1, (rect.width / Math.max(1, rootRect.width)) * W);
        const h = Math.min(H + 1, (rect.height / Math.max(1, rootRect.height)) * H);

        const cs = getComputedStyle(htmlEl);
        const text = (htmlEl.innerText || "").trim();

        // Draw filled box if background is opaque/visible
        const bgColor = cs.backgroundColor;
        const isTransparentBg =
          !bgColor || bgColor === "transparent" || bgColor === "rgba(0, 0, 0, 0)" || /rgba\([^)]*,\s*0\)/.test(bgColor);
        if (!isTransparentBg && htmlEl.tagName === "DIV") {
          const borderW = parseFloat(cs.borderTopWidth || "0");
          const brPx = parseFloat(cs.borderTopLeftRadius || "0");
          pSlide.addShape(brPx > 14 ? pptx.ShapeType.roundRect : pptx.ShapeType.rect, {
            x,
            y,
            w,
            h,
            fill: { color: normalizeHex(bgColor, "FFFFFF") },
            line: borderW >= 1 ? { color: normalizeHex(cs.borderTopColor, "111111"), pt: Math.max(0.75, borderW * 0.5) } : { color: normalizeHex(bgColor, "FFFFFF"), transparency: 100 }
          });
        } else if (htmlEl.tagName === "DIV" && parseFloat(cs.borderTopWidth || "0") >= 1 && !text) {
          pSlide.addShape(pptx.ShapeType.rect, {
            x,
            y,
            w,
            h,
            fill: { color: "FFFFFF", transparency: 100 },
            line: { color: normalizeHex(cs.borderTopColor, "FFFFFF"), pt: Math.max(0.75, parseFloat(cs.borderTopWidth) * 0.5) }
          });
        }

        if (text && (htmlEl.children.length === 0 || htmlEl.querySelector("br") || htmlEl.querySelector("span"))) {
          // Avoid duplicating text already rendered by a parent
          if (htmlEl.tagName === "SPAN" && htmlEl.parentElement && htmlEl.parentElement !== root && (htmlEl.parentElement.innerText || "").trim() === text) {
            continue;
          }
          const fontPx = parseFloat(cs.fontSize || "24");
          const fontPt = Math.max(8, Math.min(180, Math.round((fontPx / 1280) * 960 * 0.72)));
          const fontFamily = (cs.fontFamily || "Inter").split(",")[0].replace(/['"]/g, "").trim() || "Arial";
          const bold = Number(cs.fontWeight) >= 600 || cs.fontWeight === "bold";
          const alignRaw = cs.textAlign;
          const align: "left" | "center" | "right" =
            alignRaw === "center" ? "center" : alignRaw === "right" ? "right" : "left";

          pSlide.addText(text, {
            x,
            y,
            w: Math.max(0.3, w + 0.08),
            h: Math.max(0.25, h + 0.06),
            fontFace: fontFamily,
            fontSize: fontPt,
            color: normalizeHex(cs.color, "FFFFFF"),
            bold,
            align,
            valign: "top",
            margin: 0
          });
        }
      }

      slideHost.remove();
    }
  } finally {
    host.remove();
  }

  const filename = `${deck.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-10-slides.pptx`;
  await pptx.writeFile({ fileName: filename });
  return filename;
}
