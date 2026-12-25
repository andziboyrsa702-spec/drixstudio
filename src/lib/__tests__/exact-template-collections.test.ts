import assert from "node:assert/strict";
import test from "node:test";
import { BROADCAST_OVERLAYS_25, buildBroadcastOverlayStandaloneHtml } from "../broadcast-overlays-25.ts";
import { CHURCH_DESIGNS_10, buildChurchDesignStandaloneHtml } from "../church-designs-10.ts";
import { SPORTS_EVENTS_DESIGNS_15, buildSportsEventStandaloneHtml } from "../sports-events-designs-15.ts";
import { PRESENTATION_IDEAS_22, buildPresentationIdeaStandaloneHtml } from "../presentation-ideas-22.ts";
import { PRESENTATION_DECKS_22, buildPresentationDeckStandaloneHtml } from "../presentation-decks-220.ts";
import { isLegacyTemplateReplaced } from "../template-replacement-policy.ts";

test("all 4 exact HTML template collections total 72 unique verbatim designs", () => {
  assert.equal(BROADCAST_OVERLAYS_25.length, 25);
  assert.equal(CHURCH_DESIGNS_10.length, 10);
  assert.equal(SPORTS_EVENTS_DESIGNS_15.length, 15);
  assert.equal(PRESENTATION_IDEAS_22.length, 22);

  const ids = [
    ...BROADCAST_OVERLAYS_25.map(x => `bo:${x.id}`),
    ...CHURCH_DESIGNS_10.map(x => `ch:${x.id}`),
    ...SPORTS_EVENTS_DESIGNS_15.map(x => `se:${x.id}`),
    ...PRESENTATION_IDEAS_22.map(x => `pi:${x.id}`)
  ];
  assert.equal(new Set(ids).size, 72);

  // Spot-check standalone HTML exports preserve key verbatim details
  assert.ok(buildBroadcastOverlayStandaloneHtml(BROADCAST_OVERLAYS_25[0], undefined, { solo: true }).includes("class=\"solo\""));
  assert.ok(buildChurchDesignStandaloneHtml(CHURCH_DESIGNS_10[0]).includes("clipPath"));
  assert.ok(buildSportsEventStandaloneHtml(SPORTS_EVENTS_DESIGNS_15[0]).includes("--bg:"));
  assert.ok(buildPresentationIdeaStandaloneHtml(PRESENTATION_IDEAS_22[0]).includes("container-type:inline-size"));

  // Check category counts for Broadcast Overlays
  const byCat = new Map<string, number>();
  for (const bo of BROADCAST_OVERLAYS_25) byCat.set(bo.category, (byCat.get(bo.category) ?? 0) + 1);
  assert.equal(byCat.get("News"), 6);
  assert.equal(byCat.get("Football"), 7);
  assert.equal(byCat.get("Corporate"), 1);
  assert.equal(byCat.get("Weather"), 4);
  assert.equal(byCat.get("Podcast"), 3);
  assert.equal(byCat.get("Church"), 4);
});

test("legacy replacement policy removes replaced graphic categories while keeping Video & Social", () => {
  for (const cat of ["Corporate", "Events", "Church", "Sports", "News", "Weather", "Podcast"]) {
    assert.equal(isLegacyTemplateReplaced({ category: cat }), true, `Expected ${cat} to be replaced`);
  }
  assert.equal(isLegacyTemplateReplaced({ category: "Video", name: "Sports Intro" }), false);
  assert.equal(isLegacyTemplateReplaced({ category: "Social", name: "Creator Post" }), false);
  assert.equal(isLegacyTemplateReplaced({ category: "Editorial", name: "Weekend Weather Forecast" }), true);
});

test("all 102 presentation decks have exactly 10 slides each (1,020 total) preserving slides 1 & 2 verbatim for 01-22", () => {
  assert.equal(PRESENTATION_DECKS_22.length, 102);
  let totalSlides = 0;
  for (let i = 0; i < PRESENTATION_DECKS_22.length; i++) {
    const deck = PRESENTATION_DECKS_22[i];
    assert.equal(deck.slides.length, 10, `Deck ${deck.id} must have 10 slides`);
    if (i < PRESENTATION_IDEAS_22.length) {
      const idea = PRESENTATION_IDEAS_22[i];
      assert.equal(deck.slides[0].html, idea.coverSlideHtml, `Deck ${deck.id} slide 1 must stay verbatim`);
      assert.equal(deck.slides[1].html, idea.contentSlideHtml, `Deck ${deck.id} slide 2 must stay verbatim`);
    }
    totalSlides += deck.slides.length;
  }
  assert.equal(totalSlides, 1020);
  const uniqueS3 = new Set(PRESENTATION_DECKS_22.map(d => d.slides[2].html));
  assert.equal(uniqueS3.size, 102, "Every presentation must have its own distinct Slide 3 design");
  const html = buildPresentationDeckStandaloneHtml(PRESENTATION_DECKS_22[0]);
  assert.ok(html.includes("Slide 10"));
});
