import assert from "node:assert/strict";
import test from "node:test";
import {
  CAPCUT_ANIMATIONS_COMBO,
  CAPCUT_ANIMATIONS_IN,
  CAPCUT_ANIMATIONS_OUT,
  CAPCUT_CAPTION_STYLES,
  CAPCUT_FILTERS,
  CAPCUT_MASKS,
  CAPCUT_SFX_LIBRARY,
  CAPCUT_SPEED_CURVES,
  CAPCUT_STICKERS,
  CAPCUT_TRANSITIONS,
  CAPCUT_VIDEO_EFFECTS,
  CAPCUT_VOICE_EFFECTS,
  CAPTION_LANGUAGES,
  DRIX_AUDIO_GENERATOR_PRESETS,
  DRIX_CROP_PRESETS,
  analyzeAutoColorFromPixels,
  analyzeAutoReframeFromPixels,
  analyzeCameraTracking,
  analyzeVideoStabilization,
  cleanCaptionFillerWords,
  detectAudioBeatsFromSamples,
  evaluateCameraTrackAtTime,
  evaluateClipAnimationState,
  evaluateEffectMotion,
  evaluateKeyframeTrack,
  evaluateStabilizationOffset,
  evaluateStickerAnimation,
  evaluateTransitionState,
  generateCapCutSfxWav,
  generateStudioAudioTrackWav,
  getActiveCaptionWordIndex,
  getCropClipPathCss,
  getMaskClipPathCss,
  matchAudioPresetFromPrompt,
  resolveStickerIconKind,
  sampleSpeedCurvePoints,
  splitCaptionsIntoViralChunks
} from "../capcut-engine.js";
import { COLOR_PRESETS, evaluateSpeedCurve } from "../types.js";

test("CapCut catalogs ship full transitions, animations, effects, filters, masks, stickers, SFX and voice presets", () => {
  assert.ok(CAPCUT_TRANSITIONS.length >= 30);
  assert.ok(CAPCUT_ANIMATIONS_IN.length >= 10);
  assert.ok(CAPCUT_ANIMATIONS_OUT.length >= 8);
  assert.ok(CAPCUT_ANIMATIONS_COMBO.length >= 6);
  assert.ok(CAPCUT_VIDEO_EFFECTS.length >= 24);
  assert.ok(CAPCUT_FILTERS.length >= 20);
  assert.equal(CAPCUT_MASKS.length, 8);
  assert.equal(CAPCUT_CAPTION_STYLES.length, 10);
  assert.ok(CAPCUT_STICKERS.length >= 36);
  assert.equal(CAPCUT_SFX_LIBRARY.length, 12);
  assert.equal(CAPCUT_VOICE_EFFECTS.length, 9);
  assert.equal(CAPCUT_SPEED_CURVES.length, 9);

  for (const f of CAPCUT_FILTERS) {
    assert.ok(f.name in COLOR_PRESETS, `Filter preset missing in COLOR_PRESETS: ${f.name}`);
  }
});

test("every CapCut transition evaluates cleanly at start, mid, and end without NaN", () => {
  for (const tr of CAPCUT_TRANSITIONS) {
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

  for (const mk of CAPCUT_MASKS) {
    const css = getMaskClipPathCss({ kind: mk.id, x: 50, y: 50, scale: 75, rotation: 0, feather: 5, invert: false });
    if (mk.id === "none") assert.equal(css, undefined);
    else assert.ok(typeof css === "string" && css.length > 5);
  }

  for (const sc of CAPCUT_SPEED_CURVES) {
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
    { id: "c1", start: 0, end: 6, speaker: "", text: "This is a full CapCut style viral auto caption test" }
  ];
  const chunked = splitCaptionsIntoViralChunks(cues, 3);
  assert.equal(chunked.length, 4);
  assert.equal(chunked[0].text, "This is a");
  assert.equal(getActiveCaptionWordIndex(chunked[0], 0.1), 0);
  assert.equal(getActiveCaptionWordIndex(chunked[0], chunked[0].end - 0.05), 2);
});

test("synthesized CapCut SFX produces valid 16-bit PCM RIFF/WAVE bytes for all 12 sounds", () => {
  for (const sfx of CAPCUT_SFX_LIBRARY) {
    const wav = generateCapCutSfxWav(sfx.id, 22050);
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

  for (const stk of CAPCUT_STICKERS) {
    assert.ok(stk.iconKind && stk.iconKind.length > 0, `Missing iconKind on ${stk.id}`);
    assert.equal(resolveStickerIconKind(stk.id, stk.iconKind), stk.iconKind);
    assert.equal(emojiRegex.test(stk.glyph), false, `Emoji found in glyph of ${stk.id}`);
    assert.equal(emojiRegex.test(stk.label), false, `Emoji found in label of ${stk.id}`);
    if (stk.badgeText) assert.equal(emojiRegex.test(stk.badgeText), false, `Emoji found in badgeText of ${stk.id}`);
    if (stk.bgColor) assert.equal(bannedColors.has(stk.bgColor.toLowerCase()), false, `Banned color in ${stk.id}`);
  }

  for (const f of CAPCUT_FILTERS) {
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
