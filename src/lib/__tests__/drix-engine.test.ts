import assert from "node:assert/strict";
import test from "node:test";
import {
  DRIX_ANIMATIONS_COMBO,
  DRIX_ANIMATIONS_IN,
  DRIX_ANIMATIONS_OUT,
  DRIX_CAPTION_ART_EFFECTS,
  DRIX_CAPTION_CATEGORIES,
  DRIX_CAPTION_LAYOUTS,
  DRIX_CAPTION_MOTIONS,
  DRIX_CAPTION_STYLES,
  DRIX_FILTERS,
  DRIX_MASKS,
  DRIX_SFX_LIBRARY,
  DRIX_SPEED_CURVES,
  DRIX_STICKERS,
  DRIX_TRANSITIONS,
  DRIX_VIDEO_EFFECTS,
  DRIX_VOICE_EFFECTS,
  CAPTION_LANGUAGES,
  DRIX_AUDIO_GENERATOR_PRESETS,
  DRIX_CROP_PRESETS,
  analyzeAutoColorFromPixels,
  analyzeAutoReframeFromPixels,
  analyzeCameraTracking,
  analyzeVideoStabilization,
  canDirectDownloadOriginalClip,
  cleanCaptionFillerWords,
  computeMonitorStageSize,
  computeSpeechWavSampleRate,
  detectAudioBeatsFromSamples,
  encodeMonoPcm16Wav,
  estimateCaptionWordTimings,
  evaluateCameraTrackAtTime,
  evaluateClipAnimationState,
  evaluateDualTransitionLayers,
  evaluateEffectMotion,
  evaluateKeyframeTrack,
  evaluateStabilizationOffset,
  evaluateStickerAnimation,
  evaluateTransitionState,
  generateDrixSfxWav,
  generateStudioAudioTrackWav,
  getActiveCaptionWordIndex,
  getActiveCaptionWordState,
  getCaptionStyleDef,
  getCropClipPathCss,
  getMaskClipPathCss,
  matchAudioPresetFromPrompt,
  resolveStickerIconKind,
  sampleSpeedCurvePoints,
  splitCaptionsIntoViralChunks
} from "../drix-engine.js";
import { Mp4Muxer, buildAacAudioSpecificConfig } from "../mp4-muxer.js";
import {
  PRO_VFX_PRESETS,
  applyCubeLutToImageData,
  applyPosterizeTime,
  buildCurveLut256,
  createBuiltInCubeLut,
  evaluateCubicBezierEasing,
  hasActiveProVfx,
  mergeProVfxWithAdjustments,
  parseCubeLutText
} from "../drix-pro-vfx.js";
import { applyBackgroundRemovalToImageData } from "../background-removal.js";
import {
  buildRtmpFfmpegArgs,
  buildRtmpFfmpegTeeArgs,
  buildTeeMuxerOutput,
  buildVideoEncoderArgs,
  diagnoseRtmpFailure,
  escapeTeeOptionValue,
  getVideoEncoderLabel,
  parseRtmpsTargetUrl,
  validateRtmpTargetUrl,
  verifyRtmpRelayToken
} from "../live-rtmp-relay.js";
import {
  closeRemoteRoom,
  createOrReuseRemoteRoom,
  enqueueRemoteMobileCommand,
  getRemoteRoomForDevice,
  pairRemoteDeviceWithCode,
  setRemoteDeviceApproval,
  syncRemoteHostState
} from "../live-remote-store.js";
import { resolveBroadcastEncoderProfile } from "../live-broadcast-engine.js";
import {
  EXTRA_PRO_FILTERS,
  KEN_BURNS_PRESETS,
  LETTERBOX_PRESETS,
  PIP_FRAME_PRESETS,
  alignClipsToBeats,
  alignScriptToSpeechSegments,
  autoCapitalizeCaptions,
  buildColorWheelFilterCss,
  buildKenBurnsKeyframes,
  closeTimelineGaps,
  computeAutoWhiteBalanceFromRgb,
  computeColorMatchGrade,
  computeMagneticSnap,
  computeProjectDiagnostics,
  computeTrackAppendTime,
  equalizeClipDurations,
  extractWorkRange,
  findReplaceCaptions,
  getAssetFilmstripSlice,
  getPipFrameClipPath,
  mergeShortCaptionCues,
  moveSelectedClipsGroup,
  packTrackSequentially,
  rateStretchClip,
  reorderClipByDirection,
  replaceClipMedia,
  reverseClipOrder,
  rippleTrimClipEdge,
  rollAdjacentEditPoint,
  selectTrackForward,
  shiftCaptionsTiming,
  slipClipSource,
  splitAllClipsAtTimestamp,
  splitClipAtTimestamp,
  swapTimelineClips
} from "../drix-pro-nle.js";
import { COLOR_PRESETS, DEFAULT_COLOR_GRADE, DEFAULT_COLOR_WHEELS, evaluateSpeedCurve } from "../types.js";
import { buildMediaCacheKey, selectPrefetchAssetOrder } from "../drix-media-cache.js";
import { DRIX_FONTS } from "../drix-fonts-textures.js";
import {
  SOCIAL_PLATFORM_LIST,
  buildPlatformIngestUrl,
  isBareRtmpServerUrl,
  isSocialPlatformId,
  sanitizeReturnPath
} from "../social-platforms.js";
import {
  createOAuthConnectTicket,
  deleteUserConnection,
  getUserConnectionWithSecrets,
  listUserConnections,
  saveUserConnection,
  verifyOAuthConnectTicket
} from "../social-connections-store.js";

test("DRIX catalogs ship full transitions, animations, effects, filters, masks, stickers, SFX and voice presets", () => {
  assert.ok(DRIX_TRANSITIONS.length >= 30);
  assert.ok(DRIX_ANIMATIONS_IN.length >= 10);
  assert.ok(DRIX_ANIMATIONS_OUT.length >= 8);
  assert.ok(DRIX_ANIMATIONS_COMBO.length >= 6);
  assert.ok(DRIX_VIDEO_EFFECTS.length >= 24);
  assert.ok(DRIX_FILTERS.length >= 20);
  assert.equal(DRIX_MASKS.length, 8);
  assert.ok(DRIX_CAPTION_STYLES.length >= 200, `Expected at least 200 caption templates, got ${DRIX_CAPTION_STYLES.length}`);
  assert.equal(DRIX_CAPTION_STYLES.length, 204);
  assert.ok(DRIX_STICKERS.length >= 36);
  assert.equal(DRIX_SFX_LIBRARY.length, 12);
  assert.equal(DRIX_VOICE_EFFECTS.length, 9);
  assert.equal(DRIX_SPEED_CURVES.length, 9);

  for (const f of DRIX_FILTERS) {
    assert.ok(f.name in COLOR_PRESETS, `Filter preset missing in COLOR_PRESETS: ${f.name}`);
  }
});

test("every DRIX transition evaluates cleanly at start, mid, and end without NaN", () => {
  for (const tr of DRIX_TRANSITIONS) {
    for (const p of [0, 0.25, 0.5, 0.9, 1]) {
      const state = evaluateTransitionState(tr.id, p);
      assert.ok(Number.isFinite(state.opacity));
      assert.ok(Number.isFinite(state.scale));
      assert.ok(Number.isFinite(state.translateXPct));
      assert.ok(Number.isFinite(state.translateYPct));
      assert.ok(Number.isFinite(state.rotateDeg));
      assert.ok(Number.isFinite(state.blurPx));
      assert.ok(Number.isFinite(state.flashAlpha));
    }
    const done = evaluateTransitionState(tr.id, 1);
    assert.equal(done.opacity, 1);
    assert.equal(done.scale, 1);
    assert.equal(done.flashAlpha, 0);
  }
});

test("clip In/Out/Combo animations, masks, speed curves, and effect motion stay bounded", () => {
  const anim = evaluateClipAnimationState(
    { in: "bounce-in", out: "fade-out", combo: "pulse-beat", inDuration: 0.5, outDuration: 0.5 },
    0.25,
    4.0
  );
  assert.ok(Number.isFinite(anim.scale) && anim.scale > 0);
  const leaving = evaluateClipAnimationState(
    { in: "none", out: "fade-out", combo: "none", inDuration: 0.5, outDuration: 0.5 },
    3.9,
    4.0
  );
  assert.ok(leaving.opacity < 0.5);

  for (const mk of DRIX_MASKS) {
    const css = getMaskClipPathCss({ kind: mk.id, x: 50, y: 50, scale: 75, rotation: 0, feather: 5, invert: false });
    if (mk.id === "none") assert.equal(css, undefined);
    else assert.ok(typeof css === "string" && css.length > 5);
  }

  for (const sc of DRIX_SPEED_CURVES) {
    const rate = evaluateSpeedCurve(sc.id, 0.5);
    assert.ok(rate >= 0.25 && rate <= 4.0);
  }

  const shake = evaluateEffectMotion("shake", 0.3);
  assert.ok(Number.isFinite(shake.dxPct) && shake.scale > 1);
  const stk = evaluateStickerAnimation("wiggle", 0.5);
  assert.ok(Number.isFinite(stk.rotDeg));
});

test("viral caption chunking and karaoke word index track active spoken words accurately", () => {
  const cues = [
    { id: "c1", start: 0, end: 6, speaker: "", text: "This is a full DRIX style viral auto caption test" }
  ];
  const chunked = splitCaptionsIntoViralChunks(cues, 3);
  assert.equal(chunked.length, 4);
  assert.equal(chunked[0].text, "This is a");
  assert.equal(getActiveCaptionWordIndex(chunked[0], 0.1), 0);
  assert.equal(getActiveCaptionWordIndex(chunked[0], chunked[0].end - 0.05), 2);
});

test("synthesized DRIX SFX produces valid 16-bit PCM RIFF/WAVE bytes for all 12 sounds", () => {
  for (const sfx of DRIX_SFX_LIBRARY) {
    const wav = generateDrixSfxWav(sfx.id, 22050);
    assert.ok(wav.byteLength > 1000, `SFX ${sfx.id} WAV too small`);
    assert.equal(String.fromCharCode(wav[0], wav[1], wav[2], wav[3]), "RIFF");
    assert.equal(String.fromCharCode(wav[8], wav[9], wav[10], wav[11]), "WAVE");
  }
});

test("Auto Beat Sync detects periodic audio beats and estimates BPM", () => {
  const sr = 8000;
  const durationSec = 4;
  const samples = new Float32Array(sr * durationSec);
  // Inject 120 BPM impulses every 0.5s
  for (let beatSec = 0.5; beatSec < durationSec; beatSec += 0.5) {
    const startIdx = Math.floor(beatSec * sr);
    for (let i = 0; i < 400 && startIdx + i < samples.length; i++) {
      samples[startIdx + i] = Math.sin((i / sr) * Math.PI * 2 * 120) * Math.exp(-i / 140) * 0.9;
    }
  }
  const result = detectAudioBeatsFromSamples(samples, sr, { sensitivity: 1.4, minGapSec: 0.35 });
  assert.ok(result.beats.length >= 5, `Expected at least 5 beats, got ${result.beats.length}`);
  assert.ok(result.estimatedBpm >= 105 && result.estimatedBpm <= 135, `Unexpected BPM: ${result.estimatedBpm}`);
});

test("Auto Color lifts underexposed frames and Auto Reframe tracks off-center subjects", () => {
  // Dark blue-tinted 16x16 frame
  const dark = new Uint8ClampedArray(16 * 16 * 4);
  for (let i = 0; i < 16 * 16; i++) {
    dark[i * 4] = 35;
    dark[i * 4 + 1] = 45;
    dark[i * 4 + 2] = 85;
    dark[i * 4 + 3] = 255;
  }
  const grade = analyzeAutoColorFromPixels(dark, 16, 16);
  assert.ok(grade.exposure > 10, "Underexposed frame must receive positive exposure lift");
  assert.ok(grade.temperature > 0, "Blue-tinted frame must warm up temperature");

  // High-contrast subject placed on the right side of a 32x18 frame
  const frame = new Uint8ClampedArray(32 * 18 * 4);
  for (let y = 0; y < 18; y++) {
    for (let x = 22; x < 30; x++) {
      const idx = (y * 32 + x) * 4;
      frame[idx] = 220;
      frame[idx + 1] = 150;
      frame[idx + 2] = 110;
      frame[idx + 3] = 255;
    }
  }
  const reframe = analyzeAutoReframeFromPixels(frame, 32, 18);
  assert.ok(reframe.xPct < 0, `Right-side subject should shift left (negative xPct), got ${reframe.xPct}`);
});

test("multi-point keyframes interpolate smoothly with easing, crop generates valid inset CSS, and speed curves sample cleanly", () => {
  const kf = {
    enabled: true,
    endScale: 100,
    endX: 0,
    endY: 0,
    points: [
      { id: "k1", time: 0, scale: 100, x: 0, y: 0, rotation: 0, opacity: 100, easing: "linear" as const },
      { id: "k2", time: 2, scale: 140, x: 10, y: -10, rotation: 20, opacity: 50, easing: "ease-in-out" as const }
    ]
  };
  const base = { scale: 100, x: 0, y: 0, rotation: 0, opacity: 100, flipH: false };
  const mid = evaluateKeyframeTrack(kf, base, 1, 4);
  assert.equal(Math.round(mid.scale), 120);
  assert.equal(Math.round(mid.rotation), 10);
  assert.equal(Math.round(mid.opacity), 75);

  const end = evaluateKeyframeTrack(kf, base, 3, 4);
  assert.equal(end.scale, 140);
  assert.equal(end.x, 10);

  assert.equal(getCropClipPathCss({ top: 0, right: 0, bottom: 0, left: 0 }), undefined);
  assert.equal(getCropClipPathCss(DRIX_CROP_PRESETS[1].crop), "inset(12.0% 0.0% 12.0% 0.0%)");

  const sampled = sampleSpeedCurvePoints("velocity", 20);
  assert.equal(sampled.length, 21);
  assert.ok(sampled.every(pt => Number.isFinite(pt.x) && Number.isFinite(pt.y)));
});

test("broadcast overlays use pure vector iconKind with zero emojis and zero purple/AI colors", () => {
  const emojiRegex = /[\u{1F300}-\u{1FAFF}\u2600-\u27BF]/u;
  const bannedColors = new Set(["#7c3aed", "#a855f7", "#c084fc", "#ec4899", "#fb7185", "#e11d48"]);

  for (const stk of DRIX_STICKERS) {
    assert.ok(stk.iconKind && stk.iconKind.length > 0, `Missing iconKind on ${stk.id}`);
    assert.equal(resolveStickerIconKind(stk.id, stk.iconKind), stk.iconKind);
    assert.equal(emojiRegex.test(stk.glyph), false, `Emoji found in glyph of ${stk.id}`);
    assert.equal(emojiRegex.test(stk.label), false, `Emoji found in label of ${stk.id}`);
    if (stk.badgeText) assert.equal(emojiRegex.test(stk.badgeText), false, `Emoji found in badgeText of ${stk.id}`);
    if (stk.bgColor) assert.equal(bannedColors.has(stk.bgColor.toLowerCase()), false, `Banned color in ${stk.id}`);
  }

  for (const f of DRIX_FILTERS) {
    assert.equal(bannedColors.has(f.swatch.toLowerCase()), false, `Banned filter swatch color in ${f.name}`);
  }
});

test("optical video stabilization, camera tracking, studio audio generator, and filler cleanup work deterministically", () => {
  const makeBlockFrame = (time: number, bx: number, by: number, w = 32, h = 24) => {
    const rgba = new Uint8ClampedArray(w * h * 4);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const idx = (y * w + x) * 4;
        const inside = Math.abs(x - bx) <= 3 && Math.abs(y - by) <= 3;
        const v = inside ? 240 : 20;
        rgba[idx] = v;
        rgba[idx + 1] = v;
        rgba[idx + 2] = v;
        rgba[idx + 3] = 255;
      }
    }
    return { time, width: w, height: h, rgba };
  };

  // Stabilization on jittery frames
  const shaky = [
    makeBlockFrame(0, 16, 12),
    makeBlockFrame(0.5, 19, 12),
    makeBlockFrame(1.0, 13, 12),
    makeBlockFrame(1.5, 18, 12),
    makeBlockFrame(2.0, 16, 12)
  ];
  const stab = analyzeVideoStabilization(shaky, "recommended");
  assert.equal(stab.enabled, true);
  assert.equal(stab.samples.length, shaky.length);
  assert.ok(stab.zoomScale > 1.05);
  const off = evaluateStabilizationOffset(stab, 0.75);
  assert.ok(Number.isFinite(off.dxPct) && Number.isFinite(off.dyPct) && off.scale > 1);

  // Camera tracking on steadily moving subject
  const moving = [
    makeBlockFrame(0, 10, 12),
    makeBlockFrame(0.5, 13, 12),
    makeBlockFrame(1.0, 16, 12),
    makeBlockFrame(1.5, 19, 12)
  ];
  const pts = analyzeCameraTracking(moving, (10 / 32) * 100, (12 / 24) * 100);
  assert.equal(pts.length, moving.length);
  assert.ok(pts[pts.length - 1].x > pts[0].x, `Expected tracker x to move right: ${pts[0].x} -> ${pts[pts.length - 1].x}`);
  const trkEval = evaluateCameraTrackAtTime(
    { enabled: true, mode: "lock-camera", targetX: 31, targetY: 50, points: pts },
    0.75
  );
  assert.ok(trkEval && Number.isFinite(trkEval.lockDxPct) && trkEval.lockScale > 1);

  // Studio Audio Generator across all 10 presets
  assert.equal(DRIX_AUDIO_GENERATOR_PRESETS.length, 10);
  assert.equal(matchAudioPresetFromPrompt("soft studio rain ambience"), "soft-rain");
  assert.equal(matchAudioPresetFromPrompt("broadcast news bed"), "broadcast-bed");
  for (const preset of DRIX_AUDIO_GENERATOR_PRESETS) {
    const wav = generateStudioAudioTrackWav(preset.id, { durationSec: 2, bpm: preset.defaultBpm, sampleRate: 11025 });
    assert.ok(wav.byteLength > 4000, `Audio generator WAV too small for ${preset.id}`);
    assert.equal(String.fromCharCode(wav[0], wav[1], wav[2], wav[3]), "RIFF");
    assert.equal(String.fromCharCode(wav[8], wav[9], wav[10], wav[11]), "WAVE");
  }

  // Spoken languages & filler-word cleanup
  assert.ok(CAPTION_LANGUAGES.length >= 12);
  const cleaned = cleanCaptionFillerWords([
    { id: "c1", start: 0, end: 2, speaker: "Speaker", text: "Um, welcome uh everyone to DRIX Studio" },
    { id: "c2", start: 2, end: 3, speaker: "Speaker", text: "uhh hmm" }
  ]);
  assert.equal(cleaned.length, 1);
  assert.equal(cleaned[0].text, "welcome everyone to DRIX Studio");
});

test("Pro NLE engine: 32 LUTs, 3-way color wheels, Auto WB, Color Match, Ken Burns, PIP frames, letterbox, captions & timeline batch ops", () => {
  // 32 total filters (20 base + 12 Pro Cinema LUTs)
  assert.equal(EXTRA_PRO_FILTERS.length, 12);
  assert.ok(DRIX_FILTERS.length >= 32, `Expected >= 32 filters, got ${DRIX_FILTERS.length}`);
  for (const extra of EXTRA_PRO_FILTERS) {
    assert.ok(extra.name in COLOR_PRESETS, `Missing extra Pro LUT in COLOR_PRESETS: ${extra.name}`);
  }

  // 3-Way Color Wheels CSS builder
  assert.equal(buildColorWheelFilterCss(DEFAULT_COLOR_WHEELS), "");
  const gradedWheelCss = buildColorWheelFilterCss({
    ...DEFAULT_COLOR_WHEELS,
    liftR: 20,
    gammaG: -15,
    gainB: 25
  });
  assert.ok(gradedWheelCss.length > 0);
  assert.ok(gradedWheelCss.includes("brightness(") || gradedWheelCss.includes("hue-rotate(") || gradedWheelCss.includes("contrast("));

  // Auto White Balance & Color Match
  const wb = computeAutoWhiteBalanceFromRgb(95, 110, 165, DEFAULT_COLOR_GRADE);
  assert.ok(wb.temperature > 0, "Blue-cast frame must get warm Auto WB correction");
  const refRgba = new Uint8ClampedArray(64 * 4);
  const tgtRgba = new Uint8ClampedArray(64 * 4);
  for (let i = 0; i < 64; i++) {
    refRgba[i * 4] = 200; refRgba[i * 4 + 1] = 175; refRgba[i * 4 + 2] = 140; refRgba[i * 4 + 3] = 255;
    tgtRgba[i * 4] = 90;  tgtRgba[i * 4 + 1] = 100; tgtRgba[i * 4 + 2] = 130; tgtRgba[i * 4 + 3] = 255;
  }
  const matched = computeColorMatchGrade(refRgba, tgtRgba);
  assert.ok(matched.exposure > 0, "Darker target matched to brighter reference must gain exposure");
  assert.ok(matched.temperature > 0, "Cooler target matched to warmer reference must warm up");

  // Ken Burns keyframe generator across all 6 presets
  assert.equal(KEN_BURNS_PRESETS.length, 6);
  for (const kb of KEN_BURNS_PRESETS) {
    const pts = buildKenBurnsKeyframes(kb.id, 5);
    assert.ok(pts.length >= 2);
    assert.equal(pts[0].time, 0);
    assert.equal(pts[pts.length - 1].time, 5);
  }

  // PIP frame shapes & cinema letterbox
  assert.equal(PIP_FRAME_PRESETS.length, 8);
  assert.equal(getPipFrameClipPath("none"), undefined);
  assert.ok(getPipFrameClipPath("circle")?.includes("circle("));
  assert.ok(getPipFrameClipPath("broadcast-card")?.includes("inset("));
  assert.equal(LETTERBOX_PRESETS.length, 5);

  // Offline script-to-speech caption alignment & batch caption utilities
  const aligned = alignScriptToSpeechSegments(
    [
      { start: 0.5, end: 2.5 },
      { start: 3.0, end: 5.5 }
    ],
    "Welcome to DRIX Studio. Everything runs locally and fast.",
    4
  );
  assert.ok(aligned.length >= 2);
  assert.ok(aligned[0].start >= 0.5);

  const shifted = shiftCaptionsTiming(aligned, 0.5);
  assert.equal(shifted[0].start, Number((aligned[0].start + 0.5).toFixed(2)));

  const replaced = findReplaceCaptions(aligned, "DRIX", "PRO");
  assert.ok(replaced.count >= 1);
  assert.ok(replaced.cues.some(c => c.text.includes("PRO")));

  const capped = autoCapitalizeCaptions([
    { id: "x1", start: 0, end: 0.8, speaker: "", text: "hello world" },
    { id: "x2", start: 0.9, end: 1.5, speaker: "", text: "second bit" }
  ]);
  assert.equal(capped[0].text, "Hello world");
  const merged = mergeShortCaptionCues(capped, 1.2);
  assert.equal(merged.length, 1);

  // Timeline gap closing, equalizing, reversing, beat alignment & diagnostics
  const sampleClips = [
    { id: "a", trackId: "V1" as const, startTime: 0, trimStart: 0, trimEnd: 4, duration: 10, speed: 1 },
    { id: "b", trackId: "V1" as const, startTime: 7, trimStart: 0, trimEnd: 5, duration: 10, speed: 1 }
  ];
  const closed = closeTimelineGaps(sampleClips, "V1");
  assert.equal(closed[1].startTime, 4);

  const eqClips = equalizeClipDurations(sampleClips, 2);
  assert.equal(eqClips[0].trimEnd - eqClips[0].trimStart, 2);
  assert.equal(eqClips[1].startTime, 2);

  const reversed = reverseClipOrder(sampleClips);
  assert.equal(reversed[0].id, "b");
  assert.equal(reversed[0].startTime, 0);

  const beatAligned = alignClipsToBeats(sampleClips, [0.5, 2.0, 3.5]);
  assert.equal(beatAligned[0].startTime, 0.5);
  assert.equal(beatAligned[1].startTime, 2.0);

  const diag = computeProjectDiagnostics({
    clips: sampleClips,
    captionsCount: 3,
    hasCover: true,
    resolution: "1080p",
    fps: 30,
    hasMutedA1: false
  });
  assert.ok(diag.some(d => d.id === "gaps" && d.severity === "warn"), "Should flag the 3s gap on V1");
});

test("DRIX Pro Timeline engine: append without overlap, magnetic pack, drag-to-swap, reorder, snap, and media swap", () => {
  const clips = [
    { id: "c1", assetId: "a1", name: "Intro.mp4", url: "blob:1", trackId: "V1" as const, startTime: 0, trimStart: 0, trimEnd: 3, duration: 8, speed: 1 },
    { id: "c2", assetId: "a2", name: "Main.mp4", url: "blob:2", trackId: "V1" as const, startTime: 3, trimStart: 0, trimEnd: 6, duration: 10, speed: 1 },
    { id: "c3", assetId: "a3", name: "PIP.mp4", url: "blob:3", trackId: "V2" as const, startTime: 1, trimStart: 0, trimEnd: 2, duration: 4, speed: 1 }
  ];

  // Append calculates exact end of V1 without colliding with V2
  assert.equal(computeTrackAppendTime(clips, "V1"), 9);
  assert.equal(computeTrackAppendTime(clips, "V2"), 3);

  // Same-track swap swaps order and repacks cleanly so different durations never overlap
  const swappedSame = swapTimelineClips(clips, "c1", "c2");
  const v1Swapped = swappedSame.filter(c => c.trackId === "V1").sort((a, b) => a.startTime - b.startTime);
  assert.equal(v1Swapped[0].id, "c2");
  assert.equal(v1Swapped[0].startTime, 0);
  assert.equal(v1Swapped[1].id, "c1");
  assert.equal(v1Swapped[1].startTime, 6);

  // Cross-track swap exchanges trackId and startTime
  const swappedCross = swapTimelineClips(clips, "c1", "c3");
  assert.equal(swappedCross.find(c => c.id === "c1")?.trackId, "V2");
  assert.equal(swappedCross.find(c => c.id === "c1")?.startTime, 1);
  assert.equal(swappedCross.find(c => c.id === "c3")?.trackId, "V1");
  assert.equal(swappedCross.find(c => c.id === "c3")?.startTime, 0);

  // Directional reorder
  const movedRight = reorderClipByDirection(clips, "c1", 1);
  assert.equal(movedRight.filter(c => c.trackId === "V1").sort((a, b) => a.startTime - b.startTime)[0].id, "c2");

  // Magnetic sequential packing closes overlapping/gapped V1 clips
  const messy = [
    { ...clips[0], startTime: 0 },
    { ...clips[1], startTime: 0.2 } // overlapping!
  ];
  const packed = packTrackSequentially(messy, "V1");
  assert.equal(packed[0].startTime, 0);
  assert.equal(packed[1].startTime, 3);

  // Magnetic snap guide line
  const snapped = computeMagneticSnap(3.12, [0, 3, 9], 0.25);
  assert.equal(snapped.snappedSec, 3);
  assert.equal(snapped.guideSec, 3);
  const free = computeMagneticSnap(5.4, [0, 3, 9], 0.25);
  assert.equal(free.snappedSec, 5.4);
  assert.equal(free.guideSec, null);

  // Swap media inside clip preserving timeline position & trimming to new file duration
  const mediaSwapped = replaceClipMedia(clips, "c2", {
    assetId: "a99",
    name: "Replacement_4K.mp4",
    url: "blob:99",
    durationSec: 4.5
  });
  const updated = mediaSwapped.find(c => c.id === "c2")!;
  assert.equal(updated.assetId, "a99");
  assert.equal(updated.name, "Replacement_4K.mp4");
  assert.equal(updated.startTime, 3);
  assert.equal(updated.trimEnd, 4.5);
});

test("Pro Workstation Timeline Section 11: filmstrip slicing, ripple, roll, slip, rate stretch, razor, marquee group move, and work-range lift/extract", () => {
  // 1. O(1) cached per-asset filmstrip slicing across trimmed ranges
  const assetFrames = ["f0", "f1", "f2", "f3", "f4", "f5", "f6", "f7"];
  const secondHalf = getAssetFilmstripSlice(assetFrames, 5, 10, 10, 4);
  assert.equal(secondHalf.length, 4);
  assert.deepEqual(secondHalf, ["f4", "f5", "f6", "f7"]);
  assert.deepEqual(getAssetFilmstripSlice(undefined, 0, 5, 10, 4), []);

  // 2. Ripple Trim (B): shortening clip A shifts downstream clip B earlier with zero gap
  const seq = [
    { id: "c1", name: "Shot A", trackId: "V1" as const, startTime: 0, trimStart: 0, trimEnd: 5, duration: 10, speed: 1 },
    { id: "c2", name: "Shot B", trackId: "V1" as const, startTime: 5, trimStart: 2, trimEnd: 7, duration: 10, speed: 1 },
    { id: "c3", name: "B-Roll", trackId: "V2" as const, startTime: 2, trimStart: 0, trimEnd: 4, duration: 8, speed: 1 }
  ];
  const rippled = rippleTrimClipEdge(seq, "c1", "trimEnd", 3.5);
  assert.equal(rippled.find(c => c.id === "c1")?.trimEnd, 3.5);
  assert.equal(rippled.find(c => c.id === "c2")?.startTime, 3.5);
  assert.equal(rippled.find(c => c.id === "c3")?.startTime, 2); // V2 untouched

  // 3. Rolling Edit (N): shifts cut boundary without changing total V1 duration
  const rolled = rollAdjacentEditPoint(seq, "c1", "c2", 1.5);
  const rLeft = rolled.find(c => c.id === "c1")!;
  const rRight = rolled.find(c => c.id === "c2")!;
  assert.equal(rLeft.trimEnd, 6.5);
  assert.equal(rRight.trimStart, 3.5);
  assert.equal(rRight.startTime, 6.5);
  // Total duration remains 10s (6.5 + (7 - 3.5))
  assert.equal((rLeft.trimEnd - rLeft.trimStart) + (rRight.trimEnd - rRight.trimStart), 10);

  // 4. Slip Tool (Y): slides source in/out window while keeping timeline start & duration locked
  const slipped = slipClipSource(seq[1], 1.5);
  assert.equal(slipped.startTime, 5);
  assert.equal(slipped.trimStart, 3.5);
  assert.equal(slipped.trimEnd, 8.5);
  // Clamps cleanly at media duration boundary
  const slippedMax = slipClipSource(seq[1], 20);
  assert.equal(slippedMax.trimEnd, 10);
  assert.equal(slippedMax.trimStart, 5);

  // 5. Rate Stretch Tool (R): adjusts clip playback speed to fit target timeline duration
  const stretchedFast = rateStretchClip(seq[0], 2.5);
  assert.equal(stretchedFast.speed, 2);
  const stretchedClamped = rateStretchClip(seq[0], 100);
  assert.equal(stretchedClamped.speed, 0.25);

  // 6. Track Select Forward (A): selects clips at/after anchor (all tracks or filtered track)
  assert.deepEqual(selectTrackForward(seq, 2), ["c3", "c2"]);
  assert.deepEqual(selectTrackForward(seq, 2, "V1"), ["c2"]);

  // 7. Razor Blade split single clip & split all unlocked tracks
  const singleSplit = splitClipAtTimestamp(seq, "c1", 2.5, "c1-b");
  assert.equal(singleSplit.splitCreated, true);
  assert.equal(singleSplit.clips.length, 4);
  assert.equal(singleSplit.clips.find(c => c.id === "c1")?.trimEnd, 2.5);
  assert.equal(singleSplit.clips.find(c => c.id === "c1-b")?.startTime, 2.5);
  assert.equal(singleSplit.clips.find(c => c.id === "c1-b")?.trimStart, 2.5);

  let uid = 0;
  const allSplit = splitAllClipsAtTimestamp(seq, 3.0, { V2: true }, () => `sp-${++uid}`);
  assert.equal(allSplit.splitCount, 1); // Only V1 split because V2 is locked
  assert.equal(allSplit.clips.length, 4);

  // 8. Marquee multi-clip group move clamps earliest selected clip at 0s & respects locks
  const movedGroup = moveSelectedClipsGroup(seq, ["c2", "c3"], -5, { V2: false });
  assert.equal(movedGroup.find(c => c.id === "c3")?.startTime, 0); // clamped delta = -2
  assert.equal(movedGroup.find(c => c.id === "c2")?.startTime, 3);

  // 9. Work Area Lift (ripple=false) vs Extract (ripple=true) including mid-clip splitting
  let liftUid = 0;
  const lifted = extractWorkRange(
    [{ id: "m1", name: "Master", trackId: "V1" as const, startTime: 0, trimStart: 0, trimEnd: 10, duration: 10, speed: 1 }],
    3,
    6,
    false,
    () => `lift-${++liftUid}`
  );
  assert.equal(lifted.length, 2);
  assert.equal(lifted[0].trimEnd, 3);
  assert.equal(lifted[1].startTime, 6); // Leaves gap [3,6]
  assert.equal(lifted[1].trimStart, 6);

  let extUid = 0;
  const extracted = extractWorkRange(
    [{ id: "m1", name: "Master", trackId: "V1" as const, startTime: 0, trimStart: 0, trimEnd: 10, duration: 10, speed: 1 }],
    3,
    6,
    true,
    () => `ext-${++extUid}`
  );
  assert.equal(extracted.length, 2);
  assert.equal(extracted[0].trimEnd, 3);
  assert.equal(extracted[1].startTime, 3); // Rippled shut!
  assert.equal(extracted[1].trimStart, 6);
});

test("Dual-clip A->B transition engine, ResizeObserver monitor stage sizing, and 16kHz WAV speech encoder", () => {
  // 1. Every single one of the 31 transitions produces finite dual-layer A -> B states
  for (const tr of DRIX_TRANSITIONS) {
    for (const p of [0, 0.25, 0.5, 0.75, 1]) {
      const dual = evaluateDualTransitionLayers(tr.id, p);
      assert.ok(Number.isFinite(dual.outgoing.opacity));
      assert.ok(Number.isFinite(dual.outgoing.scale));
      assert.ok(Number.isFinite(dual.outgoing.translateXPct));
      assert.ok(Number.isFinite(dual.outgoing.translateYPct));
      assert.ok(Number.isFinite(dual.incoming.opacity));
      assert.ok(Number.isFinite(dual.incoming.scale));
    }
  }
  const splitV = evaluateDualTransitionLayers("split-vertical", 0.5);
  assert.equal(splitV.outgoing.splitDoors, "vertical");
  assert.ok(splitV.outgoing.splitOpenPct > 20 && splitV.outgoing.splitOpenPct < 50);

  const whipL = evaluateDualTransitionLayers("whip-pan-left", 0.5);
  assert.ok(whipL.outgoing.translateXPct < 0, "Outgoing Clip A whips left");
  assert.ok(whipL.incoming.translateXPct > 0, "Incoming Clip B enters from right");

  // 2. Monitor stage sizing uses 100% of available pixels for each ratio and Full Stage mode
  const fit169 = computeMonitorStageSize(1280, 400, "16:9", "fit");
  assert.equal(fit169.height, 400);
  assert.equal(fit169.width, Math.round(400 * (16 / 9)));

  const fit916 = computeMonitorStageSize(1280, 400, "9:16", "fit");
  assert.equal(fit916.height, 400);
  assert.equal(fit916.width, Math.round(400 * (9 / 16)));

  const fit11 = computeMonitorStageSize(1280, 400, "1:1", "fit");
  assert.equal(fit11.width, 400);
  assert.equal(fit11.height, 400);

  const fullStage = computeMonitorStageSize(1280, 400, "16:9", "full");
  assert.equal(fullStage.width, 1280);
  assert.equal(fullStage.height, 400);

  // 3. Compact 16 kHz mono WAV encoder for fast, reliable Speech-to-Text uploads
  const samples = new Float32Array(16000); // 1 second
  for (let i = 0; i < samples.length; i++) samples[i] = Math.sin((i / 16000) * Math.PI * 2 * 440) * 0.5;
  const wav = encodeMonoPcm16Wav(samples, 16000);
  assert.equal(wav.byteLength, 44 + 16000 * 2);
  assert.equal(String.fromCharCode(wav[0], wav[1], wav[2], wav[3]), "RIFF");
  assert.equal(String.fromCharCode(wav[8], wav[9], wav[10], wav[11]), "WAVE");
  const dv = new DataView(wav.buffer, wav.byteOffset, wav.byteLength);
  assert.equal(dv.getUint16(22, true), 1); // mono
  assert.equal(dv.getUint32(24, true), 16000); // 16 kHz
  assert.equal(dv.getUint16(34, true), 16); // 16-bit PCM

  // 4. Adaptive speech sample rate keeps WAV under middleware cap, and media cache key / prefetch ordering are deterministic
  assert.equal(computeSpeechWavSampleRate(90), 16000);
  assert.equal(computeSpeechWavSampleRate(360), 8000);
  assert.equal(buildMediaCacheKey("asset-123/abc"), "https://drix-local.cache/media/asset-123_abc");
  const prefetch = selectPrefetchAssetOrder(
    [
      { id: "c1", assetId: "a1", url: "https://ex/1.mp4", trackId: "V1", startTime: 0 },
      { id: "c2", assetId: "a2", url: "https://ex/2.mp4", trackId: "V1", startTime: 5 },
      { id: "c3", assetId: "a2", url: "https://ex/2.mp4", trackId: "V1", startTime: 10 },
      { id: "c4", assetId: "a3", url: "https://ex/3.mp4", trackId: "V2", startTime: 2 },
      { id: "m1", assetId: "m1", url: "", trackId: "V1", startTime: 12, matteColor: "#000" }
    ],
    "c2"
  );
  assert.deepEqual(prefetch.map(p => p.assetId), ["a2", "a1", "a3"]);
});

test("204 multi-format DRIX caption templates span 12 layouts, 10 categories, studio fonts, zero emojis/banned colors, and instant download fast-path works", () => {
  const emojiRegex = /[\u{1F300}-\u{1FAFF}\u2600-\u27BF]/u;
  const bannedColors = new Set(["#7c3aed", "#a855f7", "#c084fc", "#ec4899", "#fb7185", "#e11d48"]);
  const validFontNames = new Set(DRIX_FONTS.map(f => f.name.toLowerCase()));

  assert.equal(DRIX_CAPTION_STYLES.length, 204);
  assert.equal(DRIX_CAPTION_CATEGORIES.length, 10);
  assert.equal(DRIX_CAPTION_LAYOUTS.length, 12);
  const seenIds = new Set<string>();
  const categoryCounts = new Map<string, number>();
  const layoutCounts = new Map<string, number>();

  for (const cs of DRIX_CAPTION_STYLES) {
    assert.equal(seenIds.has(cs.id), false, `Duplicate caption template ID: ${cs.id}`);
    seenIds.add(cs.id);
    categoryCounts.set(cs.category, (categoryCounts.get(cs.category) ?? 0) + 1);
    layoutCounts.set(cs.layoutMode, (layoutCounts.get(cs.layoutMode) ?? 0) + 1);
    assert.equal(getCaptionStyleDef(cs.id).id, cs.id);
    assert.equal(emojiRegex.test(cs.label), false, `Emoji in label of ${cs.id}`);
    assert.equal(emojiRegex.test(cs.desc), false, `Emoji in desc of ${cs.id}`);
    assert.equal(/capcut|canva|adobe/i.test(`${cs.label} ${cs.desc}`), false, `Third-party brand in ${cs.id}`);

    const primaryFont = cs.fontFamily.split(",")[0].trim().replace(/^['"]|['"]$/g, "").toLowerCase();
    assert.ok(validFontNames.has(primaryFont), `Font "${primaryFont}" on template ${cs.id} not registered in DRIX_FONTS`);
    if (cs.accentFontFamily) {
      const accentFont = cs.accentFontFamily.split(",")[0].trim().replace(/^['"]|['"]$/g, "").toLowerCase();
      assert.ok(validFontNames.has(accentFont), `Accent font "${accentFont}" on template ${cs.id} not registered in DRIX_FONTS`);
    }

    for (const colorVal of [
      cs.textColor,
      cs.spokenColor,
      cs.upcomingColor,
      cs.highlightColor,
      cs.highlightTextColor,
      cs.highlightBgColor,
      cs.bgColor,
      cs.accentBarColor,
      cs.underlineColor,
      cs.strokeColor
    ]) {
      if (colorVal) {
        assert.equal(bannedColors.has(colorVal.toLowerCase()), false, `Banned color ${colorVal} in ${cs.id}`);
      }
    }
  }

  for (const cat of DRIX_CAPTION_CATEGORIES) {
    assert.ok((categoryCounts.get(cat) ?? 0) >= 18, `Category ${cat} should have at least 18 templates, got ${categoryCounts.get(cat)}`);
  }
  for (const lay of DRIX_CAPTION_LAYOUTS) {
    assert.ok((layoutCounts.get(lay.id) ?? 0) >= 4, `Layout ${lay.id} should have at least 4 templates, got ${layoutCounts.get(lay.id)}`);
  }

  // Verify 36 radically distinct Signature Showcase templates covering >= 10 art effects & >= 8 layouts
  const featuredStyles = DRIX_CAPTION_STYLES.filter(cs => cs.featured);
  assert.ok(featuredStyles.length >= 36, `Expected >= 36 featured Signature templates, got ${featuredStyles.length}`);
  const featuredArtEffects = new Set(featuredStyles.map(cs => cs.artEffect).filter(e => e && e !== "none"));
  const featuredLayouts = new Set(featuredStyles.map(cs => cs.layoutMode));
  assert.ok(featuredArtEffects.size >= 12, `Expected >= 12 distinct art effects across Signature templates, got ${featuredArtEffects.size}`);
  assert.ok(featuredLayouts.size >= 10, `Expected >= 10 distinct layouts across Signature templates, got ${featuredLayouts.size}`);
  assert.equal(DRIX_CAPTION_ART_EFFECTS.length, 13);
  assert.equal(DRIX_CAPTION_MOTIONS.length, 12);

  // Verify every colorCycle swatch also avoids banned colors
  for (const cs of DRIX_CAPTION_STYLES) {
    if (cs.colorCycle) {
      for (const hex of cs.colorCycle) {
        assert.equal(bannedColors.has(hex.toLowerCase()), false, `Banned colorCycle ${hex} in ${cs.id}`);
      }
    }
  }

  // Verify zero-render instant download fast-path decision logic
  const cleanClip = {
    url: "blob:http://localhost:4003/clip-1",
    trimStart: 0,
    trimEnd: 12,
    duration: 12,
    speed: 1,
    reversed: false,
    transitionIn: "none",
    color: { preset: "Original", exposure: 0, contrast: 0, saturation: 0, temperature: 0 },
    effects: { blur: 0, vignette: 0, grain: 0, glow: 0, chromatic: 0, motion: "none" },
    transform: { scale: 100, x: 0, y: 0, rotation: 0, opacity: 100, flipH: false, flipV: false },
    audio: { muted: false, volume: 1, voiceEffect: "none" }
  };
  assert.equal(
    canDirectDownloadOriginalClip({
      clipCount: 1,
      singleClip: cleanClip,
      captionsCount: 0,
      textLayersCount: 0,
      overlaysCount: 0,
      stickersCount: 0,
      shapesCount: 0,
      templateOverlaysCount: 0,
      musicTracksCount: 0,
      letterbox: "none",
      timecodeBurnIn: false,
      mosaicCount: 0
    }),
    true
  );
  // Adding captions requires baking so other players see the burned-in captions
  assert.equal(
    canDirectDownloadOriginalClip({
      clipCount: 1,
      singleClip: cleanClip,
      captionsCount: 3,
      textLayersCount: 0,
      overlaysCount: 0,
      stickersCount: 0,
      shapesCount: 0,
      templateOverlaysCount: 0,
      musicTracksCount: 0
    }),
    false
  );

  // Verify exact millisecond word-level tracking with uneven cadence & pause between words
  const exactCue = {
    id: "sync-1",
    start: 1.0,
    end: 3.4,
    speaker: "",
    text: "Watch how fast this syncs",
    words: [
      { word: "Watch", start: 1.0, end: 1.35 },
      { word: "how", start: 1.38, end: 1.52 },
      { word: "fast", start: 1.55, end: 1.85 },
      // 0.75s dramatic speaker pause before "this"
      { word: "this", start: 2.6, end: 2.85 },
      { word: "syncs", start: 2.88, end: 3.4 }
    ]
  };

  assert.equal(getActiveCaptionWordIndex(exactCue, 1.05), 0);
  assert.equal(getActiveCaptionWordIndex(exactCue, 1.44), 1);
  assert.equal(getActiveCaptionWordIndex(exactCue, 1.7), 2);
  // During the 0.75s speech pause at 2.15s, active word stays locked on "fast" (index 2) rather than drifting ahead!
  const pauseState = getActiveCaptionWordState(exactCue, 2.15);
  assert.equal(pauseState.activeIndex, 2);
  assert.equal(pauseState.inGap, true);
  // Immediately locks onto "this" when speaker resumes at 2.62s
  const resumeState = getActiveCaptionWordState(exactCue, 2.62);
  assert.equal(resumeState.activeIndex, 3);
  assert.equal(resumeState.inGap, false);
  // Positive syncOffsetMs shifts highlight earlier by requested milliseconds
  assert.equal(getActiveCaptionWordIndex(exactCue, 2.5, 150), 3);

  // Viral chunking preserves exact word timestamps and breaks naturally on the 0.75s pause!
  const pauseChunked = splitCaptionsIntoViralChunks([exactCue], 4);
  assert.equal(pauseChunked.length, 2);
  assert.equal(pauseChunked[0].text, "Watch how fast");
  assert.equal(pauseChunked[0].start, 1.0);
  assert.equal(pauseChunked[0].end, 1.85);
  assert.equal(pauseChunked[0].words?.length, 3);
  assert.equal(pauseChunked[1].text, "this syncs");
  assert.equal(pauseChunked[1].start, 2.6);
  assert.equal(pauseChunked[1].end, 3.4);

  // Filler cleanup removes "um" from both text AND exact word timings
  const cleaned = cleanCaptionFillerWords([
    {
      id: "fill-1",
      start: 0.0,
      end: 1.5,
      speaker: "",
      text: "Um hello world",
      words: [
        { word: "Um", start: 0.0, end: 0.35 },
        { word: "hello", start: 0.4, end: 0.9 },
        { word: "world", start: 0.95, end: 1.5 }
      ]
    }
  ]);
  assert.equal(cleaned.length, 1);
  assert.equal(cleaned[0].text, "hello world");
  assert.equal(cleaned[0].start, 0.4);
  assert.equal(cleaned[0].words?.length, 2);

  // Character-weighted fallback gives longer words proportionally more time than short words
  const est = estimateCaptionWordTimings("A extraordinary", 0, 2.0);
  assert.equal(est.length, 2);
  assert.ok(est[1].end - est[1].start > (est[0].end - est[0].start) * 3);
});

test("OBS-style social platform connect, signed external-browser OAuth tickets, and encrypted local vault work cleanly", async () => {
  assert.equal(SOCIAL_PLATFORM_LIST.length, 5);
  assert.equal(isSocialPlatformId("youtube"), true);
  assert.equal(isSocialPlatformId("facebook"), true);
  assert.equal(isSocialPlatformId("instagram"), true);
  assert.equal(isSocialPlatformId("twitch"), true);
  assert.equal(isSocialPlatformId("tiktok"), true);
  assert.equal(isSocialPlatformId("unknown"), false);

  // Ingest URL resolution hides RTMP server complexity from users
  assert.equal(
    buildPlatformIngestUrl("youtube", "abcd-1234-efgh"),
    "rtmps://a.rtmps.youtube.com/live2/abcd-1234-efgh"
  );
  assert.equal(
    buildPlatformIngestUrl("instagram", "ig-key-9999"),
    "rtmps://live-upload.instagram.com:443/rtmp/ig-key-9999"
  );
  assert.equal(
    buildPlatformIngestUrl("facebook", "rtmps://custom.example/live/key"),
    "rtmps://custom.example/live/key"
  );

  // Open-redirect guard on OAuth return paths
  assert.equal(sanitizeReturnPath("/live"), "/live");
  assert.equal(sanitizeReturnPath("/publishing"), "/publishing");
  assert.equal(sanitizeReturnPath("//evil.example/steal"), "/live");
  assert.equal(sanitizeReturnPath("https://evil.example"), "/live");

  // Signed external-browser OAuth tickets verify & reject tampering (with explicit 32-byte key; no hardcoded fallback)
  const prevVaultKey = process.env.PUBLISHING_TOKEN_ENCRYPTION_KEY;
  process.env.PUBLISHING_TOKEN_ENCRYPTION_KEY = "a".repeat(64);
  try {
    const ticket = createOAuthConnectTicket("user-obs-test", "youtube", "/live", 300);
    const verified = verifyOAuthConnectTicket(ticket);
    assert.ok(verified);
    assert.equal(verified?.userId, "user-obs-test");
    assert.equal(verified?.platform, "youtube");
    assert.equal(verified?.returnTo, "/live");
    assert.equal(verifyOAuthConnectTicket(`${ticket}tampered`), null);

    // Encrypted local vault round-trips secrets without leaking tokens into public metadata
    const testUser = `drix-test-vault-${Date.now()}`;
    const pub = await saveUserConnection(testUser, {
      platform: "instagram",
      accountId: "ig-test-1",
      accountName: "@drixstudio",
      secrets: { stream_key: "secret-stream-key-1234", auth_method: "stream-key" }
    });
    assert.equal(pub.platform, "instagram");
    assert.equal(pub.accountName, "@drixstudio");
    assert.equal(pub.liveReady, true);
    assert.equal("secrets" in pub, false);

    const listed = await listUserConnections(testUser);
    assert.equal(listed.length, 1);
    assert.equal(listed[0].accountName, "@drixstudio");

    const full = await getUserConnectionWithSecrets(testUser, "instagram");
    assert.equal(full?.secrets.stream_key, "secret-stream-key-1234");

    await deleteUserConnection(testUser, "instagram");
    const afterDelete = await listUserConnections(testUser);
    assert.equal(afterDelete.length, 0);
  } finally {
    if (prevVaultKey === undefined) delete process.env.PUBLISHING_TOKEN_ENCRYPTION_KEY;
    else process.env.PUBLISHING_TOKEN_ENCRYPTION_KEY = prevVaultKey;
  }
});

test("FastStart ISO-BMFF Mp4Muxer produces spec-compliant ftyp + moov + mdat container with H.264 & AAC-LC tracks", () => {
  // Verify exact MPEG-4 AAC-LC AudioSpecificConfig bytes (48kHz stereo = 0x11 0x90, 44.1kHz stereo = 0x12 0x10)
  const asc48 = buildAacAudioSpecificConfig(48000, 2);
  assert.deepEqual(Array.from(asc48), [0x11, 0x90]);
  const asc44 = buildAacAudioSpecificConfig(44100, 2);
  assert.deepEqual(Array.from(asc44), [0x12, 0x10]);

  // Feed synthetic Annex-B keyframe (SPS + PPS + IDR) + AVCC P-frames + AAC frames to verify auto-AVCC conversion & interleaving
  const muxer = new Mp4Muxer({
    video: { width: 1920, height: 1080, fps: 30 },
    audio: { sampleRate: 48000, channels: 2, bitrate: 192000 }
  });

  // Synthetic Annex-B keyframe with SPS(type 7), PPS(type 8), IDR(type 5)
  const annexBKey = new Uint8Array([
    0, 0, 0, 1, 0x67, 0x4d, 0x00, 0x2a, 0x95, 0xa8, // SPS
    0, 0, 0, 1, 0x68, 0xee, 0x3c, 0x80,             // PPS
    0, 0, 0, 1, 0x65, 0x88, 0x84, 0x00, 0x11, 0x22  // IDR slice
  ]);
  muxer.addVideoSample({ data: annexBKey, timestampUs: 0, durationUs: 33333, isKey: true });

  // Synthetic AVCC P-frame (4-byte length prefix + coded slice)
  const avccP = new Uint8Array([0, 0, 0, 6, 0x41, 0x9a, 0x01, 0x02, 0x03, 0x04]);
  muxer.addVideoSample({ data: avccP, timestampUs: 33333, durationUs: 33333, isKey: false });
  muxer.addVideoSample({ data: avccP, timestampUs: 66666, durationUs: 33334, isKey: false });

  // Synthetic AAC audio frames
  const aacFrame = new Uint8Array([0x21, 0x10, 0x04, 0x60, 0x8c, 0x1c]);
  muxer.addAudioSample({ data: aacFrame, timestampUs: 0, durationUs: 21333 });
  muxer.addAudioSample({ data: aacFrame, timestampUs: 21333, durationUs: 21333 });
  muxer.addAudioSample({ data: aacFrame, timestampUs: 42666, durationUs: 21333 });

  const mp4 = muxer.finalize();
  assert.ok(mp4.byteLength > 400);

  // Walk top-level MP4 boxes and verify exact FastStart order: ftyp -> moov -> mdat summing exactly to file length
  const dv = new DataView(mp4.buffer, mp4.byteOffset, mp4.byteLength);
  const topBoxes: Array<{ type: string; offset: number; size: number }> = [];
  let pos = 0;
  while (pos < mp4.byteLength) {
    const size = dv.getUint32(pos, false);
    const type = String.fromCharCode(mp4[pos + 4], mp4[pos + 5], mp4[pos + 6], mp4[pos + 7]);
    assert.ok(size >= 8, `Invalid MP4 box size ${size} at offset ${pos}`);
    topBoxes.push({ type, offset: pos, size });
    pos += size;
  }
  assert.equal(pos, mp4.byteLength, "Top-level MP4 box sizes must sum cleanly to total byteLength");
  assert.deepEqual(topBoxes.map(b => b.type), ["ftyp", "moov", "mdat"]);

  // Verify essential ISO-BMFF sub-boxes exist inside moov
  const moovSlice = mp4.subarray(topBoxes[1].offset, topBoxes[1].offset + topBoxes[1].size);
  const moovAscii = Buffer.from(moovSlice).toString("latin1");
  for (const requiredFourCC of ["mvhd", "trak", "tkhd", "mdhd", "hdlr", "vide", "soun", "avc1", "avcC", "colr", "mp4a", "esds", "stts", "stss", "stsc", "stsz", "stco"]) {
    assert.ok(moovAscii.includes(requiredFourCC), `Missing required MP4 box '${requiredFourCC}' inside moov`);
  }
});

test("Adobe-grade Pro VFX, 3D .cube LUTs, RGB Curves, Luma Key, Pen Mask, Adjustment Layers & Server RTMP Relay work cleanly", () => {
  // 1. 28 Pro VFX presets all trigger hasActiveProVfx
  assert.ok(PRO_VFX_PRESETS.length >= 28);
  for (const p of PRO_VFX_PRESETS) {
    assert.equal(hasActiveProVfx(p.patch), true, `Preset ${p.id} must activate Pro VFX`);
  }

  // 2. True 3D .cube LUT parser + trilinear RGB interpolation
  const sampleCube = [
    'TITLE "Test Warm 3D"',
    "LUT_3D_SIZE 2",
    "0.0 0.0 0.0",
    "1.0 0.0 0.0",
    "0.0 1.0 0.0",
    "1.0 1.0 0.0",
    "0.0 0.0 1.0",
    "1.0 0.0 1.0",
    "0.0 1.0 1.0",
    "1.0 1.0 1.0"
  ].join("\n");
  const parsed = parseCubeLutText(sampleCube);
  assert.ok(parsed);
  assert.equal(parsed?.size, 2);
  assert.equal(parsed?.name, "Test Warm 3D");

  const kodak = createBuiltInCubeLut("kodak-2383");
  assert.equal(kodak.size, 9);
  const fakeImg = { width: 2, height: 1, data: new Uint8ClampedArray([120, 120, 120, 255, 220, 180, 140, 255]) } as ImageData;
  applyCubeLutToImageData(fakeImg, kodak);
  assert.equal(fakeImg.data[3], 255);
  assert.ok(fakeImg.data[0] >= 0 && fakeImg.data[0] <= 255);

  // 3. 5-Point RGB Curve LUT builder
  const sCurve = buildCurveLut256([0, 44, 128, 212, 255]);
  assert.equal(sCurve.length, 256);
  assert.equal(sCurve[0], 0);
  assert.equal(sCurve[128], 128);
  assert.equal(sCurve[255], 255);
  assert.ok(sCurve[64] < 64 && sCurve[192] > 192);

  // 4. Cubic-Bezier easing & Posterize Time quantization
  assert.equal(Number(evaluateCubicBezierEasing(0).toFixed(2)), 0);
  assert.equal(Number(evaluateCubicBezierEasing(1).toFixed(2)), 1);
  assert.ok(evaluateCubicBezierEasing(0.5, [0.16, 1, 0.3, 1]) > 0.7);
  assert.equal(Number(applyPosterizeTime(0.21, 12).toFixed(3)), Number((2 / 12).toFixed(3)));

  // 5. Adjustment Layer merging across timeline spans
  const merged = mergeProVfxWithAdjustments(
    { lensDistortion: -20 },
    [{ id: "adj1", name: "Global", startTime: 2, endTime: 8, enabled: true, opacity: 100, proVfx: { lightRays: 60 } }],
    4.0
  );
  assert.equal(merged.lensDistortion, -20);
  assert.equal(merged.lightRays, 60);

  // 6. Luma Key removes black background cleanly while keeping bright foreground
  const lumaImg = {
    width: 2,
    height: 1,
    data: new Uint8ClampedArray([8, 8, 8, 255, 240, 240, 240, 255])
  } as ImageData;
  applyBackgroundRemovalToImageData(lumaImg, {
    mode: "luma",
    keyColor: "#000000",
    sensitivity: 0.15,
    smoothness: 0.08,
    spillSuppression: 0
  });
  assert.equal(lumaImg.data[3], 0, "Dark pixel must become transparent under Luma Key");
  assert.equal(lumaImg.data[7], 255, "Bright pixel must remain opaque under Luma Key");

  // 7. Freehand Pen Mask produces polygon clip-path
  const penCss = getMaskClipPathCss({
    kind: "pen",
    x: 50,
    y: 50,
    scale: 100,
    rotation: 0,
    feather: 0,
    invert: false,
    customPoints: [{ x: 10, y: 10 }, { x: 90, y: 15 }, { x: 50, y: 85 }]
  });
  assert.equal(penCss, "polygon(10.0% 10.0%, 90.0% 15.0%, 50.0% 85.0%)");

  // 8. Server RTMP Live Broadcast Relay validation & FFmpeg argument builder (with silent audio safety)
  assert.equal(validateRtmpTargetUrl("rtmps://a.rtmps.youtube.com/live2/test-key"), true);
  assert.equal(validateRtmpTargetUrl("http://evil.example/stream"), false);
  const qhdProfile = resolveBroadcastEncoderProfile("qhd-1440p30");
  assert.equal(qhdProfile.width, 2560);
  assert.equal(qhdProfile.height, 1440);
  const parsedYt = parseRtmpsTargetUrl("rtmps://a.rtmps.youtube.com/live2/test-key");
  assert.ok(parsedYt);
  assert.equal(parsedYt?.host, "a.rtmps.youtube.com");
  assert.equal(parsedYt?.port, 443);
  assert.equal(parsedYt?.app, "live2");
  assert.equal(parsedYt?.tcUrl, "rtmps://a.rtmps.youtube.com/live2");
  assert.equal(parseRtmpsTargetUrl("rtmp://a.rtmp.youtube.com/live2/test-key"), null);

  const argsSilent = buildRtmpFfmpegArgs(qhdProfile, "rtmp://127.0.0.1:45555/live2/test", false, {
    app: "live2",
    tcUrl: "rtmps://a.rtmps.youtube.com/live2"
  });
  assert.ok(argsSilent.includes("anullsrc=channel_layout=stereo:sample_rate=48000"), "Silent stream must synthesize valid stereo audio for YouTube/Twitch");
  assert.ok(argsSilent.includes("matroska"), "Demuxer must use matroska to accept both WebM VP8/VP9 and Chrome H.264/Opus chunks");
  assert.ok(!argsSilent.includes("-rtmp_live"), "Must not pass playback-only -rtmp_live flag on RTMP publish output");
  assert.ok(argsSilent.includes("-rtmp_app") && argsSilent.includes("live2"));
  assert.ok(argsSilent.includes("-rtmp_tcurl") && argsSilent.includes("rtmps://a.rtmps.youtube.com/live2"));
  assert.ok(argsSilent.includes("libx264") && argsSilent.includes("aac") && argsSilent.includes("flv"));
  assert.equal(verifyRtmpRelayToken("missing-session", "bad-token"), null);
  assert.ok(argsSilent.includes("-re") && argsSilent.includes("-shortest"));
  assert.ok(argsSilent.indexOf("-re") < argsSilent.indexOf("anullsrc=channel_layout=stereo:sample_rate=48000"));
  const argsWithAudio = buildRtmpFfmpegArgs(qhdProfile, "rtmp://x/live2/k", true);
  assert.ok(!argsWithAudio.includes("-shortest"));
  assert.ok(!argsWithAudio.includes("anullsrc=channel_layout=stereo:sample_rate=48000"));
  const parsedFb = parseRtmpsTargetUrl("rtmps://live-api-s.facebook.com:443/rtmp/FB-123?s_bl=1&a=b");
  assert.ok(parsedFb);
  assert.equal(parsedFb?.port, 443);
  assert.equal(parsedFb?.app, "rtmp");
  assert.equal(parsedFb?.tcUrl, "rtmps://live-api-s.facebook.com:443/rtmp");
  assert.ok(parsedFb?.pathAndQuery.endsWith("?s_bl=1&a=b"));
  assert.ok(diagnoseRtmpFailure({ tunnelError: "getaddrinfo ENOTFOUND x" }).startsWith("Could not reach streaming server"));
  assert.match(diagnoseRtmpFailure({ tunnelConnected: true, errTail: "Error opening output rtmp://127.0.0.1:1/live2/k: I/O error\nConversion failed!" }), /stream key/i);
  assert.ok(diagnoseRtmpFailure({ exitCode: 1 }).includes("code 1"));
  assert.equal(buildPlatformIngestUrl("twitch", "live_abc"), "rtmps://ingest.global-contribute.live-video.net/app/live_abc");
  assert.equal(isBareRtmpServerUrl("rtmp://a.rtmp.youtube.com/live2"), true);
  assert.equal(isBareRtmpServerUrl("rtmps://live-api-s.facebook.com:443/rtmp/"), true);
  assert.equal(isBareRtmpServerUrl("rtmp://a.rtmp.youtube.com/live2/xxxx-yyyy-zzzz"), false);
  assert.equal(isBareRtmpServerUrl("rtmps://live-api-s.facebook.com:443/rtmp/FB-123?s_bl=1"), false);
  assert.match(
    diagnoseRtmpFailure({ errTail: "Error opening output file rtmp://a.rtmp.youtube.com/live2." }),
    /missing stream key/i
  );

  // Ultra-low latency encoding flags (1s GOP, nobuffer, low_delay, flush_packets, rtmp_buffer=0)
  assert.equal(qhdProfile.keyframeInterval, 1);
  assert.ok(argsSilent.includes("+nobuffer+genpts+discardcorrupt"));
  assert.ok(argsSilent.includes("-flags") && argsSilent.includes("low_delay"));
  assert.ok(argsSilent.includes("-flush_packets") && argsSilent.includes("-rtmp_buffer"));
  assert.equal(argsSilent[argsSilent.indexOf("-g") + 1], String(qhdProfile.fps));
  assert.equal(argsSilent[argsSilent.indexOf("-keyint_min") + 1], String(qhdProfile.fps));

  // Single-encode tee muxer + GPU encoder arg builders
  assert.equal(escapeTeeOptionValue("rtmps://a.rtmps.youtube.com/live2"), "rtmps\\://a.rtmps.youtube.com/live2");
  const teeOut = buildTeeMuxerOutput([
    { url: "rtmp://127.0.0.1:41001/live2/k1", app: "live2", tcUrl: "rtmps://a.rtmps.youtube.com/live2" },
    { url: "rtmp://127.0.0.1:41002/rtmp/k2", app: "rtmp", tcUrl: "rtmps://live-api-s.facebook.com:443/rtmp" }
  ]);
  assert.ok(teeOut.includes("|"));
  assert.ok(teeOut.includes("onfail=ignore"));
  assert.ok(teeOut.includes("rtmp_tcurl=rtmps\\://a.rtmps.youtube.com/live2"));
  const teeArgs = buildRtmpFfmpegTeeArgs(
    qhdProfile,
    [
      { url: "rtmp://127.0.0.1:41001/live2/k1", app: "live2", tcUrl: "rtmps://a.rtmps.youtube.com/live2" },
      { url: "rtmp://127.0.0.1:41002/rtmp/k2", app: "rtmp", tcUrl: "rtmps://live-api-s.facebook.com:443/rtmp" }
    ],
    true,
    "h264_nvenc"
  );
  assert.ok(teeArgs.includes("-f") && teeArgs.includes("tee"));
  assert.ok(teeArgs.includes("+global_header"));
  assert.ok(teeArgs.includes("h264_nvenc"));
  assert.equal(getVideoEncoderLabel("h264_nvenc"), "NVENC (GPU)");
  assert.equal(getVideoEncoderLabel("libx264"), "x264 (CPU)");
  assert.ok(buildVideoEncoderArgs("h264_amf", qhdProfile, "30").includes("ultralowlatency"));
  assert.ok(buildVideoEncoderArgs("h264_qsv", qhdProfile, "30").includes("nv12"));
  assert.ok(buildVideoEncoderArgs("h264_videotoolbox", qhdProfile, "30").includes("-realtime"));

  // Mobile Live Scene Switcher Remote: hardened 8-char one-time code + explicit host approval + command dequeue & cleanup
  const room = createOrReuseRemoteRoom("test-remote-user", { scene: "cam1", previewScene: "cam2", title: "Sunday Live" });
  assert.equal(room.code.length, 8);
  const paired = pairRemoteDeviceWithCode(room.code.toLowerCase(), "test-client", "Test Phone");
  assert.equal(paired.ok, true);
  assert.equal(paired.approvalStatus, "pending");
  const approve = setRemoteDeviceApproval(room.roomId, room.hostSecret, paired.deviceId!, "approved");
  assert.equal(approve.ok, true);
  const mobileView = getRemoteRoomForDevice(room.roomId, paired.deviceToken!);
  assert.equal(mobileView.ok, true);
  assert.equal(mobileView.approvalStatus, "approved");
  assert.equal(mobileView.state?.scene, "cam1");
  const cutRes = enqueueRemoteMobileCommand(room.roomId, paired.deviceToken!, { action: "cut", scene: "slate", transition: "fade" });
  assert.equal(cutRes.ok, true);
  assert.equal(cutRes.state?.scene, "slate");
  const ftbRes = enqueueRemoteMobileCommand(room.roomId, paired.deviceToken!, { action: "ftb", ftbActive: true });
  assert.equal(ftbRes.ok, true);
  assert.equal(ftbRes.state?.ftbActive, true);
  const micMuteRes = enqueueRemoteMobileCommand(room.roomId, paired.deviceToken!, { action: "mute-mic", muted: true });
  assert.equal(micMuteRes.ok, true);
  assert.equal(micMuteRes.state?.micMuted, true);
  const masterMuteRes = enqueueRemoteMobileCommand(room.roomId, paired.deviceToken!, { action: "mute-master", muted: true });
  assert.equal(masterMuteRes.ok, true);
  assert.equal(masterMuteRes.state?.masterMuted, true);
  const hostSync = syncRemoteHostState(room.roomId, room.hostSecret, { isLive: true });
  assert.equal(hostSync.ok, true);
  assert.equal(hostSync.commands?.length, 4);
  assert.equal(hostSync.commands?.[0].scene, "slate");
  assert.equal(hostSync.commands?.[1].action, "ftb");
  assert.equal(hostSync.mobileConnected, true);
  assert.equal(syncRemoteHostState(room.roomId, "wrong-secret", {}).ok, false);
  assert.equal(closeRemoteRoom(room.roomId, room.hostSecret), true);
  assert.equal(getRemoteRoomForDevice(room.roomId, paired.deviceToken!).ok, false);
});
