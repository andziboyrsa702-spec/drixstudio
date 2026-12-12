export type LiveGraphicAnimation = "none" | "fade" | "slide-up" | "slide-left" | "zoom";
export type LiveGraphicVariant = "lower-third" | "full-screen" | "scoreboard" | "podcast" | "church" | "countdown";
export type LiveGraphicCategory = "Church" | "News" | "Sports" | "Podcast" | "Corporate" | "Events";

export type LiveGraphicTemplate = {
  schemaVersion: 1;
  id: string;
  name: string;
  category: LiveGraphicCategory;
  variant: LiveGraphicVariant;
  eyebrow: string;
  title: string;
  subtitle: string;
  brandLabel: string;
  accent: string;
  background: string;
  foreground: string;
  muted: string;
  showLogo: boolean;
  showEyebrow: boolean;
  showSubtitle: boolean;
  showTicker: boolean;
  tickerText: string;
  titleScale: number;
  titleY: number;
  logoDataUrl?: string;
  fontFamily?: string;
  animation: LiveGraphicAnimation;
  animationDurationMs: number;
};

export type LiveGraphicCommand = {
  active: boolean;
  template: LiveGraphicTemplate;
  changedAt: number;
};

const animations = new Set<LiveGraphicAnimation>(["none", "fade", "slide-up", "slide-left", "zoom"]);
const variants = new Set<LiveGraphicVariant>(["lower-third", "full-screen", "scoreboard", "podcast", "church", "countdown"]);
const categories = new Set<LiveGraphicCategory>(["Church", "News", "Sports", "Podcast", "Corporate", "Events"]);
const hex = /^#[0-9a-f]{6}$/i;

export function validateLiveGraphicTemplate(value: unknown): value is LiveGraphicTemplate {
  if (!value || typeof value !== "object") return false;
  const item = value as Record<string, unknown>;
  const strings = ["id", "name", "eyebrow", "title", "subtitle", "brandLabel", "accent", "background", "foreground", "muted"];
  if (item.schemaVersion !== 1 || strings.some(key => typeof item[key] !== "string")) return false;
  if (!variants.has(item.variant as LiveGraphicVariant) || !categories.has(item.category as LiveGraphicCategory)) return false;
  if (!animations.has(item.animation as LiveGraphicAnimation)) return false;
  if (![item.accent, item.background, item.foreground, item.muted].every(color => typeof color === "string" && hex.test(color))) return false;
  if (typeof item.showLogo !== "boolean" || typeof item.showEyebrow !== "boolean" || typeof item.showSubtitle !== "boolean" || typeof item.showTicker !== "boolean") return false;
  if (typeof item.tickerText !== "string" || item.tickerText.length > 240) return false;
  if (typeof item.titleScale !== "number" || item.titleScale < 50 || item.titleScale > 150) return false;
  if (typeof item.titleY !== "number" || item.titleY < 250 || item.titleY > 950) return false;
  if (typeof item.animationDurationMs !== "number" || item.animationDurationMs < 150 || item.animationDurationMs > 5000) return false;
  if (typeof item.fontFamily !== "undefined" && (typeof item.fontFamily !== "string" || item.fontFamily.length > 120)) return false;
  if (typeof item.logoDataUrl !== "undefined" && (typeof item.logoDataUrl !== "string" || item.logoDataUrl.length > 950_000 || !/^data:image\/(png|jpeg|webp);base64,/i.test(item.logoDataUrl))) return false;
  return true;
}

export function parseLiveGraphicTemplate(source: string): LiveGraphicTemplate {
  if (source.length > 1_200_000) throw new Error("Template package exceeds the 1.2 MB safety limit.");
  const parsed: unknown = JSON.parse(source);
  const candidate = parsed && typeof parsed === "object" && "template" in parsed
    ? (parsed as { template: unknown }).template
    : parsed;
  if (!validateLiveGraphicTemplate(candidate)) throw new Error("This is not a supported DRIX Studio graphics template package.");
  return candidate;
}

const logoCache = new Map<string, HTMLImageElement>();

function drawLogo(ctx: CanvasRenderingContext2D, dataUrl: string, x: number, y: number, width: number, height: number) {
  let image = logoCache.get(dataUrl);
  if (!image) {
    image = new Image();
    image.onload = () => { /* the next compositor frame paints the decoded asset */ };
    image.src = dataUrl;
    logoCache.set(dataUrl, image);
  }
  if (image.complete && image.naturalWidth > 0) {
    const ratio = Math.min(width / image.naturalWidth, height / image.naturalHeight);
    const w = image.naturalWidth * ratio;
    const h = image.naturalHeight * ratio;
    ctx.drawImage(image, x + (width - w) / 2, y + (height - h) / 2, w, h);
  }
}

function fittedText(ctx: CanvasRenderingContext2D, value: string, maxWidth: number) {
  let result = value.slice(0, 180);
  while (result.length > 1 && ctx.measureText(result).width > maxWidth) result = result.slice(0, -2) + "…";
  return result;
}

function easeOut(value: number) {
  return 1 - Math.pow(1 - Math.max(0, Math.min(1, value)), 3);
}

/** Draws a designed template into a transparent broadcast overlay. Returns true while the graphic is on-air or animating out. */
export function drawLiveGraphicTemplate(
  ctx: CanvasRenderingContext2D,
  command: LiveGraphicCommand,
  width: number,
  height: number,
  now = Date.now()
): boolean {
  const { template } = command;
  const duration = template.animation === "none" ? 0 : template.animationDurationMs;
  const elapsed = Math.max(0, now - command.changedAt);
  const progress = duration === 0 ? 1 : easeOut(elapsed / duration);
  const exiting = !command.active;
  if (exiting && (duration === 0 || elapsed >= duration)) return false;

  const enterProgress = exiting ? 1 - progress : progress;
  const opacity = template.animation === "fade" ? enterProgress : 1;
  const offset = template.animation === "slide-up" ? (1 - enterProgress) * height * 0.12
    : template.animation === "slide-left" ? -(1 - enterProgress) * width * 0.12 : 0;
  const scale = template.animation === "zoom" ? 0.88 + enterProgress * 0.12 : 1;
  const sx = width / 1920;
  const sy = height / 1080;
  const lower = template.variant === "lower-third" || template.variant === "podcast";

  ctx.save();
  ctx.globalAlpha *= opacity;
  ctx.translate(width / 2 + offset, height / 2 + (template.animation === "slide-up" ? offset : 0));
  ctx.scale(scale, scale);
  ctx.translate(-width / 2, -height / 2);
  ctx.scale(sx, sy);
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  ctx.font = `600 28px ${template.fontFamily || "Arial, sans-serif"}`;

  if (template.variant === "full-screen") {
    ctx.fillStyle = template.background;
    ctx.fillRect(0, 0, 1920, 1080);
    ctx.fillStyle = template.accent;
    ctx.fillRect(130, 270, 12, 520);
    if (template.showEyebrow) {
      ctx.fillStyle = template.accent; ctx.font = `800 30px ${template.fontFamily || "Arial, sans-serif"}`;
      ctx.fillText(fittedText(ctx, template.eyebrow, 1500), 205, 420);
    }
    ctx.fillStyle = template.foreground; ctx.font = `900 ${94 * template.titleScale / 100}px ${template.fontFamily || "Arial, sans-serif"}`;
    ctx.fillText(fittedText(ctx, template.title, 1500), 205, 570);
    if (template.showSubtitle) {
      ctx.fillStyle = template.muted; ctx.font = `400 38px ${template.fontFamily || "Arial, sans-serif"}`;
      ctx.fillText(fittedText(ctx, template.subtitle, 1400), 205, 650);
    }
    ctx.fillStyle = template.accent; ctx.fillRect(205, 720, 635, 5);
  } else if (template.variant === "scoreboard") {
    ctx.fillStyle = "rgba(7,11,17,0.94)"; ctx.fillRect(480, 70, 960, 230);
    ctx.fillStyle = template.accent; ctx.fillRect(480, 70, 960, 9);
    ctx.textAlign = "center";
    ctx.fillStyle = template.accent; ctx.font = `800 28px ${template.fontFamily || "Arial, sans-serif"}`;
    ctx.fillText(fittedText(ctx, template.eyebrow, 880), 960, 142);
    ctx.fillStyle = template.foreground; ctx.font = `900 ${54 * template.titleScale / 100}px ${template.fontFamily || "Arial, sans-serif"}`;
    ctx.fillText(fittedText(ctx, template.title, 880), 960, 220);
    if (template.showSubtitle) {
      ctx.fillStyle = template.muted; ctx.font = `400 25px ${template.fontFamily || "Arial, sans-serif"}`;
      ctx.fillText(fittedText(ctx, template.subtitle, 880), 960, 265);
    }
    ctx.textAlign = "left";
  } else if (template.variant === "countdown") {
    ctx.textAlign = "center";
    if (template.showEyebrow) {
      ctx.fillStyle = template.accent; ctx.font = `800 34px ${template.fontFamily || "Arial, sans-serif"}`;
      ctx.fillText(fittedText(ctx, template.eyebrow, 1500), 960, template.titleY - 180);
    }
    ctx.fillStyle = template.foreground; ctx.font = `900 ${250 * template.titleScale / 100}px ${template.fontFamily || "Arial, sans-serif"}`;
    ctx.fillText(fittedText(ctx, template.title, 1500), 960, template.titleY);
    ctx.fillStyle = template.accent; ctx.fillRect(760, template.titleY + 70, 400, 7);
    if (template.showSubtitle) {
      ctx.fillStyle = template.muted; ctx.font = `400 34px ${template.fontFamily || "Arial, sans-serif"}`;
      ctx.fillText(fittedText(ctx, template.subtitle, 1400), 960, template.titleY + 145);
    }
    ctx.textAlign = "left";
  } else if (template.variant === "church") {
    ctx.strokeStyle = template.accent; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(500, 320); ctx.lineTo(1420, 320); ctx.stroke();
    if (template.showEyebrow) {
      ctx.fillStyle = template.accent; ctx.font = `700 28px ${template.fontFamily || "Arial, sans-serif"}`;
      ctx.textAlign = "center"; ctx.fillText(fittedText(ctx, template.eyebrow, 900), 960, 395);
    }
    ctx.fillStyle = template.foreground; ctx.font = `800 ${86 * template.titleScale / 100}px ${template.fontFamily || "Arial, sans-serif"}`;
    ctx.textAlign = "center"; ctx.fillText(fittedText(ctx, template.title, 1350), 960, template.titleY);
    if (template.showSubtitle) {
      ctx.fillStyle = template.muted; ctx.font = `400 34px ${template.fontFamily || "Arial, sans-serif"}`;
      ctx.fillText(fittedText(ctx, template.subtitle, 1300), 960, template.titleY + 82);
    }
    ctx.beginPath(); ctx.moveTo(500, 760); ctx.lineTo(1420, 760); ctx.stroke();
    ctx.textAlign = "left";
  } else if (lower) {
    ctx.fillStyle = "rgba(7,11,17,0.93)"; ctx.fillRect(92, 760, 1120, 220);
    ctx.strokeStyle = "rgba(255,255,255,0.12)"; ctx.lineWidth = 1; ctx.strokeRect(92, 760, 1120, 220);
    ctx.fillStyle = template.accent; ctx.fillRect(92, 760, 12, 220);
    const textX = template.variant === "podcast" ? 340 : 150;
    if (template.variant === "podcast") {
      ctx.fillStyle = template.accent; ctx.globalAlpha *= 0.18;
      ctx.beginPath(); ctx.arc(225, 870, 72, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = command.active ? opacity : opacity;
      ctx.strokeStyle = template.accent; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(225, 870, 72, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = template.foreground; ctx.font = `800 58px ${template.fontFamily || "Arial, sans-serif"}`;
      ctx.textAlign = "center"; ctx.fillText(template.title.slice(0, 1).toUpperCase(), 225, 870); ctx.textAlign = "left";
    }
    if (template.showEyebrow) {
      ctx.fillStyle = template.accent; ctx.font = `800 24px ${template.fontFamily || "Arial, sans-serif"}`;
      ctx.fillText(fittedText(ctx, template.eyebrow, 980), textX, 830);
    }
    ctx.fillStyle = template.foreground; ctx.font = `900 ${58 * template.titleScale / 100}px ${template.fontFamily || "Arial, sans-serif"}`;
    ctx.fillText(fittedText(ctx, template.title, 980), textX, 895);
    if (template.showSubtitle) {
      ctx.fillStyle = template.muted; ctx.font = `400 27px ${template.fontFamily || "Arial, sans-serif"}`;
      ctx.fillText(fittedText(ctx, template.subtitle, 980), textX, 940);
    }
  }

  if (template.showTicker && template.tickerText.trim()) {
    const y = 1038;
    ctx.fillStyle = "rgba(7,11,17,0.96)";
    ctx.fillRect(0, y, 1920, 42);
    ctx.fillStyle = template.accent;
    ctx.fillRect(0, y, 160, 42);
    ctx.fillStyle = "#ffffff";
    ctx.font = `800 16px ${template.fontFamily || "Arial, sans-serif"}`;
    ctx.textAlign = "center";
    ctx.fillText("UPDATES", 80, y + 21);
    ctx.textAlign = "left";
    ctx.font = `600 18px ${template.fontFamily || "Arial, sans-serif"}`;
    const tickerText = template.tickerText.trim().slice(0, 240) + "   •   ";
    const cycleWidth = Math.max(180, ctx.measureText(tickerText).width);
    const offset = (now / 38) % cycleWidth;
    ctx.save();
    ctx.beginPath();
    ctx.rect(170, y, 1750, 42);
    ctx.clip();
    for (let x = 180 - offset; x < 1920; x += cycleWidth) ctx.fillText(tickerText, x, y + 21);
    ctx.restore();
  }

  if (template.showLogo) {
    if (template.logoDataUrl) drawLogo(ctx, template.logoDataUrl, 1510, 62, 300, 112);
    else {
      ctx.fillStyle = template.accent; ctx.fillRect(1510, 62, 8, 46);
      ctx.fillStyle = template.foreground; ctx.font = `800 32px ${template.fontFamily || "Arial, sans-serif"}`;
      ctx.fillText(template.brandLabel.toUpperCase().slice(0, 26), 1540, 98);
    }
  }
  ctx.restore();
  return true;
}
