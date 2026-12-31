import assert from "node:assert/strict";
import test from "node:test";
import { PRESENTATION_DECKS_22 } from "../presentation-decks-220.ts";
import {
  addDocumentLayer,
  convertDocumentToLiveTemplate,
  convertLiveTemplateToDocument,
  createV2FromUnknown,
  isSafeColorValue,
  isSafeMediaSrc,
  parseDrixDocument,
  patchDocumentFromLiveTemplate,
  removeDocumentLayer,
  reorderDocumentLayer,
  resizeDocumentWithConstraints,
  resolveConstrainedFrame,
  serializeDrixDocument,
  updateDocumentLayer,
  validateDrixDocument,
  type DrixTemplateDocument
} from "../engine/template-document.ts";
import {
  evaluateEasing,
  evaluateKeyframeTrack,
  evaluateLayerAnimations,
  evaluateMotionPath,
  evaluateTransition,
  resolveTimedProgress,
  solveCubicBezier
} from "../engine/animation-engine.ts";
import { getDrixWasmKernel } from "../engine/wasm-pixel-ops.ts";
import { exportDocumentToSvg, renderDocumentToCanvas2D } from "../engine/graphics-renderer.ts";
import { build3dTiltMatrix, DRIX_WGSL_POST_PROCESS } from "../engine/gpu-wasm-backends.ts";
import {
  buildFfmpegExportArgs,
  compositionToWorkerTimeline,
  formatSmpteTimecode,
  frameToTime,
  getCompositionDuration,
  resolveCompositionFrame,
  snapToFrame,
  timelineItemsToComposition,
  timeToFrame,
  validateWorkerTimelineCompatibility,
  type DrixComposition
} from "../engine/video-composition-engine.ts";
import {
  generateAspectVariants,
  getMarketplaceCatalog,
  getMarketplaceCategoryCounts,
  getMarketplaceCollections,
  getUnifiedLibraryStats,
  searchMarketplace
} from "../engine/template-marketplace.ts";
import { LIVE_GRAPHIC_CATALOG } from "../live-graphic-template.ts";

/* ── 1. Professional Template Format (.drixdoc.json v2) ────────────────────── */

test("template-document validates colors, media URLs, and blocks XSS vectors", () => {
  assert.equal(isSafeColorValue("#c91522"), true);
  assert.equal(isSafeColorValue("rgba(10, 20, 30, 0.5)"), true);
  assert.equal(isSafeColorValue("transparent"), true);
  assert.equal(isSafeColorValue("red; background:url(x)"), false);
  assert.equal(isSafeColorValue("<script>"), false);

  assert.equal(isSafeMediaSrc("/templates/photos/real-fnb-stadium.jpg"), true);
  assert.equal(isSafeMediaSrc("https://cdn.example.com/a.jpg"), true);
  assert.equal(isSafeMediaSrc("data:image/png;base64,iVBORw0KGgo="), true);
  assert.equal(isSafeMediaSrc("javascript:alert(1)"), false);
  assert.equal(isSafeMediaSrc("data:image/svg+xml,<svg/>"), false);
  assert.equal(isSafeMediaSrc("/templates/../secret.env"), false);
});

test("template-document round-trips serialization and converts LIVE_GRAPHIC_CATALOG cleanly", () => {
  const doc = convertLiveTemplateToDocument(LIVE_GRAPHIC_CATALOG[0]);
  assert.equal(doc.schemaVersion, 2);
  assert.equal(doc.format, "drix-template-document");
  assert.ok(doc.layers.length >= 4);
  assert.equal(validateDrixDocument(doc), true);

  const json = serializeDrixDocument(doc);
  const parsed = parseDrixDocument(json);
  assert.equal(parsed.id, doc.id);
  assert.equal(parsed.layers.length, doc.layers.length);

  assert.throws(() => parseDrixDocument(JSON.stringify({ schemaVersion: 1, bad: true })));
});

test("resolveConstrainedFrame & resizeDocumentWithConstraints adapt 16:9 -> 9:16", () => {
  const pinnedRight = resolveConstrainedFrame(
    { x: 1700, y: 980, width: 120, height: 40, constraints: { horizontal: "end", vertical: "end" } },
    1920,
    1080,
    1080,
    1920
  );
  assert.equal(pinnedRight.x, 860); // 100px right margin preserved
  assert.equal(pinnedRight.y, 1820); // 60px bottom margin preserved

  const stretched = resolveConstrainedFrame(
    { x: 100, y: 0, width: 1720, height: 1080, constraints: { horizontal: "stretch", vertical: "stretch" } },
    1920,
    1080,
    1080,
    1920
  );
  assert.equal(stretched.width, 880);
  assert.equal(stretched.height, 1920);

  const doc = convertLiveTemplateToDocument(LIVE_GRAPHIC_CATALOG[0]);
  const vertical = resizeDocumentWithConstraints(doc, 1080, 1920, "9:16");
  assert.equal(vertical.dimensions.width, 1080);
  assert.equal(vertical.dimensions.height, 1920);
  assert.equal(vertical.dimensions.aspectRatio, "9:16");
});

/* ── 2. Animation Engine ──────────────────────────────────────────────────── */

test("animation-engine solves cubic-bezier and evaluates all easing curves deterministically", () => {
  assert.ok(Math.abs(solveCubicBezier(0, 0.42, 0, 0.58, 1)) < 1e-6);
  assert.ok(Math.abs(solveCubicBezier(1, 0.42, 0, 0.58, 1) - 1) < 1e-6);
  assert.ok(Math.abs(solveCubicBezier(0.5, 0.42, 0, 0.58, 1) - 0.5) < 0.02);

  for (const name of ["linear", "ease-in", "ease-out", "ease-in-out", "spring", "back-out", "expo-out", "bounce-out", "step-start", "step-end"] as const) {
    const start = evaluateEasing(0, name);
    const end = evaluateEasing(1, name);
    assert.ok(Number.isFinite(start) && Number.isFinite(end), `${name} must return finite numbers`);
  }
  assert.equal(evaluateEasing(0.5, "cubic-bezier(0.22, 1, 0.36, 1)") > 0.7, true);
});

test("animation-engine handles timing controls, keyframes, motion paths and transitions", () => {
  assert.deepEqual(resolveTimedProgress(0.5, { delaySec: 1, durationSec: 2 }), { active: false, progress: 0, iteration: 0 });
  const alt = resolveTimedProgress(3.5, { durationSec: 2, direction: "alternate", loopCount: 3 });
  assert.equal(alt.active, true);
  assert.equal(alt.iteration, 1);
  assert.ok(Math.abs(alt.progress - 0.25) < 1e-6);

  const track = [
    { timeSec: 0, value: 0 },
    { timeSec: 2, value: 100, easing: "linear" as const }
  ];
  assert.equal(evaluateKeyframeTrack(track, 1), 50);

  const animMap = evaluateLayerAnimations([{ property: "opacity", keyframes: track }], 1);
  assert.equal(animMap.opacity, 50);

  const arcPt = evaluateMotionPath({ kind: "arc", cx: 100, cy: 100, radius: 50, startAngleDeg: 0, endAngleDeg: 180 }, 0.5);
  assert.ok(Math.abs(arcPt.x - 100) < 0.5 && Math.abs(arcPt.y - 150) < 0.5);

  const cubic = evaluateMotionPath(
    { kind: "cubic-bezier", p0: { x: 0, y: 0 }, p1: { x: 0, y: 100 }, p2: { x: 100, y: 100 }, p3: { x: 100, y: 0 } },
    0.5
  );
  assert.ok(Math.abs(cubic.x - 50) < 0.5);
  assert.ok(cubic.y > 50);

  const tr = evaluateTransition("slide-left", 0.5);
  assert.ok(tr.offsetXRatio > 0 && tr.offsetXRatio < 1);
  assert.equal(evaluateTransition("none", 0).opacity, 1);
});

/* ── 3. Real Compiled WebAssembly Pixel Kernel ────────────────────────────── */

test("wasm-pixel-ops instantiates real WebAssembly binary and computes exact Rec.709 luma & clamped gain", async () => {
  const kernel = await getDrixWasmKernel();
  assert.equal(kernel.isWasm, true, "Expected real compiled WebAssembly binary to instantiate");

  assert.equal(kernel.applyGain(100, 1500), 150);
  assert.equal(kernel.applyGain(200, 2000), 255); // clamped upper
  assert.equal(kernel.applyGain(100, -500), 0);   // clamped lower

  assert.equal(kernel.luma709(255, 255, 255), 255);
  assert.equal(kernel.luma709(0, 0, 0), 0);
  assert.equal(kernel.luma709(200, 100, 50), Math.trunc((200 * 213 + 100 * 715 + 50 * 72) / 1000));

  const buf = new Uint8ClampedArray([100, 100, 100, 255, 200, 50, 50, 255]);
  kernel.processRgbaExposure(buf, 1.2, 0); // desaturated + 1.2x exposure
  assert.equal(buf[0], 120);
  assert.equal(buf[1], 120);
  assert.equal(buf[2], 120);
  assert.equal(buf[3], 255);
  assert.equal(buf[4], buf[5]); // grayscale check
  assert.equal(buf[5], buf[6]);
});

/* ── 4. Graphics Renderer (Canvas 2D + SVG 1.1 Exporter) & WebGPU/WebGL ──── */

test("graphics-renderer exports valid escaped SVG 1.1 with gradients, masks, filters, and shapes", () => {
  const doc: DrixTemplateDocument = {
    schemaVersion: 2,
    format: "drix-template-document",
    id: "test-svg",
    name: "Matchday <Live> & \"Bold\"",
    category: "Sports",
    tags: [],
    dimensions: { width: 1920, height: 1080, aspectRatio: "16:9", fps: 30, dpi: 96 },
    colors: { bg: "#101012" },
    fonts: [],
    mediaRefs: [],
    durationSec: 10,
    updatedAt: "2026-12-24",
    layers: [
      {
        id: "bg",
        kind: "shape",
        name: "BG",
        x: 0,
        y: 0,
        width: 1920,
        height: 1080,
        rotation: 0,
        opacity: 1,
        visible: true,
        blendMode: "source-over",
        constraints: { horizontal: "stretch", vertical: "stretch" },
        shapeKind: "rect",
        fill: { type: "linear-gradient", angleDeg: 90, stops: [{ offset: 0, color: "#000000" }, { offset: 1, color: "#c91522" }] }
      },
      {
        id: "star-badge",
        kind: "shape",
        name: "Star",
        x: 100,
        y: 100,
        width: 160,
        height: 160,
        rotation: 12,
        opacity: 0.9,
        visible: true,
        blendMode: "screen",
        constraints: { horizontal: "start", vertical: "start" },
        shapeKind: "star",
        starPoints: 5,
        mask: { kind: "circle" },
        shadows: [{ offsetX: 0, offsetY: 8, blur: 16, color: "rgba(0,0,0,0.45)" }],
        fill: { type: "solid", color: "#ffffff" }
      },
      {
        id: "headline",
        kind: "text",
        name: "Title",
        x: 80,
        y: 400,
        width: 900,
        height: 120,
        rotation: 0,
        opacity: 1,
        visible: true,
        blendMode: "source-over",
        constraints: { horizontal: "start", vertical: "center" },
        text: "Final <script>alert(1)</script> & Win",
        typography: {
          fontFamily: "Space Grotesk",
          fontSize: 64,
          fontWeight: 800,
          lineHeight: 1.1,
          letterSpacing: -1,
          textAlign: "left",
          fill: { type: "solid", color: "#ffffff" }
        }
      }
    ]
  };

  const svg = exportDocumentToSvg(doc, 0);
  assert.ok(svg.startsWith('<?xml version="1.0" encoding="UTF-8"?>'));
  assert.ok(svg.includes("<linearGradient"));
  assert.ok(svg.includes("<clipPath"));
  assert.ok(svg.includes("<feDropShadow"));
  assert.ok(svg.includes("mix-blend-mode:screen"));
  assert.ok(svg.includes("&lt;script&gt;alert(1)&lt;/script&gt;"));
  assert.equal(svg.includes("<script>"), false);

  // Also ensure Canvas 2D renderer executes cleanly against a minimal mock context
  const calls: string[] = [];
  const noop = () => {};
  const mockCtx = new Proxy(
    {
      createLinearGradient: () => ({ addColorStop: noop }),
      createRadialGradient: () => ({ addColorStop: noop }),
      measureText: (t: string) => ({ width: t.length * 14 }),
      fillText: (t: string) => { calls.push(`fillText:${t}`); },
      fill: () => { calls.push("fill"); },
      save: noop,
      restore: noop,
      translate: noop,
      rotate: noop,
      scale: noop,
      clearRect: noop,
      beginPath: noop,
      closePath: noop,
      moveTo: noop,
      lineTo: noop,
      arc: noop,
      arcTo: noop,
      rect: noop,
      clip: noop
    },
    { get: (target, prop) => (prop in target ? target[prop as keyof typeof target] : noop) }
  ) as unknown as CanvasRenderingContext2D;

  renderDocumentToCanvas2D(mockCtx, doc, { timeSec: 0 });
  assert.ok(calls.includes("fill"));
  assert.ok(calls.some(c => c.startsWith("fillText:")));

  const m = build3dTiltMatrix(10, -5);
  assert.equal(m.length, 16);
  assert.ok(DRIX_WGSL_POST_PROCESS.includes("@fragment"));
});

/* ── 5. Video Composition Engine & Safe FFmpeg Args ───────────────────────── */

test("video-composition-engine handles frame math, SMPTE timecode, solo/mute, and safe FFmpeg compilation", () => {
  assert.equal(timeToFrame(1, 30), 30);
  assert.ok(Math.abs(frameToTime(15, 30) - 0.5) < 1e-6);
  assert.ok(Math.abs(snapToFrame(1.01, 30) - 1) < 0.02);
  assert.equal(formatSmpteTimecode(65.5, 30), "00:01:05:15");

  const comp: DrixComposition = {
    id: "comp-1",
    name: "Studio Show",
    width: 1920,
    height: 1080,
    fps: 30,
    videoTracks: [
      {
        id: "v1",
        name: "A-Cam",
        kind: "video",
        clips: [
          {
            id: "vc1",
            label: "Intro",
            sourcePath: "/tmp/in.mp4",
            startTime: 0,
            duration: 12,
            transitionIn: "fade",
            transitionDurationSec: 1,
            effects: [{ id: "e1", kind: "contrast", enabled: true, value: 1.15 }]
          }
        ]
      }
    ],
    overlayTracks: [
      {
        id: "o1",
        name: "Lower Third",
        kind: "overlay",
        clips: [{ id: "oc1", label: "LT", document: convertLiveTemplateToDocument(LIVE_GRAPHIC_CATALOG[0]), startTime: 2, duration: 5 }]
      }
    ],
    audioTracks: [
      {
        id: "a1",
        name: "Bed",
        kind: "audio",
        clips: [{ id: "ac1", label: "Theme", sourcePath: "/tmp/bed.mp3", startTime: 0, duration: 12, gainDb: -6, pan: 0, fadeInSec: 2 }]
      }
    ]
  };

  assert.equal(getCompositionDuration(comp), 12);
  const f = resolveCompositionFrame(comp, 3);
  assert.equal(f.frameIndex, 90);
  assert.equal(f.video.length, 1);
  assert.equal(f.overlays.length, 1);
  assert.equal(f.audio.length, 1);
  assert.ok(f.audio[0].effectiveGainLinear > 0.45 && f.audio[0].effectiveGainLinear < 0.55);

  const args = buildFfmpegExportArgs(comp, { outputPath: "/tmp/out.mp4", codec: "libx264", normalizeLufs: true });
  assert.ok(args.includes("-filter_complex"));
  assert.ok(args.includes("libx264"));
  assert.ok(args.includes("+faststart"));
  assert.ok(args.some(a => a.includes("loudnorm=I=-14")));
  assert.equal(args[args.length - 1], "/tmp/out.mp4");
});

/* ── 6. Unified Template Marketplace ──────────────────────────────────────── */

test("template-marketplace unifies all catalogs with collections, search and aspect variants", () => {
  const all = getMarketplaceCatalog();
  assert.ok(all.length >= 324, `Expected >= 324 unified items, got ${all.length}`);

  const decks = searchMarketplace("", { kind: "presentation" });
  const videos = searchMarketplace("", { kind: "video" });
  assert.deepEqual(decks.map(item => item.rawId).sort(), PRESENTATION_DECKS_22.map(deck => deck.id).sort());
  assert.equal(videos.length, 10); // 10 DrixStudio animated silent intros

  const football = searchMarketplace("football");
  assert.ok(football.length >= 5);

  const cats = getMarketplaceCategoryCounts();
  assert.ok(cats.length >= 10);

  const cols = getMarketplaceCollections();
  assert.equal(cols.length, 5);
  assert.ok(cols.every(c => c.itemIds.length > 0));

  const variants = generateAspectVariants(LIVE_GRAPHIC_CATALOG[0]);
  assert.deepEqual(variants.map(v => v.id), ["16:9", "9:16", "4:5", "1:1"]);
  assert.equal(variants[1].document.dimensions.height, 1920);

  const stats = getUnifiedLibraryStats();
  assert.equal(stats.total, all.length);
  assert.equal(
    stats.posters + stats.social + stats.presentations + stats.intros + stats.motion,
    stats.total
  );
  assert.equal(stats.presentations, decks.length);
  assert.equal(stats.intros, 10);
  assert.ok(stats.posters > 0 && stats.social > 0 && stats.motion > 0);
});

/* ── 7. End-to-End v2 Round-Trip, Layer CRUD & Worker Timeline Bridge ─────── */

test("v2 template supports lossless round-trip, v1/v2 import, patching and immutable layer CRUD", () => {
  const original = LIVE_GRAPHIC_CATALOG[0];
  let doc = convertLiveTemplateToDocument(original);
  doc = addDocumentLayer(doc, {
    id: "v2-custom-badge",
    kind: "shape",
    name: "Corner Bug",
    x: 40,
    y: 40,
    width: 120,
    height: 44,
    rotation: 0,
    opacity: 0.9,
    visible: true,
    blendMode: "source-over",
    constraints: { horizontal: "start", vertical: "start" },
    shapeKind: "rounded",
    fill: { type: "solid", color: "#c91522" }
  });
  doc = updateDocumentLayer(doc, "v2-custom-badge", { opacity: 0.75 });
  doc = reorderDocumentLayer(doc, "v2-custom-badge", "back");
  assert.equal(doc.layers[0].id, "v2-custom-badge");
  assert.equal(doc.layers[0].opacity, 0.75);

  const patched = patchDocumentFromLiveTemplate(doc, { ...original, title: "Updated Headline" });
  assert.ok(patched.layers.some(l => l.id === "v2-custom-badge"));
  assert.equal(patched.layers.find(l => l.id === "layer-title")?.text, "Updated Headline");

  const backToLive = convertDocumentToLiveTemplate(patched);
  assert.equal(backToLive.title, "Updated Headline");
  assert.equal(backToLive.id, original.id);

  // Import native v2
  const importedV2 = createV2FromUnknown(serializeDrixDocument(patched));
  assert.equal(importedV2.sourceVersion, 2);
  assert.equal(importedV2.document.id, original.id);

  // Import legacy v1
  const importedV1 = createV2FromUnknown(JSON.stringify({ format: "drix-studio-graphic-template", version: 1, template: original }));
  assert.equal(importedV1.sourceVersion, 1);
  assert.equal(importedV1.document.schemaVersion, 2);

  const removed = removeDocumentLayer(patched, "v2-custom-badge");
  assert.equal(removed.layers.some(l => l.id === "v2-custom-badge"), false);
});

test("video composition engine bridges cleanly to worker timeline schema and validator", () => {
  const sampleTimeline = [
    {
      assetId: "asset-video-1",
      trackId: "V1",
      startTime: 0,
      trimStart: 1,
      trimEnd: 11,
      speed: 1,
      transitionIn: "cross-dissolve",
      transform: { opacity: 100 },
      chromaKey: {},
      color: { exposure: 10, contrast: 15, saturation: 5 },
      audio: { volume: 1, muted: false },
      sequenceMeta: {
        resolution: "1080p",
        aspectRatio: "16:9",
        fps: 30,
        normalizeLufs: true,
        musicTracks: [{ assetId: "asset-music-1", trackId: "A2", startTime: 0, duration: 10, volume: 0.5 }],
        trackStates: { v1Visible: true, a2Muted: false }
      }
    }
  ];

  const check = validateWorkerTimelineCompatibility(sampleTimeline);
  assert.equal(check.valid, true);
  assert.equal(check.durationSec, 10);

  const comp = timelineItemsToComposition(sampleTimeline, { id: "proj-1", name: "Bridge Test" });
  assert.equal(comp.width, 1920);
  assert.equal(comp.height, 1080);
  assert.equal(comp.fps, 30);
  assert.equal(comp.videoTracks[0].clips.length, 1);
  assert.equal(comp.audioTracks[1].clips.length, 1);

  const workerBack = compositionToWorkerTimeline(comp, { normalizeLufs: true });
  assert.equal(workerBack.length, 1);
  assert.equal(workerBack[0].assetId, "asset-video-1");
  assert.equal(workerBack[0].sequenceMeta?.normalizeLufs, true);
  assert.equal(workerBack[0].sequenceMeta?.musicTracks?.[0].assetId, "asset-music-1");

  const invalid = validateWorkerTimelineCompatibility([{ assetId: "a", trimStart: 5, trimEnd: 2 }]);
  assert.equal(invalid.valid, false);
});
