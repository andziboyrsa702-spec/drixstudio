export type CompositeClipSettings = {
  transform?: { opacity?: number };
  chromaKey?: {
    enabled?: boolean;
    color?: string;
    similarity?: number;
    blend?: number;
  };
  transitionIn?: "none" | "cross-dissolve" | "dip-to-black";
};

/** Build filters at composition time so chroma-key alpha survives the H.264 intermediates. */
export function buildClipCompositeVideoFilters(
  clip: CompositeClipSettings,
  timelineStart: number,
  clipDuration: number
): string {
  const safeStart = Number.isFinite(timelineStart) ? Math.max(0, timelineStart) : 0;
  const safeDuration = Number.isFinite(clipDuration) ? Math.max(0, clipDuration) : 0;
  // Keep clip-local PTS while evaluating fades; shift to absolute timeline
  // time only after all time-relative alpha operations have completed.
  const filters = ["format=yuva420p"];

  if (clip.chromaKey?.enabled) {
    const rawColor = String(clip.chromaKey.color ?? "#00b140").trim().replace(/^#/, "");
    const color = /^[0-9a-fA-F]{6}$/.test(rawColor) ? rawColor : "00b140";
    const similarity = clamp(clip.chromaKey.similarity ?? 0.22, 0.05, 0.55);
    const blend = clamp(clip.chromaKey.blend ?? 0.08, 0, 0.3);
    filters.push(`chromakey=0x${color}:${similarity.toFixed(2)}:${blend.toFixed(2)}`);
  }

  if (clip.transitionIn === "cross-dissolve" && safeDuration > 0) {
    const transitionDuration = Math.min(0.6, safeDuration / 3);
    filters.push(`fade=t=in:st=0:d=${transitionDuration.toFixed(3)}:alpha=1`);
  }

  const opacity = clamp(clip.transform?.opacity ?? 100, 0, 100) / 100;
  if (opacity < 0.999) {
    filters.push(`lut=a='val*${opacity.toFixed(3)}'`);
  }

  filters.push(`setpts=PTS-STARTPTS+${safeStart.toFixed(4)}/TB`);
  return filters.join(",");
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, Number.isFinite(value) ? value : min));
}

export type VideoTrackId = "V1" | "V2" | "V3";
export type AudioTrackMuteState = {
  a1Muted?: boolean;
  a2Muted?: boolean;
  a3Muted?: boolean;
};

/** Video clip source audio follows the matching A1/A2/A3 track mute control. */
export function isVideoClipAudioMuted(
  trackId: VideoTrackId,
  trackStates: AudioTrackMuteState
): boolean {
  if (trackId === "V1") return trackStates.a1Muted === true;
  if (trackId === "V2") return trackStates.a2Muted === true;
  return trackStates.a3Muted === true;
}


export type AnimatedTransformSettings = {
  transform?: { scale?: number; x?: number; y?: number };
  keyframes?: { enabled?: boolean; endScale?: number; endX?: number; endY?: number };
};

/**
 * Build a frame-evaluated FFmpeg motion chain matching the editor's existing
 * linear start-to-end scale and position keyframes. The zoompan input is
 * pre-sized so its zoom factor never needs to drop below 1.
 */
export function buildAnimatedTransformFilters(
  clip: AnimatedTransformSettings,
  width: number,
  height: number,
  fps: number,
  duration: number
): string[] | null {
  if (!clip.keyframes?.enabled) return null;
  const safeWidth = Math.max(2, Math.floor(width / 2) * 2);
  const safeHeight = Math.max(2, Math.floor(height / 2) * 2);
  const safeFps = clamp(fps, 1, 120);
  const safeDuration = Math.max(1 / safeFps, Number.isFinite(duration) ? duration : 1 / safeFps);
  const startScale = clamp(clip.transform?.scale ?? 100, 25, 250);
  const endScale = clamp(clip.keyframes.endScale ?? startScale, 25, 250);
  const startX = clamp(clip.transform?.x ?? 0, -50, 50);
  const endX = clamp(clip.keyframes.endX ?? startX, -50, 50);
  const startY = clamp(clip.transform?.y ?? 0, -50, 50);
  const endY = clamp(clip.keyframes.endY ?? startY, -50, 50);
  const minimumScale = Math.min(startScale, endScale);
  const inputWidth = Math.max(2, Math.round((safeWidth * 100) / minimumScale / 2) * 2);
  const inputHeight = Math.max(2, Math.round((safeHeight * 100) / minimumScale / 2) * 2);
  const progress = `min(1\\,on/(${safeFps.toFixed(4)}*${safeDuration.toFixed(4)}))`;
  const scale = `(${startScale.toFixed(4)}+(${(endScale - startScale).toFixed(4)})*${progress})`;
  const x = `(${startX.toFixed(4)}+(${(endX - startX).toFixed(4)})*${progress})`;
  const y = `(${startY.toFixed(4)}+(${(endY - startY).toFixed(4)})*${progress})`;
  const zoom = `max(1\\,${scale}/${minimumScale.toFixed(4)})`;
  const cropX = `max(0\\,min(iw-iw/zoom\\,(iw-iw/zoom)/2-(${x}/100)*(iw/zoom)))`;
  const cropY = `max(0\\,min(ih-ih/zoom\\,(ih-ih/zoom)/2-(${y}/100)*(ih/zoom)))`;
  const aspectMode = minimumScale > 100 ? "increase" : "decrease";
  const sizing = minimumScale > 100
    ? `scale=${inputWidth}:${inputHeight}:force_original_aspect_ratio=${aspectMode},crop=${inputWidth}:${inputHeight}`
    : `scale=${inputWidth}:${inputHeight}:force_original_aspect_ratio=${aspectMode},pad=${inputWidth}:${inputHeight}:(ow-iw)/2:(oh-ih)/2`;
  return [
    `fps=${safeFps.toFixed(4)}`,
    sizing,
    `zoompan=z='${zoom}':x='${cropX}':y='${cropY}':d=1:s=${safeWidth}x${safeHeight}:fps=${safeFps.toFixed(4)}`
  ];
}
