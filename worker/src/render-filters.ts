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
