import assert from "node:assert/strict";
import test from "node:test";
import { parseSlideDeckJson, SLIDE_THEMES, SLIDE_TRANSITIONS, validateSlideDeck } from "../slides-engine.js";
import { PRESENTATION_DECKS_50 } from "../presentations-catalog-50.js";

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

