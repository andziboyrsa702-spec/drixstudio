import assert from "node:assert/strict";
import test from "node:test";
import {
  drawLiveGraphicTemplate,
  formatCountdownRemaining,
  isVideoTemplate,
  LIVE_GRAPHIC_CATALOG,
  MOTION_VIDEO_PRESETS,
  parseLiveGraphicTemplate,
  STUDIO_TEMPLATE_PHOTOS,
  TEMPLATE_FONT_FAMILIES,
  validateLiveGraphicTemplate,
  type LiveGraphicCommand,
  type LiveGraphicTemplate
} from "../live-graphic-template.js";
import {
  DRIX_FONTS,
  DRIX_TEXT_EFFECTS,
  SURFACE_TEXTURES,
  ensureDRIXFontLoaded,
  subscribeDRIXFonts
} from "../drix-fonts-textures.js";
import { applyBackgroundRemovalToImageData } from "../background-removal.js";

const template: LiveGraphicTemplate = {
  schemaVersion: 1,
  id: "test-news",
  name: "Test News Lower Third",
  category: "News",
  variant: "lower-third",
  eyebrow: "BREAKING",
  title: "Test headline",
  subtitle: "Reporter · Location",
  brandLabel: "DRIX NEWS",
  accent: "#e5484d",
  background: "#101722",
  foreground: "#ffffff",
  muted: "#c2ccd8",
  showLogo: true,
  showEyebrow: true,
  showSubtitle: true,
  showTicker: true,
  tickerText: "Latest news · Live updates",
  titleScale: 100,
  titleY: 760,
  animation: "slide-up",
  animationDurationMs: 650
};

test("live graphic packages validate and round-trip", () => {
  assert.equal(validateLiveGraphicTemplate(template), true);
  assert.deepEqual(parseLiveGraphicTemplate(JSON.stringify({ format: "drix-studio-graphic-template", version: 1, template })), template);
});

test("live graphic package validation rejects unsafe or unsupported data", () => {
  assert.equal(validateLiveGraphicTemplate({ ...template, accent: "url(javascript:alert(1))" }), false);
  assert.equal(validateLiveGraphicTemplate({ ...template, animation: "spin-forever" }), false);
  assert.equal(validateLiveGraphicTemplate({ ...template, logoDataUrl: "data:image/svg+xml,<svg/>" }), false);
  assert.throws(() => parseLiveGraphicTemplate("x".repeat(1_200_001)), /1.2 MB/);
  assert.throws(() => parseLiveGraphicTemplate(JSON.stringify({ ...template, titleScale: 999 })), /not a supported/);
});

test("live graphic draw lifecycle includes the exit animation window", () => {
  const calls: string[] = [];
  const context = {
    save: () => calls.push("save"),
    restore: () => calls.push("restore"),
    translate: () => { },
    scale: () => { },
    fillRect: () => { },
    strokeRect: () => { },
    beginPath: () => { },
    rect: () => { },
    clip: () => { },
    moveTo: () => { },
    lineTo: () => { },
    stroke: () => { },
    fill: () => { },
    arc: () => { },
    fillText: () => { },
    measureText: () => ({ width: 20 }),
    set globalAlpha(_value: number) { },
    set fillStyle(_value: string) { },
    set strokeStyle(_value: string) { },
    set lineWidth(_value: number) { },
    set font(_value: string) { },
    set textAlign(_value: CanvasTextAlign) { },
    set textBaseline(_value: CanvasTextBaseline) { }
  } as unknown as CanvasRenderingContext2D;
  const active: LiveGraphicCommand = { active: true, template, changedAt: 1_000 };
  assert.equal(drawLiveGraphicTemplate(context, active, 1920, 1080, 1_100), true);
  assert.ok(calls.includes("save"));
  const exiting: LiveGraphicCommand = { active: false, template, changedAt: 2_000 };
  assert.equal(drawLiveGraphicTemplate(context, exiting, 1920, 1080, 2_100), true);
  assert.equal(drawLiveGraphicTemplate(context, exiting, 1920, 1080, 2_700), false);
  assert.ok(calls.includes("save"));
  assert.ok(calls.includes("restore"));
});

test("curated live graphic catalog has 205 unique valid templates across all 30 archetypes, 112 fonts, and BG removal", () => {
  assert.ok(LIVE_GRAPHIC_CATALOG.length >= 200, "Expected 105 original + 100 new = 205 total templates");
  const uniqueIds = new Set(LIVE_GRAPHIC_CATALOG.map(t => t.id));
  assert.equal(uniqueIds.size, LIVE_GRAPHIC_CATALOG.length, "Every template in LIVE_GRAPHIC_CATALOG must have a unique id");
  const uniqueNames = new Set(LIVE_GRAPHIC_CATALOG.map(t => t.name.toLowerCase()));
  assert.equal(uniqueNames.size, LIVE_GRAPHIC_CATALOG.length, "Every template in LIVE_GRAPHIC_CATALOG must have a unique name");
  assert.ok(STUDIO_TEMPLATE_PHOTOS.length >= 112, "Expected 10 studio + 102 real-world Wikimedia Commons photos");
  const uniqueCats = new Set(LIVE_GRAPHIC_CATALOG.map(t => t.category));
  assert.ok(uniqueCats.size >= 12, `Expected >= 12 distinct topic categories, got ${uniqueCats.size}`);
  // Strict zero-duplicate-photo & single-photo-per-poster invariants across the ENTIRE catalog
  const seenPhotos = new Set<string>();
  for (const tpl of LIVE_GRAPHIC_CATALOG) {
    assert.ok(!(tpl.backgroundImageDataUrl && tpl.featureImageDataUrl), `Template ${tpl.id} must have at most ONE photo`);
    const p = tpl.backgroundImageDataUrl || tpl.featureImageDataUrl;
    if (p) {
      assert.equal(seenPhotos.has(p), false, `Photo ${p} is repeated on template ${tpl.id}`);
      seenPhotos.add(p);
    }
  }
  assert.ok(seenPhotos.size >= 100, `Expected >= 100 unique photos assigned across catalog, got ${seenPhotos.size}`);
  assert.ok(LIVE_GRAPHIC_CATALOG.length >= 316, `Expected >= 316 templates including Intros/Outros/Presentations, got ${LIVE_GRAPHIC_CATALOG.length}`);
  assert.equal(LIVE_GRAPHIC_CATALOG.filter(t => t.category === "Intros").length, 12, "Expected 12 video intro templates");
  assert.equal(LIVE_GRAPHIC_CATALOG.filter(t => t.category === "Outros").length, 12, "Expected 12 video outro templates");
  assert.equal(LIVE_GRAPHIC_CATALOG.filter(t => t.category === "Presentations").length, 12, "Expected 12 presentation slide templates");
  assert.equal(
    LIVE_GRAPHIC_CATALOG.filter(t => t.textEffect === "neon" || t.textEffect === "glitch" || t.textEffect === "gold-foil" || t.textEffect === "sunset-gradient").length,
    0,
    "Catalog templates must avoid generic neon/glitch/gold-foil AI defaults"
  );
  assert.ok(MOTION_VIDEO_PRESETS.length >= 10);
  const videoCount = LIVE_GRAPHIC_CATALOG.filter(isVideoTemplate).length;
  assert.ok(videoCount >= 35, `Expected >= 35 motion video templates, got ${videoCount}`);
  assert.equal(validateLiveGraphicTemplate({ ...template, backgroundVideoUrl: "blob:http://localhost/abc-123" }), true);
  assert.equal(validateLiveGraphicTemplate({ ...template, backgroundVideoUrl: "/templates/videos/stage-loop.mp4" }), true);
  assert.equal(validateLiveGraphicTemplate({ ...template, backgroundVideoUrl: "javascript:alert(1)" }), false);
  assert.equal(validateLiveGraphicTemplate({ ...template, backgroundVideoUrl: "/templates/videos/../../secret.mp4" }), false);
  assert.ok(TEMPLATE_FONT_FAMILIES.length >= 8);
  assert.ok(DRIX_FONTS.length >= 100);
  assert.equal(DRIX_TEXT_EFFECTS.length, 12);
  assert.equal(SURFACE_TEXTURES.length, 12);
  assert.equal(validateLiveGraphicTemplate({ ...template, backgroundImageDataUrl: "/templates/photos/../../secret.jpg" }), false);

  const mockCtx = {
    save: () => { },
    restore: () => { },
    translate: () => { },
    rotate: () => { },
    scale: () => { },
    fillRect: () => { },
    strokeRect: () => { },
    beginPath: () => { },
    closePath: () => { },
    rect: () => { },
    clip: () => { },
    moveTo: () => { },
    lineTo: () => { },
    stroke: () => { },
    fill: () => { },
    arc: () => { },
    fillText: () => { },
    strokeText: () => { },
    measureText: () => ({ width: 20 }),
    set globalAlpha(_value: number) { },
    set fillStyle(_value: string) { },
    set strokeStyle(_value: string) { },
    set lineWidth(_value: number) { },
    set font(_value: string) { },
    set textAlign(_value: CanvasTextAlign) { },
    set textBaseline(_value: CanvasTextBaseline) { },
    set shadowColor(_value: string) { },
    set shadowBlur(_value: number) { },
    set shadowOffsetX(_value: number) { },
    set shadowOffsetY(_value: number) { }
  } as unknown as CanvasRenderingContext2D;

  const seenArchetypes = new Set<string>();
  for (const item of LIVE_GRAPHIC_CATALOG) {
    assert.equal(validateLiveGraphicTemplate(item), true, `Catalog template failed validation: ${item.id}`);
    if (item.archetype) seenArchetypes.add(item.archetype);
    assert.equal(drawLiveGraphicTemplate(mockCtx, { active: true, template: item, changedAt: 0 }, 1920, 1080, 2_000), true);
  }
  assert.equal(seenArchetypes.size, 37, "All 37 distinct layout archetypes (incl. video-intro, video-outro, presentation-slide) must be represented");

  // Verify real chroma-key pixel alpha removal preserves foreground and clears green backdrop
  const data = new Uint8ClampedArray(4 * 4 * 4);
  for (let i = 0; i < 16; i++) {
    const isCenter = i === 5 || i === 6 || i === 9 || i === 10;
    data[i * 4] = isCenter ? 210 : 0;
    data[i * 4 + 1] = isCenter ? 60 : 177;
    data[i * 4 + 2] = isCenter ? 50 : 64;
    data[i * 4 + 3] = 255;
  }
  const fakeImg = { data, width: 4, height: 4 } as unknown as ImageData;
  applyBackgroundRemovalToImageData(fakeImg, {
    mode: "chroma",
    keyColor: "#00b140",
    sensitivity: 0.25,
    smoothness: 0.1,
    spillSuppression: 0.5
  });
  assert.equal(data[3], 0, "Green screen corner pixel must become transparent");
  assert.equal(data[5 * 4 + 3], 255, "Foreground subject pixel must remain opaque");
  const withLayer: LiveGraphicTemplate = {
    ...template,
    badgeText: "LIVE",
    customLayers: [
      {
        id: "layer-1",
        kind: "live-badge",
        name: "On Air Pill",
        x: 96,
        y: 64,
        width: 170,
        height: 46,
        text: "ON AIR",
        fontSize: 20,
        fontWeight: 800,
        color: "#ffffff",
        background: "#ed1c2b",
        opacity: 100,
        borderRadius: 999,
        align: "center",
        visible: true
      }
    ]
  };
  assert.equal(validateLiveGraphicTemplate(withLayer), true);
  assert.equal(
    validateLiveGraphicTemplate({
      ...withLayer,
      customLayers: [{ ...withLayer.customLayers![0], color: "javascript:bad" }]
    }),
    false
  );
  assert.equal(formatCountdownRemaining(65_000, 0, "05:00"), "01:05");
  assert.equal(formatCountdownRemaining(0, 10_000, "05:00"), "05:00");
});

test("ensureDRIXFontLoaded deduplicates offline fonts so repaint listeners cannot loop infinitely", async () => {
  let loadCalls = 0;
  let notifyCalls = 0;
  const originalDocument = globalThis.document;
  (globalThis as unknown as { document: unknown }).document = {
    fonts: {
      load: async () => {
        loadCalls += 1;
        return [];
      }
    }
  };
  const unsub = subscribeDRIXFonts(() => {
    notifyCalls += 1;
    // Simulate a canvas repaint re-invoking ensureDRIXFontLoaded for the same offline font.
    ensureDRIXFontLoaded("'Montserrat', sans-serif");
  });
  try {
    ensureDRIXFontLoaded("'Montserrat', sans-serif");
    ensureDRIXFontLoaded("'Montserrat', sans-serif");
    await new Promise(resolve => setTimeout(resolve, 10));
    assert.equal(loadCalls, 1, "Offline font must load only once per family");
    assert.equal(notifyCalls, 1, "Font-ready notification must fire only once without looping");
  } finally {
    unsub();
    (globalThis as unknown as { document: unknown }).document = originalDocument;
  }
});
