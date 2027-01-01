export type BroadcastEncoderPreset =
  | "low-240p24"
  | "low-360p24"
  | "sd-480p30"
  | "hd-720p30-eco"
  | "hd-720p30"
  | "fullhd-1080p30"
  | "fullhd-1080p60"
  | "qhd-1440p30" | "uhd-2160p30";

export type ExternalAudioCategory =
  | "X-AIR / Mixer"
  | "REAPER / DAW"
  | "Virtual / Loopback"
  | "Audio Interface"
  | "USB Audio"
  | "Microphone";

export function classifyAudioInputDevice(label: string): ExternalAudioCategory {
  const l = label.toLowerCase();
  if (
    /\b(x-?air|xr1[268]|x18|x32|m32|wing|behringer|allen\s*&?\s*heath|sq-?\d|qu-?\d|yamaha|rivage|soundcraft|mackie|presonus studiolive|mixer)\b/.test(
      l
    )
  ) {
    return "X-AIR / Mixer";
  }
  if (/\b(reaper|rearoute|asio|ableton|logic|fl studio|cubase|pro tools|studio one|daw)\b/.test(l)) {
    return "REAPER / DAW";
  }
  if (
    /\b(vb-?cable|cable output|voicemeeter|blackhole|loopback|dante|soundflower|virtual|ndi|jack|obs-?virtual)\b/.test(
      l
    )
  ) {
    return "Virtual / Loopback";
  }
  if (
    /\b(scarlett|focusrite|motu|ssl|audient|presonus|universal audio|apollo|rme|steinberg|ur\d+|umc\d*|m-?audio|line[\s-]?in|stereo mix|interface|zoom|roland)\b/.test(
      l
    )
  ) {
    return "Audio Interface";
  }
  if (/\busb\b/.test(l)) return "USB Audio";
  return "Microphone";
}

export function isPreferredExternalAudioLabel(label: string): boolean {
  const cat = classifyAudioInputDevice(label);
  return cat === "X-AIR / Mixer" || cat === "REAPER / DAW" || cat === "Virtual / Loopback" || cat === "Audio Interface";
}

export type BroadcastNetworkQuality = "poor" | "low" | "fair" | "good" | "fast" | "ultra-fast";

export type BroadcastEncoderProfile = {
  id: BroadcastEncoderPreset;
  label: string;
  shortLabel: string;
  width: 426 | 640 | 854 | 1280 | 1920 | 2560 | 3840;
  height: 240 | 360 | 480 | 720 | 1080 | 1440 | 2160;
  fps: 24 | 30 | 60;
  videoBitrate: string;
  captureBitrate: number;
  audioCaptureBitrate: number;
  maxVideoBitrate: string;
  bufferSize: string;
  audioBitrate: string;
  keyframeInterval: number;
};

export const BROADCAST_ENCODER_PROFILES: Record<BroadcastEncoderPreset, BroadcastEncoderProfile> = {
  "low-240p24": {
    id: "low-240p24",
    label: "Low · 240p24",
    shortLabel: "240p",
    width: 426,
    height: 240,
    fps: 24,
    videoBitrate: "320k",
    captureBitrate: 320_000,
    audioCaptureBitrate: 64_000,
    maxVideoBitrate: "380k",
    bufferSize: "640k",
    audioBitrate: "64k",
    keyframeInterval: 2
  },
  "low-360p24": {
    id: "low-360p24",
    label: "Low · 360p24",
    shortLabel: "360p",
    width: 640,
    height: 360,
    fps: 24,
    videoBitrate: "600k",
    captureBitrate: 600_000,
    audioCaptureBitrate: 96_000,
    maxVideoBitrate: "720k",
    bufferSize: "1200k",
    audioBitrate: "96k",
    keyframeInterval: 2
  },
  "sd-480p30": {
    id: "sd-480p30",
    label: "SD · 480p30",
    shortLabel: "480p",
    width: 854,
    height: 480,
    fps: 30,
    videoBitrate: "1100k",
    captureBitrate: 1_100_000,
    audioCaptureBitrate: 128_000,
    maxVideoBitrate: "1350k",
    bufferSize: "2200k",
    audioBitrate: "128k",
    keyframeInterval: 2
  },
  "hd-720p30-eco": {
    id: "hd-720p30-eco",
    label: "HD · 720p30",
    shortLabel: "720p",
    width: 1280,
    height: 720,
    fps: 30,
    videoBitrate: "2200k",
    captureBitrate: 2_200_000,
    audioCaptureBitrate: 128_000,
    maxVideoBitrate: "2600k",
    bufferSize: "4400k",
    audioBitrate: "128k",
    keyframeInterval: 1
  },
  "hd-720p30": {
    id: "hd-720p30",
    label: "HD High · 720p30",
    shortLabel: "720p HD",
    width: 1280,
    height: 720,
    fps: 30,
    videoBitrate: "4500k",
    captureBitrate: 5_000_000,
    audioCaptureBitrate: 160_000,
    maxVideoBitrate: "5000k",
    bufferSize: "9000k",
    audioBitrate: "160k",
    keyframeInterval: 1
  },
  "fullhd-1080p30": {
    id: "fullhd-1080p30",
    label: "Full HD · 1080p30",
    shortLabel: "1080p",
    width: 1920,
    height: 1080,
    fps: 30,
    videoBitrate: "6000k",
    captureBitrate: 8_000_000,
    audioCaptureBitrate: 192_000,
    maxVideoBitrate: "6500k",
    bufferSize: "12000k",
    audioBitrate: "192k",
    keyframeInterval: 1
  },
  "fullhd-1080p60": {
    id: "fullhd-1080p60",
    label: "Full HD · 1080p60",
    shortLabel: "1080p60",
    width: 1920,
    height: 1080,
    fps: 60,
    videoBitrate: "9000k",
    captureBitrate: 12_000_000,
    audioCaptureBitrate: 192_000,
    maxVideoBitrate: "10000k",
    bufferSize: "18000k",
    audioBitrate: "192k",
    keyframeInterval: 1
  },
  "qhd-1440p30": {
    id: "qhd-1440p30",
    label: "2K QHD · 1440p30",
    shortLabel: "1440p",
    width: 2560,
    height: 1440,
    fps: 30,
    videoBitrate: "12000k",
    captureBitrate: 16_000_000,
    audioCaptureBitrate: 256_000,
    maxVideoBitrate: "13500k",
    bufferSize: "24000k",
    audioBitrate: "256k",
    keyframeInterval: 1
  },
  "uhd-2160p30": {id:"uhd-2160p30",label:"4K UHD · 2160p30",shortLabel:"2160p",width:3840,height:2160,fps:30,videoBitrate:"24000k",captureBitrate:30_000_000,audioCaptureBitrate:256_000,maxVideoBitrate:"27000k",bufferSize:"48000k",audioBitrate:"256k",keyframeInterval:2}
};

/**
 * Adaptive auto-quality ladder ordered from lowest to highest.
 * Intentionally caps at 1080p60 — never auto-selects 1440p or 4K.
 */
export const ADAPTIVE_BROADCAST_LADDER: readonly BroadcastEncoderPreset[] = [
  "low-240p24",
  "low-360p24",
  "sd-480p30",
  "hd-720p30-eco",
  "hd-720p30",
  "fullhd-1080p30",
  "fullhd-1080p60"
] as const;

export type AdaptiveBroadcastDecision = {
  preset: BroadcastEncoderPreset;
  profile: BroadcastEncoderProfile;
  networkQuality: BroadcastNetworkQuality;
  usableMbps: number | null;
  reason: string;
};

export function stepDownAdaptiveBroadcastPreset(current: BroadcastEncoderPreset): BroadcastEncoderPreset {
  const idx = ADAPTIVE_BROADCAST_LADDER.indexOf(current);
  if (idx <= 0) return idx === -1 ? "low-360p24" : ADAPTIVE_BROADCAST_LADDER[0];
  return ADAPTIVE_BROADCAST_LADDER[idx - 1];
}

function clampPresetToCeiling(preset: BroadcastEncoderPreset, ceiling: BroadcastEncoderPreset): BroadcastEncoderPreset {
  const idx = ADAPTIVE_BROADCAST_LADDER.indexOf(preset);
  const ceilIdx = ADAPTIVE_BROADCAST_LADDER.indexOf(ceiling);
  if (idx === -1 || ceilIdx === -1) return preset;
  return ADAPTIVE_BROADCAST_LADDER[Math.min(idx, ceilIdx)];
}

function networkQualityForPreset(preset: BroadcastEncoderPreset): BroadcastNetworkQuality {
  switch (preset) {
    case "low-240p24":
      return "poor";
    case "low-360p24":
      return "low";
    case "sd-480p30":
      return "fair";
    case "hd-720p30-eco":
    case "hd-720p30":
      return "good";
    case "fullhd-1080p30":
      return "fast";
    default:
      return "ultra-fast";
  }
}

/**
 * Automatically selects the safest live broadcast encoder preset from measured upload speed and RTT.
 * Reserves ~32% headroom (more on high latency) so poor and unstable networks stay live without stalling.
 */
export function selectAdaptiveBroadcastPreset(
  uploadMbps: number | null,
  rttMs?: number | null,
  opts?: { effectiveType?: string; downlinkMbps?: number; saveData?: boolean }
): AdaptiveBroadcastDecision {
  const hasUpload = typeof uploadMbps === "number" && Number.isFinite(uploadMbps) && uploadMbps > 0;
  const hasRtt = typeof rttMs === "number" && Number.isFinite(rttMs) && rttMs >= 0;
  const effectiveType = (opts?.effectiveType || "").toLowerCase();
  const saveData = Boolean(opts?.saveData);

  let measuredMbps: number | null = hasUpload ? uploadMbps : null;
  let fromHint = false;

  if (measuredMbps === null && typeof opts?.downlinkMbps === "number" && Number.isFinite(opts.downlinkMbps) && opts.downlinkMbps > 0) {
    // Browser downlink is typically much higher than real upload, so apply a conservative factor.
    measuredMbps = opts.downlinkMbps * 0.45;
    fromHint = true;
  }

  let chosen: BroadcastEncoderPreset;
  let usableMbps: number | null = null;
  let reason: string;

  if (measuredMbps === null) {
    if (effectiveType === "slow-2g" || effectiveType === "2g") {
      chosen = "low-240p24";
      reason = "2G network detected — starting at 240p for stable streaming.";
    } else if (effectiveType === "3g") {
      chosen = "low-360p24";
      reason = "3G network detected — starting at 360p for stable streaming.";
    } else {
      chosen = "low-360p24";
      reason = "Could not measure upload speed — starting safely at 360p.";
    }
  } else {
    let headroom = 0.68;
    if (hasRtt && rttMs! > 500) headroom = 0.42;
    else if (hasRtt && rttMs! > 250) headroom = 0.54;
    else if (hasRtt && rttMs! > 140) headroom = 0.62;

    usableMbps = Math.max(0.05, measuredMbps * headroom);

    if (usableMbps < 0.68) {
      chosen = "low-240p24";
    } else if (usableMbps < 1.2) {
      chosen = "low-360p24";
    } else if (usableMbps < 2.25) {
      chosen = "sd-480p30";
    } else if (usableMbps < 4.5) {
      chosen = "hd-720p30-eco";
    } else if (usableMbps < 6.4) {
      chosen = "hd-720p30";
    } else if (usableMbps < 9.5 || (hasRtt && rttMs! > 90)) {
      chosen = "fullhd-1080p30";
    } else {
      chosen = "fullhd-1080p60";
    }

    const rttSuffix = hasRtt ? ` · ${Math.round(rttMs!)} ms` : "";
    reason = fromHint
      ? `Estimated ${measuredMbps.toFixed(1)} Mbps up${rttSuffix} — selected ${BROADCAST_ENCODER_PROFILES[chosen].shortLabel}`
      : `Measured ${measuredMbps.toFixed(1)} Mbps up${rttSuffix} — selected ${BROADCAST_ENCODER_PROFILES[chosen].shortLabel}`;
  }

  // Respect explicit browser radio / data-saver hints as safety ceilings.
  if (effectiveType === "slow-2g" || effectiveType === "2g") {
    chosen = clampPresetToCeiling(chosen, "low-240p24");
  } else if (saveData) {
    chosen = clampPresetToCeiling(chosen, "low-360p24");
  } else if (effectiveType === "3g") {
    chosen = clampPresetToCeiling(chosen, "sd-480p30");
  }

  const profile = BROADCAST_ENCODER_PROFILES[chosen];
  return {
    preset: chosen,
    profile,
    networkQuality: networkQualityForPreset(chosen),
    usableMbps,
    reason
  };
}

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

export type NormalizedWebCamera =
  | {
      ok: true;
      kind: "vdo-ninja" | "webrtc-iframe" | "mjpeg" | "hls" | "http-video" | "rtsp" | "ndi";
      embedUrl: string;
      rawUrl: string;
      warning?: string;
    }
  | { ok: false; error: string };

/**
 * Normalizes VDO.Ninja / OBS.Ninja / IP MJPEG / HLS / HTTP / RTSP / NDI camera URLs.
 * Specifically avoids `&transparent` on VDO.Ninja (which causes blank/black hardware compositing
 * in embedded Chromium/Chrome iframes) and warns when a user pastes a `?push=` sender link
 * instead of a `?view=` receiver link.
 */
export function normalizeWebCameraUrl(input: string): NormalizedWebCamera {
  const raw = input.trim();
  if (!raw) return { ok: false, error: "Paste a camera URL (VDO.Ninja link, IP MJPEG, rtsp://, or ndi://)." };
  const lower = raw.toLowerCase();

  if (lower.startsWith("rtsp://") || lower.startsWith("rtsps://")) {
    return { ok: true, kind: "rtsp", embedUrl: raw, rawUrl: raw };
  }
  if (lower.startsWith("ndi://")) {
    return { ok: true, kind: "ndi", embedUrl: raw, rawUrl: raw };
  }
  if (!lower.startsWith("http://") && !lower.startsWith("https://")) {
    return {
      ok: false,
      error: "Unsupported URL. Paste a VDO.Ninja link (https://vdo.ninja/?view=...), IP MJPEG URL (http://ip:4747/video), rtsp://, or ndi://."
    };
  }

  let parsed: URL;
  try {
    parsed = new URL(raw);
  } catch {
    return { ok: false, error: "That camera link is not a valid URL. Check for typos or spaces." };
  }

  const host = parsed.hostname.toLowerCase();
  const isVdoNinja = host === "vdo.ninja" || host.endsWith(".vdo.ninja") || host === "obs.ninja" || host.endsWith(".obs.ninja");

  if (isVdoNinja) {
    // Upgrade legacy obs.ninja links to vdo.ninja
    if (host === "obs.ninja" || host.endsWith(".obs.ninja")) {
      parsed.hostname = "vdo.ninja";
    }
    parsed.protocol = "https:";

    let warning: string | undefined;
    // Detect accidental sender link (?push=...) instead of receiver link (?view=...)
    if (parsed.searchParams.has("push") && !parsed.searchParams.has("view") && !parsed.searchParams.has("room") && !parsed.searchParams.has("scene")) {
      warning = "This looks like a VDO.Ninja sender (?push=) link. Copy the Viewer (?view=...) link from the phone/camera screen to receive video here.";
    }

    // Remove `transparent` which causes blank/invisible hardware video frames in Chromium iframes
    if (parsed.searchParams.has("transparent")) {
      parsed.searchParams.delete("transparent");
    }
    if (!parsed.searchParams.has("autoplay")) parsed.searchParams.set("autoplay", "1");
    if (!parsed.searchParams.has("autostart")) parsed.searchParams.set("autostart", "1");
    if (!parsed.searchParams.has("cleanoutput")) parsed.searchParams.set("cleanoutput", "1");
    if (!parsed.searchParams.has("noheader")) parsed.searchParams.set("noheader", "1");
    // Always fill a 16:9 landscape frame without black sidebars
    if (!parsed.searchParams.has("cover")) parsed.searchParams.set("cover", "1");
    if (!parsed.searchParams.has("aspect")) parsed.searchParams.set("aspect", "16:9");
    // Prefer H.264 for faster hardware decode & WebRTC negotiation across Chrome/Edge/mobile
    if (!parsed.searchParams.has("codec")) parsed.searchParams.set("codec", "h264");
    // Allow immediate video playback without waiting on user gesture inside embed
    if (!parsed.searchParams.has("controls")) parsed.searchParams.set("controls", "0");

    return {
      ok: true,
      kind: "vdo-ninja",
      embedUrl: parsed.toString(),
      rawUrl: raw,
      warning
    };
  }

  // Generic WebRTC viewer links (?view=, ?room=)
  if (parsed.searchParams.has("view") || parsed.searchParams.has("room")) {
    return { ok: true, kind: "webrtc-iframe", embedUrl: parsed.toString(), rawUrl: raw };
  }

  const isHls = lower.includes(".m3u8");
  const isMjpeg =
    lower.includes("mjpg") ||
    lower.includes("mjpeg") ||
    lower.includes("/video") ||
    lower.includes("shot.jpg") ||
    lower.includes(":4747") ||
    lower.includes(":8080");

  return {
    ok: true,
    kind: isHls ? "hls" : isMjpeg ? "mjpeg" : "http-video",
    embedUrl: parsed.toString(),
    rawUrl: raw
  };
}

/**
 * Generates a paired VDO.Ninja phone sender URL and studio receiver URL for instant mobile cameras.
 */
export function createVdoNinjaPair(streamIdRaw?: string): { streamId: string; pushUrl: string; viewUrl: string } {
  const randomId = (streamIdRaw || "")
    .replace(/[^a-zA-Z0-9]/g, "")
    .slice(0, 18) || `drix${Math.random().toString(36).slice(2, 8)}${Date.now().toString(36).slice(-3)}`;
  return {
    streamId: randomId,
    pushUrl: `https://vdo.ninja/?push=${encodeURIComponent(randomId)}&webcam&autostart&landscape=1&aspect=16:9&quality=1&bitrate=2500&codec=h264&stereo`,
    viewUrl: `https://vdo.ninja/?view=${encodeURIComponent(randomId)}&cleanoutput=1&autoplay=1&autostart=1&noheader=1&controls=0&cover=1&aspect=16:9&codec=h264`
  };
}
