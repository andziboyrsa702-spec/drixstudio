/**
 * DRIX Video Motion & Synchronized Soundtrack Engine.
 * - 10 distinct multi-beat broadcast intro/outro motion engines (NO repeating styles!)
 * - 8 synthesized stereo Web Audio API soundtracks (cinema hit, news sting, podcast groove,
 *   minimal chime, stadium drive, sanctuary pad, acoustic warm, outro resolve)
 * - Outputs directly to BOTH live speakers (Preview with Sound) AND MediaRecorder stream
 *   so exported .webm/.mp4 videos ACTUALLY CONTAIN EMBEDDED STEREO AUDIO!
 */

export type VideoSoundtrackId =
  | "none"
  | "cinema-hit"
  | "news-sting"
  | "podcast-groove"
  | "minimal-chime"
  | "stadium-drive"
  | "sanctuary-pad"
  | "acoustic-warm"
  | "outro-resolve";

export type VideoChoreographyId =
  | "shutter-slate"
  | "swiss-wipe"
  | "kinetic-stack"
  | "broadcast-sting"
  | "editorial-iris"
  | "split-curtain"
  | "stripe-pulse"
  | "minimal-cut"
  | "end-screen-dual"
  | "credits-roll";

export type VideoTemplateItem = {
  id: string;
  name: string;
  kind: "intro" | "outro";
  topic: string;
  durationSec: number;
  choreography: VideoChoreographyId;
  soundtrack: VideoSoundtrackId;
  eyebrow: string;
  title: string;
  subtitle: string;
  brand: string;
  background: string;
  foreground: string;
  muted: string;
  accent: string;
  fontFamily: string;
  creditsLines?: string[];
};

export const VIDEO_SOUNDTRACKS: Array<{ id: VideoSoundtrackId; label: string; desc: string }> = [
  { id: "cinema-hit", label: "Cinema Sub Hit", desc: "Deep brass swell + filtered impact tail" },
  { id: "news-sting", label: "Broadcast News Sting", desc: "Crisp marimba triad + chord resolve" },
  { id: "podcast-groove", label: "Warm Podcast Chord", desc: "Electric piano maj7 + brushed pulse" },
  { id: "minimal-chime", label: "Keynote Glass Chime", desc: "Clean harmonic fifth + soft air bed" },
  { id: "stadium-drive", label: "Stadium Match Drive", desc: "Punchy sub kick + rhythmic bass rise" },
  { id: "sanctuary-pad", label: "Sanctuary Organ Pad", desc: "Warm major-9th choral swell" },
  { id: "acoustic-warm", label: "Acoustic Pluck Motif", desc: "Gentle warm arpeggio + fade" },
  { id: "outro-resolve", label: "Outro Resolve Cadence", desc: "Smooth IV–I ending chord & bell" },
  { id: "none", label: "Silent", desc: "No audio track" }
];

export const VIDEO_CHOREOGRAPHIES: Array<{ id: VideoChoreographyId; label: string }> = [
  { id: "shutter-slate", label: "Anamorphic Letterbox Shutter" },
  { id: "swiss-wipe", label: "Editorial Color Block Wipe" },
  { id: "kinetic-stack", label: "Masked Baseline Word Reveal" },
  { id: "broadcast-sting", label: "Diagonal Network Blade Sting" },
  { id: "editorial-iris", label: "Aperture Frame Zoom Reveal" },
  { id: "split-curtain", label: "Dual Curtain Center Reveal" },
  { id: "stripe-pulse", label: "Audio Visualizer Bar Intro" },
  { id: "minimal-cut", label: "3-Beat Flash Typographic Cut" },
  { id: "end-screen-dual", label: "2-Slot Video End Screen" },
  { id: "credits-roll", label: "Cinema Vertical Credits Roll" }
];

function easeOutCubic(x: number): number {
  const c = Math.max(0, Math.min(1, x));
  return 1 - Math.pow(1 - c, 3);
}

function easeInOutCubic(x: number): number {
  const c = Math.max(0, Math.min(1, x));
  return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
}

function hexAlpha(hex: string, a: number): string {
  const c = hex.replace("#", "");
  if (c.length !== 6) return `rgba(255,255,255,${a})`;
  return `rgba(${parseInt(c.slice(0, 2), 16)},${parseInt(c.slice(2, 4), 16)},${parseInt(c.slice(4, 6), 16)},${a})`;
}

/**
 * Draws a single frame (tSec in [0, item.durationSec]) of any of the 10 distinct
 * broadcast-engineered video intro / outro choreographies.
 */
export function drawVideoSequenceFrame(
  ctx: CanvasRenderingContext2D,
  item: VideoTemplateItem,
  W: number,
  H: number,
  tSec: number
) {
  const dur = Math.max(1, item.durationSec);
  const p = Math.max(0, Math.min(1, tSec / dur));
  const fadeOut = p > 0.88 ? Math.max(0, 1 - (p - 0.88) / 0.12) : 1;
  const f = item.fontFamily;
  const mono = "IBM Plex Mono, Consolas, monospace";
  const sans = "Inter, system-ui, sans-serif";

  ctx.save();
  ctx.fillStyle = item.background;
  ctx.fillRect(0, 0, W, H);
  // Subtle editorial architectural tonal depth + precision top micro-grid (zero neon blobs!)
  ctx.strokeStyle = hexAlpha(item.foreground, 0.032);
  ctx.lineWidth = 1;
  const gStep = Math.max(80, Math.round(W / 12));
  for (let gx = gStep; gx < W; gx += gStep) {
    ctx.beginPath();
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, H);
    ctx.stroke();
  }
  ctx.textBaseline = "middle";
  ctx.globalAlpha = fadeOut;

  switch (item.choreography) {
    case "shutter-slate": {
      // A24 / Criterion anamorphic letterbox bars retract smoothly revealing crisp title
      const open = easeOutCubic(Math.min(1, tSec / 1.15));
      const barH = Math.round(H * (0.48 - 0.34 * open));
      const zoom = 1.06 - 0.06 * easeOutCubic(p);

      ctx.save();
      ctx.translate(W / 2, H / 2);
      ctx.scale(zoom, zoom);
      ctx.textAlign = "center";
      ctx.fillStyle = item.accent;
      ctx.font = `700 ${Math.round(H * 0.026)}px ${mono}`;
      ctx.fillText(item.eyebrow.toUpperCase(), 0, -H * 0.095);
      ctx.fillStyle = item.foreground;
      ctx.font = `800 ${Math.round(H * 0.115)}px ${f}`;
      ctx.fillText(item.title, 0, 0);
      ctx.fillStyle = item.muted;
      ctx.font = `500 ${Math.round(H * 0.032)}px ${sans}`;
      ctx.globalAlpha = fadeOut * easeOutCubic((tSec - 0.45) / 0.6);
      ctx.fillText(item.subtitle, 0, H * 0.11);
      ctx.restore();

      ctx.fillStyle = "#000000";
      ctx.fillRect(0, 0, W, barH);
      ctx.fillRect(0, H - barH, W, barH);
      ctx.fillStyle = hexAlpha(item.accent, 0.75);
      ctx.fillRect(0, barH, W, 2);
      ctx.fillRect(0, H - barH - 2, W, 2);
      break;
    }

    case "swiss-wipe": {
      // BBC / Economist architectural solid block wipe revealing sharp left-aligned Swiss typography
      const sweep = easeInOutCubic(Math.min(1, tSec / 0.9));
      const reveal = easeOutCubic(Math.min(1, (tSec - 0.28) / 0.75));
      const blockW = Math.round(W * (0.98 - 0.68 * sweep));
      ctx.fillStyle = item.accent;
      ctx.fillRect(0, 0, blockW, H);

      const lx = Math.max(blockW + W * 0.055, W * 0.36);
      ctx.save();
      ctx.globalAlpha = fadeOut * reveal;
      ctx.textAlign = "left";
      ctx.fillStyle = item.accent;
      ctx.font = `700 ${Math.round(H * 0.024)}px ${mono}`;
      ctx.fillText(item.eyebrow.toUpperCase(), lx, H * 0.36);
      ctx.fillStyle = item.foreground;
      ctx.font = `800 ${Math.round(H * 0.095)}px ${f}`;
      ctx.fillText(item.title, lx, H * 0.48 + (1 - reveal) * 28);
      ctx.fillStyle = hexAlpha(item.foreground, 0.18);
      ctx.fillRect(lx, H * 0.56, (W - lx - W * 0.06) * reveal, 2);
      ctx.fillStyle = item.muted;
      ctx.font = `500 ${Math.round(H * 0.032)}px ${sans}`;
      ctx.fillText(item.subtitle, lx, H * 0.63);
      ctx.restore();

      ctx.fillStyle = "#ffffff";
      ctx.font = `800 ${Math.round(H * 0.028)}px ${mono}`;
      ctx.fillText(item.brand.toUpperCase(), W * 0.045, H * 0.9);
      break;
    }

    case "kinetic-stack": {
      // Vox / Apple masked baseline word-by-word reveal
      const words = item.title.split(/\s+/).filter(Boolean);
      const wordSz = Math.round(H * (words.length > 3 ? 0.1 : 0.13));
      ctx.textAlign = "left";
      const padX = W * 0.09;
      words.slice(0, 4).forEach((w, idx) => {
        const local = easeOutCubic((tSec - idx * 0.22) / 0.5);
        const y = H * 0.3 + idx * wordSz * 0.96;
        ctx.save();
        ctx.beginPath();
        ctx.rect(padX, y - wordSz * 0.62, W * 0.82, wordSz * 1.15);
        ctx.clip();
        ctx.fillStyle = idx === words.length - 1 ? item.accent : item.foreground;
        ctx.font = `900 ${wordSz}px ${f}`;
        ctx.fillText(w.toUpperCase(), padX, y + (1 - local) * wordSz * 0.9);
        ctx.restore();
      });
      const subP = easeOutCubic((tSec - 0.85) / 0.5);
      ctx.globalAlpha = fadeOut * subP;
      ctx.fillStyle = item.muted;
      ctx.font = `600 ${Math.round(H * 0.03)}px ${mono}`;
      ctx.fillText(`${item.eyebrow.toUpperCase()}  ·  ${item.subtitle}`, padX, H * 0.84);
      break;
    }

    case "broadcast-sting": {
      // Sky / Reuters diagonal blade sting locking into bold 2-tier news plate
      const blade = easeOutCubic(Math.min(1, tSec / 0.65));
      const plate = easeOutCubic((tSec - 0.35) / 0.55);
      ctx.save();
      ctx.fillStyle = item.accent;
      ctx.beginPath();
      const bx = -W * 0.3 + blade * W * 1.45;
      ctx.moveTo(bx - 120, 0);
      ctx.lineTo(bx + 60, 0);
      ctx.lineTo(bx - 140, H);
      ctx.lineTo(bx - 320, H);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      const pw = Math.min(W * 0.78, W * (0.2 + 0.58 * plate));
      const px = W * 0.08;
      const py = H * 0.38;
      ctx.fillStyle = item.foreground;
      ctx.fillRect(px, py, 8, H * 0.26 * plate);
      ctx.globalAlpha = fadeOut * plate;
      ctx.fillStyle = item.accent;
      ctx.fillRect(px + 24, py, 160, 36);
      ctx.fillStyle = "#ffffff";
      ctx.font = `800 18px ${mono}`;
      ctx.textAlign = "center";
      ctx.fillText(item.brand.toUpperCase().slice(0, 12), px + 104, py + 18);
      ctx.textAlign = "left";
      ctx.fillStyle = item.muted;
      ctx.font = `700 ${Math.round(H * 0.024)}px ${mono}`;
      ctx.fillText(item.eyebrow.toUpperCase(), px + 202, py + 18);
      ctx.fillStyle = item.foreground;
      ctx.font = `900 ${Math.round(H * 0.1)}px ${f}`;
      ctx.fillText(item.title, px + 24, py + H * 0.13);
      ctx.fillStyle = item.muted;
      ctx.font = `500 ${Math.round(H * 0.032)}px ${sans}`;
      ctx.fillText(item.subtitle, px + 24, py + H * 0.225);
      ctx.fillStyle = hexAlpha(item.accent, 0.7);
      ctx.fillRect(px, py + H * 0.28, pw, 3);
      break;
    }

    case "editorial-iris": {
      // Kinfolk / Vogue expanding precision hairline aperture
      const ap = easeOutCubic(Math.min(1, tSec / 1.1));
      const fw = W * (0.28 + 0.56 * ap);
      const fh = H * (0.24 + 0.5 * ap);
      ctx.strokeStyle = hexAlpha(item.accent, 0.85);
      ctx.lineWidth = 2;
      ctx.strokeRect((W - fw) / 2, (H - fh) / 2, fw, fh);

      ctx.textAlign = "center";
      ctx.globalAlpha = fadeOut * easeOutCubic((tSec - 0.25) / 0.7);
      ctx.fillStyle = item.accent;
      ctx.font = `700 ${Math.round(H * 0.024)}px ${mono}`;
      ctx.fillText(item.eyebrow.toUpperCase(), W / 2, H * 0.37);
      ctx.fillStyle = item.foreground;
      ctx.font = `700 ${Math.round(H * 0.105)}px ${f}`;
      ctx.fillText(item.title, W / 2, H * 0.5);
      ctx.fillStyle = item.muted;
      ctx.font = `400 ${Math.round(H * 0.032)}px ${sans}`;
      ctx.fillText(item.subtitle, W / 2, H * 0.62);
      ctx.fillStyle = item.foreground;
      ctx.font = `700 ${Math.round(H * 0.02)}px ${mono}`;
      ctx.fillText(item.brand.toUpperCase(), W / 2, H * 0.88);
      break;
    }

    case "split-curtain": {
      // Netflix / HBO dual center curtains parting cleanly
      const open = easeInOutCubic(Math.min(1, (tSec - 0.15) / 0.95));
      ctx.textAlign = "center";
      ctx.fillStyle = item.accent;
      ctx.font = `700 ${Math.round(H * 0.024)}px ${mono}`;
      ctx.fillText(item.eyebrow.toUpperCase(), W / 2, H * 0.36);
      ctx.fillStyle = item.foreground;
      ctx.font = `900 ${Math.round(H * 0.125)}px ${f}`;
      ctx.fillText(item.title.toUpperCase(), W / 2, H * 0.5);
      ctx.fillStyle = item.muted;
      ctx.font = `500 ${Math.round(H * 0.032)}px ${sans}`;
      ctx.fillText(item.subtitle, W / 2, H * 0.635);

      const cw = (W / 2) * (1 - open);
      ctx.fillStyle = item.accent;
      ctx.fillRect(0, 0, cw, H);
      ctx.fillRect(W - cw, 0, cw, H);
      break;
    }

    case "stripe-pulse": {
      // Spotify / NPR dynamic audio-waveform visualizer synced behind title
      const bars = 28;
      const bw = (W * 0.68) / bars;
      const startX = W * 0.16;
      const baseY = H * 0.62;
      for (let i = 0; i < bars; i++) {
        const amp = Math.abs(Math.sin(tSec * 6.5 + i * 0.55) * Math.cos(tSec * 2.8 - i * 0.25));
        const bh = Math.max(8, amp * H * 0.28 * easeOutCubic(Math.min(1, tSec / 0.6)));
        ctx.fillStyle = i % 3 === 0 ? item.accent : hexAlpha(item.foreground, 0.24);
        ctx.fillRect(startX + i * bw + 3, baseY - bh / 2, Math.max(4, bw - 8), bh);
      }
      ctx.textAlign = "center";
      ctx.fillStyle = item.accent;
      ctx.font = `700 ${Math.round(H * 0.024)}px ${mono}`;
      ctx.fillText(item.eyebrow.toUpperCase(), W / 2, H * 0.22);
      ctx.fillStyle = item.foreground;
      ctx.font = `800 ${Math.round(H * 0.092)}px ${f}`;
      ctx.fillText(item.title, W / 2, H * 0.34);
      ctx.fillStyle = item.muted;
      ctx.font = `500 ${Math.round(H * 0.028)}px ${sans}`;
      ctx.fillText(item.subtitle, W / 2, H * 0.84);
      break;
    }

    case "minimal-cut": {
      // Apple Keynote / Pentagram crisp 3-beat flash sequence
      ctx.textAlign = "center";
      if (tSec < 1.1) {
        ctx.fillStyle = item.accent;
        ctx.font = `800 ${Math.round(H * 0.05)}px ${mono}`;
        ctx.fillText(item.brand.toUpperCase(), W / 2, H / 2);
      } else if (tSec < 2.2) {
        ctx.fillStyle = item.foreground;
        ctx.font = `700 ${Math.round(H * 0.075)}px ${f}`;
        ctx.fillText(item.eyebrow.toUpperCase(), W / 2, H / 2);
      } else {
        const settle = easeOutCubic((tSec - 2.2) / 0.45);
        ctx.fillStyle = item.foreground;
        ctx.font = `800 ${Math.round(H * 0.11)}px ${f}`;
        ctx.fillText(item.title, W / 2, H * 0.46 + (1 - settle) * 16);
        ctx.fillStyle = item.accent;
        ctx.fillRect(W / 2 - 64 * settle, H * 0.56, 128 * settle, 4);
        ctx.fillStyle = item.muted;
        ctx.font = `500 ${Math.round(H * 0.032)}px ${sans}`;
        ctx.fillText(item.subtitle, W / 2, H * 0.64);
      }
      break;
    }

    case "end-screen-dual": {
      // Authentic YouTube / Podcast End-Screen with animated self-drawing frames + Subscribe ring
      const drawP = easeOutCubic(Math.min(1, tSec / 1.0));
      const padX = W * 0.065;
      ctx.textAlign = "left";
      ctx.fillStyle = item.accent;
      ctx.font = `700 ${Math.round(H * 0.022)}px ${mono}`;
      ctx.fillText(item.eyebrow.toUpperCase(), padX, H * 0.12);
      ctx.fillStyle = item.foreground;
      ctx.font = `800 ${Math.round(H * 0.065)}px ${f}`;
      ctx.fillText(item.title, padX, H * 0.21);

      const slots = (item.creditsLines?.length ? item.creditsLines : ["WATCH NEXT", "LATEST EPISODE"]).slice(0, 2);
      const bw = W * 0.3;
      const bh = bw * (9 / 16);
      const sy = H * 0.34;
      slots.forEach((lbl, idx) => {
        const bx = padX + idx * (bw + W * 0.03);
        ctx.fillStyle = hexAlpha(item.foreground, 0.05);
        ctx.fillRect(bx, sy, bw * drawP, bh);
        ctx.strokeStyle = hexAlpha(item.foreground, 0.35);
        ctx.lineWidth = 2.5;
        ctx.strokeRect(bx, sy, bw * drawP, bh);
        if (drawP > 0.65) {
          ctx.fillStyle = item.accent;
          ctx.font = `700 14px ${mono}`;
          ctx.fillText(`0${idx + 1} · VIDEO`, bx + 20, sy + 30);
          ctx.fillStyle = item.foreground;
          ctx.font = `700 ${Math.round(H * 0.028)}px ${f}`;
          ctx.fillText(lbl, bx + 20, sy + bh - 26);
        }
      });

      // Self-drawing circular Subscribe ring
      const rx = W - padX - W * 0.095;
      const ry = sy + bh / 2;
      const rr = Math.min(W, H) * 0.115;
      ctx.strokeStyle = item.accent;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(rx, ry, rr, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * drawP);
      ctx.stroke();
      ctx.textAlign = "center";
      ctx.fillStyle = item.foreground;
      ctx.font = `800 18px ${mono}`;
      ctx.fillText("SUBSCRIBE", rx, ry - 8);
      ctx.fillStyle = item.muted;
      ctx.font = `500 14px ${sans}`;
      ctx.fillText(item.brand.slice(0, 18), rx, ry + 20);

      ctx.textAlign = "left";
      ctx.fillStyle = hexAlpha(item.foreground, 0.16);
      ctx.fillRect(padX, H * 0.87, W - padX * 2, 1);
      ctx.fillStyle = item.muted;
      ctx.font = `500 20px ${sans}`;
      ctx.fillText(item.subtitle, padX, H * 0.92);
      break;
    }

    case "credits-roll": {
      // Two-column cinema end credits roll (LEFT = mono role, RIGHT = serif name)
      const lines = item.creditsLines?.length
        ? item.creditsLines
        : ["Directed By", "DRIX Studio", "Edit & Color", "Post Production Lab", "Sound & Mix", "Studio A"];
      const pairs: Array<[string, string]> = [];
      for (let i = 0; i < lines.length; i += 2) {
        pairs.push([lines[i] || "", lines[i + 1] || ""]);
      }
      const totalTravel = H + pairs.length * 96;
      const startY = H * 0.84 - p * totalTravel * 0.82;
      pairs.forEach(([role, name], idx) => {
        const y = startY + idx * 88;
        if (y < -40 || y > H + 40) return;
        ctx.textAlign = "right";
        ctx.fillStyle = item.accent;
        ctx.font = `700 ${Math.round(H * 0.026)}px ${mono}`;
        ctx.fillText(role.toUpperCase(), W / 2 - 28, y);
        ctx.textAlign = "left";
        ctx.fillStyle = item.foreground;
        ctx.font = `700 ${Math.round(H * 0.052)}px ${f}`;
        ctx.fillText(name, W / 2 + 28, y);
      });
      ctx.textAlign = "center";
      if (p > 0.72) {
        const hold = easeOutCubic((p - 0.72) / 0.18);
        ctx.globalAlpha = fadeOut * hold;
        ctx.fillStyle = item.background;
        ctx.fillRect(0, 0, W, H);
        ctx.strokeStyle = hexAlpha(item.accent, 0.55);
        ctx.lineWidth = 1.5;
        ctx.strokeRect(W * 0.12, H * 0.16, W * 0.76, H * 0.68);
        ctx.fillStyle = item.foreground;
        ctx.font = `800 ${Math.round(H * 0.088)}px ${f}`;
        ctx.fillText(item.title, W / 2, H * 0.46);
        ctx.fillStyle = item.accent;
        ctx.font = `700 18px ${mono}`;
        ctx.fillText(item.brand.toUpperCase(), W / 2, H * 0.58);
      }
      break;
    }
  }

  // Crisp cinema edition frame stamp bottom-right on all non-outro frames
  if (item.choreography !== "credits-roll" && item.choreography !== "end-screen-dual") {
    ctx.globalAlpha = fadeOut * 0.55;
    ctx.textAlign = "right";
    ctx.fillStyle = item.muted;
    ctx.font = `600 ${Math.max(10, Math.round(H * 0.019))}px ${mono}`;
    const sec = Math.floor(tSec);
    const frm = Math.floor((tSec % 1) * 24);
    ctx.fillText(`TC 00:00:0${sec}:${String(frm).padStart(2, "0")}  ·  ${item.brand.toUpperCase()}`, W - W * 0.045, H * 0.94);
    ctx.textAlign = "left";
    ctx.fillStyle = item.accent;
    ctx.fillRect(W * 0.045, H * 0.935, W * 0.12 * p, 2);
  }

  ctx.restore();
}

/**
 * Synthesizes real stereo Web Audio music/SFX synchronized to the video intro/outro duration.
 * Works 100% offline with zero external audio files. Pass a `MediaStreamAudioDestinationNode`
 * to embed the audio straight into exported WebM/MP4 videos via MediaRecorder!
 */
export function scheduleVideoSoundtrack(
  ctx: AudioContext,
  soundtrack: VideoSoundtrackId,
  durationSec: number,
  target?: AudioNode
) {
  if (soundtrack === "none") return;
  const out = ctx.createGain();
  out.gain.value = 0.7;
  out.connect(target ?? ctx.destination);
  const t0 = ctx.currentTime + 0.04;

  const tone = (freq: number, start: number, dur: number, type: OscillatorType, vol: number, endFreq?: number) => {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0 + start);
    if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, t0 + start + dur);
    g.gain.setValueAtTime(0.0001, t0 + start);
    g.gain.linearRampToValueAtTime(vol, t0 + start + Math.min(0.08, dur * 0.25));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + start + dur);
    osc.connect(g);
    g.connect(out);
    osc.start(t0 + start);
    osc.stop(t0 + start + dur + 0.05);
  };

  if (soundtrack === "cinema-hit") {
    tone(110, 0, durationSec * 0.75, "sine", 0.35, 55);
    tone(82.41, 0.25, durationSec * 0.65, "triangle", 0.22);
    tone(220, 0.6, durationSec * 0.8, "sine", 0.14);
    tone(329.63, 0.65, durationSec * 0.75, "triangle", 0.09);
  } else if (soundtrack === "news-sting") {
    tone(392, 0.05, 0.24, "triangle", 0.22);
    tone(493.88, 0.22, 0.24, "triangle", 0.22);
    tone(587.33, 0.4, 0.3, "triangle", 0.25);
    tone(196, 0.65, Math.max(1.2, durationSec - 0.8), "sawtooth", 0.06);
    tone(783.99, 0.65, Math.max(1.2, durationSec - 0.8), "sine", 0.16);
  } else if (soundtrack === "podcast-groove") {
    [220, 261.63, 329.63, 392].forEach((f, i) => tone(f, 0.1 + i * 0.08, durationSec * 0.7, "sine", 0.1));
    [246.94, 293.66, 369.99, 440].forEach((f, i) => tone(f, durationSec * 0.45 + i * 0.07, durationSec * 0.5, "triangle", 0.08));
  } else if (soundtrack === "minimal-chime") {
    tone(523.25, 0.1, 1.8, "sine", 0.16);
    tone(783.99, 0.35, 2.2, "sine", 0.14);
    tone(1046.5, 0.75, Math.max(1.5, durationSec - 0.9), "sine", 0.08);
  } else if (soundtrack === "stadium-drive") {
    const beats = Math.min(8, Math.floor(durationSec * 2));
    for (let i = 0; i < beats; i++) {
      tone(135, i * 0.5, 0.22, "sine", 0.32, 46);
    }
    tone(110, 0.4, durationSec * 0.7, "sawtooth", 0.07, 164.81);
  } else if (soundtrack === "sanctuary-pad") {
    [130.81, 196, 246.94, 293.66, 329.63].forEach((f, i) =>
      tone(f, 0.05 + i * 0.12, durationSec * 0.9, "sine", 0.07)
    );
  } else if (soundtrack === "acoustic-warm") {
    [261.63, 329.63, 392, 523.25, 392, 659.25].forEach((f, i) =>
      tone(f, 0.08 + i * 0.28, 1.4, "triangle", 0.12)
    );
  } else if (soundtrack === "outro-resolve") {
    [349.23, 440, 523.25].forEach(f => tone(f, 0.08, 1.2, "sine", 0.1));
    [261.63, 329.63, 392, 523.25].forEach(f => tone(f, 1.15, Math.max(1.8, durationSec - 1.25), "sine", 0.11));
  }
}
