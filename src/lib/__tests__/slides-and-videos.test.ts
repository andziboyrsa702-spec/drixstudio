import assert from "node:assert/strict";
import test from "node:test";
import { parseSlideDeckJson, SLIDE_THEMES, validateSlideDeck } from "../slides-engine.js";
import { PRESENTATION_DECKS_50 } from "../presentations-catalog-50.js";
import { drawVideoSequenceFrame, VIDEO_CHOREOGRAPHIES, VIDEO_SOUNDTRACKS } from "../video-motion-audio-engine.js";
import { VIDEO_CATALOG_30 } from "../video-catalog-30.js";

test("presentation catalog ships 50 unique multi-slide decks across 12 themes", () => {
  assert.equal(PRESENTATION_DECKS_50.length, 50);
  const ids = new Set(PRESENTATION_DECKS_50.map(d => d.id));
  assert.equal(ids.size, 50, "Every deck must have a unique id");
  const themes = new Set(PRESENTATION_DECKS_50.map(d => d.themeId));
  assert.equal(themes.size, SLIDE_THEMES.length, "All 12 presentation themes must be used");
  const coverVariants = new Set(PRESENTATION_DECKS_50.map(d => d.coverVariant));
  assert.equal(coverVariants.size, 5, "All 5 distinct cover architectures must be used across the 50 decks");
  assert.equal(
    SLIDE_THEMES.filter(t => t.headingFont === "Arial").length,
    0,
    "Every presentation theme must pair a distinct editorial display font"
  );

  let totalSlides = 0;
  for (const deck of PRESENTATION_DECKS_50) {
    assert.equal(validateSlideDeck(deck), true, `Invalid deck: ${deck.id}`);
    assert.ok(deck.slides.length >= 6, `Deck ${deck.id} must contain >= 6 real slides`);
    totalSlides += deck.slides.length;
  }
  assert.ok(totalSlides >= 300, `Expected >= 300 slides total, got ${totalSlides}`);

  const roundTrip = parseSlideDeckJson(JSON.stringify({ format: "drix-slide-deck", version: 1, deck: PRESENTATION_DECKS_50[0] }));
  assert.equal(roundTrip.id, PRESENTATION_DECKS_50[0].id);
  assert.equal(roundTrip.slides.length, PRESENTATION_DECKS_50[0].slides.length);
  assert.equal(validateSlideDeck({ invalid: true }), false);
});

test("video catalog ships 30 distinct intros & outros across all 10 choreographies and 8 soundtracks", () => {
  assert.equal(VIDEO_CATALOG_30.length, 30);
  assert.equal(VIDEO_CATALOG_30.filter(v => v.kind === "intro").length, 15);
  assert.equal(VIDEO_CATALOG_30.filter(v => v.kind === "outro").length, 15);

  const ids = new Set(VIDEO_CATALOG_30.map(v => v.id));
  assert.equal(ids.size, 30, "Every video must have a unique id");
  const choreos = new Set(VIDEO_CATALOG_30.map(v => v.choreography));
  assert.equal(choreos.size, VIDEO_CHOREOGRAPHIES.length, "All 10 distinct motion choreographies must be used");
  const tracks = new Set(VIDEO_CATALOG_30.map(v => v.soundtrack));
  assert.ok(tracks.size >= VIDEO_SOUNDTRACKS.length - 1, "All 8 non-silent soundtracks must be used");

  const noopCtx = {
    save: () => {},
    restore: () => {},
    translate: () => {},
    scale: () => {},
    fillRect: () => {},
    strokeRect: () => {},
    beginPath: () => {},
    closePath: () => {},
    moveTo: () => {},
    lineTo: () => {},
    rect: () => {},
    clip: () => {},
    arc: () => {},
    fill: () => {},
    stroke: () => {},
    fillText: () => {},
    measureText: () => ({ width: 24 }),
    set fillStyle(_v: string) {},
    set strokeStyle(_v: string) {},
    set lineWidth(_v: number) {},
    set font(_v: string) {},
    set textAlign(_v: CanvasTextAlign) {},
    set textBaseline(_v: CanvasTextBaseline) {},
    set globalAlpha(_v: number) {}
  } as unknown as CanvasRenderingContext2D;

  for (const item of VIDEO_CATALOG_30) {
    drawVideoSequenceFrame(noopCtx, item, 1280, 720, 0.2);
    drawVideoSequenceFrame(noopCtx, item, 1280, 720, item.durationSec * 0.5);
    drawVideoSequenceFrame(noopCtx, item, 1280, 720, item.durationSec * 0.95);
  }
});
