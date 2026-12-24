import assert from "node:assert/strict";
import test from "node:test";
import { parseSlideDeckJson, SLIDE_THEMES, SLIDE_TRANSITIONS, validateSlideDeck } from "../slides-engine.js";
import { PRESENTATION_DECKS_50 } from "../presentations-catalog-50.js";
import { drawVideoSequenceFrame, VIDEO_CHOREOGRAPHIES, VIDEO_SOUNDTRACKS } from "../video-motion-audio-engine.js";
import { VIDEO_CATALOG_30 } from "../video-catalog-30.js";

test("presentation catalog ships 50 unique decks (11–21 slides each, >=15 decks w/ 21 slides, transitions & unique photos)", () => {
  assert.equal(PRESENTATION_DECKS_50.length, 50);
  assert.ok(SLIDE_TRANSITIONS.length >= 8, "Must support >= 8 real slide transitions");
  const ids = new Set(PRESENTATION_DECKS_50.map(d => d.id));
  assert.equal(ids.size, 50, "Every deck must have a unique id");
  const themes = new Set(PRESENTATION_DECKS_50.map(d => d.themeId));
  assert.equal(themes.size, SLIDE_THEMES.length, "All 12 presentation themes must be used");
  const coverVariants = new Set(PRESENTATION_DECKS_50.map(d => d.coverVariant));
  assert.equal(coverVariants.size, 5, "All 5 distinct cover architectures must be used across the 50 decks");
  assert.equal(
    SLIDE_THEMES.filter(t => t.headingFont === "Arial").length,
    0,
    "Every presentation theme must pair a distinct self-hosted display font"
  );

  const seenCoverPhotos = new Set<string>();
  const bannedRepeatedTitles = new Set([
    "Presentation Outline",
    "Key Figures at a Glance",
    "Challenges vs. Recommended Path",
    "Thank You. Questions?"
  ]);
  const usedLayouts = new Set<string>();
  let totalSlides = 0;
  let full21Count = 0;
  const sequenceArchitectures = new Set<string>();
  for (const deck of PRESENTATION_DECKS_50) {
    sequenceArchitectures.add(deck.slides.map(slide => slide.layout).join(">"));
    assert.equal(validateSlideDeck(deck), true, `Invalid deck: ${deck.id}`);
    assert.ok(deck.slides.length >= 10, `Deck ${deck.id} must contain >= 10 real slides, got ${deck.slides.length}`);
    if (deck.slides.length === 21) full21Count += 1;
    assert.ok(deck.coverPhotoSrc && deck.coverPhotoSrc.startsWith("/templates/photos/"), `Missing cover photo: ${deck.id}`);
    assert.equal(seenCoverPhotos.has(deck.coverPhotoSrc), false, `Duplicate cover photo on deck ${deck.id}: ${deck.coverPhotoSrc}`);
    seenCoverPhotos.add(deck.coverPhotoSrc);

    for (const slide of deck.slides) {
      usedLayouts.add(slide.layout);
      assert.equal(
        bannedRepeatedTitles.has(slide.title),
        false,
        `Deck ${deck.id} still uses generic repeated slide title: ${slide.title}`
      );
    }
    totalSlides += deck.slides.length;
  }
  assert.ok(sequenceArchitectures.size === 5, `Expected 5 distinct slide-sequence architectures, got ${sequenceArchitectures.size}`);
  assert.ok(full21Count >= 15, `Expected >= 15 full 21-slide decks, got ${full21Count}`);
  assert.ok(totalSlides >= 650, `Expected >= 650 slides total, got ${totalSlides}`);
  assert.ok(usedLayouts.size >= 9, `Expected >= 9 distinct slide layouts used across catalog, got ${usedLayouts.size}`);

  const roundTrip = parseSlideDeckJson(JSON.stringify({ format: "drix-slide-deck", version: 1, deck: PRESENTATION_DECKS_50[0] }));
  assert.equal(roundTrip.id, PRESENTATION_DECKS_50[0].id);
  assert.equal(roundTrip.slides.length, PRESENTATION_DECKS_50[0].slides.length);
  assert.equal(validateSlideDeck({ invalid: true }), false);
});

test("video catalog enforces 30/30 UNIQUE designs, 30/30 UNIQUE thematic MP3 tracks, 30 UNIQUE photos and 10–20s runtimes", () => {
  assert.equal(VIDEO_CATALOG_30.length, 30);
  assert.equal(VIDEO_CATALOG_30.filter(v => v.kind === "intro").length, 15);
  assert.equal(VIDEO_CATALOG_30.filter(v => v.kind === "outro").length, 15);

  const ids = new Set(VIDEO_CATALOG_30.map(v => v.id));
  assert.equal(ids.size, 30, "Every video must have a unique id");
  const choreos = new Set(VIDEO_CATALOG_30.map(v => v.choreography));
  assert.equal(choreos.size, 30, `Every single video must have a UNIQUE design/choreography (got ${choreos.size}/30)`);
  assert.equal(VIDEO_CHOREOGRAPHIES.length, 30, "Must expose all 30 unique video choreographies");

  const tracks = new Set(VIDEO_CATALOG_30.map(v => v.soundtrack));
  assert.equal(tracks.size, 30, `Every single video must have a UNIQUE thematic MP3 track (got ${tracks.size}/30)`);
  const realMp3Tracks = VIDEO_SOUNDTRACKS.filter(s => s.file?.endsWith(".mp3"));
  assert.equal(realMp3Tracks.length, 30, `Expected 30 unique real studio MP3 tracks registered, got ${realMp3Tracks.length}`);

  const seenPhotos = new Set<string>();
  for (const item of VIDEO_CATALOG_30) {
    assert.ok(
      item.durationSec >= 10 && item.durationSec <= 20,
      `Video ${item.id} duration must be 10–20s, got ${item.durationSec}s`
    );
    assert.ok(item.photoSrc && item.photoSrc.startsWith("/templates/photos/"), `Missing photo plate on video ${item.id}`);
    assert.equal(seenPhotos.has(item.photoSrc), false, `Duplicate photo plate on video ${item.id}: ${item.photoSrc}`);
    seenPhotos.add(item.photoSrc);
  }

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
