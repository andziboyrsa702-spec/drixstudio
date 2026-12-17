export type BroadcastEncoderPreset = "hd-720p30" | "fullhd-1080p30" | "fullhd-1080p60" | "qhd-1440p30";

export type BroadcastEncoderProfile = {
  id: BroadcastEncoderPreset;
  label: string;
  width: 1280 | 1920 | 2560;
  height: 720 | 1080 | 1440;
  fps: 30 | 60;
  videoBitrate: string;
  captureBitrate: number;
  maxVideoBitrate: string;
  bufferSize: string;
  audioBitrate: string;
  keyframeInterval: number;
};

export const BROADCAST_ENCODER_PROFILES: Record<BroadcastEncoderPreset, BroadcastEncoderProfile> = {
  "hd-720p30": {
    id: "hd-720p30",
    label: "HD · 720p30",
    width: 1280,
    height: 720,
    fps: 30,
    videoBitrate: "4500k",
    captureBitrate: 5_000_000,
    maxVideoBitrate: "5000k",
    bufferSize: "9000k",
    audioBitrate: "160k",
    keyframeInterval: 2
  },
  "fullhd-1080p30": {
    id: "fullhd-1080p30",
    label: "Full HD · 1080p30",
    width: 1920,
    height: 1080,
    fps: 30,
    videoBitrate: "6000k",
    captureBitrate: 8_000_000,
    maxVideoBitrate: "6500k",
    bufferSize: "12000k",
    audioBitrate: "192k",
    keyframeInterval: 2
  },
  "fullhd-1080p60": {
    id: "fullhd-1080p60",
    label: "Full HD · 1080p60",
    width: 1920,
    height: 1080,
    fps: 60,
    videoBitrate: "9000k",
    captureBitrate: 12_000_000,
    maxVideoBitrate: "10000k",
    bufferSize: "18000k",
    audioBitrate: "192k",
    keyframeInterval: 2
  },
  "qhd-1440p30": {
    id: "qhd-1440p30",
    label: "2K QHD · 1440p30",
    width: 2560,
    height: 1440,
    fps: 30,
    videoBitrate: "12000k",
    captureBitrate: 16_000_000,
    maxVideoBitrate: "13500k",
    bufferSize: "24000k",
    audioBitrate: "256k",
    keyframeInterval: 2
  }
};

export function resolveBroadcastEncoderProfile(value: unknown): BroadcastEncoderProfile {
  if (typeof value === "string" && Object.prototype.hasOwnProperty.call(BROADCAST_ENCODER_PROFILES, value)) {
    return BROADCAST_ENCODER_PROFILES[value as BroadcastEncoderPreset];
  }
  return BROADCAST_ENCODER_PROFILES["hd-720p30"];
}

export type GraphicsProfile = "news" | "sports" | "concert" | "community" | "corporate";
export type BroadcastGraphicsConfig = {
  enabled: boolean;
  profile: GraphicsProfile;
  accent: "#d83b45" | "#16a6a0" | "#d6a84b" | "#5278d8";
  lowerThird: boolean;
  eyebrow: string;
  title: string;
  subtitle: string;
  ticker: boolean;
  tickerText: string;
  bug: boolean;
  bugText: string;
  scoreboard: boolean;
  homeTeam: string;
  awayTeam: string;
  homeScore: string;
  awayScore: string;
  clock: string;
};

export function createBroadcastGraphicsPreset(profile: GraphicsProfile): BroadcastGraphicsConfig {
  const base: BroadcastGraphicsConfig = {
    enabled: true,
    profile,
    accent: "#d83b45",
    lowerThird: true,
    eyebrow: "DRIX STUDIO",
    title: "LIVE BROADCAST",
    subtitle: "Your programme subtitle",
    ticker: false,
    tickerText: "WELCOME TO THE LIVE BROADCAST",
    bug: true,
    bugText: "LIVE",
    scoreboard: false,
    homeTeam: "HOME",
    awayTeam: "AWAY",
    homeScore: "0",
    awayScore: "0",
    clock: "00:00"
  };
  if (profile === "news") return { ...base, eyebrow: "BREAKING NEWS", title: "Headline goes here", subtitle: "Reporter name · Location", ticker: true, tickerText: "LATEST UPDATES · DEVELOPING STORY · DRIX NEWS", bugText: "NEWS", accent: "#d83b45" };
  if (profile === "sports") return { ...base, eyebrow: "LIVE MATCH", title: "MATCH DAY", subtitle: "Competition · Venue", ticker: true, tickerText: "TEAM NEWS · MATCH UPDATES · LIVE COVERAGE", scoreboard: true, clock: "00:00", bugText: "LIVE", accent: "#16a6a0" };
  if (profile === "concert") return { ...base, eyebrow: "LIVE PERFORMANCE", title: "Artist / Performer", subtitle: "Venue · Event", ticker: false, bugText: "LIVE", accent: "#d6a84b" };
  if (profile === "community") return { ...base, eyebrow: "COMMUNITY LIVE", title: "Programme / Service", subtitle: "Speaker · Host", ticker: true, tickerText: "THANK YOU FOR JOINING US · SHARE THE BROADCAST", bugText: "LIVE", accent: "#5278d8" };
  return { ...base, eyebrow: "DRIX STUDIO", title: "Corporate Event", subtitle: "Presenter · Organisation", accent: "#5278d8" };
}

function drawPill(ctx: CanvasRenderingContext2D, x: number, y: number, width: number, height: number, radius: number) {
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, radius);
}

function fitText(ctx: CanvasRenderingContext2D, value: string, maxWidth: number): string {
  let result = value.slice(0, 180);
  while (result.length > 1 && ctx.measureText(result).width > maxWidth) result = `${result.slice(0, -2)}…`;
  return result;
}

export function drawBroadcastGraphics(
  ctx: CanvasRenderingContext2D,
  config: BroadcastGraphicsConfig,
  width: number,
  height: number
) {
  if (!config.enabled) return;
  const scale = width / 1280;
  const px = (value: number) => value * scale;
  const accent = config.accent;
  ctx.save();
  ctx.textBaseline = "middle";

  if (config.bug && config.bugText.trim()) {
    const label = config.bugText.trim().toUpperCase().slice(0, 18);
    ctx.font = `700 ${px(15)}px Arial, sans-serif`;
    const pillWidth = Math.max(px(76), ctx.measureText(label).width + px(30));
    drawPill(ctx, width - pillWidth - px(34), px(28), pillWidth, px(34), px(5));
    ctx.fillStyle = "rgba(8,12,18,0.88)";
    ctx.fill();
    ctx.fillStyle = accent;
    ctx.fillRect(width - pillWidth - px(34), px(28), px(4), px(34));
    ctx.fillStyle = "#ffffff";
    ctx.textAlign = "center";
    ctx.fillText(label, width - pillWidth / 2 - px(34), px(45));
    ctx.textAlign = "left";
  }

  if (config.scoreboard) {
    const boardWidth = px(430);
    const boardX = (width - boardWidth) / 2;
    const boardY = px(26);
    ctx.fillStyle = "rgba(7,11,17,0.94)";
    drawPill(ctx, boardX, boardY, boardWidth, px(76), px(7));
    ctx.fill();
    ctx.fillStyle = accent;
    ctx.fillRect(boardX, boardY, boardWidth, px(4));
    ctx.font = `700 ${px(16)}px Arial, sans-serif`;
    ctx.fillStyle = "#ffffff";
    ctx.textAlign = "center";
    ctx.fillText(fitText(ctx, config.homeTeam.toUpperCase(), px(130)), boardX + px(92), boardY + px(29));
    ctx.fillText(fitText(ctx, config.awayTeam.toUpperCase(), px(130)), boardX + boardWidth - px(92), boardY + px(29));
    ctx.font = `800 ${px(25)}px Arial, sans-serif`;
    ctx.fillText(config.homeScore.slice(0, 3), boardX + px(178), boardY + px(31));
    ctx.fillText("–", boardX + px(215), boardY + px(31));
    ctx.fillText(config.awayScore.slice(0, 3), boardX + px(252), boardY + px(31));
    ctx.font = `600 ${px(12)}px Arial, sans-serif`;
    ctx.fillStyle = "#c7d0dc";
    ctx.fillText(config.clock.slice(0, 12), boardX + boardWidth / 2, boardY + px(58));
    ctx.textAlign = "left";
  }

  if (config.lowerThird && (config.title.trim() || config.subtitle.trim())) {
    const x = px(42);
    const y = height - px(126);
    const boxWidth = px(620);
    ctx.fillStyle = "rgba(7,11,17,0.91)";
    drawPill(ctx, x, y, boxWidth, px(84), px(5));
    ctx.fill();
    ctx.fillStyle = accent;
    ctx.fillRect(x, y, px(6), px(84));
    ctx.fillStyle = accent;
    ctx.font = `700 ${px(13)}px Arial, sans-serif`;
    ctx.fillText(fitText(ctx, config.eyebrow.toUpperCase(), boxWidth - px(44)), x + px(24), y + px(20));
    ctx.fillStyle = "#ffffff";
    ctx.font = `700 ${px(25)}px Arial, sans-serif`;
    ctx.fillText(fitText(ctx, config.title, boxWidth - px(44)), x + px(24), y + px(48));
    ctx.fillStyle = "#c5ced9";
    ctx.font = `400 ${px(15)}px Arial, sans-serif`;
    ctx.fillText(fitText(ctx, config.subtitle, boxWidth - px(44)), x + px(24), y + px(69));
  }

  if (config.ticker && config.tickerText.trim()) {
    const tickerHeight = px(42);
    const y = height - tickerHeight;
    ctx.fillStyle = "rgba(7,11,17,0.96)";
    ctx.fillRect(0, y, width, tickerHeight);
    ctx.fillStyle = accent;
    ctx.fillRect(0, y, px(150), tickerHeight);
    ctx.fillStyle = "#ffffff";
    ctx.font = `800 ${px(13)}px Arial, sans-serif`;
    ctx.textAlign = "center";
    ctx.fillText(config.profile === "news" ? "HEADLINES" : config.profile === "sports" ? "MATCH CENTRE" : "UPDATES", px(75), y + tickerHeight / 2);
    ctx.textAlign = "left";
    ctx.fillStyle = "#f1f5f9";
    ctx.font = `600 ${px(16)}px Arial, sans-serif`;
    const tickerText = config.tickerText.trim().slice(0, 240) + "   •   ";
    const tickerCycleWidth = Math.max(px(120), ctx.measureText(tickerText).width);
    const tickerOffset = (Date.now() / 45) % tickerCycleWidth;
    ctx.save();
    ctx.beginPath();
    ctx.rect(px(160), y, width - px(160), tickerHeight);
    ctx.clip();
    for (let x = px(174) - tickerOffset; x < width; x += tickerCycleWidth) {
      ctx.fillText(tickerText, x, y + tickerHeight / 2);
    }
    ctx.restore();
  }
  ctx.restore();
}
